# The soundtrack: 120 BPM, F minor. Real CC0 recordings (Sonic Pi's library, Kenney's Interface Sounds) + keys and pad made here.
import numpy as np,soundfile as sf
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
SR=48000;N=30*SR;BT=SR//2;rng=np.random.default_rng(7)
SP='aud/sp/etc/samples/%s.flac';KN='aud/ken/addons/kenney_interface_sounds/%s.wav';_c={}
def load(p):
    if p not in _c:
        x,sr=sf.read(p,always_2d=True);x=x.mean(1) if False else x
        x=np.repeat(x,2,1) if x.shape[1]==1 else x[:,:2]
        if sr!=SR:x=resample_poly(x,SR,sr) if SR%sr==0 else resample_poly(x,160,147) if sr==44100 else x
        x=x/np.max(np.abs(x));k=np.argmax(np.abs(x).max(1)>0.02);_c[p]=x[max(0,k-40):]
    return _c[p]
def pitch(x,r):
    n=int(len(x)/r);i=np.arange(n)*r;return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def filt(x,f,t):return sosfilt(butter(2,f,t,fs=SR,output='sos'),x,axis=0)
def put(bus,x,at,g=1,pan=0):
    at=int(at);a=max(0,at);x=x[a-at:];n=min(len(x),N-a)
    if n>0:bus[a:a+n]+=x[:n]*g*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])*1.414
db=lambda d:10**(d/20)
F=lambda f:f/60*SR
def fade(x,a,b):
    x=x.copy();n=int(a*SR);m=int(b*SR);x=x[:n+m];e=np.ones(len(x));e[n:]=np.linspace(1,0,len(x)-n)**2 if len(x)>n else 1;return x*e[:,None]
drum,bass,keys,sfx=[np.zeros((N,2)) for _ in range(4)]
hz=lambda m:440*2**((m-69)/12)
# ---- drums
kick=load(SP%'bd_haus');snap=load(SP%'perc_snap');sn=load(SP%'sn_dolf');h1=load(SP%'hat_tap');h2=load(SP%'hat_gem');op=load(SP%'hat_cab')
kt=[]
BR=[(13,16),(18,20),(25.2,28.2)] # the beat steps back while the hand types or pulls, and lands again on Enter
brk=lambda b:any(a<=b<z for a,z in BR)
on=lambda b:((10<=b<47) or (48<=b<59)) and not brk(b)
for b in range(60):
    if not on(b):continue
    if b not in(22+15,51):put(drum,kick,b*BT,db(-3));kt.append(b*BT)
    if (b%2==1) and not 48<=b<52:put(drum,filt(snap,300,'high'),b*BT,db(-9));put(drum,sn,b*BT,db(-17))
    if 48<=b<52:continue
    put(drum,h2,(b+.5)*BT,db(-15),.15)
    for q in(.25,.75):put(drum,h1,(b+q)*BT+rng.integers(-90,90),db(-23+rng.uniform(-2,2)),-.25)
for q in(46,46.25,46.5,46.75):put(drum,sn,q*BT,db(-16+(q-46)*8))
# before the drop: a pulse, quicker as the menus pile up
for q in[0,1,2,3]+[4+i*.5 for i in range(4)]+[6+i*.25 for i in range(5)]:put(drum,filt(kick,180,'low'),q*BT,db(-13+q*.7))
# ---- harmony: 4 beats each from beat 10, again from 48
CH=[(29,[56,60,63,67]),(25,[56,60,63,65]),(32,[56,60,63,67]),(27,[55,58,61,65])] # Fm9 Dbmaj9 Abmaj7 Eb9
bs=load(SP%'bass_woodsy_c')
def ep(m,d,v):
    t=np.arange(int(d*SR))/SR;o=np.zeros((len(t),2))
    for c,det in((0,-.0012),(1,.0012)):
        w=2*np.pi*hz(m)*(1+det)*t;o[:,c]=np.sin(w+v*1.7*np.exp(-t*7)*np.sin(w)+v*.5*np.exp(-t*22)*np.sin(w*7))
    return o*(np.exp(-t*3.2)*np.minimum(1,t/.003)*np.minimum(1,(d-t)/.03))[:,None]
