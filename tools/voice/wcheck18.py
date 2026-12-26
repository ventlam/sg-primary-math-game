# （数认到一百的一版）用 Whisper small 把每段英文语音听一遍，和原句对不上就列出来。用法：python3 wcheck.py <voice 目录下的 en-*.js 或 part-*.json> ...
import sys, json, re, base64, subprocess, os
import numpy as np
sys.path.insert(0, '/home/user/zw/en')
from faster_whisper import WhisperModel
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = {20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety'}
def words(n):
    n = int(n)
    if n < 20: return ONES[n]
    if n == 100: return 'one hundred'
    if 100 < n < 110: return 'one hundred and ' + ONES[n - 100]
    if n > 100: return str(n)
    t, u = divmod(n, 10); return TENS[t * 10] + (' ' + ONES[u] if u else '')
def clock(m):
    h, mi = int(m.group(1)), int(m.group(2))
    return words(h) + " o clock" if mi == 0 else ('half past ' + words(h) if mi == 30 else words(h) + (' oh ' if mi < 10 else ' ') + words(mi))
def pre(t):
    t = re.sub(r'(\d+):(\d\d)', clock, t)
    t = re.sub(r'\$(\d+)', lambda m: m.group(1) + (' dollar' if m.group(1) == '1' else ' dollars'), t)
    return re.sub(r'(\d+)¢', lambda m: m.group(1) + (' cent' if m.group(1) == '1' else ' cents'), t)
def nrm(t):
    t = pre(t)
    t = re.sub(r'(\d+)\.(\d\d)(?!\d)', clock, t)   # Whisper 把时间写成 10.05、205
    t = re.sub(r'(?<![\d$])(\d{1,2})(\d\d)(?!\d)', lambda m: clock(m) if 1 <= int(m.group(1)) <= 12 and int(m.group(2)) % 5 == 0 and int(m.group(2)) < 60 else m.group(), t)
    t = re.sub(r'\d+', lambda m: words(m.group()), t.lower().replace('-', ' ')); t = re.sub(r"[^a-z ]", ' ', t)
    return ' '.join(t.split()).replace('carriages', 'carriage').replace('okay', 'ok').replace('a hundred', 'one hundred').replace('one hundred and ', 'one hundred ')
m = WhisperModel('/home/user/zw/wh/model', device='cpu', compute_type='int8', cpu_threads=int(sys.argv[1]))
bad = []; n = 0
for f in sys.argv[2:]:
    s = open(f, encoding='utf-8').read(); d = json.loads(s[s.index('export default ') + 15:].rstrip().rstrip(';')) if f.endswith('.js') else json.load(open(f))
    for t, v in d.items():
        if os.environ.get('ONLY') and t not in json.loads(os.environ['ONLY']): continue
        b = v if isinstance(v, str) else v[0]
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], input=base64.b64decode(b), capture_output=True, check=True).stdout
        y = np.frombuffer(raw, '<i2').astype(np.float32) / 32768; y = np.concatenate([np.zeros(4800, np.float32), y, np.zeros(8000, np.float32)])
        segs, _ = m.transcribe(y, language='en', beam_size=3, condition_on_previous_text=False, without_timestamps=True)
        heard = ' '.join(x.text for x in segs); n += 1
        if nrm(heard) != nrm(t): bad.append((t, heard.strip()))
print('checked', n, 'differ', len(bad))
for b in bad: print(' ', b)
