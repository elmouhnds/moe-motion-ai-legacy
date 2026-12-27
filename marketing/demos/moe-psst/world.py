from lib import *
import lib
TH=math.pi/2
def flat(name,pts,ext,bev,m,off=0,parent=None,loc=(0,0,0),holes=(),rot=(TH,0,0)):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=ext;c.bevel_depth=bev;c.bevel_resolution=4;c.offset=off
    for P in (pts,*holes):
        sp=c.splines.new('POLY');sp.points.add(len(P)-1);sp.use_cyclic_u=True
        for a,p in zip(sp.points,P):a.co=(*p,0,1)
    return obj(name,c,m,parent=parent,loc=loc,rot=rot)
def rnd(pts,r,n=6):
    """round the corners of a polygon"""
    o=[];L=len(pts)
    for i in range(L):
        p=Vector(pts[i]);a=Vector(pts[i-1])-p;b=Vector(pts[(i+1)%L])-p;ra=min(r,a.length*.45,b.length*.45);A=p+a.normalized()*ra;B=p+b.normalized()*ra
        for k in range(n+1):t=k/n;q=(1-t)**2*A+2*t*(1-t)*p+t*t*B;o.append((q.x,q.y))
    return o
M={}
def mats():
    M['cloth']=mat('cloth','#a5793f',rough=.85,sheen=.5,bump=(120,.18));M['clod']=mat('clod','#5f4120',rough=.85,sheen=.4,bump=(120,.18));M['lin']=mat('lin','#4a1fd0',rough=.45,sheen=.6,emit=.25,ecol='#5b2be8',coat=.2)
    M['hat']=mat('hat','#2a2230',rough=.8,sheen=.6,bump=(90,.15));M['band']=mat('band','#d9a13a',rough=.3,metal=.6);M['white']=mat('white','#fbfaf6',rough=.28,coat=.7);M['blk']=mat('blk','#0c0b10',rough=.25,coat=.6)
    M['shirt']=mat('shirt','#17131f',rough=.8);M['chain']=mat('ch','#f0c15a',rough=.2,metal=1);M['hi']=mat('hi','#ffffff',emit=3);M['met']=mat('met','#2a2f36',rough=.35,metal=.9);M['bin']=mat('bin','#2f7a62',rough=.4,metal=.3)
    M['glove']=mat('glove','#f7f4ee',rough=.6,sheen=.3)
    for i,c in enumerate(['#ffb829','#ff5b3a','#37d6a0','#46a6ff','#ff6fb0','#ffe25a','#8effd0','#ff9a3d']):M[i]=mat('m%d'%i,c,rough=.2,emit=1.7,ecol=c,coat=.5)
def alley(neon=True,pipe=True,bin_=True,w=20,n=range(1),flick=lambda f:1):
    bk=mat('brick','#3a2a38',rough=.75);nt=bk.node_tree;br=nt.nodes.new('ShaderNodeTexBrick');co=nt.nodes.new('ShaderNodeTexCoord');br.inputs['Scale'].default_value=1.6;br.inputs['Color1'].default_value=hexc('#543649');br.inputs['Color2'].default_value=hexc('#392a3b');br.inputs['Mortar'].default_value=hexc('#19131b');br.inputs['Mortar Size'].default_value=.022
    P=nt.nodes['Principled BSDF'];nt.links.new(co.outputs['Object'],br.inputs['Vector']);nt.links.new(br.outputs['Color'],P.inputs['Base Color']);bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.7;bp.inputs['Distance'].default_value=.04;bp.invert=True;nt.links.new(br.outputs['Fac'],bp.inputs['Height']);nt.links.new(bp.outputs['Normal'],P.inputs['Normal'])
    plane('wall',w,14,bk,loc=(0,2.2,5),rot=(TH,0,0));plane('fl',w,16,mat('wet','#0d0b12',rough=.09,bump=(2.2,.35)),loc=(0,-3,0))
    if pipe:
        tube('pipe',[(-2.05,1.95,0),(-2.05,1.95,9)],.09,M['met'])
        for z in(1.2,3.4,5.6):lathe('j',[(.13,-.08),(.13,.08)],M['met'],loc=(-2.05,1.95,z),thick=.02)
    if bin_:trash((2.6,1.35,0))
    nl=light('AREA',(0,1.6,4.9) if neon else (-2.6,1.7,5.2),(0,-1,1.5),160 if neon else 130,size=1.8,col='#ff3d7f')
    if neon:
        ne=mat('neon','#ff3d7f',emit=4,ecol='#ff2f74');text('Psst!','Lalezar-Regular.ttf',1.2,ne,ext=.03,bev=.02,loc=(-.02,2.05,4.62),rot=(TH,.08,0))
        i=ne.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
        for f in n:
            nl.data.energy=160*flick(f);nl.data.keyframe_insert('energy',frame=f);i.default_value=4*flick(f);i.keyframe_insert('default_value',frame=f)
    world('#0d0a18',.5);return nl
