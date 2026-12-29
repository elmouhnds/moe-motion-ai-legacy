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
 * v1.35 (the owner approved it from live previews): the settings and ready values are entryModel.js, the stage and the feel's
 * curve entryStage.js, the pictures entryPics.js, the bar that knows what is on the layers entryBar.js; this file is the page.
 *
 *   Move     Slide (from a side) · Rise · Fade · Pop · Zoom · Spin — each remembers its own Amount
 *   Life     In · Out · In + Out (the exit after a Hold, on the same cascade)
 *   Timing   Duration · Delay (after the playhead) · Hold (In + Out)
 *   Shape    Amount (Distance / From / Turn — the one number the move has) · Blur · + Fade · Overshoot · Feel (ease)
 *   Cascade  Stagger · Order (selection, reverse, screen ↘ ↙, centre out, edges in, random + shuffle) · Spread
 *            (even, speeds up, slows down) — the stage's items show it (v1.8: no layer bars)
 */
const { h, icon } = require('./dom');
const A = require('./actions');
const X = require('./ccControls');
const M = require('./entryModel');
const P = require('./entryPics');
const G = require('./entryStage');
const B = require('./entryBar');
const PLAN = require('../../features/quick/animatePlan');

/** The five curves in one drawing — the picked one lit (the Counter shows it: views/counter.js). */
function feelPic(cur) {
  const { EASES } = require('../../features/zoom/math');
  const Wd = 300, Hd = 44, P0 = 5;
  const X0 = (v) => (P0 + v * (Wd - 2 * P0)).toFixed(1), Y0 = (v) => (Hd - P0 - v * (Hd - 2 * P0)).toFixed(1);
  const path = (name) => { const e = EASES[name]; const x1 = e ? e.out / 100 : 0.33, x2 = e ? 1 - e.in / 100 : 0.67, y1 = e ? 0 : 0.33, y2 = e ? 1 : 0.67; return `M${X0(0)} ${Y0(0)} C ${X0(x1)} ${Y0(y1)}, ${X0(x2)} ${Y0(y2)}, ${X0(1)} ${Y0(1)}`; };
  const body = M.FEELS.filter(([id]) => id !== cur).map(([id]) => `<path d="${path(id)}" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="1.5" vector-effect="non-scaling-stroke"/>`).join('')
    + `<path d="${path(cur)}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  return h('span', { class: 'en-curve', 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${Wd} ${Hd}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">${body}</svg>` });
}

/** What the page is about: the layers, the comp, and what the stage writes on its items. */
function subject(app, s) {
  const st = M.stateOf(app), layers = (s.ctx && s.ctx.layers) || [], n = layers.length, cp = (s.ctx && s.ctx.comp) || {};
  const comp = { width: cp.width || 1920, height: cp.height || 1080, frameRate: cp.frameRate || 25 }, N = Math.max(1, Math.min(n || 4, 12));
  // v0.75 rule: a text preview plays "MOE Motion" (Arabic text selected: "مو موشن"), never the user's long text
  const text = n > 0 && layers.every((l) => l.type === 'text') ? (layers.some((l) => /[\u0600-\u06ff]/.test(l.text || l.name || '')) ? 'مو موشن' : 'MOE Motion') : null;
  return { app, st, n, N, comp, text, names: Array.from({ length: N }, (_, i) => String((layers[i] && layers[i].name) || `Layer ${i + 1}`)), sig: JSON.stringify([st, N, comp, text]) };
}

