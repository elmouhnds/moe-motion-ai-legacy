from world import *
n=132;reset(n=n);mats();N=range(n)
alley(neon=False,bin_=False);key3();d=dealer((-.95,0,0));coat(d,N,lambda f:.0)
# the keyframe: moves like a robot, until somebody eases it
K=empty('K');A=empty('A',parent=K);B=empty('B',parent=K);kd=mat('kd','#c9ced8',rough=.3,metal=.35,coat=.6);kv=mat('kv','#7a45ff',rough=.2,coat=1,emit=.35)
r=.7;flat('dia',rnd([(0,-r),(r,0),(0,r),(-r,0)],.1),.2,.06,kd,parent=A)
w=.56;flat('hg',rnd([(-w,-r),(w,-r),(.16,0),(w,r),(-w,r),(-.16,0)],.1),.2,.06,kv,parent=B)
Ea,Ba=eyes(A,-.29,(-.17,.17),.02,1,mad=-.35);Eb,Bb=eyes(B,-.29,(-.19,.19),.44,1.05,mad=-.15)
t1=90   # the coin lands
STP=[(2,9),(14,21),(26,33)]
def kx(f):
    x=3.3
    for i,(a,b) in enumerate(STP):x-=.76*clamp((f-a)/(b-a))
    if f>t1+4:
        t=(f-t1-4)/24;x+= -.0+.32*math.sin(t*4.2)*clamp(t*2)
        x+=2.6*(eio((f-118)/16))
    return x
def kz(f):
    j=0
    for a,b in STP:
        if a<=f<b:j=.16*(1-abs(2*(f-a)/(b-a)-1))
    return .92+j+(.18+.13*math.sin((f-t1)*.23) if f>t1+3 else 0)*st(f,t1+3,10)
ease(K,'location',N,lambda f:(kx(f),-.25,kz(f)))
def kr(f):
    y=0
    for i,(a,b) in enumerate(STP):
        if f>=a:y=(.16 if i%2 else -.16)*(1 if f<b else 0)
    if f>t1+4:y+=.16*math.sin((f-t1)*.175+1)
    return (0,y,-.25+ (4*math.pi*eio((f-t1)/20) if f>t1 else 0))
ease(K,'rotation_euler',N,kr)
ease(A,'scale',N,lambda f:(1,1,1) if f<t1+8 else (.0001,)*3);ease(B,'scale',N,lambda f:(.0001,)*3 if f<t1+8 else (1+.12*math.exp(-(f-t1-8)/6)*math.cos((f-t1)*.9),)*3)
act(Ea,Ba,N,lambda f:(-.03,.03),bl(20,60),lambda f:0,lambda f:-.35);act(Eb,Bb,N,lambda f:(-.03*(f<116)+.05*st(f,116,6),.0),bl(112),lambda f:.05,lambda f:-.12)
lk=lambda f:(.05+.05*st(f,8,8)-.03*st(f,36,6)+.05*st(f,116,8),-.03)
act(d['E'],d['B'],N,lk,bl(16,40,78,110),lambda f:.08*st(f,t1,5),lambda f:.28-.3*st(f,t1+2,6)*(f<126))
ease(d['HD'],'rotation_euler',N,lambda f:(.04,.05*math.sin(f*.06)+.06*st(f,36,6),.22+.18*st(f,8,10)));ease(d['D'],'location',N,lambda f:(-.95,0,.02*math.sin(f*.13)))
g=glove(d['D'],'open',1.05,flip=-1);ease(g,'location',N,lambda f:(.62+.28*st(f,74,8)-.10*st(f,t1-8,4),-.95,1.05+.12*st(f,70,8)+.38*(st(f,t1-9,4)-st(f,t1-2,14))));ease(g,'rotation_euler',N,lambda f:(.0,.9-.7*(st(f,t1-9,4)-st(f,t1-2,14)),0))
c=coin(1,None,1.55)
def cl(f):
    if f<t1-8:return (-.95+.62+.28*st(f,74,8)+.22,-1.05,1.05+.12*st(f,70,8)+.30)
    u=clamp((f-t1+8)/8);a=Vector((.17,-1.05,1.47));b=Vector((kx(t1),-.6,1.0));p=a.lerp(b,u);return (p.x,p.y,p.z+1.0*4*u*(1-u))
ease(c,'location',N,cl);ease(c,'rotation_euler',N,lambda f:(0,0,.5*math.sin(f*.12) if f<t1-8 else (f-t1+8)*.8));ease(c,'scale',N,lambda f:(1.55*(.0001+st(f,66,8)),)*3 if f<t1 else (.0001,)*3)
pf=light('POINT',(1,-1.1,1.1),(0,0,0),0,size=.3,col='#8a5cff')
for f in N:pf.data.energy=260*math.exp(-max(0,f-t1)/7)*(f>=t1);pf.data.keyframe_insert('energy',frame=f)
ui=light('AREA',(0,-1.0,5.2),(0,0,1),0,size=1.6,col='#9a7bff')
for f in N:ui.data.energy=70*(st(f,40,6)-st(f,84,8));ui.data.keyframe_insert('energy',frame=f)
camera(lambda f:((.25-.35*f/n,-10.6+.5*f/n,2.7),(0.08,0,2.95),(0,0,1)),N,lens=56,fstop=2.8);finish('s2',n)
