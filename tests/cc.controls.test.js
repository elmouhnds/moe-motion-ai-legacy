'use strict';
/**
 * v1.5 (the owner: "Control's buttons in more than one shape, each made for its job"): app/ui/ccControls.js — knob,
 * bar, d-pad, switch, and chips that DRAW what they mean from the real maths (ease curve, cascade order and gaps).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const X = require('../extension/app/ui/ccControls');
const PLAN = require('../extension/features/quick/animatePlan');

test('the slider: a scrubbable number, the whole control drags, the key sits on the value, the number says when it is not the default', () => {
  let got = null;
  const o = { label: 'Blur', unit: 'px', value: 30, min: 0, max: 120, step: 1, reset: 60, commit: (v) => { got = v; } };
  const el = X.slider('t', o), input = el.querySelector('input');
  assert.ok(input.classList.contains('scrubbable') && el.hasAttribute('data-scrub') && el.querySelector('[data-groove] .ky-k'));
  assert.equal(el.style.getPropertyValue('--p'), '25%', 'a default in the middle: the line is even');
  assert.ok(el.classList.contains('own')); assert.ok(!X.slider('d', Object.assign({}, o, { value: 60 })).classList.contains('own'));
  assert.match(el.title, /double-click: 60 px/);
  input.value = '500'; input.dispatchEvent(new dom.window.Event('change'));
  assert.equal(got, 120, 'typed values are clamped');
  const off = X.slider('o', { label: 'Amount', value: 0, min: 0, max: 1, step: 1, disabled: 'none', disabledShort: 'off', commit: () => {} });
  assert.ok(!off.hasAttribute('data-scrub'), 'a disabled control does not drag'); assert.equal(off.title, 'none'); assert.match(off.textContent, /Amount off/);
});

test('the slider: the everyday value sits near the middle, a range through zero is even and fills from its zero, and where you drag is what you get', () => {
  const at = (v, min, max, reset) => parseFloat(X.slider('c', { label: 'x', value: v, min, max, step: 0.01, reset, commit: () => {} }).style.getPropertyValue('--p'));
  assert.equal(at(0.6, 0.1, 4, 0.6), 42); assert.equal(at(0.1, 0.1, 4, 0.6), 0); assert.equal(at(4, 0.1, 4, 0.6), 100); assert.equal(at(0, -180, 180, 0), 50);
  const two = X.slider('z', { label: 'Angle', value: 90, min: -180, max: 180, step: 1, reset: 0, commit: () => {} });
  assert.ok(two.classList.contains('two')); assert.equal(two.style.getPropertyValue('--z'), '50%');
  const E = require('../extension/app/ui/scrub').engine(document.createElement('input'), { min: 0.1, max: 4, step: 0.05, curve: X.curveOf(0.1, 4, 0.6) });
  for (const v of [0.1, 0.35, 0.6, 1, 2.5, 4]) assert.ok(Math.abs(E.toVal(E.toPos(v)) - v) < 1e-9, String(v));
  const got = [], el = X.slider('drag', { label: 'Duration', unit: 's', value: 0.6, min: 0.1, max: 4, step: 0.05, reset: 0.6, commit: (v) => got.push(v) });
  document.body.appendChild(el);
  Object.defineProperty(el.querySelector('[data-groove]'), 'clientWidth', { value: 200 });
  const ev = (t, x, more) => Object.assign(new dom.window.Event(t, { bubbles: true, cancelable: true }), { button: 0, buttons: 1, clientX: x, clientY: 5, pointerId: 1 }, more);
  const go = (dx, end) => { el.querySelector('.ky-n').dispatchEvent(ev('pointerdown', 100)); dom.window.dispatchEvent(ev('pointermove', 100 + dx)); end(); };
  go(116, () => dom.window.dispatchEvent(ev('pointerup', 216))); // 42 % + 58 % of the line = its end
  assert.deepEqual(got, [4]);
  go(-60, () => document.dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape' })));
  assert.deepEqual(got, [4], 'Esc commits nothing'); assert.equal(el.querySelector('input').value, '4', 'and puts the number back, not its place on the line');
});

test('the d-pad offers each side once, marks the picked one, and its arrows point inward', () => {
  let picked = null;
  const items = [['R', 'Right', 'moveRL', 'right'], ['L', 'Left', 'moveLR', 'left'], ['T', 'Top', 'moveTB', 'up'], ['B', 'Bottom', 'moveBT', 'down']];
  const el = X.dpad('side', 'From', items, 'T', (v) => { picked = v; });
  const btns = [...el.querySelectorAll('[role="radio"]')];
  assert.equal(btns.length, 4);
  assert.deepEqual(btns.filter((b) => b.getAttribute('aria-checked') === 'true').map((b) => b.getAttribute('data-key')), ['ccx-pad-side-T']);
  btns.find((b) => b.getAttribute('data-key') === 'ccx-pad-side-L').click();
  assert.equal(picked, 'L');
  const css = fs.readFileSync(path.join(__dirname, '../extension/css/styles.css'), 'utf8');
  for (const r of ['p-up .svg-i { transform: rotate(90deg)', 'p-right .svg-i { transform: rotate(180deg)', 'p-down .svg-i { transform: rotate(-90deg)']) assert.ok(css.includes(r), r);
});

test('the chips draw the real maths: the order picture is animatePlan.rankOf, the gaps startOffsets, the curve the ease', () => {
  for (const order of PLAN.ORDERS) {
    const html = X.orderPic(order, 3).innerHTML;
    const op = [...html.matchAll(/opacity="([0-9.]+)"/g)].map((m) => Number(m[1]));
    const rank = PLAN.rankOf(6, order, X.PAD_BOXES, 3);
    assert.equal(op.length, 6, order);
    assert.equal(op.indexOf(Math.max(...op)), rank.indexOf(0), `${order}: the brightest moves first`);
  }
  for (const sp of PLAN.SPREADS) {
    const xs = [...X.spreadPic(sp).innerHTML.matchAll(/<rect x="([0-9.]+)"/g)].map((m) => Number(m[1]));
    const st = PLAN.startOffsets([0, 1, 2, 3, 4], { stagger: 1, spread: sp });
    xs.forEach((x, i) => assert.ok(Math.abs(x - (2 + st[i] * 5.5)) < 0.06, `${sp} #${i}`));
  }
  assert.match(X.curvePic('linear').innerHTML, /C 9\.9 10\.0, 18\.1 6\.0, 26\.0 2\.0/, 'linear is the straight line');
  assert.match(X.curvePic('snappy').innerHTML, /C 4\.9 14\.0, 4\.9 2\.0, 26\.0 2\.0/, 'snappy: out 12 %, in 88 %');
});

test('a switch says its state; a disabled one says why', () => {
  const on = X.toggle('f', '+ Fade', true, () => {}, 'Opacity on the same timing');
  assert.equal(on.getAttribute('aria-checked'), 'true'); assert.ok(on.classList.contains('on'));
  const no = X.toggle('o', 'Overshoot', true, () => {}, 'x', 'A fade has nothing to overshoot');
  assert.equal(no.getAttribute('aria-checked'), 'false'); assert.equal(no.title, 'A fade has nothing to overshoot');
});

test('v1.9 the Entry Instrument: each control sits on what it changes — the stage carries In / Out and a slide\'s sides, one deck of dials, only what the choice uses', async () => {
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const EC = require('../extension/app/ui/entryComposer');
  const app = { services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, running: null, view: 'entry' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  assert.ok(ctx.layers.length > 1, 'the fixture selects several layers (the cascade shows)');
  services.store.set(EC.KEY, { move: 'slide', life: 'both', side: 'T' });
  let el = EC.render(app, app.state.get());
  let k = keys(el);
  for (const want of ['en-frame', 'en-life-in', 'en-life-both', 'en-edge-R', 'en-edge-L', 'en-edge-T', 'en-edge-B', 'en-led-fade', 'en-led-over', 'ccx-strip-mv', 'ccx-mv-rise',
    'en-deck', 'ccx-n-en-dur', 'ccx-n-en-stag', 'ccx-n-en-hold', 'ccx-n-en-amt', 'ccx-n-en-blur', 'en-feel', 'ccx-feel-snappy', 'en-cascade', 'ccx-order-edges', 'ccx-spread-slowDown']) assert.ok(k.includes(want), want);
  for (const gone of ['ccx-mod-move', 'ccx-strip-from', 'ccx-n-en-delay', 'en-done', 'en-shuffle']) assert.ok(!k.includes(gone), `${gone} is gone`);
  // the arrows and the In / Out switch are ON the stage; the lights on its caption
  const frame = el.querySelector('[data-key="en-frame"]');
  assert.ok(frame.querySelector('[data-key="en-edge-T"]') && frame.querySelector('[data-key="en-life-both"]'), 'on the stage itself');
  assert.equal(frame.querySelector('[data-key="en-edge-T"]').getAttribute('aria-checked'), 'true');
  assert.ok(el.querySelector('[data-key="en-cap"] [data-key="en-led-fade"]'), 'the lights ride on the caption');
  assert.ok(k.indexOf('en-frame') < k.indexOf('ccx-strip-mv') && k.indexOf('ccx-strip-mv') < k.indexOf('en-cascade') && k.indexOf('en-cascade') < k.indexOf('en-deck') && k.indexOf('en-deck') < k.indexOf('en-feel'), 'stage + the moves beside it → cascade → dials → feel (the owner\'s comments)');
  assert.ok(el.querySelector('[data-key="en-top"] [data-key="ccx-strip-mv"]'), 'the moves stand beside the stage');
  assert.ok(el.querySelector('[data-key="ccx-order-center"] .ccx-cell-t'), 'the cascade shows every order with its name');
  assert.equal(el.querySelectorAll('[data-key="en-deck"] .ky').length, 5, 'five sliders for a slide in and out');
  // only what the choice uses (Controls on demand)
  services.store.set(EC.KEY, { move: 'fade', life: 'in' });
  k = keys(EC.render(app, app.state.get()));
  for (const gone of ['en-edge-R', 'ccx-n-en-hold', 'ccx-n-en-amt']) assert.ok(!k.includes(gone), `a fade in: no ${gone}`);
  el = EC.render(app, app.state.get());
  assert.ok(el.querySelector('[data-key="en-led-fade"]').disabled && el.querySelector('[data-key="en-led-over"]').disabled, 'a fade says why it has no + Fade / Overshoot');
  // Random clicked again reshuffles (no separate button)
  services.store.set(EC.KEY, { order: 'random', seed: 4 });
  el = EC.render(app, app.state.get());
  el.querySelector('[data-key="ccx-order-random"]').click();
  assert.equal(EC.stateOf(app).seed, 5); assert.equal(EC.stateOf(app).order, 'random');
  el.querySelector('[data-key="ccx-order-center"]').click();
  assert.equal(EC.stateOf(app).order, 'center'); assert.equal(EC.stateOf(app).seed, 5);
});

test('v1.8 a strip is one control of equal cells: one picked, each named, a click picks', () => {
  let got = null;
  const el = X.strip('t', [['a', 'Alpha', null], ['b', 'Beta', null], ['c', 'Gamma', null]], 'b', (v) => { got = v; }, { label: 'Test' });
  const cells = [...el.querySelectorAll('[role="radio"]')];
  assert.equal(cells.length, 3); assert.equal(el.style.getPropertyValue('--n'), '3');
  assert.deepEqual(cells.map((c) => c.getAttribute('aria-checked')), ['false', 'true', 'false']);
  assert.ok(cells.every((c) => c.getAttribute('aria-label')), 'every cell is named, pictures-only ones too');
  cells[2].click(); assert.equal(got, 'c');
  const card = X.card('m', 'Move', 'right', [el]);
  assert.equal(card.querySelector('.ccx-mod-t').textContent, 'Move'); assert.ok(card.querySelector('.ccx-mod-b [data-key="ccx-strip-t"]'));
});
