"""python films.py <film> <out folder> [--sheet t,t,t] [--from f --to f] - six films, one idea each."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
cl = lambda v: max(0., min(1., v)); seg = lambda t, a, b: cl((t - a) / (b - a)); mix = lambda a, b, k: a + (b - a) * k
sine = lambda k: .5 - math.cos(math.pi * k) / 2; out = lambda k: 1 - (1 - k) ** 4; io = lambda k: 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2
def spring(t, a, f=1.9, d=5.5):  # 0 -> 1, a little over, at rest in about a second
    x = t - a
    return 0. if x <= 0 else 1 - math.exp(-d * x) * (math.cos(TAU * f * x * .75) + d / (TAU * f * .75) * math.sin(TAU * f * x * .75))
def path(t, keys, e=sine):
    if t <= keys[0][0]: return keys[0][1]
    for a, b in zip(keys, keys[1:]):
        if t < b[0]: return mix(a[1], b[1], e(seg(t, a[0], b[0])))
    return keys[-1][1]
hold = lambda t, a, b, i=.18, o=.22: sine(seg(t, a, a + i)) * (1 - sine(seg(t, b, b + o)))
def tex(m, slot, path): m.node_tree.nodes[slot].image = img(path)
def V(m, n, v): m.node_tree.nodes[n].outputs[0].default_value = v
def backdrop(a, b, c):
    e = [n for n in D.materials['cyc'].node_tree.nodes if n.type == 'VALTORGB'][0].color_ramp.elements
    for x, h in zip(e, (a, b, c)): x.color = lin(h)
def satin(name, h, rough=.32, coat=.5, **k): return pbsdf(name, Base_Color=lin(h), Roughness=rough, Coat_Weight=coat, Coat_Roughness=.12, **k)[0]
def grad(name, a, b, axis=2, k=.5, off=.5, rough=.3, em=0):
    m, nt, q = pbsdf(name, Roughness=rough, Coat_Weight=.6, Coat_Roughness=.1); tc = node(nt, 'ShaderNodeTexCoord'); s = node(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], s.inputs[0]); r = node(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].color = lin(a); e[1].color = lin(b)
    nt.links.new(math_(nt, 'ADD', math_(nt, 'MULTIPLY', s.outputs[axis], k), off), r.inputs[0]); nt.links.new(r.outputs[0], q.inputs['Base Color'])
    if em: nt.links.new(r.outputs[0], q.inputs['Emission Color']); q.inputs['Emission Strength'].default_value = em
    return m
FONT = {}
def text(s, size, mat, parent, w=600, depth=.02, loc=(0, 0, 0), bevel=.004, spacing=.97):
    c = D.curves.new('t' + s, 'FONT'); FONT.setdefault(w, None); FONT[w] = FONT[w] or D.fonts.load(f'{SCR}/sora{w}.ttf'); c.font = FONT[w]; c.body = s; c.size = size; c.extrude = depth; c.bevel_depth = bevel; c.bevel_resolution = 2; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = spacing; c.materials.append(mat); o = link(D.objects.new('t' + s, c), parent); o.location = loc; return o
def keycap(s, w, parent, body, ink, h=.86, size=.3, dep=.3, font=600):
    r = empty('cap' + s, parent); k = prism('cap' + s, rrect(w, h, .17), 0, dep, body, r, .06, 6); t = text(s, size, ink, r, font, .004, (0, -.02, dep + .002), 0); return r
def ball(name, r, mat, parent, loc=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r); o = bpy.context.object; o.name = name; o.data.materials.append(mat); o.parent = parent; o.location = loc
    for p in o.data.polygons: p.use_smooth = True
    return o
class Film:
    L = 8.0; CAM = [(0, (.0, -12.6, 3.3))]; TO = (0, 0, 2.95); img = lambda s, t: None
    def cam(s, t):
        k = t / s.L; c = Vector((mix(-.5, .5, sine(k)), mix(-12.9, -12.3, sine(k)), 3.5)); s.c.location = c; s.c.rotation_euler = (Vector(s.TO) - c).to_track_quat('-Z', 'Y').to_euler()
    def pose(s, w, t, z, sc=1.0, aim=None, y=0, face=74, yaw=0, x=0):
        """the wheel floats, and leans a little to the key under the hand"""
        ax, ay = aim or (0, 0); fl = math.sin(t * 1.3); w.root.location = (x, y, z + .035 * fl); w.root.scale = (sc,) * 3
        w.root.rotation_euler = (math.radians(face + .8 * fl - ay * 7), math.radians(ax * 7), math.radians(yaw + 1.6 * math.sin(t * .8)))
    def key(s, w, i, lit=0, up=0, pull=0, k=1, flip=0, sc=1):
        o = w.keys[i]; a = o['a']; hx, hy = o['home']; r = pull; o.location = (hx * k + r * math.cos(a), hy * k + r * math.sin(a), up); o.scale = (sc,) * 3; V(w.mats[i], 'lit', lit)
        if s.FLIP: V(w.mats[i], 'flip', 1 if .25 < flip % 1 <= .75 or flip >= .75 else 0); o.rotation_mode = 'AXIS_ANGLE'; o.rotation_axis_angle = (flip * TAU, -math.sin(a), math.cos(a), 0)
    FLIP = False

class Open(Film):   # one shortcut, eight tools
    L = 8.6; AIM = [(0, 2.9, 4.0), (2, 4.1, 5.1), (6, 5.2, 6.2)]
    def build(s):
        backdrop('#fff1ea', '#f6ebfa', '#ded6fa'); s.w = Wheel(); s.g = empty('caps'); s.g.location = (0, -1.4, 2.35); s.g.rotation_euler = (math.radians(66), 0, 0)
        b = satin('cap', '#f7f3fa', .3); a = grad('capv', '#7d55ff', '#f58fc0', 0, .45, .5, .28, .12); ink = satin('ink', '#2a2140', .5, 0); wi = pbsdf('wi', Base_Color=(1, 1, 1, 1), Emission_Color=(1, 1, 1, 1), Emission_Strength=.5)[0]
        s.caps = [(keycap('Ctrl', 1.28, s.g, b, ink), -.7, .52), (keycap('Shift', 1.28, s.g, b, ink), .7, .52), (keycap('Space', 2.68, s.g, a, wi), 0, -.5)]
    def at(s, t):
        for i, (o, x, y) in enumerate(s.caps):
            a = out(seg(t, -.35 + i * .1, .5 + i * .1)); pr = sine(seg(t, 1.05 + i * .05, 1.17 + i * .05)) * (1 - sine(seg(t, 1.32, 1.42))); g = io(seg(t, 1.38 + i * .03, 1.85 + i * .03)); o.location = (x * (1 - g), y * (1 - g), mix(1.6, 0, a) - .16 * pr - 1.6 * g); o.scale = (max(.001, 1 - g),) * 3; o.rotation_euler = (.5 * (1 - a), 0, 0)
        aim = [0, 0]
        for i, a, b in s.AIM: h = hold(t, a, b, .3, .35); q = math.pi / 2 - i * TAU / 8; aim[0] += h * math.cos(q); aim[1] += h * math.sin(q)
        e = path(t, [(6.7, 0), (8.1, 1)], io); s.pose(s.w, t, 2.2, max(.001, spring(t, 1.55, 1.3, 5)), aim, face=mix(74, 78, e), yaw=mix(-26, 0, out(seg(t, 1.55, 2.9))))
        for i in range(8):
            j = 1.72 + i * .055; k = spring(t, j, 1.5, 6.5); L = u = 0
            for n, a, b in s.AIM:
                if n == i: L = hold(t, a, b); u = .1 * L - .13 * hold(t, a + .5, a + .62, .1, .16)
            wave = math.exp(-((t - 6.55 - i * .06) / .13) ** 2); s.key(s.w, i, max(L, .9 * wave), u + (1 - k) * .55 + .06 * wave, k=mix(.45, 1, k), sc=max(.001, min(1, k * 1.05)))
        V(s.w.smat, 'on', seg(t, 2.3, 2.7))
    def img(s, t):
        n = 0 if t < 4.05 else 2 if t < 5.15 else 6; a = {0: 2.9, 2: 4.1, 6: 5.2}[n]; tex(s.w.smat, 'A', seq(f'm{n}')[int(max(0, t - a) / 1.9 * 48 + 4) % 48])

class Pull(Film):   # the number is in the hand
    L = 8.0; N = [(1.7, 0), (3.1, 40), (3.8, 14), (4.6, 34)]
    num = lambda s, t: path(t, s.N, sine)
    def build(s):
        backdrop('#fff3e8', '#fdece6', '#f6dcea'); s.w = Wheel(); s.g = empty('demo'); s.g.location = (0, 0, 4.02)
        for n, (h, k, r, l) in enumerate((('#ff7f6a', '#ffc08a', .5, (-.62, .55, .02)), ('#6f46ff', '#c08cff', .62, (.32, .7, .1)), ('#ff62a8', '#ffb0cf', .26, (1.12, .35, -.32)))): ball(f'b{n}', r, grad(f'bg{n}', h, k, 2, .9, .5, .22), s.g, l)
        m, nt, b = pbsdf('glass', Base_Color=lin('#ffffff'), Transmission_Weight=1.0, IOR=1.12, Roughness=.0, Specular_IOR_Level=.6); s.gl = b
        s.p = prism('glass', rrect(2.9, 1.62, .26), -.05, .05, m, s.g, .035, 5); s.p.rotation_euler = (math.radians(90), 0, 0); s.edge = tube_rr('edge', 2.9, 1.62, .26, .012, satin('ed', '#ffffff', .15, 1), s.p)
    def at(s, t):
        n = s.num(t); pin = hold(t, .7, 5.0, .3, .3); pull = .38 * n / 40 * (1 - spring(t, 5.0, 2.6, 7)); s.pose(s.w, t, 1.62, .86, (0, .45 * pin))
        for i in range(8): s.key(s.w, i, pin if i == 0 else .75 * math.exp(-((t - 5.1 - i * .05) / .14) ** 2), .1 * pin if i == 0 else 0, pull if i == 0 else 0)
        s.gl.inputs['Roughness'].default_value = .42 * out(seg(t, 5.0, 5.7)); a = spring(t, .15, 1.1, 5); s.p.location = (0, mix(-1.2, -.5, a), .0); s.p.rotation_euler = (math.radians(90 + 3 * math.sin(t)), 0, math.radians(5 * math.sin(t * .9))); s.g.scale = (max(.001, a),) * 3
        for i in range(3): o = D.objects[f'b{i}']; o.location.z = (.02, .1, -.32)[i] + .06 * math.sin(t * 1.7 + i * 2)
        V(s.w.smat, 'mix', 0)
    def img(s, t):
        n = s.num(t)
        tex(s.w.smat, 'A', f'{SCR}/tex/pull_{max(6, min(40, 6 + round(n / 40 * 34)))}.png' if 1.75 < t < 5.05 else f'{SCR}/tex/pull_0.png' if t <= 1.75 else seq('m0')[int((t - 5.05) / 1.9 * 48 + 8) % 48])
def tube_rr(name, w, h, r, d, mat, parent):
    p = rrect(w, h, r); c = D.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = d; c.bevel_resolution = 4; q = c.splines.new('POLY'); q.points.add(len(p) - 1); q.use_cyclic_u = True
    for i, v in enumerate(p): q.points[i].co = (*v, .05, 1)
    c.materials.append(mat); return link(D.objects.new(name, c), parent)
def panel(cap, box, parent, dep=.12):
    """a page of the plugin as a slab of black glass, its picture lit from inside"""
    x0, y0, x1, y1 = box; w, h = (x1 - x0) / SC, (y1 - y0) / SC; m, nt, b = pbsdf('p' + cap, Base_Color=lin('#141317'), Roughness=.2, Coat_Weight=1.0, Coat_Roughness=.05); L = nt.links; u = node(nt, 'ShaderNodeUVMap', uv_map='uv'); t = node(nt, 'ShaderNodeTexImage', image=img(f'{CAP}{cap}.png'), extension='EXTEND', interpolation='Cubic'); L.new(u.outputs[0], t.inputs[0]); tc = node(nt, 'ShaderNodeTexCoord'); sx = node(nt, 'ShaderNodeSeparateXYZ'); L.new(tc.outputs['Normal'], sx.inputs[0]); top = math_(nt, 'GREATER_THAN', sx.outputs[2], .9)
    L.new(t.outputs[0], b.inputs['Emission Color']); L.new(math_(nt, 'MULTIPLY', math_(nt, 'MULTIPLY', t.outputs[1], top), 1.1), b.inputs['Emission Strength'])
    o = prism('p' + cap, rrect(w, h, .15), 0, dep, m, parent, .03, 4); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; uvs(o, lambda c: ((cx + c.x * SC) / PW, 1 - (cy - c.y * SC) / PH)); o.location = (0, -h / 2, 0); return o

class Type(Film):   # or just type it
    L = 8.8; W = 'blur40'; T = [2.2, 2.42, 2.64, 2.86, 3.25, 3.45]; ST = [(1.6, 'q-blur-0', 319), (2.2, 'q-blur-1', 325), (2.42, 'q-blur-2', 223), (2.64, 'q-blur-3', 291), (2.86, 'q-blur-4', 291), (3.25, 'q-blur-6', 223), (3.45, 'q-blur-7', 223), (5.25, 'q-ar-0', 319), (5.5, 'q-ar-1', 339), (5.68, 'q-ar-2', 339), (5.86, 'q-ar-3', 339), (6.04, 'q-ar-4', 189)]
    def build(s):
        backdrop('#f4fffb', '#eef7ff', '#dbe4ff'); s.w = Wheel(); s.P = empty('P'); s.S = [(a, panel(n, (16, 36, 330, b), s.P)) for a, n, b in s.ST]; s.g = empty('letters'); s.K = []
        wh = satin('lw', '#fbf9ff', .28); ink = satin('ink', '#2a2140', .5, 0); v = grad('capv', '#7d55ff', '#f58fc0', 0, .9, .5, .28, .12); wi = pbsdf('wi', Base_Color=(1, 1, 1, 1), Emission_Color=(1, 1, 1, 1), Emission_Strength=.5)[0]
        for i, c in enumerate(s.W): num = i > 3; s.K.append((keycap(c, .5, s.g, v if num else wh, wi if num else ink, .56, .3, .2), [-1.29, -.77, -.25, .27, .85, 1.37][i] - .04))
        s.AK = []
        for i, c in enumerate('توهج'): FONT[601] = FONT.get(601) or D.fonts.load(f'{SCR}/soraar.ttf'); s.AK.append((keycap(c, .62, s.g, v if i == 3 else wh, wi if i == 3 else ink, .66, .4, .22, 601), 1.05 - i * .7, (5.5, 5.68, 5.86, 6.04)[i]))
        s.g.location = (0, -.5, 4.12); s.g.rotation_euler = (math.radians(76), 0, 0)
    def at(s, t):
        g = io(seg(t, 1.15, 1.75)); r = io(seg(t, 7.0, 7.6)); g = g * (1 - r); s.pose(s.w, t, mix(2.2, 2.0, g), 1, (0, 0), y=mix(0, .5, g))
        tap = .5 * hold(t, .95, 1.05, .1, .15); s.w.screen.location.z = -.1 * tap; s.w.screen.scale = (max(.001, 1 - g),) * 3; s.w.base.scale = s.w.lip.scale = (max(.001, 1 - g),) * 3; s.w.well.scale = (max(.001, 1 - g),) * 3
        for i in range(8): d = io(cl(g * 1.35 - i * .05)); s.key(s.w, i, .8 * math.exp(-((t - 7.75 - i * .05) / .13) ** 2), 0, k=1 - .8 * d, sc=max(.001, 1 - d))
        p = max(.001, spring(t, 1.42, 1.3, 6) * (1 - io(seg(t, 6.85, 7.25)))); s.P.scale = (p * .95,) * 3; fl = math.sin(t * 1.3); s.P.location = (0, -.7, 3.36 + .03 * fl); s.P.rotation_euler = (math.radians(77 + fl), 0, math.radians(5 * math.sin(t * .8 - 1)))
        for i, (o, x) in enumerate(s.K):
            k = spring(t, s.T[i] - .05, 1.8, 6); q = io(seg(t, 4.95 + i * .04, 5.3 + i * .04)); o.location = (x, .0, mix(.9, 0, k) + 0 * q - .7 * q); o.scale = (max(.001, min(1.08, k) * (1 - q)),) * 3; o.rotation_euler = (0, 0, mix(.5, 0, k))
        for i, (o, x, a) in enumerate(s.AK): k = spring(t, a - .05, 1.8, 6); q = io(seg(t, 6.75 + i * .04, 7.1 + i * .04)); o.location = (x, 0, mix(.9, 0, k) - .7 * q); o.scale = (max(.001, min(1.08, k) * (1 - q)),) * 3; o.rotation_euler = (0, 0, mix(-.5, 0, k))
        V(s.w.smat, 'on', 1 - g)
    def img(s, t):
        cur = max([i for i, (a, _) in enumerate(s.S) if t >= a] or [0])
        for i, (_, o) in enumerate(s.S): o.hide_render = i != cur
        tex(s.w.smat, 'A', seq('m2')[int(t / 1.9 * 48) % 48] if t > 7 else f'{SCR}/tex/search.png')

class Knows(Film):  # it knows what is selected
    L = 8.6; FLIP = True
    def build(s):
        backdrop('#f3f6ff', '#eceafd', '#d9d2fb'); s.w = Wheel(('ktext_-1', 'kkeys_-1')); s.g = empty('g'); s.g.location = (0, 0, 3.98)
        s.a = empty('a', s.g); s.a.rotation_euler = (math.radians(90), 0, 0); text('Aa', 1.5, grad('aa', '#7a4dff', '#ff9fc4', 1, .8, .45, .25), s.a, 700, .13, (0, 0, 0), .03, .95); h = satin('h', '#ffffff', .2, 1); bx = satin('bx', '#8f6bff', .3)
        s.box = empty('box', s.a); W, H = 2.5, 1.5
        for sx in (-1, 1): e = prism('e', rrect(.022, H, .01, 3), -.011, .011, bx, s.box); e.location = (sx * W / 2, 0, .1); e = prism('e', rrect(W, .022, .01, 3), -.011, .011, bx, s.box); e.location = (0, sx * H / 2, .1)
        for x in (-1, 0, 1):
            for y in (-1, 0, 1):
                if x or y: o = prism('hd', rrect(.13, .13, .03, 4), -.04, .04, h, s.box, .012, 3); o.location = (x * W / 2, y * H / 2, .12)
        s.k = empty('k', s.g); s.k.rotation_euler = (math.radians(90), 0, 0); rail = prism('rail', rrect(2.9, .07, .034), -.035, .035, satin('rl', '#fbfaff', .3), s.k, .015, 3); s.d = []
        for i, x in enumerate((-1.05, 0, 1.05)): o = prism('dia', rrect(.46, .46, .07), -.1, .1, grad(f'd{i}', '#ff9b6b', '#ff5fa8', 0, 1.2, .5, .22, .1), s.k, .05, 5); o.location = (x, 0, .06); o.rotation_euler = (0, 0, math.pi / 4); s.d.append(o)
    def at(s, t):
        s.pose(s.w, t, 1.62, .86, (0, 0)); f = 3.6; A = spring(t, .1, 1.2, 5) * (1 - io(seg(t, f - .35, f))); s.a.scale = (max(.001, A),) * 3; bb = spring(t, .75, 1.6, 6); s.box.scale = (max(.001, mix(1.25, 1, bb)) if bb > .01 else .001,) * 3; s.a.location = (0, 0, .04 * math.sin(t * 1.5)); s.a.rotation_euler = (math.radians(90), 0, math.radians(12 * math.sin(t * .9)))
        s.k.scale = (max(.001, spring(t, f - .1, 1.4, 6)),) * 3; s.k.rotation_euler = (math.radians(90), 0, math.radians(-10 * math.sin(t * .9 - 3)))
        for i, o in enumerate(s.d): o.rotation_euler = (0, 0, math.pi / 4 + math.pi / 2 * io(seg(t, f + .1 + .1 * i, f + .8 + .1 * i))); o.scale = (1 + .16 * math.exp(-((t - 6.1 - i * .1) / .12) ** 2),) * 3
        for i in range(8):
            w = .9 * math.exp(-((t - 1.15 - i * .06) / .13) ** 2); L = hold(t, 1.9, 2.95) if i == 0 else hold(t, 5.35, 6.7) if i == 1 else 0; q = io(seg(t, f + .15 + i * .09, f + .85 + i * .09)); s.key(s.w, i, max(w, L), .1 * L + .38 * math.sin(math.pi * q), flip=q)
    def img(s, t): tex(s.w.smat, 'A', seq('ktext0')[int(max(0, t - 1.9) / 1.9 * 48 + 6) % 48] if t < 3.7 else seq('kkeys1')[int(max(0, t - 5.35) / 1.9 * 48) % 48])

class Pro(Film):    # one press, a whole technique
    L = 9.2
    def build(s):
        backdrop('#ffeee6', '#f3e4f6', '#cfc4f5'); s.w = Wheel(('pro_-1',), zoom={0: 1.17}); s.g = empty('g'); s.g.location = (0, .2, 3.98); s.P = empty('pic', s.g); s.P.rotation_euler = (math.radians(90), 0, 0); W, H = 2.7, 1.66
        sky = prism('sky', rrect(W, H, .16), -.03, .03, grad('sky', '#ffbf9a', '#5b3aa8', 1, .62, .5, .4), s.P, .015, 3); s.Ls = [(sky, 0)]
        sun = prism('sun', circle(.36, 90), -.03, .03, grad('sun', '#ffd9a8', '#fff6e6', 1, 1.2, .5, .3, .25), s.P, .02, 4); sun.location = (.42, .12, .05); s.Ls.append((sun, .34))
        def hill(n, f, c1, c2, z):
            xs = [-W / 2 + .001 + W * i / 60 for i in range(61)]; b = -H / 2; r = .16; pts = [(x, f(x)) for x in xs[::-1]] + [(-W / 2, b + r)] + [(-W / 2 + r - r * math.cos(a), b + r - r * math.sin(a)) for a in [math.pi / 2 * i / 8 for i in range(1, 9)]] + [(W / 2 - r + r * math.sin(a), b + r - r * math.cos(a)) for a in [math.pi / 2 * i / 8 for i in range(9)]]
            o = prism(n, pts[::-1], -.03, .03, grad(n, c1, c2, 1, .9, .85, .42), s.P, .012, 3); o.location = (0, 0, .07 + .035 * z); s.Ls.append((o, .34 + .36 * z))
        hill('h1', lambda x: -.12 + .16 * math.sin(x * 2.1 + .6), '#6b3f93', '#c26aa5', 1); hill('h2', lambda x: -.3 + .13 * math.sin(x * 2.7 + 2.6), '#3f2670', '#8a4d9c', 2); hill('h3', lambda x: -.5 + .1 * math.sin(x * 2.2 + 5), '#1d1240', '#4d2f7e', 3)
        s.B = []; s.q = empty('q', s.g); s.q.rotation_euler = (math.radians(90), 0, 0)
        for i, (a, b) in enumerate((('#7a4dff', '#a98bff'), ('#b45cf0', '#e59cff'), ('#f05fae', '#ffa3cb'), ('#ff8a5f', '#ffc296'))): o = prism(f'bar{i}', rrect(1.15, .27, .13), -.09, .09, grad(f'bar{i}', a, b, 0, .9, .5, .25, .08), s.q, .05, 5); s.B.append(o)
    def at(s, t):
        L0, L1 = hold(t, 1.0, 3.9), hold(t, 5.0, 7.3); s.pose(s.w, t, 1.62, .86, (L1 * .5, L0 * .4 + L1 * .35))
        for i in range(8):
            pr = lambda a: .16 * hold(t, a, a + .1, .1, .2); L = L0 if i == 0 else L1 if i == 1 else 0; w = .9 * math.exp(-((t - 7.75 - i * .06) / .13) ** 2); s.key(s.w, i, max(L, w), .1 * L - (pr(1.45) if i == 0 else pr(5.35) if i == 1 else 0) + .05 * w)
        a = spring(t, .15, 1.2, 5.5) * (1 - io(seg(t, 4.35, 4.8))); d = spring(t, 1.62, .8, 3.6); s.P.scale = (max(.001, a * (1 - .1 * d)),) * 3; s.P.rotation_euler = (math.radians(90 - 9 * d), 0, math.radians(path(t, [(1.6, 0), (2.9, -30), (4.5, 24)]))); s.P.location = (0, .25 * d, 0)
        for i, (o, z) in enumerate(s.Ls): base = (0, .05, .105, .14, .175)[i]; o.location.z = base + z * .8 * d
        s.q.scale = (max(.001, spring(t, 4.6, 1.4, 6)),) * 3; s.q.rotation_euler = (math.radians(90), 0, math.radians(8 * math.sin(t - 5)))
        for i, o in enumerate(s.B): k = spring(t, 5.5 + i * .07, 1.4, 6); o.location = (mix(0, (i - 1.5) * .56, k), (1.5 - i) * .37, .0)
    def img(s, t): tex(s.w.smat, 'A', f'{SCR}/tex/search-pro.png' if t < 1.05 else seq('pro0')[int(max(0, t - 1.0) / 1.9 * 48) % 48] if t < 4.6 else seq('pro1')[int(max(0, t - 5.0) / 1.9 * 48) % 48])

class Yours(Film):  # make it yours
    L = 8.0
    def build(s):
        backdrop('#fff6ee', '#f3eef8', '#dfe2fb'); s.car = empty('car'); s.ws = []
        for i, th in enumerate(('black', 'light', 'midnight')): w = Wheel((THEME[th]['cap'] and THEME[th]['cap'] + '_-1' or 'm_-1',), th, th, s.car); s.ws.append(w); V(w.smat, 'on', .0 if i == 1 else 1)
    def at(s, t):
        turn = path(t, [(0, -.35), (1.0, 0), (2.4, 0), (3.2, 1), (4.5, 1), (5.3, 2), (6.4, 2), (7.3, 3)], io); s.car.location = (0, 2.4, 2.3); R = 2.4
        for i, w in enumerate(s.ws):
            a = (i - turn) * TAU / 3; f = (1 + math.cos(a)) / 2; near = f ** 3; fl = math.sin(t * 1.3 + i); w.root.location = (R * math.sin(a) * 1.0, -R * math.cos(a), .04 * fl + (1 - near) * .9); sc = mix(.72, 1, near); w.root.scale = (sc,) * 3; w.root.rotation_euler = (math.radians(74 + fl), 0, math.radians(-26 * math.sin(a)))
            for k in range(8):
                wv = .9 * math.exp(-((t - (1.25, 3.45, 5.55)[i] - k * .07) / .15) ** 2); s.key(w, k, wv, .1 * wv)
    def img(s, t):
        for i, w in enumerate(s.ws): tex(w.smat, 'A', f'{SCR}/tex/search.png' if i != 1 else f'{SCR}/tex/search-light.png')

F = dict(open=Open, pull=Pull, type=Type, knows=Knows, pro=Pro, yours=Yours)
if __name__ == '__main__':
    n, dst = sys.argv[1:3]; A = sys.argv; opt = lambda k, d=None: A[A.index(k) + 1] if k in A else d
    s = reset(); studio(); f = F[n](); f.c = camera((0, -12.6, 3.3), f.TO); f.build(); os.makedirs(dst, exist_ok=True); s.render.resolution_percentage = int(os.environ.get('PCT', 75)); s.cycles.samples = int(os.environ.get('SPP', 8))
    N = round(f.L * FPS); s.frame_start, s.frame_end = 0, N
    if opt('--sheet'):
        s.render.use_motion_blur = False
        for t in opt('--sheet').split(','):
            t = float(t); f.at(t); f.cam(t); f.img(t); s.render.filepath = f'{dst}/{n}-{t:05.2f}.jpg'; bpy.ops.render.render(write_still=True)
        sys.exit()
    # every movement is written as keys, a frame each, so the blur is the real one
    objs = [o for o in s.objects if o.type in ('MESH', 'EMPTY', 'CURVE', 'FONT', 'CAMERA')]; vals = [(m, x) for m in D.materials if m.use_nodes for x in m.node_tree.nodes if x.type == 'VALUE']; seen = {}
    def snap(o): return [tuple(o.location), tuple(o.scale), tuple(o.rotation_axis_angle) if o.rotation_mode == 'AXIS_ANGLE' else tuple(o.rotation_euler)]
    tr = []
    for i in range(N + 1): t = i / FPS; f.at(t); f.cam(t); tr.append([snap(o) for o in objs])
    P = ('location', 'scale', 'rotation_euler')
    for j, o in enumerate(objs):
        for c in range(3):
            if len({x[j][c] for x in tr}) < 2: continue
            nm = 'rotation_axis_angle' if c == 2 and o.rotation_mode == 'AXIS_ANGLE' else P[c]
            for i in range(N + 1): setattr(o, nm, tr[i][j][c]); o.keyframe_insert(nm, frame=i)
    for i in range(int(opt('--from', 0)), min(N, int(opt('--to', N)))):
        p = f'{dst}/{i:04d}.jpg'
        if os.path.exists(p): continue
        t = i / FPS; f.at(t); s.frame_set(i); f.img(t); s.render.filepath = p; bpy.ops.render.render(write_still=True)
