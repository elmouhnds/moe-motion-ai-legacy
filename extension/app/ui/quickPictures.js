'use strict';
/**
 * MOE Quick's library of pictures: for everything a slice may hold, a small moving picture, an icon of its own, and - for
 * After Effects' menu commands - its short name, published shortcut and what it needs.
 *
 *   COMMANDS  [menu name, slice name, shortcut, icon, needs, picture(d, t), isNew]     beyond the wheel's own 29
 *   EFFECTS   'Category': { 'Effect name': [icon, picture(d, t)] }
 *   FAMILY    a picture and an icon for an effect this table does not know (another maker's plugin), by category
 *   PRESETS   a picture and an icon by the preset's folder
 *   MATCH     the effects' match names (After Effects Scripting Guide, "First-Party Effect Match Names"): the same picture in
 *             After Effects of any language
 * v1.29 (docs/features/QUICK_PICTURES.md - the owner approved it on a live preview).
 *
 * A picture is a drawing of the idea on a sample of our own (a small photo, a card), never the user's layers and never After
 * Effects' render. d = the pen of quickLooks.player(), 92 x 60; t runs 0..1 and every picture ends where it began or on its result.
 */
const ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp((t - a) / (b - a));
const PI = Math.PI, TAU = PI * 2;
const go = (t, a = 0.12, b = 0.6) => ease(seg(t, a, b));          // to the result, and stay
const loop = (t) => 0.5 - 0.5 * Math.cos(t * TAU);                // there and back
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (x, y = 0) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
const fbm = (x, y) => smooth(x, y) * 0.6 + smooth(x * 2.1 + 7, y * 2.1 + 3) * 0.27 + smooth(x * 4.3 + 1, y * 4.3 + 9) * 0.13;
const lumOf = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;

/* ---------- our own samples, drawn once per theme colour ---------- */
const W = 138, H = 90, Q = 1.5; // the small picture effects are worked out on: 92 x 60 at one and a half
const made = new Map();
function canvas(w = W, h = H) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); }
const DRAW = {
  // a small sunset: every hue a colour effect needs, from dark to light
  photo(c) {
    c.save(); rr(c, 4, 4, 84, 52, 6); c.clip();
    const g = c.createLinearGradient(0, 4, 0, 44); g.addColorStop(0, '#2f6fc4'); g.addColorStop(0.55, '#f0a07a'); g.addColorStop(1, '#ffd98a'); c.fillStyle = g; c.fillRect(0, 0, 92, 60);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(62, 24, 7.5, 0, 7); c.fill();
    c.fillStyle = '#6a5a9c'; c.beginPath(); c.moveTo(4, 40); c.lineTo(24, 20); c.lineTo(40, 36); c.lineTo(54, 26); c.lineTo(88, 44); c.lineTo(88, 60); c.lineTo(4, 60); c.fill();
    c.fillStyle = '#2f8f5b'; c.beginPath(); c.moveTo(4, 46); c.quadraticCurveTo(34, 36, 88, 50); c.lineTo(88, 60); c.lineTo(4, 60); c.fill();
    c.fillStyle = '#d2463c'; c.fillRect(20, 40, 11, 9); c.fillStyle = '#7d1f2a'; c.beginPath(); c.moveTo(17, 41); c.lineTo(25.5, 33); c.lineTo(34, 41); c.fill();
    c.restore();
  },
  dull(c) { DRAW.photo(c); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(128,124,120,.55)'; c.fillRect(0, 0, 92, 60); c.restore(); },
  // a layer: a card with a star, on nothing
  card(c, A, T) { c.fillStyle = A; rr(c, 20, 10, 52, 40, 7); c.fill(); c.fillStyle = T; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * PI / 5 - PI / 2, r = i % 2 ? 6 : 13; c[i ? 'lineTo' : 'moveTo'](46 + r * Math.cos(q), 31 + r * Math.sin(q)); } c.fill(); },
  full(c, A, T) { c.fillStyle = A; rr(c, 4, 4, 84, 52, 6); c.fill(); c.fillStyle = T; c.beginPath(); for (let i = 0; i < 10; i++) { const q = i * PI / 5 - PI / 2, r = i % 2 ? 9 : 19; c[i ? 'lineTo' : 'moveTo'](46 + r * Math.cos(q), 32 + r * Math.sin(q)); } c.fill(); },
  lines(c, A, T) { c.fillStyle = A; rr(c, 4, 4, 84, 52, 6); c.fill(); c.strokeStyle = T; c.lineWidth = 1.6; for (let x = 14; x < 88; x += 10.6) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 56); c.stroke(); } for (let y = 14.4; y < 56; y += 10.4) { c.beginPath(); c.moveTo(4, y); c.lineTo(88, y); c.stroke(); } },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = T; c.font = '800 40px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 32); },
  ball(c, A) { c.fillStyle = A; c.beginPath(); c.arc(46, 30, 15, 0, 7); c.fill(); },
  // a person in front of a green screen
  green(c, A, T) { c.fillStyle = '#35c05a'; rr(c, 4, 4, 84, 52, 6); c.fill(); DRAW.person(c, A, T); },
  person(c, A, T) { c.save(); rr(c, 4, 4, 84, 52, 6); c.clip(); c.fillStyle = A; c.beginPath(); c.arc(46, 62, 22, 0, 7); c.fill(); c.fillStyle = T; c.beginPath(); c.arc(46, 26, 11, 0, 7); c.fill(); c.restore(); },
  matte(c, A, T) { c.fillStyle = T; c.beginPath(); c.arc(46, 30, 19, 0, 7); c.fill(); }
};
function img(d, name) {
  const k = `${name}|${d.A}|${d.T}`; let c = made.get(k);
  if (!c) { if (made.size > 60) made.clear(); c = canvas(); const g = c.getContext('2d', { willReadFrequently: true }); g.scale(Q, Q); DRAW[name](g, d.A, d.T, d.G); c.px = g.getImageData(0, 0, W, H); made.set(k, c); }
  return c;
}
const put = (d, c, x = 0, y = 0, w = 92, h = 60, a = 1) => { d.c.save(); d.c.globalAlpha = a; d.c.drawImage(c, x, y, w, h); d.c.restore(); };
const show = (d, name, a) => put(d, img(d, name), 0, 0, 92, 60, a);
let work = null;
/** Every pixel from a rule: f(x, y in 0..92 / 0..60) -> [r, g, b, a 0..255]. */
function pixels(d, f) {
  work = work || canvas(); const g = work.getContext('2d'), o = pixels.o || (pixels.o = g.createImageData(W, H)), p = o.data;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const v = f(x / Q, y / Q); if (v) { p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; p[i + 3] = v[3] === undefined ? 255 : v[3]; } else p[i + 3] = 0; }
  g.putImageData(o, 0, 0); put(d, work);
}
const at = (px, x, y) => { x = Math.round(x * Q); y = Math.round(y * Q); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4, p = px.data; return p[i + 3] ? [p[i], p[i + 1], p[i + 2], p[i + 3]] : null; };
/** The sample bent: f(x, y) -> where that point is read from. */
const warp = (d, name, f) => { const px = img(d, name).px; pixels(d, (x, y) => { const q = f(x, y); return q && at(px, q[0], q[1]); }); };
/** Colours changed behind a line that crosses the picture: before on the right, after on the left. */
const grade = (d, t, f, name = 'photo') => {
  const k = go(t, 0.1, 0.55), e = 4 + 84 * k, px = img(d, name).px;
  pixels(d, (x, y) => { const v = at(px, x, y); if (!v || x > e) return v; const n = f(v[0], v[1], v[2], x, y); return [n[0], n[1], n[2], v[3]]; });
  if (k > 0 && k < 1) d.line([[e, 5], [e, 55]], d.T, 1.5);
};
const con = (v, k, m = 128) => m + (v - m) * k;
const mixc = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hex = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(String(h).trim()) || [0, '888888']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
function hue(r, g, b, deg, sat = 1) { const a = deg * PI / 180, c = Math.cos(a) * sat, s = Math.sin(a) * sat, L = lumOf(r, g, b), u = -0.147 * r - 0.289 * g + 0.436 * b, v = 0.615 * r - 0.515 * g - 0.1 * b, U = u * c - v * s, V = u * s + v * c; return [L + 1.14 * V, L - 0.395 * U - 0.581 * V, L + 2.03 * U]; }
/** The sample out of focus: px on the small screen. */
const soft = (d, name, r, a = 1) => { d.c.save(); d.c.globalAlpha = a; if (r > 0.05) d.c.filter = `blur(${(r * 3).toFixed(1)}px)`; d.c.drawImage(img(d, name), 0, 0, 92, 60); d.c.restore(); };
/** The sample many times, thinly: each copy placed by f(c, k). */
const smear = (d, name, n, f) => { for (let i = 0; i < n; i++) { d.c.save(); d.c.globalAlpha = 1 / (i + 1); f(d.c, n === 1 ? 0 : i / (n - 1) - 0.5); d.c.drawImage(img(d, name), 0, 0, 92, 60); d.c.restore(); } };
const about = (c, x, y, f) => { c.translate(x, y); f(); c.translate(-x, -y); };
const frame = (d) => { d.c.strokeStyle = d.G; d.c.lineWidth = 1.5; rr(d.c, 4, 4, 84, 52, 6); d.c.stroke(); };
const inside = (d, f) => { d.c.save(); rr(d.c, 4, 4, 84, 52, 6); d.c.clip(); f(d.c); d.c.restore(); };
const row = (d, i, x, w, c, h = 11) => d.box(x, 8 + i * 16, w, h, 3, c);
const bez = (a, b, c, e, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * e[k]); });
const part = (P, k) => P.slice(0, Math.max(2, Math.ceil(P.length * k)));
const file = (d, x, y, s, c) => { d.box(x, y, 16 * s, 20 * s, 3 * s, c); d.box(x + 3 * s, y + 5 * s, 10 * s, 2 * s, 1, d.B); d.box(x + 3 * s, y + 10 * s, 7 * s, 2 * s, 1, d.B); };
const folder = (d, x, y, w, c) => { d.box(x, y, w * 0.45, 8, 2, c); d.box(x, y + 4, w, w * 0.62, 3, c); };
const eyes = (d, x, y) => d.ring(x, y, 4, d.T);
const dash = (d, x, y, w, h, c) => { d.c.save(); d.c.setLineDash([4, 3]); d.rect(x, y, w, h, c, 1.5); d.c.restore(); };
const layerMove = (from, to) => (d, t) => { const k = go(t), n = 3; [0, 1, 2].filter((i) => i !== from).forEach((i) => { const dir = to < from ? (i < from && i >= to ? 1 : 0) : (i > from && i <= to ? -1 : 0); d.box(10, 8 + (i + dir * k) * 16, 72, 11, 3, i === 0 ? d.T : d.G); }); d.box(10 - 3 * Math.sin(k * PI), 8 + lerp(from, to, k) * 16, 72 + 6 * Math.sin(k * PI), 11, 3, d.A); return n; };
const area = (d, a, b) => { [a, b].forEach((x) => d.line([[x, 6], [x, 54]], d.T, 1.5)); };
const paper = (d, x, y, a) => { d.c.save(); d.c.globalAlpha = a; row(d, 0, x, 40, d.A); d.c.restore(); return y; };

