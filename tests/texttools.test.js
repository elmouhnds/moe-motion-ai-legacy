'use strict';
/**
 * v1.15 Text tools (docs/features/TEXT_TOOLS.md): Split Text (words / lines / letters), Kashida Stretch (the expression
 * IS the reference), Text on Path (After Effects' Path Options on a shape MOE draws or your mask), Highlight Word.
 * Mock results — the After Effects behaviour is still to be checked on the owner's machine.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const S = require('../extension/core/schema');
const SPL = require('../extension/features/text/split');
const KA = require('../extension/features/text/kashida');
const TP = require('../extension/features/text/textPath');
const TT = require('../extension/features/text/textTools');

const defs = (tool, o) => Object.assign(S.defaults(tool.params), o || {});
const comp = (text, o = {}) => studioComp([{ name: 'Title', selected: true, text, measure: true, transform: TA({ pos: [960, 540] }) }], { comp: { time: o.time || 1, frameRate: 25 } });
const named = (c, re) => c._layers.filter((l) => re.test(l.name));

test('split.js counts the pieces exactly like the host cuts them (tokensOf): words, lines, letters; Arabic never into letters', () => {
  assert.deepEqual(SPL.pieces('Make it\n  move  ', 'words').map((p) => p.text), ['Make', 'it', 'move']);
  assert.deepEqual(SPL.pieces('Make it\n  move  ', 'lines').map((p) => p.text), ['Make it', 'move']);
  assert.equal(SPL.pieces('Hi you', 'letters').length, 5);
  const ar = SPL.plan('حركة تحس', 'letters');
  assert.equal(ar.by, 'words'); assert.equal(ar.switched, true); assert.equal(ar.count, 2);
  const host = fs.readFileSync(path.join(__dirname, '..', 'extension', 'host', 'ops', 'text.jsx'), 'utf8');
  assert.match(host, /if \(by === 'lines'\)/, 'the host cuts lines too');
});

test('Split Text on the mock: one layer per line / word, named MOE Line n / MOE Word n, selected; the original hidden; Restore puts it back', async () => {
  for (const [by, re, n] of [['lines', /^MOE Line \d+ /, 2], ['words', /^MOE Word \d+ /, 4]]) {
    const { services, comp: c } = await createTestServices(comp('Make it\nmove now'));
    const src = c._layers.find((l) => l.name === 'Title');
    const r = await services.executor.run('text.splitLayers', defs(TT.splitLayers, { by }));
    assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
    const pieces = named(c, re);
    assert.equal(pieces.length, n, by);
    assert.ok(pieces.every((p) => p.selected), 'the pieces are selected');
    assert.equal(src.enabled, false, 'the original is hidden, not deleted');
    assert.ok((await services.executor.restore(r.checkpointId)).ok);
    assert.equal(named(c, re).length, 0);
    assert.equal(src.enabled, true);
  }
});

test('Kashida: joins after forward-joining letters only, never inside lam-alef or between a letter and its harakat; the expression IS the reference', () => {
  assert.equal(KA.stretch('محمد رسول الله', 2, 'word'), 'محمــد رســول اللــه');
  assert.equal(KA.stretch('السلام', 1, 'all'), 'الـسـلام', 'no kashida in لا');
  assert.equal(KA.stretch('بِسْمِ', 1, 'word'), 'بِسْـمِ', 'after the sukun, never before it');
  assert.equal(KA.stretch('دار وزر', 3, 'all'), 'دار وزر', 'د ا ر و ز never join forward');
  assert.equal(KA.stretch('Hello', 3), 'Hello');
  // the expression runs the same code (ASCII only, tagged)
  const expr = KA.expression({ place: 'word' });
  assert.ok(!/[^\x00-\x7f]/.test(expr));
  assert.match(expr, /^\/\/ MOE Kashida/);
  const run = (s, v) => new Function('text', 'effect', expr.replace(/\n(moeKashida\(text[^\n]*)$/, '\nreturn $1'))({ sourceText: { toString: () => s } }, () => () => ({ value: v })); // eslint-disable-line no-new-func
  for (const s of ['محمد رسول الله', 'مو موشن', 'بِسْمِ اللَّهِ الرَّحْمَنِ', 'Hello عالم']) for (const v of [0, 0.5, 1, 2.5, 7]) assert.equal(run(s, v), KA.stretch(s, v, 'word'), `${s} ${v}`);
  // a fraction grows the stretch one join at a time
  const a = KA.stretch('محمد رسول الله', 1.34, 'word');
  assert.equal((a.match(/ـ/g) || []).length, 4);
});

test('Kashida v1.19: where in the word (right / middle / left / every join) and which words (every / first / last); the expression IS the reference for each', () => {
  const s = 'محمد رسول الله';
  assert.equal(KA.stretch(s, 2, 'start'), 'مــحمد رســول الــله', 'right = the first join of each word');
  assert.equal(KA.stretch(s, 2, 'middle'), 'محــمد رســول الــله', 'the middle join');
  assert.equal(KA.stretch(s, 2, 'word'), 'محمــد رســول اللــه', 'left = the last join (the v1.15 default, unchanged)');
  assert.equal(KA.stretch(s, 2, 'start', 'first'), 'مــحمد رسول الله', 'only the first (rightmost) word');
  assert.equal(KA.stretch(s, 2, 'word', 'last'), 'محمد رسول اللــه', 'only the last (leftmost) word');
  assert.equal(KA.stretch(s, 1, 'all', 'last'), 'محمد رسول الـلـه', 'every join of the last word');
  assert.equal(KA.stretch('دار محمد', 1, 'start', 'first'), 'دار مـحمد', 'the first word that CAN stretch (دار has no join)');
  assert.equal(KA.stretch(s, 2, 'nonsense', 'nonsense'), KA.stretch(s, 2, 'word', 'all'), 'an unknown value falls back to the default');
  assert.deepEqual(KA.PLACES.map((p) => p.value), ['start', 'middle', 'word', 'all']);
  assert.deepEqual(KA.WORDS.map((w) => w.value), ['all', 'first', 'last']);
  for (const p of KA.PLACES) for (const w of KA.WORDS) {
    const expr = KA.expression({ place: p.value, words: w.value });
    const run = (t, v) => new Function('text', 'effect', expr.replace(/\n(moeKashida\(text[^\n]*)$/, '\nreturn $1'))({ sourceText: { toString: () => t } }, () => () => ({ value: v })); // eslint-disable-line no-new-func
    for (const t of ['محمد رسول الله', 'بِسْمِ اللَّهِ الرَّحْمَنِ', 'Hello عالم', 'السلام عليكم']) for (const v of [0, 0.5, 2.5]) assert.equal(run(t, v), KA.stretch(t, v, p.value, w.value), `${p.value}/${w.value} ${t} ${v}`);
    assert.ok(/^[\x00-\x7f]*$/.test(expr), 'the expression is ASCII');
  }
});

test('Kashida tool: the new choices are params with their defaults (old tiles keep the left / every-word stretch)', () => {
  assert.equal(TT.kashida.params.place.default, 'word');
  assert.equal(TT.kashida.params.words.default, 'all');
  assert.deepEqual(TT.kashida.params.words.options.map((o) => o.value), ['all', 'first', 'last']);
  const ctx = { comp: { id: 1, time: 0 }, layers: [{ id: 1, name: 'T', type: 'text', text: 'محمد رسول الله' }] };
  const p = TT.kashida.prepare({ amount: 2, place: 'start', words: 'first', style: 'pulse', duration: 1 }, ctx);
  assert.ok(p.ok);
  assert.match(p.preview.summary, /right of the word · first word/);
  assert.equal(p.preview.items[0], 'T: مــحمد رسول الله');
});

test('Kashida on the mock: MOE Kashida slider keyed (stretch & back), the Source Text expression; Latin text is refused; Restore', async () => {
  const { services, comp: c } = await createTestServices(comp('محمد رسول الله'));
  const L = c._layers.find((l) => l.name === 'Title');
  const r = await services.executor.run('text.kashida', defs(TT.kashida, { style: 'pulse', amount: 3 }));
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const slider = L.property('ADBE Effect Parade').property(1).property(1);
  assert.equal(slider.numKeys, 3);
  assert.deepEqual([slider.keyValue(1), slider.keyValue(2), slider.keyValue(3)], [0, 3, 0]);
  assert.match(L.property('ADBE Text Properties').property('ADBE Text Document').expression, /^\/\/ MOE Kashida/);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(L.property('ADBE Effect Parade').numProperties, 0);
  const { services: s3, comp: c3 } = await createTestServices(comp('محمد رسول الله'));
  const r3 = await s3.executor.run('text.kashida', defs(TT.kashida, { place: 'start', words: 'last' }));
  assert.equal(r3.status, 'success', JSON.stringify(r3.verification || r3.errors));
  assert.match(c3._layers.find((l) => l.name === 'Title').property('ADBE Text Properties').property('ADBE Text Document').expression, /"start", "last"\);$/);
  const { services: s2 } = await createTestServices(comp('Hello world'));
  const r2 = await s2.executor.run('text.kashida', defs(TT.kashida));
  assert.notEqual(r2.status, 'success');
  assert.match(JSON.stringify(r2.errors || r2), /for Arabic text/);
});

test('Text on Path maths: each shape is sized from the text, the text sits in the middle, a travel crosses the whole path', () => {
  const rect = { left: -200, top: -70, width: 400, height: 80 };
  for (const k of ['arc', 'wave', 'circle', 'scurve', 'line']) {
    const s = TP.shape(k, rect, { bend: 50 });
    const L = TP.length(s);
    assert.ok(L > 400, `${k}: longer than the text (${L})`);
    assert.equal(s.closed, k === 'circle');
    const m = TP.margins({ pathLength: L, textWidth: 400, motion: 'none' });
    assert.ok(Math.abs(m.rest - (L - 400) / 2) < 0.01, 'centred');
  }
  assert.ok(Math.abs(TP.length(TP.shape('circle', rect)) - 400 * 1.18) < 1, 'a circle a little longer than the text');
  const t = TP.margins({ pathLength: 600, textWidth: 400, motion: 'travel', duration: 2 });
  assert.deepEqual(t.keys.map((k) => [k.t, k.v]), [[0, -400], [2, 600]]);
  assert.equal(TP.margins({ pathLength: 600, textWidth: 400, rtl: true }).prop, 'ADBE Text Last Margin', 'Arabic is laid from the path\'s end');
});

test('Text on Path on the mock: a MOE Path mask (mode None), Path Options › Path points at it, margin keys for a travel; your own mask; Restore', async () => {
  const { services, comp: c } = await createTestServices(comp('Motion on a path'));
  const L = c._layers.find((l) => l.name === 'Title');
  const r = await services.executor.run('text.onPath', defs(TT.onPath, { kind: 'wave', motion: 'travel', duration: 2 }));
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const M = L.property('ADBE Mask Parade');
  assert.equal(M.numProperties, 1);
  assert.equal(M.property(1).name, 'MOE Path');
  const po = L.property('ADBE Text Properties').property('ADBE Text Path Options');
  assert.equal(po.property('ADBE Text Path').value, 1);
  assert.equal(po.property('ADBE Text First Margin').numKeys, 2);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  assert.equal(L.property('ADBE Mask Parade').numProperties, 0, 'the MOE Path mask went');
  assert.equal(L.property('ADBE Text Properties').property('ADBE Text Path Options').property('ADBE Text First Margin').numKeys, 0);
  // "My mask" with no mask: said before anything is written
  const r2 = await services.executor.run('text.onPath', defs(TT.onPath, { kind: 'mask' }));
  assert.notEqual(r2.status, 'success');
  assert.match(JSON.stringify(r2.errors || r2), /no mask/);
});

test('Highlight Word on the mock: a MOE Highlight animator by words (Units = Index), the colour, Amount 0 → 100 %', async () => {
  const { services, comp: c } = await createTestServices(comp('Make it move today'));
  const L = c._layers.find((l) => l.name === 'Title');
  const r = await services.executor.run('text.highlight', defs(TT.highlight, { word: 2, count: 2, color: '#00AAFF' }));
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const A = L.property('ADBE Text Properties').property('ADBE Text Animators').property(1);
  assert.equal(A.name, 'MOE Highlight');
  const sel = A.property('ADBE Text Selectors').property(1), adv = sel.property('ADBE Text Range Advanced');
  assert.equal(adv.property('ADBE Text Range Units').value, 2);
  assert.equal(adv.property('ADBE Text Range Type2').value, 3);
  assert.deepEqual([sel.property('ADBE Text Index Start').value, sel.property('ADBE Text Index End').value], [1, 3]);
  const amt = adv.property('ADBE Text Selector Max Amount');
  assert.deepEqual([amt.keyValue(1), amt.keyValue(2)], [0, 100]);
  assert.deepEqual(Array.from(A.property('ADBE Text Animator Properties').property('ADBE Text Fill Color').value).slice(0, 3), [0, 0.667, 1]);
});

test('the four tools validate with their defaults and sit in the Animate plugin', () => {
  for (const t of Object.values(TT)) {
    assert.ok(S.validateArgs(t.params, S.defaults(t.params)).ok, t.id);
    assert.ok(require('fs').readFileSync(path.join(__dirname, '..', 'extension', 'app', 'ui', 'scope.js'), 'utf8').includes(`'${t.id}'`), `${t.id} in scope.js`);
  }
});
