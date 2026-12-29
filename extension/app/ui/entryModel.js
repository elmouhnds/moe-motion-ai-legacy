'use strict';
/**
 * Entry's model (v1.35, docs/features/ENTRY_COMPOSER.md): the page's settings, the Quick Animate runs they make, where the
 * preview's items sit, and the ready values of each move. No drawing and no host here: tested as plain maths.
 */
const PLAN = require('../../features/quick/animatePlan');

const KEY = 'entry';
const MOVES = [
  { id: 'slide', label: 'Slide', icon: 'moveRL', amount: { label: 'Distance', unit: 'px', min: 0, max: 2000, step: 10, def: 0, zero: 'off-screen' } },
  { id: 'rise', label: 'Rise', icon: 'moveBT', amount: { label: 'Distance', unit: 'px', min: 10, max: 1000, step: 5, def: 120 }, fade: true },
  { id: 'fade', label: 'Fade', icon: 'fadeIn', amount: null },
  { id: 'pop', label: 'Pop', icon: 'scaleUp', amount: { label: 'From', unit: '%', min: 0, max: 95, step: 5, def: 0, zero: 'nothing' }, over: true },
  { id: 'zoom', label: 'Zoom', icon: 'zoom', amount: { label: 'From', unit: '%', min: 105, max: 400, step: 5, def: 130 }, fade: true },
  { id: 'spin', label: 'Spin', icon: 'spin', amount: { label: 'Turn', unit: '°', min: 5, max: 1080, step: 5, def: 180 }, fade: true }
];
const SIDES = [['R', 'Right', 'moveRL'], ['L', 'Left', 'moveLR'], ['T', 'Top', 'moveTB'], ['B', 'Bottom', 'moveBT']];
const LIVES = [['in', 'In'], ['out', 'Out'], ['both', 'In + Out']];
const FEELS = [['snappy', 'Snappy'], ['smooth', 'Smooth'], ['gentle', 'Gentle'], ['expo', 'Expo'], ['linear', 'Linear']];
const ORDERS = [['selection', 'Selection'], ['reverse', 'Reverse'], ['screen', 'Screen ↘'], ['screenRtl', 'Screen ↙'], ['center', 'Centre out'], ['edges', 'Edges in'], ['random', 'Random']];
const SPREADS = [['even', 'Even'], ['speedUp', 'Speeds up'], ['slowDown', 'Slows down']];
const DEFAULTS = { move: 'rise', side: 'R', life: 'in', duration: 0.6, delay: 0, hold: 1.5, feel: 'snappy', blur: 0, fade: null, over: null, amounts: {}, stagger: 0.08, order: 'selection', spread: 'even', seed: 1, take: null, cust: null, own: null };
const EDGES = [['R', 'right'], ['L', 'left'], ['T', 'top'], ['B', 'bottom']];

const moveOf = (st) => MOVES.find((m) => m.id === st.move) || MOVES[1];
/** The composer's settings (the user's, remembered in the shared data folder). */
function stateOf(app) {
  let saved = null;
  try { saved = app.services.store.get(KEY, null); } catch (_) { saved = null; }
  return Object.assign({}, DEFAULTS, saved || {}, { amounts: Object.assign({}, (saved && saved.amounts) || {}) });
}
function setSt(app, patch) {
  const cur = stateOf(app);
  try { app.services.store.set(KEY, Object.assign(cur, patch)); } catch (_) { /* preview without a store */ }
  app.render();
}
/** Your own feel: the influences [out, in] in %, or an easy start. */
const ownFeel = (st) => (Array.isArray(st.cust) ? st.cust : [33, 70]);
/** The influences of the feel now (a named one or yours); null = linear. */
const feelOf = (st) => { const [o, i] = ownFeel(st); return PLAN.influenceOf(st.feel, { easeOut: o, easeIn: i }); };
const amountOf = (st, m) => (m.amount ? (st.amounts[m.id] !== undefined ? st.amounts[m.id] : m.amount.def) : 0);
const fadeOn = (st, m) => m.id !== 'fade' && (st.fade === null ? !!m.fade : !!st.fade);
const overOn = (st, m) => m.id !== 'fade' && (st.over === null ? !!m.over : !!st.over);

/**
 * The Quick Animate runs this composer makes (pure, tested): one for In or Out, two for In + Out (the exit starts a
 * Hold after the entrance ends, on the same cascade). n = selected layers; at = the comp time an Update keeps.
 */
