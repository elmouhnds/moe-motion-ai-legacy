from world import *
n=116;reset(n=n);mats();N=range(n)
nl=alley(neon=False,pipe=False,bin_=False);kl=key3();d=dealer((-.6,.2,0));t0=46;t1=58
op=lambda f:.88*(1-st(f,t0,6)) if f>=t0 else .88;coat(d,N,op,0)
# the price itself, on duty
P=empty('P');PB=empty('PB',parent=P);yl=mat('tag','#ffb829',rough=.35,coat=.5);W,Hh=.92,1.9
tag=[(-W,0),(W,0),(W,Hh),(.42,Hh+.55),(-.42,Hh+.55),(-W,Hh)]
flat('tg',rnd(tag,.16),.12,.05,yl,parent=PB);flat('tk',rnd(tag,.16),.09,.05,M['blk'],off=.07,parent=PB,loc=(0,.02,0))
text('$$$','Lalezar-Regular.ttf',.98,M['blk'],ext=.03,bev=.008,parent=PB,loc=(0,-.17,.36),rot=(TH,0,0))
E_,B_=eyes(PB,-.19,(-.24,.24),1.5,1.35,mad=.42);tube('mo',[(-.16,-.19,1.2),(0,-.19,1.235),(.16,-.19,1.2)],.026,M['blk'],parent=PB)
nv=mat('navy','#13235e',rough=.5,sheen=.3);cap=empty('cap',parent=PB,loc=(0,0,Hh+.42));lathe('c1',[(.01,.0),(.56,.0),(.58,.16),(.78,.34),(.7,.42),(.01,.46)],nv,parent=cap);lathe('c2',[(.585,.02),(.6,.14)],M['blk'],parent=cap,thick=.02)
lathe('pk',[(.5,.02),(.86,-.07)],M['blk'],a0=math.pi*1.12,a1=math.pi*1.88,parent=cap,thick=.03);sphere('bdg',.1,M['chain'],sc=(1,.4,1.1),parent=cap,loc=(0,-.66,.2))
rd=mat('sr','#ff1530',rough=.1,emit=1);bu=mat('sb','#1550ff',rough=.1,emit=1)
sphere('s1',.17,rd,sc=(1,.9,1.1),parent=cap,loc=(-.19,0,.55));sphere('s2',.17,bu,sc=(1,.9,1.1),parent=cap,loc=(.19,0,.55));lathe('sbase',[(.01,.43),(.42,.43),(.42,.5),(.01,.5)],M['met'],parent=cap)
for s in(-1,1):
    b=empty('boot',parent=P);sphere('bt',.24,M['blk'],sc=(.9,1.3,.6),parent=b,loc=(0,-.08,0));tube('lg',[(0,.14,.05),(0,.14,.5)],.1,nv,parent=b)
    ease(b,'location',N,lambda f,s=s:(s*.42,0,.14+(.34*max(0,math.sin(f*.52+(0 if s>0 else math.pi)))*(1-st(f,56,6)))))
px=lambda f:4.3-3.3*clamp((f-26)/32) if f<82 else 1.15
ease(P,'location',N,lambda f:(min(px(f),1.0 if f>57 else 9)-.3*st(f,82,10),-.35,0));ease(PB,'location',N,lambda f:(0,0,.42+.07*abs(math.sin(f*.52))*(f<58)));ease(PB,'rotation_euler',N,lambda f:(0,.09*math.sin(f*.52)*(f<58),-.22-.25*st(f,66,6)+.75*st(f,86,6)-.5*st(f,98,6)))
pl=lambda f:(-.10*(1-st(f,84,5))+.10*st(f,84,5)-.2*st(f,97,5),0);act(E_,B_,N,pl,bl(40,80,94),lambda f:-.02+.12*st(f,72,4),lambda f:.42-.35*st(f,72,4),s=1.3)
Lr=light('SPOT',(3.4,-2.4,3.4),(-.6,1.8,2.4),0,size=1.3,col='#ff1530');Lb=light('SPOT',(3.4,-2.4,3.0),(-.6,1.8,2.2),0,size=1.3,col='#1f50ff')
for f in N:
    v=math.sin(f*.55);a=st(f,8,14);r=max(0,v)**.6;b=max(0,-v)**.6
    for L,x in((Lr,r),(Lb,b)):L.data.energy=2100*a*x;L.data.keyframe_insert('energy',frame=f)
    for m_,x in((rd,r),(bu,b)):i=m_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];i.default_value=.3+7*x;i.keyframe_insert('default_value',frame=f)
    kl.data.energy=75-45*a;kl.data.keyframe_insert('energy',frame=f)
# the dealer: freezes, slams the coat, leaves without the hat
go=lambda f:clamp((f-t1)/7)**2
dx=lambda f:-.6+.22*st(f,t0+3,6)*(f<t1+0)+(.22 if f>=t1 else 0)-5.2*go(f)
ease(d['D'],'location',N,lambda f:(dx(f),.2,.02*math.sin(f*.13)+.42*max(0,math.sin((f-18)/9*math.pi))*(18<f<27)));ease(d['D'],'rotation_euler',N,lambda f:(0,-.12*st(f,t0+3,6)*(f<t1)+.42*min(1,go(f)*4),0));ease(d['D'],'scale',N,lambda f:(1+.35*min(1,go(f)*4)-.06*st(f,t0+3,6),1,1-.12*min(1,go(f)*4)+.03*st(f,t0+3,6)))
lk=lambda f:(-.03+.15*st(f,16,3),0.01);act(d['E'],d['B'],N,lk,lambda f:(1+.22*st(f,18,3))*bl(8)(f),lambda f:.12*st(f,18,3),lambda f:.28-.65*st(f,18,3));ease(d['HD'],'rotation_euler',N,lambda f:(0,.04*math.sin(f*.06),.32*st(f,16,4)))
hw=empty('hatw');hat(hw);H0=(-.95+.1,.2,3.33)
def hl(f):
    if f<t1:return (0,0,-9)
    w=.05*math.sin((f-t1)*.5);fall=max(0,f-t1-15);z=max(.05,3.33+.12*st(f,t1,5)-.045*fall*fall);x=-.58
    if f>=94:return (x-5*clamp((f-94)/8)**2,.0,.1)
    return (x+w,.0,z)
ease(hw,'location',N,hl);ease(hw,'rotation_euler',N,lambda f:(.1*(f<t1+22),-.22*(f<t1+22)+.05*math.sin(f*.6)*(f<t1+22),(f-t1)*.5 if t1<f<t1+22 else 0))
ease(d['HT'],'scale',N,lambda f:(1,1,1) if f<t1 else (.0001,)*3)
g=glove(None,'grip',1.15,flip=-1);ease(g,'location',N,lambda f:(-3.6+2.1*st(f,84,8) if f<94 else hl(f)[0]-.75,-.1,.3));ease(g,'rotation_euler',N,lambda f:(0,TH*.9,0))
camera(lambda f:((.1,-11.6+1.0*eio(f/n),2.6),(.1,0,2.55),(0,0,1)),N,lens=56,fstop=3.2);finish('s5',n)
