'use strict';
/**
 * v1.13 — the Motion tab's Wiggle · Trim Paths · Delay (app/ui/motionBlocks.js). The owner, on the live preview:
 * "wiggle: four values or two, one direction, a blinker; every Trim Paths move; a Delay like Cinema 4D's". The blocks
 * write only the tools' own args (validated against the schemas here), and the Trim plan is what the tool writes.
 * Mock results — not run in After Effects yet.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { TA } = require('./fixtures/layout');
const { studioComp } = require('./fixtures/studio');
const MB = require('../extension/app/ui/motionBlocks');
const P = require('../extension/features/quick/animatePlan');
const E = require('../extension/features/expressions/quick');
const DL = require('../extension/features/kit/delay');
const S = require('../extension/core/schema');
const FG = require('../extension/core/framegrid');
const { Registry } = require('../extension/core/registry');
const reg = require('../extension/features/index').registerAll(new Registry());

const valid = (toolId, args) => { const t = reg.get(toolId); const r = S.validateArgs(t.params, Object.assign(S.defaults(t.params), args)); assert.ok(r.ok, `${toolId} ${JSON.stringify(args)}: ${JSON.stringify(r.errors)}`); return r.value; };

test('Wiggle: every target × Detail × One way gives a valid expressions.quick preset; 2 values or 4', () => {
  for (const [id, , plain, detail] of MB.WIGGLE) {
    for (const det of [false, true]) {
      for (const oneWay of [false, true]) {
        const a = MB.wiggleArgs({ target: id, detail: det, oneWay, amp: 500, freq: 3, oct: 4, mult: 0.7, angle: -45 });
        valid('expressions.quick', a);
        const p = E.PRESETS[a.preset];
        assert.ok(p, a.preset);
        for (const k of Object.keys(a)) if (k !== 'preset') assert.ok(k in p.nums, `${a.preset}: ${k} is one of its own sliders`);
        if (id === 'blink' || id === 'flicker') continue;
        assert.ok(a.amp <= MB.WIGGLE.find((x) => x[0] === id)[5], 'the amount is clamped to the target’s range');
        if (id === 'along') assert.equal(a.preset, oneWay ? 'wiggleOneWay' : 'wiggleAlong');
        else assert.equal(a.preset, det && detail ? detail : plain);
        assert.equal(Object.keys(a).length - 1, det && detail ? 4 : id === 'along' ? 3 : 2, `${id}: ${det ? 4 : 2} values`);
      }
    }
  }
  // the labels the History and F4 already know stay the same
  assert.equal(MB.wiggleLabel({ target: 'position', amp: 12 }), 'Wiggle 12');
  assert.equal(MB.wiggleLabel({ target: 'rotation', amp: 12 }), 'Wiggle Rotation 12');
  // the stage's stand-in: more octaves add detail, the same seed repeats
  assert.equal(MB.wiggleFeel({ freq: 2 }, 1.3), MB.wiggleFeel({ freq: 2 }, 1.3));
  assert.notEqual(MB.wiggleFeel({ freq: 2, detail: true, oct: 5, mult: 0.8 }, 1.3), MB.wiggleFeel({ freq: 2 }, 1.3));
});

test('The new expressions read as they should in the expression engine: Along stays on its rail, One Way never passes its place, Blinker Duty', () => {
  // the code with literal numbers (live off) — checked as text, the exact values the slider would carry
  const along = E.code('wiggleAlong', { freq: 2, amp: 40, angle: 90 }, false);
  assert.match(along, /degreesToRadians\(90\)/);
  assert.match(along, /Math\.cos\(r\) \* d, Math\.sin\(r\) \* d/);
  assert.match(E.code('wiggleOneWay', { freq: 2, amp: 40, angle: -90 }, false), /Math\.abs\(wiggle/);
  assert.match(E.code('wiggleDetail', { freq: 2, amp: 30, oct: 4, mult: 0.6 }, false), /wiggle\(2, 30, 4, 0\.6\)/);
  const blink = E.code('blinkDuty', { rate: 2, on: 25, low: 10 }, false);
  // evaluate the blinker's rule in plain JS: on for the first 25 % of each half-second
  const rule = (time, value) => { const ph = (time * 2) % 1; return ph < 25 / 100 ? value : value * 10 / 100; };
  assert.match(blink, /ph < 25 \/ 100 \? value : value \* 10 \/ 100/);
  assert.equal(rule(0.05, 100), 100); assert.equal(rule(0.3, 100), 10);
  // live: each number is a Slider Control named after the preset
  assert.match(E.code('wiggleDetail', {}, true), /effect\("MOE Wiggle Detail Octaves"\)\(1\)\.value/);
});

test('Trim Paths: every move × other end × one by one is valid, its plan stays inside 0–100 %, the loop loops exactly', () => {
  for (const [mode] of MB.TRIM) {
    for (const reverse of [false, true]) {
      for (const oneByOne of [false, true]) {
        const a = MB.trimArgs({ mode, reverse, oneByOne, turns: 2.4 }, 3);
        const v = valid('quick.trimPaths', a);
        const pl = P.trim(v);
        assert.ok(pl.start || pl.end || pl.offset, mode);
        for (const k of [].concat(pl.start || [], pl.end || [])) assert.ok(k.v >= 0 && k.v <= 100, `${mode}: ${k.v}`);
        if (mode === 'loop') {
          const o = pl.offset;
          assert.equal(Math.abs(o[o.length - 1].v) % 360, 0, 'a whole number of turns — it loops');
          assert.equal(v.turns, 2, 'turns are whole');
          assert.equal(pl.end[0].v - pl.start[0].v, 25, 'the segment is Length % long');
        }
      }
    }
  }
  // the other end = the same move mirrored
  const d = P.trim({ mode: 'draw', duration: 1 }), r = P.trim({ mode: 'draw', duration: 1, reverse: true });
  assert.deepEqual(r.start.map((k) => k.v), d.end.map((k) => 100 - k.v));
  assert.equal(r.end, undefined);
  const c = P.trim({ mode: 'center', duration: 1 });
  assert.deepEqual([c.start[0].v, c.end[0].v, c.start[1].v, c.end[1].v], [50, 50, 0, 100], 'from the centre out to both ends');
  // one layer: no stagger
  assert.equal(MB.trimArgs({ stagger: 0.3 }, 1).stagger, 0);
});

test('Trim Paths on the real host code: Loop keys Offset linearly, One by one sets Trim Multiple Shapes, Stagger offsets each layer', async () => {
  const fx = () => studioComp([
    { name: 'Line', selected: true, shapes: [{ name: 'S', stroke: [1, 1, 1], path: [[0, 0], [100, 0]] }], transform: TA({ pos: [960, 540] }) },
    { name: 'Line 2', selected: true, shapes: [{ name: 'S', stroke: [1, 1, 1], path: [[0, 0], [100, 0]] }], transform: TA({ pos: [960, 640] }) }
  ], { comp: { time: 2 } });
  const { services, comp } = await createTestServices(fx());
  const args = valid('quick.trimPaths', MB.trimArgs({ mode: 'loop', length: 30, turns: 2, duration: 1, oneByOne: true, stagger: 0.2 }, 2));
  const r = await services.executor.run('quick.trimPaths', args);
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const trimOf = (n) => comp._layers.find((l) => l.name === n).property('ADBE Root Vectors Group')._children.find((x) => x.name === 'MOE Trim');
  for (const [name, t0] of [['Line', 2], ['Line 2', FG.snap(2.2, 1 / 25)]]) {
    const t = trimOf(name);
    const [start, end, offset, type] = t._children;
    assert.equal(type.value, 2, `${name}: Trim Multiple Shapes → Individually`);
    assert.deepEqual(end._keys.map((k) => k.value), [30]);
    assert.deepEqual(offset._keys.map((k) => k.value), [0, 720]);
    assert.ok(Math.abs(offset._keys[0].t - t0) < 1e-6, `${name} starts at ${t0}`);
    assert.equal(start._keys.length, 1);
  }
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(trimOf('Line'), undefined, 'restore removes the MOE Trim it added');
});

test('Delay: Cinema 4D modes give valid kit.delay args — two or more layers follow the first; the stage plays the same simulate()', () => {
  for (const [mode] of MB.DELAY) {
    for (const n of [1, 4]) {
      const a = valid('kit.delay', MB.delayArgs({ mode, frames: 6, field: n > 1 }, n));
      assert.equal(a.target, n > 1 ? 'follow' : 'own');
      assert.equal(a.mode, mode);
    }
  }
  // the stage's followers are DL.simulate of the leader's move: delayed (later) and settling on the leader
  const o = { fd: 1 / 25, frames: 6, strength: 70, stiffness: 140, damping: 9 };
  const lead = MB.leaderAt(0.6), follow = DL.simulate('even', MB.leaderAt, 0.6, Object.assign({}, o, { order: 1 }));
  assert.ok(follow < lead, 'a follower is behind the leader while it moves');
  assert.ok(Math.abs(DL.simulate('spring', MB.leaderAt, 1.45, Object.assign({}, o, { order: 1 })) - MB.leaderAt(1.45)) < 0.1, 'and catches up while the leader holds');
});

test('The Mix runs Trim → Wiggle → Delay in that order, each its tool’s own args', () => {
  const C = require('../extension/app/ui/layoutControl');
  const cc = C.ccOf({ cc: { move: { on: true }, trim: { on: true, mode: 'pingPong' }, wiggle: { on: true, target: 'blink' }, delay: { on: true, mode: 'blend' } } });
  const runs = C.plan(cc, 'shapesMany', 3);
  assert.deepEqual(runs.map((r) => r.tool), ['quick.animate', 'quick.trimPaths', 'expressions.quick', 'kit.delay']);
  for (const r of runs) valid(r.tool, r.args);
  assert.equal(runs[2].args.preset, 'blinkDuty');
  // a single layer of text: no Trim square, so a Trim left on never runs
  assert.ok(!C.plan(cc, 'text', 1).some((r) => r.tool === 'quick.trimPaths'));
});
