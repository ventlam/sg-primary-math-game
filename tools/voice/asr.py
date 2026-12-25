import sherpa_onnx,numpy as np
A='/home/user/zw/dl/pt/asr/package/'
rec=sherpa_onnx.OnlineRecognizer.from_zipformer2_ctc(tokens=A+'tokens.txt',model=A+'model.int8.onnx',num_threads=2,sample_rate=16000,feature_dim=80,decoding_method='greedy_search')
def asr(y,sr=16000):
    s=rec.create_stream();s.accept_waveform(sr,np.concatenate([np.zeros(int(sr*.4)),y,np.zeros(int(sr*.9))]).astype(np.float32));s.input_finished()
    while rec.is_ready(s):rec.decode_stream(s)
    return rec.get_result(s)
