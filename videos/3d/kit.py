"""MOE Quick as an object: the wheel's keys, glass, screen and studio, in Blender (bpy)."""
import bpy, math, os, sys
from mathutils import Vector, Matrix, Euler
SCR = os.environ['MOE_SCR']; CAP = SCR + '/cap8/'; DEMO = SCR + '/demo/'; FPS = 30
D = bpy.data; TAU = math.pi * 2
def lin(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple([x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [a])
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.fps = FPS; s.render.resolution_x, s.render.resolution_y = 1080, 1920
    c = s.cycles; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.samples = int(os.environ.get('SPP', 32)); c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.max_bounces = 6; c.diffuse_bounces = 1; c.glossy_bounces = 2; c.transmission_bounces = 5; c.transparent_max_bounces = 6; c.adaptive_min_samples = 6; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'; c.denoising_quality = 'BALANCED'; c.use_fast_gi = True; c.ao_bounces = 1; c.ao_bounces_render = 1; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4; c.blur_glossy = 1
    s.render.use_persistent_data = True; s.render.threads_mode = 'AUTO'
    s.view_settings.view_transform = 'Khronos PBR Neutral'; s.view_settings.look = 'None'; s.view_settings.exposure = float(os.environ.get('EXPO', 0))
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = .45
    s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 97
    return s
def link(o, parent=None): bpy.context.scene.collection.objects.link(o); o.parent = parent; return o
def empty(n, parent=None): return link(D.objects.new(n, None), parent)
def pbsdf(name, **k):
    m = D.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m, m.node_tree, b
def node(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n
def img(path, nc=False):
    i = D.images.load(path, check_existing=True); return i
def mesh(name, verts, faces, mat, parent=None, bevel=0, seg=4, smooth=True):
    me = D.meshes.new(name); me.from_pydata(verts, [], faces); me.update(); o = link(D.objects.new(name, me), parent); me.materials.append(mat)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(50); b.harden_normals = True
    if smooth:
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(50))
    return o
def prism(name, pts, z0, z1, mat, parent=None, bevel=0, seg=4, origin=(0, 0)):
    n = len(pts); ox, oy = origin; P = [(x - ox, y - oy) for x, y in pts]
    v = [(x, y, z0) for x, y in P] + [(x, y, z1) for x, y in P]; f = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    o = mesh(name, v, f, mat, parent, bevel, seg); o.location = (ox, oy, 0); return o
def circle(r, n=128): return [(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n)) for i in range(n)]
def rrect(w, h, r, n=10):
    out = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a + 90 * i / n)), cy + r * math.sin(math.radians(a + 90 * i / n))) for i in range(n + 1)]
    return out
def uvs(o, fn):
    uv = o.data.uv_layers.new(name='uv')
    for l in o.data.loops: uv.data[l.index].uv = fn(o.data.vertices[l.vertex_index].co)
def val(nt, name, v=0.0): n = node(nt, 'ShaderNodeValue', name=name, label=name); n.outputs[0].default_value = v; return n
def math_(nt, op, a, b=None, clamp=False):
    n = node(nt, 'ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: nt.links.new(x, n.inputs[i])
    return n.outputs[0]
def mixc(nt, f, a, b, mode='MIX'):
    n = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type=mode)
    for s, x in ((n.inputs[0], f), (n.inputs[6], a), (n.inputs[7], b)):
        if isinstance(x, (int, float, tuple)): s.default_value = x
        else: nt.links.new(x, s)
    return n.outputs[2]

THEME = { # key colour, roughness, ink from picture, body
    'black': dict(key='#0b0a0e', rough=.34, body='#0e0d12', scr='#0b0b0b', cap=''),
    'light': dict(key='#ece8ef', rough=.3, body='#f7f4f8', scr='#f4f4f6', cap='t-light'),
    'midnight': dict(key='#16203a', rough=.3, body='#0f1730', scr='#0e1526', cap='t-midnight')}