function stage(app, C, set, tryAttrs) {
  const { st, n, N, comp } = C, m = M.moveOf(st), [cls, a, b] = G.badge();
  const fade = M.fadeOn(st, m), over = M.overOn(st, m) && st.life !== 'out';
  // the stage takes the comp's own shape (a 9:16 comp is a tall stage, capped in CSS)
  const cv = h('canvas', { class: 'en-canvas', 'data-key': 'en-canvas', 'aria-label': 'Preview of the entrance. Drag a layer from where it should come from', title: 'Drag a layer from where it should come from · click plays it', onpointerdown: (e) => G.grab(app, e) });
  const life = h('div', { class: 'en-life', role: 'radiogroup', 'aria-label': 'In or out', 'data-key': 'en-life' }, M.LIVES.map(([id, label]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(st.life === id), 'data-key': `en-life-${id}`,
    'aria-label': label, title: id === 'both' ? 'In + Out: comes in, holds, goes out — on the same cascade' : id === 'in' ? 'In: the entrance' : 'Out: the exit', onclick: () => set({ life: id }) }, id === 'both' ? 'In+Out' : label)));
  // a slide's side: an arrow on each edge of the frame, pointing the way the layer travels
  const edges = m.id === 'slide' ? M.EDGES.map(([id, name]) => h('button', Object.assign({
    class: `en-edge e-${id}`, role: 'radio', 'aria-checked': String(st.side === id), 'data-key': `en-edge-${id}`, 'aria-label': `From the ${name}`, title: `Comes from the ${name}`,
    onclick: () => set({ side: id }, `From ${name}`) }, st.side === id ? {} : tryAttrs(`From ${name}`, () => ({ side: id }))), icon('chev', 'sm'))) : [];
  const led = (key, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': `en-led-${key}`, disabled: !!why, title: why || title, onclick: tap }, label);
  return h('div', Object.assign({ class: `cc-sq en-stage ${cls}`, 'data-key': 'en-stage' }, G.hover),
    h('div', { class: 'en-frame', 'data-key': 'en-frame', style: { aspectRatio: `${comp.width} / ${comp.height}` } }, cv, h('span', { class: 'en-badge', 'data-key': 'en-badge', role: 'status' }, h('i', {}, a), h('span', {}, b)), life, edges),
    h('div', { class: 'en-stage-cap', 'data-key': 'en-cap' },
      h('span', { class: 'en-cap-t', title: `${M.runs(st, N).map((r) => r.label).join(' → ')} · ${n > 1 ? `${n} layers` : n === 1 ? '1 layer' : 'a preview of 4 layers'} · from the playhead` },
        h('b', { 'data-key': 'en-name' }, G.nameOf(st)), h('span', { 'data-key': 'en-time' }, G.timeOf(st, N))),
      h('span', { class: 'en-leds', 'data-key': 'en-leds' }, led('fade', '+ Fade', fade, () => set({ fade: !fade }), 'Opacity on the same timing', m.id === 'fade' ? 'It is a fade already' : null),
        led('over', 'Overshoot', over, () => set({ over: !M.overOn(st, m) }), 'Goes a little past and settles (the entrance only)', m.id === 'fade' ? 'A fade has nothing to overshoot' : st.life === 'out' ? 'Overshoot is for entrances' : null))));
}

/** The three ready takes of the move: their name, their real spacing in time, their two numbers. */
function takes(app, C, set, tryAttrs) {
  const { st, n, comp } = C, m = M.moveOf(st), am = m.amount;
  return h('div', { class: 'en-takes', role: 'radiogroup', 'aria-label': 'Ready values', 'data-key': 'en-takes' }, M.TAKES[m.id].map(([id, name]) => {
    const patch = () => M.withTake(st, m.id, id, n, comp), q = patch(), on = M.isTake(st, id, n, comp), a = am ? q.amounts[m.id] : null;
    const amount = a === null ? '' : ` · ${m.id === 'slide' && !a ? 'off-screen' : `${am.unit === '%' ? 'from ' : ''}${a}${am.unit === 'px' ? ' px' : am.unit}`}`;
    return h('button', Object.assign({ class: 'ccx-cell en-take', role: 'radio', 'aria-checked': String(on), 'aria-label': name, 'data-key': `en-take-${m.id}-${id}`, title: `${name}: made for ${n > 1 ? `${n} layers` : 'one layer'} at ${comp.frameRate} fps · double-click applies it`,
      onclick: () => set(patch(), name), ondblclick: () => B.apply(app) }, on ? {} : tryAttrs(name, patch)),
    h('span', { class: 'ccx-cell-t' }, name), P.strobe(M.runs(Object.assign({}, st, q), n)[0].args), h('span', { class: 'en-take-s' }, `${q.duration} s${amount}`));
  }));
}

