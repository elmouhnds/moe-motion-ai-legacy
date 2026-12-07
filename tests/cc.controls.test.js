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

test('knob and bar are smart controls: a scrubbable number, the whole control is the drag surface, the fill is the value', () => {
  for (const [make, axisCls] of [[X.knob, 'ccx-knob'], [X.bar, 'ccx-bar']]) {
    let got = null;
    const el = make('t', { label: 'Blur', unit: 'px', value: 30, min: 0, max: 120, step: 1, reset: 0, commit: (v) => { got = v; } });
    assert.ok(el.classList.contains(axisCls));
    const input = el.querySelector('input');
    assert.ok(input.classList.contains('scrubbable'), 'scrub.js attached');
    assert.ok(el.hasAttribute('data-scrub'), 'the control itself drags');
    assert.equal(el.style.getPropertyValue('--p'), '25%');
    input.value = '500'; input.dispatchEvent(new dom.window.Event('change'));
    assert.equal(got, 120, 'typed values are clamped');
  }
  const off = X.knob('o', { label: 'Amount', value: 0, min: 0, max: 1, step: 1, disabled: 'none', commit: () => {} });
  assert.ok(!off.hasAttribute('data-scrub'), 'a disabled control does not drag');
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

test('the Entry composer: modules in the order of the decision — strips for choices, slim rows for numbers, switches for on / off', async () => {
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const EC = require('../extension/app/ui/entryComposer');
  const app = { services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, running: null, view: 'entry' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  services.store.set(EC.KEY, { move: 'slide', life: 'both' });
  let k = keys(EC.render(app, app.state.get()));
  // v1.7 (the owner): in the order of the decision; no Delay, no Done. v1.8: modules, strips, slim rows
  for (const want of ['ccx-mod-move', 'ccx-strip-mv', 'ccx-mv-rise', 'ccx-from-R', 'ccx-mod-feel', 'ccx-feel-snappy', 'ccx-mod-time', 'ccx-b-en-dur', 'ccx-b-en-stag', 'ccx-b-en-hold', 'ccx-mod-finish', 'ccx-b-en-amt', 'ccx-b-en-blur', 'ccx-sw-en-fade', 'ccx-mod-cascade', 'ccx-order-edges', 'ccx-spread-slowDown']) assert.ok(k.includes(want), want);
  for (const gone of ['ccx-b-en-delay', 'en-done']) assert.ok(!k.includes(gone), `${gone} is gone`);
  const order = ['ccx-mod-move', 'ccx-mod-feel', 'ccx-mod-time', 'ccx-mod-finish', 'ccx-mod-cascade'].map((x) => k.indexOf(x));
  assert.deepEqual(order.slice().sort((a2, b2) => a2 - b2), order, 'Move → Feel → Timing → Finish → Cascade');
  services.store.set(EC.KEY, { move: 'spin', life: 'in' });
  k = keys(EC.render(app, app.state.get()));
  assert.ok(k.includes('ccx-b-en-amt'), 'the turn is a slim row like every number'); assert.ok(!k.includes('ccx-strip-from'), 'no side when it does not slide');
  assert.ok(!k.includes('ccx-b-en-hold'), 'In only: no Hold');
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
