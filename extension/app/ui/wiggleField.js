'use strict';
/**
 * The Motion tab's Wiggle (v1.41, docs/features/WIGGLE_FIELD.md - the owner approved the four parts on a live preview):
 *   Limits   the layer itself moves on the stage inside limits you pull by hand: a side = Wide, the top = Tall, the ring =
 *            Angle (Position, X, Y and Along an angle are one thing now); an arc for Turn, an outline for Size
 *   Feels    eight ready ones, each drawn by its own numbers; pick one, then shape it on the stage
 *   When     a line of the comp's time: pull an end and it moves only there, with a soft start and stop
 *   (Closed until needed is motionBlocks.fold: Trim Paths, Wiggle and Delay are one line each.)
 * It writes only expressions.quick's own args (`wiggleArgs`, tested against the schema). The limits and the time are the
 * expression's own maths (features/expressions/wiggleZone.js); the noise is a stand-in for After Effects' own.
 * A selected property decides what moves (`whatOf`): any other number keeps the plain wiggle it always had.
 * Nothing here calls the host; dragging writes nothing until the release, and then only the block's own numbers.
 */
const { h, icon } = require('./dom');
const W = require('./widgets');
const X = require('./ccControls');
const Z = require('../../features/expressions/wiggleZone');

const DEFAULTS = { on: false, what: 'move', freq: 2, rough: 0.5, wide: 60, tall: 40, zangle: 0, turn: 10, size: 8, amp: 30, regular: false, lightRate: 8, dark: 30, lit: 50, oneWay: false, onTop: false, feel: '', from: 0, to: null };
const LIM = { wide: 400, tall: 400, turn: 90, size: 50, amp: 200 };
const FEELS = [
  ['float', 'Float', { what: 'move', freq: 0.5, wide: 40, tall: 60, rough: 0, zangle: 0, oneWay: false }],
  ['hand', 'Handheld', { what: 'move', freq: 1.6, wide: 30, tall: 20, rough: 0.6, zangle: 0, oneWay: false }],
  ['nervous', 'Nervous', { what: 'move', freq: 9, wide: 8, tall: 8, rough: 0.3, zangle: 0, oneWay: false }],
  ['quake', 'Quake', { what: 'move', freq: 12, wide: 60, tall: 40, rough: 0.6, zangle: 0, oneWay: false }],
  ['sway', 'Sway', { what: 'turn', freq: 0.6, turn: 12, rough: 0 }],
  ['breathe', 'Breathe', { what: 'size', freq: 0.6, size: 8, rough: 0 }],
  ['flicker', 'Flicker', { what: 'light', regular: false, lightRate: 10, dark: 35 }],
  ['blink', 'Blink', { what: 'light', regular: true, lightRate: 2, dark: 0, lit: 50 }]
];
const NAMES = { move: 'Position', turn: 'Rotation', size: 'Scale', light: 'Opacity' };

/** Numbers saved before v1.41 (your last ones, a saved Mix) say the same thing in the new words. */
function stateOf(w0) {
  const w = w0 || {};
  if (w.what || (!w.target && w.amp === undefined)) { const out = Object.assign({}, DEFAULTS, w); delete out.target; return out; }
  const amp = w.amp === undefined ? 30 : w.amp, angle = w.angle || 0, base = { on: !!w.on, onTop: !!w.onTop, freq: w.freq === undefined ? 2 : w.freq, rough: w.detail ? (w.mult === undefined ? 0.5 : w.mult) : 0 };
  const to = {
    position: { wide: amp, tall: amp }, x: { wide: amp, tall: 0 }, y: { wide: 0, tall: amp }, along: { wide: amp, tall: 0, zangle: angle, oneWay: !!w.oneWay },
    rotation: { what: 'turn', turn: Math.min(amp, LIM.turn) }, scale: { what: 'size', size: Math.min(amp, LIM.size) },
    blink: { what: 'light', regular: true, lightRate: w.rate || 2, lit: w.onPct || 50, dark: w.low || 0 }, flicker: { what: 'light', regular: false, lightRate: Math.max(1, Math.round((w.rate || 2) * 6)), dark: w.min === undefined ? 40 : w.min }
  }[w.target || 'position'] || {};
  return Object.assign({}, DEFAULTS, { what: 'move' }, base, to);
}

