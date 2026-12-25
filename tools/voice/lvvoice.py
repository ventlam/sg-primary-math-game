# 难度调整后新加的中文句子：同一套整句合成和核对。用法：python3 lvvoice.py show | <第几份> <共几份> | merge
import json, sys, subprocess, glob
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
import mvoice as M
L = set(json.load(open('/home/user/zw/dl/missing-zh.json')))
for n in range(11, 40): L.add(f'比 {n} 多 1 的数是几？')
for n in range(12, 41): L.add(f'比 {n} 少 1 的数是几？')
for n in range(2, 31): L.add(f'比 {n} 多 10 的数是几？')
L = {t for t in L if '少 10 的数' not in t}
for n in range(21, 41): L.add(f'从 {n} 号站往回开 10 站，是几号站？')
LINES = sorted(L)
M.FIX.update({'往回开': 'wang3 hui2 kai1', '多一的数': 'duo1 yi1 de5 shu4', '少一的数': 'shao3 yi1 de5 shu4', '多十的数': 'duo1 shi2 de5 shu4', '少十的数': 'shao3 shi2 de5 shu4', '是几': 'shi4 ji3', '数字': 'shu4 zi4', '按出来': 'an4 chu1 lai2'})
M.KEYS = sorted(M.FIX, key=len, reverse=True)
_toks = M.toks
def toks(t):  # “多 1 的数”里的一读本调
    h, tk = _toks(t)
    for q in range(len(tk) - 1):
        if tk[q] in ('yi4', 'yi2') and tk[q + 1] == 'de5' and q and tk[q - 1] in ('duo1', 'shao3'): tk[q] = 'yi1'
    return h, tk
M.toks = toks
O = '/home/user/zw/dl/lv/'
import os; os.makedirs(O, exist_ok=True)
if sys.argv[1] == 'show':
    print(len(LINES))
    for t in LINES[:: max(1, len(LINES) // 14)]:
        h, tk = M.toks(t); print(t, '→', ' '.join(tk), [q for q in tk if q not in M.TOK])
    sys.exit()
if sys.argv[1] == 'merge':
    d = {}
    for f in sorted(glob.glob(O + 'part-*.json')): d.update(json.load(open(f)))
    miss = [t for t in LINES if t not in d]; print('clips', len([t for t in d if '少 10 的数' not in t]), 'missing', miss)
    open('/home/user/math-train-directions/game/voice/zh-lv.js', 'w', encoding='utf-8').write('// 数字列车的中文整句语音，调难度时新加的句子。合成和核对的办法同别的几份。\nexport default ' + json.dumps({t: d[t] for t in sorted(d) if '少 10 的数' not in t}, ensure_ascii=False, separators=(',', ':')) + ';\n')
    sys.exit()
k, n = int(sys.argv[1]), int(sys.argv[2]); SR = M.SR
def back(y):
    b = M.enc(y, f'/tmp/lv{k}'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'/tmp/lv{k}.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
d = {}; have = set()
for f in glob.glob(O + 'part-*.json'): have |= set(json.load(open(f)))
for i, t in enumerate(LINES):
    if i % n != k or t in have: continue
    h, tk = M.toks(t); want = M.py(h); ok = None; first = None
    for sc in (1.06, 1.0, 1.12):
        for sd in range(8):
            mel, mag, a, b, n_, cum, F = M.synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = M.norm(M.trim(M.istft(mag, a, b, 256, n_)))
            if first is None: first = y
            if M.dist(want, M.py(M.hear(y))): continue
            b64, y2 = back(y)
            if M.dist(want, M.py(M.hear(y2))) == 0: ok = b64; break
        if ok: break
    if not ok: print('NOT CLEAR', t, '→', M.hear(first), flush=True); ok = back(first)[0]
    d[t] = ok
json.dump(d, open(O + f'part-{k}{sys.argv[3] if len(sys.argv) > 3 else ""}.json', 'w'), ensure_ascii=False); print(k, 'wrote', len(d))
