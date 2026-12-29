'use strict';
/**
 * v1.41 (docs/features/WIGGLE_FIELD.md): the Motion tab's Wiggle as the owner approved it on a live preview - limits you pull,
 * eight ready feels, a part of the time, one line until needed. The expressions run in the mock's expression engine (its noise is a
 * stand-in for After Effects' own); the limits and the window are compared with the pure maths. Not After Effects results.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { TA } = require('./fixtures/layout');
const { studioComp } = require('./fixtures/studio');
const WF = require('../extension/app/ui/wiggleField');
const Z = require('../extension/features/expressions/wiggleZone');
const E = require('../extension/features/expressions/quick');
const S = require('../extension/core/schema');
const { Registry } = require('../extension/core/registry');
const reg = require('../extension/features/index').registerAll(new Registry());

const tool = reg.get('expressions.quick');
const valid = (args) => { const r = S.validateArgs(tool.params, Object.assign(S.defaults(tool.params), args)); assert.ok(r.ok, JSON.stringify([args, r.errors])); return r.value; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const box = (o = {}) => studioComp([Object.assign({ name: 'A', selected: true, solid: { color: [1, 1, 1], width: 100, height: 100 }, transform: TA({ pos: [960, 540] }) }, o)]);
const prop = (comp, mn) => comp._layers[0].property('ADBE Transform Group').property(mn);
const why = (r) => JSON.stringify(r.errors || r.verification);
const DUR = 10, T = Array.from({ length: 200 }, (_, i) => i * 0.05);

test('every state gives valid args, each number is one of the preset\'s own sliders, a window only when the time is cut', () => {
  for (const what of ['move', 'turn', 'size', 'light', 'value']) for (const regular of [false, true]) for (const part of [{}, { from: 1, to: 4 }, { from: 0, to: 4 }, { from: 2, to: null }]) for (const oneWay of [false, true]) for (const tall of [0, 40]) {
    const a = WF.wiggleArgs(Object.assign({ what: 'move', regular, oneWay, tall }, part), { what, dur: DUR }); valid(a);
    const own = Object.keys(E.PRESETS[a.preset].nums), cut = part.from !== undefined;
    for (const k of Object.keys(a)) assert.ok(own.concat(['preset', 'timed', 'from', 'to', 'onTop']).includes(k), `${a.preset}: ${k}`);
    assert.equal(!!a.timed, cut); if (cut) assert.ok(a.to > a.from && a.to <= DUR);
  }
  for (const f of WF.FEELS) { const w = WF.stateOf(Object.assign({}, f[2], { feel: f[0] })); valid(WF.wiggleArgs(w, { dur: DUR })); assert.match(WF.wiggleLabel(w, { dur: DUR }), new RegExp(`^Wiggle ${f[1]}`)); }
  assert.deepEqual(WF.wiggleArgs({ what: 'move', wide: 100, tall: 0, zangle: 30, oneWay: true }), { preset: 'wiggleOneWay', freq: 2, amp: 100, angle: 30 });
  assert.equal(WF.wiggleArgs({ what: 'move', wide: 0, tall: 80, zangle: 0, oneWay: true }).angle, -90, 'one way up');
  // a window from a longer comp does not stop this one: it is left out
  assert.equal(WF.wiggleArgs({ what: 'move', from: 12, to: 14 }, { dur: DUR }).timed, undefined);
});

test('numbers and mixes saved before v1.41 mean the same thing', () => {
  const now = (w) => WF.wiggleArgs(WF.stateOf(w), { dur: DUR });
  assert.deepEqual(now({ target: 'position', amp: 30, freq: 3 }), { preset: 'zone', wide: 30, tall: 30, angle: 0, freq: 3, mult: 0 });
  assert.deepEqual([now({ target: 'x', amp: 30 }).tall, now({ target: 'y', amp: 30 }).wide], [0, 0]);
  assert.deepEqual([now({ target: 'along', amp: 30, angle: 45 }).angle, now({ target: 'along', amp: 30, angle: 45, oneWay: true }).preset], [45, 'wiggleOneWay']);
  assert.equal(now({ target: 'rotation', amp: 12 }).amp, 12); assert.equal(now({ target: 'scale', amp: 12 }).preset, 'zoneSize');
  assert.deepEqual(now({ target: 'blink', rate: 3, onPct: 25, low: 10 }), { preset: 'blinkDuty', rate: 3, on: 25, low: 10 });
  assert.equal(now({ target: 'flicker' }).preset, 'flicker');
  assert.equal(WF.stateOf({ target: 'position', detail: true, mult: 0.8 }).rough, 0.8);
  assert.deepEqual(WF.stateOf(WF.stateOf({ target: 'x', amp: 30, on: true })), WF.stateOf({ target: 'x', amp: 30, on: true }), 'converted once');
});

test('the layer never leaves its limits, in their own angle, and it does move; the expression is the pure maths', async () => {
  for (const [wide, tall, angle, mult] of [[60, 40, 0, 0.5], [200, 20, 30, 1], [0, 80, 0, 0], [100, 100, -45, 0.6]]) {
    const { services, comp } = await createTestServices(box());
    const r = await services.executor.run('expressions.quick', valid({ preset: 'zone', freq: 5, wide, tall, angle, mult }));
    assert.equal(r.status, 'success', why(r));
    const P = prop(comp, 'ADBE Position'), a = angle * Math.PI / 180;
    const d = T.map((t) => { const v = P.valueAtTime(t, false), x = v[0] - 960, y = v[1] - 540; return [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]; });
    const most = (k) => Math.max(...d.map((x) => Math.abs(x[k])));
    assert.ok(most(0) <= wide + 1e-6 && most(1) <= tall + 1e-6, `${wide}x${tall}: ${most(0)}, ${most(1)}`);
    if (wide) assert.ok(most(0) > wide * 0.3); if (tall) assert.ok(most(1) > tall * 0.3);
  }
  const o = Z.offset(1, 0, { wide: 100, tall: 5, angle: 90 }); assert.ok(near(o[0], 0) && near(o[1], 100), 'clockwise, y down');
  assert.equal(Z.limit(9, 0.5), 1); assert.equal(Z.limit(1.75, 0.5), 1);
});

test('From and To: still outside, soft at a cut end, the same movement inside; every kind of the block; on top of yours too', async () => {
  const cases = [['zone', 'ADBE Position', {}], ['zoneTurn', 'ADBE Rotate Z', {}], ['zoneSize', 'ADBE Scale', {}], ['wiggleOneWay', 'ADBE Position', { amp: 80 }], ['blinkDuty', 'ADBE Opacity', { rate: 4 }]];
  for (const [preset, mn, more] of cases) {
    const at = async (args) => { const { services, comp } = await createTestServices(box()); const r = await services.executor.run('expressions.quick', valid(Object.assign({ preset, freq: 5 }, more, args))); assert.equal(r.status, 'success', `${preset}: ${why(r)}`); const p = prop(comp, mn); return (t) => [].concat(p.valueAtTime(t, false)); };
    const all = await at({}), part = await at({ timed: true, from: 2, to: 5 }), rest = part(0);
    for (const t of T) {
      const k = Z.envelope(t, 2, 5, DUR), a = all(t), b = part(t);
      b.forEach((v, i) => assert.ok(near(v, rest[i] + (a[i] - rest[i]) * k, 1e-6), `${preset} at ${t}: ${v}`));
    }
    assert.deepEqual([part(1.9), part(2), part(5), part(9)], [rest, rest, rest, rest], preset);
  }
  assert.equal(Z.envelope(0, 0, 5, DUR), 1, 'no soft start at 0'); assert.equal(Z.envelope(DUR, 3, DUR, DUR), 1, 'no soft stop at the end');
  // on top of your own expression
  const { services, comp } = await createTestServices(box()), P = prop(comp, 'ADBE Position'); P.expression = 'add(value, [100, 0])';
  const r = await services.executor.run('expressions.quick', valid({ preset: 'zone', freq: 5, onTop: true, timed: true, from: 2, to: 5 }));
  assert.equal(r.status, 'success', why(r));
  assert.ok(near(P.valueAtTime(1, false)[0], 1060, 1e-6)); assert.ok(T.some((t) => Math.abs(P.valueAtTime(t, false)[0] - 1060) > 5));
  // the flicker is the same block: its code holds together with the window
  assert.match(E.code('flicker', { rate: 8, min: 20, from: 1, to: 2 }, false, undefined, undefined, true), /var moeWay = /);
});

test('only the sliders it uses; From and To arrive with a cut; what cannot be cut, or ends before it starts, is refused', async () => {
  const names = (comp) => comp._layers[0]._parade._children.map((f) => f.name.replace(/^MOE Wiggle Zone /, ''));
  const a = await createTestServices(box()); await a.services.executor.run('expressions.quick', valid({ preset: 'zone' }));
  assert.deepEqual(names(a.comp).sort(), ['Angle', 'Frequency', 'Tall', 'Wide'].concat(names(a.comp).filter((n) => !/^(Angle|Frequency|Tall|Wide)$/.test(n))).sort()); assert.equal(names(a.comp).length, 5);
  const b = await createTestServices(box()); const r = await b.services.executor.run('expressions.quick', valid({ preset: 'zone', timed: true, from: 1, to: 2 }));
  assert.deepEqual(names(b.comp).filter((n) => /From|To/.test(n)), ['From', 'To']);
  assert.ok((await b.services.executor.restore(r.checkpointId)).ok); assert.equal(b.comp._layers[0]._parade._children.length, 0);
  assert.match(why(await b.services.executor.run('expressions.quick', valid({ preset: 'wiggle', timed: true, from: 1, to: 2 }))), /cannot keep to a part/);
  assert.match(why(await b.services.executor.run('expressions.quick', valid({ preset: 'zone', timed: true, from: 2, to: 2 }))), /after the start/);
});

test('the selected property decides what moves', () => {
  const p = (mn, valueType = 'OneD') => ({ canSetExpression: true, valueType, address: { matchNames: ['ADBE Transform Group', mn] } });
  const of = (...properties) => WF.whatOf({ properties });
  assert.equal(of(), ''); assert.equal(of(p('ADBE Position', 'TwoD_SPATIAL')), 'move'); assert.equal(of(p('ADBE Rotate Z')), 'turn'); assert.equal(of(p('ADBE Scale', 'TwoD')), 'size'); assert.equal(of(p('ADBE Opacity')), 'light');
  assert.equal(of(p('ADBE Slider Control-0001')), 'value'); assert.equal(of(p('ADBE Position', 'TwoD_SPATIAL'), p('ADBE Scale', 'TwoD')), 'value');
  assert.equal(WF.wiggleArgs({ what: 'move' }, { what: 'value' }).preset, 'wiggleDetail');
});

test('the hand on the stage: each handle changes its own number, back to where it was gives the number back', () => {
  const w = WF.stateOf({ what: 'move', wide: 60, tall: 40, zangle: 30 }), G = WF.grips(w);
  for (const k of ['wide', 'tall', 'zangle']) { assert.equal(WF.hit(w, G[k]), k); const v = WF.pulled(w, k, G[k], G[k], false); assert.deepEqual(Object.keys(v), [k]); assert.equal(v[k], w[k], k); }
  assert.equal(WF.hit(w, [0, 0]), 'both'); assert.equal(WF.hit(w, [170, 60]), '');
  assert.equal(WF.pulled(w, 'wide', G.wide, [900, 0], false).wide, WF.LIM.wide); assert.equal(WF.pulled(w, 'wide', G.wide, [0, 0], false).wide, 0);
  assert.equal(WF.pulled(w, 'wide', G.wide, [70, 30], true).wide % 10, 0, 'Shift: tens');
  const still = WF.stateOf({ what: 'move', zangle: 0 }), g = WF.grips(still).zangle, turn = (deg) => { const a = deg * Math.PI / 180; return [g[0] * Math.cos(a) - g[1] * Math.sin(a), g[0] * Math.sin(a) + g[1] * Math.cos(a)]; };
  assert.equal(WF.pulled(still, 'zangle', g, turn(43), false).zangle, 45, 'it catches at 45'); assert.equal(WF.pulled(still, 'zangle', g, turn(30), false).zangle, 30);
  for (const [what, k] of [['turn', 'turn'], ['size', 'size']]) { const q = WF.stateOf({ what, [k]: 20 }), at = WF.grips(q)[k]; assert.equal(WF.hit(q, at), k); assert.ok(near(WF.pulled(q, k, at, at)[k], 20, 1), k); }
  // the picture keeps the promise too
  for (const f of WF.FEELS) { const q = WF.stateOf(f[2]); for (const t of T) { const x = WF.poseAt(q, t, 1); assert.ok(Math.abs(x.r) <= q.turn && Math.abs(x.s - 1) <= q.size / 100 + 1e-9 && x.o >= 0 && x.o <= 1); } }
});

test('Zone, Turn and Size have no tile of their own, and the layer reader does not offer to edit them as one', () => {
  const X = require('../extension/app/ui/studio/sections');
  const all = JSON.stringify(X.SECTIONS || X); for (const id of ['"preset":"zone"', '"preset":"zoneTurn"', '"preset":"zoneSize"']) assert.ok(!all.includes(id), id);
});
