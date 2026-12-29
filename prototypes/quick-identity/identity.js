'use strict';
/**
 * MOE Quick's pictures, third round: Google's Material 3 Expressive (proposal, docs in README.md).
 *   a family = one shape + one tonal colour, always the same: effects, colour effects, commands, presets, presets and tools from outside
 *   the container  the picture fills the middle of the wheel; it starts as a circle and springs into the family's shape as the change is done
 *   the colours    flat, tonal: a light container, one strong colour, one dark for what stands on it. No gradients, no shadows
 *   the hero       one soft cookie with a dot, off its middle, so that a turn, a flip and a mirror are seen
 * The shapes and colours are drawn here after Google's published ideas; nothing of Google's is copied (no logo, no font, no asset).
 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, k) => a + (b - a) * k;
const go = (t, a = 0.12, b = 0.6) => ease(seg(t, a, b));
/** A spring from 0 to 1 with one soft overshoot. */
const spring = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(9 * k));
const hex = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(String(h).trim()) || [0, '888888']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const two = (s) => { const w = String(s).replace(/\.[a-z0-9]+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean); const l = w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || '?')].slice(0, 2).join(''); return l.toUpperCase(); };

/* ---------- shapes: a radius for every angle, so that any one can turn into any other ---------- */
const box = (n, z, turn = 0) => (a) => { const c = Math.abs(Math.cos(a + turn)), s = Math.abs(Math.sin(a + turn)); return z / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n); };
const SHAPE = {
  circle: () => 1,
  cookie: (a) => 1 + 0.055 * Math.cos(9 * a),
  flower: (a) => 0.97 + 0.075 * Math.cos(6 * a),
  square: box(4.2, 0.9),
  clover: (a) => 0.93 - 0.15 * Math.cos(4 * a),
  burst: (a) => { const u = Math.abs(((a * 10 / TAU) % 1 + 1) % 1 - 0.5) * 2; return 0.93 + 0.14 * (ease(u) * 0.6 + u * 0.4); },
  gem: box(3.4, 0.95, PI / 4)
};
function shape(c, x, y, r, f, g = f, k = 1, turn = 0) { c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, q = r * lerp(f(a), g(a), k); c[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a + turn), y + q * Math.sin(a + turn)); } c.closePath(); }

