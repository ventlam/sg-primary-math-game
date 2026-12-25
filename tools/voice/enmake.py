# 数字列车的英文语音：Kokoro-82M（Apache-2.0），音色 af_heart，每句整句合成。用法：python3 enmake.py <第几份> <共几份>
import sys, json, base64, subprocess, wave, os
sys.path.insert(0, '/home/user/zw/en')
from kok import *
VOICE, SPEED = 'af_heart', 0.95
def norm(y, g=.11):
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.clip(np.tanh(y * 1.05) / 1.05, -.97, .97)
    k = int(.006 * SR); y[:k] *= np.linspace(0, 1, k); k = int(.04 * SR); y[-k:] *= np.linspace(1, 0, k); return y
def trim(y, th=.012, pre=.05, post=.1):
    e = np.convolve(np.abs(y), np.ones(240) / 240, 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * SR)):min(len(y), ix[-1] + int(post * SR))]
k, n = int(sys.argv[1]), int(sys.argv[2]); O = '/home/user/zw/dl/en/'; os.makedirs(O, exist_ok=True)
out = {}
import glob
have = set()
for f_ in glob.glob(O + 'part-*.json'): have |= set(json.load(open(f_)))
for i, x in enumerate(json.load(open('/home/user/zw/dl/lines-en.json'))):
    if i % n != k or x['t'] in have: continue
    w, ph = synth(x['t'], VOICE, SPEED); y = norm(trim(w)); f = O + f'c{i:04d}'
    wv = wave.open(f + '.wav', 'wb'); wv.setnchannels(1); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((y * 32767).astype('<i2').tobytes()); wv.close()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.wav', '-codec:a', 'libmp3lame', '-b:a', '40k', f + '.mp3'], check=True); os.remove(f + '.wav')
    out[x['t']] = [base64.b64encode(open(f + '.mp3', 'rb').read()).decode(), round(len(y) / SR, 3), x['g'], ph]
json.dump(out, open(O + f'part-{k}{sys.argv[3] if len(sys.argv) > 3 else ""}.json', 'w'), ensure_ascii=False); print(k, len(out))