function runs(st, n, at) {
  const m = moveOf(st);
  const kind = m.id === 'slide' ? (SIDES.find(([s]) => s === st.side) || SIDES[0])[2] : m.id === 'rise' ? 'moveBT' : m.id === 'fade' ? 'fade' : m.id === 'spin' ? 'spin' : 'scale';
  const many = n > 1;
  const base = {
    kind, duration: st.duration, ease: st.feel, fade: fadeOn(st, m), blur: Number(st.blur) || 0,
    distance: /^move/.test(kind) ? amountOf(st, m) : 0,
    away: kind === 'scale' ? amountOf(st, m) : 0, angle: kind === 'spin' ? amountOf(st, m) : 180,
    stagger: many ? st.stagger : 0, order: st.order, spread: st.spread, seed: st.seed
  };
  if (st.feel === 'custom') { const [o, i] = ownFeel(st); base.easeOut = o; base.easeIn = i; }
  if (at !== undefined) base.at = at;
  const label = `${m.label}${m.id === 'slide' ? ` from ${(SIDES.find(([s]) => s === st.side) || SIDES[0])[1].toLowerCase()}` : ''}`;
  const one = (dir, delay) => ({ id: dir, label: `${label} ${dir === 'in' ? 'In' : 'Out'}`, tool: 'quick.animate', args: Object.assign({}, base, { dir, delay, overshoot: dir === 'in' && overOn(st, m) }) });
  // v1.7 (the owner): starts at the playhead — no Delay on the page; In + Out's exit is the only delayed run
  if (st.life === 'out') return [one('out', 0)];
  if (st.life === 'both') return [one('in', 0), one('out', Math.round((st.duration + st.hold) * 1000) / 1000)];
  return [one('in', 0)];
}

/** When everything is in / done (seconds after the playhead) — the readout and the stage's loop. */
function span(st, n) {
  const rs = runs(st, n), last = rs[rs.length - 1].args;
  return last.delay + (n > 1 ? st.stagger * (n - 1) : 0) + st.duration;
}

/* ---------- the stage: the real plan, played ---------- */
/** Where the preview's items sit (comp units): rows of cards, like a UI or a title stack. */
function layoutItems(n, comp) {
  const cols = n <= 3 ? 1 : n <= 6 ? 2 : 3;
  const rows = Math.ceil(n / cols);
  const cw = comp.width * (cols === 1 ? 0.46 : 0.62 / cols), ch = Math.min(comp.height * 0.6 / rows, comp.height * 0.16);
  const gx = comp.width * 0.04, gy = ch * 0.45;
  const totW = cols * cw + (cols - 1) * gx, totH = rows * ch + (rows - 1) * gy;
  const x0 = (comp.width - totW) / 2, y0 = (comp.height - totH) / 2;
  return Array.from({ length: n }, (_, i) => { const c = i % cols, r = Math.floor(i / cols); const x = x0 + c * (cw + gx), y = y0 + r * (ch + gy); return [x, y, x + cw, y + ch]; });
}

/** The props of one item at local time t of one run (animatePlan — the tool's own keys). */
function itemAt(args, box, comp, t) {
  const pose = { position: [0, 0], opacity: 100, scale: [100, 100], rotation: 0 };
  if (/^move/.test(args.kind)) pose.offset = PLAN.offsetFor(args.kind, args.dir, args.distance, box, comp.width, comp.height);
  const main = PLAN.animate(args, pose), fd = PLAN.fade(args, pose), bl = PLAN.blur(args);
  const v = { dx: 0, dy: 0, o: 100, s: 1, r: 0, b: 0 };
  const at = (keys) => PLAN.valueAt(keys, t);
  if (main.prop === 'position') { const p = at(main.keys); v.dx = p[0]; v.dy = p[1]; }
  if (main.prop === 'opacity') v.o = at(main.keys);
  if (main.prop === 'scale') v.s = at(main.keys)[0] / 100;
  if (main.prop === 'rotation') v.r = at(main.keys);
  if (fd) v.o = at(fd.keys);
  if (bl) v.b = at(bl.keys);
  return v;
}

