'use strict';
/** v1.45 the wheel by what is there, the keyframe commands, L-Cut and the endings of a song (docs/features/QUICK_SMART.md), on a strict stand-in. Never a Premiere Pro result. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('path');
const P = require('../premiere/uxp/plan'), { createPpro } = require('./mock/ppro-mock'), { createOps } = require('../premiere/uxp/ops');
const O = path.join(__dirname, '../premiere/overlay'), S = require(`${O}/features/music/sound`), MU = require(`${O}/core/pr/music`), C = require(`${O}/core/pr/commands`), { cleanSel } = require(`${O}/core/pr/link`);
const { song } = require('../prototypes/quick-smart/song');
const F = 1 / 25, close = (a, b, e = 0.002) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const go = (o) => { const M = createPpro(o), X = createOps(M.api); return [M, (id) => X.run('pro', { id }), M.state.clips, X]; };
const par = (c, n) => { for (const x of c.comps) { const p = x.params.find((y) => y.name === n); if (p) return p; } return null; };
const key = (c, n, l) => { const p = par(c, n); p.keyed = true; p.keys = l.map(([t, v, m = 0]) => ({ t: c.in + t, v, m })); return p; };
const show = (p, c) => p.keys.slice().sort((a, b) => a.t - b.t).map((k) => [Math.round((k.t - c.in) / F), Array.isArray(k.v) ? k.v.map((v) => Math.round(v * 1000) / 1000) : Math.round(k.v * 100) / 100]);

test('the wheel by what is there: sound alone, a cut, a keyframe, picture alone; without the link it is as it was', async () => {
  const kind = async (o, f) => { const [M, , c, X] = go(o); if (f) f(c, M); return C.kindOf(cleanSel(await X.run('read', { here: true }))); }, two = [{ start: 0, end: 4 }, { start: 4, end: 8 }];
  assert.equal(await kind({ video: two, playhead: 4, selected: [] }), 'cut'); assert.equal(await kind({ video: two, playhead: 4 - F, selected: [1] }), 'cut'); assert.equal(await kind({ video: two, playhead: 4.2, selected: [] }), 'none');
  assert.equal(await kind({ video: [...two, { start: 12, end: 15 }], playhead: 4, selected: [3] }), 'picture', 'a cut of another clip is not where this one stands');
  assert.equal(await kind({ video: [{ start: 0, end: 4 }, { start: 5, end: 8 }], playhead: 4, selected: [] }), 'none', 'they do not touch'); assert.equal(await kind({ audio: [{}], video: two, selected: [3], playhead: 4 }), 'sound');
  const keyed = (c) => key(c[0], 'Scale', [[1, 100], [2, 120]]); assert.equal(await kind({ video: [{ start: 0, end: 4, in: 100 }], playhead: 2 }, keyed), 'keys'); assert.equal(await kind({ video: [{ start: 0, end: 4, in: 100 }], audio: [{ end: 4 }], playhead: 1.5 }, keyed), 'clip');
  assert.equal(C.kindOf(cleanSel({ sequence: true, audio: 1 })), 'audio'); assert.equal(C.kindOf(cleanSel({ sequence: true, video: 1, cut: true })), 'clip');
  const [M, , , X] = go({ video: two, playhead: 4, selected: [] }); M.api.Constants = Object.assign({}, M.api.Constants, { TrackItemType: null }); assert.equal(C.kindOf(cleanSel(await X.run('read', { here: true }))), 'none', 'a Premiere that cannot say it has the usual wheel');
});
test('on a cut a transition needs no selection and goes there only; off it, it is refused', async () => {
  const three = [{ start: 0, end: 4 }, { start: 4, end: 8 }, { start: 8, end: 12 }]; let [M, , c, X] = go({ video: three, playhead: 8, selected: [] }); const r = await X.run('transition', { name: 'Dip To Black', cut: true, frames: 10 });
  assert.equal(r.done, 1); assert.equal(r.confirmed, true); assert.deepEqual(c.map((x) => x.trans.length), [0, 0, 1]); assert.equal(c[2].trans[0][1], true); assert.equal(M.undo.length, 1);
  [M, , c, X] = go({ video: three, playhead: 6, selected: [] }); await assert.rejects(X.run('transition', { name: 'Dip To Black', cut: true }), /not on a cut/); assert.equal(M.undo.length, 0);
  [M, , c, X] = go({ video: three, playhead: 4 }); await X.run('transition', { name: 'Dip To Black', cut: true }); assert.deepEqual(c.map((x) => x.trans.length), [0, 1, 1], 'several selected: every cut between them, as before');
});
test('L-Cut: the sound goes on, stays in step, and the picture does not move', async () => {
  const two = [{ start: 0, end: 4 }, { start: 4, end: 8, in: 2 }];
  for (const keeps of [false, true]) { const [M, run, c] = go({ video: two, audio: two, selected: [], playhead: 4 }); M.quirks.startKeepsIn = keeps; const r = await run('lcut'); assert.equal(r.undo, keeps ? 2 : 1); close(c[2].end, 4.4); close(c[3].start, 4.4); close(c[3].in, 2.4); close(c[3].end, 8); assert.deepEqual([c[0].end, c[1].start, c[1].in], [4, 4, 2]); }
  const x = go({ audio: two, selected: [], playhead: 4 }); x[0].quirks.media = 4; await assert.rejects(x[1]('lcut'), /no sound after its cut/); assert.equal(x[0].undo.length, 0);
});
test('the keyframe commands: every keyframe of the picture, in one step, places and values exact', async () => {
  const mk = (o = {}) => { const x = go({ video: [{ start: 10, end: 14, in: 3600 }], playhead: 11, ...o }); key(x[2][0], 'Scale', [[0, 100], [1, 150, 5]]); key(x[2][0], 'Position', [[0, [0.5, 0.5]], [2, [0.7, 0.5]]]); return x; }, S1 = (x) => show(par(x[2][0], 'Scale'), x[2][0]), P1 = (x) => show(par(x[2][0], 'Position'), x[2][0]), modes = (x) => par(x[2][0], 'Scale').keys.map((k) => k.m);
  for (const [id, m] of [['kease', 5], ['klin', 0], ['khold', 4]]) { const x = mk(), was = [S1(x), P1(x)], r = await x[1](id); assert.equal(r.undo, 1); assert.equal(x[0].undo.length, 1); assert.deepEqual(modes(x), [m, m]); assert.deepEqual([S1(x), P1(x)], was); assert.match(r.note, /4 keyframes/); await assert.rejects(x[1](id), /like that already/); }
  let x = mk(), r = await x[1]('kback'); assert.equal(r.undo, 1); assert.deepEqual(S1(x), [[25, 150], [50, 100]]); assert.deepEqual(P1(x), [[0, [0.7, 0.5]], [50, [0.5, 0.5]]]); assert.match(r.note, /eases are Premiere’s own/);
  x = mk(); await x[1]('kfill'); assert.deepEqual(S1(x), [[0, 100], [50, 150]]); assert.deepEqual(P1(x)[1], [99, [0.7, 0.5]]); await assert.rejects(x[1]('kfill'), /reach the clip’s end/);
  x = mk(); r = await x[1]('kloop'); assert.deepEqual(S1(x), [[0, 100], [25, 150], [51, 100], [76, 150]]); assert.deepEqual(P1(x), [[0, [0.5, 0.5]], [50, [0.7, 0.5]], [51, [0.5, 0.5]], [99, [0.692, 0.5]]]); assert.equal(r.undo, 1);
  x = mk(); r = await x[1]('kover'); assert.deepEqual(S1(x), [[0, 100], [25, 156], [29, 148.25], [33, 150]]); assert.equal(P1(x).length, 4);
  for (const q of [false, true]) { x = mk(); x[0].quirks.firstStays = q; r = await x[1]('kdel'); assert.equal(par(x[2][0], 'Scale').keyed, false); close(par(x[2][0], 'Scale').v, 150); close(par(x[2][0], 'Position').v[0], 0.6); assert.equal(r.undo, 2); assert.equal(x[0].undo.length, 2); }
  x = mk(); x[0].quirks.modeless = true; r = await x[1]('kfill'); assert.equal(r.undo, 2, 'a Premiere that sets the ease only afterwards'); assert.deepEqual(modes(x).sort(), [0, 5]);
});
test('the keyframe commands refuse before the first write, and leave out what cannot be read', async () => {
  const all = ['kease', 'klin', 'khold', 'kback', 'kfill', 'kloop', 'kover', 'kdel']; for (const id of all) { const x = go({ video: [{}] }); await assert.rejects(x[1](id), /no keyframes/); const y = go({ video: [{ speed: 2 }] }); key(y[2][0], 'Scale', [[0, 1], [1, 2]]); await assert.rejects(y[1](id), /speed was changed/); const z = go({ video: [{}] }); key(z[2][0], 'Scale', [[0, 'text'], [1, 'x']]); await assert.rejects(z[1](id), /cannot be read/); assert.equal(x[0].undo.length + y[0].undo.length + z[0].undo.length, 0); }
  const x = go({ video: [{ start: 0, end: 4 }, { start: 4, end: 8, speed: 2 }] }); x[2].forEach((c) => key(c, 'Scale', [[0, 100], [1, 50]])); assert.match((await x[1]('kease')).note, /2 keyframes · 1 with another speed left alone/);
  assert.equal(P.keysOver([{ t: 0, v: 1, m: 0 }, { t: 10, v: 1, m: 0 }], 100, 1, 25, 5), null); assert.equal(P.keysFill([{ t: 0, v: 1 }, { t: 1, v: 1 }, { t: 40, v: 2 }], 0, 40, 5, 1), null, 'two would meet');
  const l = P.keysLoop([{ t: 0, v: 0, m: 0 }, { t: 10, v: 5, m: 0 }, { t: 20, v: 0, m: 0 }], 0, 20, 50, 1, true); assert.deepEqual(l.map((k) => [k.t, k.v]), [[0, 0], [10, 5], [20, 0], [30, 5], [40, 0], [50, 5]]);
});

/* ---------- music ---------- */
const s0 = song(48000), s = { sr: 48000, ch: s0.ch }, M0 = S.read(s), L = s.ch[0].length / s.sr, IDS = Object.keys(MU.NAMES).filter((x) => x !== 'fit');
const bent = (c) => { let m = 0; for (let i = 2; i < c.length; i++) m = Math.max(m, Math.abs(c[i] - 2 * c[i - 1] + c[i - 2])); return m; }, OWN = bent(s.ch[0]);
const at = (o) => ({ in: 0, frame: F, length: 70, want: 30, ...o });
test('the endings: exact to the sample, the song itself until the join, no click, and silence at the end', () => {
  assert.ok(Math.abs(M0.bpm - 116) < 0.3); let made = 0;
  for (const id of IDS.concat('fit')) for (const w of [at({ want: 14 }), at({ want: 30.04 }), at({ in: 7.36, length: 40, want: 40 }), at({ in: 5, length: 50, want: 33.32, frame: 1001 / 24000 }), at({ in: 2, length: 20, want: 88 }), at({ want: 118 })]) {
    const m = MU.make(s, M0, w, id); if (!m) { assert.ok(w.in + w.want > M0.end, `${id} ${JSON.stringify(w)}`); continue; } made++;
    const n = m.ch[0].length, a = Math.round((w.in + m.cut) * s.sr); assert.ok(Math.abs(n / s.sr - (w.want - m.cut)) < 1e-4); close(m.cut / w.frame, Math.round(m.cut / w.frame), 1e-6); assert.ok(m.cut > 0 && m.cut < w.length);
    const whole = new Float32Array(a + n); whole.set(s.ch[0].subarray(0, a)); whole.set(m.ch[0], a); assert.ok(bent(whole.subarray(Math.max(0, a - 4800))) < OWN * 1.2, `${id}: a click`); // the clip and the new part, one after the other
    assert.ok(m.ch.every((c) => c.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.41)), id); assert.ok(Math.abs(m.ch[0][n - 1]) < 0.002, `${id} does not end in silence`);
    for (let i = 0; i < 0.03 * s.sr; i++) if (m.ch[0][i] !== s.ch[0][a + i]) assert.fail(`${id}: it is not the song where it leaves it`);
  }
  assert.ok(made >= 34, String(made)); assert.equal(S.read({ sr: 48000, ch: [new Float32Array(96000)] }), null); assert.equal(MU.make(s, M0, at({ want: 2 }), 'e-real'), null);
});
test('the sound file: 32-bit float, both sides, readable', () => { const w = S.wav([new Float32Array([0, 0.5, -1.2]), new Float32Array([1, 0, 0.25])], 48000), v = new DataView(w.buffer); assert.equal(Buffer.from(w.slice(0, 4)).toString(), 'RIFF'); assert.equal(v.getUint32(4, true), w.length - 8); assert.equal(v.getUint32(24, true), 48000); assert.equal(v.getUint32(54, true), 24); close(v.getFloat32(58 + 16, true), -1.2, 1e-6); assert.equal(v.getFloat32(62, true), 1); });
/** The wheel's page, its files and Premiere's stand-in, without sockets. */
function studio(o = {}, disk = {}) {
  const FILE = 'C:\\Music\\My Song.mp3', [M, , c, X] = go({ files: {}, playhead: 30, audio: [{ start: 0, end: 60, path: FILE }], video: [{ start: 0, end: 40 }], selected: [2], ...o }), wrote = {}; const f = { dataDir: 'C:\\Data', mtime: () => 1, exists: (p) => p in wrote, readBytes: () => { if (disk.gone) throw Error('x'); return new Uint8Array(8); }, writeBytes: (p, b) => { if (disk.locked && p.indexOf('Work') > 0) throw Error('read only'); wrote[p] = b; } };
  M.long = (p) => (wrote[p].length - 58) / 8 / 48000; MU.forget(); const app = { decode: async () => { if (disk.bad) throw Error('decode'); return s; }, toast() {}, services: { platform: { fs: f }, link: { call: (op, a) => X.run(op, a) } } };
  return { M, c, wrote, run: (id) => MU.finish(app, id) };
}
test('an ending in the timeline: the clip stops at the cut, the new sound goes on to the playhead at the same volume, nothing else moves', async () => {
  for (const id of IDS) { const x = studio({ audio: [{ start: 0, end: 60, path: 'C:\\Music\\My Song.mp3', track: 1 }, { start: 0, end: 80, track: 0 }], selected: [2] }), vol = x.c[1].comps[0].params[1]; vol.v = 0.09; const r = await x.run(id), n = x.M.state.clips[3]; assert.equal(r.undo, 2); assert.equal(x.M.undo.length, 2);
    close(n.start, x.c[1].end, 1e-6); close(n.end, 30, 0.001); assert.equal(n.track, 1); close(n.comps[0].params[1].v, 0.09); assert.deepEqual([x.c[2].end, x.c[0].end], [80, 40]); assert.match(r.note, /stays in the project/); const p = Object.keys(x.wrote); assert.equal(p.length, 1); assert.equal(p[0], `C:\\Work\\MOE Music\\My Song - ${MU.NAMES[id]}.wav`); }
  const x = studio(); assert.equal((await x.run('e-soft')).undo, 1, 'as loud already: one step'); const y = studio({}, { locked: true }); await y.run('e-soft'); assert.match(Object.keys(y.wrote)[0], /^C:\\Data\\MOE Music\\/);
});
test('Fit to Picture: shorter, and longer than the clip and than the song', async () => {
  for (const [end, clip] of [[40, 60], [66, 50], [100, 60]]) { const x = studio({ video: [{ start: 0, end }, { start: 0, end: 130, disabled: true, track: 1 }], audio: [{ start: 0, end: clip, path: 'C:\\a.wav' }], selected: [3] }), r = await x.run('fit'); close(x.M.state.clips[3].end, end, 0.001); assert.match(r.note, end > 72 ? /played again/ : /ending|by itself/); }
});
test('music is refused in words, and nothing is written, imported or cut', async () => {
  const no = async (x, id, re) => { await assert.rejects(x.run(id), (e) => re.test(e.message) && !/undefined|NaN|TypeError/.test(e.message)); assert.equal(x.M.undo.length, 0); assert.equal(Object.keys(x.wrote).length, 0); assert.equal(x.M.bin.length, 0); }, one = (o) => [{ start: 0, end: 60, path: 'C:\\a.mp3', ...o }];
  await no(studio({ audio: one({ speed: 1.5 }) }), 'e-real', /speed was changed/); await no(studio({ audio: one({ back: true }) }), 'e-real', /speed was changed/); await no(studio({ audio: one({ path: '' }) }), 'e-real', /no sound file/); await no(studio({}, { gone: true }), 'e-real', /could not be opened/); await no(studio({}, { bad: true }), 'e-real', /WAV or an MP3/);
  await no(studio({ audio: one().concat({ start: 0, end: 9 }), selected: [2, 3] }), 'e-real', /one music clip/); await no(studio({ video: [], selected: [1] }), 'fit', /no picture/); await no(studio({ video: [{ start: 0, end: 60 }] }), 'fit', /ends with the picture/); await no(studio({ video: [{ start: 0, end: 90 }], audio: one().concat({ start: 70, end: 80 }) }), 'fit', /Another clip is after/); await no(studio({ playhead: 1 }), 'e-real', /Too short/);
  const X = go({ audio: one() })[3]; for (const p of ['C:\\Windows\\x.wav', 'C:\\MOE Music\\x.exe', 'C:\\MOE Music\\..\\x']) await assert.rejects(X.run('music', { step: 'finish', path: p, track: 0, start: 0, cut: 5, want: 9 }), { code: 'BAD_ARGS' }); await assert.rejects(X.run('music', {}), { code: 'BAD_ARGS' });
  const y = studio(); y.M.quirks.noImport = true; await assert.rejects(y.run('e-soft'), /timeline is as it was/); assert.equal(y.M.undo.length, 0); const z = studio(); z.M.quirks.longer = 1; await assert.rejects(z.run('e-soft'), /Ctrl\+Z takes it back\. The new sound file/);
});