/** What the selected properties are (pure): move / turn / size / light, 'value' for any other number, '' for whole layers. */
function whatOf(ctx) {
  const props = ((ctx && ctx.properties) || []).filter((p) => p.canSetExpression);
  if (!props.length) return '';
  const kind = (p) => { const mn = ((p.address && p.address.matchNames) || []).slice(-1)[0]; return { 'ADBE Position': p.valueType === 'OneD' ? 'value' : 'move', 'ADBE Rotate Z': 'turn', 'ADBE Scale': 'size', 'ADBE Opacity': 'light' }[mn] || 'value'; };
  const all = props.map(kind);
  return all.every((k) => k === all[0]) ? all[0] : 'value';
}
/** What the block needs to know about the selection: { what, dur }. */
const about = (ctx) => ({ what: whatOf(ctx), dur: (ctx && ctx.comp && ctx.comp.duration) || 10 });
const oneSide = (w) => w.what === 'move' && w.oneWay && (!w.wide !== !w.tall);
function eff(w0, o) { const w = stateOf(w0); if (o && o.what) w.what = o.what; return w; }

/** Pure: the expressions.quick args for the block's state. o = about(ctx). */
function wiggleArgs(w0, o = {}) {
  const w = eff(w0, o), win = Z.windowOf(w.from, w.to, o.dur || 10);
  const part = win.cut ? { timed: true, from: win.from, to: win.to } : {}, top = w.onTop && w.what !== 'light' ? { onTop: true } : {};
  const f = { freq: w.freq, mult: w.rough };
  if (w.what === 'light') return Object.assign(w.regular ? { preset: 'blinkDuty', rate: w.lightRate, on: w.lit, low: w.dark } : { preset: 'flicker', rate: w.lightRate, min: w.dark }, part);
  if (w.what === 'turn') return Object.assign({ preset: 'zoneTurn', amp: w.turn }, f, top, part);
  if (w.what === 'size') return Object.assign({ preset: 'zoneSize', amp: w.size }, f, top, part);
  if (w.what === 'value') return Object.assign({ preset: 'wiggleDetail', amp: w.amp, oct: Z.OCT }, f, top, part);
  if (oneSide(w)) return Object.assign({ preset: 'wiggleOneWay', freq: w.freq, amp: w.wide || w.tall, angle: turned(w.wide ? w.zangle : w.zangle - 90) }, top, part);
  return Object.assign({ preset: 'zone', wide: w.wide, tall: w.tall, angle: w.zangle }, f, top, part);
}
const turned = (a) => ((a + 540) % 360) - 180;
const sec = (v) => `${Math.round(v * 10) / 10}`;
function shapeOf(w) {
  if (w.what === 'turn') return `Turn ±${w.turn}°`;
  if (w.what === 'size') return `Size ±${w.size}%`;
  if (w.what === 'light') return w.regular ? 'Blink' : 'Flicker';
  if (w.what === 'value') return `±${w.amp}`;
  if (oneSide(w)) return `One way ${w.wide || w.tall} px`;
  if (!w.wide && !w.tall) return 'still';
  if (!w.wide || !w.tall) { const a = turned(w.wide ? w.zangle : w.zangle + 90) % 180; return a === 0 ? `Left and right ${w.wide || w.tall} px` : Math.abs(a) === 90 ? `Up and down ${w.wide || w.tall} px` : `Along ${a}° ${w.wide || w.tall} px`; }
  return `${w.wide} × ${w.tall} px`;
}
/** Pure: the Mix line of the block (History and F4 name the run by it). */
function wiggleLabel(w0, o = {}) {
  const w = eff(w0, o), f = FEELS.find((x) => x[0] === w.feel && x[2].what === w.what), win = Z.windowOf(w.from, w.to, o.dur || 10), s = shapeOf(w);
  return `Wiggle ${f && f[1] !== s ? `${f[1]} · ` : ''}${s}${win.cut ? ` · ${sec(win.from)} to ${sec(win.to)} s` : ''}`;
}

/* ---------- the picture ---------- */
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const n1 = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return (hash(i, s) * 2 - 1) * (1 - u) + (hash(i + 1, s) * 2 - 1) * u; };
/** A stand-in for wiggle's noise: the same three layers, limited by the expression's own rule. */
function noise(w, t, s) { let v = 0, a = 1, f = 1; for (let i = 0; i < Z.OCT; i++) { v += n1(t * w.freq * f + s * 13.7, s + i * 7) * a; a *= w.rough; f *= 2; } return Z.limit(v, w.rough); }
/** Amounts on the stage: small ones stay visible and 400 px still fits. */
const px = (v) => 52 * Math.sqrt(Math.max(0, v) / 200), unpx = (d) => 200 * Math.pow(Math.max(0, d) / 52, 2);
const token = (n, d) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d;
const rr = (c, x, y, w, hh, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, hh, r); else c.rect(x, y, w, hh); };

