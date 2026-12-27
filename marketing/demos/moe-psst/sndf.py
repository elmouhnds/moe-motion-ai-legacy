import json,numpy as np
exec(open('snd.py').read().split('# A: the coffee house')[0])
from scipy.signal import lfilter
SC=json.load(open('../three/film/script.json'));AT={};t=0
for n,d in SC['shots']:AT[n]=t;t+=d
TOT=t/24;at=lambda s,f:fr(AT[s]+f)
V={'a':(760,1250,2600),'e':(480,1900,2600),'i':(300,2250,3000),'o':(480,880,2500),'u':(320,760,2300)}
def res(x,f,bw):
    r=np.exp(-np.pi*bw/SR);c=2*r*np.cos(2*np.pi*f/SR);return lfilter([1-r],[1,-c,r*r],x)
def syl(f0,v,d,gl=0,scale=1.,rasp=0.,seed=0):
    n=int(d*SR);tt=np.arange(n)/SR;f=f0*(1+gl*np.linspace(-.5,.5,n))*(1+rasp*.5*np.sin(2*np.pi*31*tt));ph=np.cumsum(f)/SR;s=2*(ph%1)-1;s=np.convolve(s,np.ones(6)/6,'same')
    if rasp:s=s*(1+rasp*np.sign(np.sin(np.pi*ph*2*.5)))
    s=s+.05*rng.normal(0,1,n);o=sum(res(s,F_*scale,b)*g for F_,b,g in zip(V[v],(90,110,170),(1,.75,.4)));e=np.minimum(1,tt/.012)*np.minimum(1,(d-tt)/.03);o=o*e;return o/np.max(np.abs(o)+1e-9)
WHO={'dealer':dict(f0=112,scale=1.02,rasp=.35,sp=.115,g=-9),'dia':dict(f0=205,scale=1.18,rasp=0,sp=.13,g=-11),'star':dict(f0=430,scale=1.5,rasp=0,sp=.12,g=-14),'five':dict(f0=470,scale=1.55,rasp=0,sp=.12,g=-15),'cop':dict(f0=74,scale=.84,rasp=.6,sp=.135,g=-6)}
def talk(b,who,start,txt,maxd,seed):
    w=WHO[who];r=np.random.default_rng(seed);n=max(2,min(int(maxd/w['sp']),round(len(txt.replace(' ',''))/2.3)));q=txt.strip().endswith(('?','؟'));ex=txt.strip().endswith('!')
    voices=[(1,0,0)] if who!='five' else [(1,-.5,0),(1.12,.5,.03),(.89,0,.05),(1.33,.7,.02)]
    for mul,pan,dl in voices:
        t=start+dl*SR
        for i in range(n):
            u=i/max(1,n-1);f=w['f0']*mul*(1+.10*r.uniform(-1,1)+(.34*max(0,u-.6)/.4 if q else (.22*np.sin(u*np.pi) if ex else -.12*u)));v=r.choice(list('aeiou'),p=[.34,.2,.14,.2,.12]);d=w['sp']*r.uniform(.75,1.15)*(1.7 if i==n-1 else 1)
            s=syl(f,v,d,gl=r.uniform(-.12,.12)+(.2 if q and i==n-1 else 0),scale=w['scale'],rasp=w['rasp']);x=np.stack([s,s],1)
            if r.random()<.6:put(b,env(noise(.022,1500,7000),.002,.018),t-.012*SR,db(w['g']-9),pan)
            put(b,x,t,db(w['g']),pan);t+=d*SR*.92+(r.random()<.16)*.05*SR
