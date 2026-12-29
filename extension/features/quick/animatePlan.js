'use strict';
/**
 * Animate plan (v0.47, docs/features/REAL_PREVIEWS.md) — pure. The keyframes Quick Animate and Trim Paths write,
 * as data, and a reader that plays them back the way After Effects does (temporal ease → bezier through
 * `curves/bezier.fromTemporal`). The tools build their keys here, and the tile previews draw these same keys,
 * so a preview is the real motion (timing, ease, overshoot), never a look-alike.
 *
 *   keysFor(e, t0, dur, a, b, mid)  → [{ t, v, easeIn?, easeOut?, interp? }]  (the tool's own `k()`)
 *   animate(args, pose)            → { prop, keys }   for one property, pose = the layer's rest values
 *   trim(args)                      → { start?, end? } Trim Paths keys (percent)
 *   valueAt(keys, t)                → the value at time t (number or array)
 */
const { EASES } = require('../zoom/math');
const BZ = require('../curves/bezier');

const infl = (v, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0.1, Math.min(100, n)) : fb; };
/** v1.35: the influences of an ease — a named one, or your own (`custom`: args.easeOut / args.easeIn in %). null = linear. */
const influenceOf = (name, own) => (name === 'custom' ? { out: infl(own && own.easeOut, 33), in: infl(own && own.easeIn, 33) } : EASES[name] || null);
/** The ease pair a tool writes: AE influence on the outgoing / incoming side (speed 0), or linear. */
const easePair = (name, own) => { const e = influenceOf(name, own); return !e ? { out: { interp: 'linear' }, in: { interp: 'linear' } }
  : { out: { easeOut: { speed: 0, influence: e.out } }, in: { easeIn: { speed: 0, influence: e.in } } }; };

/** Two keys (or three with an overshoot `mid` at 72 %), exactly as Quick Animate writes them. */
function keysFor(e, t0, dur, a, b, mid) {
  const first = Object.assign({ t: t0, v: a }, e.out, e.out.interp ? {} : { easeIn: { speed: 0, influence: 33.33 } });
  const last = Object.assign({ t: t0 + dur, v: b }, e.in, e.in.interp ? {} : { easeOut: { speed: 0, influence: 33.33 } });
  return mid !== undefined ? [first, { t: t0 + dur * 0.72, v: mid, easeIn: { speed: 0, influence: 50 }, easeOut: { speed: 0, influence: 50 } }, last] : [first, last];
}

/** Quick Animate on a layer at rest `pose` ({ position, offset, opacity, scale, rotation }); offset = where "away" is. */
function animate(args, pose) {
  const e = easePair(args.ease || 'snappy', args);
  const dur = args.duration > 0 ? args.duration : 0.6;
  const p = pose || {};
  const k = (a, b, mid) => keysFor(e, 0, dur, a, b, mid);
  if (/^move/.test(args.kind)) {
    const pos = p.position || [0, 0], off = p.offset || [0, 0];
    const away = [pos[0] + off[0], pos[1] + off[1]];
    const over = args.overshoot && args.dir === 'in' ? [pos[0] - off[0] * 0.04, pos[1] - off[1] * 0.04] : undefined;
    return { prop: 'position', keys: args.dir === 'in' ? k(away, pos, over) : k(pos, away) };
  }
  if (args.kind === 'fade') {
    const o = p.opacity === undefined ? 100 : p.opacity;
    const rest = args.dir === 'in' && o === 0 ? 100 : o;
    return { prop: 'opacity', keys: args.dir === 'in' ? k(0, rest) : k(rest, 0) };
  }
  if (args.kind === 'scale') {
    // v0.48: `away` = the scale at the far end in % of the rest (0 = from / to nothing, 130 = zoom from bigger)
    const s = p.scale || [100, 100];
    const f = (args.away === undefined ? 0 : args.away) / 100;
    const far = s.map((v) => v * f);
    // the overshoot passes the rest on the far side's opposite: 8 % past it from small, 5 % under it from big
    const over = args.overshoot && args.dir === 'in' ? s.map((v) => v * (f > 1 ? 0.95 : 1.08)) : undefined;
    return { prop: 'scale', keys: args.dir === 'in' ? k(far, s, over) : k(s, far) };
  }
  if (args.kind === 'spin') {
    // v0.48: `angle` (default a half turn); the overshoot is 8° per half turn past the rest
    const r = p.rotation || 0, ang = args.angle === undefined ? 180 : args.angle;
    return { prop: 'rotation', keys: args.dir === 'in' ? k(r - ang, r, args.overshoot ? r + ang * (8 / 180) : undefined) : k(r, r + ang) };
  }
  return { prop: null, keys: [] };
}

