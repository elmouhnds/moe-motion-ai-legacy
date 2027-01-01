'use strict';
/**
 * v1.47 the Director (docs/features/DIRECTOR.md) on the REAL host .jsx and the mock. This proves the logic, not After Effects:
 * pictures through the Render Queue and one Ctrl+Z are proven there by the Tool Check (features/selftest/toolChecks.js).
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { keyVisual, nestedVisual, TA } = require('./fixtures/layout');
const { studioComp } = require('./fixtures/studio');
const M = require('../extension/features/director/model'), T = require('../extension/features/director/talk'), SEE = require('../extension/features/director/see');
const { createSession } = require('../extension/features/director/session');

const J = JSON.stringify, names = (s) => s.env.project._items.map((i) => i.name), layer = (s, n) => s.comp._layers.find((l) => l.name === n);
const state = (s) => J(s.comp._layers.map((l) => { const g = l.property('ADBE Transform Group'); return [l.name, l.enabled, l.startTime, l.inPoint, l.outPoint, l.parent && l.parent.name, ['ADBE Position', 'ADBE Scale', 'ADBE Opacity'].map((m) => { const p = g.property(m); return [p.value, p.numKeys, Array.from({ length: p.numKeys }, (_, i) => [p.keyTime(i + 1), p.keyValue(i + 1)])]; }), l.property('ADBE Effect Parade') ? l.property('ADBE Effect Parade').numProperties : 0]; }));
const look = async (s, mode, fixes, sig) => s.services.executor.run('director.look', { mode, fixes: J(fixes || []), sig });
const apply = async (s, fixes, sig) => s.services.executor.run('director.apply', { fixes: J(fixes), sig }, { origin: 'agent', approved: true });
const base = async (s) => { const r = await look(s, 'read'); assert.equal(r.status, 'success', (r.errors || []).join()); return r.result.base; };

test('he looks: eight pictures of the comp, and nothing of his stays in it or in the project', async () => {
  const s = await createTestServices(keyVisual()), was = state(s), b = await base(s);
  assert.deepEqual(b.els.map((e) => [e.name, e.kind, e.bg]), [['Logo', 'av', false], ['Headline', 'text', false], ['Product', 'av', false], ['CTA', 'av', false], ['BG', 'solid', true]]);
  assert.deepEqual([b.els[1].m.from, b.els[1].m.dur, b.els[1].size], ['right', 1, 100]);
  const r = await look(s, 'look'); assert.equal(r.status, 'success'); assert.equal(r.result.pictures.files.length, 8); assert.ok(r.result.pictures.files.every((f) => s.platform.files.get(f).length > 0));
  assert.equal(state(s), was); assert.deepEqual(names(s), ['KV']); assert.equal(s.env.project.activeItem.name, 'KV');
});

test('a fix is tried on a copy, measured there, and the same writes on the comp are one Ctrl+Z; Restore is exact', async () => {
  const s = await createTestServices(keyVisual()), was = state(s), b = await base(s);
  const fixes = [{ el: 'e2', right: 94, y: 40, scale: 0.8, at: 0.4, from: 'up', color: 'dark' }, { el: 'e4', x: 50, y: 80, scale: 1.5, at: 1 }, { el: 'e1', front: true }, { el: 'e3', front: true }, { el: 'bg', shade: 'right' }];
  const t = await look(s, 'try', fixes, b.sig); assert.equal(t.status, 'success', J(t.errors)); assert.equal(state(s), was, 'the comp was not touched'); assert.deepEqual(names(s), ['KV']);
  const n = s.env.undo.entries.length, r = await apply(s, fixes, b.sig); assert.equal(r.status, 'success', J(r.errors || r.verification));
  assert.deepEqual(s.env.undo.entries.slice(n).filter((x) => !/temporary/.test(x)), ['MOE: Director']); assert.equal(s.env.undo.entries[s.env.undo.entries.length - 1], 'MOE: Director', 'the first Ctrl+Z takes his edits back, not a measurement');
  t.result.next.els.forEach((e, i) => { const q = r.result.next.els[i]; assert.ok(e.box.every((v, k) => Math.abs(v - q.box[k]) < 1), `${e.name}: what was seen is what is done`); });
  const shade = s.comp._layers.findIndex((l) => l.name === 'MOE Director Shade'); assert.equal(s.comp._layers[shade + 1].name, 'BG', 'the shade is right above the background');
  const q = await s.services.executor.restore(r.checkpointId); assert.ok(q.ok, J(q.errors)); assert.equal(state(s), was); assert.equal((await base(s)).sig, b.sig); assert.deepEqual(names(s), ['KV']);
});

test('an edit he cannot make here is dropped before anything is written, and the reason is said', async () => {
  const s = await createTestServices(studioComp([
    { name: 'Locked', locked: true, transform: TA({ pos: [300, 300] }), rect: { left: -50, top: -50, width: 100, height: 100 } },
    { name: 'Free', transform: TA({ pos: [900, 300] }), rect: { left: -50, top: -50, width: 100, height: 100 } }
  ], { comp: { name: 'C', time: 0 } }));
  const b = await base(s), L = b.els.find((e) => e.name === 'Locked'); assert.equal(L.why, 'مقفول'); assert.deepEqual([L.can.place, L.can.entrance, L.can.text], [false, false, false]);
  assert.equal(M.cleanFix({ el: L.el, x: 50, scale: 2, text: 'x' }, b), null); assert.equal(M.cleanFix({ el: 'e99', x: 50 }, b), null); assert.equal(M.cleanFix({ el: 'bg', shade: 'top' }, b), null, 'no background, no shade');
  const r = await apply(s, [{ el: L.el, x: 50 }], b.sig); assert.notEqual(r.status, 'success'); assert.equal(r.code, 'DIRECTOR_NOTHING');
});

test('a comp that changed since he looked is not written on; scrubbing is not a change', async () => {
  const s = await createTestServices(keyVisual()), b = await base(s); s.comp.time = 0.3; assert.equal((await base(s)).sig, b.sig, 'only the playhead moved');
  layer(s, 'CTA').property('ADBE Transform Group').property('ADBE Position').setValue([1000, 900]); const was = state(s), r = await apply(s, [{ el: 'e1', x: 50 }], b.sig); assert.equal(r.code, 'DIRECTOR_CHANGED'); assert.equal(state(s), was);
});

test('a parent moves with its children and its matte; words break into lines at their measured size; keys after the entrance stay in step', async () => {
  const later = TA({ pos: [600, 800] }); later[1] = Object.assign({}, later[1], { keys: [{ time: 0, value: [600, 900] }, { time: 0.5, value: [600, 800] }, { time: 4, value: [600, 800] }, { time: 5, value: [700, 800] }] });
  const s = await createTestServices(studioComp([
    { name: 'Group', transform: TA({ pos: [400, 300] }), rect: { left: -100, top: -50, width: 200, height: 100 } }, { name: 'Child', transform: TA({ pos: [0, 0] }), rect: { left: -40, top: -20, width: 80, height: 40 } }, { name: 'Matte', transform: TA({ pos: [400, 300] }), rect: { left: -100, top: -50, width: 200, height: 100 } },
    { name: 'Words', text: 'one two three four', transform: TA({ pos: [1200, 500] }), rect: { left: -300, top: -40, width: 600, height: 80 } }, { name: 'Late', transform: later, rect: { left: -50, top: -50, width: 100, height: 100 } }
  ], { comp: { name: 'C', time: 1, duration: 6 } }));
  layer(s, 'Child').parent = layer(s, 'Group'); layer(s, 'Group').setTrackMatte(layer(s, 'Matte'), 5013); const was = state(s), b = await base(s), E = (n) => b.els.find((e) => e.name === n);
  assert.equal(E('Matte'), undefined, 'a matte is not an element of its own'); assert.equal(E('Late').can.time, 'keys');
  const fixes = [{ el: E('Group').el, x: 50, y: 50, at: 1 }, { el: E('Words').el, lines: 2 }, { el: E('Late').el, at: 0.8 }], r = await apply(s, fixes, b.sig); assert.equal(r.status, 'success', J(r.errors || r.verification));
  assert.equal(layer(s, 'Matte').inPoint, layer(s, 'Group').inPoint); assert.equal(layer(s, 'Words').property('ADBE Text Properties').property('ADBE Text Document').value.text, 'one two\rthree four');
  const p = layer(s, 'Late').property('ADBE Transform Group').property('ADBE Position'); assert.deepEqual([1, 2, 3, 4].map((i) => Math.round(p.keyTime(i) * 100) / 100), [0.8, 1.32, 4, 5], 'only its entrance moved');
  assert.ok((await s.services.executor.restore(r.checkpointId)).ok); assert.equal(state(s), was); assert.equal(layer(s, 'Words').property('ADBE Text Properties').property('ADBE Text Document').value.text, 'one two three four');
});

test('a comp that is one pre-comp says to open the inside', async () => { const s = await createTestServices(nestedVisual()); assert.equal((await base(s)).note, 'inside'); });

test('a failure half way leaves no temporary comp', async () => {
  const s = await createTestServices(keyVisual()), b = await base(s), rq = s.env.project.renderQueue, real = rq.render; rq.render = () => { throw new Error('disk full'); };
  const r = await look(s, 'try', [{ el: 'e1', x: 50 }], b.sig); rq.render = real; assert.equal(r.status, 'failed'); assert.match(r.errors.join(), /disk full/); assert.deepEqual(names(s), ['KV']);
});

test('what comes back from Claude is checked: only known elements, only what they can take, inside the limits', async () => {
  const s = await createTestServices(keyVisual()), b = await base(s);
  const v = T.first({ verdict: 'x'.repeat(900), good: 3, issues: [{ title: 'أ', why: 'ب', kind: 'zzz', el: 'nope', t: 99, fix: [{ el: 'e1', x: 900, scale: 90, text: 'cannot', evil: 1 }, { el: 'e77', x: 1 }, null] }, null, { title: '' }, { title: 'fourth', fix: [] }] }, b);
  assert.equal(v.verdict.length, 180); assert.equal(v.issues.length, 1); assert.deepEqual([v.issues[0].kind, v.issues[0].el, v.issues[0].t], ['layout', 'e1', b.comp.dur]); assert.deepEqual(v.issues[0].fix, [{ el: 'e1', x: 98, scale: 3 }]);
  assert.equal(T.first({ issues: 'no' }, b), null); assert.deepEqual(T.own({ issues: [{ title: 'أ', frame: 40, box: [90, 90, 50, 50] }] }, 3).issues[0], { title: 'أ', why: '', do: '', frame: 3, fix: [], box: [90, 90, 10, 10] });
  assert.deepEqual(T.second({ say: 'ok', solved: [1, 9], adjust: [{ issue: 5, fix: [] }, { issue: 1, fix: [{ el: 'e1', y: 10 }] }] }, b, 2), { say: 'ok', solved: [1], adjust: [{ of: 0, fix: [{ el: 'e1', y: 10 }] }] });
  Object.values(T.SCHEMA).forEach((x) => { let opt = 0; const go = (n) => { if (n.type === 'object') { assert.equal(n.additionalProperties, false); opt += Object.keys(n.properties).length - n.required.length; Object.values(n.properties).forEach(go); } else if (n.items) go(n.items); }; go(x); assert.ok(opt <= 24, `${opt} optional fields`); });
  assert.ok(!/[A-Z]:\\|\/Users\//.test(J(M.tell(b))));
});

test('contrast is read from the picture around the letters, never from a guess', () => {
  const px = (v) => ({ w: 200, h: 100, data: new Uint8ClampedArray(200 * 100 * 4).fill(v) }), m = { comp: { w: 200, h: 100, fd: 0.04, dur: 4 }, els: [{ el: 'e1', kind: 'text', color: '#FFFFFF', rest: 1, out: 4, box: [60, 40, 140, 60] }] };
  assert.equal(SEE.contrast(m, [px(0), px(0)], [0, 2]).e1, 21); assert.equal(SEE.contrast(m, [px(0), px(255)], [0, 2]).e1, 1); assert.deepEqual(SEE.contrast(m, [px(0)], [0]), {}, 'not in the picture yet');
});

test('the TIFF After Effects writes is read, pixel by pixel: plain, PackBits, LZW, 16 bits, the other byte order', () => {
  const { decode } = require('../extension/features/director/tiff'), F = require('./fixtures/tiff.json'), of = (k) => decode(new Uint8Array(Buffer.from(F[k], 'base64'))), small = (x, y) => [(x * 7) % 256, (y * 23) % 256, (x * y) % 256, 255], big = (x, y) => [(x * x + y * 13) % 256, (y * y + x * 7) % 256, (x * y * 3 + x) % 256, 255];
  const same = (p, w, h, f) => { assert.deepEqual([p.w, p.h], [w, h]); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) assert.deepEqual([...p.data.subarray((y * w + x) * 4, (y * w + x) * 4 + 4)], f(x, y), `${x}, ${y}`); };
  ['plain', 'packbits', 'lzw'].forEach((k) => same(of(k), 37, 11, small)); ['lzwBig', 'lzwPredictor'].forEach((k) => same(of(k), 120, 90, big));
  // Motorola order, 16 bits, written by hand
  const w = 5, h = 3, tags = [[256, 3, [w]], [257, 3, [h]], [258, 3, [16]], [259, 3, [1]], [262, 3, [2]], [273, 4, [200]], [277, 3, [3]], [278, 3, [h]], [279, 4, [w * h * 6]]], b = Buffer.alloc(200 + w * h * 6); b.write('MM'); b.writeUInt16BE(42, 2); b.writeUInt32BE(8, 4); b.writeUInt16BE(tags.length, 8);
  tags.forEach(([t, k, v], i) => { const p = 10 + i * 12; b.writeUInt16BE(t, p); b.writeUInt16BE(k, p + 2); b.writeUInt32BE(1, p + 4); if (k === 3) b.writeUInt16BE(v[0], p + 8); else b.writeUInt32BE(v[0], p + 8); }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) small(x, y).slice(0, 3).forEach((v, c) => b.writeUInt16BE(v * 256 + 9, 200 + (y * w + x) * 6 + c * 2));
  same(decode(new Uint8Array(b)), w, h, small); assert.throws(() => decode(new Uint8Array(20)), /cannot be read/);
});
test('After Effects with TIFF templates only: he still gets his pictures', async () => {
  const s = await createTestServices(keyVisual()), rq = s.env.project.renderQueue, add = rq.items.add; rq.items.add = (c) => { const it = add(c); it._om.templates = ['Lossless', 'Photoshop', 'TIFF Sequence with Alpha']; return it; };
  const r = await look(s, 'look'); assert.equal(r.status, 'success', J(r.errors)); assert.ok(r.result.pictures.files.every((f) => /\.tif$/.test(f)));
});

/* ---------- a whole sitting ---------- */
const U = { input_tokens: 12000, output_tokens: 2000 }, FIRST = { verdict: 'واضح', good: 'المنتج', issues: [{ title: 'العنوان', why: 'ضعيف', kind: 'layout', el: 'e2', t: 1, fix: [{ el: 'e2', y: 40, scale: 0.8 }] }, { title: 'الزر', why: 'متأخر', kind: 'timing', el: 'e4', t: 0, fix: [{ el: 'e4', at: 0.6 }] }] };
async function sitting(answers, o = {}) {
  const s = await createTestServices(keyVisual()), asked = []; let gone = false, back = null; s.services.ai.createJSON = async (q) => { asked.push(q); const a = answers.shift(); if (a instanceof Error) throw a; if (o.leave && asked.length === 1) gone = true; return { data: a, usage: U, model: 'm' }; };
  const S = createSession(s.services, { pictures: async (f) => f.map((x, i) => ({ type: 'image/jpeg', data: 'AAAA', id: i, file: x })), contrast: async () => ({}), changed() {}, away: () => gone, back: () => new Promise((ok) => { back = () => { gone = false; ok(); }; }) }); await S.read(); return { s, S, d: S.E.desks.comp, asked, come: () => back() };
}
test('look, judge, try on a copy, look again, correct; then one Apply and one undo', async () => {
  const { s, S, d, asked } = await sitting([FIRST, { say: 'اقترب من الحافة', solved: [1, 2], adjust: [{ issue: 1, fix: [{ el: 'e2', y: 45 }] }] }]), was = state(s);
  await S.direct(); assert.equal(d.phase, 'done', d.note); assert.equal(state(s), was, 'nothing is written before the yes'); assert.deepEqual(asked.map((q) => [q.purpose, q.user.length]), [['director.first', 9], ['director.second', 9]]);
  assert.equal(d.v.issues.length, 3); assert.equal(d.v.issues[2].of, 0); assert.deepEqual(d.v.again, { say: 'اقترب من الحافة', n: 1, solved: [1, 2] }); assert.ok(d.usd > 0); assert.equal(S.stale(d), false);
  S.toggle(0); assert.deepEqual(d.on, [false, true, false], 'a correction goes with its problem'); assert.equal(S.stale(d), true); await S.refresh(); assert.equal(S.stale(d), false); S.toggle(0); await S.refresh();
  await S.apply(); assert.equal(d.phase, 'idle', d.note); assert.equal(d.applied.n, 2); assert.equal(d.applied.sure, true); assert.notEqual(state(s), was); assert.equal(s.env.undo.entries[s.env.undo.entries.length - 1], 'MOE: Director');
  await S.undo(); assert.equal(state(s), was); assert.equal(d.phase, 'done'); await S.apply(); assert.equal(d.applied.n, 2, 'it can be applied again');
});
test('without a key the measuring still works, and he says what is missing', async () => {
  const { S, d } = await sitting([Object.assign(new Error('no key'), { code: 'AI_NO_KEY' })]); assert.ok(d.model.els.length); await S.direct(); assert.equal(d.phase, 'idle'); assert.match(d.note, /مفتاح Claude/); assert.equal(d.v, null);
});
test('an answer that arrives while the person works in After Effects waits for them to come back', async () => {
  const { S, d, s, come } = await sitting([FIRST, { say: 'جيد', solved: [1, 2], adjust: [] }], { leave: true }); let calls = 0; const run = S.direct(); await new Promise((r) => setTimeout(r, 120)); assert.equal(S.E.away, true); const real = s.services.host.call; s.services.host.call = (...a) => { calls++; return real.apply(s.services.host, a); };
  await new Promise((r) => setTimeout(r, 60)); assert.equal(calls, 0); s.services.host.call = real; come(); await run; assert.equal(d.phase, 'done'); assert.equal(S.E.away, false);
});
test('Stop leaves the comp and the project as they were; a second look that fails keeps the first answer', async () => {
  const a = await sitting([FIRST, new Error('cut')]), was = state(a.s); await a.S.direct(); assert.equal(a.d.phase, 'done'); assert.equal(a.d.v.issues.length, 2); assert.deepEqual(a.d.v.again, { fail: true });
  const b = await sitting([FIRST]), p = b.S.direct(); b.S.stop(); await p; await new Promise((r) => setTimeout(r, 50)); assert.equal(b.d.phase, 'idle'); assert.equal(b.d.v, null); assert.deepEqual(names(b.s), ['KV']); assert.equal(state(b.s), was);
});
test('one more thing in the designer\'s words; pictures from outside get advice only', async () => {
  const { S, d, s } = await sitting([{ verdict: '', good: '', issues: [] }, { say: 'صغّرته', title: 'شعار أصغر', fix: [{ el: 'e1', scale: 0.7 }] }, { say: 'لأن العين تبدأ منه', title: '', fix: [] }, { verdict: 'جيد', good: '', issues: [{ title: 'الزر', why: 'بعيد', do: 'كبّره', frame: 1, box: [1, 1, 10, 10] }] }]), was = state(s);
  await S.direct(); assert.equal(d.phase, 'done'); S.E.text = 'صغّر الشعار'; await S.more(); assert.equal(d.v.issues[0].mine, 'صغّر الشعار'); assert.equal(d.side, 'after'); S.E.text = 'لماذا؟'; await S.more(); assert.equal(d.v.issues.length, 1); assert.match(d.reply, /العين/);
  S.E.id = 'own'; S.own([{ type: 'image/jpeg', data: 'AA', t: 0 }]); await S.direct(); assert.equal(S.desk().v.issues[0].do, 'كبّره'); assert.deepEqual(S.desk().v.issues[0].fix, []); assert.equal(state(s), was);
});