/* ---------- the families: c container · a strong · on dark ---------- */
const FAM = {
  fx: { c: '#e9ddff', a: '#6f43e8', on: '#22005d', shape: 'cookie', lobe: 9 },
  colour: { c: '#ffd8e6', a: '#c2256e', on: '#3e001f', shape: 'flower', lobe: 6 },
  cmd: { c: '#cfe5ff', a: '#1b6ec2', on: '#001d35', shape: 'square', lobe: 0 },
  pre: { c: '#ffdf9b', a: '#b06f00', on: '#281900', shape: 'clover', lobe: 0 },
  out: { c: '#ffdbcf', a: '#cc4a20', on: '#3a0b00', shape: 'burst', lobe: 10 },
  tool: { c: '#c2f0cb', a: '#1e8e3e', on: '#00210b', shape: 'gem', lobe: 0 }
};
let now = FAM.fx, side = 'light'; // side: what the hero stands on - the light container, its own strong ground, or the dark
const cookie = SHAPE.cookie, soft = (a) => 1 + 0.075 * Math.cos(8 * a);
const heroOf = (c, x, y, r, body, dot, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); if (r < 7.2) { shape(c, 0, 0, r, box(1.25, 1)); c.fillStyle = body; c.fill(); } else { shape(c, 0, 0, r, soft); c.fillStyle = body; c.fill(); c.beginPath(); c.arc(r * 0.34, -r * 0.34, r * 0.27, 0, 7); c.fillStyle = dot; c.fill(); } c.restore(); };
const pastel = (c, x, y, r, a) => heroOf(c, x, y, r, now.c, now.on, a), strong = (c, x, y, r, a) => heroOf(c, x, y, r, now.a, now.c, a);
/** more.js and the demos ask for "the hero, light, with a shade": it takes the colours of where it stands. */
const key = (c, x, y, r, light, shade, a) => (/^#f{6}$/i.test(light) ? (side === 'light' ? strong : pastel)(c, x, y, r, a) : heroOf(c, x, y, r, light, shade, a));
const HY = 28, SET = { coral: '#ff7a66', gold: '#ffc83d', mint: '#3dbb74', sky: '#7fb0ff' };
const flat = (c, f) => { c.fillStyle = f; c.fillRect(0, 0, 92, 60); };
/** What the effects are shown on. The same names as in quickPictures.DRAW; the ground runs to the very edge. */
const DRAW = {
  full(c) { flat(c, now.a); pastel(c, 46, HY, 16.5); },
  card(c) { rr(c, 23, 6, 46, 44, 13); c.fillStyle = now.a; c.fill(); pastel(c, 46, HY, 13); },
  photo(c) { flat(c, SET.sky); c.fillStyle = SET.gold; c.beginPath(); c.arc(63, 13, 9, 0, 7); c.fill(); c.fillStyle = SET.mint; c.beginPath(); c.arc(70, 56, 24, 0, 7); c.fill(); c.fillStyle = '#6f43e8'; c.beginPath(); c.arc(22, 54, 17, 0, 7); c.fill(); heroOf(c, 45, HY, 14, SET.coral, '#fff4ee'); },
  dull(c) { DRAW.photo(c); c.save(); c.globalCompositeOperation = 'source-atop'; flat(c, 'rgba(128,122,130,.62)'); c.restore(); },
  lines(c) { flat(c, now.a); c.strokeStyle = now.c; c.globalAlpha = 0.6; c.lineWidth = 1.4; for (let x = 6; x < 92; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 60); c.stroke(); } for (let y = 4; y < 60; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(92, y); c.stroke(); } c.globalAlpha = 1; pastel(c, 46, HY, 12); },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = side === 'light' ? now.on : '#ffffff'; c.font = '800 36px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 31); },
  ball(c) { strong(c, 46, HY, 17); },
  person(c) { side === 'light' ? strong(c, 46, HY, 17) : pastel(c, 46, HY, 17); },
  green(c) { flat(c, '#34b45a'); pastel(c, 46, HY, 17); },
  matte(c) { shape(c, 46, HY, 19, soft); c.fillStyle = side === 'light' ? now.on : '#ffffff'; c.fill(); }
};
const WHOLE = ['full', 'photo', 'dull', 'lines', 'green'];
/** Pictures that make a whole image of their own, and those that are about light: they need the dark side of the colour. */
const FILLS = ['Gradient Ramp', '4-Color Gradient', 'Fractal Noise', 'Turbulent Noise', 'Cell Pattern', 'Fractal', 'Checkerboard', 'Invert', 'Solid Composite', 'CC Split', 'CC Split 2', 'CC Rainfall', 'CC Snowfall', 'CC Drizzle', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'Camera Lens Blur', 'CC Hair', 'Backgrounds'];
const NIGHT = ['Glow', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'CC Spotlight', 'Advanced Lightning', 'Beam', 'Channel Blur', '3D Glasses', 'Blend', 'Channel Combiner', 'VR Glow', 'VR Chromatic Aberrations', 'Cell Pattern', 'CC Star Burst', 'CC Snowfall', 'CC Rainfall', 'Vegas', 'Light...', 'CC Light Sweep', 'Fractal', 'CC Mr. Mercury', 'CC Blobbylize', 'Foam', 'CC Bubbles', 'CC Particle World', 'CC Particle Systems II', 'Particle Playground', 'Audio Spectrum', 'Radio Waves', 'Simple Choker', 'Matte Choker', 'Refine Hard Matte', 'Refine Soft Matte', 'mocha shape', 'Inner/Outer Key'];
const fills = (n) => FILLS.includes(n) || /background/i.test(n);
/** The family of a wheel item: its shape and its colour. */
const famOf = (id, scene) => { const k = String(id).slice(0, 3); return k === 'fx:' ? (scene ? 'colour' : 'fx') : k === 'pk:' ? 'pre' : k === 'pr:' ? (/User Presets/.test(id) ? 'out' : 'pre') : k === 'ex:' ? 'tool' : 'cmd'; };

