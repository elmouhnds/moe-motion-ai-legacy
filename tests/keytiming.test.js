'use strict';
/**
 * v1.20 key timing tools (docs/features/KEY_TIMING.md): Keys to Playhead, Space Keys Evenly, Offset Keys, Random
 * Timing — the pure plan (features/motion/keyPlan.js) and each tool on the mock: one write, read back, ease and
 * tangents kept, a collision refused before writing, Restore exact. Mock results — not yet run in After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const KP = require('../extension/features/motion/keyPlan');
const FG = require('../extension/core/framegrid');
const { staggerComp } = require('./fixtures/comps');

const fd = 1 / 25;
const k = (t, extra) => Object.assign({ t, v: [t * 100, 0], ei: [{ speed: 0, influence: 40 }], eo: [{ speed: 0, influence: 70 }], it: 'BEZIER', ot: 'BEZIER', inTan: [0, 0], outTan: [5, 0] }, extra || {});
const S = [k(0), k(0.4), k(1), k(2)];
const times = (snap) => snap.map((x) => Math.round(x.t * 1000) / 1000);

test('toPlayhead: the selected keys move together, the first one onto the playhead (snapped); spacing, ease, tangents kept', () => {
  const r = KP.toPlayhead(S, [2, 3], 1.6, fd);
  assert.deepEqual(times(KP.toPlayhead(S, [2, 3], 1.5, fd).snapshot), [0, 1.52, 2, 2.12], '1.5 s is half a frame at 25 fps: frame 38');
  assert.ok(r.ok, r.error);
  assert.deepEqual(times(r.snapshot), [0, 1.6, 2, 2.2], 'keys 2 and 3 keep their 0.6 s apart; the order is by time');
  const moved = r.snapshot.find((x) => x.t === 1.6);
  assert.deepEqual(moved.eo, [{ speed: 0, influence: 70 }]); assert.deepEqual(moved.outTan, [5, 0]); assert.deepEqual(moved.v, [40, 0], 'the value travels with the key');
  assert.ok(r.snapshot.every((x) => FG.onGrid(x.t, fd)));
  assert.deepEqual(times(KP.toPlayhead(S, null, 3.013, fd).snapshot), [3, 3.4, 4, 5], 'no keys selected: all of them; the playhead snaps');
  assert.match(KP.toPlayhead(S, [2], 2, fd).error, /lands? on the key at 2\.00 s, which is not selected/);
  assert.match(KP.toPlayhead(S, [1, 2], 0, fd).error, /already at the playhead/);
  assert.deepEqual(times(S), [0, 0.4, 1, 2], 'the input is not changed');
});

test('spaceEvenly: first and last stay, the middle keys at equal steps on frames; refused for fewer than 3, a key in between, already even', () => {
  const r = KP.spaceEvenly(S, null, fd);
  assert.ok(r.ok, r.error);
  assert.deepEqual(times(r.snapshot), [0, 0.68, 1.32, 2], '2 s / 3 = 0.667 s → frames 17 and 33');
  assert.ok(Math.abs(r.step - 2 / 3) < 1e-9);
  assert.match(KP.spaceEvenly(S, [1, 2], fd).error, /three keys/);
  assert.match(KP.spaceEvenly(S, [1, 2, 4], fd).error, /key at 1\.00 s is between them but not selected/);
  assert.match(KP.spaceEvenly([k(0), k(1), k(2)], null, fd).error, /already evenly spaced/);
  assert.match(KP.spaceEvenly([k(0), k(0.04), k(0.06), k(0.08)], null, fd).error, /too many keys|share frames|same frame/);
});

test('offset: N frames later or earlier; never onto a still key, never before the comp starts', () => {
  assert.deepEqual(times(KP.offset(S, [4], 5, fd).snapshot), [0, 0.4, 1, 2.2]);
  assert.deepEqual(times(KP.offset(S, null, 10, fd).snapshot), [0.4, 0.8, 1.4, 2.4], 'all keys: everything moves');
  assert.deepEqual(times(KP.offset(S, [2, 3], -2, fd).snapshot), [0, 0.32, 0.92, 2]);
  assert.match(KP.offset(S, [2], 15, fd).error, /key at 1\.00 s, which is not selected/);
  assert.match(KP.offset(S, null, -1, fd).error, /before the comp starts/);
  assert.match(KP.offset(S, null, 0, fd).error, /0 frames/);
});

test('randomOffsets: the same seed gives the same scatter whatever the selection order; the earliest stays; whole frames', () => {
  const L = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, name: id.toUpperCase(), startTime: i * 0.1 }));
  const r1 = KP.randomOffsets(L, 12, 7, fd), r2 = KP.randomOffsets(L.slice().reverse(), 12, 7, fd);
  const by = (r) => Object.fromEntries(r.map((m) => [m.layerId, m.frames]));
  assert.deepEqual(by(r1), by(r2), 'order does not matter');
  assert.equal(Math.min(...r1.map((m) => m.frames)), 0, 'the earliest stays put');
  assert.ok(r1.every((m) => Number.isInteger(m.frames) && m.frames >= 0 && m.frames <= 12));
  assert.ok(new Set(r1.map((m) => m.frames)).size > 2, 'it really scatters');
  assert.notDeepEqual(by(KP.randomOffsets(L, 12, 8, fd)), by(r1), 'another seed, another scatter');
  assert.ok(KP.randomOffsets(L, -12, 7, fd).every((m) => m.frames <= 0), 'a negative range moves earlier');
  r1.forEach((m) => assert.ok(Math.abs(m.startTime - (m.from + m.frames * fd)) < 1e-6, 'relative: by whole frames'));
});

/* ---------------- the tools on the mock ---------------- */
const keyComp = (sel, time) => ({
  comp: {
    name: 'Key Timing', frameRate: 25, duration: 10, time,
    layers: [{ name: 'Box', selected: true, transform: [{
      name: 'Position', matchName: 'ADBE Position', valueType: 'ThreeD_SPATIAL', selected: true,
      keys: [0, 0.4, 1, 2].map((t, i) => ({ time: t, value: [t * 100, 0, 0], selected: sel.includes(i + 1) }))
    }] }]
  }
});
const keysOf = (L) => { const p = L.property('ADBE Transform Group').property('ADBE Position'); return Array.from({ length: p.numKeys }, (_, i) => Math.round(p.keyTime(i + 1) * 1000) / 1000); };

