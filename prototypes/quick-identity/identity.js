'use strict';
/**
 * MOE Quick's pictures, fifth round: one disc in two halves (proposal, README.md).
 * No frame, no logo, no ground. The halves make every turn, flip and twist readable; everything else is empty space.
 * Two tones of the panel's own text colour. The accent is used once in a picture, for the one thing that acts.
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

let W = '#ffffff', D = '#4a4852', V = '#8f6bff', P0 = '#0b0b0b';
const PEACH = '#ffb58f', VIO = '#8f6bff', TILT = -0.42, HY = 28, R = 20;
const SET = { coral: PEACH, gold: '#ffe1cf', mint: '#5a3fd0', sky: VIO };
/** The three treatments: '' flat · 'orb' one soft light, in colour · 'dots' a matrix of small dots. */
const lookNow = () => (typeof window !== 'undefined' && window.__Q && window.__Q.look) || '';
/** The disc: one half lit, one half quiet. As an orb the light runs softly from one side to the other. */
const halves = (c, x, y, r, a, b, q = 0) => {
  if (lookNow() === 'orb') { c.save(); c.translate(x, y); c.rotate(q + TILT); const g = c.createLinearGradient(r, 0, -r, 0); g.addColorStop(0, a); g.addColorStop(0.36, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore(); return; }
  c.save(); c.translate(x, y); c.rotate(q + TILT); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = b; c.fill(); c.beginPath(); c.arc(0, 0, r, -PI / 2, PI / 2); c.closePath(); c.fillStyle = a; c.fill(); c.restore(); };
const heroOf = (c, x, y, r, body, q = 0) => { if (r < 7) { c.beginPath(); c.arc(x, y, r * 0.72, 0, TAU); c.fillStyle = body; c.fill(); } else halves(c, x, y, r, body, mix(body, P0, 0.7), q); };
const key = (c, x, y, r, light, shade, q) => heroOf(c, x, y, r, /^#f{6}$/i.test(light) ? W : light, q);
const disc = (c, r = R) => { c.beginPath(); c.arc(46, HY, r, 0, TAU); };
/** What the effects are shown on. The same names as in quickPictures.DRAW. */
const DRAW = {
  full(c) { heroOf(c, 46, HY, R, W); },
  card(c) { c.save(); rr(c, 28, 10, 36, 36, 9); c.clip(); c.fillStyle = D; c.fillRect(28, 10, 36, 36); c.fillStyle = W; c.beginPath(); c.moveTo(54, 10); c.lineTo(64, 10); c.lineTo(64, 46); c.lineTo(38, 46); c.closePath(); c.fill(); c.restore(); },
  photo(c) { halves(c, 46, HY, R, PEACH, VIO); },
  dull(c) { DRAW.photo(c); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(125,122,132,.66)'; c.fillRect(0, 0, 92, 60); c.restore(); },
  lines(c) { c.save(); disc(c, 22); c.clip(); for (let y = 6; y < 52; y += 5.5) { c.fillStyle = W; c.fillRect(20, y, 52, 2.6); } c.restore(); },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = W; c.font = '500 34px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 30); },
  ball(c) { heroOf(c, 46, HY, R, W); },
  person(c) { heroOf(c, 46, HY, R * 0.8, W); },
  green(c) { disc(c, 25); c.fillStyle = '#35b665'; c.fill(); heroOf(c, 46, HY, 14, W); },
  matte(c) { disc(c); c.fillStyle = W; c.fill(); }
};
const FAM = {};
const WHOLE = ['full', 'photo', 'dull', 'lines', 'green'];
/** Pictures that make a whole image of their own. */
const FILLS = ['Gradient Ramp', '4-Color Gradient', 'Fractal Noise', 'Turbulent Noise', 'Cell Pattern', 'Fractal', 'Checkerboard', 'Invert', 'Solid Composite', 'CC Split', 'CC Split 2', 'CC Rainfall', 'CC Snowfall', 'CC Drizzle', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'Camera Lens Blur', 'CC Hair', 'Backgrounds', 'CC Radial ScaleWipe', 'CC Scale Wipe', 'Bevel Edges'];
const NIGHT = [], fills = (n) => FILLS.includes(n) || /background/i.test(n);
/** The family of a wheel item. */
const famOf = (id, scene) => { const k = String(id).slice(0, 3); return k === 'fx:' ? (scene ? 'colour' : 'fx') : k === 'pk:' ? 'pre' : k === 'pr:' ? (/User Presets/.test(id) ? 'out' : 'pre') : k === 'ex:' ? 'tool' : 'cmd'; };

/* ---------- the pen, in MOE's colours ---------- */
function pen(d) {
  W = d.T; P0 = d.back; D = mix(W, P0, 0.7); V = d.A;
  const n = Object.assign({}, d, { P: P0, B: P0, A: W, T: V, G: D, Y: V, O: V, H: 'half' + lookNow() + W });
  const thin = (x, y, w, h) => { const m = Math.min(w, h); if (m >= 14 || m < 4) return [x, y, w, h, m]; const q = Math.max(4, m * 0.55); return h <= w ? [x, y + (h - q) / 2, w, q, q] : [x + (w - q) / 2, y, q, h, q]; };
  n.flash = () => { disc(n.c); n.c.fillStyle = W; n.c.fill(); };
  n.box = (x, y, w, h, r, f) => {
    // a ground from edge to edge is not drawn: what stood there is only cleared away
    if (w >= 80 && h >= 48) { n.c.save(); n.c.globalCompositeOperation = 'destination-out'; n.c.fillRect(-20, -20, 140, 100); n.c.restore(); return; } const [a, b, e, g, m] = thin(x, y, w, h); d.box(a, b, e, g, m < 14 ? m / 2 : Math.max(r, 6), f); };
  n.rect = (x, y, w, h, f, l) => d.rect(x, y, w, h, f, 1.3);
  n.line = (p, f, w = 1, ...v) => d.line(p, f, Math.min(w, 1.8), ...v);
  n.ring = (x, y, r, f, w = 1, ...v) => d.ring(x, y, r, f, 1.3, ...v);
  n.dia = (x, y, f, r = 5) => { n.c.beginPath(); n.c.arc(x, y, Math.min(r, 5) * 0.62, 0, TAU); n.c.fillStyle = f; n.c.fill(); };
  n.star = (x, y, r, q, f) => heroOf(n.c, x, y, r * 0.95, /^#f{6}$/i.test(f) ? W : f, q);
  n.contour = (k, w, f) => { const c = n.c; c.save(); c.lineCap = 'round'; c.strokeStyle = V; c.lineWidth = 1.6; c.beginPath(); c.arc(46, HY, R + 4, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore(); };
  n.txt = (s, x, y, px, f, ...v) => { const c = n.c; c.save(); c.fillStyle = f === V && String(s).length > 0 ? W : f; c.font = `500 ${px * 0.86}px "MOE Display", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (v[0]) { c.strokeStyle = f; c.fillText(s, x, y); } else c.fillText(s, x, y); c.restore(); };
  n.glyphs = () => { const s2 = 'MOE', px = 30, w = [...s2], Z = w.map((x) => d.wide(x, px) * 0.92), sum = Z.reduce((p, q) => p + q, 0); let x = 46 - sum / 2; return { s: s2, w, px, X: Z.map((q) => { x += q; return x - q / 2; }) }; };
  return n;
}

/* ---------- the container: 104 x 104 on the wheel ---------- */
/** One round is 1.5 s: the change itself takes about half a second, then the result rests. */
const LOOP = 1500, S = 3;
let spare = null, small = null;
const sheetOf = (n) => { const e = document.createElement('canvas'); e.width = e.height = n; return e.getContext('2d', { willReadFrequently: n < 100 }); };
/** The orb's colour: the light parts of the picture take one soft violet, rose and peach. */
function orb(cv, c) {
  spare = spare || sheetOf(104 * S); spare.clearRect(0, 0, cv.width, cv.width); spare.drawImage(cv, 0, 0);
  const g = c.createLinearGradient(22 * S, 74 * S, 84 * S, 20 * S); g.addColorStop(0, '#7a5cff'); g.addColorStop(0.42, '#c79dff'); g.addColorStop(0.72, '#ffabc9'); g.addColorStop(1, '#ffd9b8');
  c.globalCompositeOperation = 'multiply'; c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.width); c.globalCompositeOperation = 'destination-in'; c.drawImage(spare.canvas, 0, 0); c.globalCompositeOperation = 'source-over';
}
/** The same picture as a matrix of dots: a dot is as big as its place is light. */
function dots(cv, c) {
  const n = 32, q = cv.width / n; small = small || sheetOf(n); small.clearRect(0, 0, n, n); small.imageSmoothingQuality = 'high'; small.drawImage(cv, 0, 0, n, n); const D4 = small.getImageData(0, 0, n, n).data;
  c.clearRect(0, 0, cv.width, cv.width); const quiet = mix(W, P0, 0.86);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, a = D4[i + 3] / 255, hi = Math.max(D4[i], D4[i + 1], D4[i + 2]), m = Math.min(1, a * hi / 255 * 1.1), r = Math.hypot(x - 15.5, y - 13.7);
    if (m < 0.07) { if (r > 13.6) continue; c.fillStyle = quiet; c.beginPath(); c.arc((x + 0.5) * q, (y + 0.5) * q, q * 0.13, 0, TAU); c.fill(); continue; }
    const k = 255 / Math.max(1, hi); c.fillStyle = `rgb(${D4[i] * k | 0},${D4[i + 1] * k | 0},${D4[i + 2] * k | 0})`; c.beginPath(); c.arc((x + 0.5) * q, (y + 0.5) * q, q * (0.09 + 0.38 * m), 0, TAU); c.fill();
  }
}
/** demo = { f, fam, scene, fills, night }. play(demo, from, hold) · at(demo, t) draws one moment. */
function lens(base) {
  const cv = base.el; cv.classList.add('lens'); cv.width = cv.height = 104 * S; let raw = null, demo = null, id = 0, t0 = 0; const pens = new Map(), cover = new Map();
  const penOf = () => { const k = lookNow(); if (!pens.has(k)) pens.set(k, pen(raw)); return pens.get(k); };
  const draw = (u) => {
    const t = u + 0.15 * Math.sin(PI * u); // quick first, slower at the end
    if (!raw) { raw = base.pen(); if (!raw) return; const bg = window.getComputedStyle(cv).getPropertyValue('--bg').trim(); raw.back = /^#[0-9a-f]{6}$/i.test(bg) ? bg : '#0b0b0b'; } const c = raw.c, f = demo.f, d = penOf(); d.scene = !!demo.scene;
    let whole = cover.get(f);
    if (whole === undefined) { d.used = new Set(); c.save(); try { f(d, 0.3); } catch (e) { /* drawn again below */ } c.restore(); whole = WHOLE.some((n) => d.used.has(n)); d.used = null; cover.set(f, whole); }
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, 104, 104);
    c.save(); c.beginPath(); c.arc(52, demo.fills ? 46 : 52, demo.fills ? 26 : 51, 0, TAU); c.clip();
    const z = demo.fills ? 1 : whole ? 1.2 : 0.84; c.translate(52, 46); c.scale(z, z); c.translate(-46, demo.fills ? -30 : whole ? -HY : -30); f(d, t); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none'; if (lookNow() === 'orb' && !demo.scene && !demo.fills) orb(cv, c); if (lookNow() === 'dots') dots(cv, c);
    // it comes and it goes: no cut between two rounds
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.filter = 'none'; c.globalCompositeOperation = 'destination-in'; c.fillStyle = `rgba(0,0,0,${Math.min(ease(seg(u, 0, 0.06)), 1 - ease(seg(u, 0.93, 1)))})`; c.fillRect(0, 0, 104, 104); c.globalCompositeOperation = 'source-over';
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
  return (d, t) => { const k = go(t), L = Array.from({ length: 49 }, (_, i) => at(i / 48)), [x, y] = at(k); d.line(L, D, 1.6); if (k > 0) d.line(L.filter((_, i) => i / 48 <= k).concat([[x, y]]), W, 1.8); [P[0], P[3]].forEach(([a, b]) => d.dot(a, b, 2.4, D)); heroOf(d.c, x, y, 8.5, W, k * TAU); };
};
/** A tool from outside: a tile with its two letters springs into its place. */
const outTool = (name) => { const w = two(name); return (d, t) => {
  const c = d.c, k = go(t, 0.06, 0.6), a = go(t, 0.2, 0.6); c.save(); c.lineCap = 'round'; c.lineWidth = 1.6; c.strokeStyle = D; c.beginPath(); c.arc(46, 30, 29, 0, TAU); c.stroke(); c.strokeStyle = W; c.beginPath(); c.arc(46, 30, 29, -PI / 2, -PI / 2 + Math.max(0.001, PI * k)); c.stroke();
  c.globalAlpha = a; c.fillStyle = W; c.font = '500 23px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 31); c.restore();
}; };
module.exports = { DRAW, fills, famOf, NIGHT, key, lens, outPreset, outTool, two, mix, SET, LOOP };
