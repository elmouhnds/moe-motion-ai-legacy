# "Blink": 120 BPM, a street maqsum on F hijaz. Real CC0 recordings (Sonic Pi's library, Kenney's Interface Sounds) + keys and pad made here.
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

S=lambda n:load(SP%n);K=lambda n:load(KN%n)
def s(n,f,g,p=0,r=1,src=K):put(sfx,pitch(src(n),r) if r!=1 else src(n),F(f),db(g),p)
# ---- the beat: maqsum, Dum tek - tek Dum - tek -, on a kick and a darbuka
kick=S('bd_haus');k8=S('bd_808');tek=S('tabla_na_s');tek2=S('tabla_te1');ka=S('tabla_ke2');dum=S('tabla_ghe2');snap=S('perc_snap');h2=S('hat_gem');sn=S('sn_dolf');kt=[]
BR=[(8.55,10),(13.75,15.8),(24.5,26.2),(28.9,29.87)]
brk=lambda b:any(a<=b<z-.01 for a,z in BR)
on=lambda b:((7<=b<44.9) or (50<=b<59)) and not brk(b)
def D(b,g=0):put(drum,kick,b*BT,db(-3+g));put(drum,filt(dum,90,'high'),b*BT,db(-9+g),-.15);kt.append(int(b*BT))
def T(b,g=0,r=1.):put(drum,filt(pitch(tek,1.12*r),250,'high'),b*BT+rng.integers(-60,60),db(-6+g),.18)
def k(b,g=0):put(drum,filt(pitch(ka,1.3),500,'high'),b*BT+rng.integers(-120,120),db(-17+g+rng.uniform(-2,2)),-.3)
for bar in range(0,60,4):
    for q,fn in((0,D),(.5,T),(1.5,T),(2,D),(3,T)):
        if on(bar+q):fn(bar+q)
    for i in range(16):
        q=bar+i/4
        if on(q):
            if i%4 in(1,3):k(q)
            if i in(6,14):put(drum,pitch(tek2,1.2),q*BT,db(-15),.3)
    for q in(1,3):
        if on(bar+q):put(drum,filt(snap,300,'high'),(bar+q)*BT,db(-9));put(drum,sn,(bar+q)*BT,db(-19))
    for q in(.5,1.5,2.5,3.5):
        if on(bar+q):put(drum,h2,(bar+q)*BT,db(-17),.2)
for a,z in BR:
    for q in np.arange(np.ceil(a*4)/4,z-.1,.25):k(q,3 if q%1==.5 else -1)
# the tag swings alone: claps and one low drum
for q in(.5,1.5,2.5,3.25):put(drum,filt(snap,300,'high'),q*BT,db(-11))
for q in(.47,2):put(drum,k8,q*BT,db(-7))
for i in range(6):put(drum,tek2,(6+i/6)*BT,db(-17+i*1.6),-.4+i*.16)
for i in range(4):put(drum,sn,(40+i/4)*BT,db(-17+i*2.2))
# FREE, for now: half time, then a clock and a heart while the price walks back
for i,b in enumerate([45,46,47,48,49]):put(drum,filt(kick,160,'low'),b*BT,db(-6+i*.6));put(drum,filt(kick,160,'low'),(b+.3)*BT,db(-10+i*.6))
for i in range(20):put(drum,K('tick_00%d'%([1,4][i%2])),(45+i/4)*BT,db(-17+i*.35),(-1)**i*.35)
# ---- 808 under it, F F Gb F | F F Ab Gb
R=[29,29,30,29,29,29,32,30]
def sub(m,d,g):
    t=np.arange(int(d*SR))/SR;f=hz(m)*(1+.5*np.exp(-t*38));w=2*np.pi*np.cumsum(f)/SR;x=np.tanh(1.9*np.sin(w))*.6+.12*np.sin(2*w);return np.stack([x,x],1)*(np.exp(-t*1.6)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.03))[:,None]*g