SC = 100.0; CX, CY, PW, PH = 173, 186, 346, 372   # the page's own pixels
def key_mat(name, i, faces, th):
    """satin ceramic; the icon and the name are the plugin's own picture, let into the face. Values: lit, flip (which picture)."""
    m, nt, b = pbsdf(name, Roughness=th['rough'], Coat_Weight=.6, Coat_Roughness=.16, Specular_IOR_Level=.5); L = nt.links
    lit = val(nt, 'lit'); flip = val(nt, 'flip'); u = node(nt, 'ShaderNodeUVMap', uv_map='uv'); cols = []
    for f in faces: t = node(nt, 'ShaderNodeTexImage', image=img(f'{CAP}{f}.png'), interpolation='Cubic', extension='CLIP'); L.new(u.outputs[0], t.inputs[0]); cols.append(t.outputs[0])
    pic = cols[0] if len(cols) == 1 else mixc(nt, math_(nt, 'GREATER_THAN', flip.outputs[0], .5), cols[0], cols[1])
    # ink = how far the picture is from its own ground
    sep = node(nt, 'ShaderNodeSeparateColor'); L.new(pic, sep.inputs[0]); mx = math_(nt, 'MAXIMUM', math_(nt, 'MAXIMUM', sep.outputs[0], sep.outputs[1]), sep.outputs[2])
    if th['cap'] == 't-light': ink = math_(nt, 'MULTIPLY', math_(nt, 'SUBTRACT', .75, math_(nt, 'MINIMUM', math_(nt, 'MINIMUM', sep.outputs[0], sep.outputs[1]), sep.outputs[2])), 1.6, True)
    else: ink = math_(nt, 'MULTIPLY', math_(nt, 'SUBTRACT', mx, .06), 2.2, True)
    geo = node(nt, 'ShaderNodeNewGeometry'); tc = node(nt, 'ShaderNodeTexCoord'); sx = node(nt, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Normal'], sx.inputs[0]); top = math_(nt, 'GREATER_THAN', math_(nt, 'ABSOLUTE', sx.outputs[2]), .9); ink = math_(nt, 'MULTIPLY', ink, top)
    # the light of an aimed slice: violet to rose to peach across the wheel
    uvx = node(nt, 'ShaderNodeSeparateXYZ'); L.new(u.outputs[0], uvx.inputs[0]); r = node(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = lin('#6a3dff'); e[0].position = .12; e[1].color = lin('#ff9a6b'); e[1].position = .9; e.new(.5).color = lin('#e65cae')
    L.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', uvx.outputs[0], .75), math_(nt, 'MULTIPLY', uvx.outputs[1], .3)), r.inputs[0])
    base = mixc(nt, lit.outputs[0], lin(th['key']), r.outputs[0]); inkc = pic if th['cap'] == 't-light' else mixc(nt, lit.outputs[0], pic, (1, 1, 1, 1)); L.new(mixc(nt, ink, base, inkc), b.inputs['Base Color'])
    glow = mixc(nt, ink, r.outputs[0], inkc); L.new(glow, b.inputs['Emission Color'])
    k = .0 if th['cap'] == 't-light' else .75
    L.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', ink, k), math_(nt, 'MULTIPLY', lit.outputs[0], .3)), b.inputs['Emission Strength']); return m
def screen_mat(name, bg='#0b0b0b'):
    """the glass screen: two pictures of the plugin (A, B) and a cross-fade; 'on' is its light"""
    m, nt, b = pbsdf(name, Base_Color=lin(bg), Roughness=.3, Specular_IOR_Level=.25, Coat_Weight=.35, Coat_Roughness=.12); L = nt.links; u = node(nt, 'ShaderNodeUVMap', uv_map='uv'); T = []
    for n in 'AB': t = node(nt, 'ShaderNodeTexImage', name=n, extension='EXTEND', interpolation='Cubic'); L.new(u.outputs[0], t.inputs[0]); T.append(t)
    mx = val(nt, 'mix'); on = val(nt, 'on', 1.0); c = mixc(nt, mx.outputs[0], T[0].outputs[0], T[1].outputs[0]); L.new(c, b.inputs['Emission Color']); bg == '#f4f4f6' and L.new(c, b.inputs['Base Color']); L.new(math_(nt, 'MULTIPLY', on.outputs[0], 1.25), b.inputs['Emission Strength']); return m
def rim_mat():
    m, nt, b = pbsdf('rim', Metallic=1.0, Roughness=.2); L = nt.links; tc = node(nt, 'ShaderNodeTexCoord'); s = node(nt, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], s.inputs[0]); r = node(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].color = lin('#7a5cff'); e[0].position = .15; e[1].color = lin('#ffb08a'); e[1].position = .85; e.new(.5).color = lin('#f08cc4'); L.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', math_(nt, 'ADD', s.outputs[0], s.outputs[1]), .24), .5), r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color']); L.new(r.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .35; return m
def tube(name, r, w, z, mat, parent):
    c = D.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = w; c.bevel_resolution = 6; s = c.splines.new('POLY'); s.points.add(179); s.use_cyclic_u = True
    for i, p in enumerate(circle(r, 180)): s.points[i].co = (*p, 0, 1)
    c.materials.append(mat); o = link(D.objects.new(name, c), parent); o.location.z = z
    for q in c.splines: q.use_smooth = True
    return o
class Wheel:
    R0, R1, H = .615, 1.515, .17
    def __init__(s, faces=('m_-1',), theme='black', name='w', parent=None, zoom=None):
        th = THEME[theme]; s.th = th; s.root = empty(name, parent); s.keys = []; s.mats = []
        body, nt, b = pbsdf(name + 'body', Base_Color=lin(th['body']), Roughness=.28, Coat_Weight=.8, Coat_Roughness=.1)
        s.base = prism(name + 'base', circle(1.6, 200), -.16, -.02, body, s.root, .06, 6); s.lip = tube(name + 'lip', 1.575, .022, .0, rim_mat(), s.root)
        s.well = tube(name + 'well', .575, .013, .1, rim_mat(), s.root)
        g = .022
        for i in range(8):
            a = math.pi / 2 - i * TAU / 8; h = TAU / 16; pts = []
            for r, sgn in ((s.R1, 1), (s.R0, -1)):
                d = math.asin(g / r); n = 20 if sgn > 0 else 10
                for q in range(n + 1): t = (q / n * 2 - 1) * (h - d) * sgn; pts.append((r * math.cos(a + t), r * math.sin(a + t)))
            o = (1.06 * math.cos(a), 1.06 * math.sin(a)); m = key_mat(f'{name}k{i}', i, faces, th); k = prism(f'{name}key{i}', pts, 0, s.H, m, s.root, .032, 5, o)
            q = (zoom or {}).get(i, 1); uvs(k, lambda c, o=o, q=q: ((CX + (c.x * q + o[0]) * SC) / PW, 1 - (CY - (c.y * q + o[1]) * SC) / PH)); s.keys.append(k); s.mats.append(m); k['home'] = o; k['a'] = a
        s.smat = screen_mat(name + 'scr', th['scr']); s.screen = prism(name + 'screen', circle(.56, 120), 0, .135, s.smat, s.root, .03, 5); uvs(s.screen, lambda c: (.5 + c.x / 1.12 * .86, .5 + c.y / 1.12 * .86))
def seq(prefix): return [f'{DEMO}{prefix}_{i:04d}.png' for i in range(1, 49)]
def studio(top='#f3ecf6', key=1.0):
    s = bpy.context.scene; w = D.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#efe6f5'); w.node_tree.nodes['Background'].inputs[1].default_value = .75
    m, nt, b = pbsdf('cyc', Roughness=.62, Specular_IOR_Level=.25); L = nt.links; g = node(nt, 'ShaderNodeNewGeometry'); x = node(nt, 'ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], x.inputs[0]); r = node(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements
    e[0].position = .0; e[0].color = lin('#fff1ea'); e[1].position = 1; e[1].color = lin('#ded6fa'); e.new(.45).color = lin('#f6ebfa'); L.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', x.outputs[2], .085), .22, True), r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    # floor that turns up into the wall
    prof = [(-14, 0), (3.2, 0)] + [(3.2 + 5 * math.sin(math.radians(a)), 5 - 5 * math.cos(math.radians(a))) for a in range(6, 91, 6)] + [(8.2, 30)]; v = [(sx, y, z) for sx in (-30, 30) for y, z in prof]; n = len(prof)
    mesh('cyc', v, [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)], m)
    def area(n, loc, to, size, power, col, size_y=None):
        l = D.lights.new(n, 'AREA'); l.energy = power * key; l.color = lin(col)[:3]; l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y or size; o = link(D.objects.new(n, l)); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    area('top', (-1.5, -1.5, 8.5), (0, 0, 1.5), 6, 420, '#fff6f0'); area('left', (-6.5, -3.5, 4), (0, 0, 2), 1.6, 210, '#b9a2ff', 6); area('right', (6.5, -2.5, 3.6), (0, 0, 2), 1.4, 190, '#ffc2a0', 6); area('front', (0, -9, 6.5), (0, 0, 1.6), 5, 150, '#ffffff', 2.2).visible_glossy = False
def camera(loc, to, lens=70, dof=None, f=4.0):
    c = D.cameras.new('cam'); c.lens = lens; c.sensor_fit = 'VERTICAL'; c.sensor_height = 36; o = link(D.objects.new('cam', c)); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.camera = o
    if dof: c.dof.use_dof = True; c.dof.focus_distance = dof; c.dof.aperture_fstop = f
    return o