/** One layer at time t: { x, y } in stage pixels, r degrees, s scale, o opacity. Each layer (seed) goes its own way. */
function poseAt(w, t, seed, win, dur) {
  const e = win ? Z.envelope(t, win.from, win.to, dur) : 1, p = { x: 0, y: 0, r: 0, s: 1, o: 1 };
  if (w.what === 'move') {
    let a = noise(w, t, seed), b = noise(w, t, seed + 31);
    if (oneSide(w)) { a = Math.abs(a); b = -Math.abs(b); }
    const d = Z.offset(a * e, b * e, { wide: px(w.wide), tall: px(w.tall), angle: w.zangle }); p.x = d[0]; p.y = d[1];
  } else if (w.what === 'turn') p.r = noise(w, t, seed) * w.turn * e;
  else if (w.what === 'size') p.s = 1 + noise(w, t, seed) * w.size / 100 * e;
  else { const lit = w.regular ? ((t * w.lightRate) % 1 < w.lit / 100 ? 1 : w.dark / 100) : 1 - (1 - w.dark / 100) * hash(Math.floor(t * w.lightRate), seed); p.o = 1 + (lit - 1) * e; }
  return p;
}
function tile(c, x, y, half, p, fill, alpha) {
  c.save(); c.translate(x + p.x, y + p.y); c.rotate(p.r * Math.PI / 180); c.scale(p.s, p.s); c.globalAlpha = alpha * p.o;
  c.fillStyle = fill; rr(c, -half, -half, half * 2, half * 2, half * 0.34); c.fill(); c.restore(); c.globalAlpha = 1;
}
const HALF = { move: 18, turn: 30, size: 34, light: 30 };
/** The handles, in stage pixels from the centre. */
function grips(w) {
  if (w.what === 'move') { const hw = px(w.wide) + HALF.move, ht = px(w.tall) + HALF.move, R = (x, y) => Z.offset(1, 1, { wide: x, tall: y, angle: w.zangle }); return { wide: R(hw, 0), tall: R(0, -ht), zangle: R(hw + 13, -ht - 7) }; }
  if (w.what === 'turn') { const a = (-90 + w.turn) * Math.PI / 180; return { turn: [Math.cos(a) * 56, Math.sin(a) * 56] }; }
  if (w.what === 'size') { const d = HALF.size * (1 + w.size / 100 * 1.4) + 1; return { size: [d, d] }; }
  return {};
}
const midY = (w) => (w.what === 'turn' ? 12 : 2);
/** The stage's own time: the whole comp, or the part it moves in with a little before and after. */
function timeOf(now, win, dur) {
  if (!win.cut) return (now / 1000) % dur;
  const a = Math.max(0, win.from - 0.8), b = Math.min(dur, win.to + 0.8); return a + (now / 1000) % Math.max(0.1, b - a);
}
const stillAt = (win) => (win.cut ? (win.from + win.to) / 2 : 0.9);
let lastPlay = 0; // a new number redraws the stage: under the mouse it goes on playing, without one still frame between
const goingOn = (now) => { const t = performance.now(); if (now != null) { lastPlay = t; return now; } return t - lastPlay < 200 ? t : null; };