def trash(loc,s=1):
    g=empty('trash',loc=loc);g.scale=(s,s,s);lathe('bin',[(.01,.02),(.36,.02),(.42,1.0),(.45,1.0),(.45,1.03),(.4,1.03),(.35,.1),(.01,.1)],M['bin'],parent=g)
    for z in(.3,.62):lathe('rb',[(.36+.06*z,z-.02),(.385+.06*z,z),(.36+.06*z,z+.02)],M['bin'],parent=g)
    l=empty('lid',parent=g,loc=(0,0,1.03));lathe('lid',[(.01,.2),(.3,.14),(.47,0),(.47,-.05)],M['bin'],parent=l,thick=.015);tube('h',[(-.1,0,.17),(-.1,0,.27),(.1,0,.27),(.1,0,.17)],.02,M['met'],parent=l)
    return g,l
def eyes(parent,y,xs,z,s=1,brow=True,mad=.28):
    E=[];B=[]
    for k,x in enumerate(xs):
        e=empty('e',parent=parent,loc=(x,y,z));sphere('ey',.105*s,M['blk'],sc=(.72,.3,1.15),parent=e);sphere('hi',.03*s,M['hi'],parent=e,loc=(.025*s,-.035*s,.05*s));E.append((e,x,y,z))
        if brow:
            b=tube('br',[(-.1*s,0,0),(.1*s,0,0)],.024*s,M['blk'],parent=parent,loc=(x,y-.02*s,z+.22*s),rot=(0,mad*(1 if k==0 else -1),0));B.append((b,x,y-.02*s,z+.22*s,1 if k==0 else -1))
    return E,B
def act(E,B,N,look,blink,lift=lambda f:0,mad=lambda f:.28,s=1):
    for e,x,y,z in E:
        ease(e,'location',N,lambda f:(x+look(f)[0]*s,y,z+look(f)[1]*s));ease(e,'scale',N,lambda f:(1,1,blink(f)))
    for b,x,y,z,k in B:
        ease(b,'location',N,lambda f:(x+look(f)[0]*.8*s,y,z+lift(f)*s));ease(b,'rotation_euler',N,lambda f:(0,mad(f)*k,0))
def glove(parent=None,pose='open',s=1,flip=1):
    """palm towards the camera's left/right; fingers along +Z"""
    g=empty('glove',parent=parent);g.scale=(s*flip,s,s);G=M['glove']
    sphere('palm',.17,G,sc=(1,.55,1.05),parent=g);lathe('cuff',[(.12,-.24),(.15,-.21),(.15,-.15),(.12,-.12)],G,parent=g,thick=.03)
    F={'open':[(-.12,.10,-.35,.25),(-.04,.14,-.08,.29),(.05,.14,.14,.28),(.12,.09,.42,.23)],'point':[(-.10,.12,-.05,.32),(-.02,.12,.05,.11),(.06,.11,.1,.1),(.12,.07,.2,.09)],'grip':[(-.10,.1,-.05,.13),(-.03,.12,.0,.13),(.05,.11,.0,.13),(.12,.07,.05,.11)]}[pose]
    for x,z,a,l in F:tube('f',[(x,0,z),(x+math.sin(a)*l*.5,-.01,z+math.cos(a)*l*.5),(x+math.sin(a)*l,-.05 if pose!='grip' else -.12,z+math.cos(a)*l)],.058,G,parent=g);sphere('tip',.059,G,parent=g,loc=(x+math.sin(a)*l,-.05 if pose!='grip' else -.12,z+math.cos(a)*l))
    tube('th',[(-.12,-.02,-.02),(-.25,-.05,.06),(-.29,-.06,.16)],.06,G,parent=g);sphere('tt',.061,G,parent=g,loc=(-.29,-.06,.16));return g
def coin(q,parent=None,s=1):
    w=empty('coin',parent=parent);w.scale=(s,s,s)
    lathe('disc',[(.001,-.02),(.145,-.02),(.16,0),(.145,.02),(.001,.02)],M['blk'],parent=w,rot=(TH,0,0));lathe('rg',[(.155,-.012),(.17,0),(.155,.012)],M['chain'],parent=w,rot=(TH,0,0),thick=.01)
    icon(ICONS[q],.21,M[q],rad=.055,parent=w,loc=(0,-.03,0),rot=(TH,0,0));icon(ICONS[q],.21,M[q],rad=.055,parent=w,loc=(0,.03,0),rot=(TH,0,math.pi));return w
def head(parent,loc):
    HD=empty('HD',parent=parent,loc=loc);cu=cursor(1.62,M['white'],M['blk'],parent=HD);cu.location=(.03,0,.4);E,B=eyes(HD,-.17,(-.2,.12),.33)
    HT=empty('HT',parent=HD,loc=(-.2,0,.83));HT.rotation_euler=(.1,-.22,0);hat(HT);return HD,E,B,HT