def pad(ms,d):
    t=np.arange(int(d*SR))/SR;o=np.zeros((len(t),2))
    for m in ms:
        for c in(0,1):
            for det in(-.004,.0,.0045):
                f=hz(m)*(1+det*(1 if c else -1));o[:,c]+=sum(np.sin(2*np.pi*f*k*t+k*1.3+det*900)/k**1.6 for k in range(1,6))
    return filt(o,1500,'low')*(np.minimum(1,t/.08)*np.minimum(1,(d-t)/.12))[:,None]/len(ms)/3
def chord(b,L,i,full=True):
    r,ms=CH[i%4]
    put(keys,pad(ms+[ms[0]+12],L*.5),b*BT,db(-15))
    for q,v,l in((0,1,.55),(.75,.7,.3),(1.5,.85,.4),(2.5,.7,.3),(3.25,.8,.35)):
        if q<L and full:
            for j,m in enumerate(ms):put(keys,ep(m+12*(j==0),l,v),(b+q)*BT+j*60,db(-19)*v,(j-1.5)*.3)
    for q,l in((0,.4),(.5,.2),(1.5,.35),(2.25,.2),(2.5,.25),(3.5,.3)):
        if q<L:put(bass,fade(pitch(bs,hz(r+(12 if q in(2.25,) else 0))/65.3),l*.5,.06),(b+q)*BT,db(-7))
for i,b in enumerate(range(10,46,4)):chord(b,min(4,47-b),i)
chord(52,4,0);chord(56,3,1)
r,ms=CH[0]
for j,m in enumerate([41,53]+ms+[72,77]):put(keys,ep(m,3.4,1.1),59*BT+j*500,db(-15),(j-3.5)*.16)
put(bass,fade(pitch(bs,hz(29)/65.3),1.0,.9),59*BT,db(-7))
# hook: a low held note under the menus
t=np.arange(int(3.95*SR))/SR;dr=np.stack([np.sin(2*np.pi*43.65*t)+.5*np.sin(2*np.pi*87.5*t)+.25*np.sin(2*np.pi*(103.8+k)*t) for k in(0,.6)],1);put(keys,filt(dr,400,'low')*(np.minimum(1,t/.6)*(.35+.65*t/4))[:,None],0,db(-17))
lp=load(SP%'loop_mika');put(keys,filt(lp,350,'high'),10*BT,db(-19));put(keys,filt(lp,350,'high')[:int(16*BT)],26*BT,db(-19));put(keys,fade(filt(lp,350,'high'),4.5*BT/SR,.3),42*BT,db(-19))
# ---- the hand: every sound sits on something the eye sees
K=lambda n:load(KN%n)
def s(n,f,g,p=0,r=1,src=K):put(sfx,pitch(src(n),r) if r!=1 else src(n),F(f),db(g),p)
S=lambda n:load(SP%n)
s('click_003',6,-9);s('drop_001',7,-19,r=1.2)
for i,f in enumerate(np.linspace(18,33,5)):s('tick_001',f,-23,r=1+.04*i)
s('drop_001',36,-19,.1,1.3)
for i,f in enumerate(np.linspace(57,73,10)):s('tick_001',f,-22,.1,1+.03*i)
s('click_003',84,-8,.1)
for i in range(25):s(['tick_002','tick_004'][i%2],90+i*2,-19+i*.22,rng.uniform(-.8,.8),.8+.03*i)
s('perc_impact2',120,-13,0,1,S)
x=filt(S('ambi_swoosh'),300,'high')[::-1];x=x[-int(.75*SR):]*np.linspace(0,1,int(.75*SR))[:,None]**1.5;put(sfx,x,F(239)-len(x),db(-7))
def thock(f,g,r=1,p=0):s('click_005',f,g,p,r);put(sfx,filt(pitch(S('bd_tek'),1.5*r),900,'low'),F(f),db(g-5),p)
thock(252,-5,1,-.3);thock(264,-5,1.06,0);thock(276,-4,.9,.3)
s('perc_impact1',300,-11,0,1,S);s('perc_swoosh',297,-13,0,1.1,S)
s('perc_swash',340,-20,.2,.7,S)
def typ(a,n,p):
    for i in range(n):thock(a+6*i,-12+rng.uniform(-1.5,1.5),rng.uniform(1.25,1.5),p+rng.uniform(-.1,.1))
