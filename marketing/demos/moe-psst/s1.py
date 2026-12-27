from world import *
n=132;reset(n=n);mats();N=range(n)
nl=alley(n=N,flick=lambda f:.12 if f in(3,4,9,10,11,17,72,73) else 1);key3();d=dealer()
f1=58
op=lambda f:1.0*(1-math.exp(-6*max(0,(f-f1)/24))*math.cos(max(0,(f-f1)/24)*11)) if f>f1 else -.03*st(f,48,8)
coat(d,N,op,f1)
lk=lambda f:(-.055*st(f,8,5)+.12*st(f,26,5)-.065*st(f,42,6),0)
act(d['E'],d['B'],N,lk,bl(22,46,96),lambda f:.07*st(f,f1,6)+(.05*abs(math.sin((f-100)*.35)) if 100<f<118 else 0))
ease(d['HD'],'rotation_euler',N,lambda f:(0,.05*math.sin(f*.05)+.1*st(f,100,10),lk(f)[0]*2.8))
ease(d['D'],'location',N,lambda f:(0,0,.02*math.sin(f*.13)))
# a finger to the lips, then both hands take the coat and open it
g=glove(d['D'],'point',1.05);ease(g,'location',N,lambda f:(-.02+.1*lk(f)[0],-.75,1.0+1.03*st(f,2,9)-4*st(f,44,16)));ease(g,'rotation_euler',N,lambda f:(-.1,-.16+.1*math.sin(f*.5)*(f<44),0))
for s in(-1,1):
    h=glove(d['D'],'grip',1.0,flip=-s)
    def L(f,s=s):
        a=1.95*op(f);x0,y0=-s*.86,-.8;ca,sa=math.cos(s*a),math.sin(s*a);return (s*.86+x0*ca-y0*sa,-.02+x0*sa+y0*ca-.12,1.25-2.2*(1-st(f,44,7)))
    ease(h,'location',N,L);ease(h,'rotation_euler',N,lambda f:(0,s*1.35,0))
def cam(f):
    u=eio((f-46)/30);v=f/n;return ((.5*(1-u)-.1*v,-5.7-5.5*u-.35*v*(1-u)+.4*v*u,2.5-.2*u),(.05*(1-u),0,3.0-.42*u),(0,0,1))
camera(cam,N,lens=56,fstop=2.0);finish('s1',n)
