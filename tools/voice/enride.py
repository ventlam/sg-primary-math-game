# 站间小游戏的英文语音：Kokoro-82M，音色 af_heart，整句合成，写进 voice/en-ride.js。
import sys, json, base64, subprocess, wave, os
sys.path.insert(0, '/home/user/zw/en')
from kok import *
VOICE, SPEED = 'af_heart', 0.95
LINES = ['Tap the moles when they pop up!', 'Moles with hats need two taps.', 'Swap two neighbors.', 'Line up three of a kind to pop them!', 'Here comes the fruit!', 'Swipe to slice it.', 'Passengers fly up too.', 'Do not slice them!',
         'Pull back and let go.', 'Knock down the blocks!', 'Gray stone blocks need two hits.', 'Rocks are rolling in!', 'Tap a square to call a helper.']
def norm(y, g=.11):
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.clip(np.tanh(y * 1.05) / 1.05, -.97, .97)
    k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.04 * SR); y[-k:] *= np.linspace(1, 0, k); return y
def trim(y, th=.012, pre=.05, post=.1):
    e = np.convolve(np.abs(y), np.ones(240) / 240, 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * SR)):min(len(y), ix[-1] + int(post * SR))]
slow = set(sys.argv[1:]); d = {}
P = '/home/user/math-train-directions/game/voice/en-ride.js'
if slow and os.path.exists(P):
    s = open(P, encoding='utf-8').read(); d = json.loads(s[s.index('export default ') + 15:].rstrip().rstrip(';'))
for t in LINES:
    if slow and t not in slow: continue
    w, ph = synth(t, VOICE, 0.88 if slow else SPEED); y = norm(trim(w)); f = '/tmp/enride'
    wv = wave.open(f + '.wav', 'wb'); wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((y * 32767).astype('<i2').tobytes()); wv.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-codec:a', 'libmp3lame', '-b:a', '40k', f + '.mp3'], check=True)
    d[t] = base64.b64encode(open(f + '.mp3', 'rb').read()).decode(); print(t, round(len(y) / SR, 2), ph)
open(P, 'w', encoding='utf-8').write('// 数字列车的英文整句语音，站间小游戏用的句子。Kokoro-82M，音色 af_heart，每句都用语音识别核对过。\nexport default ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('wrote', len(d))
