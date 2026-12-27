from world import *
n=112;reset(n=n);mats();N=range(n)
nl=alley(neon=False,bin_=False,pipe=False);kl=key3(60);d=dealer((-1.02,.55,0));coat(d,N,lambda f:.0);t1=62
CC=['#ffc53d','#7a45ff','#ff5b3a','#35b7a0','#4a9bff'];Q=[]
for i,cl in enumerate(CC):
    g=empty('q',loc=(-.42+i*.46,-.75-.12*(i%2),0));h=.62+[.12,-.05,.2,0,.1][i];b=empty('b',parent=g);box('bx',.44,.34,h,mat('c%d'%i,cl,rough=.35,coat=.6),bev=.07,parent=b,loc=(0,0,h/2+.02))
    E_,B_=eyes(b,-.185,(-.09,.09),h*.66,.62,mad=-.1);Q.append((g,b,E_,B_,h))
for i,(g,b,E_,B_,h) in enumerate(Q):
    t=t1+4+i*2;j=lambda f,t=t,i=i:0 if f<t else .34*abs(math.sin((f-t)*.22))*math.exp(-(f-t)/26)
    ease(b,'location',N,lambda f:(0,0,j(f)+.06*abs(math.sin(f*.16+i*1.1))*(f<t1-10)));ease(b,'rotation_euler',N,lambda f:(0,.05*math.sin(f*.16+i*1.1)*(f<t1-6),.18-.3*st(f,t,7)))
    act(E_,B_,N,lambda f,t=t:(-.05+.06*st(f,t,6),.06),bl(8+i*7,40+i*3,t+2,96),lambda f,t=t:.07*st(f,t,4),s=.62,mad=lambda f:-.1)
rc=bpy.data.collections.new('rc')
for o in bpy.data.objects:
    if o.name.startswith(('wall','fl')):rc.objects.link(o)
# one lamp, low on the ground: a shadow for everybody
sp=light('SPOT',(.55,-2.75,.12),(.25,2.2,2.2),0,size=2.1,col='#ffe9c4');sp.data.shadow_soft_size=.03;sp.light_linking.receiver_collection=rc
for f in N:
    o=0 if f<t1 else (.5 if f in(t1,t1+3) else .05 if f in(t1+1,t1+2) else 1);sp.data.energy=2300*o;sp.data.keyframe_insert('energy',frame=f)
    for L_,e_ in((M['L1'],900),(M['L2'],140),(nl,130)):L_.data.energy=e_*(1-.72*(o>.4));L_.data.keyframe_insert('energy',frame=f)
    kl.data.energy=60*(1+.25*(o>.4));kl.data.keyframe_insert('energy',frame=f)
lk=lambda f:(.07+.03*math.sin(f*.12)*(f<30)-.05*st(f,t1+6,8),-.05+.05*st(f,t1+6,8));act(d['E'],d['B'],N,lk,bl(20,t1+1,92),lambda f:.07*st(f,t1,4),lambda f:.28-.3*st(f,t1,4))
ease(d['HD'],'rotation_euler',N,lambda f:(.05,.05*math.sin(f*.06)+.10*st(f,80,8),.28-.24*st(f,t1+6,10)));ease(d['D'],'location',N,lambda f:(-1.02,.55,.02*math.sin(f*.13)))
g=glove(d['D'],'point',1.05,flip=-1);ease(g,'location',N,lambda f:(.72,-.85,1.25+.75*st(f,44,8)-.16*(st(f,t1-3,3)-st(f,t1+2,8))-.7*st(f,t1+18,12)));ease(g,'rotation_euler',N,lambda f:(0,.35+.1*math.sin(f*.3)*(f<t1),0))
ui=light('AREA',(0,-1.0,5.2),(0,0,1),0,size=1.6,col='#9a7bff')
for f in N:ui.data.energy=70*(st(f,14,6)-st(f,t1-4,6));ui.data.keyframe_insert('energy',frame=f)
camera(lambda f:((.2-.3*f/n,-10.9+.4*f/n,2.6),(.02,0,2.9),(0,0,1)),N,lens=56,fstop=3.2);finish('s4',n)
