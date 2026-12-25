# 数字列车的中文语音：和汉字造物书同一套整句合成（matcha-icefall-zh-en + vocos 16k，Apache-2.0）。
# 每句都用识别模型听一遍，念错就换一个种子。带数字的句子每个数各合成一句，不拼接。
# 用法：python3 mvoice.py <第几份> <共几份>
import json, os, re, sys, subprocess, base64, wave
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
from tts import synth, istft, SR, TOK
from asr import rec
from pypinyin import lazy_pinyin, Style

D = '零一二三四五六七八九'
def cn(n):
    n = int(n)
    if n < 10: return D[n]
    t, u = divmod(n, 10)
    return ('' if t == 1 else D[t]) + '十' + (D[u] if u else '')
def speakable(t):
    t = re.sub(r'\s+', '', t)
    def f(m):
        n, nxt = int(m.group(1)), m.group(2)
        if n == 2 and nxt in '位下个': return '两' + nxt
        return cn(n) + nxt
    return re.sub(r'(\d+)(.)', f, t)

# 多音字和轻声，逐个定好
FIX = {'乘客': 'cheng2 ke4', '数对了': 'shu3 dui4 le5', '车厢数': 'che1 xiang1 shu3', '接着数': 'jie1 zhe5 shu3', '数一数': 'shu3 yi5 shu3', '数一遍': 'shu3 yi2 bian4', '步数': 'bu4 shu4',
       '点一点': 'dian3 yi5 dian3', '跟着': 'gen1 zhe5', '空座': 'kong4 zuo4', '还不够': 'hai2 bu2 gou4', '还有': 'hai2 you3', '还剩': 'hai2 sheng4', '还没有': 'hai2 mei2 you3',
       '坐满了': 'zuo4 man3 le5', '对了': 'dui4 le5', '来了': 'lai2 le5', '下了': 'xia4 le5', '多了': 'duo1 le5', '好了': 'hao3 le5', '亮了': 'liang4 le5', '满了': 'man3 le5', '头了': 'tou2 le5', '完了': 'wan2 le5', '通了': 'tong1 le5', '站了': 'zhan4 le5',
       '退回来': 'tui4 hui2 lai5', '看一看': 'kan4 yi5 kan4', '步子': 'bu4 zi5', '答案': 'da2 an4', '隧道': 'sui4 dao4', '那条': 'na4 tiao2', '那颗': 'na4 ke1', '哪颗': 'na3 ke1', '写着': 'xie3 zhe5', '缺了': 'que1 le5', '哪块': 'na3 kuai4', '补上': 'bu3 shang4', '木板': 'mu4 ban3', '剩下的': 'sheng4 xia4 de5', '哪个': 'na3 ge4', '算出来': 'suan4 chu1 lai5', '这个数': 'zhe4 ge4 shu4', '两个数': 'liang3 ge4 shu4', '三个数': 'san1 ge4 shu4', '上的数': 'shang4 de5 shu4', '能凑成十的数': 'neng2 cou4 cheng2 shi2 de5 shu4', '凑成': 'cou4 cheng2', '凑不成': 'cou4 bu4 cheng2', '试试': 'shi4 shi5', '算一算': 'suan4 yi5 suan4', '想一想': 'xiang3 yi5 xiang3', '谁的': 'shui2 de5', '加起来': 'jia1 qi3 lai5', '把车': 'ba3 che1', '开进': 'kai1 jin4', '从小到大': 'cong2 xiao3 dao4 da4', '从大到小': 'cong2 da4 dao4 xiao3', '一个一个': 'yi2 ge4 yi2 ge4', '这张票': 'zhe4 zhang1 piao4', '不对': 'bu2 dui4', '落下': 'luo4 xia4', '看看': 'kan4 kan5', '星星': 'xing1 xing5', '他们': 'ta1 men5', '我们': 'wo3 men5', '只走': 'zhi3 zou3', '大步': 'da4 bu4', '等于': 'deng3 yu2', '多少': 'duo1 shao3', '几个': 'ji3 ge4',
       '哪两队': 'na3 liang3 dui4', '哪列车': 'na3 lie4 che1', '那列车': 'na4 lie4 che1', '双胞胎': 'shuang1 bao1 tai1', '这节': 'zhe4 jie2', '这趟': 'zhe4 tang4', '更稳': 'geng4 wen3', '个位': 'ge4 wei4', '都一样': 'dou1 yi2 yang4', '的人': 'de5 ren2', '的是': 'de5 shi4', '上的': 'shang4 de5',
       '从头再来': 'cong2 tou2 zai4 lai2', '绿灯': 'lv4 deng1', '发车': 'fa1 che1', '车厢': 'che1 xiang1', '正好': 'zheng4 hao3', '得': 'de2', '两位': 'liang3 wei4', '两下': 'liang3 xia4', '两个': 'liang3 ge4', '下车': 'xia4 che1', '上车': 'shang4 che1', '朝': 'chao2', '重': 'zhong4', '长': 'zhang3', '行': 'xing2', '都': 'dou1', '要': 'yao4', '着': 'zhe5', '了': 'le5', '的': 'de5'}
