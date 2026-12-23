# 音乐一整圈 + 音效；盖章时音乐让一让，和游戏里一样。
import json,os,sys,wave
import numpy as np
V=os.path.dirname(os.path.abspath(__file__))+'/'
W=V+'clips/'+os.environ.get('FILM','main')+'/'
SR=48000; frames=int(sys.argv[2]) if len(sys.argv)>2 else 3656; n=round(frames/60*SR)
w=wave.open(V+'music.wav'); assert (w.getframerate(),w.getnchannels())==(SR,2)
raw=w.readframes(w.getnframes()); sw=w.getsampwidth()
b=(np.frombuffer(raw,'<i2')/32768 if sw==2 else np.frombuffer(raw,np.uint8).reshape(-1,3).astype(np.int32)@np.array([1,256,65536])) .astype(float)
if sw==3: b=np.where(b>=2**23,b-2**24,b)/2**23
b=b.reshape(-1,2)[SR//2:]; b=b[:n] if len(b)>=n else np.pad(b,((0,n-len(b)),(0,0)))
s=np.fromfile(W+'sfx.f32','<f4')[:n]; s=np.pad(s,(0,n-len(s)))
g=np.ones(n); k=1-np.exp(-1/(SR*np.array([.015,.3]))); target=np.ones(n); rate=np.full(n,k[1])
for t in json.load(open(W+'ducks.json')):
    a=int(t*SR); target[a:a+int(.45*SR)]=.25; rate[a:a+int(.45*SR)]=k[0]
v=1.
for i in range(n): v+=(target[i]-v)*rate[i]; g[i]=v
music=float(sys.argv[1]) if len(sys.argv)>1 else .42
m=b*g[:,None]*music+s[:,None]
f=int(.42*SR); m[-f:]*=(np.cos(np.linspace(0,np.pi,f))[:,None]+1)/2
rms=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9)
print('音乐 RMS %.1f dB  音效峰值 %.2f  混合峰值 %.2f'%(rms(b*music),abs(s).max(),abs(m).max()))
m.astype('<f4').tofile(W+'mix.f32')
