'use strict';
/**
 * MOE Quick's pictures, fourth round: MOE's own identity, simple shapes (proposal, README.md).
 *   the hero    MOE's mark itself: one thick round line (extension/icons/moe-mark-128.png, measured). Every effect happens to it
 *   the shapes  three only: a square tile (what After Effects has), a diamond (a preset from outside), a circle (a tool from outside)
 *   the colours black, white, MOE's violet for the thing, MOE's gold for the change. Flat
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

/* ---------- three shapes ---------- */
const box = (n, z, turn = 0) => (a) => { const c = Math.abs(Math.cos(a + turn)), s = Math.abs(Math.sin(a + turn)); return z / Math.pow(Math.pow(c, n) + Math.pow(s, n), 1 / n); };
function shape(c, x, y, r, f, g = f, k = 1) { c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, q = r * lerp(f(a), g(a), k); c[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); }
const diamond = (c, x, y, r) => { c.save(); c.translate(x, y); c.rotate(PI / 4); const q = r * 0.76; rr(c, -q, -q, q * 2, q * 2, q * 0.42); c.restore(); };
const V = '#8052ff', GOLD = '#ffb829', INK = '#0b0b0b', RIM = '#34245f';
/** The container of a family: what is drawn round the picture, and the colour of its edge. */
const FAM = { fx: { shape: 'tile', rim: RIM }, out: { shape: 'gem', rim: GOLD }, tool: { shape: 'disc', rim: '#ffffff' } };
FAM.colour = FAM.cmd = FAM.pre = FAM.fx;
const holder = (c, f) => { if (f.shape === 'tile') rr(c, 9.5, 9.5, 85, 85, 21); else if (f.shape === 'gem') { c.save(); c.translate(52, 52); c.rotate(PI / 4); rr(c, -36, -36, 72, 72, 17); c.restore(); } else { c.beginPath(); c.arc(52, 52, 47, 0, 7); } };
let side = 'tile'; // what the hero stands on: the black tile, or violet from edge to edge
/** MOE's mark, r = half its width. One closed line through its four points. */
const MARK = [[-0.95, 0.93], [-0.78, -0.62], [0.96, 0.95], [0.65, -0.95]];
const trace = (c, x, y, r) => { c.beginPath(); MARK.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](x + a * r, y + b * r)); c.closePath(); };
const heroOf = (c, x, y, r, body, dot, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); if (r < 7.8) { diamond(c, 0, 0, r); c.fillStyle = body; c.fill(); } else { c.lineJoin = c.lineCap = 'round'; c.lineWidth = Math.max(2.2, r * 0.31); c.strokeStyle = body; trace(c, 0, 0, r * 0.93); c.stroke(); } c.restore(); };
const plain = (c, x, y, r, a) => heroOf(c, x, y, r, '#ffffff', '', a), violet = (c, x, y, r, a) => heroOf(c, x, y, r, V, '', a);
/** more.js and the demos ask for "the hero, light, with a shade": it takes the colours of where it stands. */
const key = (c, x, y, r, light, shade, a) => (/^#f{6}$/i.test(light) ? (side === 'tile' ? violet : plain)(c, x, y, r, a) : heroOf(c, x, y, r, light, shade, a));
const HY = 28, SET = { coral: '#ffffff', gold: GOLD, mint: '#3a1f9e', sky: V };
const flat = (c, f) => { c.fillStyle = f; c.fillRect(0, 0, 92, 60); };
/** What the effects are shown on. The same names as in quickPictures.DRAW; the ground runs to the very edge. */
const DRAW = {
  full(c) { flat(c, V); plain(c, 46, HY, 16.5); },
  card(c) { rr(c, 23, 6, 46, 44, 11); c.fillStyle = V; c.fill(); plain(c, 46, HY, 13); },
  photo(c) { flat(c, V); c.fillStyle = GOLD; c.beginPath(); c.arc(65, 12, 9, 0, 7); c.fill(); c.fillStyle = '#3a1f9e'; c.fillRect(0, 45, 92, 15); plain(c, 45, HY, 13.5); },
  dull(c) { DRAW.photo(c); c.save(); c.globalCompositeOperation = 'source-atop'; flat(c, 'rgba(120,118,128,.62)'); c.restore(); },
  lines(c) { flat(c, V); c.strokeStyle = '#ffffff'; c.globalAlpha = 0.35; c.lineWidth = 1.5; for (let x = 2; x < 92; x += 11) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 60); c.stroke(); } for (let y = 6; y < 60; y += 11) { c.beginPath(); c.moveTo(0, y); c.lineTo(92, y); c.stroke(); } c.globalAlpha = 1; plain(c, 46, HY, 13); },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = '#ffffff'; c.font = '800 36px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 31); },
  ball(c) { violet(c, 46, HY, 17); },
  person(c) { (side === 'tile' ? violet : plain)(c, 46, HY, 17); },
  green(c) { flat(c, '#2fb457'); plain(c, 46, HY, 16.5); },
  matte(c) { plain(c, 46, HY, 18); }
};
const WHOLE = ['full', 'photo', 'dull', 'lines', 'green'];
/** Pictures that make a whole image of their own. */
const FILLS = ['Gradient Ramp', '4-Color Gradient', 'Fractal Noise', 'Turbulent Noise', 'Cell Pattern', 'Fractal', 'Checkerboard', 'Invert', 'Solid Composite', 'CC Split', 'CC Split 2', 'CC Rainfall', 'CC Snowfall', 'CC Drizzle', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'Camera Lens Blur', 'CC Hair', 'Backgrounds'];
const NIGHT = [], fills = (n) => FILLS.includes(n) || /background/i.test(n);
/** The family of a wheel item. */
const famOf = (id, scene) => { const k = String(id).slice(0, 3); return k === 'fx:' ? (scene ? 'colour' : 'fx') : k === 'pk:' ? 'pre' : k === 'pr:' ? (/User Presets/.test(id) ? 'out' : 'pre') : k === 'ex:' ? 'tool' : 'cmd'; };