/** v0.48: "Also fade" — Opacity keys on the same timing as the move (never an overshoot), or null. */
function fade(args, pose) {
  if (!args.fade || args.kind === 'fade') return null;
  const e = easePair(args.ease || 'snappy', args);
  const dur = args.duration > 0 ? args.duration : 0.6;
  const o = pose && pose.opacity !== undefined ? pose.opacity : 100;
  const rest = args.dir === 'in' && o === 0 ? 100 : o;
  return { prop: 'opacity', keys: args.dir === 'in' ? keysFor(e, 0, dur, 0, rest) : keysFor(e, 0, dur, rest, 0) };
}

/**
 * v0.58 (docs/features/APPLE_MOTION.md): "Blur" — the layer comes in sharp from a blur (or leaves into one), on the
 * same timing and ease as the move: Blurriness of the layer's `MOE Blur` (Gaussian Blur), in px. null when blur is 0.
 */
function blur(args) {
  const b = Number(args.blur) || 0;
  if (b <= 0) return null;
  const e = easePair(args.ease || 'snappy', args);
  const dur = args.duration > 0 ? args.duration : 0.6;
  return { prop: 'blur', keys: args.dir === 'in' ? keysFor(e, 0, dur, b, 0) : keysFor(e, 0, dur, 0, b) };
}

/**
 * Trim Paths keys (Start / End in percent, Offset in degrees) — the tool's own timing, shared by the tool, the tile
 * previews and the Motion tab's Trim stage.
 *   draw · erase · travel · drawErase (v0.47)
 *   v1.13 (the owner: "all the movements you can make with Trim Paths, the smartest and best"):
 *   center     grows from the middle out to both ends        toCenter  closes from both ends into the middle
 *   pingPong   draws on, holds, and draws back the same way   loop      a segment (Length %) travels round and round
 *                                                                       on Offset — seamless on a closed path
 *   reverse    the same move from the other end of the path (Start / End mirrored: 100 − value)
 */
const TRIM_MODES = ['draw', 'erase', 'travel', 'drawErase', 'center', 'toCenter', 'pingPong', 'loop'];
function trim(args) {
  const e = easePair(args.ease || 'smooth');
  const d = args.duration > 0 ? args.duration : 1;
  const hold = args.hold === undefined ? 0.5 : args.hold;
  const two = (a, b, s, f) => [Object.assign({ t: s, v: a }, e.out), Object.assign({ t: f, v: b }, e.in)];
  let p = {};
  if (args.mode === 'draw') p = { end: two(0, 100, 0, d) };
  else if (args.mode === 'erase') p = { start: two(0, 100, 0, d) };
  else if (args.mode === 'travel') { const lag = d * ((args.lag === undefined ? 35 : args.lag) / 100); p = { end: two(0, 100, 0, d), start: two(0, 100, lag, d + lag) }; }
  else if (args.mode === 'drawErase') p = { end: two(0, 100, 0, d), start: two(0, 100, d + hold, 2 * d + hold) };
  else if (args.mode === 'center') p = { start: two(50, 0, 0, d), end: two(50, 100, 0, d) };
  else if (args.mode === 'toCenter') p = { start: two(0, 50, 0, d), end: two(100, 50, 0, d) };
  else if (args.mode === 'pingPong') p = { end: two(0, 100, 0, d).concat(two(100, 0, d + hold, 2 * d + hold)) };
  else if (args.mode === 'loop') {
    // a constant segment (one key each) and Offset turning linearly — a whole number of turns, so it loops exactly
    const len = Math.max(1, Math.min(99, args.length === undefined ? 25 : args.length));
    const turns = Math.max(1, Math.round(args.turns === undefined ? 1 : args.turns));
    p = { start: [{ t: 0, v: 0 }], end: [{ t: 0, v: len }], offset: [{ t: 0, v: 0, interp: 'linear' }, { t: d * turns, v: 360 * turns, interp: 'linear' }] };
  }
  if (args.reverse && args.mode !== 'loop') {
    const mirror = (k) => k && k.map((x) => Object.assign({}, x, { v: 100 - x.v }));
    p = { start: mirror(p.end), end: mirror(p.start), offset: p.offset };
  }
  if (args.reverse && args.mode === 'loop') p.offset = p.offset.map((x) => Object.assign({}, x, { v: -x.v }));
  return Object.keys(p).reduce((o, k) => (p[k] ? Object.assign(o, { [k]: p[k] }) : o), {});
}

