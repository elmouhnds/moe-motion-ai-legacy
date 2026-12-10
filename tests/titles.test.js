'use strict';
/**
 * v1.14 Titles (docs/features/TEXT_TITLES.md): the owner's twelve Text Motion Preset .ffx files made into one engine —
 * In · Hold · Out as named animators with real keys (features/text/titles.js), run on the mock through the real host.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const TL = require('../extension/features/text/titles');
const sim = require('../extension/features/text/preview');
const S = require('../extension/core/schema');
const { title } = require('../extension/features/text/titleTool');

const comp = (text = 'Motion that feels alive', o = {}) => studioComp([{ name: 'Title', text, selected: true, transform: TA({ pos: [960, 540] }), inPoint: 0, outPoint: o.outPoint || 10 }], { comp: { time: 1, frameRate: 25 } });
const animOf = (L, name) => { const A = L.property('ADBE Text Properties').property('ADBE Text Animators'); for (let i = 1; i <= A.numProperties; i++) if (A.property(i).name === name) return A.property(i); return null; };
const namesOf = (L) => { const A = L.property('ADBE Text Properties').property('ADBE Text Animators'); const o = []; for (let i = 1; i <= A.numProperties; i++) o.push(A.property(i).name); return o; };
const run = async (args, text, o) => {
  const s = await createTestServices(comp(text, o));
  const r = await s.services.executor.run('text.title', Object.assign(S.defaults(title.params), args));
  return Object.assign(s, { r, L: s.comp._layers.find((l) => l.name === 'Title') });
};

test('Motion Ease → After Effects key influence draws the presets\' own power curve (≤ 0.06 of the move)', () => {
  for (let e = 0; e <= 100; e += 5) {
    const inf = TL.influenceFor(e);
    let err = 0;
    for (let i = 1; i < 40; i++) { const u = i / 40; err = Math.max(err, Math.abs(sim.bezierEase(u, inf, inf) - TL.powerEase(u, e))); }
    assert.ok(err <= 0.06, `ease ${e}: influence ${inf.toFixed(1)} is ${err.toFixed(3)} off`);
  }
});

test('eleven titles from the twelve presets (05, the Typewriter, became the Typewriter tool); every one builds and is hidden → shown → hidden', () => {
  assert.equal(TL.TITLES.length, 11);
  assert.deepEqual(TL.TITLES.map((t) => t.from).sort((a, b) => a - b), [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12]);
  for (const T of TL.TITLES) {
    const b = TL.build(T, { fd: 1 / 25 });
    const text = 'Motion that feels alive';
    const at = (t) => TL.frameAt(b, text, t).filter((u) => !u.space);
    const shown = (u) => u.op > 0.98 && Math.abs(u.dx) < 1 && Math.abs(u.dy) < 1 && Math.abs(u.sx - 1) < 0.01 && Math.abs(u.sy - 1) < 0.01 && u.blur < 0.5;
    const hidden = (u) => u.op < 0.02 || u.sx < 0.05 || u.sy < 0.05 || Math.hypot(u.dx, u.dy) > 60 || u.blur > 5;
    assert.ok(at(-0.01).every(hidden), `${T.id}: hidden before the In`);
    const mid = b.timing.reveal + b.timing.hold / 2;
    assert.ok(at(mid).every(shown), `${T.id}: every unit at rest during the Hold — ${JSON.stringify(at(mid).find((u) => !shown(u)))}`);
    assert.ok(at(b.timing.end + 0.01).every(hidden), `${T.id}: hidden after the Out`);
    // no two keys of one track on the same frame (After Effects would merge them)
    for (const A of b.animators) for (let i = 1; i < A.spec.keys.list.length; i++) assert.ok(A.spec.keys.list[i].t - A.spec.keys.list[i - 1].t >= 1 / 25 - 1e-9, `${T.id} ${A.name}: keys a frame apart`);
    // only MOE names
    for (const A of b.animators) assert.ok(TL.ALL_NAMES.includes(A.name), A.name);
  }
});

test('letter titles switch to words for Arabic (letters stay joined); word titles never do', () => {
  for (const T of TL.TITLES) {
    const b = TL.build(T, { arabic: true });
    assert.equal(b.switchedToWords, !T.arabicSafe, T.id);
    if (!T.arabicSafe) assert.ok(b.animators.every((A) => A.spec.selector.advanced.basedOn >= 3), `${T.id}: by words in Arabic`);
  }
});

test('the accent sweep: −100 → Tint at 1.1 × reveal, held, then 100 with the Out; none without the Out', () => {
  const b = TL.build(TL.byId('glide'), { accent: true, accentColor: '#00AAFF', spread: 40 });
  const A = b.animators.find((a) => a.name === 'MOE Accent');
  assert.deepEqual(A.spec.keys.list.map((k) => [k.t, k.v]), [[0, -100], [1.1, 40], [2, 40], [3, 100]]);
  assert.deepEqual(A.spec.props[0].value, [0, 0.667, 1, 1]);
  const noOut = TL.build(TL.byId('glide'), { accent: true, exit: 0 });
  assert.equal(noOut.animators.find((a) => a.name === 'MOE Accent').spec.keys.list.length, 2);
  assert.ok(!noOut.animators.some((a) => a.kind === 'out'));
});

test('Text Title on the mock: every animator written with its keys on the frame grid, read back by value; one Ctrl+Z; Restore removes them', async () => {
  const { r, L, env, services } = await run({ titleId: 'glide', accent: true });
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  assert.deepEqual(namesOf(L).sort(), ['MOE Accent', 'MOE In', 'MOE In Drift', 'MOE Out', 'MOE Out Drift']);
  const drift = animOf(L, 'MOE In Drift');
  const amt = drift.property('ADBE Text Selectors').property(1).property('ADBE Text Range Advanced').property('ADBE Text Selector Max Amount');
  assert.equal(amt.numKeys, 2);
  assert.deepEqual([amt.keyValue(1), amt.keyValue(2)], [100, 0]);
  assert.equal(+amt.keyTime(1).toFixed(3), 1, 'from the playhead');
  const inA = animOf(L, 'MOE In');
  assert.deepEqual(Array.from(inA.property('ADBE Text Animator Properties').property('ADBE Text Position 3D').value), [350, 0, 0]);
  if (env && env.undo) assert.ok(env.undo.entries.filter((e) => /Glide/.test(e)).length <= 1, 'one undo step');
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.deepEqual(namesOf(L), []);
});

test('"At layer end": the Out finishes on the layer\'s Out point; running again replaces (never a second copy) and drops animators the new title has none of', async () => {
  const s = await run({ titleId: 'glide', until: 'layer' }, 'Motion that feels alive', { outPoint: 6 });
  assert.equal(s.r.status, 'success', JSON.stringify(s.r.verification || s.r.errors));
  const off = animOf(s.L, 'MOE Out').property('ADBE Text Selectors').property(1).property('ADBE Text Percent Offset');
  assert.equal(+off.keyTime(off.numKeys).toFixed(3), 6);
  const r2 = await s.services.executor.run('text.title', Object.assign(S.defaults(title.params), { titleId: 'zoom' }));
  assert.equal(r2.status, 'success', JSON.stringify(r2.verification || r2.errors));
  assert.deepEqual(namesOf(s.L).sort(), ['MOE In', 'MOE Out'], 'Zoom Words has no drift: the Glide drifts went');
});

test('Jitter Drop writes its Wiggly Selector; Arabic text gets words; a locked layer is refused before writing', async () => {
  const j = await run({ titleId: 'jitter' });
  assert.equal(j.r.status, 'success', JSON.stringify(j.r.verification || j.r.errors));
  const w = animOf(j.L, 'MOE In Drift').property('ADBE Text Selectors').property(2);
  assert.equal(w.matchName, 'ADBE Text Wiggly Selector');
  const a = await run({ titleId: 'lift' }, 'حركة تحس إنها عايشة');
  assert.equal(a.r.status, 'success');
  const based = animOf(a.L, 'MOE In').property('ADBE Text Selectors').property(1).property('ADBE Text Range Advanced').property('ADBE Text Range Type2').value;
  assert.equal(based, 3);
  const p = title.prepare(S.defaults(title.params), { comp: { frameDuration: 1 / 25, time: 0 }, layers: [{ id: 1, name: 'T', type: 'text', locked: true, text: 'x', inPoint: 0, outPoint: 5 }] });
  assert.equal(p.ok, false);
  assert.match(p.error, /locked/);
});

test('the tool\'s schema: every title is an option, the args validate, and the card names what it writes', () => {
  assert.deepEqual(title.params.titleId.options.map((o) => o.value), TL.TITLES.map((t) => t.id));
  for (const T of TL.TITLES) assert.ok(S.validateArgs(title.params, Object.assign(S.defaults(title.params), { titleId: T.id, reveal: T.reveal, exit: T.exit, ease: T.ease })).ok, T.id);
});