/* ---------- After Effects' menu commands beyond the wheel's own 29 ---------- */
const COMMANDS = [
  ['Crop Comp to Region of Interest', 'Crop Comp', '', 'crop', 'comp', (d, t) => { const k = go(t); show(d, 'photo', 1 - 0.75 * k); d.c.save(); d.c.beginPath(); d.c.rect(24, 14, 44, 32); d.c.clip(); show(d, 'photo'); d.c.restore(); const m = 1 - k; d.rect(24 - 20 * m, 14 - 10 * m, 44 + 40 * m, 32 + 20 * m, d.A, 2); }],
  ['Add to Adobe Media Encoder Queue...', 'Media Encoder', 'Ctrl+Alt+M', 'film', 'comp', (d, t) => { const k = go(t, 0.1, 0.5); d.box(56, 14, 28, 32, 5, d.G); d.box(8 + 48 * k, 21, 26, 18, 3, d.A); [0, 1, 2].forEach((i) => d.box(11 + 48 * k + i * 8, 23, 4, 3, 1, d.T)); if (t > 0.55) d.line([[63, 30], [68, 35], [77, 25]].slice(0, t > 0.62 ? 3 : 2), d.O, 3); }],
  ['Lift Work Area', 'Lift Work Area', '', 'square-split-horizontal', 'layer', (d, t) => { const k = go(t); d.box(8, 34, 22, 13, 3, d.A); d.box(62, 34, 22, 13, 3, d.A); d.c.save(); d.c.globalAlpha = 1 - 0.7 * k; d.box(31, 34 - 22 * k, 30, 13, 3, d.T); d.c.restore(); area(d, 30.5, 61.5); }],
  ['Extract Work Area', 'Extract Area', '', 'fold-horizontal', 'layer', (d, t) => { const k = go(t, 0.1, 0.4), m = go(t, 0.45, 0.75); d.box(8, 34, 22, 13, 3, d.A); d.box(62 - 31 * m, 34, 22, 13, 3, d.A); d.c.save(); d.c.globalAlpha = 1 - k; d.box(31, 34 - 22 * k, 30, 13, 3, d.T); d.c.restore(); if (m < 1) area(d, 30.5, 61.5 - 31 * m); }],
  ['Convert Audio to Keyframes', 'Audio to Keys', '', 'audio-lines', 'comp', (d, t) => { for (let i = 0; i < 11; i++) { const h = 6 + 34 * hash(i, 2), x = 10 + i * 7.2; d.line([[x, 46], [x, 46 - h]], d.G, 3); if (t > 0.1 + i * 0.055) d.dia(x, 46 - h, d.A, 4.5); } }],
  ['Fit to Comp Height', 'Fit Height', 'Ctrl+Alt+Shift+G', 'move-vertical', 'layer', (d, t) => { const k = go(t); d.box(37, 23 - 13 * k, 18, 14 + 26 * k, 3, d.A); d.rect(11, 10, 70, 40, d.T); }],
  ['Create Shapes from Vector Layer', 'Shapes from Vector', '', 'pen-tool', 'layer', (d, t) => { const k = go(t), P = Array.from({ length: 11 }, (_, i) => { const q = i * PI / 5 - PI / 2, r = i % 2 ? 11 : 23; return [46 + r * Math.cos(q), 32 + r * Math.sin(q)]; }); if (k < 1) { d.c.save(); d.c.globalAlpha = 1 - k; d.star(46, 32, 23, 0, d.G); d.c.restore(); } d.line(part(P, Math.max(0.1, k)), d.A, 2.5); if (k > 0.5) P.slice(0, 10).forEach(([x, y]) => d.box(x - 2.5, y - 2.5, 5, 5, 1, d.T)); }],
  ['Auto-trace...', 'Auto-trace', '', 'lasso', 'layer', (d, t) => { show(d, 'photo', 0.55); const P = Array.from({ length: 40 }, (_, i) => { const q = i / 39 * TAU; return [62 + 9 * Math.cos(q), 24 + 9 * Math.sin(q)]; }), M = [[5, 41], [24, 20], [40, 36], [54, 26], [87, 44]], k = seg(t, 0.1, 0.7); d.line(part(P, k), d.Y, 2.5); d.line(part([0, 1, 2, 3].flatMap((i) => Array.from({ length: 10 }, (_, n) => [lerp(M[i][0], M[i + 1][0], n / 10), lerp(M[i][1], M[i + 1][1], n / 10)])), k), d.Y, 2.5); }],
  ['Open Layer', 'Open Layer', '', 'app-window', 'layer', (d, t) => { const k = go(t); row(d, 2, 10, 72, d.A); if (k > 0) { d.box(46 - 34 * k, 40 - 34 * k, 68 * k, 40 * k, 4 * k, d.T); d.box(46 - 30 * k, 40 - 27 * k, 60 * k, 29 * k, 2 * k, d.A); } }],
  ['Open Layer Source', 'Open Source', '', 'folder-open', 'layer', (d, t) => { const k = go(t, 0.1, 0.5); row(d, 0, 10, 72, d.A); d.line([[46, 21], [46, 21 + 12 * k]], d.T, 2); d.box(24, 34, 44, 20 * k, 3, d.G); if (k === 1) d.arrow(47, 44, 0.8, d.T); }],
  ['Reveal Layer Source in Project', 'Source in Project', '', 'folder-search', 'layer', (d, t) => { const n = Math.min(3, Math.floor(seg(t, 0.1, 0.6) * 4)); [0, 1, 2].forEach((i) => { d.box(10, 9 + i * 15, 10, 10, 2, d.G); d.box(24, 11 + i * 15, 50, 6, 2, i === 2 && n === 3 ? d.A : d.G); }); d.ring(66, 14 + Math.min(2, seg(t, 0.1, 0.6) * 2) * 15, 8, d.T); d.line([[72, 20 + Math.min(2, seg(t, 0.1, 0.6) * 2) * 15], [77, 25 + Math.min(2, seg(t, 0.1, 0.6) * 2) * 15]], d.T, 2.5); }],
  ['Reveal in Project', 'Reveal in Project', '', 'locate-fixed', 'comp', (d, t) => { const k = go(t); folder(d, 14, 12, 30, d.G); [0, 1].forEach((i) => { d.box(52, 18 + i * 16, 30, 9, 3, i ? d.G : k > 0.9 ? d.A : d.G); }); d.ring(67, 22.5, 30 - 16 * k, d.T); }],
  ['Reduce Project', 'Reduce Project', '', 'package-minus', 'comp', (d, t) => { const k = go(t); for (let i = 0; i < 12; i++) { const keep = i === 1 || i === 4 || i === 6, x = 10 + (i % 4) * 19, y = 7 + Math.floor(i / 4) * 16; d.c.save(); d.c.globalAlpha = keep ? 1 : 1 - k; d.box(x, y, 15, 12, 3, keep ? d.A : d.G); d.c.restore(); } }],
  ['Remove Unused Footage', 'Remove Unused', '', 'trash-2', 'comp', (d, t) => { const k = seg(t, 0.15, 0.7); [0, 1, 2, 3].forEach((i) => { const un = i % 2, q = un ? ease(seg(k, i * 0.15, 0.55 + i * 0.15)) : 0; d.c.save(); d.c.globalAlpha = 1 - q; d.box(10 + 26 * q, 7 + i * 12, 72, 8, 2, un ? d.Y : d.G); d.c.restore(); }); }],
  ['Consolidate All Footage', 'Consolidate', '', 'combine', 'comp', (d, t) => { const k = go(t); [[-26, -13], [26, -13], [-26, 13], [26, 13]].forEach(([x, y], i) => file(d, 38 + x * (1 - k), 20 + y * (1 - k), 1, i === 3 || k < 0.98 ? d.A : d.A)); }],
  ['Collect Files...', 'Collect Files', '', 'folder-down', 'comp', (d, t) => { [0, 1, 2].forEach((i) => { const k = ease(seg(t, 0.08 + i * 0.14, 0.38 + i * 0.14)); if (k < 1) file(d, 14 + i * 24 + (38 - 14 - i * 24) * k, 4 + 22 * k, 1 - 0.4 * k, [d.A, d.T, d.Y][i]); }); folder(d, 24, 28, 44, d.G); if (t > 0.7) d.line([[39, 43], [44, 48], [54, 37]], d.O, 3); }],
  ['Track Camera', 'Track Camera', '', 'video', 'layer', (d, t) => { const a = (loop(t) - 0.5) * 16; show(d, 'photo', 0.6); for (let i = 0; i < 12; i++) { const z = 0.4 + hash(i, 5), x = 14 + hash(i, 1) * 64 + a * z, y = 14 + hash(i, 3) * 34; d.cross(x, y, 3.2, i % 3 ? d.T : d.Y); } }],
  ['Track Motion', 'Track Motion', '', 'crosshair', 'layer', (d, t) => { const p = (k) => [16 + 58 * k, 38 - 24 * Math.sin(k * PI)]; const k = go(t, 0.05, 0.8), P = Array.from({ length: 13 }, (_, i) => p(k * i / 12)), [x, y] = p(k); d.line(P, d.G, 1.5); P.filter((_, i) => i % 2 === 0).forEach(([a, b]) => d.box(a - 1.5, b - 1.5, 3, 3, 0.5, d.T)); d.dot(x, y, 6, d.A); d.rect(x - 10, y - 10, 20, 20, d.T, 1.5); }],
  ['Stabilize Motion', 'Stabilize', '', 'anchor', 'layer', (d, t) => { const m = t < 0.5 ? 1 : 1 - seg(t, 0.5, 0.62), q = Math.floor(t * 20), x = (hash(q, 1) - 0.5) * 12 * m, y = (hash(q, 8) - 0.5) * 10 * m; d.c.save(); d.c.translate(x, y); show(d, 'photo'); d.c.restore(); d.line([[2, 30], [90, 30]], m ? d.G : d.O, 1); d.line([[46, 2], [46, 58]], m ? d.G : d.O, 1); }],
  ['Light...', 'New Light', 'Ctrl+Alt+Shift+L', 'lamp', 'comp', (d, t) => { const k = go(t); d.c.save(); d.c.globalAlpha = 0.25 + 0.55 * k; d.c.fillStyle = d.Y; d.c.beginPath(); d.c.moveTo(46, 10); d.c.lineTo(46 - 34 * k, 54); d.c.lineTo(46 + 34 * k, 54); d.c.fill(); d.c.restore(); d.dot(46, 11, 7, d.Y); d.line([[10, 54], [82, 54]], d.G, 2); d.box(38, 40, 16, 14, 2, d.A); }],
  ['Increment and Save', 'Increment + Save', 'Ctrl+Alt+Shift+S', 'save-plus', 'any', (d, t) => { const n = t < 0.4 ? 1 : 2, k = seg(t, 0.4, 0.55); if (n === 2) file(d, 16, 12, 1.7, d.G); d.c.save(); d.c.translate(n === 2 ? 16 * ease(k) : 0, 0); d.box(32, 10, 30, 38, 5, d.A); d.c.restore(); d.txt(`0${n}`, 47 + (n === 2 ? 16 * ease(k) : 0), 30, 17, d.T); }],
  ['Save', 'Save', 'Ctrl+S', 'save', 'any', (d, t) => { const k = go(t, 0.1, 0.45); d.box(26, 10, 40, 40, 5, d.A); d.box(34, 10, 22, 13, 2, d.T); d.box(33, 30, 26, 20, 2, k === 1 ? d.O : d.G); if (k === 1) d.line([[40, 40], [45, 45], [53, 35]], d.T, 3); else d.box(33, 30, 26 * k, 20, 2, d.O); }],
  ['Scripts', 'Scripts', '', 'scroll-text', 'any', (d, t) => { const n = seg(t, 0.05, 0.75) * 4; [[10, 44], [18, 56], [18, 36], [10, 26]].forEach(([x, w], i) => d.box(x, 10 + i * 11, Math.max(0, w * clamp(n - i)), 6, 3, [d.A, d.T, d.G, d.A][i])); }],
  // new in v1.29
  ['Flip Horizontal', 'Flip Horizontal', '', 'triangles-centerline-dashed-vertical', 'layer', (d, t) => { const k = Math.cos(PI * go(t)); d.c.save(); about(d.c, 46, 30, () => d.c.scale(Math.abs(k) < 0.03 ? 0.03 : k, 1)); d.box(22, 12, 48, 36, 5, d.A); d.arrow(48, 30, 1.1, d.T); d.c.restore(); d.line([[46, 3], [46, 57]], d.G, 1.5); }, 1],
  ['Flip Vertical', 'Flip Vertical', '', 'triangles-centerline-dashed-horizontal', 'layer', (d, t) => { const k = Math.cos(PI * go(t)); d.c.save(); about(d.c, 46, 30, () => d.c.scale(1, Math.abs(k) < 0.03 ? 0.03 : k)); d.box(22, 12, 48, 36, 5, d.A); d.txt('A', 46, 31, 26, d.T); d.c.restore(); d.line([[8, 30], [84, 30]], d.G, 1.5); }, 1],
  ['Center In View', 'Centre in View', 'Ctrl+Home', 'locate', 'layer', (d, t) => { const k = go(t); d.rect(8, 6, 76, 48, d.G); d.line([[46, 6], [46, 54]], d.G, 1); d.line([[8, 30], [84, 30]], d.G, 1); d.box(12 + 23 * k, 10 + 13 * k, 22, 14, 3, d.A); }, 1],
  ['Bring Layer to Front', 'Bring to Front', 'Ctrl+Shift+]', 'bring-to-front', 'layer', layerMove(2, 0), 1],
  ['Send Layer to Back', 'Send to Back', 'Ctrl+Shift+[', 'send-to-back', 'layer', layerMove(0, 2), 1],
  ['New Mask', 'New Mask', 'Ctrl+Shift+N', 'squircle-dashed', 'layer', (d, t) => { const k = go(t); show(d, 'photo', 1 - 0.8 * k); d.c.save(); rr(d.c, 18, 12, 56, 36, 4); d.c.clip(); show(d, 'photo'); d.c.restore(); d.line(part([[18, 12], [32, 12], [46, 12], [60, 12], [74, 12], [74, 24], [74, 36], [74, 48], [60, 48], [46, 48], [32, 48], [18, 48], [18, 36], [18, 24], [18, 12]], Math.max(0.1, k)), d.Y, 2); if (k === 1) [[18, 12], [74, 12], [74, 48], [18, 48]].forEach(([x, y]) => d.box(x - 3, y - 3, 6, 6, 1, d.Y)); }, 1],
  ['Copy', 'Copy', 'Ctrl+C', 'copy', 'layer', (d, t) => { const k = go(t); d.box(18, 16, 32, 30, 4, d.T); d.box(18 + 24 * k, 16 - 4 * k, 32, 30, 4, d.A); if (k > 0) dash(d, 18 + 24 * k, 16 - 4 * k, 32, 30, d.T); }, 1],
  ['Cut', 'Cut', 'Ctrl+X', 'scissors', 'layer', (d, t) => { const k = seg(t, 0.1, 0.5), o = seg(t, 0.55, 0.8); d.c.save(); d.c.globalAlpha = 1 - o; d.box(20, 14, 52, 32, 4, d.A); d.c.restore(); dash(d, 20, 14, 52, 32, d.T); if (k < 1) { d.ring(20 + 52 * k, 50, 4, d.T); d.ring(20 + 52 * k, 58, 4, d.T); d.line([[24 + 52 * k, 52], [36 + 52 * k, 44]], d.T, 2); } }, 1],
  ['Paste', 'Paste', 'Ctrl+V', 'clipboard-paste', 'comp', (d, t) => { const k = go(t, 0.1, 0.5); row(d, 1, 10, 72, d.G); row(d, 2, 10, 72, d.G); d.c.save(); d.c.globalAlpha = Math.min(1, k * 2); d.box(10, -12 + 20 * k, 72, 11, 3, d.A); d.c.restore(); }, 1],
  ['Copy Expression Only', 'Copy Expression', '', 'braces', 'layer', (d, t) => { const k = go(t); d.txt('{ }', 24, 30, 24, d.T); d.txt('{ }', 24 + 44 * k, 30, 24, d.A); if (k > 0.3) d.line([[38, 48], [54, 48]], d.G, 2); }, 1],
  ['Copy with Property Links', 'Copy with Links', 'Ctrl+Alt+C', 'link', 'layer', (d, t) => { const k = go(t), m = 26 * k; d.box(12, 12, 30, 22, 4, d.T); d.box(12 + 38 * k, 12 + 16 * k, 30, 22, 4, d.A); if (k > 0.2) d.line(bez([27, 34], [27, 34 + m], [40, 40], [50 * k + 12 * (1 - k), 39]), d.Y, 2); }, 1],
  ['Remove All', 'Remove Effects', 'Ctrl+Shift+E', 'eraser', 'layer', (d, t) => { const k = go(t); soft(d, 'photo', 3 * (1 - k)); if (k < 1) { d.c.save(); d.c.globalAlpha = 1 - k; ['fx', 'fx', 'fx'].forEach((w, i) => { d.box(10 + i * 25, 36 + 20 * k, 21, 14, 7, d.A); d.txt(w, 20.5 + i * 25, 43.5 + 20 * k, 9, d.T); }); d.c.restore(); } }, 1],
  ['New Composition...', 'New Comp', 'Ctrl+N', 'square-plus', 'any', (d, t) => { const k = go(t, 0.1, 0.5); d.rect(46 - 34 * k, 30 - 20 * k, 68 * k, 40 * k, d.A, 2.5); if (k === 1) { d.line([[46, 21], [46, 39]], d.T, 3); d.line([[37, 30], [55, 30]], d.T, 3); } }, 1],
  ['Time Stretch...', 'Time Stretch', '', 'move-horizontal', 'layer', (d, t) => { const k = go(t), w = 34 + 42 * k; d.box(8, 34, 76, 12, 3, d.G); d.box(8, 34, w, 12, 3, d.A); d.line([[8, 20], [8 + w, 20]], d.T, 2); [[8, 1], [8 + w, -1]].forEach(([x, s]) => d.line([[x + 5 * s, 15], [x, 20], [x + 5 * s, 25]], d.T, 2)); }, 1],
  ['Keyframe Velocity...', 'Key Velocity', 'Ctrl+Shift+K', 'gauge', 'keys', (d, t) => { const k = loop(t), y = 46 - 30 * k; d.line([[8, 46], [84, 46]], d.G, 1.5); d.line(bez([12, 46], [46 - 10 * k, 46], [46 - 26 * k, y], [46, y]).concat(bez([46, y], [46 + 26 * k, y], [46 + 10 * k, 46], [80, 46])), d.A, 2.5); d.line([[26, y], [66, y]], d.T, 1.5); [26, 66].forEach((x) => d.dot(x, y, 3, d.Y)); [12, 80].forEach((x) => d.dia(x, 46, d.T)); }, 1]
];