function draw(cv, w, n, now0, dur, hot) {
  const now = goingOn(now0), win = Z.windowOf(w.from, w.to, dur), t = now == null ? stillAt(win) : timeOf(now, win, dur);
  playhead(cv, now == null ? null : t / dur);
  const { c, W: Wd, H } = W.prep(cv), acc = token('--accent', '#8b6cff'), tx = token('--text', '#fff'), dim = token('--text-3', '#888'), bg = token('--bg-sunken', '#0c0c0e');
  if (w.what === 'value') { trace(c, Wd, H, w, t, win, dur, acc, tx, dim); return; }
  const cx = Wd / 2, cy = H / 2 + midY(w), half = HALF[w.what], at = (tt, seed) => poseAt(w, tt, seed, win, dur);
  c.lineWidth = 1;
  // the other selected layers: each goes its own way, as in After Effects
  if (n > 1) [-1, 1].slice(0, Math.min(2, n - 1)).forEach((q, i) => { const p = at(t, 5 + i * 9); tile(c, cx + q * Wd * 0.38, cy, half * 0.6, { x: p.x * 0.55, y: p.y * 0.55, r: p.r, s: p.s, o: p.o }, dim, 0.4); });
  c.save(); c.translate(cx, cy);
  if (w.what === 'move') {
    c.rotate(w.zangle * Math.PI / 180);
    const hw = px(w.wide) + half, ht = px(w.tall) + half, one = oneSide(w), x0 = one ? -half : -hw, y1 = one ? half : ht;
    const g = c.createRadialGradient(0, 0, 4, 0, 0, Math.max(hw, ht)); g.addColorStop(0, acc); g.addColorStop(1, 'transparent');
    rr(c, x0, -ht, hw - x0, y1 + ht, 10); c.globalAlpha = 0.2; c.fillStyle = g; c.fill(); c.globalAlpha = 0.09; c.fillStyle = acc; c.fill(); c.globalAlpha = 0.85; c.strokeStyle = acc; c.setLineDash([4, 4]); c.stroke();
  } else if (w.what === 'turn') {
    const a = w.turn * Math.PI / 180; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 56, -Math.PI / 2 - a, -Math.PI / 2 + a); c.closePath(); c.globalAlpha = 0.14; c.fillStyle = acc; c.fill();
    c.beginPath(); c.arc(0, 0, 56, -Math.PI / 2 - a, -Math.PI / 2 + a); c.globalAlpha = 0.9; c.strokeStyle = acc; c.lineWidth = 2; c.stroke();
  } else if (w.what === 'size') { c.strokeStyle = acc; c.setLineDash([4, 4]); [1 + w.size / 100 * 1.4, Math.max(0.1, 1 - w.size / 100 * 1.4)].forEach((k, i) => { const q = half * k; c.globalAlpha = i ? 0.45 : 0.9; rr(c, -q, -q, q * 2, q * 2, q * 0.34); c.stroke(); }); }
  c.restore(); c.setLineDash([]); c.globalAlpha = 1;
  if (w.what === 'move') { // where it has just been
    const N = 26; c.strokeStyle = acc; c.lineWidth = 2;
    for (let i = N; i > 0; i--) { const tt = Math.max(0, t - i * 0.03), a = at(tt, 1), b = at(Math.min(t, tt + 0.03), 1); c.globalAlpha = (1 - i / N) * 0.8; c.beginPath(); c.moveTo(cx + a.x, cy + a.y); c.lineTo(cx + b.x, cy + b.y); c.stroke(); }
    c.globalAlpha = 1;
  }
  const p = at(t, 1); tile(c, cx, cy, half, w.what === 'size' ? Object.assign({}, p, { s: 1 + (p.s - 1) * 1.4 }) : p, tx, 0.96);
  if (w.what === 'light') { // its rhythm, under the layer
    const y = H - 14, a = 18, b = Wd - 18; c.strokeStyle = acc; c.lineWidth = 2; c.beginPath();
    for (let x = a; x <= b; x++) { const o = at(Math.max(0, t + (x - b) / (b - a) * 2), 1).o; c[x === a ? 'moveTo' : 'lineTo'](x, y - (o - 0.5) * 14); } c.stroke();
  }
  const G = grips(w); Object.keys(G).forEach((k) => { // the handles are keyframes, like every handle of the panel
    const [x, y] = G[k], on = hot === k || (hot === 'both' && k !== 'zangle'), s = on ? 7 : 5.5; c.save(); c.translate(cx + x, cy + y);
    if (k === 'zangle') { c.beginPath(); c.arc(0, 0, s - 1, 0, 7); c.fillStyle = bg; c.fill(); c.strokeStyle = on ? tx : acc; c.lineWidth = 2; c.stroke(); } else { c.rotate(Math.PI / 4); c.fillStyle = tx; c.strokeStyle = bg; c.lineWidth = 2; c.beginPath(); c.rect(-s * 0.8, -s * 0.8, s * 1.6, s * 1.6); c.fill(); c.stroke(); }
    c.restore();
  });
}
/** Any other number: its value over three seconds, a light where it is now. */
function trace(c, Wd, H, w, t, win, dur, acc, tx, dim) {
  const end = Wd * 0.8, y = (tt) => H / 2 - noise(w, tt, 1) * Z.envelope(tt, win.from, win.to, dur) * (H / 2 - 16) * Math.min(1, 0.25 + px(w.amp) / 70);
  c.strokeStyle = dim; c.globalAlpha = 0.4; c.lineWidth = 1; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(Wd, H / 2); c.stroke(); c.globalAlpha = 1;
  const g = c.createLinearGradient(0, 0, end, 0); g.addColorStop(0, 'transparent'); g.addColorStop(0.7, acc); c.strokeStyle = g; c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= end; x += 2) { const v = y(Math.max(0, t + (x - end) / Wd * 3)); if (x) c.lineTo(x, v); else c.moveTo(x, v); } c.stroke();
  c.fillStyle = tx; c.beginPath(); c.arc(end, y(t), 4, 0, 7); c.fill();
}
/** The mark on the When line goes with the stage (found in the block on screen: the shell keeps its elements). */
function playhead(cv, u) {
  const b = cv.closest && cv.closest('.mb-wiggle'), ph = b && !cv.closest('.try') && b.querySelector('.wf-ph'); if (!ph) return;
  ph.style.opacity = u == null ? '0' : '1'; if (u != null) ph.style.left = `${u * 100}%`;
}

