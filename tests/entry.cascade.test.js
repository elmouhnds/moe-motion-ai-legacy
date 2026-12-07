'use strict';
/**
 * v1.3 Cascade (docs/features/ENTRY_COMPOSER.md): who moves first and when — animatePlan.rankOf / startOffsets are the
 * one maths of Quick Animate and of the Entry composer's preview. The mock test compares the key times Quick Animate
 * writes with the plan.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const FG = require('../extension/core/framegrid');
const PLAN = require('../extension/features/quick/animatePlan');
const { createTestServices } = require('./helpers/harness');
const fixture = require('../dev/preview-fixture.js');

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} vs ${b}`);

test('rankOf: every order is a permutation; reverse, edges = centre reversed, random is seeded and stable', () => {
  const boxes = [0, 1, 2, 3, 4, 5, 6].map((i) => [i * 50, 0, i * 50 + 10, 10]);
  for (const o of PLAN.ORDERS) {
    const r = PLAN.rankOf(7, o, boxes, 3);
    assert.deepEqual(r.slice().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6], o);
  }
  assert.deepEqual(PLAN.rankOf(4, 'reverse'), [3, 2, 1, 0]);
  assert.deepEqual(PLAN.rankOf(4, 'selection'), [0, 1, 2, 3]);
  const c = PLAN.rankOf(7, 'center', boxes), e = PLAN.rankOf(7, 'edges', boxes);
  assert.equal(c[3], 0, 'the middle one first'); assert.deepEqual(e, c.map((k) => 6 - k));
  assert.deepEqual(PLAN.rankOf(7, 'random', null, 5), PLAN.rankOf(7, 'random', null, 5), 'same seed, same order');
  assert.notDeepEqual(PLAN.rankOf(7, 'random', null, 5), PLAN.rankOf(7, 'random', null, 6), 'another seed, another order');
  assert.deepEqual(PLAN.rankOf(3, 'center', null), [0, 1, 2], 'no boxes: selection order');
  assert.deepEqual(PLAN.ORDERS.slice(0, 4), ['selection', 'screen', 'screenRtl', 'center'], 'append-only: v0.60 values first');
});

test('startOffsets: the cascade lasts stagger × (n − 1) whatever the spread; the spread shapes the gaps', () => {
  const r = [0, 1, 2, 3, 4];
  const even = PLAN.startOffsets(r, { stagger: 0.1 }), up = PLAN.startOffsets(r, { stagger: 0.1, spread: 'speedUp' }), down = PLAN.startOffsets(r, { stagger: 0.1, spread: 'slowDown' });
  for (const o of [even, up, down]) { near(o[0], 0, 'first at 0'); near(o[4], 0.4, 'same total'); }
  even.slice(1).forEach((t, i) => near(t - even[i], 0.1, 'even gaps'));
  const gaps = (o) => o.slice(1).map((t, i) => t - o[i]);
  assert.ok(gaps(up).every((g, i, a) => i === 0 || g < a[i - 1]), 'speeds up: gaps shrink');
  assert.ok(gaps(down).every((g, i, a) => i === 0 || g > a[i - 1]), 'slows down: gaps grow');
  assert.deepEqual(PLAN.startOffsets([0], { stagger: 1, delay: 0.5 }), [0.5], 'one layer: only the delay');
  near(PLAN.startOffsets(r, { stagger: 0.1, delay: 1 })[2], 1.2, 'delay adds to every start');
});

test('Quick Animate writes each layer\'s keys at the cascade\'s start (order, spread, delay) — the plan, on the frame grid', async () => {
  const { services, comp } = await createTestServices(fixture);
  const sel = comp._layers.filter((l) => l.selected);
  assert.ok(sel.length >= 2, 'the fixture selects several layers');
  const args = { kind: 'fade', dir: 'in', duration: 0.5, ease: 'smooth', stagger: 0.2, order: 'reverse', spread: 'slowDown', delay: 0.4 };
  const t = comp.time;
  const r = await services.executor.run('quick.animate', args);
  assert.equal(r.status, 'success', JSON.stringify(r.errors || r.reasons));
  const ctx = await services.executor.readContext();
  const ids = ctx.layers.map((l) => l.id);
  const starts = PLAN.startOffsets(PLAN.rankOf(ids.length, 'reverse'), args);
  const written = r.result.keys.items;
  for (let i = 0; i < ids.length; i++) {
    const it = written.find((x) => x.address.layerId === ids[i]);
    assert.ok(it, `layer ${ids[i]} animated`);
    near(+it.written[0].t.toFixed(6), +FG.snap(t + starts[i], 1 / comp.frameRate).toFixed(6), `${it.layerName} starts with the plan`);
    assert.ok(Math.abs(it.written[it.written.length - 1].t - it.written[0].t - 0.5) <= 1 / comp.frameRate + 1e-9, `${it.layerName} lasts the duration (on the frame grid)`);
  }
  assert.ok(r.result.order, 'the report names the order');
});