/* ---------- the pen, in MOE's colours ---------- */
function pen(d, s) {
  const L = s === 'tile', bg = L ? INK : V;
  const o = { P: bg, B: bg, A: L ? V : GOLD, T: '#ffffff', G: L ? '#4b4660' : '#b9a0ff', Y: GOLD, O: GOLD, H: s };
  const n = Object.assign({}, d, o);
  // simple: a bar is a pill, a panel has the tile's own soft corner, a line is never thin
  n.box = (x, y, w, h, r, f) => d.box(x, y, w, h, Math.min(w, h) < 5 ? r : Math.min(w, h) < 14 ? Math.min(w, h) / 2 : Math.max(r, 6), f);
  n.line = (p, f, w = 1, ...v) => d.line(p, f, w < 2.4 ? Math.max(2, w * 1.4) : w, ...v);
  n.ring = (x, y, r, f, w = 1, ...v) => d.ring(x, y, r, f, Math.max(2, w), ...v);
  n.dia = (x, y, f, r = 5) => { diamond(n.c, x, y, Math.max(r, 4.6)); n.c.fillStyle = f; n.c.fill(); };
  n.star = (x, y, r, q, f) => (/^#f{6}$/i.test(f) ? key(n.c, x, y, r * 0.86, '#ffffff', '', q) : heroOf(n.c, x, y, r * 0.86, f, '', q));
  n.contour = (k, w, f) => { const c = n.c; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = f; c.lineWidth = Math.max(w, 5); c.setLineDash([112 * k, 400]); trace(c, 46, HY, 16.5 * 0.93); c.stroke(); c.restore(); };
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
    raw = raw || base.pen(); if (!raw) return; const c = raw.c, f = demo.f, F = FAM[demo.fam] || FAM.fx;
    let whole = cover.get(f);
    if (whole === undefined) { side = 'tile'; const d = penOf('', 'tile'); d.scene = !!demo.scene; d.used = new Set(); c.save(); try { f(d, 0.3); } catch (e) { /* drawn again below */ } c.restore(); whole = WHOLE.some((n) => d.used.has(n)); d.used = null; cover.set(f, whole); }
    side = whole ? 'ground' : 'tile'; const d = penOf('', side), big = whole || demo.fills; d.scene = !!demo.scene;
    const back = seg(t, 0.93, 1);
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, 104, 104); c.save(); holder(c, F); c.clip();
    c.fillStyle = INK; c.fillRect(0, 0, 104, 104);
    const z = big ? 1.66 : F.shape === 'tile' ? 0.86 : 0.8; c.save(); c.translate(52, big ? 52 : 50); c.scale(z, z); c.translate(-46, big ? -30 : -29); f(d, t); c.restore();
    const out = Math.max(back, 1 - seg(t, 0, 0.04)); if (out > 0) { c.globalAlpha = out; c.globalCompositeOperation = 'source-over'; c.fillStyle = INK; c.fillRect(0, 0, 104, 104); }
    c.restore(); holder(c, F); c.globalAlpha = 1; c.filter = 'none'; c.globalCompositeOperation = 'source-over'; c.lineWidth = 3.4; c.strokeStyle = F.rim; c.stroke();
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
  return (d, t) => { const k = go(t), L = Array.from({ length: 49 }, (_, i) => at(i / 48)), [x, y] = at(k); d.line(L, d.G, 4); if (k > 0) d.line(L.filter((_, i) => i / 48 <= k).concat([[x, y]]), V, 4); P.forEach(([a, b], i) => d.dia(a, b, k >= i / 3 - 0.001 ? V : '#8b86a0', 5)); diamond(d.c, x, y, 9); d.c.fillStyle = GOLD; d.c.fill(); };
};
/** A tool from outside: a tile with its two letters springs into its place. */
const outTool = (name) => { const w = two(name); return (d, t) => {
  const c = d.c, k = spring(seg(t, 0.1, 0.6)), q = go(t, 0.1, 0.55); c.save(); c.translate(46, 29); c.scale(lerp(0.4, 1, k), lerp(0.4, 1, k)); c.globalAlpha = clamp(k * 2); c.fillStyle = '#ffffff'; c.font = '800 34px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 0, 0); c.restore();
  if (q > 0) d.line([[46 - 13 * q, 50], [46 + 13 * q, 50]], GOLD, 4);
}; };
module.exports = { DRAW, FAM, NIGHT, fills, famOf, key, lens, outPreset, outTool, two, mix, shape, SET, LOOP };
