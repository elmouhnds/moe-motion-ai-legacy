'use strict';
/**
 * MOE Quick's one style for every moving picture: the Light (v1.36, docs/features/QUICK_PICTURES.md - the owner chose it on a live preview).
 *
 * One soft orb, on nothing: no frame, no ground, no logo. Its light runs from one side to the other, so a turn, a flip or a twist is seen.
 * Everything light in a picture takes ONE colour, violet to rose to peach. A picture about colour keeps its own two colours instead.
 *
 *   player(hold)   { el, play(demo), at(demo, t), stop } - the canvas. demo = (d, t), with demo.scene (about colour) and demo.fills (fills the circle)
 *   DRAW           what an effect is shown on; quickPictures.js draws every effect on these
 *   outPreset(name) · outTool(name)   the one shape of a preset, and of a tool, from outside After Effects
 *
 * A picture is drawn on a pen of 92 x 60 (d.A light · d.T the one thing that acts · d.G quiet · d.B the wheel's own ground), t = 0..1.
 * On a light theme the finished drawing is turned into its negative and the colour is laid on the dark parts: the same picture, and its maths, on both.
 * A picture that keeps its own colours cannot be turned: there d.A is a dark ink instead.
 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, k) => a + (b - a) * k;
const go = (t, a = 0.12, b = 0.6) => ease(seg(t, a, b));
const hex = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(String(h).trim()) || [0, '888888']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const isWhite = (f) => /^#f{3}(f{3})?$/i.test(f);
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

const PEACH = '#ffb58f', VIOLET = '#8f6bff', SET = { coral: PEACH, gold: '#ffe1cf', mint: '#5a3fd0', sky: VIOLET };
const TILT = -0.42, HY = 28, R = 20;
let W = '#ffffff', D = '#4a4a4a', P0 = '#0b0b0b'; // the light, the quiet and the ground of the picture being drawn

/** The orb: its light runs softly from one side to the other. */
const orb = (c, x, y, r, a, b, q = 0) => { c.save(); c.translate(x, y); c.rotate(q + TILT); const g = c.createLinearGradient(r, 0, -r, 0); g.addColorStop(0, a); g.addColorStop(0.36, a); g.addColorStop(1, b); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore(); };
/** The same, by its light side alone; a very small one is a plain dot. */
const key = (c, x, y, r, light, q = 0) => { const a = isWhite(light) ? W : light; if (r < 7) { c.beginPath(); c.arc(x, y, Math.max(0, r) * 0.72, 0, TAU); c.fillStyle = a; c.fill(); } else orb(c, x, y, r, a, mix(a, P0, 0.7), q); };
const disc = (c, r = R) => { c.beginPath(); c.arc(46, HY, r, 0, TAU); };
/** What the effects are shown on. */
const DRAW = {
  full(c) { key(c, 46, HY, R, W); },
  card(c) { c.save(); rr(c, 28, 10, 36, 36, 9); c.clip(); c.fillStyle = D; c.fillRect(28, 10, 36, 36); c.fillStyle = W; c.beginPath(); c.moveTo(54, 10); c.lineTo(64, 10); c.lineTo(64, 46); c.lineTo(38, 46); c.closePath(); c.fill(); c.restore(); },
  photo(c) { orb(c, 46, HY, R, PEACH, VIOLET); },
  dull(c) { DRAW.photo(c); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(125,122,132,.66)'; c.fillRect(0, 0, 92, 60); c.restore(); },
  lines(c) { c.save(); disc(c, 22); c.clip(); for (let y = 6; y < 52; y += 5.5) { c.fillStyle = W; c.fillRect(20, y, 52, 2.6); } c.restore(); },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = W; c.font = '520 34px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 30); },
  ball(c) { key(c, 46, HY, R, W); },
  person(c) { key(c, 46, HY, R * 0.8, W); },
  green(c) { disc(c, 25); c.fillStyle = '#35b665'; c.fill(); key(c, 46, HY, 14, W); },
  matte(c) { disc(c); c.fillStyle = W; c.fill(); }
};
/** Samples that stand in the middle by themselves: they are shown larger. */
const WHOLE = ['full', 'photo', 'dull', 'lines', 'green'];
/** Pictures that are an image of their own from edge to edge: they fill the circle and keep their own light. */
const FILLS = ['Gradient Ramp', '4-Color Gradient', 'Fractal Noise', 'Turbulent Noise', 'Cell Pattern', 'Fractal', 'Checkerboard', 'Invert', 'Solid Composite', 'CC Rainfall', 'CC Snowfall', 'CC Drizzle', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'Camera Lens Blur', 'CC Hair', 'CC Radial ScaleWipe', 'CC Scale Wipe', 'Bevel Edges'];
const fills = (name) => FILLS.includes(name);

/* ---------- the pen ---------- */
/** The plain pen of a canvas, 92 x 60. Its weight is 520: at exactly 500 the browser takes MOE Sign's own face, which holds two signs and no letters. */
function rawPen(cv) {
  const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
  const s = window.getComputedStyle(cv), v = (n, d) => { const x = s.getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(x) ? x : d; };
  const path = (P) => { c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
  const fill = (f) => { c.fillStyle = f; c.fill(); }, line = (f, w) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const round = (x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
  return { c, line, fill, path, round, ground: v('--bg', '#0b0b0b'), accent: v('--accent', '#8052ff'),
    box: (x, y, w, h, r, f) => { const q = Math.max(0, Math.min(r, w / 2, h / 2)); rr(c, x, y, w, h, q); fill(f); },
    wide: (w, px) => { c.font = `520 ${px}px "MOE Display", sans-serif`; return c.measureText(w).width; } };
}
/** The pen a picture draws with: thin lines, soft pills, dots for keys, and nothing behind. own = the picture keeps its own colours. */
function penOf(p, own) {
  const c = p.c, h = hex(p.ground), day = 0.3 * h[0] + 0.59 * h[1] + 0.11 * h[2] > 128;
  const dark = day && own; W = dark ? '#000000' : '#ffffff'; P0 = dark ? '#ffffff' : day ? '#000000' : p.ground; D = mix(W, P0, 0.7);
  const deep = mix(p.accent, '#000000', 0.35), V = !day ? p.accent : own ? deep : '#' + hex(deep).map((x) => (255 - x).toString(16).padStart(2, '0')).join(''), ink = (f) => (isWhite(f) ? W : f);
  const thin = (x, y, w, hh) => { const m = Math.min(w, hh); if (m >= 14 || m < 4) return [x, y, w, hh, m]; const q = Math.max(4, m * 0.55); return hh <= w ? [x, y + (hh - q) / 2, w, q, q] : [x + (w - q) / 2, y, q, hh, q]; };
  const d = { c, day, P: P0, B: P0, A: W, T: V, G: D, Y: V, O: V, H: W + P0, W, ground: p.ground, wide: p.wide };
  d.flash = () => { disc(c); c.fillStyle = W; c.fill(); };
  d.box = (x, y, w, hh, r, f) => {
    // a ground from edge to edge is not drawn: what stood there is only cleared away
    if (w >= 80 && hh >= 48) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillRect(-20, -20, 140, 100); c.restore(); return; }
    const [a, b, e, g, m] = thin(x, y, w, hh); p.box(a, b, e, g, m < 14 ? m / 2 : Math.max(r, 6), ink(f));
  };
  d.rect = (x, y, w, hh, f) => { c.strokeStyle = ink(f); c.lineWidth = 1.3; c.strokeRect(x, y, w, hh); };
  d.line = (P, f, w = 1) => { p.path(P); p.line(ink(f), Math.min(w, 1.8)); };
  d.dot = (x, y, r, f) => { p.round(x, y, r); p.fill(ink(f)); };
  d.ring = (x, y, r, f) => { p.round(x, y, r); p.line(ink(f), 1.3); };
  d.dia = (x, y, f, r = 5) => { p.round(x, y, Math.min(r, 5) * 0.62); p.fill(ink(f)); };
  d.cross = (x, y, r, f) => { [[[x - r, y], [x + r, y]], [[x, y - r], [x, y + r]]].forEach((l) => { p.path(l); p.line(ink(f), 2); }); p.round(x, y, r * 0.55); p.line(ink(f), 2); };
  d.arrow = (x, y, k, f) => { p.path([[x - 9 * k, y - 8], [x + 9 * k, y], [x - 9 * k, y + 8], [x - 9 * k, y - 8]]); p.fill(ink(f)); };
  d.star = (x, y, r, q, f) => key(c, x, y, r * 0.95, f, q);
  d.contour = (k) => { c.save(); c.lineCap = 'round'; c.strokeStyle = V; c.lineWidth = 1.6; c.beginPath(); c.arc(46, HY, R + 4, -PI / 2, -PI / 2 + TAU * k); c.stroke(); c.restore(); };
  d.txt = (s, x, y, px, f, outline) => { c.save(); c.fillStyle = f === V ? W : ink(f); c.font = `520 ${px * 0.86}px "MOE Display", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (outline) { c.strokeStyle = W; c.lineWidth = 1.3; c.lineJoin = 'round'; c.strokeText(s, x, y); } else c.fillText(s, x, y); c.restore(); };
  d.glyphs = () => { const s = 'MOE', px = 30, w = [...s], Z = w.map((x) => p.wide(x, px) * 0.92), sum = Z.reduce((a, b) => a + b, 0); let x = 46 - sum / 2; return { s, w, px, X: Z.map((q) => { x += q; return x - q / 2; }) }; };
  return d;
}

/* ---------- the canvas: the wheel's whole middle, 104 x 104 ---------- */
/** One round is 1.5 s: the change itself takes about half a second, then the result rests. */
const LOOP = 1500, S = 3, SIZE = 104 * S;
const NIGHT = ['#7a5cff', '#c79dff', '#ffabc9', '#ffd9b8'], DAY = ['#4a22d8', '#8a3fe0', '#d63f86', '#e8703a'];
let spare = null;
/** The one colour: laid on everything light (on a light theme, on everything dark; day = its ground). */
function colour(cv, c, day) {
  if (!spare) { const e = document.createElement('canvas'); e.width = e.height = SIZE; spare = e.getContext('2d'); }
  spare.clearRect(0, 0, SIZE, SIZE); spare.drawImage(cv, 0, 0);
  if (day) { c.clearRect(0, 0, SIZE, SIZE); c.filter = 'invert(1)'; c.drawImage(spare.canvas, 0, 0); c.filter = 'none'; }
  const g = c.createLinearGradient(22 * S, 74 * S, 84 * S, 20 * S); (day ? DAY : NIGHT).forEach((x, i) => g.addColorStop([0, 0.42, 0.72, 1][i], x));
  c.globalCompositeOperation = day ? 'screen' : 'multiply'; c.fillStyle = g; c.fillRect(0, 0, SIZE, SIZE);
  if (day) { c.globalCompositeOperation = 'multiply'; c.fillStyle = day; c.fillRect(0, 0, SIZE, SIZE); } // white is the wheel's own ground there
  c.globalCompositeOperation = 'destination-in'; c.drawImage(spare.canvas, 0, 0); c.globalCompositeOperation = 'source-over';
}
/** A canvas that plays a picture. hold = one still moment of it. */
function player(hold) {
  const cv = document.createElement('canvas'); cv.className = 'pie-screen'; cv.width = cv.height = SIZE; cv.setAttribute('aria-hidden', 'true');
  let raw = null, d = null, demo = null; const pens = {}; let id = 0, t0 = 0; const cover = new Map();
  const plain = () => { d.c.globalAlpha = 1; d.c.filter = 'none'; d.c.globalCompositeOperation = 'source-over'; };
  function draw(u) {
    if (!raw) { raw = rawPen(cv); if (!raw) return; }
    const own = !!(demo.scene || demo.fills); d = pens[own] || (pens[own] = penOf(raw, own));
    W = d.W; P0 = d.P; D = d.G; // two canvases may be on two grounds
    const c = d.c, t = u + 0.15 * Math.sin(PI * u); // quick first, slower at the end
    d.scene = !!demo.scene;
    let whole = cover.get(demo);
    if (whole === undefined) { d.used = new Set(); c.save(); demo(d, 0.3); c.restore(); whole = WHOLE.some((n) => d.used.has(n)); d.used = null; cover.set(demo, whole); }
    c.setTransform(S, 0, 0, S, 0, 0); plain(); c.clearRect(0, 0, 104, 104);
    c.save(); c.beginPath(); c.arc(52, demo.fills ? 46 : 52, demo.fills ? 26 : 51, 0, TAU); c.clip();
    const z = demo.fills ? 1 : whole ? 1.2 : 0.84; c.translate(52, 46); c.scale(z, z); c.translate(-46, !demo.fills && whole ? -HY : -30); demo(d, t); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); plain(); if (!own) colour(cv, c, d.day && d.ground);
    // it comes and it goes: no cut between two rounds
    const a = Math.min(ease(seg(u, 0, 0.06)), 1 - ease(seg(u, 0.93, 1)));
    if (a < 1) { c.setTransform(S, 0, 0, S, 0, 0); plain(); c.globalCompositeOperation = 'destination-in'; c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(0, 0, 104, 104); plain(); }
  }
  const tick = () => { id = 0; if (!demo || !cv.isConnected) return; draw(((performance.now() - t0) % LOOP) / LOOP); id = requestAnimationFrame(tick); };
  /** The result; for one that ends on nothing (a wipe), the way there. */
  const still = () => { draw(0.8); if (d && !d.c.getImageData(0, 0, SIZE, SIZE).data.some((v, i) => i % 4 === 3 && v > 40)) draw(0.26); };
  const stop = () => { if (id) cancelAnimationFrame(id); id = 0; };
  return { el: cv, stop, at(x, u) { demo = x; draw(u); }, play(x) { stop(); demo = x; if (!demo) return; t0 = performance.now(); if (hold) still(); else tick(); } };
}

/* ---------- from outside After Effects ---------- */
const seedOf = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return (i) => { let x = Math.imul(h ^ (i * 0x9e3779b1), 0x85ebca6b) >>> 0; x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) >>> 0) % 1000) / 1000; }; };
/** A preset from outside: the orb rides a path of four keys. The path comes from the preset's name, so each has its own and keeps it. */
function outPreset(name) {
  const r = seedOf(name), P = [0, 1, 2, 3].map((i) => [15 + i * 20.7, r(i + 1)]), m = P.map((p) => p[1]), lo = Math.min(...m), hi = Math.max(...m); P.forEach((p) => { p[1] = 13 + 28 * (hi - lo < 0.03 ? 0.5 : (p[1] - lo) / (hi - lo)); });
  const at = (q) => { const u = clamp(q) * 3, i = Math.min(2, Math.floor(u)), k = u - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], ease(k))]; }, L = Array.from({ length: 49 }, (_, i) => at(i / 48));
  return (d, t) => { const k = go(t), [x, y] = at(k); d.line(L, d.G, 1.6); if (k > 0) d.line(L.filter((_, i) => i / 48 <= k).concat([[x, y]]), d.A, 1.8); [P[0], P[3]].forEach(([a, b]) => d.dot(a, b, 2.4, d.G)); d.star(x, y, 9, k * TAU, d.A); };
}
/** The two letters of a name: "Deep Glow" is DG, "Saber" is SA. */
const two = (s) => { const w = String(s).replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean); return (w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || '?')].slice(0, 2).join('')).toUpperCase(); };
/** A tool from outside: its two letters, and a thin ring of light that closes half way round them. */
function outTool(name) {
  const w = two(name), arc = (c, f, k) => { c.strokeStyle = f; c.beginPath(); c.arc(46, 30, 29, -PI / 2, -PI / 2 + Math.max(0.001, k * TAU)); c.stroke(); };
  return (d, t) => { const c = d.c; c.save(); c.lineCap = 'round'; c.lineWidth = 1.6; arc(c, d.G, 1); arc(c, d.A, 0.5 * go(t, 0.06, 0.6)); c.globalAlpha = go(t, 0.2, 0.6); d.txt(w, 46, 31, 26.7, d.A); c.restore(); };
}
module.exports = { DRAW, LOOP, SET, player, fills, key, mix, outPreset, outTool, two };
