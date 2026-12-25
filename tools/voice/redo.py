# 重做打包后识别模型没认对的几句：换种子、换语速，直到压成 mp3 再解出来也认得对
import sys, json, re, base64, subprocess, os
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
from mvoice import *
V = '/home/user/math-train-directions/game/voice/'
def rt(y, f='/tmp/rt'):
    b = enc(y, f); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f + '.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
todo = sys.argv[1:]
for g in ['base', 'num', 'add', 'sub']:
    s = open(V + f'zh-{g}.js', encoding='utf-8').read(); i = s.index('export default ') + 15; d = json.loads(s[i:].rstrip().rstrip(';')); ch = False
    for t in todo:
        if t not in d: continue
        h, tk = toks(t); want = py(h); tk2 = []
        for q in tk:
            if q in ('jia1', 'jian3') and tk2 and tk2[-1] not in ',.!?': tk2.append(',')
            tk2.append(q)
        done = False
        for toks_ in ([tk] if tk2 == tk else [tk, tk2]):
            for sc in (1.06, 1.0, 1.12):
                for sd in range(0, 10):
                    mel, mag, a, b, n, cum, F = synth(toks_, scale=sc, seed=sd, temp=.55 if sd % 2 else .7)
                    y = norm(trim(istft(mag, a, b, 256, n)))
                    if dist(want, py(hear(y))): continue
                    b64, y2 = rt(y)
                    if dist(want, py(hear(y2))) == 0: d[t] = b64; ch = done = True; print('ok', t, 'comma' if toks_ is tk2 else '', sc, sd); break
                if done: break
            if done: break
        if not done: print('STILL BAD', t)
    if ch: open(V + f'zh-{g}.js', 'w', encoding='utf-8').write(s[:i] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
