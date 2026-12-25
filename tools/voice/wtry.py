import sys, re
sys.path.insert(0, '/home/user/zw/en')
import numpy as np
from kok import *
from faster_whisper import WhisperModel
import importlib.util
spec = importlib.util.spec_from_file_location('enmake_fns', '/home/user/zw/en/enfn.py'); 
m = WhisperModel('/home/user/zw/wh/model', device='cpu', compute_type='int8', cpu_threads=4)
def hear(y24):
    idx = np.linspace(0, len(y24) - 1, int(len(y24) * 16000 / 24000)); y = np.interp(idx, np.arange(len(y24)), y24).astype(np.float32)
    y = np.concatenate([np.zeros(4800, np.float32), y, np.zeros(8000, np.float32)])
    segs, _ = m.transcribe(y, language='en', beam_size=3, condition_on_previous_text=False, without_timestamps=True)
    return ' '.join(x.text for x in segs).strip()
for t in sys.argv[1:]:
    for sp in (0.95, 0.88):
        w, ph = synth(t, 'af_heart', sp); print(t, '|', sp, '|', hear(w), '|', ph)
