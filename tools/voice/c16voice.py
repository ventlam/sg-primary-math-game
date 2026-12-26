# 第 16、17 章新加的中文句子：同一套整句合成和核对。用法：python3 c14voice.py show | <第几份> <共几份> [后缀] | merge
import json, sys, subprocess, glob, os, re
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
import mvoice as M
LINES = sorted(set(json.load(open('/home/user/zw/dl/c16-zh.json'))))
M.FIX.update({'只坐': 'zhi3 zuo4', '人少': 'ren2 shao3', '人多': 'ren2 duo1', '一样多': 'yi2 yang4 duo1', '一样大': 'yi2 yang4 da4', '颜色': 'yan2 se4', '亮起来': 'liang4 qi3 lai2', '加起来': 'jia1 qi3 lai2', '往下数': 'wang3 xia4 shu3',
              '两节': 'liang3 jie2', '两块': 'liang3 kuai4', '四分之一': 'si4 fen1 zhi1 yi1', '上去': 'shang4 qu4', '下来': 'xia4 lai2', '分成': 'fen1 cheng2', '拼成': 'pin1 cheng2', '涂上': 'tu2 shang4', '要上': 'yao4 shang4', '多少位': 'duo1 shao3 wei4',
              '几节': 'ji3 jie2', '几位': 'ji3 wei4', '一整个': 'yi4 zheng3 ge4', '一节一节点': 'yi4 jie2 yi4 jie2 dian3', '一位一位': 'yi2 wei4 yi2 wei4', '每一块': 'mei3 yi2 kuai4', '一半': 'yi2 ban4', '哪一个': 'na3 yi2 ge4', '这一个': 'zhe4 yi2 ge4', '按一下': 'an4 yi2 xia4', '一共': 'yi2 gong4', '这几块': 'zhe4 ji3 kuai4', '不一样大': 'bu4 yi2 yang4 da4'})
M.FIX.update({'一百': 'yi4 bai3', '牌子': 'pai2 zi5', '看看': 'kan4 kan5', '号码': 'hao4 ma3', '不见了': 'bu2 jian4 le5', '座位表': 'zuo4 wei4 biao3', '问号': 'wen4 hao4', '几号': 'ji3 hao4', '等于': 'deng3 yu2', '多少': 'duo1 shao3', '那么多': 'na4 me5 duo1', '没有': 'mei2 you3', '还要': 'hai2 yao4', '要下': 'yao4 xia4', '有个': 'you3 ge4', '那里': 'na4 li3', '算一算': 'suan4 yi5 suan4'})
_cn = M.cn
M.cn = lambda n: '一百' if int(n) == 100 else _cn(n)   # 原来只到九十九
M.KEYS = sorted(M.FIX, key=len, reverse=True)
_toks = M.toks
def toks(t):
    h, tk = _toks(re.sub(r'(?<!\d)2 节', '两节', t))
    for q in range(1, len(tk)):
        if tk[q] in ('yi4', 'yi2') and tk[q - 1] == 'zhi1': tk[q] = 'yi1'   # 四分之一
    return h, tk
M.toks = toks
O = '/home/user/zw/dl/c16/'; os.makedirs(O, exist_ok=True)
if sys.argv[1] == 'show':
    print(len(LINES))
    for t in LINES:
        h, tk = M.toks(t); print(t, '→', ' '.join(tk), [q for q in tk if q not in M.TOK] or '')
    sys.exit()
if sys.argv[1] == 'merge':
    d = {}
    for f in sorted(glob.glob(O + 'part-*.json')): d.update(json.load(open(f)))
    print('clips', len(d), 'missing', [t for t in LINES if t not in d])
    open('/home/claude/ch16/site/voice/zh-c16.js', 'w', encoding='utf-8').write('// 数字列车的中文整句语音，第 16、17 章用的句子。合成和核对的办法同别的几份。\nexport default ' + json.dumps({t: d[t] for t in LINES if t in d}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    sys.exit()
SR = M.SR
only = sys.argv[1] == 'redo'
k, n = (0, 1) if only else (int(sys.argv[1]), int(sys.argv[2]))
def back(y):
    b = M.enc(y, f'/tmp/c16{k}{os.getpid()}'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'/tmp/c16{k}{os.getpid()}.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
d = {}; have = set()
if not only:
    for f in glob.glob(O + 'part-*.json'): have |= set(json.load(open(f)))
todo = sys.argv[2:] if only else [t for i, t in enumerate(LINES) if i % n == k and t not in have]
for t in todo:
    h, tk = M.toks(t); want = M.py(h); ok = None; first = None
    for sc in ((1.03, 1.09, 1.15, 0.97) if only else (1.06, 1.0, 1.12)):
        for sd in (range(8, 30) if only else range(8)):
            mel, mag, a, b, n_, cum, F = M.synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = M.norm(M.trim(M.istft(mag, a, b, 256, n_)))
            if first is None: first = y
            if M.dist(want, M.py(M.hear(y))): continue
            b64, y2 = back(y)
            if M.dist(want, M.py(M.hear(y2))) == 0: ok = b64; break
        if ok: break
    if not ok: print('NOT CLEAR', t, '→', M.hear(first), flush=True); ok = None if only else back(first)[0]
    if ok: d[t] = ok
json.dump(d, open(O + (f'part-9redo{os.getpid()}.json' if only else f'part-{k}{sys.argv[3] if len(sys.argv) > 3 else ""}.json'), 'w'), ensure_ascii=False); print(k, 'wrote', len(d))