test('Keys to Playhead / Offset / Space Evenly on the mock: one undo step each, read back, Restore exact', async () => {
  const { services, comp, env } = await createTestServices(keyComp([2, 3], 1.6));
  const L = comp._layers[0];
  const undo0 = env.undo.entries.length;
  const r = await services.executor.run('motion.keysToPlayhead', {});
  assert.equal(r.status, 'success', JSON.stringify(r.errors || r.verification));
  assert.deepEqual(keysOf(L), [0, 1.6, 2, 2.2]);
  assert.deepEqual(Array.from(L.property('ADBE Transform Group').property('ADBE Position').keyValue(2)), [40, 0, 0], 'values travel with the keys');
  assert.equal(env.undo.entries.length - undo0, 1, 'one Ctrl+Z');
  assert.match(env.undo.entries[env.undo.entries.length - 1], /MOE: Keys to Playhead/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.deepEqual(keysOf(L), [0, 0.4, 1, 2]);

  // Restore rebuilt the keys, so (as in After Effects) none is selected any more: select keys 2 and 3 again
  const P = L.property('ADBE Transform Group').property('ADBE Position');
  P.setSelectedAtKey(2, true); P.setSelectedAtKey(3, true);
  const o = await services.executor.run('motion.offsetKeys', { frames: 5 });
  assert.equal(o.status, 'success', JSON.stringify(o.errors || o.verification));
  assert.deepEqual(keysOf(L), [0, 0.6, 1.2, 2]);
  assert.ok((await services.executor.restore(o.checkpointId)).ok);
  P.setSelectedAtKey(2, true); P.setSelectedAtKey(3, true);

  const bad = await services.executor.run('motion.offsetKeys', { frames: 40 });
  assert.notEqual(bad.status, 'success', 'onto the still key at 2 s');
  assert.deepEqual(keysOf(L), [0, 0.4, 1, 2], 'refused before anything was written');

  const { services: s2, comp: c2 } = await createTestServices(keyComp([], 0));
  const e = await s2.executor.run('motion.spaceKeys', {});
  assert.equal(e.status, 'success', JSON.stringify(e.errors || e.verification));
  assert.deepEqual(keysOf(c2._layers[0]), [0, 0.68, 1.32, 2]);
  assert.match(e.verification.checks[0].detail, /one every 17f/);
});

test('Random Timing on the mock: start times scattered by whole frames, the same seed twice gives the same, Restore exact', async () => {
  const { services, comp } = await createTestServices(staggerComp(25));
  const starts = () => comp._layers.map((l) => Math.round(l.startTime * 1000) / 1000);
  const r = await services.executor.run('motion.randomTiming', { range: 12, seed: 3 });
  assert.equal(r.status, 'success', JSON.stringify(r.errors || r.verification));
  const once = starts();
  assert.ok(once.some((t) => t > 0) && Math.min(...once) === 0);
  assert.ok(once.every((t) => FG.onGrid(t, fd)));
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.deepEqual(starts(), [0, 0, 0, 0]);
  await services.executor.run('motion.randomTiming', { range: 12, seed: 3 });
  assert.deepEqual(starts(), once, 'same seed, same scatter');
});