/* ---------- the hand on the stage ---------- */
const say = (w, k) => (k === 'both' ? `${w.wide} × ${w.tall} px` : k === 'zangle' ? `${w.zangle}°` : k === 'turn' ? `±${w.turn}°` : k === 'size' ? `±${w.size}%` : k === 'wide' ? (w.wide ? `↔ ${w.wide} px` : 'up and down only') : (w.tall ? `↕ ${w.tall} px` : 'left and right only'));
const at = (cv, e, w) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2 - midY(w)]; };
/** Which handle is under [x, y] (pure): the nearest within 18 px, or the zone itself ('both'). */
function hit(w, [x, y]) {
  const G = grips(w); let best = '', d = 18;
  Object.keys(G).forEach((k) => { const q = Math.hypot(G[k][0] - x, G[k][1] - y); if (q < d) { d = q; best = k; } });
  if (!best && w.what === 'move' && (w.wide || w.tall)) { const [u, v] = Z.offset(1, 1, { wide: x, tall: y, angle: -w.zangle }); if (Math.abs(u) < px(w.wide) + HALF.move + 6 && Math.abs(v) < px(w.tall) + HALF.move + 6) best = 'both'; }
  return best;
}
/** The numbers a pull from s0 to [x, y] gives (pure). Shift: tens. */
function pulled(w, k, s0, [x, y], big) {
  const step = (v) => { const q = big ? 10 : v < 20 ? 1 : v < 80 ? 2 : 5; return Math.round(v / q) * q; }, to = (key, v) => Math.min(LIM[key], step(v));
  const [u, v] = Z.offset(1, 1, { wide: x, tall: y, angle: -w.zangle });
  if (k === 'wide') return { wide: to('wide', unpx(Math.abs(u) - HALF.move)) };
  if (k === 'tall') return { tall: to('tall', unpx(Math.abs(v) - HALF.move)) };
  if (k === 'both') { const q = Math.pow(Math.max(0.02, 1 + (Math.hypot(x, y) - Math.hypot(s0[0], s0[1])) / 40), 2); return { wide: to('wide', w.wide * q), tall: to('tall', w.tall * q) }; }
  if (k === 'zangle') { const r = turned(Math.round(w.zangle + (Math.atan2(y, x) - Math.atan2(s0[1], s0[0])) * 180 / Math.PI)), near = Math.round(r / 45) * 45; return { zangle: turned(Math.abs(r - near) < 4 ? near : r) }; }
  if (k === 'turn') return { turn: Math.min(LIM.turn, Math.round(Math.abs(Math.atan2(x, -y) * 180 / Math.PI))) };
  return { size: Math.max(0, Math.min(LIM.size, Math.round(((Math.max(Math.abs(x), Math.abs(y)) - 1) / HALF.size - 1) / 1.4 * 100))) };
}
const TITLE = { move: 'Pull a side or the top: how far it goes · the ring: its angle · the middle: both · Shift: tens · Esc cancels', turn: 'Pull the handle: how far it turns · Esc cancels', size: 'Pull the corner: how much it grows · Esc cancels', light: '', value: '' };
function stage(w, n, dur, set) {
  const key = `wf|${JSON.stringify([w.what, w.freq, w.rough, w.wide, w.tall, w.zangle, w.turn, w.size, w.amp, w.oneWay, w.regular, w.lightRate, w.dark, w.lit, w.from, w.to, n, dur])}`;
  const cv = h('canvas', { class: 'wf-cv', 'data-key': key, title: TITLE[w.what] || null, 'aria-label': 'The layer inside its limits. Every handle is a number under Exact numbers too.',
    onpointermove: (e) => { if (e.buttons) return; const c = e.currentTarget; c.__hot = hit(w, at(c, e, w)); c.style.cursor = c.__hot === 'zangle' ? 'grab' : c.__hot ? 'pointer' : ''; },
    onpointerleave: (e) => { e.currentTarget.__hot = ''; },
    onpointerdown: (e) => {
      const c = e.currentTarget, s0 = at(c, e, w), k = hit(w, s0); if (e.button || !k) return;
      e.preventDefault(); c.__hot = k;
      const g0 = k === 'both' || k === 'zangle' ? s0 : grips(w)[k], from = (m) => { const p = at(c, m, w); return [p[0] - s0[0] + g0[0], p[1] - s0[1] + g0[1]]; }; // held a little off its middle, the handle does not jump
      const bub = c.parentElement.querySelector('.wf-bub');
      require('./scrub').track(e, { el: c, both: true, v0: null, per: 1, factor: () => 1, click: () => {}, value: (_v, m) => pulled(w, k, s0, from(m), m.shiftKey),
        live: (v) => {
          c.__live = v ? Object.assign({}, w, v) : null; const now = c.__live || w, r = c.getBoundingClientRect(), g = grips(now)[k === 'both' ? 'wide' : k];
          bub.textContent = say(now, k); bub.classList[v ? 'add' : 'remove']('on');
          bub.style.left = `${Math.max(56, Math.min(r.width - 56, r.width / 2 + g[0]))}px`; bub.style.top = `${Math.max(14, r.height / 2 + g[1] - 20)}px`;
        },
        commit: (v) => { bub.classList.remove('on'); if (v) set(v); } });
    } });
  W.animated(cv, (now) => draw(cv, cv.__live || w, n, now, dur, cv.__hot));
  return h('div', { class: 'mb-stage-box mb-hov wf-box', 'data-key': 'wf-box' }, cv, h('span', { class: 'wf-bub', 'aria-hidden': 'true' }));
}