/* ---------- ready values (v1.35): made for the move, the number of layers, the comp and its frame rate ---------- */
const TAKES = {
  slide: [['glide', 'Glide', { d: 0.9, feel: 'smooth', amt: 0.16, k: 0.1, fade: true }], ['snap', 'Snap', { d: 0.55, feel: 'expo', amt: 0, k: 0.1 }], ['whip', 'Whip', { d: 0.35, feel: 'snappy', amt: 0, blur: 24, k: 0.12 }]],
  rise: [['soft', 'Soft', { d: 0.9, feel: 'gentle', amt: 0.035, blur: 10, k: 0.09 }], ['crisp', 'Crisp', { d: 0.55, feel: 'snappy', amt: 0.075, k: 0.11 }], ['big', 'Big', { d: 0.9, feel: 'expo', amt: 0.26, k: 0.09 }]],
  fade: [['quick', 'Quick', { d: 0.3, feel: 'smooth', k: 0.14 }], ['slow', 'Slow', { d: 1, feel: 'smooth', k: 0.12 }], ['dream', 'Dream', { d: 1.3, feel: 'gentle', blur: 30, k: 0.12 }]],
  pop: [['tap', 'Tap', { d: 0.3, feel: 'snappy', amt: 85, fade: true, k: 0.12 }], ['bounce', 'Bounce', { d: 0.5, feel: 'snappy', amt: 0, over: true, k: 0.12 }], ['grow', 'Grow', { d: 0.9, feel: 'expo', amt: 0, k: 0.09 }]],
  zoom: [['settle', 'Settle', { d: 1.1, feel: 'expo', amt: 110, k: 0.08 }], ['punch', 'Punch', { d: 0.45, feel: 'snappy', amt: 160, k: 0.11 }], ['crash', 'Crash', { d: 0.55, feel: 'expo', amt: 300, blur: 20, k: 0.1 }]],
  spin: [['tilt', 'Tilt', { d: 0.55, feel: 'snappy', amt: 15, k: 0.11 }], ['turn', 'Turn', { d: 0.7, feel: 'snappy', amt: 90, k: 0.1 }], ['whirl', 'Whirl', { d: 1, feel: 'expo', amt: 360, k: 0.09 }]]
};
const r2 = (v) => Math.round(v * 100) / 100;
/** One ready take as the composer's own settings (d in seconds on whole frames, a distance as a share of the comp).
    The whole cascade stays under 0.9 s however many layers are picked. → { patch, amt } */
function takeOf(move, id, n, comp) {
  const list = TAKES[move] || TAKES.rise, row = list.find((x) => x[0] === id) || list[1], t = row[2];
  const fps = comp.frameRate || 25, fr = (s) => r2(Math.max(1, Math.round(s * fps)) / fps);
  const px = move === 'slide' ? comp.width : comp.height;
  const amt = t.amt === undefined ? undefined : move === 'slide' || move === 'rise' ? (t.amt ? Math.max(10, Math.min(1000, Math.round((t.amt * px) / 10) * 10)) : 0) : t.amt;
  const d = Math.max(0.1, fr(t.d));
  return { patch: { duration: d, feel: t.feel, blur: t.blur || 0, fade: t.fade === undefined ? null : t.fade, over: !!t.over, take: row[0], stagger: n > 1 ? fr(Math.min(Math.max(0.04, d * t.k * 1.2), 0.9 / (n - 1))) : DEFAULTS.stagger }, amt };
}
/** The settings with a take in them (its amount goes to that move's own number). */
const withTake = (st, move, id, n, comp) => { const q = takeOf(move, id, n, comp); return Object.assign({ move }, q.patch, { amounts: Object.assign({}, st.amounts, q.amt === undefined ? {} : { [move]: q.amt }) }); };
const MEM = ['duration', 'feel', 'cust', 'blur', 'fade', 'over', 'stagger', 'take'];
/** Picking a move brings its own values: the ones you left on it, or its middle take. */
function moveTo(st, id, n, comp) {
  if (id === st.move) return {};
  const own = Object.assign({}, st.own || {});
  own[st.move] = MEM.reduce((o, k) => { o[k] = st[k] === undefined ? null : st[k]; return o; }, {});
  if (own[id]) return Object.assign({ move: id, own }, own[id]);
  return Object.assign(withTake(st, id, null, n, comp), { own });
}
/** Is this take what the page holds now? */
function isTake(st, id, n, comp) {
  const q = withTake(st, st.move, id, n, comp), next = Object.assign({}, st, q), m = moveOf(st);
  return JSON.stringify(runs(next, n)) === JSON.stringify(runs(st, n)) && amountOf(next, m) === amountOf(st, m);
}
/** The values made for this move here (the dots on the sliders, the dot on the feel, a double-click's reset). */
function madeFor(st, n, comp) {
  const q = takeOf(st.move, st.take, n, comp), m = moveOf(st);
  return Object.assign({ amount: q.amt === undefined ? (m.amount ? m.amount.def : 0) : q.amt }, q.patch);
}

module.exports = { KEY, MOVES, SIDES, EDGES, LIVES, FEELS, ORDERS, SPREADS, DEFAULTS, TAKES, moveOf, stateOf, setSt, amountOf, fadeOn, overOn, ownFeel, feelOf, runs, span, layoutItems, itemAt, takeOf, withTake, moveTo, isTake, madeFor };
