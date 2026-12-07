'use strict';
/**
 * Entry composer (v1.3, docs/features/ENTRY_COMPOSER.md — the owner: "an Entry page with a preview and control of the
 * entrance: duration, value, cascade, stagger… be creative and smart"). One instrument, so one composer
 * (LOOK_AND_FEEL.md): a live stage of the real result, the main choices always visible, nothing twice.
 *
 * It is NOT a second engine: everything it does is Quick Animate's own args (features/quick/tools.js `quick.animate`)
 * — the stage plays the keys animatePlan builds for those args (animate / fade / blur + rankOf / startOffsets), the
 * same maths the tool writes, and Apply runs the tool through the executor (two runs for In + Out, one batch, one
 * Ctrl+Z each — ONE_UNDO.md).
 *
 *   Move     Slide (from a side) · Rise · Fade · Pop · Zoom · Spin — each remembers its own Amount
 *   Life     In · Out · In + Out (the exit after a Hold, on the same cascade)
 *   Timing   Duration · Delay (after the playhead) · Hold (In + Out)
 *   Shape    Amount (Distance / From / Turn — the one number the move has) · Blur · + Fade · Overshoot · Feel (ease)
 *   Cascade  Stagger · Order (selection, reverse, screen ↘ ↙, centre out, edges in, random + shuffle) · Spread
 *            (even, speeds up, slows down) — the stage's items show it (v1.8: no layer bars)
 */
const { h, icon } = require('./dom');
const W = require('./widgets');
const A = require('./actions');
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
const DEFAULTS = { move: 'rise', side: 'R', life: 'in', duration: 0.6, delay: 0, hold: 1.5, feel: 'snappy', blur: 0, fade: null, over: null, amounts: {}, stagger: 0.08, order: 'selection', spread: 'even', seed: 1 };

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
const amountOf = (st, m) => (m.amount ? (st.amounts[m.id] !== undefined ? st.amounts[m.id] : m.amount.def) : 0);
const fadeOn = (st, m) => m.id !== 'fade' && (st.fade === null ? !!m.fade : !!st.fade);
const overOn = (st, m) => m.id !== 'fade' && (st.over === null ? !!m.over : !!st.over);

/**
 * The Quick Animate runs this composer makes (pure, tested): one for In or Out, two for In + Out (the exit starts a
 * Hold after the entrance ends, on the same cascade). n = selected layers.
 */
