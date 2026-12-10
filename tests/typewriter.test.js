'use strict';
/**
 * v1.14 Typewriter (docs/features/TEXT_TITLES.md §Typewriter, the owner's preset 05): the Source Text expression is the
 * same code as the panel's reference (typewriterPlan.SRC), the cursor, blink, rhythm, delete, Arabic, emoji.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const TW = require('../extension/features/quick/typewriterPlan');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const S = require('../extension/core/schema');
const { typewriter } = require('../extension/features/quick/tools');

/** Run the expression the way After Effects would. */
const runExpr = (expr, text, p, time) => new Function('text', 'effect', 'time', expr.replace(/\n(moeType\(text[^\n]*)$/, '\nreturn $1'))({ sourceText: { toString: () => text } }, () => () => ({ value: p }), time); // eslint-disable-line no-new-func

const ARGS = (o) => Object.assign(S.defaults(typewriter.params), o);

test('the expression and the reference are one code: same text for every option, progress and time', () => {
  const texts = ['MOE Motion', 'Motion that\nfeels alive.', 'حركة تحس، إنها عايشة', 'Go 🚀 now', ''];
  const opts = [{}, { cursor: 'underscore', blink: 0 }, { cursor: 'block', keep: false }, { cursor: 'none' }, { rhythm: 100, exit: 'backspace' }, { cursor: 'arrow', rhythm: 0, blink: 4 }];
  for (const o of opts) {
    const args = ARGS(o);
    const expr = TW.expression(args, 1);
    assert.ok(!/[^\x00-\x7f]/.test(expr), 'ASCII only');
    assert.match(expr, /^\/\/ MOE Typewriter/);
    const ref = TW.optsOf(args, 1);
    for (const s of texts) for (const p of [0, 13, 50, 99.9, 100]) for (const t of [0.5, 1.2, 2.6, 4, 9]) assert.equal(runExpr(expr, s, p, t), TW.textAt(s, p, t, ref), `${JSON.stringify(o)} ${s} ${p} ${t}`);
  }
});

test('the cursor is solid while typing and blinks while it waits; gone after the delete; kept or not after typing', () => {
  const o = TW.optsOf(ARGS({ blink: 2, rhythm: 0, exit: 'backspace', hold: 1, exitDuration: 1 }), 0); // typed 0–1.5, delete 2.5–3.5
  assert.equal(TW.textAt('Hello', 40, 0.6, o), 'He|');
  const waiting = [1.6, 1.9, 2.1, 2.4].map((t) => TW.textAt('Hello', 100, t, o));
  assert.ok(waiting.includes('Hello|') && waiting.includes('Hello '), `blinks during the hold: ${JSON.stringify(waiting)}`);
  assert.equal(TW.textAt('Hello', 0, 3.6, o), '', 'empty after the delete');
  const noKeep = TW.optsOf(ARGS({ keep: false }), 0);
  assert.equal(TW.textAt('Hello', 100, 2, noKeep), 'Hello');
  assert.equal(TW.textAt('Hello', 60, 0.8, TW.optsOf(ARGS({ cursor: 'none', rhythm: 0 }), 0)), 'Hel');
});

test('Rhythm: pauses after spaces and punctuation, deterministic; 0 is even; an emoji is never cut in half', () => {
  const s = 'Hi, you. Go now';
  const even = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => TW.count(s, p, 0));
  assert.deepEqual(even, [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => Math.floor(s.length * p / 100)));
  const human = [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => TW.count(s, p, 100));
  assert.notDeepEqual(human, even);
  assert.deepEqual(human, [10, 20, 30, 40, 50, 60, 70, 80, 90].map((p) => TW.count(s, p, 100)), 'the same every time');
  for (let p = 0; p <= 100; p += 2.5) { const out = TW.textAt('Go 🚀 now', p, 0.1, TW.optsOf(ARGS({ cursor: 'none' }), 0)); assert.ok(!/[\uD800-\uDBFF]$/.test(out), `no half emoji at ${p}: ${JSON.stringify(out)}`); }
});

test('keys: 0 → 100 % over Typing; with Delete, held then 100 → 0 %', () => {
  assert.deepEqual(TW.keys(ARGS({ duration: 2 })).map((k) => [k.t, k.v]), [[0, 0], [2, 100]]);
  assert.deepEqual(TW.keys(ARGS({ duration: 2, exit: 'backspace', hold: 1, exitDuration: 0.5 })).map((k) => [k.t, k.v]), [[0, 0], [2, 100], [3, 100], [3.5, 0]]);
});

test('on the mock: one MOE Typewriter slider keyed from the playhead, the expression on Source Text, the v1 animator removed; Restore puts it all back', async () => {
  const fx = studioComp([{ name: 'Title', text: 'Hello world', selected: true, transform: TA({ pos: [960, 540] }) }], { comp: { time: 1, frameRate: 25 } });
  const { services, comp } = await createTestServices(fx);
  const L = comp._layers.find((l) => l.name === 'Title');
  const r = await services.executor.run('quick.typewriter', ARGS({ duration: 2, exit: 'backspace' }));
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const P = L.property('ADBE Effect Parade');
  const names = []; for (let i = 1; i <= P.numProperties; i++) names.push(P.property(i).name);
  assert.deepEqual(names, ['MOE Typewriter']);
  const slider = P.property(1).property(1);
  assert.equal(slider.numKeys, 4);
  assert.equal(+slider.keyTime(1).toFixed(3), 1);
  assert.match(L.property('ADBE Text Properties').property('ADBE Text Document').expression, /MOE Typewriter/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(L.property('ADBE Effect Parade').numProperties, 0);
  assert.equal(L.property('ADBE Text Properties').property('ADBE Text Document').expression, '');
});
