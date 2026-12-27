import bpy,math,random,sys,os
from mathutils import Vector
import svgelements as se
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.transformPen import TransformPen
import pathops
H=os.path.dirname(os.path.abspath(__file__));LU='/home/user/moe-motion-ai-legacy/node_modules/lucide-static/icons/'
ICONS=['droplet','spline','scissors','copy','layers','crosshair','type','sun']
S=None
def reset(w=576,h=1024,n=144,samples=22):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;r=S.render
    r.engine='CYCLES';S.cycles.samples=samples;S.cycles.use_denoising=True;S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.06
    S.cycles.max_bounces=6;S.cycles.diffuse_bounces=2;S.cycles.glossy_bounces=3;S.cycles.transmission_bounces=6;S.cycles.caustics_reflective=False;S.cycles.caustics_refractive=False;S.cycles.sample_clamp_indirect=4
    r.resolution_x=w;r.resolution_y=h;r.fps=24;S.frame_start=0;S.frame_end=n-1;r.use_persistent_data=True;r.use_motion_blur=False;r.motion_blur_shutter=.4
    S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';r.image_settings.file_format='PNG'
    return S
def hexc(h):
    h=h.lstrip('#');f=lambda v:(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4);return tuple(f(int(h[i:i+2],16)/255) for i in (0,2,4))+(1,)
def mat(name,col='#ffffff',rough=.5,metal=0,trans=0,ior=1.45,emit=0,ecol=None,coat=0,sheen=0,img=None,bump=None,sss=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes.get('Principled BSDF');i=b.inputs
    i['Base Color'].default_value=hexc(col);i['Roughness'].default_value=rough;i['Metallic'].default_value=metal;i['Transmission Weight'].default_value=trans;i['IOR'].default_value=ior
    i['Coat Weight'].default_value=coat;i['Coat Roughness'].default_value=.06;i['Sheen Weight'].default_value=sheen;i['Subsurface Weight'].default_value=sss
    if emit: i['Emission Color'].default_value=hexc(ecol or col);i['Emission Strength'].default_value=emit
    if img:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);nt.links.new(t.outputs['Color'],i['Base Color'])
    if bump:
        sc,st=bump[:2];n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=6
        bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=st;bp.inputs['Distance'].default_value=.02;nt.links.new(n.outputs['Fac'] if 'Fac' in n.outputs else n.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs['Normal'],i['Normal'])
    return m
def obj(name,data,m=None,loc=(0,0,0),rot=(0,0,0),parent=None,smooth=False):
    o=bpy.data.objects.new(name,data);S.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
    if m: data.materials.append(m)
    if parent: o.parent=parent
    if smooth:
        for p in data.polygons:p.use_smooth=True
    return o
def empty(name,loc=(0,0,0),parent=None):
    o=bpy.data.objects.new(name,None);S.collection.objects.link(o);o.location=loc
    if parent:o.parent=parent
    return o
def lathe(name,prof,m,seg=64,a0=0,a1=2*math.pi,thick=0,**k):
    """profile [(r,z)...] turned about Z"""
    full=abs(a1-a0-2*math.pi)<1e-6;n=seg if full else seg+1;v=[];f=[]
    for s in range(n):
        a=a0+(a1-a0)*s/seg
        for r,z in prof:v.append((r*math.cos(a),r*math.sin(a),z))
    L=len(prof)
    for s in range(seg):
        t=(s+1)%n
        for j in range(L-1):f.append((s*L+j,t*L+j,t*L+j+1,s*L+j+1))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();o=obj(name,me,m,smooth=True,**k)
    if thick:
        d=o.modifiers.new('s','SOLIDIFY');d.thickness=thick;d.offset=0
    return o
def box(name,sx,sy,sz,m,bev=.02,**k):
    v=[(x*sx/2,y*sy/2,z*sz/2) for x in(-1,1) for y in(-1,1) for z in(-1,1)];f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update();o=obj(name,me,m,**k)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4
    return o