function render(app, s) {
  const C = subject(app, s), { st, n, comp } = C, m = M.moveOf(st), am = m.amount, amount = M.amountOf(st, m), many = n > 1, made = M.madeFor(st, n, comp);
  const set = (patch, name) => G.choose(app, patch, name);
  // rest the mouse on a choice and the stage plays it; leave and yours is back; choose it and it goes on
  const strip = (key, items, cur, patchOf, o) => X.strip(key, items, cur, (id) => set(patchOf(id), (items.find((x) => x[0] === id) || [])[1]), Object.assign({ attrs: (id, name) => (id === cur ? {} : G.tryOn(name, () => patchOf(id))) }, o));

  const moves = strip('mv', M.MOVES.map((x) => [x.id, x.label, P.movePic(x.id)]), m.id, (id) => M.moveTo(st, id, n, comp), { label: 'Move', cls: 'en-moves', titleOf: (id, name) => `${name}: comes with its own ready values, or the ones you left on it` });

  const secs = (v) => `${Math.round(v * comp.frameRate)} f`, num = (key, o) => X.slider(key, Object.assign({ fine: o.unit === 's' ? secs : () => '' }, o));
  const deck = h('div', { class: 'en-deck', 'data-key': 'en-deck', role: 'group', 'aria-label': 'Timing and amounts' }, [
    num('en-dur', { label: 'Duration', unit: 's', value: st.duration, min: 0.1, max: 4, step: 0.05, reset: made.duration, title: 'How long each layer takes', commit: (v) => M.setSt(app, { duration: v }) }),
    many ? num('en-stag', { label: 'Stagger', unit: 's', value: st.stagger, min: 0, max: 1, step: 0.01, reset: made.stagger, title: `Time between one layer and the next (${n} layers)`, commit: (v) => M.setSt(app, { stagger: v }) }) : null,
    st.life === 'both' ? num('en-hold', { label: 'Hold', unit: 's', value: st.hold, min: 0, max: 20, step: 0.1, reset: M.DEFAULTS.hold, title: 'How long it stays before it leaves', commit: (v) => M.setSt(app, { hold: v }) }) : null,
    am ? num('en-amt', { label: am.label, unit: am.unit, value: amount, min: am.min, max: am.max, step: am.step, reset: made.amount, note: am.zero && amount === 0 ? am.zero : null, title: `${am.label} of the ${m.label.toLowerCase()}${am.zero ? ` · 0 = ${am.zero}` : ''}`, commit: (v) => M.setSt(app, { amounts: Object.assign({}, st.amounts, { [m.id]: v }) }) }) : null,
    num('en-blur', { label: 'Blur', unit: 'px', value: st.blur, min: 0, max: 120, step: 1, reset: made.blur, note: st.blur ? null : 'off', title: 'Comes in sharp from this blur (a MOE Blur effect) · 0 = off', commit: (v) => M.setSt(app, { blur: v }) })
  ].filter(Boolean));

  const e = M.feelOf(st), own = M.ownFeel(st), mine = st.feel === 'custom' || !!st.cust;
  const feelCell = (id) => h('span', { class: 'en-fp' }, P.feelPic(PLAN.influenceOf(id, { easeOut: own[0], easeIn: own[1] })), id === made.feel ? h('i', { class: 'en-rec' }) : null);
  const feel = h('div', { class: 'en-feel', 'data-key': 'en-feel', role: 'group', 'aria-label': 'Feel' },
    h('canvas', { class: 'en-graph', 'data-key': 'en-graph', 'aria-label': `The feel: ${G.words(e)}. Drag a handle to make your own`, title: `${e ? `Ease out ${Math.round(e.out)}% · in ${Math.round(e.in)}%` : 'Linear'} · one dot = one frame · drag a handle to make your own`, onpointerdown: (ev) => G.pullFeel(app, ev) }),
    strip('feel', M.FEELS.concat(mine ? [['custom', 'Mine']] : []).map(([id, label]) => [id, label, feelCell(id)]), st.feel, (id) => ({ feel: id }), { label: 'Feel', cls: 'en-feel-names', titleOf: (id, name) => `${name}${id === made.feel ? ' — made for this move' : id === 'custom' ? ` — your own: ${own[0]}% · ${own[1]}%` : ''}` }));

  const orderName = (M.ORDERS.find(([id]) => id === st.order) || M.ORDERS[0])[1];
  const cascade = many ? h('div', { class: 'en-casc', 'data-key': 'en-cascade', role: 'group', 'aria-label': 'Cascade' },
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Order ', h('b', {}, orderName)),
      // a cell is ~40 px in a 320 px panel: "Selection" says itself as "Picked" there (its full name in the header and tooltip)
      strip('order', M.ORDERS.map(([id, label]) => [id, id === 'selection' ? 'Picked' : label, P.orderPic(id, st.seed)]), st.order,
        (id) => (id === 'random' && st.order === 'random' ? { seed: (st.seed % 999) + 1 } : { order: id }),
        { label: 'Order', titleOf: (id, name) => (id === 'random' ? 'Random — click again for another order' : id === 'selection' ? 'Selection — the order you picked the layers in' : name) })),
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Spread ', h('b', {}, (M.SPREADS.find(([id]) => id === st.spread) || M.SPREADS[0])[1])),
      strip('spread', M.SPREADS.map(([id, label]) => [id, label, P.spreadPic(id)]), st.spread, (id) => ({ spread: id }), { label: 'Spread' }))) : null;

  G.show(C);
  // v1.9 (the owner's comments on the preview): the moves stand as a column beside the stage; the cascade — how each
  // layer appears — takes their place under it, bigger, every order and spread with its picture and its name
  return h('div', { class: 'en en19 en35', 'data-key': 'en' },
    h('div', { class: 'en-l', 'data-key': 'en-l' },
      h('div', { class: 'en-top', 'data-key': 'en-top' }, stage(app, C, set, G.tryOn), moves),
      takes(app, C, set, G.tryOn),
      A.profile(s.ctx) === 'text' ? h('button', { class: 'en-hint', 'data-key': 'en-hint-text', title: 'Text presets animate the words or lines of the text itself (Arabic-safe)', onclick: () => app.go('cc-text') }, icon('type', 'sm'), h('span', {}, 'Animate the words instead → Text'), icon('chev', 'xs')) : null,
      cascade),
    h('div', { class: 'en-r', 'data-key': 'en-r' }, deck, feel));
}

module.exports = Object.assign({}, M, { render, bar: B.bar, apply: B.apply, confirm: B.confirm, feelPic });
