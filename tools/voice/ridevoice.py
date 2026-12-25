# 站间小游戏的中文语音：同一套整句合成和核对，写进 voice/zh-ride.js。用法：python3 ridevoice.py [show]
import json, sys, subprocess
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
import mvoice as M
LINES = ['小地鼠一冒头，就拍它一下！', '戴帽子的地鼠，要拍两下。', '把挨着的两个换一换。', '三个一样的排成一排，就消掉了！', '果子飞上来了！', '手指划过去，把它切开。', '小乘客也飞上来了，别切到他们。',
         '往后拉，再松手，把积木打下来！', '灰色的石头积木，要打两次。', '小石头滚过来了！', '点一点空格子，请乘客来帮忙。']
M.FIX.update({'挨着': 'ai1 zhe5', '换一换': 'huan4 yi2 huan4', '划过去': 'hua2 guo4 qu4', '切开': 'qie1 kai1', '切到': 'qie1 dao4', '石头': 'shi2 tou5', '空格子': 'kong4 ge2 zi5', '地鼠': 'di4 shu3', '果子': 'guo3 zi5', '帽子': 'mao4 zi5',
              '他们': 'ta1 men5', '两次': 'liang3 ci4', '上来了': 'shang4 lai2 le5', '过来了': 'guo4 lai2 le5', '下来': 'xia4 lai2', '消掉了': 'xiao1 diao4 le5', '一冒头': 'yi2 mao4 tou2', '拍它一下': 'pai1 ta1 yi2 xia4', '一排': 'yi4 pai2', '一样': 'yi2 yang4', '积木': 'ji1 mu4', '帮忙': 'bang1 mang2'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
if len(sys.argv) > 1:
    for t in LINES:
        h, tk = M.toks(t); print(t, '→', ' '.join(tk), [q for q in tk if q not in M.TOK])
    sys.exit()
SR = M.SR
def back(y):
    b = M.enc(y, '/tmp/ridev'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/tmp/ridev.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
d = {}
for t in LINES:
    h, tk = M.toks(t); want = M.py(h); ok = None; first = None
    for sc in (1.06, 1.0, 1.12):
        for sd in range(8):
            mel, mag, a, b, n_, cum, F = M.synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = M.norm(M.trim(M.istft(mag, a, b, 256, n_)))
            if first is None: first = y
            if M.dist(want, M.py(M.hear(y))): continue
            b64, y2 = back(y)
            if M.dist(want, M.py(M.hear(y2))) == 0: ok = b64; print('ok', t, 'scale', sc, 'seed', sd, round(len(y) / SR, 2), 's'); break
        if ok: break
    if not ok: print('NOT CLEAR', t, '→', M.hear(first)); ok = back(first)[0]
    d[t] = ok
open('/home/user/math-train-directions/game/voice/zh-ride.js', 'w', encoding='utf-8').write('// 数字列车的中文整句语音，站间小游戏用的句子。合成和核对的办法同别的几份。\nexport default ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', len(d))