def hat(p):
    lathe('brim',[(.01,0),(.42,0),(.72,-.03),(.78,.02),(.76,.04),(.42,.05)],M['hat'],parent=p);lathe('crown',[(.42,.02),(.4,.36),(.37,.6),(.27,.7),(.1,.65),(.01,.62)],M['hat'],parent=p);lathe('bd',[(.425,.05),(.418,.17)],M['band'],parent=p,thick=.02)
def dealer(loc=(0,0,0)):
    D=empty('D',loc=loc);d={'D':D};d['HD'],d['E'],d['B'],d['HT']=head(D,(0,0,2.5));m=M
    prof=[(.98,.06),(.86,.7),(.74,1.4),(.62,1.95),(.42,2.22),(.3,2.32)]
    lathe('back',prof,m['cloth'],a0=0,a1=math.pi,parent=D,thick=.05);lathe('lining',[(r*.93,z) for r,z in prof],m['lin'],a0=0,a1=math.pi,parent=D)
    lathe('col',[(.33,2.2),(.47,2.42),(.56,2.62)],m['clod'],a0=math.radians(-58),a1=math.radians(238),parent=D,thick=.05)
    for s in(-1,1):lathe('leg',[(.17,.05),(.16,.9)],m['hat'],parent=D,loc=(s*.28,.1,0));sphere('sh',.2,m['blk'],sc=(.8,1.35,.55),parent=D,loc=(s*.28,-.1,.1))
    lathe('torso',[(.42,.75),(.45,1.4),(.4,2.0),(.2,2.25)],m['shirt'],parent=D,loc=(0,.1,0));d['pan']=[];d['tick']=[]
    for s in(-1,1):
        hx=s*.86;g=empty('hinge',parent=D,loc=(hx,-.02,0));i=empty('in',parent=g,loc=(-hx,.02,0));a0,a1=(math.pi,math.pi*1.5+.05) if s<0 else (math.pi*1.5-.05,2*math.pi)
        front=[(.98,.06),(.88,.7),(.78,1.4),(.66,1.95),(.44,2.2)]
        lathe('pn',front,m['cloth'],seg=24,a0=a0,a1=a1,parent=i,thick=.05);lathe('pl',[(r*.945,z) for r,z in front],m['lin'],seg=24,a0=a0,a1=a1,parent=i)
        tube('ed',[(0,-r*.985,z) for r,z in front],.03,m['clod'],parent=i);d['pan'].append((g,s))
        for k in range(4):
            z=1.82-k*.42;a=(math.pi*1.27 if s<0 else math.pi*1.73);r=(.90-.12*(z-.5))*.80
            b=empty('b',parent=i,loc=(r*math.cos(a),r*math.sin(a),z));b.rotation_euler=(0,0,a-TH);w=empty('w',parent=b);tube('c',[(0,0,0),(0,0,-.09)],.008,m['chain'],parent=w);c=coin(k if s<0 else 4+k,w);c.location=(0,0,-.23);d['tick'].append((w,k if s<0 else 4+k))
    d['ins']=light('POINT',(0,0,0),(0,0,0),0,size=.25,col='#8a5cff');d['ins'].parent=D;d['ins'].location=(0,-.55,1.35)
    return d
def coat(d,N,op,t0=0):
    for g,s in d['pan']:ease(g,'rotation_euler',N,lambda f:(0,0,s*1.95*op(f)))
    for w,q in d['tick']:ease(w,'rotation_euler',N,lambda f:(0,.5*math.exp(-1.6*max(0,(f-t0)/24))*math.sin(max(0,(f-t0))*.42+q*.6),0))
    for f in N:d['ins'].data.energy=34*max(0,min(1.1,op(f)));d['ins'].data.keyframe_insert('energy',frame=f)
def key3(front=75):
    M['L1']=light('SPOT',(-2.6,-3.4,6.2),(0,0,1.6),900,size=.75,col='#ffd9a0');M['L2']=light('AREA',(3.4,.6,3.4),(0,0,1.8),140,size=1.2,col='#4aa8ff');return light('AREA',(-1.2,-4.2,2.2),(0,0,2.8),front,size=1.6,col='#ffe3c4')
def st(f,a,n):return eo((f-a)/n) if f>a else 0      # a move that starts at frame a
def bl(*fs):return lambda f:.1 if any(f in(b,b+1) for b in fs) else 1
def finish(tag,n):
    S=lib.S;S.frame_end=n-1;a=sys.argv[1:];sm=int(os.environ.get('SM','7'));S.cycles.samples=sm;S.cycles.light_sampling_threshold=.05;S.render.resolution_x=int(os.environ.get('W','720'));S.render.resolution_y=S.render.resolution_x*16//9
    if a[0]=='still':
        for f in a[1:]:S.frame_set(int(f));S.render.filepath=f'{H}/film/st/{tag}_{int(f):04d}.png';bpy.ops.render.render(write_still=True)
    else:S.frame_start,S.frame_end=int(a[0]),int(a[1]);S.render.filepath=f'{H}/film/fr/{tag}_####.png';S.render.use_overwrite=False;bpy.ops.render.render(animation=True)
