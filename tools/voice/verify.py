# 把游戏里装的每段 mp3 解出来，再用识别模型听一遍
import sys, json, re, base64, subprocess, os
import numpy as np
sys.path.insert(0, '/home/user/zw/tools')
from mvoice import speakable, py, dist, hear, SR
V = '/home/user/math-train-directions/game/voice/'; bad = []; n = 0; short = []
for g in ['base', 'num', 'add', 'sub']:
    s = open(V + f'zh-{g}.js', encoding='utf-8').read(); d = json.loads(s[s.index('export default ') + 15:].rstrip().rstrip(';'))
    for t, b in d.items():
        open('/tmp/v.mp3', 'wb').write(base64.b64decode(b))
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '/tmp/v.mp3', '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        y = np.frombuffer(raw, '<i2').astype(np.float32) / 32768; n += 1
        h = speakable(t); heard = hear(y); e = dist(py(h), py(heard))
        if e: bad.append((t, heard))
        per = len(y) / SR / max(1, len(py(h)))
        if per < .17 or per > .42: short.append((t, round(len(y) / SR, 2), round(per, 2)))
print('checked', n, 'bad', len(bad)); [print(' ', b) for b in bad]; print('odd length', short[:20])