const lerp = (a, b, u) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u);
/** Value at time t: held before the first / after the last key; between keys, AE's temporal ease (speed 0) or linear. */
function valueAt(keys, t) {
  if (!keys || !keys.length) return undefined;
  if (t <= keys[0].t) return keys[0].v;
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v;
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const A = keys[i], B = keys[i + 1];
  const x = (t - A.t) / (B.t - A.t);
  if (A.interp === 'linear' || B.interp === 'linear' || !A.easeOut || !B.easeIn) return lerp(A.v, B.v, x);
  // the ease After Effects plays: out influence of A, in influence of B, speed 0 on both sides
  const seg = { dt: B.t - A.t, dv: [1], spatial: false };
  const curve = BZ.fromTemporal([A.easeOut], [B.easeIn], seg);
  return lerp(A.v, B.v, BZ.valueAt(curve, x));
}
/** When the keys end (for a preview loop). */
const endOf = (...lists) => Math.max(0, ...lists.filter(Boolean).map((k) => (k.length ? k[k.length - 1].t : 0)));


/**
 * v0.60 (docs/features/SAAS_INTERACTION.md): the order a UI is read in, from the boxes After Effects measured
 * ([l, t, r, b] in comp space). Returns the rank of each box (0 = first to move).
 *   screen     rows top → bottom, left → right in a row (how a page is read)
 *   screenRtl  rows top → bottom, right → left (Arabic / Hebrew UI)
 *   center     from the middle of the group outwards
 * Two boxes share a row when their centres are closer in y than half the smaller height, so a button that sits a few
 * pixels lower than the field beside it still moves with it.
 */
function screenOrder(boxes, mode) {
  const it = boxes.map((b, i) => ({ i, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, h: Math.max(1, b[3] - b[1]) }));
  let order;
  if (mode === 'center') {
    const mx = it.reduce((s, q) => s + q.cx, 0) / (it.length || 1), my = it.reduce((s, q) => s + q.cy, 0) / (it.length || 1);
    order = it.slice().sort((a, b) => Math.hypot(a.cx - mx, a.cy - my) - Math.hypot(b.cx - mx, b.cy - my) || a.i - b.i);
  } else {
    const rows = [];
    it.slice().sort((a, b) => a.cy - b.cy || a.i - b.i).forEach((q) => {
      const row = rows[rows.length - 1];
      if (row && Math.abs(q.cy - row.cy) < Math.min(q.h, row.h) / 2) { row.items.push(q); row.cy = row.items.reduce((s, x) => s + x.cy, 0) / row.items.length; } else rows.push({ cy: q.cy, h: q.h, items: [q] });
    });
    const dir = mode === 'screenRtl' ? -1 : 1;
    order = rows.flatMap((r) => r.items.sort((a, b) => dir * (a.cx - b.cx) || a.i - b.i));
  }
  const rank = new Array(boxes.length);
  order.forEach((q, k) => { rank[q.i] = k; });
  return rank;
}

/** Where "away" is for a move (comp px): a fixed distance against the motion, or fully off the frame (box = the
    layer's [l, t, r, b] at the playhead, 20 px past the edge). Quick Animate and the Entry composer's stage. */
