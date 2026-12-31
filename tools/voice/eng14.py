# 二年级下册第 14、15 章（图表，图形）要念的英文：Kokoro-82M，音色 af_heart，整句合成，写进 voice/en-g2j.js。参数是要放慢重做的句子。
import sys, json, base64, subprocess, wave, os
sys.path.insert(0, '/home/user/zw/en')
import kok
kok.TENS.update({60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety'})
_w = kok.words; kok.words = lambda n: 'one hundred' if int(n) == 100 else ('one hundred and ' + _w(int(n) - 100) if 100 < int(n) < 110 else _w(n))   # 原来只到五十几
ON = kok.ONES
def clock(m):
    h, mi = int(m.group(1)), int(m.group(2))
    return kok.words(h) + (" o'clock" if mi == 0 else '') if mi == 0 else ('half past ' + kok.words(h) if mi == 30 else kok.words(h) + (' oh ' if mi < 10 else ' ') + kok.words(mi).replace('-', ' '))
def pre(t):
    t = re.sub(r'\b([AaPp])\.[Mm]\.(\.?)', lambda m: m.group(1).upper() + 'M' + m.group(2), t)   # a.m.、p.m. 写成 AM、PM 才念成两个字母（写成 A M 会把 A 念成冠词）
    t = t.replace(' · ', ', ').replace('1,000', 'one thousand').replace('200', 'two hundred').replace('400', 'four hundred')   # Part 1 · Numbers to 40：中间的点念成一个停顿
    t = re.sub(r'(\d+)-(meter|gram|kilogram)', lambda m: kok.words(m.group(1)) + ' ' + m.group(2), t)
    t = re.sub(r'(\d+):(\d\d)', clock, t)
    t = re.sub(r'\$(\d+)', lambda m: m.group(1) + (' dollar' if m.group(1) == '1' else ' dollars'), t)
    return re.sub(r'(\d+)¢', lambda m: m.group(1) + (' cent' if m.group(1) == '1' else ' cents'), t)
_sp = kok.speakable; kok.speakable = lambda t: _sp(pre(t))
from kok import *
import re
VOICE, SPEED = 'af_heart', 0.95
L = set(json.load(open('/home/user/zw/dl/g14-en.json')))
LINES = sorted(L)
def norm(y, g=.11):
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.clip(np.tanh(y * 1.05) / 1.05, -.97, .97)
    k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.04 * SR); y[-k:] *= np.linspace(1, 0, k); return y
def trim(y, th=.012, pre=.05, post=.1):
    e = np.convolve(np.abs(y), np.ones(240) / 240, 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * SR)):min(len(y), ix[-1] + int(post * SR))]
slow = set(sys.argv[1:]); d = {}; ADD = os.environ.get('ADD')   # ADD=1：只补文件里还没有的句子，正常速度
P = '/home/claude/homemap/site/voice/en-g2j.js'
if (slow or ADD) and os.path.exists(P):
    s = open(P, encoding='utf-8').read(); d = json.loads(s[s.index('export default ') + 15:].rstrip().rstrip(';'))
for t in LINES:
    if slow and t not in slow: continue
    if ADD and t in d: continue
    w, ph = synth(t, VOICE, 0.88 if slow else SPEED); y = norm(trim(w)); f = '/tmp/enc18t'
    wv = wave.open(f + '.wav', 'wb'); wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((y * 32767).astype('<i2').tobytes()); wv.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-codec:a', 'libmp3lame', '-b:a', '40k', f + '.mp3'], check=True)
    d[t] = base64.b64encode(open(f + '.mp3', 'rb').read()).decode()
open(P, 'w', encoding='utf-8').write('// 数字列车的英文整句语音，二年级下册第 14、15 章（图表：一个图代表几位、条形图；图形：直边和弯边、多边形、半圆和四分之一圆、规律、立体图形）要念的话。Kokoro-82M，音色 af_heart，每句都用语音识别核对过。\nexport default ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', len(d))