for b in range(7,59):
    r=R[((b-8)//2)%8]
    if b>=41 and b<45:
        if b==41:put(bass,sub(29,1.9,1),b*BT,db(-4))
        continue
    for q,l in((0,.42),(.75,.2)):
        if on(b+q):put(bass,sub(r+(12 if q else 0),l,1),(b+q)*BT,db(-6 if q==0 else -12))
# ---- the reed: a short line in hijaz, only between the words
def reed(m0,m1,d,v):
    t=np.arange(int(d*SR))/SR;f=hz(m1)+(hz(m0)-hz(m1))*np.exp(-t*60);f=f*(1+.006*np.sin(2*np.pi*6*t)*np.minimum(1,t/.12));o=np.zeros((len(t),2))
    for c,det in((0,-.0018),(1,.0018)):
        w=2*np.pi*np.cumsum(f*(1+det))/SR;o[:,c]=sum(np.sin(w*n)*a for n,a in((1,.5),(2,.8),(3,.75),(4,.4),(5,.35),(6,.16),(7,.12)))
    return filt(filt(o,350,'high'),3400,'low')*(np.minimum(1,t/.008)*np.minimum(1,(d-t)/.03)*(.75+.25*np.exp(-t*9)))[:,None]*v
A=[(0,65),(.5,66),(.75,65),(1.5,69),(2,66),(2.5,65)];Bq=[(0,72),(.5,70),(1,69),(1.5,66),(2,65),(2.5,66),(3,65)]
def line(b,L,g):
    pv=L[0][1]
    for i,(q,m) in enumerate(L):
        nx=L[i+1][0] if i+1<len(L) else q+.7
        if on(b+q):put(keys,reed(pv,m,min(.42,(nx-q)*.5*.92),1),(b+q)*BT,db(g),-.12)
        pv=m
for b,L in((10,Bq),(16,A),(20,Bq),(30.2,A),(32,A),(36,Bq),(50,A),(54,Bq)):line(b,L,-17)
def stab(b,ms,g):
    for j,m in enumerate(ms):
        t=np.arange(int(.32*SR))/SR;x=sum(np.sin(2*np.pi*hz(m)*n*t+j)/n for n in range(1,7))*np.exp(-t*11)*np.minimum(1,t/.004);put(keys,filt(np.stack([x,x],1),2600,'low'),b*BT+j*40,db(g),(j-1)*.4)
for b in range(7,59):
    for q in(.5,1.5):
        if b%4==3 and on(b+q-1):stab(b+q-1,[53,57,60],-21)
for j,m in enumerate([41,53,60,65,69]):put(keys,reed(m,m,.9,1)*np.linspace(1,0,int(.9*SR))[:,None]**1.5,59*BT,db(-22),(j-2)*.2)
put(bass,sub(29,1.0,1),59*BT,db(-4));put(drum,kick,59*BT,db(-3))
# a low held note while the price comes back
t=np.arange(int(2.5*SR))/SR;dr=np.stack([np.sin(2*np.pi*43.65*t)+.5*np.sin(2*np.pi*(46.2+q)*t) for q in(0,.4)],1);put(keys,filt(dr,300,'low')*(.3+.7*t/2.5)[:,None],45*BT,db(-15))
# ---- the hand
def thock(f,g,r=1,p=0):s('click_005',f,g,p,r);put(sfx,filt(pitch(S('bd_tek'),1.5*r),900,'low'),F(f),db(g-5),p)
def typ(a,n,p,st):
    for i in range(n):thock(a+st*i,-12+rng.uniform(-1.5,1.5),rng.uniform(1.25,1.5),p+rng.uniform(-.1,.1))
for b in(112,210,372,540,720,840,960,1080,1230,1350):s('perc_swoosh',b-5,-19,0,1.9,S);s('click_002',b,-19,0,.7)
s('perc_swoosh',2,-15,.2,.8,S);put(sfx,fade(S('perc_till'),.9,.5),F(14),db(-9),.2)
thock(174,-5,1,-.3);thock(186,-5,1.06,0);thock(198,-4,.9,.3)
s('perc_impact1',212,-11,0,1,S);typ(258,7,.2,5);thock(300,-7,.95,.2);s('confirmation_001',303,-7,.2);put(sfx,fade(S('vinyl_scratch'),.35,.2),F(299),db(-15),.1)
Ez=lambda f,a,b,x,y:x+(y-x)*(lambda t:t*t*(3-2*t))(min(1,max(0,(f-a)/(b-a))))
s('tick_002',392,-15,.2);s('click_002',412,-10,.2);last=0
for f in range(414,472):
    d=max(0,Ez(f,414,452,0,57)-Ez(f,452,470,0,10));q=int(d/3.2)
    if q!=last:s('tick_004',f,-14,.2,.9+q*.035);last=q
s('click_002',474,-8,.2,.85);s('perc_swash',480,-11,.3,.9,S);s('confirmation_001',478,-12,.2)
for a,n in((546,4),(604,5),(664,5)):typ(a,n,.2,5)
for i in range(3):s('select_00%d'%(i%2+1),576+60*i,-15,.2,1+.06*i)
typ(736,4,.2,2);typ(750,3,.2,6);thock(786,-7,.95,.2);s('confirmation_001',789,-7,.2)
typ(846,4,.2,5);thock(890,-7,1,-.4);thock(895,-6,.92,-.3);s('confirmation_001',899,-7,.2);s('drop_001',900,-12,.2,.8)
for i in range(4):s('select_00%d'%(i%2+1),961+30*i,-15,-.4,1+.05*i);s('tick_002',969+30*i,-15,.25)
for i in range(5):s('perc_swoosh',1077+30*i,-17,.3*(-1)**i,1.25+.06*i,S);s('click_002',1080+30*i,-13,0,1+.05*i)
s('perc_impact2',1231,-4,0,.85,S);put(sfx,fade(S('misc_cineboom'),1.0,1.4),F(1231),db(-7));s('drop_001',1292,-9,0,.7)
for i,f in enumerate((1360,1390,1420,1450)):put(sfx,fade(pitch(S('perc_till'),1+.05*i),.45,.25),F(f),db(-13+i*1.6),.3);s('perc_impact2',f,-16+i*1.5,.2,.8,S)
x=filt(S('ambi_dark_woosh'),250,'high')[::-1];x=x[-int(.9*SR):]*np.linspace(0,1,int(.9*SR))[:,None]**2;put(sfx,x,F(1500)-len(x),db(-10))
s('perc_impact2',1501,-6,0,.9,S);put(sfx,fade(filt(S('drum_splash_soft'),500,'high'),.3,1.0),F(1501),db(-17));s('pluck_002',1512,-15,-.2);s('confirmation_002',1554,-12,.1);s('tick_002',1580,-17);s('click_002',1680,-17,-.3,.7)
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
sf.write('aud/stemb_music.wav',music,SR);sx=verb(sfx,.14);sf.write('aud/stemb_sfx.wav',sx,SR)
m=music*db(-3)+sx*db(5.5);m[-int(.25*SR):]*=np.linspace(1,0,int(.25*SR))[:,None]
m=np.tanh(m*.9)/.9;print('peak',np.abs(m).max());sf.write('aud/mixb.wav',m/max(1,np.abs(m).max())*.95,SR,subtype='PCM_24')
rms=lambda x:[round(20*np.log10(np.sqrt((x[i*SR:(i+1)*SR]**2).mean())+1e-9),1) for i in range(30)]
print('music',rms(music));print('sfx  ',rms(sx))
