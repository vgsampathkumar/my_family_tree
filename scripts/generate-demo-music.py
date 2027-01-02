#!/usr/bin/env python3
"""Generate demo music v2 — catchy, clearly audible, original synthesis."""
import sys, wave
import numpy as np
SR=48000
DURATION=float(sys.argv[1]) if len(sys.argv)>1 else 77.5
OUT=sys.argv[2] if len(sys.argv)>2 else "/tmp/demo-music.wav"
TARGET_RMS_DB=-15.0
PEAK_CEIL=10**(-1.2/20)
rng=np.random.default_rng(20270102)
n=int(SR*DURATION); mix=np.zeros((n,2))
SA=196.0
RAGA={"Sa":1.0,"Ri":9/8,"Ga":5/4,"Pa":3/2,"Dha":5/3,"Ni":15/8,"Sa2":2.0,"Ri2":9/4,"Ga2":5/2}
BPM=100.0; BEAT=60.0/BPM; EIGHTH=BEAT/2
def add(buf,start,pan=0.0,gain=1.0):
    i=int(start*SR)
    if i>=n or start<0: return
    seg=buf[:n-i]*gain
    mix[i:i+len(seg),0]+=seg*np.sqrt((1-pan)/2)
    mix[i:i+len(seg),1]+=seg*np.sqrt((1+pan)/2)
def pluck(freq,dur=1.1):
    t=np.arange(int(SR*dur))/SR; tone=np.zeros_like(t)
    for h,amp in [(1,1.0),(2,0.55),(3,0.34),(4,0.20),(5,0.11),(6,0.06),(7,0.035)]:
        tone+=amp*np.sin(2*np.pi*freq*h*t)*(0.88+0.12*np.sin(2*np.pi*(2.2+h*0.35)*t+h))
    return tone*(1-np.exp(-t*160))*np.exp(-t*3.2)
def tanpura(freq,dur=2.6):
    t=np.arange(int(SR*dur))/SR; tone=np.zeros_like(t)
    for h,amp in [(1,1.0),(2,0.5),(3,0.3),(4,0.16),(5,0.09)]:
        tone+=amp*np.sin(2*np.pi*freq*h*t)*(0.86+0.14*np.sin(2*np.pi*0.8*t+h))
    return tone*(1-np.exp(-t*25))*np.exp(-t*1.15)
def thom(dur=0.42):
    t=np.arange(int(SR*dur))/SR; f=62+55*np.exp(-t*22)
    return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*9)+rng.uniform(-1,1,len(t))*np.exp(-t*55)*0.18
def nam(dur=0.3):
    t=np.arange(int(SR*dur))/SR
    return (np.sin(2*np.pi*392*t)+0.6*np.sin(2*np.pi*588*t)+0.35*np.sin(2*np.pi*784*t))*np.exp(-t*16)*0.55
def manjira(dur=0.5):
    t=np.arange(int(SR*dur))/SR
    return sum(np.sin(2*np.pi*f*t) for f in (5870,7430,8910))/3*np.exp(-t*11)
cycle=[SA/2,SA*0.75,SA,SA/2]; t=0.0; i=0
while t<DURATION:
    add(tanpura(cycle[i%4]),t,pan=-0.3 if i%2==0 else 0.3,gain=0.34); t+=BEAT*2; i+=1
HOOKS=[
 ["Sa","Ri","Ga","Pa","Ni","Sa2","Ni","Pa","Ga","Pa","Ga","Ri","Ga",None,"Ri","Sa"],
 ["Ga","Pa","Ni","Sa2","Ri2","Sa2","Ni","Pa","Dha","Pa","Ga","Pa","Ga","Ri","Sa",None],
 ["Sa","Ga","Pa","Ga","Ni","Pa","Sa2","Ni","Pa","Ga","Ri","Ga","Pa",None,"Ga","Ri"],
 ["Pa","Ni","Sa2","Ga2","Ri2","Sa2","Ni","Pa","Ga","Pa","Dha","Pa","Ga","Ri","Sa","Ri"]]
bar_len=16*EIGHTH; start=1.2; cyc=0
while start+bar_len<DURATION-3.0:
    hook=HOOKS[cyc%len(HOOKS)]; energy=0.75 if cyc==0 else 1.0
    for step,note in enumerate(hook):
        if note is None: continue
        when=start+step*EIGHTH
        freq=SA*RAGA[note] if note in("Sa2","Ri2","Ga2") else SA*2*RAGA[note]
        add(pluck(freq,1.15),when,pan=0.10,gain=0.62*energy)
        if step%4==0: add(pluck(freq/2,1.3),when+EIGHTH,pan=-0.35,gain=0.30*energy)
    add(pluck(SA,2.0),start,gain=0.42*energy)
    add(pluck(SA*1.5,2.0),start+bar_len/2,gain=0.36*energy)
    start+=bar_len; cyc+=1
t=1.2; beat_no=0
while t<DURATION-2.5:
    pos=beat_no%8; energy=0.6 if beat_no<8 else 1.0
    if pos in(0,3,4,6): add(thom(),t,pan=-0.12,gain=0.85*energy)
    if pos in(1,2,5,7): add(nam(),t,pan=0.18,gain=0.5*energy)
    if pos in(0,4): add(manjira(),t,pan=0.38,gain=0.16*energy)
    t+=BEAT; beat_no+=1
add(pluck(SA*2,3.6),DURATION-4.2,gain=0.7)
add(pluck(SA,3.6),DURATION-4.2,pan=-0.2,gain=0.45)
add(manjira(1.4),DURATION-4.2,pan=0.35,gain=0.2)
fi,fo=int(SR*1.2),int(SR*3.0)
mix[:fi]*=np.linspace(0,1,fi)[:,None]; mix[-fo:]*=np.linspace(1,0,fo)[:,None]
for _ in range(8):
    rms=np.sqrt(np.mean(mix**2)); mix*=(10**(TARGET_RMS_DB/20))/rms
    if np.max(np.abs(mix))<=PEAK_CEIL: break
    mix=np.tanh(mix/PEAK_CEIL)*PEAK_CEIL
rms_db=20*np.log10(np.sqrt(np.mean(mix**2))); peak_db=20*np.log10(np.max(np.abs(mix)))
pcm=(np.clip(mix,-1,1)*32767).astype("<i2")
with wave.open(OUT,"wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print(f"wrote {OUT}: {DURATION}s stereo {SR}Hz RMS {rms_db:.1f} dBFS peak {peak_db:.1f} dBFS")