/** A feel drawn by its own numbers: still, its reach; alive under the mouse. */
function feelPic(f) {
  const w = stateOf(f[2]), cv = h('canvas', { class: 'wf-fp', 'data-key': `wf-fp-${f[0]}`, 'aria-hidden': 'true' }), REST = { x: 0, y: 0, r: 0, s: 1, o: 1 };
  W.animated(cv, (now) => {
    const { c, W: a, H: b } = W.prep(cv), tx = token('--text', '#fff'), acc = token('--accent', '#8b6cff'), k = 0.42, hf = 6.5, X2 = a / 2, Y2 = b / 2;
    if (now != null) { const p = poseAt(w, now / 1000, 3); tile(c, X2, Y2, hf + 0.5, { x: p.x * k, y: p.y * k, r: p.r * 1.4, s: 1 + (p.s - 1) * 2.4, o: p.o }, tx, 1); return; }
    if (w.what === 'light') { [0.25, 0.6, 1].forEach((o, i) => tile(c, X2 + (i - 1) * 15, Y2, 5, Object.assign({}, REST, { o: w.regular ? (i === 1 ? 0.18 : 1) : o }), i === 2 ? tx : acc, 1)); return; }
    const ends = { move: [[-1, 0.6], [0.9, -0.8]], turn: [[-1, 0], [1, 0]], size: [[1, 0]] }[w.what];
    ends.forEach(([x, y]) => tile(c, X2, Y2, hf, w.what === 'move' ? Object.assign({}, REST, { x: x * px(w.wide) * k, y: y * px(w.tall) * k }) : w.what === 'turn' ? Object.assign({}, REST, { r: x * 28, s: 1.25 }) : Object.assign({}, REST, { s: 1.6 }), acc, 0.55));
    tile(c, X2, Y2, hf, REST, tx, 1);
  });
  return cv;
}