function runs(st, n) {
  const m = moveOf(st);
  const kind = m.id === 'slide' ? (SIDES.find(([s]) => s === st.side) || SIDES[0])[2] : m.id === 'rise' ? 'moveBT' : m.id === 'fade' ? 'fade' : m.id === 'spin' ? 'spin' : 'scale';
  const many = n > 1;
  const base = {
    kind, duration: st.duration, ease: st.feel, fade: fadeOn(st, m), blur: Number(st.blur) || 0,
    distance: /^move/.test(kind) ? amountOf(st, m) : 0,
    away: kind === 'scale' ? amountOf(st, m) : 0, angle: kind === 'spin' ? amountOf(st, m) : 180,
    stagger: many ? st.stagger : 0, order: st.order, spread: st.spread, seed: st.seed
  };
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

function drawStage(cv, st, n, comp, text, now) {
  const { c, W: Wd, H: Hd } = W.prep(cv);
  const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
  const acc = css('--accent', '#8052ff'), ink = css('--text', '#fff'), dim = css('--text-3', '#999'), line = css('--line', 'rgba(255,255,255,.1)'), sunk = css('--bg-sunken', '#000');
  const N = Math.max(1, n);
  const rs = runs(st, N);
  const boxes = layoutItems(N, comp);
  const rank = PLAN.rankOf(N, N > 1 ? st.order : 'selection', boxes, st.seed);
  const starts = rs.map((r) => PLAN.startOffsets(rank, r.args));
  const total = span(st, N), loop = total + 0.9;
  // still frame (Reduced motion, first paint): everything in place for In / In + Out, the start pose for Out
  const t = now === null ? (st.life === 'out' ? 0 : (rs[0].args.delay + (N > 1 ? st.stagger * (N - 1) : 0) + st.duration)) : ((now / 1000) % loop);
  // frame: the comp, scaled into the top part; a timeline strip under it
  // v1.8 (the owner): no layer bars under the stage — the stagger shows in the items themselves
  const stageH = Hd;
  const k = Math.min((Wd - 12) / comp.width, (stageH - 12) / comp.height);
  const fx = (Wd - comp.width * k) / 2, fy = (stageH - comp.height * k) / 2;
  c.save();
  c.fillStyle = sunk; c.strokeStyle = line; c.lineWidth = 1;
  c.beginPath(); c.rect(fx, fy, comp.width * k, comp.height * k); c.fill(); c.stroke(); c.clip();
  for (let i = 0; i < N; i++) {
    const b = boxes[i];
    // which run this item is in at t: the last one that has started (Out after In)
    let v = null;
    for (let r = rs.length - 1; r >= 0; r--) { if (r === 0 || t >= starts[r][i]) { v = itemAt(rs[r].args, b, comp, t - starts[r][i]); break; } }
    const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, w = b[2] - b[0], hh = b[3] - b[1];
    c.save();
    c.globalAlpha = Math.max(0, Math.min(1, v.o / 100));
    if (v.b > 0.2) c.filter = `blur(${(v.b * k).toFixed(1)}px)`;
    c.translate(fx + (cx + v.dx) * k, fy + (cy + v.dy) * k);
    c.rotate((v.r * Math.PI) / 180);
    c.scale(v.s, v.s);
    if (text) {
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `700 ${Math.max(8, hh * k * 0.62)}px ${css('--display', 'sans-serif')}`;
      c.fillText(text, 0, 0, w * k);
    } else {
      const rw = w * k, rh = hh * k, rr = Math.min(8, rh / 3);
      c.fillStyle = i === 0 ? acc : css('--bg-elev', '#2a2a2a');
      c.beginPath(); c.moveTo(-rw / 2 + rr, -rh / 2); c.arcTo(rw / 2, -rh / 2, rw / 2, rh / 2, rr); c.arcTo(rw / 2, rh / 2, -rw / 2, rh / 2, rr); c.arcTo(-rw / 2, rh / 2, -rw / 2, -rh / 2, rr); c.arcTo(-rw / 2, -rh / 2, rw / 2, -rh / 2, rr); c.fill();
      c.fillStyle = i === 0 ? css('--accent-ink', '#fff') : dim;
      c.globalAlpha *= 0.8;
      c.fillRect(-rw / 2 + rh * 0.35, -rh * 0.12, rw * 0.45, rh * 0.24);
    }
    c.restore();
  }
  c.restore();
}

/* ---------- v1.9: the Instrument (the owner chose direction A of three) ----------
 * Each control sits where the hand already is, and takes no room of its own when it can live on something else:
 *   the STAGE carries In · Out · In + Out (its top corner) and, for a slide, the four sides as arrows on its edges —
 *     you point at the edge it comes from; its caption carries + Fade and Overshoot as two small lights
 *   the MOVES are six tiles whose picture is the move itself (a small square doing it, under the mouse)
 *   the NUMBERS are one deck of small dials (Duration · Stagger · Hold · the move's number · Blur) — only the ones this
 *     choice uses (Controls on demand): Stagger with 2+ layers, Hold with In + Out, no Distance for a fade
 *   the FEEL is one drawing of the five curves, the picked one lit, its names under it
 *   the CASCADE (2+ layers) is one row: the orders as pictures, the spreads as pictures; Random clicked again reshuffles
 */
const EDGES = [['R', 'right'], ['L', 'left'], ['T', 'top'], ['B', 'bottom']];

function stage(app, st, n, s, m) {
  const comp = s.ctx && s.ctx.comp && s.ctx.comp.width ? { width: s.ctx.comp.width, height: s.ctx.comp.height } : { width: 1920, height: 1080 };
  const layers = (s.ctx && s.ctx.layers) || [];
  const textOnly = layers.length > 0 && layers.every((l) => l.type === 'text');
  // v0.75 rule: a text preview plays "MOE Motion" (Arabic text selected: "مو موشن")
  const text = textOnly ? (layers.some((l) => /[؀-ۿ]/.test(l.text || l.name || '')) ? 'مو موشن' : 'MOE Motion') : null;
  const N = Math.max(1, Math.min(n || 4, 12));
  const sig = JSON.stringify([st.move, st.side, st.life, st.duration, st.delay, st.hold, st.feel, st.blur, st.fade, st.over, st.amounts, st.stagger, st.order, st.spread, st.seed, N, comp.width, comp.height, text]);
  // the stage takes the comp's own shape (a 9:16 comp is a tall stage, capped in CSS) — no dead bands around the frame
  const cv = h('canvas', { class: 'en-canvas', 'data-key': `en-canvas|${sig}`, 'aria-label': 'Preview of the entrance', style: { aspectRatio: `${comp.width} / ${comp.height}` } });
  W.animated(cv, (now) => drawStage(cv, st, N, comp, text, now));
  const life = h('div', { class: 'en-life', role: 'radiogroup', 'aria-label': 'In or out', 'data-key': 'en-life' }, LIVES.map(([id, label]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(st.life === id), 'data-key': `en-life-${id}`,
    'aria-label': label, title: id === 'both' ? 'In + Out: comes in, holds, goes out — on the same cascade' : id === 'in' ? 'In: the entrance' : 'Out: the exit', onclick: () => setSt(app, { life: id }) }, id === 'both' ? 'In+Out' : label)));
  // a slide's side: an arrow on each edge of the frame, pointing the way the layer travels
  const edges = m.id === 'slide' ? EDGES.map(([id, name]) => h('button', {
    class: `en-edge e-${id}`, role: 'radio', 'aria-checked': String(st.side === id), 'data-key': `en-edge-${id}`, 'aria-label': `From the ${name}`, title: `Comes from the ${name}`,
    onclick: () => setSt(app, { side: id }) }, icon('chev', 'sm'))) : [];
  const fade = fadeOn(st, m), over = overOn(st, m) && st.life !== 'out';
  const led = (key, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': `en-led-${key}`, disabled: !!why, title: why || title, onclick: tap }, label);
  const side = m.id === 'slide' ? ` from ${(EDGES.find(([id]) => id === st.side) || EDGES[0])[1]}` : '';
  return h('div', { class: 'cc-sq en-stage', 'data-key': 'en-stage' },
    h('div', { class: 'en-frame', 'data-key': 'en-frame' }, cv, life, edges),
    h('div', { class: 'en-stage-cap', 'data-key': 'en-cap' },
      h('span', { class: 'en-cap-t', title: `${runs(st, N).map((r) => r.label).join(' → ')} · ${n > 1 ? `${n} layers` : n === 1 ? '1 layer' : 'a preview of 4 layers'} · from the playhead` },
        h('b', {}, `${m.label}${side}`), h('span', {}, `${(LIVES.find(([id]) => id === st.life) || LIVES[0])[1]} · ${span(st, N).toFixed(2)} s`)),
      h('span', { class: 'en-leds', 'data-key': 'en-leds' }, led('fade', '+ Fade', fade, () => setSt(app, { fade: !fade }), 'Opacity on the same timing', m.id === 'fade' ? 'It is a fade already' : null),
      led('over', 'Overshoot', over, () => setSt(app, { over: !overOn(st, m) }), 'Goes a little past and settles (the entrance only)', m.id === 'fade' ? 'A fade has nothing to overshoot' : st.life === 'out' ? 'Overshoot is for entrances' : null))));
}

/** The move's picture: a small square doing it (plays under the mouse — Calm). */
const glyph = (id) => h('span', { class: `en-gl en-gl-${id}`, 'aria-hidden': 'true' }, h('i', {}));

/** The five curves in one drawing — the picked one lit (zoom/math EASES: the same influences the tool writes). */
function feelPic(cur) {
  const { EASES } = require('../../features/zoom/math');
  const Wd = 300, Hd = 44, P = 5;
  const X = (v) => (P + v * (Wd - 2 * P)).toFixed(1), Y = (v) => (Hd - P - v * (Hd - 2 * P)).toFixed(1);
  const path = (name) => { const e = EASES[name]; const x1 = e ? e.out / 100 : 0.33, x2 = e ? 1 - e.in / 100 : 0.67, y1 = e ? 0 : 0.33, y2 = e ? 1 : 0.67; return `M${X(0)} ${Y(0)} C ${X(x1)} ${Y(y1)}, ${X(x2)} ${Y(y2)}, ${X(1)} ${Y(1)}`; };
  const body = FEELS.filter(([id]) => id !== cur).map(([id]) => `<path d="${path(id)}" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('')
    + `<path d="${path(cur)}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  return h('span', { class: 'en-curve', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${Wd} ${Hd}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${body}</svg>` });
}

function render(app, s) {
  const X = require('./ccControls');
  const { EASES } = require('../../features/zoom/math');
  const st = stateOf(app);
  const n = ((s.ctx && s.ctx.layers) || []).length;
  const kind = A.profile(s.ctx);
  const m = moveOf(st);
  const am = m.amount;
  const amount = amountOf(st, m);
  const many = n > 1;
  const dial = (key, o) => X.knob(key, Object.assign({ mini: true }, o));

  const moves = X.strip('mv', MOVES.map((x) => [x.id, x.label, glyph(x.id)]), m.id, (v) => setSt(app, { move: v, fade: null, over: null }), { label: 'Move', cls: 'en-moves' });

  const knobs = [
    dial('en-dur', { label: 'Duration', unit: 's', value: st.duration, min: 0.1, max: 4, step: 0.05, reset: DEFAULTS.duration, title: 'How long each layer takes\nDrag up / down · double-click: 0.6 s · Shift: bigger steps · Ctrl: fine', commit: (v) => setSt(app, { duration: v }) }),
    many ? dial('en-stag', { label: 'Stagger', unit: 's', value: st.stagger, min: 0, max: 1, step: 0.01, reset: DEFAULTS.stagger, title: `Time between one layer and the next (${n} layers)\nDrag up / down · double-click: 0.08 s`, commit: (v) => setSt(app, { stagger: v }) }) : null,
    st.life === 'both' ? dial('en-hold', { label: 'Hold', unit: 's', value: st.hold, min: 0, max: 20, step: 0.1, reset: DEFAULTS.hold, title: 'How long it stays before it leaves\nDrag up / down · double-click: 1.5 s', commit: (v) => setSt(app, { hold: v }) }) : null,
    am ? dial('en-amt', { label: am.label, unit: am.unit, value: amount, min: am.min, max: am.max, step: am.step, reset: am.def, sub: am.zero && amount === 0 ? am.zero : null, title: `${am.label} of the ${m.label.toLowerCase()}${am.zero ? ` · 0 = ${am.zero}` : ''}\nDrag up / down · double-click: ${am.def}${am.unit}`, commit: (v) => setSt(app, { amounts: Object.assign({}, st.amounts, { [m.id]: v }) }) }) : null,
    dial('en-blur', { label: 'Blur', unit: 'px', value: st.blur, min: 0, max: 120, step: 1, reset: 0, sub: st.blur ? null : 'off', title: 'Comes in sharp from this blur (a MOE Blur effect) · 0 = off\nDrag up / down · double-click: off', commit: (v) => setSt(app, { blur: v }) })
  ].filter(Boolean);
  const deck = h('div', { class: 'en-deck', 'data-key': 'en-deck', role: 'group', 'aria-label': 'Timing and amounts', style: { '--n': String(knobs.length) } }, knobs);

  const e = EASES[st.feel];
  const feel = h('div', { class: 'en-feel', 'data-key': 'en-feel', role: 'group', 'aria-label': 'Feel' },
    h('div', { class: 'en-feel-pic', title: e ? `Ease out ${e.out}% · in ${e.in}%` : 'Linear' }, feelPic(st.feel), h('span', { class: 'en-feel-v' }, e ? `${e.out}% · ${e.in}%` : 'linear')),
    X.strip('feel', FEELS.map(([id, label]) => [id, label, null]), st.feel, (v) => setSt(app, { feel: v }), { label: 'Feel', cls: 'en-feel-names' }));

  const orderName = (ORDERS.find(([id]) => id === st.order) || ORDERS[0])[1];
  const cascade = many ? h('div', { class: 'en-casc', 'data-key': 'en-cascade', role: 'group', 'aria-label': 'Cascade' },
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Order ', h('b', {}, orderName)),
      // a cell is ~40 px in a 320 px panel: "Selection" says itself as "Picked" there (its full name in the header and tooltip)
      X.strip('order', ORDERS.map(([id, label]) => [id, id === 'selection' ? 'Picked' : label, X.orderPic(id, st.seed)]), st.order,
        (v) => setSt(app, v === 'random' && st.order === 'random' ? { seed: (st.seed % 999) + 1 } : { order: v }),
        { label: 'Order', titleOf: (id, name) => (id === 'random' ? 'Random — click again for another order' : id === 'selection' ? 'Selection — the order you picked the layers in' : name) })),
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Spread ', h('b', {}, (SPREADS.find(([id]) => id === st.spread) || SPREADS[0])[1])),
      X.strip('spread', SPREADS.map(([id, label]) => [id, label, X.spreadPic(id)]), st.spread, (v) => setSt(app, { spread: v }), { label: 'Spread' }))) : null;

  // v1.9 (the owner's comments on the preview): the moves stand as a column beside the stage; the cascade — how each
  // layer appears — takes their place under it, bigger, every order and spread with its picture and its name
  return h('div', { class: 'en en19', 'data-key': 'en' },
    h('div', { class: 'en-l', 'data-key': 'en-l' },
      h('div', { class: 'en-top', 'data-key': 'en-top' }, stage(app, st, n, s, m), moves),
      kind === 'text' ? h('button', { class: 'en-hint', 'data-key': 'en-hint-text', title: 'Text presets animate the words or lines of the text itself (Arabic-safe)', onclick: () => app.go('cc-text') }, icon('type', 'sm'), h('span', {}, 'Animate the words instead → Text'), icon('chev', 'xs')) : null,
      cascade),
    h('div', { class: 'en-r', 'data-key': 'en-r' }, deck, feel));
}