/* ---------- effects ---------- */
const blur = (r, name = 'full') => (d, t) => soft(d, name, r * go(t));
const splitRGB = (r, g, b, k) => (d, t) => grade(d, t, (R, G, B) => [R * r + k, G * g + k, B * b + k]);
const wipeBy = (name, f) => (d, t) => { const k = t < 0.86 ? go(t, 0.1, 0.8) : 1, px = img(d, name).px; frame(d); pixels2(d, (x, y) => (f(x, y, k) ? at(px, x, y) : null)); };
function pixels2(d, f) { pixels(d, f); }
const bars = (d, c1, c2, n = 7) => { for (let i = 0; i < n; i++) d.box(6 + i * 80 / n, 6, 80 / n - 2, 48, 2, i % 2 ? c1 : c2); };
const sampleCurve = (P, d, t, shape) => { show(d, 'photo', 0.45); const k = go(t); d.rect(20, 6, 52, 48, d.G, 1); d.line([[20, 54], [72, 6]], d.G, 1); d.line(shape(k), d.T, 2.5); P(k).forEach(([x, y]) => d.dot(x, y, 3.2, d.A)); };
const EFFECTS = {
  'Blur & Sharpen': {
    'Gaussian Blur': ['droplet', blur(5)],
    'Fast Box Blur': ['droplets', (d, t) => { const k = 5 * go(t); smear(d, 'full', 9, (c, q) => c.translate(q * k * 3, 0)); d.c.save(); d.c.globalAlpha = 0.5; d.c.filter = `blur(${k * 1.5}px)`; d.c.drawImage(img(d, 'full'), 0, 0, 92, 60); d.c.restore(); }],
    'Directional Blur': ['wind', (d, t) => { const k = go(t); smear(d, 'card', 16, (c, q) => c.translate(q * 40 * k, 0)); }],
    'Radial Blur': ['loader-pinwheel', (d, t) => { const k = go(t); smear(d, 'full', 14, (c, q) => about(c, 46, 30, () => c.rotate(q * 0.9 * k))); }],
    'CC Radial Fast Blur': ['sun', (d, t) => { const k = go(t); smear(d, 'full', 14, (c, q) => about(c, 46, 30, () => { const s = 1 + (q + 0.5) * 0.7 * k; c.scale(s, s); })); }],
    'CC Radial Blur': ['rotate-cw', (d, t) => { const k = go(t); smear(d, 'full', 12, (c, q) => about(c, 46, 30, () => { c.rotate(q * 0.5 * k); c.scale(1 + q * 0.5 * k, 1 + q * 0.5 * k); })); }],
    'CC Cross Blur': ['plus', (d, t) => { const k = go(t); smear(d, 'card', 11, (c, q) => c.translate(q * 34 * k, 0)); d.c.save(); d.c.globalAlpha = 0.5; smear(d, 'card', 11, (c, q) => c.translate(0, q * 26 * k)); d.c.restore(); }],
    'CC Vector Blur': ['waves-horizontal', (d, t) => { const k = go(t); warp(d, 'photo', (x, y) => [x + 7 * k * (fbm(x / 9, y / 5) - 0.5) * 2, y + 1.5 * k * Math.sin(x / 5)]); }],
    'Camera Lens Blur': ['aperture', (d, t) => { const k = go(t); d.box(4, 4, 84, 52, 6, d.G); [[20, 20, d.A], [44, 40, d.T], [66, 18, d.Y], [74, 42, d.A], [36, 14, d.O]].forEach(([x, y, c]) => { const r = 2 + 9 * k; d.c.save(); d.c.globalAlpha = 1 - 0.35 * k; d.c.beginPath(); for (let i = 0; i < 6; i++) d.c[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(i * PI / 3), y + r * Math.sin(i * PI / 3)); d.c.fillStyle = c; d.c.fill(); d.c.restore(); }); }],
    'Bilateral Blur': ['blend', (d, t) => grade(d, t, (r, g, b, x, y) => { const n = 0; return [Math.round(r / 26) * 26 + n, Math.round(g / 26) * 26, Math.round(b / 26) * 26 + 0 * y]; }, 'photo')],
    'Smart Blur': ['spray-can', (d, t) => { soft(d, 'photo', 2.4 * go(t)); const k = go(t); d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.75 * k})`, 1.2); }],
    'Channel Blur': ['layers-2', (d, t) => { const k = 6 * go(t); d.c.save(); d.c.globalCompositeOperation = 'lighter'; [['#d02020', -1], ['#20c040', 0], ['#2050ff', 1]].forEach(([c, s]) => { d.c.save(); if (s !== 0) d.c.filter = `blur(${k * (s > 0 ? 2.4 : 0.6)}px)`; d.star(46, 32, 24, 0, c); d.c.restore(); }); d.c.restore(); }],
    'Compound Blur': ['square-stack', (d, t) => { const k = 6 * go(t); show(d, 'full'); d.c.save(); d.c.beginPath(); d.c.rect(46, 0, 46, 60); d.c.clip(); d.box(4, 4, 84, 52, 6, d.A); soft(d, 'full', k); d.c.restore(); d.line([[46, 5], [46, 55]], d.G, 1); }],
    Sharpen: ['triangle', (d, t) => { const k = go(t); soft(d, 'full', 2.2 * (1 - k)); if (k > 0.9) d.star(46, 32, 19, 0, d.T); }],
    'Unsharp Mask': ['scan-eye', (d, t) => { const k = go(t); soft(d, 'photo', 1.8 * (1 - k)); d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.8 * k})`, 1.5); d.line([[4, 41.6], [24, 21.6], [40, 37.6], [54, 27.6], [88, 45.6]], `rgba(20,10,40,${0.7 * k})`, 1.5); }]
  },
  'Color Correction': {
    Curves: ['chart-spline', (d, t) => sampleCurve((k) => [[36, 39 + 7 * k], [56, 21 - 7 * k]], d, t, (k) => bez([20, 54], [36, 54 - 5 * (1 - k) + 1 * k], [56, 6 + 5 * (1 - k)], [72, 6]))],
    Levels: ['chart-column', (d, t) => { const k = go(t); for (let i = 0; i < 17; i++) { const h = 32 * Math.exp(-Math.pow((i - 8) / 3.6, 2)) * (0.75 + 0.5 * hash(i)); const x = 46 + (i - 8) * (2.6 + 2.2 * k); d.line([[x, 44], [x, 44 - h]], d.T, 2.2); } d.line([[6, 46], [86, 46]], d.G, 1.5); [[10 + 0, d.G], [46, d.A], [82, d.T]].forEach(([x, c], i) => { const q = i === 1 ? x : x + (i ? -10 : 10) * (1 - k); d.line([[q, 48], [q - 4, 55], [q + 4, 55], [q, 48]], c, 2); }); }],
    'Levels (Individual Controls)': ['sliders-vertical', (d, t) => { const k = go(t); ['#e5484d', '#46a758', '#3e78e8'].forEach((c, i) => { d.box(8, 9 + i * 16, 76, 10, 3, d.G); d.box(8, 9 + i * 16, 76 * lerp(0.3, [0.85, 0.55, 0.7][i], k), 10, 3, c); }); }],
    'Brightness & Contrast': ['contrast', (d, t) => grade(d, t, (r, g, b) => [con(r, 1.6, 110) + 14, con(g, 1.6, 110) + 14, con(b, 1.6, 110) + 14])],
    'Hue/Saturation': ['rainbow', (d, t) => { const px = img(d, 'photo').px, a = 360 * t; pixels(d, (x, y) => { const v = at(px, x, y); return v && [...hue(v[0], v[1], v[2], a), v[3]]; }); }],
    'Lumetri Color': ['palette', (d, t) => grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255, m = mixc([20, 95, 120], [255, 175, 95], L); return mixc([con(r, 1.35), con(g, 1.35), con(b, 1.35)], m, 0.68); })],
    Tint: ['paint-bucket', (d, t) => { const a = hex(d.A); grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255; return L < 0.5 ? mixc([10, 6, 24], a, L * 2) : mixc(a, [255, 255, 255], L * 2 - 1); }); }],
    Tritone: ['chart-bar-stacked', (d, t) => grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255; return L < 0.5 ? mixc([36, 14, 74], [214, 74, 98], L * 2) : mixc([214, 74, 98], [255, 226, 150], L * 2 - 1); })],
    Colorama: ['ferris-wheel', (d, t) => { const px = img(d, 'photo').px, k = go(t, 0.05, 0.3); pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const L = lumOf(v[0], v[1], v[2]) / 255; return [...mixc(v, hue(255, 70, 60, (L * 1.4 + t) * 360), k), 255]; }); }],
    Exposure: ['sun-medium', (d, t) => { const k = loop(t) * 1.6 - 0.5, m = Math.pow(2, k), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); return v && [v[0] * m, v[1] * m, v[2] * m, v[3]]; }); }],
    Vibrance: ['flower', (d, t) => grade(d, t, (r, g, b) => hue(r, g, b, 0, 3.2), 'dull')],
    'Black & White': ['circle-slash-2', (d, t) => grade(d, t, (r, g, b) => { const L = con(lumOf(r, g, b), 1.15); return [L, L, L]; })],
    'Photo Filter': ['thermometer-sun', (d, t) => grade(d, t, (r, g, b) => [r * 1.08 + 18, g * 0.86 + 6, b * 0.5])],
    'Color Balance': ['scale', (d, t) => grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255; return [r + 46 * L, g - 6, b + 60 * (1 - L)]; })],
    'Color Balance (HLS)': ['orbit', (d, t) => grade(d, t, (r, g, b) => hue(r, g, b, 95, 1.2))],
    'Channel Mixer': ['shuffle', (d, t) => grade(d, t, (r, g, b) => [b, r, g])],
    'Change Color': ['pipette', (d, t) => { const px = img(d, 'photo').px, k = go(t); pixels(d, (x, y) => { const v = at(px, x, y); return v && (v[0] > 95 && v[1] < 90 && v[2] < 90 ? [...hue(v[0], v[1], v[2], 200 * k, 1.2), v[3]] : v); }); if (k < 1) d.ring(25, 43, 12 - 4 * k, d.T); }],
    'Change to Color': ['replace', (d, t) => { const px = img(d, 'photo').px, k = go(t), A = hex(d.A); pixels(d, (x, y) => { const v = at(px, x, y); return v && (v[1] > v[0] + 40 && v[1] > v[2] + 25 ? [...mixc(v, A, k), v[3]] : v); }); }],
    'Leave Color': ['eye', (d, t) => { const px = img(d, 'photo').px, k = go(t); pixels(d, (x, y) => { const v = at(px, x, y); if (!v || (v[0] > 95 && v[1] < 90 && v[2] < 90)) return v; const L = lumOf(v[0], v[1], v[2]); return [...mixc(v, [L, L, L], k), v[3]]; }); }],
    'Selective Color': ['swatch-book', (d, t) => { const px = img(d, 'photo').px, k = go(t); pixels(d, (x, y) => { const v = at(px, x, y); return v && (v[2] > v[0] + 25 ? [lerp(v[0], 20, k), lerp(v[1], 160, k), lerp(v[2], 190, k), v[3]] : v); }); ['#e5484d', '#ffb224', '#46a758', '#12a5b8', '#3e63dd', '#d6409f'].forEach((c, i) => { d.dot(16 + i * 12, 50, i === 3 ? 4.5 + 1.5 * k : 3.5, c); }); }],
    'Shadow/Highlight': ['sun-moon', (d, t) => grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255, u = (1 - L) * (1 - L) * 70; return [r + u - L * 18, g + u - L * 18, b + u - L * 18]; })],
    'Gamma/Pedestal/Gain': ['tangent', (d, t) => sampleCurve((k) => [[20, 54 - 8 * k], [46, 30 - 9 * k], [72, 6]], d, t, (k) => bez([20, 54 - 8 * k], [30, 46 - 18 * k], [48, 18 - 8 * k], [72, 6]))],
    'CC Toner': ['circle-half', (d, t) => grade(d, t, (r, g, b) => { const L = lumOf(r, g, b) / 255; return L < 0.5 ? mixc([8, 20, 40], [70, 150, 160], L * 2) : mixc([70, 150, 160], [250, 246, 220], L * 2 - 1); })],
    'Auto Color': ['wand-sparkles', (d, t) => grade(d, t, (r, g, b) => hue(con(r, 1.7), con(g, 1.7), con(b, 1.7), 0, 1.5), 'dull')],
    'Auto Contrast': ['circle-gauge', (d, t) => grade(d, t, (r, g, b) => [con(r, 1.9), con(g, 1.9), con(b, 1.9)], 'dull')],
    'Auto Levels': ['chart-no-axes-column', (d, t) => grade(d, t, (r, g, b) => [con(r, 2, 124), con(g, 1.9, 122), con(b, 2, 118)], 'dull')]
  },
  Distort: {
    Transform: ['move-3d', (d, t) => { const k = loop(t); d.c.save(); about(d.c, 46, 30, () => { d.c.rotate(0.35 * k); d.c.scale(0.75 + 0.3 * k, 0.75 + 0.3 * k); }); show(d, 'card'); d.c.restore(); }],
    'Turbulent Displace': ['waves-horizontal', (d, t) => { const e = t * TAU, a = 13; warp(d, 'full', (x, y) => [x + a * (smooth(x / 7 + Math.cos(e) * 0.8, y / 7 + Math.sin(e) * 0.8) - 0.5), y + a * (smooth(x / 7 + 20 + Math.sin(e) * 0.8, y / 7 + 9 + Math.cos(e) * 0.8) - 0.5)]); }],
    'Wave Warp': ['activity', (d, t) => warp(d, 'card', (x, y) => [x, y + 6 * Math.sin(x / 7 - t * TAU)])],
    'Displacement Map': ['mountain', (d, t) => { const k = loop(t); warp(d, 'lines', (x, y) => { const h = Math.exp(-(Math.pow(x - 46, 2) + Math.pow(y - 30, 2)) / 190); return [x + 11 * k * h, y + 8 * k * h]; }); }],
    Bulge: ['circle-dot', (d, t) => { const k = loop(t); warp(d, 'lines', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v) / 25; if (r >= 1) return [x, y]; const s = 1 - 0.65 * k * Math.cos(r * PI / 2); return [46 + u * s, 30 + v * s]; }); }],
    Twirl: ['tornado', (d, t) => { const k = 3.2 * loop(t); warp(d, 'full', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v), a = r < 30 ? k * Math.pow(1 - r / 30, 2) : 0; return [46 + u * Math.cos(a) - v * Math.sin(a), 30 + u * Math.sin(a) + v * Math.cos(a)]; }); }],
    Ripple: ['radio', (d, t) => warp(d, 'full', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v) || 1, w = 2.6 * Math.sin(r / 2.6 - t * TAU * 2); return [x + u / r * w, y + v / r * w]; })],
    'Corner Pin': ['maximize', (d, t) => { const k = go(t), P = [[10 + 14 * k, 8 + 6 * k], [82 - 4 * k, 8 - 3 * k], [82 - 14 * k, 52 - 8 * k], [10 - 3 * k, 52 + 3 * k]]; const px = img(d, 'full').px; pixels(d, (x, y) => { let v = clamp((y - 8) / 44); for (let i = 0; i < 3; i++) { const l = lerp(P[0][0], P[3][0], v), r = lerp(P[1][0], P[2][0], v), u0 = (x - l) / (r - l), top = lerp(P[0][1], P[1][1], u0), bot = lerp(P[3][1], P[2][1], u0); v = (y - top) / (bot - top); } const l = lerp(P[0][0], P[3][0], v), r = lerp(P[1][0], P[2][0], v), u = (x - l) / (r - l); return u < 0 || u > 1 || v < 0 || v > 1 ? null : at(px, 6 + u * 80, 6 + v * 48); }); P.forEach(([x, y]) => d.dot(x, y, 3.4, d.Y)); }],
    'Bezier Warp': ['spline', (d, t) => { const k = loop(t); warp(d, 'lines', (x, y) => [x + 9 * k * Math.sin(y / 60 * PI) * (x < 46 ? -1 : 1) * -1, y + 8 * k * Math.sin(x / 92 * PI) * (y < 30 ? 1 : 1)]); }],
    'Mesh Warp': ['grid-3x3', (d, t) => { const e = t * TAU; warp(d, 'lines', (x, y) => [x + 3.4 * Math.sin(y / 9 + e), y + 3.4 * Math.sin(x / 10 + e)]); }],
    Warp: ['flag', (d, t) => { const k = loop(t); warp(d, 'full', (x, y) => [x, y - 11 * k * (Math.sin((x - 4) / 84 * PI) - 0.6)]); }],
    Liquify: ['hand', (d, t) => { const k = loop(t), cx = 30 + 32 * k; warp(d, 'lines', (x, y) => { const h = Math.exp(-(Math.pow(x - cx, 2) + Math.pow(y - 30, 2)) / 150); return [x - 14 * h * k, y]; }); d.ring(cx, 30, 11, d.Y); }],
    Magnify: ['zoom-in', (d, t) => { const e = t * TAU, cx = 46 + 18 * Math.cos(e), cy = 30 + 7 * Math.sin(e); warp(d, 'photo', (x, y) => (Math.hypot(x - cx, y - cy) < 14 ? [cx + (x - cx) * 0.5, cy + (y - cy) * 0.5] : [x, y])); d.ring(cx, cy, 14, '#ffffff'); }],
    Mirror: ['flip-horizontal', (d, t) => { const k = go(t), px = img(d, 'photo').px, e = 88 - 42 * k; pixels(d, (x, y) => at(px, x > e ? 2 * e - x : x, y)); d.line([[e, 3], [e, 57]], '#ffffff', 1.5); }],
    Offset: ['move-right', (d, t) => { const k = 84 * ease(t); warp(d, 'photo', (x, y) => (x < 4 || x > 88 ? null : [4 + ((x - 4 - k) % 84 + 84) % 84, y])); }],
    'Optics Compensation': ['lens-convex', (d, t) => { const k = loop(t) * 0.75; warp(d, 'lines', (x, y) => { const u = (x - 46) / 46, v = (y - 30) / 46, r = u * u + v * v; return [46 + u * 46 * (1 + k * r), 30 + v * 46 * (1 + k * r)]; }); }],
    'Polar Coordinates': ['circle-dashed', (d, t) => { const k = loop(t); warp(d, 'photo', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v), a = Math.atan2(u, -v) / TAU + 0.5; return r > 40 ? [lerp(x, -9, k), y] : [lerp(x, 5 + a * 82, k), lerp(y, 55 - r * 1.7, k)]; }); }],
    'CC Bend It': ['corner-up-right', (d, t) => { const k = loop(t) * 0.8; for (let i = 0; i < 12; i++) { const q = i / 12, a = k * q * 1.6, x = 40 + 0; d.c.save(); d.c.translate(x + 26 * k * q * q, 52 - 44 * q); d.c.rotate(a); d.box(-9, -5, 18, 5.4, 1, i % 4 < 2 ? d.A : d.T); d.c.restore(); } }],
    'CC Lens': ['lens', (d, t) => { const k = loop(t), R = 10 + 17 * k; frame(d); warp(d, 'photo', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v) / R; if (r > 1) return null; const s = 0.35 + 0.65 * Math.asin(Math.min(1, r)) / (PI / 2) + 0.2; return [46 + u * s * 1.3, 30 + v * s * 1.3]; }); }],
    'CC Page Turn': ['book-open', (d, t) => { const k = loop(t), e = 92 - 60 * k; show(d, 'photo'); d.c.save(); rr(d.c, 4, 4, 84, 52, 6); d.c.clip(); d.c.globalCompositeOperation = 'destination-out'; d.c.beginPath(); d.c.moveTo(e, 60); d.c.lineTo(92, 60 - (92 - e) * 0.9); d.c.lineTo(92, 60); d.c.fill(); d.c.restore(); d.c.beginPath(); d.c.moveTo(e, 57); d.c.lineTo(89, 60 - (92 - e) * 0.9); d.c.lineTo(e + 4, 57 - (92 - e) * 0.75); d.c.closePath(); d.c.fillStyle = d.T; d.c.fill(); }],
    'CC Smear': ['pointer', (d, t) => { const k = loop(t); warp(d, 'full', (x, y) => { const h = Math.exp(-Math.pow(y - 32, 2) / 90) * clamp((x - 34) / 30); return [x - 24 * k * h, y]; }); }],
    'CC Tiler': ['layout-grid', (d, t) => { const s = lerp(1, 0.33, go(t)); warp(d, 'full', (x, y) => (x < 4 || x > 88 || y < 4 || y > 56 ? null : [4 + (((x - 46) / s + 42) % 84 + 84) % 84, 4 + (((y - 30) / s + 26) % 52 + 52) % 52])); }]
  },
  Generate: {
    Fill: ['paint-roller', (d, t) => { const k = go(t); d.star(46, 32, 26, 0, d.G); d.c.save(); d.c.beginPath(); d.c.rect(0, 60 - 60 * k, 92, 60); d.c.clip(); d.star(46, 32, 26, 0, d.A); d.c.restore(); }],
    'Gradient Ramp': ['sunset', (d, t) => { const a = t * TAU, A = hex(d.A); inside(d, (c) => { const g = c.createLinearGradient(46 - 40 * Math.cos(a), 30 - 26 * Math.sin(a), 46 + 40 * Math.cos(a), 30 + 26 * Math.sin(a)); g.addColorStop(0, d.A); g.addColorStop(1, '#ffcf7a'); c.fillStyle = g; c.fillRect(0, 0, 92, 60); }); return A; }],
    '4-Color Gradient': ['grid-2x2', (d, t) => { const e = t * TAU, C = [[128, 82, 255], [255, 110, 90], [255, 206, 110], [40, 190, 180]], P = [[18, 14], [74, 14], [74, 46], [18, 46]].map(([x, y], i) => [x + 9 * Math.cos(e + i * 1.6), y + 7 * Math.sin(e + i * 1.6)]); pixels(d, (x, y) => { if (x < 4 || x > 88 || y < 4 || y > 56) return null; let w = 0; const o = [0, 0, 0]; P.forEach(([a, b], i) => { const q = 1 / (60 + Math.pow(x - a, 2) + Math.pow(y - b, 2)); w += q; for (let n = 0; n < 3; n++) o[n] += C[i][n] * q; }); return [o[0] / w, o[1] / w, o[2] / w]; }); }],
    Stroke: ['pen-line', (d, t) => { const P = Array.from({ length: 41 }, (_, i) => { const q = i / 40 * TAU - PI / 2; return [46 + 28 * Math.cos(q), 30 + 20 * Math.sin(q)]; }); d.line(P, d.G, 1.5); d.line(part(P, seg(t, 0.08, 0.8)), d.A, 5); }],
    'Write-on': ['pencil', (d, t) => { const P = bez([10, 40], [26, -10], [34, 70], [48, 30]).concat(bez([48, 30], [56, 6], [66, 60], [82, 22])), k = seg(t, 0.05, 0.8), S2 = part(P, k), e = S2[S2.length - 1]; d.line(S2, d.T, 4); d.dot(e[0], e[1], 5, d.A); }],
    Vegas: ['party-popper', (d, t) => { for (let i = 0; i < 26; i++) { const q = i / 26, s = 2 * (72 + 40), l = q * s, [x, y] = l < 72 ? [10 + l, 10] : l < 112 ? [82, 10 + l - 72] : l < 184 ? [82 - (l - 112), 50] : [10, 50 - (l - 184)]; d.dot(x, y, 3, (i + Math.floor(t * 12)) % 3 ? d.G : d.Y); } }],
    Scribble: ['line-squiggle', (d, t) => { const n = 26, P = Array.from({ length: n }, (_, i) => { const x = 22 + i * 48 / n, h = 18 * Math.sqrt(1 - Math.pow((x - 46) / 25, 2)) || 0; return [x, 30 + (i % 2 ? h : -h)]; }); d.ring(46, 30, 24, d.G); d.line(part(P, seg(t, 0.05, 0.75)), d.A, 3); }],
    'Lens Flare': ['sun-dim', (d, t) => { const k = loop(t), x = 20 + 30 * k, y = 18; d.box(4, 4, 84, 52, 6, '#141225'); inside(d, (c) => { c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, 26); g.addColorStop(0, '#fff'); g.addColorStop(0.2, '#ffcf8a'); g.addColorStop(1, 'rgba(160,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 92, 60); [[0.5, 4], [0.9, 7], [1.3, 3], [1.8, 9]].forEach(([m, r]) => { c.globalAlpha = 0.45; c.fillStyle = m > 1 ? '#7a6bff' : '#ff9d6b'; c.beginPath(); c.arc(x + (46 - x) * m * 1.2 + m * 8, y + (34 - y) * m, r, 0, 7); c.fill(); }); }); }],
    'CC Light Rays': ['sunrise', (d, t) => { d.box(4, 4, 84, 52, 6, '#141225'); inside(d, (c) => { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + t * TAU / 12, r = 30 + 14 * hash(i); c.globalAlpha = 0.35; c.fillStyle = i % 2 ? '#ffd28a' : d.A; c.beginPath(); c.moveTo(46, 30); c.lineTo(46 + r * Math.cos(a - 0.12), 30 + r * Math.sin(a - 0.12)); c.lineTo(46 + r * Math.cos(a + 0.12), 30 + r * Math.sin(a + 0.12)); c.fill(); } c.globalAlpha = 1; c.beginPath(); c.arc(46, 30, 7, 0, 7); c.fillStyle = '#fff4d8'; c.fill(); }); }],
    'CC Light Sweep': ['sparkle', (d, t) => { show(d, 'word', 0.55); const x = -20 + 130 * seg(t, 0.1, 0.7), px = img(d, 'word').px; pixels(d, (a, b) => { const v = at(px, a, b), q = Math.abs(a + b * 0.5 - x - 15); return v && q < 9 ? [255, 214 + 40 * (1 - q / 9), 150 + 90 * (1 - q / 9), v[3] * (1 - q / 9)] : null; }); }],
    'Advanced Lightning': ['zap', (d, t) => { const q = Math.floor(t * 9), P = Array.from({ length: 9 }, (_, i) => [46 + (i && i < 8 ? (hash(i, q) - 0.5) * 30 : 0), 4 + i * 6.5]); d.box(4, 4, 84, 52, 6, '#141225'); d.line(P, d.A, 6); d.line(P, '#ffffff', 2); d.line([P[4], [P[4][0] + 15, P[4][1] + 7], [P[4][0] + 20, P[4][1] + 17]], '#ffffff', 1.3); }],
    Beam: ['rocket', (d, t) => { const k = seg(t, 0.05, 0.75), a = 10 + 76 * Math.max(0, k * 1.3 - 0.3), b = 10 + 72 * Math.min(1, k * 1.3); d.box(4, 4, 84, 52, 6, '#141225'); if (b > a) { d.line([[a, 44 - (a - 10) * 0.38], [b, 44 - (b - 10) * 0.38]], d.A, 8); d.line([[a, 44 - (a - 10) * 0.38], [b, 44 - (b - 10) * 0.38]], '#ffffff', 3); } }],
    'Audio Spectrum': ['chart-no-axes-column-increasing', (d, t) => { for (let i = 0; i < 13; i++) { const h = 5 + 34 * Math.abs(Math.sin(i * 1.7 + t * TAU * (1 + i % 2))) * (1 - i / 22); d.box(8 + i * 6, 50 - h, 4, h, 2, d.A); } }],
    'Audio Waveform': ['audio-waveform', (d, t) => { const P = []; for (let x = 6; x <= 86; x += 1.5) P.push([x, 30 + 20 * Math.sin((x - 6) / 80 * PI) * Math.sin(x / 3.2 + t * TAU * 2) * (0.5 + 0.5 * Math.sin(x / 11 + t * TAU))]); d.line(P, d.A, 2.5); }],
    'Radio Waves': ['radio-tower', (d, t) => { for (let i = 0; i < 4; i++) { const k = (t + i / 4) % 1; d.c.save(); d.c.globalAlpha = 1 - k; d.c.lineWidth = 3; d.c.strokeStyle = d.A; d.c.beginPath(); d.c.arc(46, 30, 3 + 26 * k, 0, 7); d.c.stroke(); d.c.restore(); } d.dot(46, 30, 4, d.T); }],
    Grid: ['grid-3x2', (d, t) => { const k = go(t); for (let i = 0; i < 8; i++) d.line([[8 + i * 10.8, 6], [8 + i * 10.8, 6 + 48 * k]], d.A, 1.6); for (let i = 0; i < 5; i++) d.line([[8, 8 + i * 11], [8 + 76 * k, 8 + i * 11]], d.A, 1.6); }],
    Checkerboard: ['chess-rook', (d, t) => { const n = go(t); for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { const s = 10 * clamp(n * 2 - (i + j) / 12); d.box(11 + i * 10 - s / 2, 10 + j * 10 - s / 2, s, s, 0, d.A); } }],
    Circle: ['circle', (d, t) => { const r = 23 * go(t); d.dot(46, 30, r, d.A); d.ring(46, 30, 24, d.G); }],
    Ellipse: ['ellipse', (d, t) => { const k = go(t); d.c.beginPath(); d.c.ellipse(46, 30, Math.max(1, 36 * k), Math.max(1, 19 * k), 0, 0, 7); d.c.strokeStyle = d.A; d.c.lineWidth = 5; d.c.stroke(); }],
    'Cell Pattern': ['hexagon', (d, t) => { const e = t * TAU, P = Array.from({ length: 14 }, (_, i) => [hash(i, 1) * 92 + 4 * Math.cos(e + i), hash(i, 2) * 60 + 4 * Math.sin(e + i)]), A = hex(d.A); pixels(d, (x, y) => { if (x < 4 || x > 88 || y < 4 || y > 56) return null; let m = 1e9; for (let i = 0; i < 14; i++) { const q = Math.pow(x - P[i][0], 2) + Math.pow(y - P[i][1], 2); if (q < m) m = q; } const k = clamp(1 - Math.sqrt(m) / 17); return [A[0] * k, A[1] * k, A[2] * k]; }); }],
    Fractal: ['shell', (d, t) => { const z = 1.15 - 0.25 * loop(t), A = hex(d.A); pixels(d, (x, y) => { if (x < 4 || x > 88 || y < 4 || y > 56) return null; const a = (x - 60) / 27 * z, b = (y - 30) / 27 * z; let u = 0, v = 0, n = 0; while (n < 22 && u * u + v * v < 4) { const w = u * u - v * v + a; v = 2 * u * v + b; u = w; n++; } const k = n === 22 ? 0 : n / 13; return [A[0] * k, A[1] * k + 60 * k * k, A[2] * k]; }); }],
    'Eyedropper Fill': ['pipette', (d, t) => { const k = go(t, 0.45, 0.8), m = go(t, 0.05, 0.35); show(d, 'photo'); d.box(56, 34, 26, 18, 4, k ? '#d2463c' : d.G); d.ring(lerp(60, 25, m), lerp(20, 44, m), 6, '#ffffff'); }]
  },
  'Noise & Grain': {
    'Fractal Noise': ['cloud', (d, t) => { const e = t * TAU; pixels(d, (x, y) => { if (x < 4 || x > 88 || y < 4 || y > 56) return null; const v = clamp((fbm(x / 15 + Math.cos(e) * 0.7, y / 15 + Math.sin(e) * 0.7) - 0.22) * 1.8) * 255; return [v, v, v]; }); }],
    'Turbulent Noise': ['cloudy', (d, t) => { const e = t * TAU; pixels(d, (x, y) => { if (x < 4 || x > 88 || y < 4 || y > 56) return null; const v = clamp(1 - Math.abs(fbm(x / 13 + Math.cos(e) * 0.6, y / 13 + Math.sin(e) * 0.6) - 0.5) * 5) * 235; return [v, v, v]; }); }],
    Noise: ['tv', (d, t) => { const q = Math.floor(t * 14), k = go(t, 0.1, 0.5), px = img(d, 'full').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const n = (hash(x * 3 + q, y * 5) - 0.5) * 190 * k; return [v[0] + n, v[1] + n, v[2] + n, v[3]]; }); }],
    'Noise Alpha': ['scan', (d, t) => { const q = Math.floor(t * 14), k = go(t, 0.1, 0.5), px = img(d, 'card').px; pixels(d, (x, y) => { const v = at(px, x, y); return v && hash(x * 3 + q, y * 5) > 0.55 * k ? v : null; }); }],
    'Add Grain': ['film', (d, t) => { const q = Math.floor(t * 14), k = go(t, 0.1, 0.5), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const g = 95 * k; return [v[0] + (hash(x * 3 + q, y) - 0.5) * g, v[1] + (hash(x * 3 + q, y + 50) - 0.5) * g, v[2] + (hash(x * 3 + q, y + 99) - 0.5) * g, v[3]]; }); }],
    'Match Grain': ['files', (d, t) => { const q = Math.floor(t * 14), k = go(t), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const g = x < 46 ? 105 : 105 * k, n = (hash(x * 3 + q, y) - 0.5) * g; return [v[0] + n, v[1] + n, v[2] + n, v[3]]; }); d.line([[46, 5], [46, 55]], '#ffffff', 1.2); }],
    'Remove Grain': ['brush-cleaning', (d, t) => { const q = Math.floor(t * 14), e = 4 + 84 * go(t), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v || x < e) return v; const n = (hash(x * 3 + q, y) - 0.5) * 120; return [v[0] + n, v[1] + n, v[2] + n, v[3]]; }); }],
    Median: ['circle-dot-dashed', (d, t) => { const s = 1 + 6 * go(t), px = img(d, 'photo').px; pixels(d, (x, y) => at(px, Math.min(87, Math.floor(x / s + 0.4 * smooth(x / 5, y / 5)) * s + s / 2), Math.min(55, Math.floor(y / s + 0.4 * smooth(x / 5 + 9, y / 5)) * s + s / 2)) || at(px, x, y)); }],
    'Dust & Scratches': ['broom', (d, t) => { const e = 4 + 84 * go(t); show(d, 'photo'); for (let i = 0; i < 16; i++) { const x = 8 + hash(i, 4) * 76, y = 8 + hash(i, 6) * 44; if (x > e) { if (i % 3) d.dot(x, y, 1.4, '#ffffff'); else d.line([[x, y], [x + 4, y + 11]], '#ffffff', 1); } } if (e < 88) d.line([[e, 5], [e, 55]], '#ffffff', 1.5); }]
  },
  Perspective: {
    'Drop Shadow': ['square-square', (d, t) => { const k = go(t); d.c.save(); d.c.globalAlpha = 0.9 * k; d.c.filter = `blur(${(4 * k).toFixed(1)}px)`; d.box(24 + 7 * k, 11 + 7 * k, 44, 34, 6, d.G); d.c.restore(); d.box(24, 11, 44, 34, 6, d.A); }],
    'Radial Shadow': ['lamp-ceiling', (d, t) => { const a = t * TAU, x = 46 - 11 * Math.cos(a), y = 30 - 8 * Math.sin(a); d.c.save(); d.c.globalAlpha = 0.8; d.c.filter = 'blur(4px)'; d.box(x - 20, y - 15, 40, 30, 6, d.G); d.c.restore(); d.box(28, 17, 36, 26, 5, d.A); d.dot(46 + 36 * Math.cos(a), 30 + 23 * Math.sin(a), 3.5, d.Y); }],
    'Bevel Alpha': ['frame', (d, t) => { const k = go(t), b = 6 * k; d.box(18, 9, 56, 42, 2, d.A); const c = d.c, P = (p, f) => { c.beginPath(); p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.fillStyle = f; c.fill(); }; if (b) { P([[18, 9], [74, 9], [74 - b, 9 + b], [18 + b, 9 + b], [18 + b, 51 - b], [18, 51]], 'rgba(255,255,255,.55)'); P([[74, 9], [74, 51], [18, 51], [18 + b, 51 - b], [74 - b, 51 - b], [74 - b, 9 + b]], 'rgba(0,0,0,.45)'); } }],
    'Bevel Edges': ['picture-in-picture', (d, t) => { const b = 8 * go(t); show(d, 'photo'); d.c.save(); rr(d.c, 4, 4, 84, 52, 6); d.c.clip(); d.c.lineWidth = b * 2; d.c.strokeStyle = 'rgba(255,255,255,.35)'; d.c.strokeRect(4, 4, 84, 52); d.c.restore(); }],
    'CC Sphere': ['globe', (d, t) => { const px = img(d, 'photo').px; pixels(d, (x, y) => { const u = (x - 46) / 25, v = (y - 30) / 25, r = u * u + v * v; if (r > 1) return null; const z = Math.sqrt(1 - r), a = (Math.atan2(u, z) / PI + 0.5 + t * 2) % 1, q = at(px, 5 + Math.abs(a * 2 - 1) * 82, 5 + (Math.asin(v) / PI + 0.5) * 50); if (!q) return null; const s = 0.45 + 0.7 * clamp(z * 0.8 - u * 0.35 - v * 0.35); return [q[0] * s, q[1] * s, q[2] * s]; }); }],
    'CC Cylinder': ['cylinder', (d, t) => { const px = img(d, 'photo').px; pixels(d, (x, y) => { const u = (x - 46) / 22; if (Math.abs(u) > 1) return null; const z = Math.sqrt(1 - u * u), v = y - 30 - z * 4; if (Math.abs(v) > 21) return null; const a = (Math.asin(u) / PI + 0.5 + t * 2) % 1, q = at(px, 5 + Math.abs(a * 2 - 1) * 82, 30 + v * 1.18), s = 0.4 + 0.7 * z; return q && [q[0] * s, q[1] * s, q[2] * s]; }); }],
    'CC Spotlight': ['spotlight', (d, t) => { const x = 46 + 22 * Math.cos(t * TAU), px = img(d, 'photo').px; pixels(d, (a, b) => { const v = at(px, a, b); if (!v) return null; const k = 0.18 + 1.1 * clamp(1.5 - Math.hypot(a - x, (b - 32) * 1.4) / 15); return [v[0] * k, v[1] * k, v[2] * k, v[3]]; }); }],
    'CC Environment': ['earth', (d, t) => warp(d, 'photo', (x, y) => { const u = (x - 46) / 46; return x < 4 || x > 88 ? null : [4 + (((u * 40 * (1 + u * u * 0.6) + t * 84) % 84) + 84) % 84, 30 + (y - 30) * (1 - 0.35 * u * u)]; })],
    '3D Glasses': ['glasses', (d, t) => { const k = 5 * loop(t); d.c.save(); d.c.globalCompositeOperation = 'lighter'; d.star(46 - k, 32, 24, 0, '#ff2a2a'); d.star(46 + k, 32, 24, 0, '#14d6e6'); d.c.restore(); }]
  },
  Simulation: {
    'CC Particle World': ['sparkles', (d, t) => { for (let i = 0; i < 34; i++) { const k = (t + hash(i, 1)) % 1, a = hash(i, 2) * TAU, r = 34 * k; d.c.save(); d.c.globalAlpha = 1 - k; d.dot(46 + r * Math.cos(a), 26 + r * 0.7 * Math.sin(a) + 22 * k * k, 2.6 * (1 - k * 0.5), i % 3 ? d.A : d.Y); d.c.restore(); } }],
    'CC Particle Systems II': ['shrub', (d, t) => { for (let i = 0; i < 30; i++) { const k = (t + hash(i, 1)) % 1, a = -PI / 2 + (hash(i, 2) - 0.5) * 1.3; d.c.save(); d.c.globalAlpha = 1 - k; const x = 46 + 46 * k * Math.cos(a), y = 54 + 60 * k * Math.sin(a) + 44 * k * k; d.line([[x, y], [x - 4 * Math.cos(a), y - 4 * Math.sin(a) - 4 * k]], i % 3 ? d.Y : d.A, 2); d.c.restore(); } }],
    'CC Rainfall': ['cloud-rain', (d, t) => { frame(d); inside(d, () => { for (let i = 0; i < 26; i++) { const x = hash(i, 1) * 96, y = ((hash(i, 2) + t * (2 + i % 2)) % 1) * 74 - 10; d.line([[x, y], [x - 2, y + 10]], i % 3 ? d.G : d.A, 1.6); } }); }],
    'CC Snowfall': ['cloud-snow', (d, t) => { frame(d); inside(d, () => { for (let i = 0; i < 28; i++) { const y = ((hash(i, 2) + t) % 1) * 66 - 3; d.dot(hash(i, 1) * 92 + 4 * Math.sin(t * TAU + i), y, 1.2 + 1.8 * hash(i, 3), i % 4 ? d.T : d.A); } }); }],
    'CC Bubbles': ['bubbles', (d, t) => { for (let i = 0; i < 14; i++) { const k = (t + hash(i, 1)) % 1, r = 2.5 + 5 * hash(i, 3), x = 10 + hash(i, 2) * 72 + 4 * Math.sin(k * 7 + i); d.ring(x, 62 - 66 * k, r, d.A); d.dot(x - r * 0.35, 62 - 66 * k - r * 0.35, r * 0.22, d.T); } }],
    'CC Ball Action': ['circle-pile', (d, t) => { const k = loop(t), px = img(d, 'full').px; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) { const x = 9 + i * 6.8, y = 7 + j * 6.7, v = at(px, x, y); if (v) d.dot(x + k * (hash(i, j) - 0.5) * 24, y + k * (hash(j, i + 9) - 0.5) * 20, 3, `rgb(${v[0]},${v[1]},${v[2]})`); } }],
    'CC Pixel Polly': ['bomb', (d, t) => { const k = ease(seg(t, 0.2, 0.95)); for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const x = 6 + i * 11.6, y = 5 + j * 10.2, a = hash(i, j) - 0.5; d.c.save(); d.c.translate(x + 5.8 + (x - 40) * k * 0.7, y + 5 + (y - 28) * k * 0.5 + 40 * k * k); d.c.rotate(a * 6 * k); d.c.globalAlpha = 1 - k * 0.8; d.c.drawImage(img(d, 'full'), x * Q, y * Q, 11 * Q, 9.6 * Q, -5.6, -5, 11, 9.6); d.c.restore(); } }],
    Shatter: ['hammer', (d, t) => { const k = ease(seg(t, 0.25, 0.95)); const P = [[46, 30], [4, 4], [40, 4], [88, 4], [88, 34], [88, 56], [50, 56], [4, 56], [4, 26]]; for (let i = 1; i < 9; i++) { const a = P[0], b = P[i], c = P[i % 8 + 1], mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3; d.c.save(); d.c.translate((mx - 46) * k * 1.1, (my - 30) * k + 26 * k * k); d.c.translate(mx, my); d.c.rotate((hash(i) - 0.5) * 2 * k); d.c.translate(-mx, -my); d.c.globalAlpha = 1 - 0.8 * k; d.c.beginPath(); d.c.moveTo(...a); d.c.lineTo(...b); d.c.lineTo(...c); d.c.closePath(); d.c.clip(); show(d, 'full', 1 - 0.8 * k); d.c.restore(); } if (t < 0.32 && t > 0.14) P.slice(1).forEach((p) => d.line([P[0], p], d.B, 1)); }],
    'Card Dance': ['gallery-horizontal', (d, t) => { for (let i = 0; i < 7; i++) { const a = t * TAU + i * 0.7, w = 10.6 * Math.abs(Math.cos(a)), y = 4 * Math.sin(a); d.c.save(); d.c.globalAlpha = 0.45 + 0.55 * Math.abs(Math.cos(a)); d.c.drawImage(img(d, 'photo'), (5 + i * 11.7) * Q, 5 * Q, 11.7 * Q, 50 * Q, 11 + i * 11.7 - w / 2, 5 + y, w, 50); d.c.restore(); } }],
    Caustics: ['waves-ladder', (d, t) => { const e = t * TAU, px = img(d, 'photo').px; pixels(d, (x, y) => { const h = Math.sin(x / 5 + e) + Math.sin(y / 3.4 - e) + Math.sin((x + y) / 6 + e), v = at(px, x + h * 1.2, y + h); if (!v) return null; const l = Math.max(0, h - 0.7) * 55; return [v[0] * 0.55 + l, v[1] * 0.75 + l, v[2] * 0.9 + l + 24, v[3]]; }); }],
    Foam: ['soap-dispenser-droplet', (d, t) => { for (let i = 0; i < 24; i++) { const k = clamp(t * 2.4 - hash(i, 1)), r = (3 + 6 * hash(i, 3)) * ease(k); if (r > 0.3) { d.dot(16 + hash(i, 2) * 60, 52 - hash(i, 5) * 38, r, d.G); d.ring(16 + hash(i, 2) * 60, 52 - hash(i, 5) * 38, r, d.T); } } }],
    'CC Drizzle': ['droplets', (d, t) => { frame(d); [[26, 22, 0], [62, 36, 0.35], [44, 44, 0.7], [70, 16, 0.55]].forEach(([x, y, o]) => { const k = (t + o) % 1; d.c.save(); d.c.globalAlpha = 1 - k; [1, 0.6].forEach((m) => { d.c.beginPath(); d.c.ellipse(x, y, 17 * k * m, 9 * k * m, 0, 0, 7); d.c.strokeStyle = d.A; d.c.lineWidth = 2; d.c.stroke(); }); d.c.restore(); }); }],
    'CC Mr. Mercury': ['test-tube', (d, t) => { const e = t * TAU, B = [0, 1, 2, 3].map((i) => [46 + 20 * Math.cos(e + i * 1.6), 30 + 12 * Math.sin(e * (i % 2 ? 1 : 2) + i)]); pixels(d, (x, y) => { let s = 0, gx = 0; B.forEach(([a, b]) => { const q = 70 / (Math.pow(x - a, 2) + Math.pow(y - b, 2) + 4); s += q; gx += q * (x - a + y - b); }); if (s < 1) return null; const v = clamp(0.62 - gx / s / 22) * 255; return [v, v, Math.min(255, v + 16)]; }); }],
    'CC Star Burst': ['star', (d, t) => { d.box(4, 4, 84, 52, 6, '#141225'); inside(d, () => { for (let i = 0; i < 44; i++) { const k = (t + hash(i, 1)) % 1, a = hash(i, 2) * TAU, r = 52 * k * k; d.dot(46 + r * Math.cos(a), 30 + r * Math.sin(a), 0.5 + 2 * k, i % 4 ? '#ffffff' : d.A); } }); }]
  },
  Stylize: {
    Glow: ['sun', (d, t) => { const k = 0.35 + 0.65 * loop(t); d.box(4, 4, 84, 52, 6, '#141225'); inside(d, (c) => { [16, 8, 4].forEach((b) => { c.save(); c.globalAlpha = 0.75 * k; c.filter = `blur(${b * 1.5}px)`; d.star(46, 32, 21, 0, d.A); c.restore(); }); d.star(46, 32, 17, 0, '#ffffff'); }); }],
    Mosaic: ['grid-2x2', (d, t) => { const s = 1 + 9 * go(t), px = img(d, 'photo').px; pixels(d, (x, y) => at(px, Math.min(87, Math.floor(x / s) * s + s / 2), Math.min(55, Math.floor(y / s) * s + s / 2))); }],
    Posterize: ['layers', (d, t) => grade(d, t, (r, g, b) => [Math.round(r / 85) * 85, Math.round(g / 85) * 85, Math.round(b / 85) * 85])],
    Threshold: ['square-split-horizontal', (d, t) => { const k = 60 + 130 * loop(t), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const L = lumOf(v[0], v[1], v[2]) > k ? 245 : 18; return [L, L, L, v[3]]; }); }],
    'Find Edges': ['scan-line', (d, t) => { const px = img(d, 'photo').px, L = (x, y) => { const v = at(px, x, y); return v ? lumOf(v[0], v[1], v[2]) : 0; }; grade(d, t, (r, g, b, x, y) => { const e = 255 - Math.min(255, 4 * (Math.abs(L(x + 0.7, y) - L(x - 0.7, y)) + Math.abs(L(x, y + 0.7) - L(x, y - 0.7)))); return [e, e, e]; }); }],
    Emboss: ['stamp', (d, t) => { const px = img(d, 'photo').px, L = (x, y) => { const v = at(px, x, y); return v ? lumOf(v[0], v[1], v[2]) : 128; }; grade(d, t, (r, g, b, x, y) => { const e = 128 + 2.2 * (L(x - 0.9, y - 0.9) - L(x + 0.9, y + 0.9)); return [e, e, e]; }); }],
    'Color Emboss': ['badge', (d, t) => { const px = img(d, 'photo').px, L = (x, y) => { const v = at(px, x, y); return v ? lumOf(v[0], v[1], v[2]) : 128; }; grade(d, t, (r, g, b, x, y) => { const e = 1.6 * (L(x - 0.9, y - 0.9) - L(x + 0.9, y + 0.9)); return [r + e, g + e, b + e]; }); }],
    'Roughen Edges': ['stone', (d, t) => { const k = 0.6 * go(t), px = img(d, 'card').px; pixels(d, (x, y) => { const e = Math.min(x - 20, 72 - x, y - 10, 50 - y); return e < 0 || e < 14 * k * fbm(x / 4, y / 4) ? null : at(px, x, y); }); }],
    'Motion Tile': ['repeat', (d, t) => { const m = 26 * t; for (let i = -1; i < 5; i++) for (let j = 0; j < 3; j++) d.c.drawImage(img(d, 'card'), 18 * Q, 8 * Q, 56 * Q, 44 * Q, i * 26 - 6 + m, j * 20, 25, 19.6); }],
    Scatter: ['spray-can', (d, t) => { const k = 12 * go(t); warp(d, 'full', (x, y) => [x + (hash(x * 3, y * 7) - 0.5) * k, y + (hash(x * 5, y * 3) - 0.5) * k]); }],
    'Strobe Light': ['siren', (d, t) => { if (Math.floor(t * 8) % 2) d.box(4, 4, 84, 52, 6, '#ffffff'); else show(d, 'full'); }],
    Cartoon: ['face-slightly-smiling', (d, t) => grade(d, t, (r, g, b, x, y) => { const px = img(d, 'photo').px, a = at(px, x + 1, y + 1), e = a ? Math.abs(lumOf(...a) - lumOf(r, g, b)) : 0; if (e > 14) return [20, 14, 30]; const q = (v) => Math.round(v / 64) * 64 + 10; return [q(r), q(g), q(b)]; })],
    'Brush Strokes': ['brush', (d, t) => { const k = go(t, 0.05, 0.8), px = img(d, 'photo').px; for (let i = 0; i < 210; i++) { if (i / 210 > k) break; const x = 7 + hash(i, 1) * 78, y = 7 + hash(i, 2) * 46, v = at(px, x, y); if (v) d.line([[x - 3, y + 2], [x + 3, y - 2]], `rgb(${v[0]},${v[1]},${v[2]})`, 3.4); } }],
    'CC Kaleida': ['snowflake', (d, t) => { const e = t * PI / 3; warp(d, 'photo', (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v); if (r > 27) return null; let a = ((Math.atan2(v, u) + e) % (PI / 3) + PI / 3) % (PI / 3); a = Math.abs(a - PI / 6) + e; return [57 + 26 * Math.cos(e * 6) * 0.25 + r * 0.95 * Math.cos(a), 30 + r * 0.8 * Math.sin(a)]; }); }],
    'CC Glass': ['gem', (d, t) => { const e = t * TAU, px = img(d, 'photo').px; pixels(d, (x, y) => { const g = Math.sin(x / 2.6), v = at(px, x + g * 3, y); if (!v) return null; const l = 60 * Math.max(0, Math.cos(x / 2.6 + e) - 0.55); return [v[0] + l, v[1] + l, v[2] + l, v[3]]; }); }],
    'CC Vignette': ['circle-dashed', (d, t) => { const k = go(t), px = img(d, 'photo').px; pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const m = 1 - k * clamp(Math.hypot((x - 46) / 44, (y - 30) / 29) * 1.35 - 0.55); return [v[0] * m, v[1] * m, v[2] * m, v[3]]; }); }],
    'CC RepeTile': ['copy-plus', (d, t) => { const k = go(t); for (let i = -2; i < 3; i++) for (let j = -1; j < 2; j++) { d.c.save(); d.c.globalAlpha = i || j ? k : 1; d.c.drawImage(img(d, 'card'), 20 * Q, 10 * Q, 52 * Q, 40 * Q, 34 + i * 25 * k, 21 + j * 19 * k, 24, 18); d.c.restore(); } }],
    'CC Plastic': ['cup-soda', (d, t) => { const x = 26 + 40 * loop(t); d.dot(46, 30, 23, d.A); d.c.save(); d.c.beginPath(); d.c.arc(46, 30, 23, 0, 7); d.c.clip(); d.c.filter = 'blur(5px)'; d.dot(x, 20, 7, '#ffffff'); d.c.restore(); }]
  },
  Time: {
    Echo: ['copy', (d, t) => { const p = (k) => 14 + 64 * k, k = go(t, 0.02, 0.75); for (let i = 5; i >= 0; i--) { d.c.save(); d.c.globalAlpha = i ? 0.55 - i * 0.08 : 1; d.dot(p(Math.max(0, k - i * 0.13)), 30, 9, d.A); d.c.restore(); } }],
    'Posterize Time': ['clapperboard', (d, t) => { d.dot(14 + 64 * t, 18, 6, d.G); d.dot(14 + 64 * Math.floor(t * 6) / 5, 42, 8, d.A); d.line([[8, 30], [84, 30]], d.G, 1); }],
    'Pixel Motion Blur': ['fast-forward', (d, t) => { const x = 14 + 64 * loop(t), v = 26 * Math.sin(t * TAU); for (let i = 0; i < 9; i++) { d.c.save(); d.c.globalAlpha = 0.24; d.dot(x - v * i / 9, 30, 11, d.A); d.c.restore(); } d.dot(x, 30, 5, d.T); }],
    'CC Force Motion Blur': ['wind', (d, t) => { const a = t * TAU; for (let i = 0; i < 12; i++) { const q = a - i * 0.075; d.c.save(); d.c.globalAlpha = 0.2; d.line([[46, 30], [46 + 24 * Math.cos(q), 30 + 24 * Math.sin(q)]], d.A, 7); d.c.restore(); } d.dot(46, 30, 5, d.T); }],
    'CC Wide Time': ['gallery-horizontal-end', (d, t) => { const k = loop(t); for (let i = -3; i < 4; i++) { d.c.save(); d.c.globalAlpha = 0.28; d.star(46 + i * 7 * k + 0, 31, 18, i * 0.12 * k, d.A); d.c.restore(); } d.star(46, 31, 18, 0, d.T); }],
    'Time Displacement': ['hourglass', (d, t) => warp(d, 'full', (x, y) => { const a = 0.55 * Math.sin(t * TAU - y / 14), u = x - 46, v = y - 30; return [46 + u * Math.cos(a) - v * Math.sin(a), 30 + u * Math.sin(a) + v * Math.cos(a)]; })],
    Timewarp: ['timer', (d, t) => { const k = t < 0.5 ? t * 0.5 : 0.25 + (t - 0.5) * 1.5; d.line([[8, 44], [84, 44]], d.G, 2); for (let i = 0; i < 9; i++) { const q = i / 8, e = q < 0.5 ? q * 1.55 : 0.775 + (q - 0.5) * 0.45; d.line([[8 + 76 * e, 40], [8 + 76 * e, 48]], d.T, 1.6); } d.dot(8 + 76 * k, 24, 8, d.A); d.line([[8 + 76 * k, 36], [8 + 76 * k, 52]], d.A, 2); }]
  },
  Transition: {
    'Linear Wipe': ['panel-left-dashed', wipeBy('photo', (x, y, k) => x + (y - 30) * 0.35 > -14 + 120 * k)],
    'Radial Wipe': ['clock', wipeBy('photo', (x, y, k) => (Math.atan2(-(x - 46), y - 30) + PI) / TAU > k)],
    'Gradient Wipe': ['blend', wipeBy('photo', (x, y, k) => fbm(x / 13, y / 13) > 0.14 + 0.75 * k)],
    'Iris Wipe': ['aperture', wipeBy('photo', (x, y, k) => { const u = x - 46, v = y - 30, a = Math.atan2(v, u), r = Math.hypot(u, v) * (1 + 0.16 * Math.cos(a * 6)); return r > 62 * k; })],
    'Venetian Blinds': ['blinds', wipeBy('photo', (x, y, k) => (x % 10.5) / 10.5 > k)],
    'Block Dissolve': ['blocks', wipeBy('photo', (x, y, k) => hash(Math.floor(x / 5), Math.floor(y / 5)) >= k)],
    'Card Wipe': ['gallery-vertical', (d, t) => { for (let i = 0; i < 6; i++) { const k = ease(seg(t, 0.08 + i * 0.08, 0.4 + i * 0.08)), h = Math.abs(Math.cos(k * PI)), back = k > 0.5; d.c.save(); d.c.translate(0, 4 + i * 8.7 + 4.3); d.c.scale(1, Math.max(0.02, h)); if (back) d.box(4, -4.1, 84, 8.2, 1, d.A); else d.c.drawImage(img(d, 'photo'), 0, (4 + i * 8.7) * Q, W, 8.4 * Q, 0, -4.2, 92, 8.4); d.c.restore(); } }],
    'CC Glass Wipe': ['droplet', (d, t) => { const e = -14 + 122 * go(t, 0.1, 0.8), px = img(d, 'photo').px; frame(d); pixels(d, (x, y) => { const q = x - e + 6 * (fbm(x / 9, y / 9) - 0.5); if (q < 0) return null; if (q > 13) return at(px, x, y); const v = at(px, Math.min(87, x + (13 - q) * 0.9), y); return v && [v[0] + (13 - q) * 6, v[1] + (13 - q) * 6, v[2] + (13 - q) * 6]; }); }],
    'CC Light Wipe': ['sunrise', (d, t) => { const R = 62 * go(t, 0.1, 0.8), px = img(d, 'photo').px; frame(d); pixels(d, (x, y) => { const q = Math.hypot(x - 46, y - 30) - R, v = at(px, x, y); if (!v || q < 0) return null; const l = Math.max(0, 1 - q / 11) * 230 * (R > 0.5 ? 1 : 0); return [v[0] + l, v[1] + l * 0.85, v[2] + l * 0.55, v[3]]; }); }],
    'CC Radial ScaleWipe': ['expand', (d, t) => { const R = 58 * go(t, 0.1, 0.8), px = img(d, 'photo').px; frame(d); pixels(d, (x, y) => { const u = x - 46, v = y - 30, r = Math.hypot(u, v); if (r < R) return null; const s = Math.max(0, (r - R) / (r || 1)); return x < 4 || x > 88 || y < 4 || y > 56 ? null : at(px, 46 + u * s, 30 + v * s); }); }],
    'CC Jaws': ['zap', wipeBy('photo', (x, y, k) => Math.abs(y - 30) > 32 * k + 0 && Math.abs(y - 30 + 0) > 38 * k - 5 * Math.abs((x % 12) / 6 - 1))],
    'CC Twister': ['dna', (d, t) => { const k = go(t, 0.1, 0.85); for (let i = 0; i < 26; i++) { const a = PI * clamp(k * 1.9 - i / 28), w = Math.cos(a); d.c.save(); d.c.translate(46, 0); d.c.scale(Math.abs(w) < 0.02 ? 0.02 : Math.abs(w), 1); d.c.translate(-46, 0); if (w < 0) d.box(4, 4 + i * 2, 84, 2.1, 0, d.A); else d.c.drawImage(img(d, 'photo'), 0, (4 + i * 2) * Q, W, 2 * Q, 0, 4 + i * 2, 92, 2.1); d.c.restore(); } }],
    'CC Grid Wipe': ['diamond', wipeBy('photo', (x, y, k) => Math.abs(x % 14 - 7) + Math.abs(y % 14 - 7) > 26 * k - x * 0.06)]
  },
  Keying: {
    'Keylight (1.2)': ['user-round', (d, t) => { const k = go(t), px = img(d, 'green').px; frame(d); pixels(d, (x, y) => { const v = at(px, x, y); if (!v) return null; const green = v[1] > v[0] + 60 && v[1] > v[2] + 60; return green ? [v[0], v[1], v[2], 255 * (1 - k)] : v; }); }],
    Extract: ['scissors', (d, t) => { const k = 235 * go(t), px = img(d, 'photo').px; frame(d); pixels(d, (x, y) => { const v = at(px, x, y); return v && lumOf(v[0], v[1], v[2]) > k * 0.75 ? v : null; }); }],
    'Key Cleaner': ['brush-cleaning', (d, t) => { const k = 1 - go(t); show(d, 'person'); for (let i = 0; i < 26; i++) { const a = hash(i, 1) * TAU, r = 11 + 4 * hash(i, 2); d.dot(46 + r * Math.cos(a), 26 + r * Math.sin(a), 1.8 * k, '#35c05a'); } }],
    'Advanced Spill Suppressor': ['droplet-off', (d, t) => { const k = 1 - go(t); show(d, 'person'); d.c.save(); d.c.globalCompositeOperation = 'source-atop'; d.c.globalAlpha = 0.65 * k; d.c.fillStyle = '#35c05a'; d.c.fillRect(0, 0, 92, 60); d.c.restore(); }],
    'Linear Color Key': ['key-round', (d, t) => { const k = go(t), px = img(d, 'photo').px; frame(d); pixels(d, (x, y) => { const v = at(px, x, y); return v && v[2] > v[0] + 10 ? [v[0], v[1], v[2], 255 * (1 - k)] : v; }); }]
  },
  Matte: {
    'Simple Choker': ['shrink', (d, t) => { const k = loop(t); d.ring(46, 30, 24, d.G); d.dot(46, 30, 24 - 9 * k, d.T); }],
    'Matte Choker': ['minimize-2', (d, t) => { const k = go(t), px = img(d, 'matte').px; pixels(d, (x, y) => { const r = Math.hypot(x - 46, y - 30), n = 6 * (fbm(x / 3, y / 3) - 0.5) * 2 * (1 - k); return r + n < 21 ? [240, 240, 240] : at(px, 999, 0); }); }],
    'Refine Hard Matte': ['line-squiggle', (d, t) => { const k = go(t), s = 1 + 5 * (1 - k); pixels(d, (x, y) => { const u = Math.floor(x / s) * s + s / 2 - 46, v = Math.floor(y / s) * s + s / 2 - 30; return Math.hypot(u, v) < 22 ? [240, 240, 240] : null; }); }],
    'Refine Soft Matte': ['feather', (d, t) => { const k = go(t); d.c.save(); if (k) d.c.filter = `blur(${7 * k}px)`; d.dot(46, 30, 21, d.T); d.c.restore(); }]
  }
};