KEYS = sorted(FIX, key=len, reverse=True)
PUN = {'，': ',', '。': '.', '！': '!', '？': '?', '、': ',', '：': ',', '…': None}
def toks(t):
    h = speakable(t); out = []; chars = []; i = 0
    while i < len(h):
        c = h[i]
        if c in PUN:
            if PUN[c] and (not out or out[-1] not in ',.!?'): out.append(PUN[c]); chars.append(c)
            i += 1; continue
        k = next((k for k in KEYS if h.startswith(k, i)), None)
        if k: ps = FIX[k].split(); out += ps; chars += list(k); i += len(k); continue
        j = i
        while j < len(h) and h[j] not in PUN and not any(h.startswith(k, j) for k in KEYS): j += 1
        seg = h[i:j]; out += lazy_pinyin(seg, style=Style.TONE3, neutral_tone_with_five=True); chars += list(seg); i = j
    # 一、不的变调
    for q, c in enumerate(chars):
        if c == '一' and out[q] in ('yi1',):
            prev = chars[q - 1] if q else ''; nxt = chars[q + 1] if q + 1 < len(chars) else ''
            if prev == '十' or nxt in ('', '十', '加', '减', '号', '，', '。', '？', '！', '、'): continue
            tone = out[q + 1][-1] if q + 1 < len(out) and out[q + 1][-1].isdigit() else '1'
            out[q] = 'yi2' if tone == '4' else 'yi4'
        if c == '不' and out[q] == 'bu4' and q + 1 < len(out) and out[q + 1][-1] == '4': out[q] = 'bu2'
    return h, out

py = lambda t: [re.sub(r'\d', '', x) for x in lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]', '', t), style=Style.TONE3)]
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, z in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != z))
    return d[-1]
def hear(y):
    s = rec.create_stream(); s.accept_waveform(SR, np.concatenate([np.zeros(int(SR * .4)), y, np.zeros(int(SR * .9))]).astype(np.float32)); s.input_finished()
    while rec.is_ready(s): rec.decode_stream(s)
    return rec.get_result(s)
def trim(y, th=.012, pre=.06, post=.09):  # 开头留够，不然 s、sh 这样轻的声母会被切掉
    e = np.convolve(np.abs(y), np.ones(160) / 160, 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * SR)):min(len(y), ix[-1] + int(post * SR))]
def norm(y, g=.12):
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.tanh(y * 1.05) / 1.05
    k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.04 * SR); y[-k:] *= np.linspace(1, 0, k)
    return np.clip(y, -.97, .97)
