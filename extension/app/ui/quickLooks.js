'use strict';
/**
 * MOE Quick's wheel in five looks (v1.26, docs/features/QUICK_LOOKS.md - the owner chose them on a live preview).
 *
 *   screen    (default) the middle is a small screen that plays what the command does
 *   fan       the slice you point at opens and shows its shortcut; the others make room
 *   light     a lamp under the slices follows the hand
 *   playhead  a round timeline: the eight are its keyframes, the playhead is the hand
 *   halo      nothing but a line of light on the edge
 *
 * A look only DRAWS: which slice is chosen stays in pie.js, the same for all of them. Each look is one round, solid surface
 * of radius DISC (the window is cut to it, app/main.js): no shadow, nothing half-transparent, nothing outside it.
 * Colours are the theme's tokens, so every theme and accent works. The Home draws the same looks, held still.
 */
const theme = require('./theme');

const DISC = 156;                 // the round surface; the drawing is 314 across
const BOX = 157;
const GRIP = 146;                 // v1.27: where the three dots of a slice that takes a number sit (a look may say its own)
const PICS = require('./quickPictures'), W = require('./host');
const SVGNS = 'http://www.w3.org/2000/svg';
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];
const LOOKS = [
  ['screen', 'Live screen', 'The middle plays what the command does'],
  ['fan', 'Fan', 'The slice you point at opens'],
  ['light', 'Lamp', 'A light under the slices follows the mouse'],
  ['playhead', 'Timeline', 'The mouse is the playhead'],
  ['halo', 'Halo', 'A line of light on the edge']
];
const DEFAULT = 'screen';
const idOf = (pie) => { const v = (pie || {}).look; return LOOKS.some(([id]) => id === v) ? v : DEFAULT; };

/* What a slice does, as one of four quiet colours (--k-*, css/tokens.css): keys · time · make · place. */
const FAM = { ease: 'key', easeCurve: 'key', kHold: 'key', expr: 'key', reverse: 'time', clock: 'time', snowflake: 'time', scissors: 'time', stagger: 'time', target: 'make', square: 'make', grade: 'make', shapes: 'make', type: 'make', camera: 'make', clone: 'make' };
const famOf = (a) => (a || {}).fam || FAM[(a || {}).icon] || 'place';