/**
 * v1.22: a way measured in the comp, as the layer's own Position must hold it when it has parents. `up` = the parents
 * from the nearest to the top, each { rotation (degrees), scale [%, %] }. Only turn and scale matter for a way (a
 * parent's place moves both of its ends alike). Undone from the top parent down.
 */
function throughParents(off, up) {
  let [x, y] = off;
  for (let i = (up || []).length - 1; i >= 0; i--) {
    const r = -up[i].rotation * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    [x, y] = [(x * c - y * s) / (up[i].scale[0] / 100), (x * s + y * c) / (up[i].scale[1] / 100)];
  }
  return [x, y];
}
function offsetFor(kind, dir, distance, box, W, H, margin = 20) {
  const enter = dir === 'in';
  if (distance) {
    const s = enter ? -1 : 1; // in: start opposite to the motion
    return { moveRL: [-distance * s, 0], moveLR: [distance * s, 0], moveTB: [0, distance * s], moveBT: [0, -distance * s] }[kind] || [0, 0];
  }
  switch (kind) {
    case 'moveRL': return enter ? [W - box[0] + margin, 0] : [-box[2] - margin, 0];
    case 'moveLR': return enter ? [-box[2] - margin, 0] : [W - box[0] + margin, 0];
    case 'moveTB': return enter ? [0, -box[3] - margin] : [0, H - box[1] + margin];
    case 'moveBT': return enter ? [0, H - box[1] + margin] : [0, -box[3] - margin];
    default: return [0, 0];
  }
}

/*
 * v1.3 Cascade (docs/features/ENTRY_COMPOSER.md): who moves first and when — the same maths for Quick Animate and the
 * Entry composer's preview. ORDERS and SPREADS are append-only menus (the tool stores their values).
 *   rankOf(n, order, boxes, seed) → rank of each item (0 = first)
 *     selection · reverse · screen ↘ · screen ↙ · centre out (boxes) · edges in (boxes) · random (seeded hash, never an LCG)
 *   startOffsets(ranks, { stagger, spread, delay }) → seconds after the playhead for each item
 *     the whole cascade lasts stagger × (n − 1) whatever the spread; spread shapes the gaps:
 *     even (equal gaps) · speedUp (gaps shrink: 1 − (1 − x)²) · slowDown (gaps grow: x²)
 */
const ORDERS = ['selection', 'screen', 'screenRtl', 'center', 'reverse', 'edges', 'random'];
const BOXED = ['screen', 'screenRtl', 'center', 'edges'];
const SPREADS = ['even', 'speedUp', 'slowDown'];
/** A hash in [0, 1) of an index and a seed (the same on every machine). */
function hs(i, seed) {
  let x = Math.imul((i + 1) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((seed | 0) + 0x632be5ab, 0xc2b2ae35);
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d); x ^= x >>> 15; x = Math.imul(x, 0x846ca68b); x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
function rankOf(n, order, boxes, seed = 1) {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (order === 'reverse') return idx.map((i) => n - 1 - i);
  if (order === 'random') {
    const rank = new Array(n);
    idx.slice().sort((a, b) => hs(a, seed) - hs(b, seed) || a - b).forEach((i, k) => { rank[i] = k; });
    return rank;
  }
  if (BOXED.includes(order) && boxes && boxes.length === n) {
    const r = screenOrder(boxes, order === 'edges' ? 'center' : order);
    return order === 'edges' ? r.map((k) => n - 1 - k) : r;
  }
  return idx;
}
const SHAPE = { even: (x) => x, speedUp: (x) => 1 - (1 - x) * (1 - x), slowDown: (x) => x * x };
function startOffsets(ranks, o = {}) {
  const n = ranks.length, stagger = Math.max(0, Number(o.stagger) || 0), delay = Math.max(0, Number(o.delay) || 0);
  const f = SHAPE[o.spread] || SHAPE.even;
  return ranks.map((r) => delay + (n > 1 ? stagger * (n - 1) * f(r / (n - 1)) : 0));
}

module.exports = { TRIM_MODES, offsetFor, throughParents, easePair, influenceOf, keysFor, animate, fade, blur, trim, valueAt, endOf, screenOrder, ORDERS, BOXED, SPREADS, hs, rankOf, startOffsets };