def best(h, tk, seeds=3):
    want = py(h); c = []
    for scale in (1.06, 1.0, 1.14):
        for sd in range(seeds):
            mel, mag, a, b, n, cum, F = synth(tk, scale=scale, seed=sd, temp=.55 if sd % 2 else .7)
            y = trim(istft(mag, a, b, 256, n)); heard = hear(norm(y.copy())); e = dist(want, py(heard)); dur = len(y) / SR
            ideal = (.25 * len(want) + .25 + .25 * sum(x in ',.!?' for x in tk[:-1])) * scale / 1.06
            c.append((e + abs(dur - ideal) * .8, e, sd, y, heard))
            if e == 0 and sd >= 1: break
        if any(x[1] == 0 for x in c): break
    return min(c, key=lambda x: x[0])
def enc(y, f):
    w = wave.open(f + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-codec:a', 'libmp3lame', '-b:a', '32k', f + '.mp3'], check=True)
    b = base64.b64encode(open(f + '.mp3', 'rb').read()).decode(); os.remove(f + '.wav'); return b

if __name__ == '__main__':
    if sys.argv[1] == 'show':
        for x in json.load(open('/home/user/zw/dl/lines.json')):
            h, tk = toks(x['t']); miss = [q for q in tk if q not in TOK]
            if miss or len(sys.argv) > 2: print(x['t'], '→', h, ' '.join(tk), 'MISSING ' + str(miss) if miss else '')
        sys.exit()
    if sys.argv[1] == 'more':  # 只做游戏里还没有的句子，压成 mp3 再解出来也要认得对，写进 zh-more.js
        V = '/home/user/math-train-directions/game/voice/'; have = {}
        for g in ['base', 'num', 'add', 'sub']:
            t_ = open(V + f'zh-{g}.js', encoding='utf-8').read(); have.update(json.loads(t_[t_.index('export default ') + 15:].rstrip().rstrip(';')))
        d = {}; todo = [x['t'] for x in json.load(open('/home/user/zw/dl/lines.json')) if x['t'] not in have]; print('to make', len(todo))
        def back(y):
            b = enc(y, '/tmp/more'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/tmp/more.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
            return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
        for t_ in todo:
            h, tk = toks(t_); want = py(h); ok = None; first = None
            for sc in (1.06, 1.0, 1.12):
                for sd in range(8):
                    mel, mag, a, b, n_, cum, F = synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = norm(trim(istft(mag, a, b, 256, n_)))
                    if first is None: first = y
                    if dist(want, py(hear(y))): continue
                    b64, y2 = back(y)
                    if dist(want, py(hear(y2))) == 0: ok = b64; break
                if ok: break
            if not ok: print('NOT CLEAR', t_, '→', hear(first)); ok = back(first)[0]
            d[t_] = ok
        open(V + 'zh-more.js', 'w', encoding='utf-8').write('// 数字列车的中文整句语音，新玩法用的句子。合成和核对的办法同别的几份。\nexport default ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
        print('wrote', len(d)); sys.exit()
    k, n = int(sys.argv[1]), int(sys.argv[2]); O = '/home/user/zw/dl/mv/'; os.makedirs(O, exist_ok=True)
    L = json.load(open('/home/user/zw/dl/lines.json')); only = None
    out = {}; bad = []
    for i, x in enumerate(L):
        if i % n != k or (only is not None and x['t'] not in only): continue
        h, tk = toks(x['t'])
        s, e, sd, y, heard = best(h, tk)
        if e:  # 还念不清，就在加、减前面停一小下再试
            tk2 = []
            for q in tk:
                if q in ('jia1', 'jian3') and tk2 and tk2[-1] not in ',.!?': tk2.append(',')
                tk2.append(q)
            if tk2 != tk:
                r2 = best(h, tk2)
                if r2[1] < e: s, e, sd, y, heard = r2
        y = norm(y)
        out[x['t']] = [enc(y, O + f'c{i:04d}'), round(len(y) / SR, 3), x['g']]
        if e: bad.append((x['t'], h, heard, e))
    json.dump(out, open(O + f'part-{k}{"x" if only is not None else ""}.json', 'w'), ensure_ascii=False)
    json.dump(bad, open(O + f'bad-{k}{"x" if only is not None else ""}.json', 'w'), ensure_ascii=False)
    print(k, len(out), 'bad', len(bad))
