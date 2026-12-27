import numpy as np,os,subprocess
os.chdir('../qvid')
src=open('mixb.py').read().split('# ---- the beat')[0];exec(src)
import soundfile as sf
fr=lambda f:f/24*SR
def mk(sec):
    global N;N=int(sec*SR);return np.zeros((N,2))
def pluck(m,sec=1.4,bright=.5,dec=.996):
    p=int(SR/hz(m));b=rng.uniform(-1,1,p);b=np.convolve(b,[bright,1-bright],'same');o=np.empty(int(sec*SR))
    for i in range(0,len(o),p):
        o[i:i+p]=b[:len(o[i:i+p])];b=dec*(.5*b+.5*np.roll(b,1))
    o=o/np.max(np.abs(o));return np.stack([o,o],1)*np.linspace(1,0,len(o))[:,None]**.5
def noise(sec,lo,hi):
    x=rng.normal(0,1,(int(sec*SR),2));x=filt(filt(x,lo,'high'),hi,'low');return x/np.max(np.abs(x))
def env(x,a,d):
    n=len(x);t=np.arange(n)/SR;return x*(np.minimum(1,t/a)*np.minimum(1,(n/SR-t)/d).clip(0))[:,None]
def verb(x,sec=.5,wet=.2):
    ir=rng.normal(0,1,(int(sec*SR),2))*np.exp(-np.arange(int(sec*SR))/SR*7/sec)[:,None];ir=filt(ir,5000,'low');w=np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1);return x+w/np.max(np.abs(w)+1e-9)*np.max(np.abs(x))*wet
def save(b,name):
    f=np.ones(len(b));k=int(.25*SR);f[-k:]=np.linspace(1,0,k);b=np.tanh(b*f[:,None]*1.1);p=f'../three/{name}.wav';sf.write(p,b,SR)
    subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-af','loudnorm=I=-15:TP=-1.5:LRA=9','-ar','48000',f'../three/{name}n.wav'],check=True)
# A: the coffee house
b=mk(7.0);put(b,env(noise(7,200,1400),.4,.6),0,db(-37))
for q,(m) in enumerate([53,54,57,58,60,58,57,54,53]):   # hijaz, an oud
    put(b,pluck(m-5,1.6,.35),fr(40)+q*.25*SR+(.012*SR if q%2 else 0),db(-11),-.2);put(b,pluck(m-5.03,1.6,.35),fr(40)+q*.25*SR+.006*SR,db(-14),.2)
put(b,pluck(41,2.6,.3,.998),fr(40),db(-9));put(b,pluck(41,2.6,.3,.998),fr(124),db(-8));put(b,pluck(53,2.4,.35),fr(124),db(-10))
for q in range(9):
    t=fr(40)+q*.5*SR
    if t<6.2*SR:put(b,S('tabla_ghe2') if q%2==0 else S('tabla_na_s'),t,db(-13 if q%2==0 else -17),.1)
    if t<6.2*SR:put(b,S('tabla_ke2'),t+.25*SR,db(-22),-.3)
put(b,env(noise(.9,300,2600),.7,.12),fr(26)-.9*SR,db(-20))
put(b,pitch(S('perc_bell'),.55),fr(26),db(-10));put(b,S('perc_impact1'),fr(26),db(-11));put(b,filt(S('elec_bong'),200,'high'),fr(26),db(-15))
for i in range(12):put(b,pitch(K('glass_00%d'%(1+i%6)),rng.uniform(.95,1.5)),fr(27+i*1.6+rng.uniform(0,1)),db(-9-i*1.0),rng.uniform(-.7,.7))
put(b,pitch(K('glass_002'),1.5),fr(100),db(-8));put(b,S('elec_chime'),fr(101),db(-15));save(verb(b,.45,.22),'A')
# B: the alley
b=mk(7.5);put(b,env(noise(7.5,60,500),.3,.6),0,db(-25));put(b,env(fade(S('ambi_drone'),7,.5),.5,.5) if len(S('ambi_drone'))>SR else S('ambi_drone'),0,db(-21))
for f in(3,9,17,88):put(b,env(noise(.06,1800,9000),.001,.05),fr(f),db(-20),.2);put(b,K('switch_002'),fr(f),db(-20),.2)
def psst(at,g):
    put(b,env(noise(.03,900,6000),.001,.028),at,db(g-3));x=noise(.42,4800,11000);put(b,env(x,.02,.12),at+.03*SR,db(g));put(b,env(noise(.03,2500,9000),.001,.028),at+.47*SR,db(g-1))
psst(fr(14),-13);psst(fr(34),-11)
wb=[38,41,43,44,43,41];
for q in range(16):
    t=q*.375*SR+fr(2)
    x=filt(pluck(wb[q%6]-0,.6,.2,.994),700,'low');x=x/np.max(np.abs(x));put(b,x,t,db(-10));
    if q%2:put(b,S('perc_snap'),t,db(-17),.3)
    put(b,S('drum_cymbal_closed'),t+(.25*SR),db(-27),-.3)
put(b,env(noise(.4,250,3200),.05,.3),fr(60),db(-9));put(b,pitch(S('perc_swoosh'),.8),fr(60),db(-12))
for i in range(8):put(b,pitch(S('elec_triangle'),1+.09*i),fr(64+i*2),db(-19-i*.5),-.7 if i<4 else .7);put(b,pitch(K('glass_00%d'%(1+i%6)),1.7),fr(65+i*3),db(-20),-.6 if i%2 else .6)
put(b,S('perc_bell2') if False else S('elec_chime'),fr(66),db(-17));psst(fr(121),-17);save(verb(b,.7,.28),'B')
# C: the pool
b=mk(7.5);w=noise(7.5,300,2600);lf=.55+.45*np.sin(np.arange(len(w))/SR*2*np.pi*.45);put(b,w*lf[:,None],0,db(-33))
for i in range(9):put(b,pitch(S('elec_blup') if i%2 else K('drop_00%d'%(1+i%4)),rng.uniform(.6,.95)),fr(6+i*19+rng.uniform(0,6)),db(-23),rng.uniform(-.7,.7))
CH=[[60,64,67,69],[57,60,64,69],[62,65,69,72],[55,59,62,65]]
for q in range(15):      # a ukulele, swung
    c=CH[(q//4)%4];t=q*.46*SR+fr(1);
    for k_,m in enumerate(c):put(b,pluck(m+7,.8,.55,.99),t+k_*.012*SR,db(-17),-.15+.1*k_)
    for k_,m in enumerate(c[::-1]):put(b,pluck(m+7,.35,.5,.985),t+.30*SR+k_*.008*SR,db(-22),.2)
    if q%2==0:put(b,filt(pluck(c[0]-17,.9,.2,.994),500,'low')*2,t,db(-11))
    put(b,S('perc_snap'),t+.0,db(-24)) if q%2 else None
for i,m in enumerate([79,81,84,81,79,76,79]):
    n=int(.34*SR);tt=np.arange(n)/SR;x=np.sin(2*np.pi*hz(m+0)*tt+.25*np.sin(2*np.pi*5.5*tt))+.04*rng.normal(0,1,n);x=np.stack([x,x],1);put(b,env(x,.04,.09),fr(24)+[0,.46,.92,1.84,2.3,2.76,3.68][i]*SR,db(-19))
put(b,pitch(S('elec_pop'),.8),fr(17),db(-16));put(b,pitch(S('elec_pop'),1.1),fr(41),db(-16));save(verb(b,.35,.15),'C')
