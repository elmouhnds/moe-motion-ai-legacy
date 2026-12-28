'use strict';
/* Three directions for the vertical films, the same moment in each (open, look, pull a number, name): window.film(id, t).
   a studio: a light product film. b on the work: the wheel over a picture being made. c macro: a dark close-up, slow camera.
   The wheel is the plugin's own page (capture.js); the picture behind it in b is a drawing (a sample comp). */
const K = require('/extension/app/ui/quickLooks'), Q = require('/extension/app/ui/quickPie');
const F = document.getElementById('f'), CAP = '/@cap/'; let IDX = {}; const pics = new Map();
const cl = (v) => Math.max(0, Math.min(1, v)), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const out = (k) => 1 - Math.pow(1 - k, 4), io = (k) => (k < 0.5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2), sine = (k) => 0.5 - Math.cos(Math.PI * k) / 2;
/** a value through keys [t, v], each reached with a soft in and out */
const path = (t, keys, e = io) => { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; if (!b || t <= a[0]) return a[1]; return mix(a[1], b[1], e(seg(t, a[0], b[0]))); };
const el = (parent, html, css) => { const d = document.createElement('div'); d.className = 'ab'; d.innerHTML = html || ''; d.style.cssText = css || ''; parent.append(d); return d; };

/** The real wheel, d wide, with a body `deep` px thick. show(list, t): list = [when, state]; a new state fades over the one before. */
function Wheel(parent, d, body, deep) {
  const w = document.createElement('div'); w.className = 'w'; Object.assign(w.style, { width: `${d}px`, height: `${d}px` }); parent.append(w);
  for (let i = deep; i > 0; i -= d > 1200 ? 12 : 4) { const e = document.createElement('div'); e.style.cssText = `border-radius:50%;margin:${d * 0.0095}px;background:${body(i / deep)};transform:translateZ(${-i}px)`; w.append(e); }
  w.style.willChange = 'transform'; const face = document.createElement('div'); face.className = 'face'; face.style.willChange = 'transform'; w.append(face); const slot = [document.createElement('div'), document.createElement('div')]; slot.forEach((s) => { s.style.cssText = 'position:absolute;inset:0'; face.append(s); });
  const pens = slot.map((s) => { const p = K.player(true); p.el.width = 828; p.el.height = 540; p.el.className = ''; s.append(p.el); return p; });
  const put = (n, state, t) => {
    const m = IDX[state], im = pics.get(state), s = d / m.w, c = m.screen, v = pens[n].el; let cur = slot[n].querySelector('img'); if (!cur) { cur = im.cloneNode(); slot[n].prepend(cur); } if (cur.dataset.s !== state) { const k = im.cloneNode(); k.dataset.s = state; cur.replaceWith(k); }
    if (!c || !c.w) { v.style.display = 'none'; return; }
    const i = /pull/.test(state) ? 0 : Number(state.split('_').pop()), demo = K.demoOf(Q.resolve(m.refs[i]));
    v.style.setProperty('--accent', c.A); v.style.setProperty('--text', c.T); v.style.setProperty('--pie-dim', c.G); v.style.setProperty('--ok', '#34d399'); v.style.setProperty('--warn', '#f5b942');
    Object.assign(v.style, { display: 'block', left: `${c.x * s}px`, top: `${c.y * s}px`, width: `${c.w * s}px`, height: `${c.h * s}px` });
    pens[n].play((g) => { g.c.setTransform(9, 0, 0, 9, 0, 0); g.c.clearRect(0, 0, 92, 60); demo(g, ((t % 1) + 1) % 1); });
  };
  return { el: w, face, show(list, t, fade = 0.16) {
    let i = 0; while (i < list.length - 1 && t >= list[i + 1][0]) i++;
    const u = t - list[i][0], quick = /pull/.test(list[i][1]) ? 0 : fade, k = quick ? sine(seg(u, 0, quick)) : 1;
    if (i && k < 1) { put(0, list[i - 1][1], (t - list[i - 1][0]) / 1.6); slot[0].style.display = 'block'; } else slot[0].style.display = 'none';
    put(1, list[i][1], u / 1.6); slot[1].style.opacity = k;
  } };
}
const pulls = (k, from, len, a = 6, b = 20) => Array.from({ length: b - a + 1 }, (_, i) => [from + len * (Math.asin(2 * i / (b - a) - 1) / Math.PI + 0.5), `${k}pull-${a + i}`]);
const POINTER = '<svg width="78" height="78" viewBox="0 0 26 26" style="display:block;filter:drop-shadow(0 5px 7px rgba(0,0,0,.35))"><path d="M4 2.5v18.2l4.7-4.4 3 7 3.3-1.4-3-6.9h6.5z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
/** a point of the wheel: how far from its centre (0..1 of its half), at which slice (0 = up) */
const on = (cx, cy, d, r, i) => { const q = i * Math.PI / 4; return [cx + d / 2 * r * Math.sin(q), cy - d / 2 * r * Math.cos(q)]; };
const go = (e, t, keys) => { e.style.transform = `translate(${path(t, keys.map((k) => [k[0], k[1][0]]), sine)}px,${path(t, keys.map((k) => [k[0], k[1][1]]), sine)}px)`; };
/** words that come up softly and leave */
function says(e, t, a, b, o = {}) { const i = out(seg(t, a, a + 0.8)), x = b ? sine(seg(t, b - 0.35, b)) : 0; e.style.opacity = Math.min(sine(seg(t, a, a + 0.5)), 1 - x); e.style.transform = `translateY(${(o.dy || 36) * (1 - i) - 14 * x}px)`; e.style.filter = `blur(${8 * (1 - i) + 6 * x}px)`; }