def plane(name,sx,sy,m,**k):
    me=bpy.data.meshes.new(name);me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)],[],[(0,1,2,3)]);uv=me.uv_layers.new();
    for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=c
    return obj(name,me,m,**k)
def sphere(name,r,m,sc=(1,1,1),**k):
    n=32;prof=[(max(1e-4,r*math.sin(math.pi*i/n)),-r*math.cos(math.pi*i/n)) for i in range(n+1)];o=lathe(name,prof,m,seg=48,**k);o.scale=sc;return o
def tube(name,pts,rad,m,cyc=False,**k):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=rad;c.bevel_resolution=4;c.use_fill_caps=True
    sp=c.splines.new('POLY');sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts):p.co=(*q,1)
    sp.use_cyclic_u=cyc
    return obj(name,c,m,**k)
def icon(name,size,m,rad=.05,z=0,**k):
    svg=se.SVG.parse(LU+name+'.svg');c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=rad*size;c.bevel_resolution=3;c.use_fill_caps=True
    for e in svg.elements():
        if not isinstance(e,se.Shape):continue
        for sub in se.Path(e).as_subpaths():
            P=se.Path(sub);n=max(2,min(64,int(P.length()*2.5)))
            pts=[P.point(i/n) for i in range(n+1)] if len(P)>2 or any(not isinstance(q,(se.Move,se.Line,se.Close)) for q in P) else [P.point(0),P.point(1)]
            sp=c.splines.new('POLY');sp.points.add(len(pts)-1)
            for a,q in zip(sp.points,pts):a.co=((q.x-12)/24*size,(12-q.y)/24*size,z,1)
    return obj('ic_'+name,c,m,**k)
