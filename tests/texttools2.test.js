'use strict';
/**
 * v1.16 Text tools 2 (docs/features/TEXT_TOOLS.md): Word Rotator, Caption Box, Karaoke, Gradient Text, Outline Draw,
 * Fit to Frame, Echo Stack, Line Bars, Case & Clean, Text Lens — the maths (textPlans2.js; its expressions are run
 * here against the reference) and each tool on the mock, with its Restore. Mock results, not After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const S = require('../extension/core/schema');
const P2 = require('../extension/features/text/textPlans2');
const T2 = require('../extension/features/text/textTools2');

const defs = (tool, o) => Object.assign(S.defaults(tool.params), o || {});
const comp = (text, o = {}) => studioComp([{ name: 'Title', selected: true, text, measure: true, transform: TA({ pos: [960, 540] }) }], { comp: Object.assign({ time: 1, frameRate: 25 }, o) });
const setup = async (text) => { const s = await createTestServices(comp(text)); return Object.assign(s, { L: s.comp._layers.find((l) => l.name === 'Title') }); };
const anims = (L) => { const A = L.property('ADBE Text Properties').property('ADBE Text Animators'); const o = []; for (let i = 1; i <= A.numProperties; i++) o.push(A.property(i)); return o; };
const ok = (r) => assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
const run = (expr, env) => new Function(...Object.keys(env), expr.replace(/\n([^\n]*)$/, '\nreturn $1'))(...Object.values(env)); // eslint-disable-line no-new-func

test('Word Rotator: the expressions ARE the reference (word, amount, direction) at every moment; ASCII only', () => {
  const o = P2.rotator.opts({ hold: 1, trans: 0.5 }, ['videos', 'apps', 'براندز'], 1);
  for (const e of [P2.rotator.sourceExpr(o), P2.rotator.amountExpr(o), P2.rotator.positionExpr(o)]) { assert.ok(!/[^\x00-\x7f]/.test(e)); assert.match(e, /^\/\/ MOE Rotator/); }
  for (let t = 0; t <= 6; t += 0.07) {
    assert.equal(run(P2.rotator.sourceExpr(o), { time: t }), P2.rotator.word(o, t));
    assert.equal(run(P2.rotator.amountExpr(o), { time: t }), P2.rotator.amount(o, t));
    assert.deepEqual(run(P2.rotator.positionExpr(o), { time: t, value: [0, 60, 0] }), [0, 60 * P2.rotator.sign(o, t), 0]);
  }
  assert.deepEqual(['videos', 'apps', 'براندز', 'videos'].map((w, i) => P2.rotator.word(o, 1 + 1.5 * i + 0.75)), ['videos', 'apps', 'براندز', 'videos'], 'cycles, in order, and loops');
  assert.equal(P2.rotator.amount(o, 1.75), 0, 'at rest in the middle of its time');
  assert.deepEqual(P2.rotator.words('ignored', 'a, b ,c'), ['a', 'b', 'c']);
  assert.deepEqual(P2.rotator.words('one\ntwo', ''), ['one', 'two']);
});

test('Text Lens: the selector expression swells the letters under the lens like the reference (a Gaussian)', () => {
  const expr = P2.lens.amountExpr(22);
  assert.match(expr, /^\/\/ MOE Lens/);
  assert.match(expr, /mul\(selectorValue/, 'vector maths through mul (CLAUDE.md)');
  for (const c of [0, 0.3, 0.71]) for (let i = 1; i <= 10; i++) {
    const got = run(expr, { effect: () => () => ({ value: c * 100 }), textIndex: i, textTotal: 10, selectorValue: [100, 100, 100], mul: (a, k) => a.map((x) => x * k) });
    assert.ok(Math.abs(got[0] / 100 - P2.lens.at(i, 10, c, 0.22)) < 1e-9);
  }
  assert.ok(P2.lens.at(5, 10, 0.45, 0.2) > 0.99 && P2.lens.at(1, 10, 0.45, 0.2) < 0.01, 'full under the lens, none far from it');
});

test('Case & Clean and Fit maths', () => {
  assert.equal(P2.caseClean('make it move', 'title'), 'Make It Move');
  assert.equal(P2.caseClean('hello. this is it', 'sentence'), 'Hello. This is it');
  assert.equal(P2.caseClean('  a   b \n\n\n c  ', 'clean'), 'a b\n\nc');
  assert.equal(P2.caseClean('مرحبا', 'upper'), 'مرحبا', 'Arabic has no case — unchanged');
  const f = P2.fit({ left: -100, top: -80, width: 400, height: 100 }, { width: 1920, height: 1080 }, { width: 90, center: true });
  assert.deepEqual(f.scale, [432, 432]); assert.deepEqual(f.anchor, [100, -30]); assert.deepEqual(f.position, [960, 540]);
  assert.equal(P2.fit({ left: 0, top: 0, width: 400, height: 400 }, { width: 1920, height: 1080 }, { width: 100, mode: 'box' }).scale[0], 270, 'inside the frame: the height wins');
});

test('Word Rotator on the mock: MOE Rotator animator (no keys), three expressions, Restore', async () => {
  const { services, L } = await setup('videos\napps\nbrands');
  const r = await services.executor.run('text.rotator', defs(T2.rotator));
  ok(r);
  assert.equal(anims(L)[0].name, 'MOE Rotator');
  assert.match(L.property('ADBE Text Properties').property('ADBE Text Document').expression, /^\/\/ MOE Rotator/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(anims(L).length, 0);
  assert.equal(L.property('ADBE Text Properties').property('ADBE Text Document').expression, '');
});

test('Caption Box and Line Bars on the mock: one MOE shape layer under the text, parented to it, live size / one bar per line; Restore', async () => {
  const { services, comp: c, L } = await setup('Breaking news\nsecond line');
  const r = await services.executor.run('text.captionBox', defs(T2.captionBox));
  ok(r);
  const box = c._layers.find((l) => /^MOE Box · Title/.test(l.name));
  assert.ok(box && box.parent === L, 'parented to the text');
  assert.ok(c._layers.indexOf(box) > c._layers.indexOf(L), 'under the text');
  const size = box.property('ADBE Root Vectors Group').property(1).property('ADBE Vectors Group').property(1).property('ADBE Vector Rect Size');
  assert.match(size.expression, /sourceRectAtTime/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.ok(!c._layers.some((l) => /^MOE Box/.test(l.name)));
  const r2 = await services.executor.run('text.lineBars', defs(T2.lineBars));
  ok(r2);
  const bars = c._layers.find((l) => /^MOE Bars · Title/.test(l.name));
  assert.equal(bars.property('ADBE Root Vectors Group').numProperties, 2, 'a bar per line');
  // v1.24.7: each bar is behind its own line (group: position + scale × (point − anchor)), and it was at the text's origin before
  const lines = (await services.host.call('text.lineRects', { compId: c.id, layerId: L.id })).lines;
  lines.forEach((l, i) => {
    const g = bars.property('ADBE Root Vectors Group').property(i + 1), tr = g.property('ADBE Vector Transform Group'), rc = g.property('ADBE Vectors Group').property(1).property('ADBE Vector Rect Position').value;
    [0, 1].forEach((k) => { const at = tr.property('ADBE Vector Position').value[k] + rc[k] - tr.property('ADBE Vector Anchor').value[k]; assert.ok(Math.abs(at - l.box[k] - l.box[k + 2] / 2) < 0.01, `bar ${i + 1} axis ${k}: ${at}`); });
  });
  assert.equal(bars.property('ADBE Root Vectors Group').property(1).property('ADBE Vector Transform Group').property('ADBE Vector Scale').numKeys, 2);
});

test('Karaoke, Gradient, Lens on the mock: their animators, linear karaoke keys, the Lens expression selector + slider; Restore', async () => {
  const { services, L } = await setup('this is how it moves');
  ok(await services.executor.run('text.karaoke', defs(T2.karaoke, { duration: 2 })));
  const k = anims(L).find((a) => a.name === 'MOE Karaoke');
  const end = k.property('ADBE Text Selectors').property(1).property('ADBE Text Percent End');
  assert.deepEqual([end.keyValue(1), end.keyValue(2)], [0, 100]);
  const g = await services.executor.run('text.gradient', defs(T2.gradient, { motion: 'flow' }));
  ok(g);
  assert.deepEqual(anims(L).map((a) => a.name).filter((n) => /Gradient/.test(n)), ['MOE Gradient A', 'MOE Gradient B']);
  const lr = await services.executor.run('text.lens', defs(T2.lens));
  ok(lr);
  const lens = anims(L).find((a) => a.name === 'MOE Lens');
  const sel = lens.property('ADBE Text Selectors').property(1);
  assert.equal(sel.matchName, 'ADBE Text Expressible Selector');
  assert.match(sel.property('ADBE Text Expressible Amount').expression, /^\/\/ MOE Lens/);
  assert.equal(L.property('ADBE Effect Parade').property(1).name, 'MOE Lens');
  assert.ok((await services.executor.restore(lr.checkpointId)).ok);
  assert.ok(!anims(L).some((a) => a.name === 'MOE Lens'));
  assert.equal(L.property('ADBE Effect Parade').numProperties, 0);
});

test('Outline Draw on the mock: After Effects\' Create Shapes from Text, fills off, one MOE Draw trim + stroke, the text fills in; Restore', async () => {
  const { services, comp: c, L } = await setup('DRAW');
  const r = await services.executor.run('text.outlineDraw', defs(T2.outlineDraw));
  ok(r);
  const o = c._layers.find((l) => /^MOE Outline · Title/.test(l.name));
  assert.ok(o);
  const R = o.property('ADBE Root Vectors Group');
  const names = []; for (let i = 1; i <= R.numProperties; i++) names.push(R.property(i).name);
  assert.ok(names.includes('MOE Draw') && names.includes('MOE Stroke'));
  assert.equal(R.property(1).property('ADBE Vectors Group').property(2).enabled, false, 'a letter\'s fill is off');
  assert.equal(L.enabled, true, 'the text stays on — it fills in');
  assert.equal(L.property('ADBE Transform Group').property('ADBE Opacity').numKeys, 3);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.ok(!c._layers.some((l) => /^MOE Outline/.test(l.name)));
  assert.equal(L.property('ADBE Transform Group').property('ADBE Opacity').numKeys, 0);
});

test('Echo, Fit, Case & Clean on the mock; Restore puts each back', async () => {
  const { services, comp: c, L } = await setup('make it move');
  const e = await services.executor.run('text.echo', defs(T2.echo, { count: 3 }));
  ok(e);
  const copies = c._layers.filter((l) => /^MOE Echo \d · Title/.test(l.name));
  assert.equal(copies.length, 3);
  assert.ok(copies[1].startTime > copies[0].startTime, 'each later');
  assert.ok((await services.executor.restore(e.checkpointId)).ok);
  assert.equal(c._layers.filter((l) => /^MOE Echo/.test(l.name)).length, 0);
  const f = await services.executor.run('text.fitFrame', defs(T2.fitFrame));
  ok(f);
  assert.notDeepEqual(Array.from(L.property('ADBE Transform Group').property('ADBE Scale').value), [100, 100]);
  assert.ok((await services.executor.restore(f.checkpointId)).ok);
  assert.deepEqual(Array.from(L.property('ADBE Transform Group').property('ADBE Scale').value).slice(0, 2), [100, 100]);
  const cc = await services.executor.run('text.caseClean', defs(T2.caseClean, { mode: 'title' }));
  ok(cc);
  assert.equal(String(L.property('ADBE Text Properties').property('ADBE Text Document').value.text), 'Make It Move');
  assert.ok((await services.executor.restore(cc.checkpointId)).ok);
  assert.equal(String(L.property('ADBE Text Properties').property('ADBE Text Document').value.text), 'make it move');
});

test('every new tool validates with its defaults and sits in the Animate plugin', () => {
  const scope = require('fs').readFileSync(require('path').join(__dirname, '..', 'extension', 'app', 'ui', 'scope.js'), 'utf8');
  for (const t of Object.values(T2)) { assert.ok(S.validateArgs(t.params, S.defaults(t.params)).ok, t.id); assert.ok(scope.includes(`'${t.id}'`), t.id); }
});