/* ---------- the bar: what it will do, and Apply ---------- */
/** v1.9: the move and its life in a few words ("Slide from right · In + Out") — the runs' full names are the Apply tooltip. */
const short = (st) => { const m = moveOf(st); return `${m.label}${m.id === 'slide' ? ` from ${(EDGES.find(([id]) => id === st.side) || EDGES[0])[1]}` : ''} · ${(LIVES.find(([id]) => id === st.life) || LIVES[0])[1]}`; };
const fullArgs = (app, r) => { const tool = app.services.registry.get(r.tool); return Object.assign(require('../../core/schema').defaults((tool && tool.params) || {}), r.args); };

function bar(app, s) {
  const st = stateOf(app);
  const n = ((s.ctx && s.ctx.layers) || []).length;
  const rs = runs(st, n);
  const lib = require('./studio/library');
  const rd = lib.readiness(app, { id: 'entry', label: rs[0].label, tool: rs[0].tool, args: fullArgs(app, rs[0]) });
  let line = rd.ok ? null : rd.hint;
  if (!line && s.ctx) {
    try { const tool = app.services.registry.get(rs[0].tool); const c = require('../../core/toolcard').card(tool, fullArgs(app, rs[0]), s.ctx, app.services); line = (c.warnings && c.warnings[0]) || (c.target ? `on ${c.target}` : null); } catch (_) { line = null; }
  }
  return h('div', { class: `cc-mix cc-pick ${rd.ok ? '' : 'blocked'}`, 'data-key': 'en-bar', role: 'region', 'aria-label': 'Entry' },
    h('div', { class: 'cc-mix-row' },
      h('span', { class: 'cc-mix-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'cc-mix-t', title: line || '' }, h('b', {}, short(st)), line ? ` · ${line}` : ''),
      h('button', { class: 'btn primary cc-apply', 'data-key': 'en-apply', disabled: !!(!rd.ok || s.running), title: rd.ok ? `${rs.map((r) => r.label).join(' → ')} (Enter)` : rd.hint, onclick: () => apply(app) }, icon('play', 'sm'), 'Apply')));
}

/** Apply: Quick Animate once (or twice for In + Out, in one batch); stops at the first that does not succeed, said. */
async function apply(app) {
  const s = app.state.get();
  if (s.running) return null;
  const rs = runs(stateOf(app), ((s.ctx && s.ctx.layers) || []).length);
  const done = [];
  const go = async () => {
    for (const r of rs) {
      const res = await app.runTool(r.tool, fullArgs(app, r), { label: r.label });
      const ok = res && (res.status === 'success' || res.status === 'partial');
      if (!ok) { app.toast(`${r.label}: ${res ? (res.errors || res.reasons || [res.status]).join(' · ') : 'not run'}${done.length ? ` — done before it: ${done.join(', ')} (Ctrl+Z undoes it)` : ''}`, 6000, 'err'); return false; }
      done.push(r.label);
    }
    return true;
  };
  const ex = app.services.executor;
  const ok = ex && ex.batch && rs.length > 1 ? await ex.batch(`MOE: ${rs.map((r) => r.label).join(' + ')}`, go) : await go();
  if (ok) app.toast(done.join(' · '), 2600, 'ok');
  return ok;
}

module.exports = { render, bar, apply, runs, span, stateOf, layoutItems, itemAt, feelPic, MOVES, SIDES, EDGES, LIVES, FEELS, ORDERS, SPREADS, DEFAULTS, KEY };