def text(s,font,size,m,ext=.05,bev=.01,rtl=False,wght=None,track=0,**k):
    fp=os.path.join(H,'f',font);face=hb.Face(hb.Blob.from_file_path(fp));fo=hb.Font(face)
    if wght:fo.set_variations({'wght':wght})
    b=hb.Buffer();b.add_str(s);b.guess_segment_properties();hb.shape(fo,b);path=pathops.Path();x=0
    for i,p in zip(b.glyph_infos,b.glyph_positions):
        pen=TransformPen(path.getPen(),(1,0,0,1,x+p.x_offset,p.y_offset));fo.draw_glyph_with_pen(i.codepoint,pen);x+=p.x_advance+track
    path.simplify(fix_winding=True);u=size/face.upem
    c=bpy.data.curves.new(s,'CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=ext;c.bevel_depth=bev;c.bevel_resolution=3
    for con in path.contours:
        pts=[];cur=None
        for v,a in con.segments:
            if v in('moveTo','lineTo'):cur=a[-1];pts.append(cur)
            elif v=='qCurveTo':
                off=list(a);end=off.pop();p0=cur
                for j,q in enumerate(off):
                    e=end if j==len(off)-1 else ((q[0]+off[j+1][0])/2,(q[1]+off[j+1][1])/2)
                    for t in range(1,9):t/=8;pts.append(tuple((1-t)**2*p0[d]+2*t*(1-t)*q[d]+t*t*e[d] for d in(0,1)))
                    p0=e
                cur=end
            elif v=='curveTo':
                p0=cur;p1,p2,p3=a
                for t in range(1,13):t/=12;pts.append(tuple((1-t)**3*p0[d]+3*t*(1-t)**2*p1[d]+3*t*t*(1-t)*p2[d]+t**3*p3[d] for d in(0,1)))
                cur=p3
        q=[pts[0]]
        for p in pts[1:]:
            if abs(p[0]-q[-1][0])+abs(p[1]-q[-1][1])>1:q.append(p)
        if len(q)>2 and abs(q[0][0]-q[-1][0])+abs(q[0][1]-q[-1][1])<=1:q.pop()
        if len(q)<3:continue
        sp=c.splines.new('POLY');sp.points.add(len(q)-1);sp.use_cyclic_u=True
        for a,p in zip(sp.points,q):a.co=((p[0]-x/2)*u,p[1]*u,0,1)
    return obj('t_'+s,c,m,**k)
CUR=[(0,0),(0,-17),(4,-13.2),(6.6,-19.2),(9.6,-17.9),(7,-12),(12.4,-12)]
def cursor(size,mw,mb,depth=.16,parent=None):
    """the arrow, tip up, standing in XZ, centred; size = height"""
    g=empty('cursor',parent=parent);k=size/19.2
    def sh(pts,ext,bev,m,y,off=0):
        c=bpy.data.curves.new('a','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=ext;c.bevel_depth=bev;c.bevel_resolution=5;c.offset=off
        sp=c.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=True
        for a,p in zip(sp.points,pts):a.co=((p[0]-5.2)*k,(p[1]+9.6)*k,0,1)
        return obj('a',c,m,loc=(0,y,0),rot=(math.pi/2,0,0),parent=g)
    sh(CUR,depth*size*.42,.03*size,mb,0,.035*size);sh(CUR,depth*size*.5,.022*size,mw,-.012*size,-.012*size)
    return g
def key(o,path,f,v,interp='BEZIER',idx=-1):
    setattr(o,path,v);o.keyframe_insert(path,frame=f)
def ease(o,path,frames,fn):
    """bake fn(frame)->value on every frame"""
    for f in frames:
        setattr(o,path,fn(f));o.keyframe_insert(path,frame=f)
clamp=lambda x:max(0,min(1,x))
def eo(x,p=4):x=clamp(x);return 1-(1-x)**p
def eio(x):x=clamp(x);return x*x*x*(x*(6*x-15)+10)
def spring(x,fr=2.2,d=5):return 0 if x<=0 else 1-math.exp(-d*x)*math.cos(2*math.pi*fr*x)
def light(kind,loc,to,e,size=1,col='#ffffff',name='L'):
    l=bpy.data.lights.new(name,kind);l.energy=e;l.color=hexc(col)[:3]
    if kind=='AREA':l.size=size
    elif kind=='SUN':l.angle=size
    elif kind=='SPOT':l.spot_size=size;l.shadow_soft_size=.15
    else:l.shadow_soft_size=size
    o=bpy.data.objects.new(name,l);S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def world(col,st=1):
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=hexc(col);b.inputs[1].default_value=st
def camera(fn,frames,lens=50,fstop=None,focus=None):
    """fn(f)->(loc,target,roll)"""
    c=bpy.data.cameras.new('c');c.lens=lens;c.sensor_fit='VERTICAL';c.sensor_height=36;o=bpy.data.objects.new('cam',c);S.collection.objects.link(o);S.camera=o;o.rotation_mode='QUATERNION';last=None
    from mathutils import Quaternion
    if fstop:c.dof.use_dof=True;c.dof.aperture_fstop=fstop
    for f in frames:
        L,T,up=fn(f);L=Vector(L);T=Vector(T);z=(L-T).normalized();x=Vector(up).cross(z).normalized();y=z.cross(x)
        from mathutils import Matrix
        q=Matrix((x,y,z)).transposed().to_quaternion()
        if last and last.dot(q)<0:q.negate()
        last=q.copy();o.location=L;o.rotation_quaternion=q;o.keyframe_insert('location',frame=f);o.keyframe_insert('rotation_quaternion',frame=f)
        if fstop:c.dof.focus_distance=(focus(f) if focus else (L-T).length);c.dof.keyframe_insert('focus_distance',frame=f)
    return o
def out(tag):
    if os.environ.get('SM'):S.cycles.samples=int(os.environ['SM'])
    S.cycles.light_sampling_threshold=.05
    a=sys.argv[1:]
    if a and a[0]=='still':
        S.render.resolution_percentage=int(os.environ.get('PCT','60'))
        for f in a[1:]:
            S.frame_set(int(f));S.render.filepath=f'{H}/st/{tag}_{int(f):03d}.png';bpy.ops.render.render(write_still=True)
    elif a:
        lo,hi=int(a[0]),int(a[1]);S.frame_start=lo;S.frame_end=hi;S.render.filepath=f'{H}/fr/{tag}_####.png';S.render.use_overwrite=True;bpy.ops.render.render(animation=True)