const MAKE = {
  /* ---------- a: studio ---------- */
  a() {
    const r = el(F, '', 'background:radial-gradient(1300px 1100px at 50% 34%,#ffffff,#f0f0f2 55%,#dfe0e4)'), cam = el(r, '', ''); cam.className = 'cam';
    const sh = el(r, '', 'left:140px;top:930px;width:800px;height:800px;border-radius:50%;background:#1c2540;filter:blur(70px)');
    r.insertBefore(sh, cam); const w = Wheel(cam, 900, (k) => `rgb(${[232, 233, 238].map((v) => Math.round(v - 62 * k)).join()})`, 44); w.el.style.left = '90px'; w.el.style.top = '690px';
    const T = (s) => { const c = document.createElement('div'); c.className = 'cap'; c.style.cssText = 'top:270px;font-size:88px;line-height:108px;font-weight:600;letter-spacing:-3px;color:#15161a'; c.innerHTML = s; r.append(c); return c; };
    const t1 = T('Eight commands.\nOne gesture.'), t2 = T('See it before\nyou click.'), t3 = T('Pull for the\nexact number.'), end = T('MOE Quick<div style="font-size:40px;line-height:80px;font-weight:400;letter-spacing:-.5px;color:#6b6e78">for After Effects</div>'), cur = el(r, POINTER);
    const C = [540, 1140], P = (rr, i) => on(C[0], C[1], 900, rr, i), list = [[0, 'a_-1'], [3, 'a_7'], [3.55, 'a_0'], [4.0, 'a_1'], [4.45, 'a_2'], [6.0, 'a_0'], ...pulls('a', 6.75, 0.9), [8.5, 'a_-1']];
    return (t) => {
      const e = out(seg(t, 0, 1.9)), x = path(t, [[0, 62], [2.4, 14], [3.4, 0], [8.4, 0], [9.6, 50]], t < 2.4 ? out : io), z = path(t, [[0, -38], [2.4, -7], [3.4, 0], [8.4, 0], [9.6, 14]], t < 2.4 ? out : io), s = path(t, [[0, 0.7], [2.2, 1], [6.1, 1], [7, 1.06], [8.3, 1.06], [9.5, 0.92]]);
      w.show(list, t); w.el.style.transform = `translateY(${380 * (1 - e) + 26 * seg(t, 8.4, 9.6)}px) rotateX(${x}deg) rotateZ(${z}deg) scale3d(${s},${s},1)`; w.el.style.opacity = sine(seg(t, 0, 0.5));
      const f = x / 62; sh.style.opacity = (0.2 + 0.1 * f) * e; sh.style.transform = `translateY(${-160 + mix(60, 130, f)}px) scale(${s * 0.98},${s * mix(0.98, 0.5, f)})`;
      says(t1, t, 0.35, 2.9); says(t2, t, 3, 5.9); says(t3, t, 6, 8.5); says(end, t, 8.7);
      cur.style.opacity = sine(seg(t, 2.5, 2.8)) * (1 - seg(t, 8.1, 8.4)); go(cur, t, [[2.4, [900, 1700]], [3.1, P(0.7, 7)], [3.45, P(0.7, 7)], [3.7, P(0.7, 0)], [3.95, P(0.7, 0)], [4.2, P(0.7, 1)], [4.4, P(0.7, 1)], [4.7, P(0.7, 2)], [5.6, P(0.7, 2)], [6.2, P(0.5, 0)], [6.7, P(0.5, 0)], [7.65, P(0.86, 0)], [8.4, P(0.86, 0)]]);
    };
  },
  /* ---------- b: on the work ---------- */
  b() {
    const art = (id) => `<svg width="1080" height="1920" viewBox="0 0 1080 1920" style="display:block"><defs><linearGradient id="s${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10333f"/><stop offset=".42" stop-color="#3f7277"/><stop offset=".68" stop-color="#e9b48a"/></linearGradient>
      ${[['#d98f63', '#b9683f'], ['#b9673f', '#7f3d28'], ['#6f3426', '#2c1716']].map((c, i) => `<linearGradient id="d${id}${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>`).join('')}</defs>
      <rect width="1080" height="1920" fill="url(#s${id})"/><circle cx="700" cy="930" r="190" fill="#ffe2bd"/><path d="M0 1240C220 1130 420 1130 640 1230S960 1290 1080 1200V1920H0Z" fill="url(#d${id}0)"/><path d="M0 1420C260 1500 420 1330 700 1360S980 1450 1080 1420V1920H0Z" fill="url(#d${id}1)"/><path d="M0 1700C300 1560 560 1700 760 1640S1000 1560 1080 1590V1920H0Z" fill="url(#d${id}2)"/></svg>`;
    const r = el(F, '', 'background:#111'), bg = el(r, art('m')), title = el(r, 'DUNE<br>LIGHT', 'left:0;right:0;top:330px;text-align:center;font:700 210px/206px Sora;letter-spacing:-10px;color:#fff4e4'), sel = el(r, ['0 0', '50% 0', '100% 0', '0 100%', '50% 100%', '100% 100%'].map((p) => { const [a, b] = p.split(' '); return `<i style="position:absolute;left:${a};top:${b};width:16px;height:16px;margin:-8px;background:#4d8dff;border:2px solid #fff;box-sizing:border-box"></i>`; }).join(''), 'left:140px;top:310px;width:800px;height:442px;border:3px solid #4d8dff');
    const cam = el(r, '', ''); cam.className = 'cam'; const w = Wheel(cam, 780, () => '#000', 0); w.el.style.left = '150px'; w.el.style.top = '860px'; w.face.style.cssText += 'filter:drop-shadow(0 30px 50px rgba(0,0,0,.45))';
    const caps = (l) => el(r, l.map((k) => `<span style="display:inline-block;padding:0 30px;margin:0 8px;height:88px;border-radius:18px;background:#17181b;color:#fff;font:600 36px/88px Sora">${k}</span>`).join(''), 'left:0;right:0;top:1180px;text-align:center'), keys = caps(['Ctrl', 'Shift', 'Space']), undo = caps(['Ctrl', 'Z']);
    const line = (s) => el(r, s, 'left:0;right:0;top:1690px;text-align:center;font:600 54px/70px Sora;letter-spacing:-1.4px;color:#fff'), l1 = line('Select a layer.'), l2 = line('Pull the blur you want.'), l3 = line('Undo. Try a glow.');
    const end = el(r, 'MOE Quick<div style="font:400 40px/84px Sora;letter-spacing:-.4px;opacity:.8">for After Effects</div>', 'left:0;right:0;top:430px;text-align:center;font:650 128px/150px Sora;letter-spacing:-4px;color:#fff'), note = el(r, 'Sample comp', 'left:60px;top:60px;font:500 26px/30px Sora;color:rgba(255,255,255,.65)'), cur = el(r, POINTER);
    const C = [540, 1250], P = (rr, i) => on(C[0], C[1], 780, rr, i), list = [[0, 'b_-1'], [2.75, 'b_0'], ...pulls('b', 3.3, 1.1), [6.7, 'b_-1'], [7.25, 'b_2']];
    return (t) => {
      const zoom = path(t, [[0, 1.06], [9.8, 1]], sine), n = 40 * sine(seg(t, 4.75, 5)) * (1 - sine(seg(t, 6.1, 6.25))), gl = sine(seg(t, 7.95, 8.25));
      bg.style.transform = `scale(${zoom})`; title.style.filter = `blur(${n * 0.75}px)`; title.style.textShadow = gl ? `0 0 ${18 * gl}px rgba(255,240,214,${0.9 * gl}),0 0 ${70 * gl}px rgba(255,214,160,${0.8 * gl})` : 'none'; title.style.opacity = 1 - sine(seg(t, 9.2, 9.6));
      sel.style.opacity = seg(t, 0.95, 1.05) * (1 - seg(t, 8.9, 9.1));
      const a = seg(t, 1.95, 2.2) * (1 - seg(t, 4.65, 4.8)), b = seg(t, 6.75, 7) * (1 - seg(t, 7.85, 8)), o = Math.max(a, b); w.show(list, t, 0.1); w.el.style.opacity = sine(o); const q = mix(0.94, 1, out(o)); w.el.style.transform = `scale(${q})`; w.el.style.display = o ? 'block' : 'none';
      keys.style.opacity = seg(t, 1.35, 1.5) * (1 - seg(t, 1.85, 2)); keys.style.transform = `translateY(${8 * seg(t, 1.6, 1.68) * (1 - seg(t, 1.78, 1.86))}px)`;
      says(l1, t, 0.2, 2, { dy: 20 }); says(l2, t, 2.4, 5.7, { dy: 20 }); says(l3, t, 5.8, 9, { dy: 20 }); says(end, t, 9.5); note.style.opacity = 1 - seg(t, 9.1, 9.4);
      undo.style.opacity = seg(t, 5.75, 5.9) * (1 - seg(t, 6.35, 6.5)); undo.style.transform = `translateY(${8 * seg(t, 6.02, 6.1) * (1 - seg(t, 6.2, 6.28))}px)`;
      cur.style.opacity = 1 - seg(t, 8.9, 9.1); go(cur, t, [[0, [860, 1500]], [0.95, [560, 560]], [1.4, [560, 560]], [1.95, C], [2.45, C], [2.8, P(0.42, 0)], [3.25, P(0.42, 0)], [4.4, P(0.86, 0)], [5, P(0.86, 0)], [5.6, C], [7, C], [7.35, P(0.68, 2)], [7.9, P(0.68, 2)], [8.7, [900, 1480]]]);
    };
  },
  /* ---------- c: macro ---------- */
  c() {
    const r = el(F, '', 'background:radial-gradient(1200px 1000px at 78% 12%,#2b2a29,#111112 60%,#070708)'), D = 1700;
    const cams = [0, 1].map((i) => { const c = el(r, '', i ? '' : 'filter:blur(11px)'); c.className = 'cam'; if (!i) c.style.filter = 'blur(11px)'; const d = i ? D : D / 4, w = Wheel(c, d, (k) => `rgb(${[64, 62, 60].map((v) => Math.round(v * (1 - 0.75 * k))).join()})`, i ? 60 : 16); w.el.style.left = `${540 - d / 2}px`; w.el.style.top = `${1000 - d / 2}px`; w.k = D / d; const g = document.createElement('div'); g.style.cssText = 'border-radius:50%;margin:1%;mix-blend-mode:screen;overflow:hidden'; g.innerHTML = '<div style="position:absolute;inset:-60%"></div>'; w.face.append(g); g.style.position = 'absolute'; g.style.inset = 0; w.glow = g.firstChild; return { c, w }; });
    const shade = el(r, '', 'background:linear-gradient(#0a0a0be0,#0a0a0b00 24%,#0a0a0b00 56%,#0a0a0be6 80%,#0a0a0bf8)');
    const T = (s) => el(r, s, 'left:80px;right:80px;top:1560px;font:350 76px/96px Sora;letter-spacing:-2.6px;color:#f3efe8;white-space:pre'), t1 = T('Every command\nhas a picture.'), t2 = T('Every number,\nby hand.'), end = el(r, 'MOE Quick<div style="font:350 40px/84px Sora;letter-spacing:-.4px;color:#a49d92">for After Effects</div>', 'left:0;right:0;top:850px;text-align:center;font:500 116px/130px Sora;letter-spacing:-5px;color:#f3efe8');
    const list = [[0, 'c_-1'], [0.9, 'c_2'], [2.1, 'c_1'], [3.2, 'c_0'], ...pulls('c', 5.2, 1.7)];
    return (t) => {
      const X = path(t, [[0, 58], [4.2, 44], [5.4, 30], [7.6, 24], [9.8, 60]], sine), Z = path(t, [[0, 46], [4.2, 8], [5.4, 0], [9.8, -26]], sine), px = path(t, [[0, -330], [2.2, -210], [4.2, 0], [9.8, 0]], sine), py = path(t, [[0, 60], [4.2, 120], [5.4, 190], [7.6, 170], [9.8, 760]], sine), s = path(t, [[0, 1.12], [4.2, 1.02], [5.4, 0.98], [7.6, 1.04], [9.8, 0.8]], sine);
      cams.forEach(({ w }) => { w.show(list, t, 0.3); w.el.style.transform = `translate(${px}px,${py}px) rotateX(${X}deg) rotateZ(${Z}deg) scale3d(${s * w.k},${s * w.k},${w.k})`; const a = mix(-30, 130, seg(t, 0, 7.6)); w.glow.style.background = `linear-gradient(${115 - Z}deg,transparent ${a - 16}%,rgba(255,226,190,.20) ${a}%,transparent ${a + 16}%)`; });
      const y = path(t, [[0, 980], [4.2, 940], [5.4, 900], [9.8, 900]], sine), m = `linear-gradient(transparent ${y - 620}px,#000 ${y - 330}px,#000 ${y + 300}px,transparent ${y + 620}px)`; cams[1].c.style.webkitMaskImage = m;
      const dark = sine(seg(t, 0, 0.7)) * (1 - 0.8 * sine(seg(t, 7.6, 8.5))); cams.forEach(({ c }) => { c.style.opacity = dark; }); shade.style.opacity = 1;
      says(t1, t, 0.6, 4.4, { dy: 24 }); says(t2, t, 4.9, 7.8, { dy: 24 }); says(end, t, 8.1, 0, { dy: 24 });
    };
  }
};
window.FILMS = [['a', 11], ['b', 11.2], ['c', 10.2]]; const made = {};
window.film = (id, t) => { if (!made[id]) { F.replaceChildren(); made[id] = MAKE[id](); } made[id](t); };
const S = (k, l) => l.map((t) => [t, k]);
window.SOUND = {
  a: [].concat(S('air', [0]), S('tick', [3, 3.55, 4, 4.45, 6]), S('slide', [6.75]), S('tap', [7.75]), S('rest', [8.6])),
  b: [].concat(S('tap', [1, 1.6]), S('tick', [2.0, 2.75]), S('slide', [3.3]), S('tap', [4.65]), S('tap', [6.05]), S('tick', [6.8, 7.25]), S('tap', [7.85]), S('rest', [9.4])),
  c: [].concat(S('air', [0]), S('tick', [0.9, 2.1, 3.2]), S('slide', [5.2]), S('tap', [6.95]), S('rest', [7.9]))
};
window.ready = (async () => { IDX = await (await fetch(`${CAP}index.json`)).json(); await document.fonts.load('600 80px Sora'); await Promise.all(Object.keys(IDX).map((k) => { const i = new Image(); i.src = `${CAP}${k}.png`; i.decoding = 'sync'; i.dataset.s = k; pics.set(k, i); return i.decode(); })); })();
