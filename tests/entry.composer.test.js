'use strict';
/**
 * v1.3 Entry composer (docs/features/ENTRY_COMPOSER.md): every setting is Quick Animate's own args (never a second
 * engine), In + Out is two runs on the same cascade, and the stage plays animatePlan's keys — the tool's own maths.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const EC = require('../extension/app/ui/entryComposer');
const PLAN = require('../extension/features/quick/animatePlan');
const S = require('../extension/core/schema');
const tool = require('../extension/features/quick/tools').animate;

const st = (patch) => Object.assign({}, EC.DEFAULTS, { amounts: {} }, patch);
const valid = (r) => S.validateArgs(tool.params, Object.assign(S.defaults(tool.params), r.args));

test('every move × side × life makes valid Quick Animate runs (the schema decides, not the composer)', () => {
  for (const m of EC.MOVES) for (const [side] of EC.SIDES) for (const [life] of EC.LIVES) for (const n of [1, 5]) {
    const rs = EC.runs(st({ move: m.id, side, life, blur: 12, order: 'random', spread: 'speedUp', delay: 0.3 }), n);
    assert.equal(rs.length, life === 'both' ? 2 : 1);
    for (const r of rs) { assert.equal(r.tool, 'quick.animate'); const v = valid(r); assert.ok(v.ok, `${m.id}/${side}/${life}: ${JSON.stringify(v.errors)}`); }
  }
});

test('the move picks the tool\'s kind and its one number: distance, from %, turn', () => {
  assert.equal(EC.runs(st({ move: 'slide', side: 'L' }), 1)[0].args.kind, 'moveLR');
  assert.equal(EC.runs(st({ move: 'slide', side: 'T' }), 1)[0].args.kind, 'moveTB');
  const rise = EC.runs(st({ move: 'rise' }), 1)[0].args;
  assert.deepEqual([rise.kind, rise.distance, rise.fade], ['moveBT', 120, true], 'Rise = up 120 px with a fade');
  const zoom = EC.runs(st({ move: 'zoom', amounts: { zoom: 160 } }), 1)[0].args;
  assert.deepEqual([zoom.kind, zoom.away], ['scale', 160]);
  const pop = EC.runs(st({ move: 'pop' }), 1)[0].args;
  assert.deepEqual([pop.kind, pop.away, pop.overshoot], ['scale', 0, true], 'Pop overshoots by default');
  assert.equal(EC.runs(st({ move: 'spin', amounts: { spin: 360 } }), 1)[0].args.angle, 360);
  assert.equal(EC.runs(st({ move: 'pop', over: false }), 1)[0].args.overshoot, false, 'your switch wins over the move\'s default');
});

test('In + Out: the exit starts a Hold after the entrance ends, on the same cascade; everything starts at the playhead (v1.7: no Delay)', () => {
  const rs = EC.runs(st({ life: 'both', duration: 0.5, delay: 0.2, hold: 1.5, stagger: 0.1 }), 4);
  assert.deepEqual(rs.map((r) => r.args.dir), ['in', 'out']);
  assert.equal(rs[0].args.delay, 0, 'a Delay saved by an older version is not applied: the page no longer shows it');
  assert.equal(rs[1].args.delay, 2);
  assert.equal(rs[1].args.overshoot, false, 'never an overshoot on the way out');
  const r = PLAN.rankOf(4, 'selection');
  const a = PLAN.startOffsets(r, rs[0].args), b = PLAN.startOffsets(r, rs[1].args);
  a.forEach((t, i) => assert.ok(Math.abs(b[i] - t - 2.0) < 1e-9, 'each layer holds 0.5 + 1.5 s before it leaves'));
  assert.equal(EC.runs(st({ stagger: 0.3 }), 1)[0].args.stagger, 0);
  assert.ok(Math.abs(EC.span(st({ life: 'both', duration: 0.5, hold: 1.5, stagger: 0.1 }), 4) - (2 + 0.3 + 0.5)) < 1e-9);
});

test('the stage plays the tool\'s own keys: at the end everything is at rest; an In starts away (off the frame)', () => {
  const comp = { width: 1920, height: 1080 };
  const box = EC.layoutItems(3, comp)[0];
  const args = EC.runs(st({ move: 'slide', side: 'R', blur: 30 }), 3)[0].args;
  const end = EC.itemAt(args, box, comp, args.duration + 0.01);
  assert.deepEqual([end.dx, end.dy, end.s, end.r, end.b], [0, 0, 1, 0, 0]);
  const start = EC.itemAt(args, box, comp, 0);
  assert.deepEqual([start.dx, start.dy], PLAN.offsetFor('moveRL', 'in', 0, box, 1920, 1080), 'the same offset the tool writes');
  assert.ok(box[0] + start.dx >= 1920, 'starts fully off the right edge');
  assert.equal(start.b, 30);
  const fade = EC.itemAt(EC.runs(st({ move: 'fade' }), 1)[0].args, box, comp, 0);
  assert.equal(fade.o, 0);
});

test('the preview layout gives every item a box inside the frame (screen orders read them)', () => {
  for (const n of [1, 2, 4, 7, 12]) {
    const b = EC.layoutItems(n, { width: 1920, height: 1080 });
    assert.equal(b.length, n);
    b.forEach((x) => assert.ok(x[0] >= 0 && x[1] >= 0 && x[2] <= 1920 && x[3] <= 1080 && x[2] > x[0] && x[3] > x[1]));
    assert.deepEqual(PLAN.rankOf(n, 'screen', b).slice().sort((p, q) => p - q), [...Array(n).keys()]);
  }
});
