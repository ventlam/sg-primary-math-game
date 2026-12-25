# 英文语音：Kokoro-82M（Apache-2.0）的 8 位量化版，用 onnxruntime 直接跑。音色文件取自 kokoro-js 包。
import numpy as np, onnxruntime as ort, re
from kokoro_onnx.tokenizer import Tokenizer
SR = 24000
_o = ort.SessionOptions(); _o.intra_op_num_threads = 1
sess = ort.InferenceSession('/home/user/zw/en/kokoro-q8.onnx', _o, providers=['CPUExecutionProvider'])
tok = Tokenizer()
_v = {}
def voice(name):
    if name not in _v: _v[name] = np.fromfile(f'/home/user/zw/en/pk/kjs/package/voices/{name}.bin', dtype=np.float32).reshape(-1, 1, 256)
    return _v[name]
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
TENS = {20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty'}
def words(n):
    n = int(n)
    if n < 20: return ONES[n]
    t, u = divmod(n, 10); return TENS[t * 10] + ('-' + ONES[u] if u else '')
def speakable(t): return re.sub(r'\d+', lambda m: words(m.group()), t)
def phon(text, voice_name): return tok.phonemize(speakable(text), 'en-gb' if voice_name[0] == 'b' else 'en-us')
def synth(text, voice_name='af_heart', speed=1.0):
    ph = phon(text, voice_name); ids = tok.tokenize(ph)
    st = voice(voice_name)[len(ids)]
    w = sess.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': st, 'speed': np.array([speed], dtype=np.float32)})[0][0]
    return w, ph