/* ---------- the pen, in the family's colours ---------- */
function pen(d, s) {
  const { c: C, a, on } = now, L = s === 'light', N = s === 'dark', bg = L ? C : N ? on : a;
  const o = { P: bg, B: bg, A: N ? mix(a, '#ffffff', 0.38) : L ? a : C, T: L ? on : '#ffffff', G: L ? mix(C, on, 0.24) : N ? mix(on, C, 0.3) : mix(a, C, 0.4), Y: L ? mix(C, a, 0.52) : N ? C : mix(a, C, 0.75), H: `${s}|${a}` }; o.O = o.Y;
  const n = Object.assign({}, d, o), white = (v) => (L && typeof v === 'string' && (/^#f{6}$/i.test(v) || /^rgba\(255,\s*255,\s*255/.test(v)) ? on : v);
  ['box', 'rect', 'dot', 'ring', 'line', 'dia', 'cross', 'arrow', 'txt'].forEach((k) => { n[k] = (...v) => d[k](...v.map(white)); });
  // Material's corners are rounder: a bar is a pill, a panel has a big radius
  n.box = (x, y, w, h, r, f) => d.box(x, y, w, h, Math.min(w, h) < 5 ? r : Math.min(w, h) < 16 ? Math.min(w, h) / 2 : Math.max(r, 7), white(f));
  n.dia = (x, y, f, r = 5) => { shape(n.c, x, y, r, box(1.25, 1)); n.c.fillStyle = white(f); n.c.fill(); };
  n.star = (x, y, r, q, f) => (/^#f{6}$/i.test(f) || f === n.T ? key(n.c, x, y, r * 0.86, '#ffffff', '', q) : heroOf(n.c, x, y, r * 0.86, f, f === n.A ? (L ? C : on) : n.P, q));
  n.contour = (k, w, f) => { const c = n.c; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = f; c.lineWidth = w; c.setLineDash([130 * k, 400]); shape(c, 46, HY, 16.5, soft, soft, 1, -PI / 2); c.stroke(); c.restore(); };
  n.glyphs = () => { const s2 = 'MOE', px = 29, w = [...s2], W = w.map((x) => d.wide(x, px)), sum = W.reduce((p, q) => p + q, 0); let x = 46 - sum / 2; return { s: s2, w, px, X: W.map((q) => { x += q; return x - q / 2; }) }; };
  return n;
}

/* ---------- the container: 104 x 104 on the wheel ---------- */
const LOOP = 2600, S = 3;
/** demo = { f, fam, scene, fills, night }. play(demo, from, hold) · at(demo, t) draws one moment. */
function lens(base) {
  const cv = base.el; cv.classList.add('lens'); cv.width = cv.height = 104 * S; let raw = null, demo = null, id = 0, t0 = 0; const pens = new Map(), cover = new Map();
  const penOf = (fam, s) => { const k = fam + s; if (!pens.has(k)) pens.set(k, pen(raw, s)); return pens.get(k); };
  const draw = (t) => {
    raw = raw || base.pen(); if (!raw) return; const c = raw.c, f = demo.f, F = now = FAM[demo.fam] || FAM.fx;
    let whole = cover.get(f);
    if (whole === undefined) { side = 'light'; const d = penOf(demo.fam, 'light'); d.scene = !!demo.scene; d.used = new Set(); c.save(); try { f(d, 0.3); } catch (e) { /* drawn again below */ } c.restore(); whole = WHOLE.some((n) => d.used.has(n)); d.used = null; cover.set(f, whole); }
    side = demo.night ? 'dark' : whole ? 'ground' : 'light'; const d = penOf(demo.fam, side), big = whole || demo.fills; d.scene = !!demo.scene;
    const back = seg(t, 0.93, 1), k = spring(seg(t, 0.06, 0.6)) * (1 - ease(back)), turn = F.lobe ? TAU / F.lobe * t : (k - 1) * 0.5, pop = 1 - 0.06 * Math.sin(PI * seg(t, 0, 0.12));
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, 104, 104); c.save(); shape(c, 52, 52, 48 * pop, SHAPE.circle, SHAPE[F.shape], k, turn); c.clip();
    c.fillStyle = side === 'ground' ? F.on : d.P; c.fillRect(0, 0, 104, 104);
    const z = big ? 1.75 : 0.94; c.save(); c.translate(52, big ? 52 : 48); c.scale(z, z); c.translate(-46, big ? -30 : -29); f(d, t); c.restore();
    const out = Math.max(back, 1 - seg(t, 0, 0.04)); if (out > 0) { c.globalAlpha = out; c.globalCompositeOperation = 'source-over'; c.fillStyle = d.P; c.fillRect(0, 0, 104, 104); }
    c.restore();
  };
  const tick = () => { if (!demo || !cv.isConnected) { id = 0; return; } draw(((performance.now() - t0) % LOOP) / LOOP); id = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(id); id = 0; };
  return { el: cv, stop, at(x, t) { demo = x; draw(t); }, play(x, a = 0, hold = false) { stop(); demo = x; t0 = performance.now(); if (hold) { requestAnimationFrame(() => draw(0.8)); return; } tick(); if (!id) id = requestAnimationFrame(tick); } };
}

/* ---------- from outside ---------- */
const seedOf = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return (i) => { let x = Math.imul(h ^ (i * 0x9e3779b1), 0x85ebca6b) >>> 0; x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) >>> 0) % 1000) / 1000; }; };
/** A preset from outside: the hero rides a thick path with four keys. The path comes from the preset's name. */
const outPreset = (name) => {
  const r = seedOf(name), P = [0, 1, 2, 3].map((i) => [15 + i * 20.7, 8 + 34 * r(i + 1)]), m = P.map((p) => p[1]), lo = Math.min(...m), hi = Math.max(...m); P.forEach((p) => { p[1] = 13 + 28 * (hi - lo < 1 ? 0.5 : (p[1] - lo) / (hi - lo)); });
  const at = (q) => { const u = clamp(q) * 3, i = Math.min(2, Math.floor(u)), k = u - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], ease(k))]; };
  return (d, t) => { const k = go(t), L = Array.from({ length: 49 }, (_, i) => at(i / 48)), [x, y] = at(k); d.line(L, d.G, 5); if (k > 0) d.line(L.filter((_, i) => i / 48 <= k).concat([[x, y]]), d.A, 5); P.forEach(([a, b], i) => d.dot(a, b, 2, k >= i / 3 - 0.001 ? d.B : d.T)); heroOf(d.c, x, y, 11, d.T, d.B, k * TAU); };
};
/** A tool from outside: a tile with its two letters springs into its place. */
const outTool = (name) => { const w = two(name); return (d, t) => {
  const c = d.c, k = spring(seg(t, 0.1, 0.62)); c.save(); c.setLineDash([4, 5]); c.lineCap = 'round'; c.strokeStyle = d.G; c.lineWidth = 2.4; shape(c, 46, 29, 25, box(4.2, 0.92)); c.stroke(); c.restore();
  c.save(); c.translate(46, lerp(-34, 29, k)); c.rotate((1 - k) * -0.9); shape(c, 0, 0, 22.5, SHAPE.circle, box(4.2, 0.92), clamp(k)); c.fillStyle = d.A; c.fill(); c.fillStyle = d.B; c.font = '800 19px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 0, 1); c.restore();
}; };
module.exports = { DRAW, FAM, SHAPE, NIGHT, fills, famOf, key, lens, outPreset, outTool, two, mix, shape, SET, LOOP };
