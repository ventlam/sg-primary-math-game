# 补录音：用 sherpa-onnx 跑和原来同一套模型，合成新加的句子，再用识别模型听一遍核对。
# 中文 matcha-icefall-zh-en + vocos 16k，英文 Kokoro-82M（音色 af_heart），都是 Apache-2.0。
# 先装：pip install sherpa-onnx numpy pypinyin，还要 ffmpeg。模型从 github.com/k2-fsa/sherpa-onnx 的 releases 下载，解压到同一个目录：
#   tts-models/matcha-icefall-zh-en、vocoder-models/vocos-16khz-univ.onnx、tts-models/kokoro-int8-multi-lang-v1_0、asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-int8-2024-07-17
# 用法：python3 tools/voice/sherpa.py <模型目录> <zh|en> <句子清单.json> <写到哪个文件.js>
# 写完以后重新生成录音的目录：node tools/voice/index.mjs
import base64, glob, json, os, re, subprocess, sys, tempfile, wave
import numpy as np, sherpa_onnx as so
from pypinyin import lazy_pinyin

MODELS, LANG, LINES, OUT = sys.argv[1:5]
def find(name):
    r = sorted(glob.glob(os.path.join(MODELS, '**', name), recursive=True))
    if not r: sys.exit('找不到模型文件 ' + name)
    return r[0]
def tts():
    if LANG == 'zh':
        d = os.path.dirname(find('model-steps-3.onnx'))
        m = so.OfflineTtsModelConfig(matcha=so.OfflineTtsMatchaModelConfig(acoustic_model=d + '/model-steps-3.onnx', vocoder=find('vocos*.onnx'), lexicon=d + '/lexicon.txt', tokens=d + '/tokens.txt', data_dir=d + '/espeak-ng-data'), num_threads=2)
        return so.OfflineTts(so.OfflineTtsConfig(model=m, rule_fsts=','.join(f'{d}/{x}-zh.fst' for x in ('phone', 'date', 'number'))))
    d = os.path.dirname(find('voices.bin'))
    m = so.OfflineTtsModelConfig(kokoro=so.OfflineTtsKokoroModelConfig(model=d + '/model.int8.onnx', voices=d + '/voices.bin', tokens=d + '/tokens.txt', data_dir=d + '/espeak-ng-data', lexicon=d + '/lexicon-us-en.txt,' + d + '/lexicon-zh.txt'), num_threads=2)
    return so.OfflineTts(so.OfflineTtsConfig(model=m))
_asr = os.path.dirname(next((x for x in glob.glob(os.path.join(MODELS, '**', 'model.int8.onnx'), recursive=True) if 'sense-voice' in x), None) or sys.exit('找不到识别模型 sense-voice'))
asr = so.OfflineRecognizer.from_sense_voice(model=_asr + '/model.int8.onnx', tokens=_asr + '/tokens.txt', num_threads=2, language=LANG, use_itn=False)
def hear(y, sr):
    s = asr.create_stream(); s.accept_waveform(sr, y); asr.decode_stream(s); return s.result.text
EN = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split()
def words(n):   # 三位以内的数念成什么
    if n > 99: return words(n // 100) + ('百' if LANG == 'zh' else ' hundred') + ((('零' if n % 100 < 10 else '') if LANG == 'zh' else ' ') + words(n % 100) if n % 100 else '')
    a, b = divmod(n, 10)
    if LANG == 'zh': return ('' if a == 0 else '十' if a == 1 else '零一二三四五六七八九'[a] + '十') + ('' if a and not b else '零一二三四五六七八九'[b])
    return EN[n] if n < 20 else ' twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')[a - 1] + (' ' + EN[b] if b else '')
spell = lambda t: re.sub(r' ?\d+ ?' if LANG == 'zh' else r'\d+', lambda m: words(int(m[0])), t)   # 中文里数字两边的空格也去掉，不然会念断
def key(t):   # 中文比拼音（不管声调和标点），英文比单词。数字先换成念法，识别出来写成 10 还是 ten 都算对
    t = spell(t)
    return lazy_pinyin(re.sub(r'[^\u4e00-\u9fff]', '', t)) if LANG == 'zh' else re.sub(r'[^a-z ]', '', t.lower().replace('-', ' ')).split()
def trim(y, sr, th=.012, pre=.05, post=.1):
    e = np.convolve(np.abs(y), np.ones(sr // 100) / (sr // 100), 'same'); ix = np.where(e > e.max() * th)[0]
    return y[max(0, ix[0] - int(pre * sr)):min(len(y), ix[-1] + int(post * sr))]
def norm(y, sr, g=.11):   # 和原来的录音一样响
    y = y / np.sqrt((y[np.abs(y) > np.abs(y).max() * .1] ** 2).mean()) * g; y = np.clip(np.tanh(y * 1.05) / 1.05, -.97, .97)
    k = int(.006 * sr); y[:k] *= np.linspace(0, 1, k); k = int(.04 * sr); y[-k:] *= np.linspace(1, 0, k); return y
def mp3(y, sr):
    with tempfile.TemporaryDirectory() as d:
        w = wave.open(d + '/a.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y * 32767).astype('<i2').tobytes()); w.close()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-codec:a', 'libmp3lame', '-b:a', '40k', d + '/a.mp3'], check=True)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', d + '/a.mp3', '-f', 's16le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout
        return base64.b64encode(open(d + '/a.mp3', 'rb').read()).decode(), np.frombuffer(raw, '<i2').astype(np.float32) / 32768
T, out, bad = tts(), {}, []   # 送去合成的句子先把数字写成念法：英文模型的词典里没有阿拉伯数字，会整个跳过
for t in json.load(open(LINES, encoding='utf-8')):
    first = None
    for speed, text in [(s, spell(t)) for s in (.94, .98, .9, 1.0, .86)] + [(s, spell(t).rstrip('。.')) for s in (.94, .98, .9)]:   # 换几种快慢，再不行就去掉句号试
        a = T.generate(text, sid=0 if LANG == 'zh' else 3, speed=speed); sr = a.sample_rate
        b64, back = mp3(norm(trim(np.array(a.samples, dtype=np.float32), sr), sr), sr); h = hear(back, sr)
        first = first or (b64, h)
        if key(h) == key(t): out[t] = b64; print('ok ', speed, round(len(back) / sr, 2), t); break
    else: out[t] = first[0]; bad.append(t); print('BAD', t, '→', first[1])
open(OUT, 'w', encoding='utf-8').write(f"// 数字列车的{'中' if LANG == 'zh' else '英'}文整句语音，{'悬停提示' if 'tip' in OUT else '到站页、小伙伴和点错了怎么办'}用的句子。由 tools/voice/sherpa.py 合成并核对。\nexport default " + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('写好', len(out), '句，没听清', len(bad))