def build(lang):
    global N;N=int(TOT*SR);mus=np.zeros((N,2));sfx=np.zeros((N,2));vo=np.zeros((N,2));A=sfx
    put(mus,env(noise(TOT,60,420),.4,.6),0,db(-31))
    # sneaking bass, snaps, brushed hat; a darbuka joins with the customers
    wb=[38,41,43,44,43,41,38,36];E8=.375*SR;S5=AT['s5']/24*SR;S6=(AT['s6']+88)/24*SR
    def ba(m,t,g=-8):
        x=filt(pluck(m,.62,.25,.995),900,'low');put(mus,x/np.max(np.abs(x)),t,db(g))
    q=0;t=fr(6)
    while t<S5-.2*SR:
        ba(wb[q%8],t);
        if q%2:put(mus,S('perc_snap'),t,db(-14),.3)
        put(mus,S('drum_cymbal_closed'),t+E8*.66,db(-25),-.3)
        if t>=AT['s2']/24*SR:
            put(mus,S('tabla_ghe2') if q%4==0 else S('tabla_na_s') if q%4 in(1,3) else S('tabla_ke2'),t+(E8*.66 if q%4==1 else 0),db([-10,-15,-20,-14][q%4]),-.1)
        if q%16==12 and t<S5-2*SR:
            for i,m in enumerate((62,63,66)):put(mus,pluck(m,.9,.5),t+i*.11*SR,db(-17),.25)
        t+=E8;q+=1
    t=S6;q=0
    while t<TOT*SR-1.2*SR:
        ba(wb[q%8],t,-7);put(mus,S('perc_snap') if q%2 else S('tabla_ghe2'),t,db(-12),.2 if q%2 else 0);put(mus,S('drum_cymbal_closed'),t+E8*.66,db(-24),-.3);t+=E8;q+=1
    ba(38,TOT*SR-1.15*SR,-5);put(mus,S('drum_cymbal_soft'),TOT*SR-1.15*SR,db(-17))
    def psst(a,g):
        put(vo,env(noise(.03,900,6000),.001,.028),a,db(g-3));put(vo,env(noise(.40,4800,11000),.02,.12),a+.03*SR,db(g));put(vo,env(noise(.03,2500,9000),.001,.028),a+.45*SR,db(g-1))
    psst(at('s1',12),-10);psst(at('s1',29),-8)
    for f in(3,9,17,72):put(A,env(noise(.06,1800,9000),.001,.05),at('s1',f),db(-19),.2)
    def coatwh(a,g=-9):put(A,env(noise(.42,250,3200),.05,.3),a,db(g));put(A,pitch(S('perc_swoosh'),.8),a,db(g-3))
    coatwh(at('s1',57));put(A,S('elec_chime'),at('s1',62),db(-15))
    for i in range(8):put(A,pitch(K('glass_00%d'%(1+i%6)),1.7),at('s1',62+i*2.4),db(-18),-.6 if i%2 else .6)
    def ui(s,a,b):put(A,pitch(S('elec_blip'),.8),at(s,a),db(-19));put(A,env(noise(.2,900,6000),.12,.06),at(s,b),db(-27))
    def keysnd(s,fs):
        for i,f in enumerate(fs):put(A,pitch(K('switch_00%d'%(1+i%5)),rng.uniform(.95,1.15)),at(s,f),db(-15),rng.uniform(-.2,.2))
    def toss(s,a):put(A,pitch(S('perc_swash') if False else S('perc_swoosh'),1.5),at(s,a-8),db(-17));put(A,pitch(K('glass_002'),1.35),at(s,a),db(-9))
    # s2
    for a in(9,21,33):put(A,filt(S('perc_impact1'),1800,'low'),at('s2',a),db(-12),.4);put(A,env(noise(.28,500,1100),.01,.02),at('s2',a-7),db(-26),.4);put(A,K('switch_002'),at('s2',a),db(-13),.4)
    ui('s2',38,86)
    for i in range(15):put(A,pitch(S('elec_tick'),1+.035*i),at('s2',46+i*1.8),db(-21))
    toss('s2',90);put(A,pitch(S('elec_twang'),1.1) if 'elec_twang' else 0,at('s2',94),db(-19));n=int(.5*SR);tt=np.arange(n)/SR;x=np.sin(2*np.pi*np.cumsum(300+900*(tt/.5)**2)/SR);put(A,env(np.stack([x,x],1),.05,.2),at('s2',92),db(-22))
    put(A,S('elec_chime'),at('s2',99),db(-14));put(A,env(noise(.6,400,2400),.35,.2),at('s2',116),db(-19),.5)
    # s3
    ui('s3',14,64);keysnd('s3',[19,20.6,22.2,23.8,34,40,46]);keysnd('s3',[56]);toss('s3',70)
    for f in(70,74):put(A,env(noise(.05,1500,9000),.001,.04),at('s3',f),db(-14),.3)
    for i,m in enumerate((62,66,69,74,78,81)):put(A,pluck(m,1.3,.6,.998),at('s3',76+i*1.3),db(-14),.3-.1*i)
    put(A,S('elec_chime'),at('s3',76),db(-12));
    for i in range(3):put(A,pitch(S('elec_pop'),1+.15*i),at('s3',[77,94,110][i]),db(-17),.3)
    # s4
    ui('s4',12,58);keysnd('s4',[18,21,24,27]);keysnd('s4',[46,50]);put(A,pitch(K('switch_004'),.7),at('s4',56),db(-9))
    put(A,S('perc_door') if False else pitch(S('perc_impact2'),.8),at('s4',62),db(-10));put(A,filt(S('bd_boom'),160,'low'),at('s4',62),db(-6));put(A,env(noise(.7,90,2600),.01,.6),at('s4',65),db(-21))
    for i in range(5):put(A,pitch(S('elec_pop'),1.1+.1*i),at('s4',66+i*2),db(-15),-.3+.2*i)
    # s5: the siren
    n=int((116-6)/24*SR);tt=np.arange(n)/SR;f0=600+190*np.sign(np.sin(2*np.pi*1.05*tt));f0=np.convolve(f0,np.ones(900)/900,'same');ph=np.cumsum(f0)/SR;x=np.sin(2*np.pi*ph)+.35*np.sin(4*np.pi*ph)+.2*np.sin(6*np.pi*ph);g=np.interp(tt,[0,1.6,2.4,4.3,4.6],[.12,.8,1,.45,.3]);x=np.stack([x*.8,x],1)*g[:,None];x=filt(x,2600,'low');put(A,env(x,.1,.35),at('s5',2),db(-19),.35)
    put(A,pitch(S('elec_twang'),.7),at('s5',17),db(-13))
    for i in range(6):put(A,S('bd_boom'),at('s5',27+i*6.05),db(-13+i*1.6),.5-.1*i);put(A,filt(S('perc_impact1'),900,'low'),at('s5',27+i*6.05),db(-16+i),.4)
    coatwh(at('s5',46),-7);put(A,pitch(S('perc_door'),1.2),at('s5',49),db(-10))
    put(A,env(noise(.5,500,6000),.03,.4),at('s5',57),db(-7),-.4);n=int(.34*SR);tt=np.arange(n)/SR;x=np.sin(2*np.pi*np.cumsum(500+2600*(tt/.34)**1.5)/SR);put(A,env(np.stack([x,x],1),.01,.12),at('s5',57),db(-16),-.4)
    n=int(.75*SR);tt=np.arange(n)/SR;x=np.sin(2*np.pi*np.cumsum(1500-900*(tt/.75))/SR);put(A,env(np.stack([x,x],1),.05,.1),at('s5',72),db(-24),-.3)
    put(A,filt(S('elec_wood'),2500,'low'),at('s5',84),db(-13),-.3);put(A,env(noise(.3,500,6000),.02,.2),at('s5',94),db(-11),-.5)
    # s6
    for f in(5,8,12):put(A,filt(S('elec_bong'),300,'high'),at('s6',f),db(-24))
    put(A,pitch(S('perc_bell'),.7),at('s6',16),db(-14));put(A,pitch(S('perc_bell'),.62),at('s6',41),db(-19));put(A,pitch(S('perc_bell'),.8),at('s6',55),db(-15));put(A,pitch(S('elec_pop'),.9),at('s6',59),db(-15),.3)
    for f in(2,60):put(A,env(noise(.06,1800,9000),.001,.05),at('s6',f),db(-19))
    e=SC['end']['at'];put(A,S('drum_cymbal_soft'),at('s6',e),db(-15));put(A,filt(S('bd_boom'),200,'low'),at('s6',e),db(-7));put(A,S('perc_till'),at('s6',e+8),db(-12));put(A,S('elec_chime'),at('s6',e+10),db(-17))
    for i,l in enumerate(SC['lines']):
        if not l.get('psst'):talk(vo,l['who'],at(l['s'],l['a']+1),l[lang],(l['b']-l['a'])/24-.1,100+i)
    # music ducks under a voice
    e=np.abs(vo).max(1);k=int(.12*SR);e=np.convolve(np.minimum(1,e*3),np.ones(k)/k,'same');m=mus*(1-.42*np.clip(e*2.2,0,1))[:,None]
    b=verb(m,.5,.14)*1.0+verb(sfx,.6,.2)*.95+verb(vo,.35,.12)*1.75;f=np.ones(N);k=int(.12*SR);f[-k:]=np.linspace(1,0,k);b=np.tanh(b*f[:,None]*1.1);sf.write(f'../three/film/{lang}.wav',b,SR)
    p=f'../three/film/{lang}.wav';j=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','loudnorm=I=-14:TP=-1.2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;j=json.loads(j[j.rindex('{'):])
    subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-af',f"loudnorm=I=-14:TP=-1.2:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true",'-ar','48000',f'../three/film/{lang}n.wav'],check=True);print(lang,j['input_i'],j['input_tp'],[round(20*np.log10(np.sqrt((z**2).mean())),1) for z in(m,sfx,vo)])
if __name__=='__main__':
    for l in('ar','en'):build(l)
