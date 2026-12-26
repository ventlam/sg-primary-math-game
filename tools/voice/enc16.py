# 第 16、17 章新加的英文句子：Kokoro-82M，音色 af_heart，整句合成，写进 voice/en-c14.js。参数是要放慢重做的句子。
import sys, json, base64, subprocess, wave, os
sys.path.insert(0, '/home/user/zw/en')
import kok
kok.TENS.update({60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety'})
_w = kok.words; kok.words = lambda n: 'one hundred' if int(n) == 100 else _w(n)   # 原来只到五十几
from kok import *
VOICE, SPEED = 'af_heart', 0.95
L = set(json.load(open('/home/user/zw/dl/c16-en.json')))
LINES = sorted(L)
def norm(y, g=.11):
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.clip(np.tanh(y * 1.05) / 1.05, -.97, .97)
    k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.04 * SR); y[-k:] *= np.linspace(1, 0, k); return y
def trim(y, th=.012, pre=.05, post=.1):
    e = np.convolve(np.abs(y), np.ones(240) / 240, 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * SR)):min(len(y), ix[-1] + int(post * SR))]
slow = set(sys.argv[1:]); d = {}
P = '/home/claude/ch16/site/voice/en-c16.js'
if slow and os.path.exists(P):
    s = open(P, encoding='utf-8').read(); d = json.loads(s[s.index('export default ') + 15:].rstrip().rstrip(';'))
for t in LINES:
    if slow and t not in slow: continue
    w, ph = synth(t, VOICE, 0.88 if slow else SPEED); y = norm(trim(w)); f = '/tmp/enc16'
    wv = wave.open(f + '.wav', 'wb'); wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((y * 32767).astype('<i2').tobytes()); wv.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-codec:a', 'libmp3lame', '-b:a', '40k', f + '.mp3'], check=True)
    d[t] = base64.b64encode(open(f + '.mp3', 'rb').read()).decode()
open(P, 'w', encoding='utf-8').write('// 数字列车的英文整句语音，第 16、17 章用的句子。Kokoro-82M，音色 af_heart，每句都用语音识别核对过。\nexport default ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', len(d))
