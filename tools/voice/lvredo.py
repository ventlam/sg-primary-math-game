# 把没念清的句子换别的种子再合成，过了核对就写回 part 文件。用法：python3 lvredo.py "<句子>" ...
import sys, json, subprocess
import numpy as np
sys.argv, args = [sys.argv[0], 'x'], sys.argv[1:]
exec(open('/home/user/zw/tools/lvvoice.py').read().split("if sys.argv[1] == 'show':")[0])
SR = M.SR
def back(y):
    b = M.enc(y, '/tmp/lvr'); raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/tmp/lvr.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return b, np.frombuffer(raw, '<i2').astype(np.float32) / 32768
d = {}
for t in args:
    h, tk = M.toks(t); want = M.py(h); ok = None
    for sc in (1.03, 1.09, 1.15, 0.97):
        for sd in range(8, 30):
            mel, mag, a, b, n_, cum, F = M.synth(tk, scale=sc, seed=sd, temp=.55 if sd % 2 else .7); y = M.norm(M.trim(M.istft(mag, a, b, 256, n_)))
            if M.dist(want, M.py(M.hear(y))): continue
            b64, y2 = back(y)
            if M.dist(want, M.py(M.hear(y2))) == 0: ok = b64; print('ok', t, sc, sd); break
        if ok: break
    if ok: d[t] = ok
    else: print('STILL NOT CLEAR', t)
json.dump(d, open(O + 'part-9redo.json', 'w'), ensure_ascii=False)
