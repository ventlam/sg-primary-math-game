# 整句合成：matcha-icefall-zh-en（Apache-2.0）+ vocos 16k（Apache-2.0）。拼音直接给到字，多音字和变调由这边定
import numpy as np, onnxruntime as ort
P='/home/user/zw/dl/pt/'
import json
S=json.load(open(P+'package/split.json'))
o=ort.SessionOptions();o.log_severity_level=3;o.intra_op_num_threads=1
enc=ort.InferenceSession(P+'package/encoder.onnx',o);est=ort.InferenceSession(P+'package/estimator.onnx',o);voc=ort.InferenceSession(P+'vocos.onnx',o)
TOK={}
for l in open(P+'package/tokens.txt',encoding='utf8'):
    k,v=l.rstrip('\n').rsplit(' ',1);TOK[k]=int(v)
SR=16000
def istft(mag,x,y,hop,n):
    spec=(mag*(x+1j*y)).astype(np.complex64) # [bins,T]
    T=spec.shape[1];w=np.hanning(n+1)[:-1];out=np.zeros((T-1)*hop+n);nm=np.zeros_like(out)
    fr=np.fft.irfft(spec.T,n,axis=1)
    for i in range(T):out[i*hop:i*hop+n]+=fr[i]*w;nm[i*hop:i*hop+n]+=w*w
    out/=np.maximum(nm,1e-8);return out[n//2:len(out)-n//2]
def synth(toks,scale=1.0,temp=.667,seed=0,blank=False):
    ids=[TOK[t] for t in toks]
    if blank:
        z=[0]
        for i in ids:z+=[i,0]
        ids=z
    x=np.array([ids],np.int64);mu,cum,frames=enc.run(None,{'x':x,'x_length':np.array([len(ids)],np.int64),'length_scale':np.array([scale],np.float32)})
    F=int(frames[0]);T=-(-F//4)*4;d=np.diff(np.r_[0,cum[0]]).round().astype(int);mu=np.repeat(mu,d,axis=2);mu=np.pad(mu,((0,0),(0,0),(0,max(0,T-mu.shape[2]))))[:,:,:T];mask=np.zeros((1,1,T),np.float32);mask[...,:F]=1
    r=np.random.RandomState(seed);h=(r.randn(1,80,T)*temp).astype(np.float32)
    for te,dt in zip(S['timeEmb'],S['dts']):
        v=est.run(None,{'x':h,'mu':mu,'mask':mask,'temb':np.array([te],np.float32)})[0];h=h+dt*v
    mel=h[:,:,:F]*S['melMul'][0]+S['melAdd'][0]
    mag,a,b=voc.run(None,{'mels':mel.astype(np.float32)});n=(mag.shape[1]-1)*2
    return mel,mag[0],a[0],b[0],n,cum[0],F
if __name__=='__main__':
    for t in (['kai1','men2'],['wo3','kai1','men2',',','ni3','guan1','deng1','.']):
        for bl in(True,False):
            mel,mag,a,b,n,cum,F=synth(t,blank=bl);print(t,bl,mel.shape,n,F,np.round(cum,1)[:20])