typ(390,7,.2);thock(480,-8,.95,.2);s('confirmation_001',484,-6,.2)
thock(525,-10,1.1,.1);thock(528,-10,1.2,.15);s('back_002',530,-17,.1)
s('perc_swoosh',545,-20,.2,1.4,S);typ(556,7,.2);thock(600,-8,.95,.2);s('confirmation_001',604,-6,.2)
s('perc_swash',657,-17,0,.8,S);s('tick_002',707,-15,.2)
s('click_002',754,-10,.2)
E=lambda f,a,b,x,y:x+(y-x)*(lambda t:t*t*(3-2*t))(min(1,max(0,(f-a)/(b-a))))
last=0
for f in range(756,834):
    d=max(0,E(f,756,806,0,57)-E(f,806,832,0,10));k=int(d/3.2)
    if k!=last:s('tick_004',f,-14,.2,.9+k*.035);last=k
s('click_002',846,-8,.2,.85);s('confirmation_001',850,-9,.2);s('perc_swoosh',850,-17,.2,1.2,S)
s('perc_swash',950,-17,0,.8,S)
for i in range(4):s('select_00%d'%(i%2+1),960+60*i,-16,-.4,1);s('tick_002',979+60*i,-16,.25)
for i in range(5):s('perc_swoosh',1197+30*i,-17,.3*(-1)**i,1.25+.06*i,S);s('click_002',1200+30*i,-14,0,1+.05*i)
for i in range(5):s('pluck_001',1352+4*i,-17,-.6+.3*i,2**([0,3,5,7,12][i]/12))
x=filt(S('ambi_dark_woosh'),250,'high')[::-1];x=x[-int(.8*SR):]*np.linspace(0,1,int(.8*SR))[:,None]**2;put(sfx,x,F(1440)-len(x),db(-11))
s('perc_impact2',1440,-4,0,.85,S);put(sfx,fade(S('misc_cineboom'),1.2,1.6),F(1440),db(-6));put(sfx,fade(filt(S('drum_splash_soft'),500,'high'),.4,1.2),F(1440),db(-16))
s('tick_002',1472,-18);s('perc_swoosh',1552,-12,0,.9,S);s('pluck_002',1568,-15,-.2);s('confirmation_002',1602,-13,.1);s('tick_002',1624,-18)
# ---- the room, the pump, the mix
ir=rng.standard_normal((int(1.3*SR),2))*np.exp(-np.arange(int(1.3*SR))/SR*5.5)[:,None];ir=filt(filt(ir,400,'high'),6000,'low');ir/=np.sqrt((ir**2).sum(0))
def verb(x,g):return x+np.stack([fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1)*g
duck=np.ones(N);sh=1-.62*np.exp(-np.arange(int(.32*SR))/SR*11)
for k in kt:duck[k:k+len(sh)]=np.minimum(duck[k:k+len(sh)],sh[:max(0,N-k)])
low=np.zeros(N)
for a,z in BR:
    t=np.arange(N)/BT;low=np.maximum(low,np.clip((t-a)/.12,0,1)*np.clip((z-t)/.04,0,1))
low=low[:,None]
music=drum*db(-1)+filt(bass,38,'high')*(duck**1.1)[:,None]*db(-1)+verb(keys,.35)*duck[:,None]*db(4)
music=music*(1-low)+filt(filt(music,420,'low'),60,'high')*low*db(-3)
sf.write('aud/stem_music.wav',music,SR);sx=verb(sfx,.14);sf.write('aud/stem_sfx.wav',sx,SR)
m=music*db(-3)+sx*db(5.5);m[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))[:,None]
m=np.tanh(m*.9)/.9;print('peak',np.abs(m).max());sf.write('aud/mix.wav',m/max(1,np.abs(m).max())*.95,SR,subtype='PCM_24')
rms=lambda x:[round(20*np.log10(np.sqrt((x[i*SR:(i+1)*SR]**2).mean())+1e-9),1) for i in range(30)]
print('music',rms(music));print('sfx  ',rms(sx))