/** When: the comp's own time; pull either end, or slide the piece whole. */
function whenBar(w, dur, set) {
  const pc = (v) => `${Math.round(v / dur * 1e4) / 100}%`, gap = Math.min(0.5, dur / 4), sn = (v) => Math.round(v * 10) / 10;
  const text = (v) => (v.from <= 0 && v.to >= dur ? 'all the time' : `${v.from.toFixed(1)} to ${v.to.toFixed(1)} s`);
  const put = (line, v) => {
    const [seg, a, b] = ['.wf-seg', '.wf-k.a', '.wf-k.b'].map((q) => line.querySelector(q));
    seg.style.left = pc(v.from); seg.style.width = pc(v.to - v.from); a.style.left = pc(v.from); b.style.left = pc(v.to);
    seg.classList[v.from > 0 ? 'add' : 'remove']('fi'); seg.classList[v.to < dur ? 'add' : 'remove']('fo');
    const tx = line.parentElement && line.parentElement.querySelector('.wf-wt'); if (tx) tx.textContent = text(v);
  };
  const was = Z.windowOf(w.from, w.to, dur), line = h('div', { class: 'wf-line', 'data-key': 'wf-line',
    ondblclick: () => set({ from: 0, to: null }),
    onpointerdown: (e) => {
      if (e.button) return; e.preventDefault();
      const el = e.currentTarget, r = el.getBoundingClientRect(), T = (m) => Math.max(0, Math.min(dur, (m.clientX - r.left) / r.width * dur)), t0 = T(e), da = Math.abs(t0 - was.from), db = Math.abs(t0 - was.to);
      const k = Math.min(da, db) < dur * 14 / r.width ? (da < db ? 'from' : 'to') : was.cut && t0 > was.from && t0 < was.to ? 'all' : da < db ? 'from' : 'to';
      require('./scrub').track(e, { el, both: true, v0: null, per: 1, factor: () => 1, marks: [el], click: () => {},
        value: (_v, m) => { const t = T(m); if (k === 'from') return { from: sn(Math.max(0, Math.min(t, was.to - gap))), to: was.to }; if (k === 'to') return { from: was.from, to: t >= dur ? dur : sn(Math.max(t, was.from + gap)) }; const d = Math.max(-was.from, Math.min(dur - was.to, t - t0)); return { from: sn(was.from + d), to: Math.min(dur, sn(was.to + d)) }; },
        live: (v) => put(el, v || was), commit: (v) => { if (v) set({ from: v.from, to: v.to >= dur ? null : v.to }); } });
    } }, h('i', { class: 'wf-tr' }), h('i', { class: 'wf-seg' }), h('i', { class: 'wf-ph' }), h('i', { class: 'wf-k a' }), h('i', { class: 'wf-k b' }));
  put(line, was);
  return h('div', { class: 'wf-when', 'data-key': 'wf-when', title: 'When it moves. Pull either end · double-click: all the time · the numbers are under Exact numbers' }, h('span', { class: 'wf-wl' }, 'When'), line, h('span', { class: 'wf-wt' }, text(was)));
}