const S = (tag, a) => { const e = document.createElementNS(SVGNS, tag); Object.keys(a || {}).forEach((k) => e.setAttribute(k, a[k])); return e; };
const disc = () => S('circle', { r: DISC, class: 'pie-disc' });
const still = () => { try { return theme.reducedMotion() || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
/** Degrees clockwise from the top → x, y. */
const polar = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];
/** The short way round from one angle to another, like a hand. */
const near = (from, to) => { let d = (to - from) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return from + d; };
/** A slice with an even gap and soft corners, drawn with a round pen: mid and width in degrees. */
function wedge(mid, width, r0 = 57, r1 = 151, gap = 5, pen = 14) {
  const k = pen / 2, a0 = r0 + k, a1 = r1 - k, d = gap / 2 + k, D = 180 / Math.PI;
  const w0 = width / 2 - Math.asin(d / a0) * D, w1 = width / 2 - Math.asin(d / a1) * D, p = (r, a) => polar(a, r).map((v) => v.toFixed(2)).join(' ');
  return `M ${p(a0, mid - w0)} L ${p(a1, mid - w1)} A ${a1} ${a1} 0 0 1 ${p(a1, mid + w1)} L ${p(a0, mid + w0)} A ${a0} ${a0} 0 0 0 ${p(a0, mid - w0)} Z`;
}
/** The outer edge of such a slice: one line of light. */
function rim(mid, width, r1, gap = 5, pen = 14) {
  const k = pen / 2, a1 = r1 - k, w = width / 2 - Math.asin((gap / 2 + k) / a1) * 180 / Math.PI, p = (a) => polar(a, r1 - 1.5).map((v) => v.toFixed(2)).join(' ');
  return `M ${p(mid - w)} A ${(r1 - 1.5).toFixed(2)} ${(r1 - 1.5).toFixed(2)} 0 0 1 ${p(mid + w)}`;
}
/** One frame loop that stops by itself: step() says whether there is more to do. */
function motor(step) {
  let id = 0; const run = () => { id = step() ? requestAnimationFrame(run) : 0; };
  return { go: () => { if (!id) id = requestAnimationFrame(run); }, stop: () => { if (id) cancelAnimationFrame(id); id = 0; } };
}

/* ---------- colours the lamp mixes itself: solid ones, that keep the names readable on every theme and accent ---------- */
const rgb = (hex) => { const m = /^#([0-9a-f]{6})$/i.exec(String(hex).trim()); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return x && y ? `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}` : a; };
const lum = (hex) => { const c = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** t: { accent, ink, text, face, icons: [] } → the lamp's colours. The lit slice keeps the text at 4.5 and the icons at 3. */
function lampColours(t) {
  let k = 0.6, near_ = mix(t.face, t.accent, k);
  while (k > 0 && (contrast(t.text, near_) < 4.5 || t.icons.some((c) => contrast(c, near_) < 3))) { k = Math.max(0, k - 0.02); near_ = mix(t.face, t.accent, k); }
  const deep = lum(t.ink) > 0.5 ? '#000000' : '#ffffff';
  return { near: near_, mid: mix(t.face, t.accent, k * 0.3), far: t.face, edge: mix(t.face, t.accent, 0.85), edgeFar: mix(t.face, t.text, 0.08), hot: t.accent, hotFar: mix(t.accent, deep, 0.2) };
}
function tokens() {
  const s = window.getComputedStyle(document.documentElement), v = (n, d) => (rgb(s.getPropertyValue(n)) ? s.getPropertyValue(n).trim() : d);
  return { accent: v('--accent', '#8052ff'), ink: v('--accent-ink', '#ffffff'), text: v('--text', '#ffffff'), face: v('--bg-elev', '#242424'), icons: ['key', 'time', 'make', 'place'].map((k) => v(`--k-${k}`, '#ffffff')) };
}

/** v1.27: what a pulled slice fills with - the accent, as strong as the name and the icons on it stay readable. */
const tint = () => lampColours(tokens()).near;

/* ---------- the looks. hold = drawn still (the Home, Reduced motion) ---------- */
const keysOn = (list, i, no) => list.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('no', k === i && !!no); });

/* Chosen by the direction at rest, and the open slice always covers that direction: it never trembles under the hand. */
const OPEN = 86;
/** Pure: where the eight stand, and how wide they are, with slice i open (-1 = at rest). */
function fanAt(i) {
  const small = (360 - OPEN) / 7;
  return EIGHT.map((k) => { if (i < 0) return { at: k * 45, wide: 45 }; const n = (k - i + 8) % 8; return { at: near(k * 45, i * 45 + (n ? OPEN / 2 + (n - 0.5) * small : 0)), wide: n ? small : OPEN }; });
}
function fanLook(hold) {
  const seg = EIGHT.map(() => S('path', { class: 'pie-seg' })), now = fanAt(-1);
  let to = fanAt(-1), place = null;
  const put = () => EIGHT.forEach((i) => { seg[i].setAttribute('d', wedge(now[i].at, now[i].wide)); if (place) place(i, ...polar(now[i].at, 105)); });
  const m = motor(() => { let more = false; EIGHT.forEach((i) => ['at', 'wide'].forEach((k) => { const d = to[i][k] - now[i][k]; if (Math.abs(d) > 0.05) { now[i][k] += d * 0.24; more = true; } else now[i][k] = to[i][k]; })); put(); return more; });
  return { r: 105, byDirection: true, nodes: () => { put(); return [disc()].concat(seg); }, onPlace: (f) => { place = f; put(); }, stop: m.stop,
    aim: (i, no) => { to = fanAt(i); keysOn(seg, i, no); if (hold) { to.forEach((x, k) => Object.assign(now[k], x)); put(); } else m.go(); } };
}

function timeLook() {
  const ticks = [];
  for (let i = 0; i < 120; i++) { const [x1, y1] = polar(i * 3, i % 15 === 0 ? 143 : 146), [x2, y2] = polar(i * 3, 151); ticks.push(`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`); }
  const keys = EIGHT.map((i) => { const [x, y] = polar(i * 45, 134); return S('path', { class: 'pie-key', d: `M ${x.toFixed(2)} ${(y - 6.5).toFixed(2)} l 6.5 6.5 l -6.5 6.5 l -6.5 -6.5 Z` }); });
  const area = S('path', { class: 'pie-area', d: `M ${polar(-22, 148.5).join(' ')} A 148.5 148.5 0 0 1 ${polar(22, 148.5).join(' ')}` }), head = S('g', { class: 'pie-head' });
  head.append(S('path', { d: 'M -6 -154 L 6 -154 L 6 -148 L 0 -141 L -6 -148 Z' }));
  let turn = 0;
  return { r: 95, grip: 134, dots: [-4.7, 4.7], nodes: () => [disc(), S('path', { class: 'pie-ticks', d: ticks.join('') }), area].concat(keys, head),
    aim: (i, no) => { keysOn(keys, i, no); area.classList.toggle('on', i >= 0); area.classList.toggle('no', !!no); head.classList.toggle('no', !!no); if (i >= 0) { turn = near(turn, i * 45); area.style.transform = `rotate(${turn}deg)`; } },
    move: (x, y) => head.setAttribute('transform', `rotate(${(Math.atan2(x, -y) * 180 / Math.PI).toFixed(1)})`) };
}

let lamps = 0; // each drawing has its own gradients: several wheels can be on one page (the Home)
function lightLook(hold) {
  const n = ++lamps, url = (k) => `url(#moe-${k}-${n})`, c = lampColours(tokens()), defs = S('defs');
  const grad = (k, r, stops) => { const g = S('radialGradient', { id: `moe-${k}-${n}`, gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r }); stops.forEach(([o, col]) => g.append(S('stop', { offset: o, 'stop-color': col }))); return g; };
  const all = [grad('lamp', 150, [[0, c.near], [0.45, c.mid], [1, c.far]]), grad('edge', 125, [[0, c.edge], [1, c.edgeFar]]), grad('hot', 120, [[0, c.hot], [1, c.hotFar]])];
  defs.append(...all);
  const pen = (w, k) => ({ 'stroke-width': w, 'stroke-linejoin': 'round', stroke: url(k) });
  const line = EIGHT.map((i) => S('path', Object.assign({ d: wedge(i * 45, 45), fill: 'none' }, pen(16, 'edge'))));
  const seg = EIGHT.map((i) => S('path', Object.assign({ d: wedge(i * 45, 45), class: 'pie-lit', fill: url('lamp') }, pen(14, 'lamp'))));
  let x = 0, y = 0, tx = 0, ty = 0;
  const put = () => all.forEach((g) => { g.setAttribute('cx', x.toFixed(1)); g.setAttribute('cy', y.toFixed(1)); });
  const m = motor(() => { x += (tx - x) * 0.3; y += (ty - y) * 0.3; put(); return Math.hypot(tx - x, ty - y) > 0.3; });
  const to = (a, b) => { tx = a; ty = b; if (hold) { x = tx; y = ty; put(); } else m.go(); };
  return { r: 105, nodes: () => [defs, disc()].concat(line, seg), stop: m.stop,
    aim: (i, no) => { keysOn(seg, i, no); seg.forEach((e, k) => { const f = url(k === i && !no ? 'hot' : 'lamp'); e.setAttribute('fill', f); e.setAttribute('stroke', f); }); if (i >= 0 && (hold || Math.hypot(tx, ty) < 20)) to(...polar(i * 45, 105)); },
    move: (dx, dy) => { const d = Math.hypot(dx, dy), k = d > 140 ? 140 / d : 1; to(dx * k, dy * k); } };
}

function haloLook() {
  const line = S('path', { class: 'pie-halo', d: `M ${polar(-20.6, 149.7).map((v) => v.toFixed(2)).join(' ')} A 149.7 149.7 0 0 1 ${polar(20.6, 149.7).map((v) => v.toFixed(2)).join(' ')}` });
  let turn = 0;
  return { r: 104, grip: 141, nodes: () => [disc(), line], aim: (i, no) => { line.classList.toggle('on', i >= 0); line.classList.toggle('no', !!no); if (i >= 0) { turn = near(turn, i * 45); line.style.transform = `rotate(${turn}deg)`; } } };
}

/* ---------- the live screen: a small drawing of what each After Effects command does (a picture of the idea, never the
   user's own layers). d = the pen of player(); the screen is 92 x 60 and t runs 0..1 ---------- */
const ease = (t) => t * t * (3 - 2 * t), clamp01 = (t) => Math.max(0, Math.min(1, t)), seg01 = (t, a, b) => clamp01((t - a) / (b - a));
const DEMO = (function () {
  // d: { box, dot, line, dia, txt, A accent, T text, G grey, O ok, Y warn }; the screen is 92 x 60, t runs 0..1
  const ball = (e, curve) => (d, t) => { const k = seg01(t, 0.08, 0.78); d.line([[8, 46], [84, 46]], d.G, 1.5); d.dia(8, 46, d.T); d.dia(84, 46, d.T); if (curve) d.line(Array.from({ length: 13 }, (_, n) => [30 + n * 2.7, 30 - 22 * e(n / 12)]), d.G, 1.5); d.dot(8 + 76 * e(k), curve ? 46 : 26, 7, d.A); };
  const out = (t) => t * t * t, inn = (t) => 1 - Math.pow(1 - t, 3), row = (d, i, x, w, c) => d.box(x, 8 + i * 16, w, 11, 3, c);
  const pop = (t) => { const k = seg01(t, 0.12, 0.42); return k < 1 ? k * (1 + 0.5 * Math.sin(k * Math.PI)) : 1; };
  const frame = (d, x, y, w, h, c) => d.rect(x, y, w, h, c || d.G);
  const T = (d, x, y, s, c, stroke) => d.txt('T', x, y, s, c, stroke);
  return {
    'Easy Ease': ball(ease, true), 'Easy Ease In': ball(inn, true), 'Easy Ease Out': ball(out, true),
    'Toggle Hold Keyframe': (d, t) => { const k = t < 0.3 ? 0 : t < 0.6 ? 1 : 2; d.line([[10, 46], [36, 46], [36, 30], [60, 30], [60, 14], [84, 14]], d.G, 1.5); d.dot([18, 46, 72][k], [46, 30, 14][k], 7, d.A); },
    'Time-Reverse Keyframes': (d, t) => { const k = ease(seg01(t, 0.2, 0.7)), X = [12, 30, 78]; d.line([[8, 30], [84, 30]], d.G, 1.5); X.forEach((x, i) => d.dia(x + (90 - x - x) * k, 30, [d.A, d.T, d.Y][i], 8)); },
    'Convert Expression to Keyframes': (d, t) => { const y = (x) => 30 + 14 * Math.sin(x / 9), P = []; for (let x = 6; x <= 86; x += 2) P.push([x, y(x)]); d.line(P, d.G, 2); for (let i = 0; i < 7; i++) if (t > 0.1 + i * 0.09) d.dia(8 + i * 12.6, y(8 + i * 12.6), d.A, 6); },
    'Select All': (d, t) => [0, 1, 2].forEach((i) => row(d, i, 10, 72, t > 0.2 + i * 0.12 ? d.A : d.G)), 'Deselect All': (d, t) => [0, 1, 2].forEach((i) => row(d, i, 10, 72, t > 0.25 + i * 0.12 ? d.G : d.A)),
    'Pre-compose...': (d, t) => { const k = ease(seg01(t, 0.2, 0.6)); [0, 1, 2].forEach((i) => d.box(10 + i * 8 * (1 - k), 8 + i * 16 * (1 - k) + 16 * k, 56 + 16 * k, 11, 3, k > 0.98 ? d.A : [d.A, d.T, d.G][i])); },
    'Center Anchor Point in Layer Content': (d, t) => { const k = ease(seg01(t, 0.2, 0.65)); d.box(24, 8, 44, 44, 5, d.G); d.cross(24 + 22 * k, 52 - 22 * k, 8, d.A); },
    'Split Layer': (d, t) => { const k = ease(seg01(t, 0.4, 0.65)); d.box(8, 24 - 9 * k, 38, 13, 3, d.A); d.box(46, 24 + 9 * k, 38, 13, 3, k ? d.T : d.A); if (t < 0.45) d.line([[46, 8 + 0], [46, 8 + 44 * seg01(t, 0.1, 0.4)]], d.T, 2); },
    'Enable Time Remapping': (d, t) => { const k = seg01(t, 0.05, 0.9), e = k < 0.5 ? k * 0.5 : k < 0.75 ? 0.25 : 0.25 + (k - 0.75) * 3; d.box(8, 38, 76, 10, 3, d.G); d.box(8, 38, Math.max(3, 76 * e), 10, 3, d.A); d.ring(46, 18, 12, d.T); d.line([[46, 18], [46 + 9 * Math.sin(e * 6.283), 18 - 9 * Math.cos(e * 6.283)]], d.T, 2); },
    Duplicate: (d, t) => { const k = ease(seg01(t, 0.25, 0.6)); d.box(10, 16 + 18 * k, 72, 12, 3, d.T); d.box(10, 16, 72, 12, 3, d.A); },
    'Fit to Comp': (d, t) => { const k = ease(seg01(t, 0.2, 0.65)); d.box(46 - 11 - 24 * k, 30 - 7 - 13 * k, 22 + 48 * k, 14 + 26 * k, 3, d.A); frame(d, 11, 10, 70, 40, d.T); },
    'Fit to Comp Width': (d, t) => { const k = ease(seg01(t, 0.2, 0.65)); d.box(35 - 24 * k, 23, 22 + 48 * k, 14, 3, d.A); frame(d, 11, 10, 70, 40, d.T); },
    'Freeze Frame': (d, t) => { const k = Math.min(t, 0.45) / 0.45, on = t > 0.45; d.dot(14 + 40 * k, 46 - Math.abs(Math.sin(k * 5)) * 28, 8, d.A); if (on) frame(d, 6, 6, 80, 48, d.T); [0.15, 0.3].forEach((g) => { if (k > g) d.ring(14 + 40 * g, 46 - Math.abs(Math.sin(g * 5)) * 28, 8, d.G); }); },
    'Time-Reverse Layer': (d, t) => { const k = t < 0.45 ? seg01(t, 0, 0.42) : 1 - seg01(t, 0.52, 0.95); d.box(8, 40, 76, 10, 3, d.G); d.line([[8 + 76 * k, 34], [8 + 76 * k, 54]], d.T, 2); d.arrow(46, 18, t < 0.48 ? 1 : -1, d.A); },
    'Sequence Layers...': (d, t) => [0, 1, 2].forEach((i) => row(d, i, 8 + i * 26 * ease(seg01(t, 0.2, 0.65)), 24, [d.A, d.T, d.G][i])),
    'Create Shapes from Text': (d, t) => { const on = t > 0.4; T(d, 46, 31, 46, on ? d.A : d.T, on); if (on) [[31, 14], [61, 14], [46, 48]].forEach(([x, y]) => d.box(x - 3, y - 3, 6, 6, 1, d.T)); },
    'Create Masks from Text': (d, t) => { const on = t > 0.4; if (on) d.box(20, 6, 52, 48, 4, d.G); T(d, 46, 31, 46, on ? d.Y : d.T, on); },
    'Trim Comp to Work Area': (d, t) => { const k = ease(seg01(t, 0.25, 0.65)); d.box(8, 14, 76, 12, 3, d.G); d.box(8 + 18 * k, 34, 76 - 40 * k, 12, 3, d.A); [26, 62].forEach((x) => d.line([[x, 8], [x, 52]], d.T, 1.5)); },
    'Null Object': (d, t) => { const s = 34 * pop(t); d.rect(46 - s / 2, 30 - s / 2, s, s, d.A, 2); d.cross(46, 30, 6 * pop(t), d.T); }, 'Solid...': (d, t) => { const s = pop(t); d.box(46 - 30 * s, 30 - 18 * s, 60 * s, 36 * s, 4 * s, d.A); },
    'Adjustment Layer': (d, t) => { const k = ease(seg01(t, 0.2, 0.65)); [0, 1, 2].forEach((i) => { row(d, i, 10, 72, d.G); row(d, i, 10, 72 * k, d.A); }); d.line([[10 + 72 * k, 4], [10 + 72 * k, 56]], d.T, 2); },
    'Shape Layer': (d, t) => d.star(46, 31, 24 * pop(t), t * 0.6, d.A), Text: (d, t) => { const n = Math.floor(seg01(t, 0.1, 0.6) * 4), w = 'Text'.slice(0, n); d.txt(w, 46, 31, 28, d.T); if (Math.floor(t * 8) % 2 === 0) { const x = 46 + d.wide(w, 28) / 2 + 3; d.line([[x, 16], [x, 45]], d.A, 2.5); } },
    'Camera...': (d, t) => { const k = ease(seg01(t, 0.15, 0.7)); d.box(6, 20, 20, 20, 4, d.A); d.line([[26, 30], [80, 30 - 22 * k]], d.T, 1.5); d.line([[26, 30], [80, 30 + 22 * k]], d.T, 1.5); if (k > 0.5) d.box(64, 22, 10, 16, 2, d.G); },
    'Composition Settings...': (d, t) => { const k = ease(seg01(t, 0.25, 0.65)), w = 72 - 44 * k, h = 40 + 10 * k; d.rect(46 - w / 2, 30 - h / 2, w, h, d.A, 2.5); }, 'Add to Render Queue': (d, t) => { const k = ease(seg01(t, 0.05, 0.7)); d.box(8, 36, 76, 10, 5, d.G); d.box(8, 36, Math.max(10, 76 * k), 10, 5, k === 1 ? d.O : d.A); if (k === 1) d.line([[38, 18], [44, 24], [55, 12]], d.O, 3); else d.arrow(46, 18, 1, d.T); }
  };
}());

/** The picture of an action: the wheel's own 29 above, everything else from the library (v1.29, quickPictures.js). null = a MOE tool. */
const demoOf = (a) => { const id = String((a || {}).id || ''), own = W.picture(id); if (own) return own; const n = id.slice(3).replace(/…$/, '...'); if (id.indexOf('ae:') === 0 && Object.prototype.hasOwnProperty.call(DEMO, n)) return DEMO[n]; const p = PICS.of(id); return p && p.play; };
const LOOP = 1700;
/** A canvas that plays a demo. hold = one frame of it. */
function player(hold) {
  const cv = document.createElement('canvas'); cv.className = 'pie-screen'; cv.width = 276; cv.height = 180; cv.setAttribute('aria-hidden', 'true');
  let g = null, run = null, at = 0;
  const pen = () => {
    const c = cv.getContext && cv.getContext('2d'); if (!c) return null;
    const s = window.getComputedStyle(cv), v = (n) => s.getPropertyValue(n).trim() || '#888888', C = { A: v('--accent'), T: v('--text'), G: v('--pie-dim'), O: v('--ok'), Y: v('--warn') };
    const path = (P) => { c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); };
    const fill = (f) => { c.fillStyle = f; c.fill(); }, line = (f, w) => { c.strokeStyle = f; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    const round = (x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); }, font = (px) => { c.font = `700 ${px}px "MOE Display", sans-serif`; };
    return Object.assign({ c,
      box: (x, y, w, hh, r, f) => { const q = Math.max(0, Math.min(r, w / 2, hh / 2)); c.beginPath(); c.moveTo(x + q, y); c.arcTo(x + w, y, x + w, y + hh, q); c.arcTo(x + w, y + hh, x, y + hh, q); c.arcTo(x, y + hh, x, y, q); c.arcTo(x, y, x + w, y, q); fill(f); },
      rect: (x, y, w, hh, f, lw = 1.5) => { c.strokeStyle = f; c.lineWidth = lw; c.strokeRect(x, y, w, hh); },
      dot: (x, y, r, f) => { round(x, y, r); fill(f); }, ring: (x, y, r, f) => { round(x, y, r); line(f, 1.5); },
      line: (P, f, w) => { path(P); line(f, w); }, dia: (x, y, f, r = 5) => { path([[x, y - r], [x + r, y], [x, y + r], [x - r, y], [x, y - r]]); fill(f); },
      cross: (x, y, r, f) => { path([[x - r, y], [x + r, y]]); line(f, 2); path([[x, y - r], [x, y + r]]); line(f, 2); round(x, y, r * 0.55); line(f, 2); },
      arrow: (x, y, s2, f) => { path([[x - 9 * s2, y - 8], [x + 9 * s2, y], [x - 9 * s2, y + 8], [x - 9 * s2, y - 8]]); fill(f); },
      star: (x, y, r, a, f) => { path(Array.from({ length: 11 }, (_, i) => { const q = a + i * Math.PI / 5 - Math.PI / 2, k = i % 2 ? r * 0.45 : r; return [x + k * Math.cos(q), y + k * Math.sin(q)]; })); fill(f); },
      txt: (w, x, y, px, f, outline) => { font(px); c.textAlign = 'center'; c.textBaseline = 'middle'; if (outline) { c.strokeStyle = f; c.lineWidth = 2; c.strokeText(w, x, y); } else { c.fillStyle = f; c.fillText(w, x, y); } },
      wide: (w, px) => { font(px); return c.measureText(w).width; } }, C);
  };
  const frame = (t) => { g.c.setTransform(3, 0, 0, 3, 0, 0); g.c.clearRect(0, 0, 92, 60); run(g, t); };
  const m = motor(() => { if (!run || !cv.isConnected) return false; frame(((performance.now() - at) % LOOP) / LOOP); return true; });
  return { el: cv, stop: m.stop,
    play(demo) { m.stop(); run = demo; if (!run) return; g = g || pen(); if (!g) return; at = performance.now(); if (hold) frame(0.55); else m.go(); } };
}
function screenLook(hold) {
  const seg = EIGHT.map((i) => S('path', { d: wedge(i * 45, 45), class: 'pie-seg' })), pl = player(hold);
  return { r: 105, nodes: () => [disc()].concat(seg), stop: pl.stop,
    // the screen takes the place of the name in the middle; a slice it has no picture for keeps its name there
    aim: (i, no, a, say) => { keysOn(seg, i, no); const demo = no ? null : demoOf(a); if (!demo || !say) { pl.stop(); return; } say.insertBefore(pl.el, say.firstChild); say.classList.add('plays'); pl.play(demo); } };
}

const MAKE = { screen: screenLook, fan: fanLook, light: lightLook, playhead: timeLook, halo: haloLook };
/**
 * A look, ready to draw: { r, nodes(), aim(i, blocked, action, say), move?(dx, dy), onPlace?(f), byDirection?, stop?() }.
 * hold: nothing moves by itself.
 */
const create = (id, { hold = still() } = {}) => (MAKE[id] || MAKE[DEFAULT])(hold);
/** The look alone as a picture, with slice i lit (-1 = none). */
function picture(id, i = -1, blocked = false) {
  const L = create(id, { hold: true }), svg = S('svg', { viewBox: `${-BOX} ${-BOX} ${BOX * 2} ${BOX * 2}`, class: `pie-pic look-${id}`, 'aria-hidden': 'true', 'data-fresh': '' });
  svg.append(...L.nodes());
  L.aim(i, blocked, null, null);
  if (L.move && i >= 0) L.move(...polar(i * 45, 100));
  return svg;
}

module.exports = { LOOKS, DEFAULT, DISC, BOX, idOf, famOf, create, picture, player, demoOf, DEMO, fanAt, OPEN, GRIP, wedge, rim, tint, polar, lampColours, contrast, still };