/* ---------- what is not in the table ---------- */
const presetWord = (f) => (d, t) => { const w = ['M', 'O', 'E'], X = [22, 47, 70]; w.forEach((ch, i) => { const k = ease(seg(t, 0.06 + i * 0.13, 0.36 + i * 0.13)); d.c.save(); f(d, k, i, X[i]); d.txt(ch, X[i], 31, 28, i === 1 ? d.A : d.T); d.c.restore(); }); };
const FAMILY = {
  'Blur & Sharpen': ['droplet', EFFECTS['Blur & Sharpen']['Gaussian Blur'][1]], 'Color Correction': ['palette', EFFECTS['Color Correction']['Lumetri Color'][1]], Distort: ['waves-horizontal', EFFECTS.Distort['Mesh Warp'][1]],
  Generate: ['sparkles', EFFECTS.Generate['Gradient Ramp'][1]], 'Noise & Grain': ['film', EFFECTS['Noise & Grain']['Add Grain'][1]], Perspective: ['box', EFFECTS.Perspective['Drop Shadow'][1]], Simulation: ['sparkles', EFFECTS.Simulation['CC Particle World'][1]],
  Stylize: ['wand-sparkles', EFFECTS.Stylize.Posterize[1]], Time: ['clock', EFFECTS.Time.Echo[1]], Transition: ['panel-left-dashed', EFFECTS.Transition['Linear Wipe'][1]], Keying: ['user-round', EFFECTS.Keying['Keylight (1.2)'][1]], Matte: ['shrink', EFFECTS.Matte['Simple Choker'][1]],
  '': ['wand-sparkles', (d, t) => { const k = go(t); d.box(16, 12, 60, 36, 6, d.G); d.c.save(); d.c.beginPath(); d.c.rect(0, 0, 16 + 60 * k, 60); d.c.clip(); d.box(16, 12, 60, 36, 6, d.A); d.c.restore(); d.txt('fx', 46, 31, 22, d.T); }]
};
const PRESETS = [
  [/animate in/i, 'Text in', 'text-cursor', presetWord((d, k, i) => { d.c.globalAlpha = k; d.c.translate(0, 22 * (1 - k)); return i; })],
  [/animate out/i, 'Text out', 'text-cursor-input', presetWord((d, k) => { d.c.globalAlpha = 1 - k; d.c.translate(0, -22 * k); })],
  [/blurs/i, 'Text blurs', 'droplets', presetWord((d, k) => { d.c.globalAlpha = 0.2 + 0.8 * k; d.c.filter = `blur(${(12 * (1 - k)).toFixed(1)}px)`; })],
  [/curves|rotation|mechanical/i, 'Text spins', 'rotate-cw', presetWord((d, k, i, x) => about(d.c, x, 31, () => d.c.rotate(-PI * 1.2 * (1 - k))))],
  [/scale|organic/i, 'Text scale', 'a-large-small', presetWord((d, k, i, x) => { const s = Math.max(0.02, k * (1 + 0.5 * Math.sin(k * PI))); about(d.c, x, 31, () => d.c.scale(s, s)); })],
  [/tracking|paths|multi-line/i, 'Text tracking', 'letter-spacing', presetWord((d, k, i, x) => d.c.translate((x - 46) * (1 - k) * -0.75, 0))],
  [/fill and stroke|lights|graphical/i, 'Text colour', 'type-outline', (d, t) => { const k = go(t); d.c.save(); d.c.beginPath(); d.c.rect(92 * k, 0, 92, 60); d.c.clip(); d.txt('MOE', 46, 31, 30, d.T, true); d.c.restore(); d.c.save(); d.c.beginPath(); d.c.rect(0, 0, 92 * k, 60); d.c.clip(); d.txt('MOE', 46, 31, 30, d.A); d.c.restore(); }],
  [/^text|\/text\//i, 'Text', 'type', presetWord((d, k) => { d.c.globalAlpha = k; })],
  [/transition/i, 'Transitions', 'panel-left-dashed', EFFECTS.Transition['Linear Wipe'][1]],
  [/background|synthetic/i, 'Backgrounds', 'wallpaper', EFFECTS.Generate['4-Color Gradient'][1]],
  [/behavior/i, 'Behaviors', 'activity', (d, t) => { const e = t * TAU, P = Array.from({ length: 30 }, (_, i) => { const q = e - i * 0.09; return [46 + 24 * Math.sin(q) + 7 * Math.sin(q * 3), 30 + 14 * Math.cos(q * 2)]; }); d.line(P, d.G, 1.5); d.dot(P[0][0], P[0][1], 7, d.A); }],
  [/image|special/i, 'Image looks', 'image', EFFECTS['Color Correction'].Tritone[1]],
  [/shape/i, 'Shapes', 'shapes', (d, t) => { const k = loop(t); d.star(46, 31, 18 + 7 * k, t * TAU / 5, d.A); }],
  [/transform/i, 'Transform', 'move-3d', EFFECTS.Distort.Transform[1]],
  [/sound/i, 'Sound', 'volume-2', EFFECTS.Generate['Audio Waveform'][1]],
  [/./, 'My presets', 'bookmark', (d, t) => { const k = go(t, 0.1, 0.5); row(d, 1, 10, 72, d.G); [0, 1, 2, 3].forEach((i) => { if (k > i / 4) d.dia(18 + i * 18.6, 30, i % 2 ? d.T : d.A, 6); }); }]
];

const CMD = new Map(COMMANDS.map((c) => [c[0], c]));
const base = (n) => String(n || '').replace(/(\.\.\.|\u2026)$/, '');
const BASE = new Map(COMMANDS.map((c) => [base(c[0]), c]));
const FX = new Map(); Object.keys(EFFECTS).forEach((cat) => Object.keys(EFFECTS[cat]).forEach((n) => FX.set(n, [...EFFECTS[cat][n], cat])));
/** Lucide has no icon by these names: the one that stands in. */
const ICON = { 'circle-half': 'eclipse', 'flip-horizontal': 'triangles-centerline-dashed-vertical', 'trash-2': 'trash' };
const iconOf = (n) => ICON[n] || n;
/** Long effect names, so that a slice holds them whole. */
const SHORT = { 'Time Displacement': 'Time Displace', Checkerboard: 'Checker Board', 'Hue/Saturation': 'Hue Saturation', 'Shadow/Highlight': 'Shadow Highlight', 'Levels (Individual Controls)': 'Levels RGB', 'Advanced Spill Suppressor': 'Spill Suppressor', 'Color Balance (HLS)': 'Balance HLS', 'Keylight (1.2)': 'Keylight', 'CC Particle Systems II': 'CC Particles II', 'Gamma/Pedestal/Gain': 'Gamma Gain', 'Optics Compensation': 'Optics Comp.', 'Brightness & Contrast': 'Bright Contrast', 'Displacement Map': 'Displace Map' };
const MATCH = {
  'Gaussian Blur': 'ADBE Gaussian Blur 2', 'Fast Box Blur': 'ADBE Box Blur2', 'Directional Blur': 'ADBE Motion Blur', 'Radial Blur': 'ADBE Radial Blur',
  'CC Radial Fast Blur': 'CC Radial Fast Blur', 'CC Radial Blur': 'CC Radial Blur', 'CC Cross Blur': 'CS CrossBlur', 'CC Vector Blur': 'CC Vector Blur',
  'Camera Lens Blur': 'ADBE Camera Lens Blur', 'Bilateral Blur': 'ADBE Bilateral', 'Smart Blur': 'ADBE Smart Blur', 'Channel Blur': 'ADBE Channel Blur',
  'Compound Blur': 'ADBE Compound Blur', 'Sharpen': 'ADBE Sharpen', 'Unsharp Mask': ['ADBE Unsharp Mask2', 'ADBE Unsharp Mask'], 'Curves': 'ADBE CurvesCustom',
  'Levels': ['ADBE Easy Levels2', 'ADBE Easy Levels'], 'Levels (Individual Controls)': ['ADBE Pro Levels2', 'ADBE Pro Levels'],
  'Brightness & Contrast': ['ADBE Brightness & Contrast 2', 'ADBE Brightness & Contrast'], 'Hue/Saturation': 'ADBE HUE SATURATION', 'Lumetri Color': 'ADBE Lumetri',
  'Tint': 'ADBE Tint', 'Tritone': 'ADBE Tritone', 'Colorama': 'APC Colorama', 'Exposure': ['ADBE Exposure2', 'ADBE Exposure'], 'Vibrance': 'ADBE Vibrance',
  'Black & White': 'ADBE Black&White', 'Photo Filter': ['ADBE PhotoFilterPS', 'ADBE Photo Filter'], 'Color Balance': ['ADBE Color Balance 2', 'ADBE Color Balance'],
  'Color Balance (HLS)': 'ADBE Color Balance (HLS)', 'Channel Mixer': 'ADBE CHANNEL MIXER', 'Change Color': 'ADBE Change Color', 'Change to Color': 'ADBE Change To Color',
  'Leave Color': 'ADBE Leave Color', 'Selective Color': 'ADBE SelectiveColor', 'Shadow/Highlight': 'ADBE ShadowHighlight',
  'Gamma/Pedestal/Gain': 'ADBE Gamma/Pedestal/Gain2', 'CC Toner': 'CC Toner', 'Auto Color': 'ADBE AutoColor', 'Auto Contrast': 'ADBE AutoContrast',
  'Auto Levels': 'ADBE AutoLevels', 'Transform': ['ADBE Geometry2', 'ADBE Geometry'], 'Turbulent Displace': 'ADBE Turbulent Displace', 'Wave Warp': 'ADBE Wave Warp',
  'Displacement Map': 'ADBE Displacement Map', 'Bulge': 'ADBE Bulge', 'Twirl': 'ADBE Twirl', 'Ripple': 'ADBE Ripple', 'Corner Pin': 'ADBE Corner Pin',
  'Bezier Warp': 'ADBE BEZMESH', 'Mesh Warp': 'ADBE MESH WARP', 'Warp': 'ADBE WRPMESH', 'Liquify': 'ADBE LIQUIFY', 'Magnify': 'ADBE Magnify', 'Mirror': 'ADBE Mirror',
  'Offset': 'ADBE Offset', 'Optics Compensation': 'ADBE Optics Compensation', 'Polar Coordinates': 'ADBE Polar Coordinates', 'CC Bend It': 'CC Bend It',
  'CC Lens': 'CC Lens', 'CC Page Turn': 'CC Page Turn', 'CC Smear': 'CC Smear', 'CC Tiler': 'CC Tiler', 'Fill': 'ADBE Fill', 'Gradient Ramp': 'ADBE Ramp',
  '4-Color Gradient': 'ADBE 4ColorGradient', 'Stroke': 'ADBE Stroke', 'Write-on': 'ADBE Write-on', 'Vegas': 'APC Vegas', 'Scribble': 'ADBE Scribble Fill',
  'Lens Flare': 'ADBE Lens Flare', 'CC Light Rays': 'CC Light Rays', 'CC Light Sweep': 'CC Light Sweep', 'Advanced Lightning': 'ADBE Lightning 2', 'Beam': 'ADBE Laser',
  'Audio Spectrum': 'ADBE AudSpect', 'Audio Waveform': 'ADBE AudWave', 'Radio Waves': 'APC Radio Waves', 'Grid': 'ADBE Grid', 'Checkerboard': 'ADBE Checkerboard',
  'Circle': 'ADBE Circle', 'Ellipse': 'ADBE ELLIPSE', 'Cell Pattern': 'ADBE Cell Pattern', 'Fractal': 'ADBE Fractal', 'Eyedropper Fill': 'ADBE Eyedropper Fill',
  'Fractal Noise': 'ADBE Fractal Noise', 'Turbulent Noise': 'ADBE AIF Perlin Noise 3D', 'Noise': 'ADBE Noise', 'Noise Alpha': ['ADBE Noise Alpha2', 'ADBE Noise Alpha'],
  'Add Grain': 'VISINF Grain Implant', 'Match Grain': 'VISINF Grain Duplication', 'Remove Grain': 'VISINF Grain Removal', 'Median': 'ADBE Median',
  'Dust & Scratches': 'ADBE Dust & Scratches', 'Drop Shadow': 'ADBE Drop Shadow', 'Radial Shadow': 'ADBE Radial Shadow', 'Bevel Alpha': 'ADBE Bevel Alpha',
  'Bevel Edges': 'ADBE Bevel Edges', 'CC Sphere': 'CC Sphere', 'CC Cylinder': 'CC Cylinder', 'CC Spotlight': 'CC Spotlight', 'CC Environment': 'CC Environment',
  '3D Glasses': 'ADBE 3D Glasses2', 'CC Particle World': 'CC Particle World', 'CC Particle Systems II': 'CC Particle Systems II', 'CC Rainfall': 'CSRainfall',
  'CC Snowfall': 'CSSnowfall', 'CC Bubbles': 'CC Bubbles', 'CC Ball Action': 'CC Ball Action', 'CC Pixel Polly': 'CC Pixel Polly', 'Shatter': 'APC Shatter',
  'Card Dance': 'APC CardDanceCam', 'Caustics': 'APC Caustics', 'Foam': 'APC Foam', 'CC Drizzle': 'CC Drizzle', 'CC Mr. Mercury': 'CC Mr. Mercury',
  'CC Star Burst': 'CC Star Burst', 'Glow': 'ADBE Glo2', 'Mosaic': 'ADBE Mosaic', 'Posterize': 'ADBE Posterize', 'Threshold': ['ADBE Threshold2', 'ADBE Threshold'],
  'Find Edges': 'ADBE Find Edges', 'Emboss': 'ADBE Emboss', 'Color Emboss': 'ADBE Color Emboss', 'Roughen Edges': 'ADBE Roughen Edges', 'Motion Tile': 'ADBE Tile',
  'Scatter': 'ADBE Scatter', 'Strobe Light': 'ADBE Strobe', 'Cartoon': 'ADBE Cartoonify', 'Brush Strokes': 'ADBE Brush Strokes', 'CC Kaleida': 'CC Kaleida',
  'CC Glass': 'CC Glass', 'CC Vignette': 'CS Vignette', 'CC RepeTile': 'CC RepeTile', 'CC Plastic': 'CC Plastic', 'Echo': 'ADBE Echo',
  'Posterize Time': 'ADBE Posterize Time', 'Pixel Motion Blur': 'ADBE OFMotionBlur', 'CC Force Motion Blur': 'CC Force Motion Blur', 'CC Wide Time': 'CC Wide Time',
  'Time Displacement': 'ADBE Time Displacement', 'Timewarp': 'ADBE Timewarp', 'Linear Wipe': 'ADBE Linear Wipe', 'Radial Wipe': 'ADBE Radial Wipe',
  'Gradient Wipe': 'ADBE Gradient Wipe', 'Iris Wipe': 'ADBE IRIS_WIPE', 'Venetian Blinds': 'ADBE Venetian Blinds', 'Block Dissolve': 'ADBE Block Dissolve',
  'Card Wipe': 'APC CardWipeCam', 'CC Glass Wipe': 'CC Glass Wipe', 'CC Light Wipe': 'CC Light Wipe', 'CC Radial ScaleWipe': 'CC Radial ScaleWipe', 'CC Jaws': 'CC Jaws',
  'CC Twister': 'CC Twister', 'CC Grid Wipe': 'CC Grid Wipe', 'Keylight (1.2)': 'Keylight 906', 'Extract': 'ADBE Extract', 'Key Cleaner': 'ADBE KeyCleaner',
  'Advanced Spill Suppressor': 'ADBE Spill2', 'Linear Color Key': 'ADBE Linear Color Key2', 'Simple Choker': 'ADBE Simple Choker', 'Matte Choker': 'ADBE Matte Choker',
  'Refine Hard Matte': 'ADBE RefineRBMatte', 'Refine Soft Matte': 'ADBE RefineMatte2'
};
const BY_MATCH = new Map(Object.keys(MATCH).flatMap((n) => [].concat(MATCH[n]).map((mn) => [mn, n])));
const command = (n) => CMD.get(n) || BASE.get(base(n)) || null;
/* the category of an effect that is not in the table (another maker's), as this After Effects lists it */
const CATS = new Map();
const learn = (effects) => (effects || []).forEach((e) => CATS.set(e.m, e.c));
const known = (matchName, name) => BY_MATCH.has(matchName) || FX.has(name);
const effect = (matchName, name, category) => FX.get(BY_MATCH.get(matchName) || name) || FAMILY[category || CATS.get(matchName)] || FAMILY[''];
const preset = (path) => { const p = String(path || '').replace(/\\/g, '/').replace(/^.*\/(User )?Presets\//i, (m, u) => (u ? 'mine/' : '')).replace(/\/[^/]*$/, ''); return p.indexOf('mine') === 0 ? PRESETS[PRESETS.length - 1] : PRESETS.find((x) => x[0].test(p)); };
/** The picture of a slice's action, or null: `ae:<command>` · `fx:<match name>|<name>` · `pr:<file>`. */
function of(id, category) {
  const o = find(id, category);
  return o && { icon: o.icon, play: (d, t) => { d.B = d.B || '#141225'; o.play(d, t); } };
}
function find(id, category) {
  const s = String(id || ''), k = s.slice(0, 3), r = s.slice(3);
  if (k === 'ae:') { const c = command(r); return c ? { play: c[5], icon: `lu-${iconOf(c[3])}` } : null; }
  if (k === 'fx:') { const cut = r.lastIndexOf('|'), e = effect(cut > 0 ? r.slice(0, cut) : r, r.slice(cut + 1), category); return { play: e[1], icon: `lu-${iconOf(e[0])}` }; }
  if (k === 'pr:') { const p = preset(r); return { play: p[3], icon: `lu-${iconOf(p[2])}` }; }
  return null;
}
/** Every Lucide icon the library uses (tools/build-ui-icons.js puts them in icons-ui.js as lu-<name>). */
const ICONS = [...new Set([].concat(COMMANDS.map((c) => c[3]), Object.values(EFFECTS).flatMap((o) => Object.values(o).map((v) => v[0])), Object.values(FAMILY).map((v) => v[0]), PRESETS.map((p) => p[2])).map(iconOf))].sort();
module.exports = { ease, COMMANDS, EFFECTS, FAMILY, PRESETS, SHORT, MATCH, ICONS, command, effect, preset, of, iconOf, learn, known, FX };