/* ---------- the block ---------- */
let more = false; // Exact numbers stay open until you close them
/** ui: { head, led, fold } from motionBlocks. ctl: { set, solo, why, ctx } from layoutControl. */
function wiggleBlock(app, w0, ctl, ui) {
  const o = about(ctl.ctx), w = eff(w0, o), dur = o.dur, n = ((ctl.ctx && ctl.ctx.layers) || []).length, no = ctl.why ? ctl.why('wiggle') : '', f = ui.fold;
  const set = (p) => ctl.set('wiggle', Object.assign({ on: true }, p));
  const num = (k, q) => X.slider(`wf-${k}`, Object.assign({ value: w[k], commit: (v) => set({ [k]: v }) }, q));
  const sub = wiggleLabel(f.open ? Object.assign({}, w, { feel: '' }) : w, o).replace(/^Wiggle\s*/, ''), head = ui.head('wiggle', 'xWiggle', 'Wiggle', no && !f.open ? no : sub, w.on, () => ctl.set('wiggle', { on: !w.on }), no ? null : () => ctl.solo('wiggle'), f);
  const cls = `cc-sq cc-wide mb mb-wiggle wf ${w.on ? 'on' : ''} ${no ? 'cannot' : ''} ${f.cls}`;
  if (!f.open) return h('section', { class: cls, 'data-key': 'mb-wiggle', 'aria-label': 'Wiggle' }, head);
  const nums = w.what === 'light' ? [num('lightRate', { label: 'Speed', unit: '/s', min: 0.5, max: 25, step: 0.5, reset: w.regular ? 2 : 10 }), num('dark', { label: 'Goes down to', unit: '%', min: 0, max: 100, step: 1, reset: w.regular ? 0 : 35 }), w.regular ? num('lit', { label: 'Stays on', unit: '%', min: 1, max: 99, step: 1, reset: 50 }) : null]
    : [num('freq', { label: 'Speed', unit: '/s', min: 0.1, max: 20, step: 0.1, reset: 2 }), w.what === 'value' ? num('amp', { label: 'Amount', min: 0, max: LIM.amp, step: 1, reset: 30 }) : null, oneSide(w) ? null : num('rough', { label: 'Texture', min: 0, max: 1, step: 0.05, reset: 0.5 })];
  const win = Z.windowOf(w.from, w.to, dur), line = w.what === 'move' && !w.wide !== !w.tall;
  const exact = !more ? [] : [
    ...(w.what === 'move' ? [num('wide', { label: 'Wide', unit: 'px', min: 0, max: LIM.wide, step: 1, reset: 60 }), num('tall', { label: 'Tall', unit: 'px', min: 0, max: LIM.tall, step: 1, reset: 40 }), num('zangle', { label: 'Angle', unit: '°', min: -180, max: 180, step: 1, reset: 0 })]
      : w.what === 'turn' ? [num('turn', { label: 'Turn', unit: '°', min: 0, max: LIM.turn, step: 1, reset: 10 })] : w.what === 'size' ? [num('size', { label: 'Size', unit: '%', min: 0, max: LIM.size, step: 1, reset: 8 })] : []),
    num('from', { label: 'Starts at', unit: 's', value: win.from, min: 0, max: dur, step: 0.1, reset: 0, commit: (v) => set({ from: Math.min(v, Math.max(0, win.to - 0.1)) }) }),
    num('to', { label: 'Stops at', unit: 's', value: Math.round(win.to * 100) / 100, min: 0, max: dur, step: 0.1, reset: dur, commit: (v) => set({ to: v >= dur ? null : Math.max(v, win.from + 0.1) }) })];
  const feels = w.what === 'value' ? null : h('div', { class: 'wf-feels', role: 'radiogroup', 'aria-label': 'Feel', 'data-key': 'wf-feels' }, FEELS.map((x) => {
    const off = !!o.what && x[2].what !== o.what;
    return h('button', { class: 'ccx-cell wf-f', role: 'radio', 'aria-checked': String(w.feel === x[0] && x[2].what === w.what), 'data-key': `wf-f-${x[0]}`, disabled: off, title: off ? `${x[1]} moves the ${NAMES[x[2].what]}; you selected the ${NAMES[o.what]}` : `${x[1]}: start from it, then shape it on the stage`, onclick: () => set(Object.assign({}, x[2], { feel: x[0] })) }, feelPic(x), h('span', { class: 'ccx-cell-t' }, x[1]));
  }));
  return h('section', { class: cls, 'data-key': 'mb-wiggle', 'aria-label': 'Wiggle' }, head,
    no ? h('p', { class: 'cc-why', role: 'note' }, no) : null,
    stage(w, n, dur, set), feels,
    h('div', { class: 'mb-nums', 'data-key': 'wf-nums' }, nums.filter(Boolean)),
    whenBar(w, dur, set),
    exact.length ? h('div', { class: 'mb-nums', 'data-key': 'wf-exact' }, exact) : null,
    h('div', { class: 'en-leds mb-leds', 'data-key': 'wf-leds' },
      h('button', { class: 'wf-more', 'data-key': 'wf-more', 'aria-expanded': String(more), title: more ? 'Hide the exact numbers' : 'Type every value', onclick: () => { more = !more; app.render(); } }, icon('chev', 'xs'), 'Exact numbers'),
      more && line ? ui.led('oneway', 'One way', w.oneWay, () => set({ oneWay: !w.oneWay }), 'Only to one side of where it is, and back: never past its place') : null,
      more && w.what !== 'light' ? ui.led('ontop', 'On top of mine', w.onTop, () => set({ onTop: !w.onTop }), 'A property that already has your own expression keeps it, and the wiggle moves on top of it. Off: that property is left alone and named') : null));
}

module.exports = { DEFAULTS, FEELS, LIM, stateOf, whatOf, about, wiggleArgs, wiggleLabel, poseAt, grips, hit, pulled, noise, timeOf, wiggleBlock };
