'use strict';
/** The sixteen Pro commands of MOE Quick for Premiere Pro (docs/features/QUICK_PRO.md): their maths, and what they write on a strict stand-in. Never a Premiere Pro result. */
const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../premiere/uxp/plan'), { createPpro } = require('./mock/ppro-mock'), { createOps } = require('../premiere/uxp/ops');
const go = (o) => { const M = createPpro(o), O = createOps(M.api); return [M, (id) => O.run('pro', { id }), M.state.clips]; };
const par = (c, n) => { for (const x of c.comps.slice().reverse()) { const p = x.params.find((y) => y.name === n); if (p) return p; } return null; };
const at = (M, c, n, t) => M.at(par(c, n), c.in + t); // t: seconds from the clip's start
const F = 1 / 25, close = (a, b, e = 0.002) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const two = (o = {}) => [{ start: 0, end: 4, ...o }, { start: 4, end: 8, ...o }];

test('no picture edge is ever seen: a slide or a shake is always smaller than what the enlargement hides, and it comes back to exactly the start', () => {
  for (const fps of [23.976, 25, 30, 60]) for (const len of [6, 9, 20, 200, 5000]) {
    const w = P.whip(len, len, fps); if (w) for (const s of [w.a, w.b]) s.x.forEach(([f, x], i) => { assert.equal(f, s.scale[i][0]); assert.ok(Math.abs(x) <= (s.scale[i][1] - 1) / 2 + 1e-9); assert.ok(f >= 0 && f < len); });
    if (w) { assert.deepEqual([w.a.x[0][1] + 0, w.a.scale[0][1], w.b.scale[w.b.scale.length - 1][1]], [0, 1, 1]); assert.equal(w.a.scale[w.a.scale.length - 1][0], len - 1); }
    const k = P.shake(len, 1, fps); if (k) { k.move.forEach(([f, [x, y]], i) => { assert.ok(Math.max(Math.abs(x), Math.abs(y)) <= (k.scale[i][1] - 1) / 2 + 1e-9); assert.ok(f < len); }); assert.equal(k.scale[k.scale.length - 1][1], 1); assert.ok(k.move[k.move.length - 1][1].every((v) => v === 0)); }
  }
});
test('the maths: gaps, beats, ducking, places', () => {
  assert.deepEqual(P.gaps([[2, 4], [3, 6], [8, 9]]), [[0, 2], [6, 8]]); assert.equal(P.closes([[0, 2], [6, 8]], 8), 4); assert.equal(P.closes([[0, 2], [6, 8]], 7), 3); assert.equal(P.closes([[0, 2]], 0), 0);
  const b = P.beat(100, [0, 5, 50, 99, 50, -4], 25); assert.equal(b.n, 3); assert.deepEqual(b.keys.map((k) => k[0]), [...new Set(b.keys.map((k) => k[0]))].sort((x, y) => x - y)); assert.equal(b.keys[b.keys.length - 1][1], 1);
  const d = P.duck(1000, [[100, 200], [210, 300], [600, 700]], 25); assert.equal(d.n, 2, 'a short pause stays low'); close(d.keys[1][1], 0.2512); assert.equal(d.keys[0][1], 1);
  for (const n of [2, 3, 4]) for (const [W, H] of [[1920, 1080], [1080, 1920]]) { const c = P.cells(n, W, H); assert.equal(c.length, n); c.forEach((x) => { assert.ok(x.x >= 0 && x.y >= 0 && x.x + x.w <= W + 1e-6 && x.y + x.h <= H + 1e-6); const f = P.fit(1920, 1080, x, W, H); close(1920 * f.scale / 100 * (1 - f.cropX / 50), x.w, 0.01); close(1080 * f.scale / 100 * (1 - f.cropY / 50), x.h, 0.01); }); }
  const a = P.pip(1920, 1080, 1920, 1080, null), z = [a]; for (let i = 0; i < 4; i++) z.push(P.pip(1920, 1080, 1920, 1080, z[i])); assert.deepEqual(z[4].pos, z[0].pos); assert.equal(new Set(z.map((x) => x.pos.join())).size, 4);
  assert.deepEqual(P.onBeat([{ start: 0, end: 5 }, { start: 5, end: 8 }, { start: 8, end: 20 }], [4, 6, 20]).map((x) => [x.start, x.end, x.hit]), [[0, 4, true], [4, 6, true], [6, 18, false]]);
});
test('Punch In: from the playhead on; several clips: every second one; the keys are in the source’s time', async () => {
  let [M, run, c] = go({ video: [{ start: 10, end: 14, in: 3600 }], playhead: 12 }); let r = await run('punch'); assert.equal(r.undo, 1); assert.equal(M.undo.length, 1);
  close(at(M, c[0], 'Scale', 2 - F), 100); close(at(M, c[0], 'Scale', 2), 112); close(at(M, c[0], 'Scale', 3.9), 112); assert.ok(par(c[0], 'Scale').keys.every((k) => k.t >= 3600));
  await assert.rejects(run('punch'), /keyframes of its own/); assert.equal(M.undo.length, 1);
  [M, run, c] = go({ video: [...two(), { start: 8, end: 12 }, { start: 12, end: 15 }] }); r = await run('punch'); assert.deepEqual(c.map((x) => Math.round(par(x, 'Scale').v)), [100, 112, 100, 112]); assert.equal(r.undo, 1);
  [, run] = go({ video: [{ start: 10, end: 14 }], playhead: 2 }); await assert.rejects(run('punch'), /playhead inside/);
});
test('Slow Push, Zoom Cut, Whip Cut, Impact Shake, Beat Hit: what is written, in how many steps', async () => {
  let [M, run, c] = go({ video: two() }); let r = await run('push'); assert.equal(r.undo, 1); close(at(M, c[0], 'Scale', 0), 100); close(at(M, c[0], 'Scale', 4 - F), 107); close(at(M, c[1], 'Scale', 0), 107); close(at(M, c[1], 'Scale', 4 - F), 100);
  [M, run, c] = go({ video: two({ track: 1 }), playhead: 3 }); r = await run('zoom'); assert.equal(r.undo, 2); assert.equal(M.undo.length, 2); close(at(M, c[0], 'Scale', 4 - F), 135); close(at(M, c[1], 'Scale', 0), 135); close(at(M, c[1], 'Scale', 1), 100); close(at(M, c[0], 'Blurriness', 4 - F), 30); close(at(M, c[0], 'Blurriness', 1), 0);
  [M, run, c] = go({ video: two() }); await run('whip'); close(par(c[0], 'Direction').v, 90); close(at(M, c[0], 'Position', 1)[0], 0.5); assert.ok(at(M, c[0], 'Position', 4 - F)[0] < 0.4 && at(M, c[1], 'Position', 0)[0] > 0.6);
  [M, run, c] = go({ video: [{ start: 0, end: 4 }], playhead: 1 }); r = await run('shake'); assert.equal(r.undo, 1); close(at(M, c[0], 'Scale', 0.9), 100); close(at(M, c[0], 'Scale', 3), 100); assert.deepEqual(at(M, c[0], 'Position', 3), [0.5, 0.5]); assert.notDeepEqual(at(M, c[0], 'Position', 1.04), [0.5, 0.5]);
  [M, run, c] = go({ video: [{ start: 2, end: 6 }], markers: [1, 3, 4, 9] }); r = await run('beat'); assert.match(r.note, /2 beats/); close(at(M, c[0], 'Scale', 1), 108); close(at(M, c[0], 'Scale', 1.6), 100);
  await assert.rejects(go({ video: [{}] })[1]('beat'), /Add markers/); await assert.rejects(go({ video: [{ start: 0, end: 2 }, { start: 3, end: 5 }] })[1]('zoom'), /no cut/);
});
test('sound: duck, fade, clean joins, J-Cut', async () => {
  const L = 0.1778279; let [M, run, c] = go({ audio: [{ track: 2, start: 0, end: 20 }, { track: 0, start: 5, end: 8 }, { track: 1, start: 12, end: 13 }, { track: 0, start: 15, end: 16, disabled: true }], selected: [1] }); M.muted = [1];
  let r = await run('duck'); assert.equal(r.note, '12 dB lower in 1 place'); assert.equal(r.undo, 1); close(at(M, c[0], 'Level', 6), L * 0.2512, 1e-4); close(at(M, c[0], 'Level', 2), L, 1e-4); close(at(M, c[0], 'Level', 12.5), L, 1e-4); assert.equal(par(c[1], 'Level').keyed, false);
  [M, run, c] = go({ video: [{ start: 0, end: 4 }], audio: [{ start: 0, end: 4 }] }); r = await run('fade'); assert.equal(r.note, 'picture of 1 · sound of 1'); assert.equal(r.undo, 1); close(at(M, c[0], 'Opacity', 0), 0); close(at(M, c[0], 'Opacity', 2), 100); close(at(M, c[1], 'Level', 4 - F), 0); close(at(M, c[1], 'Level', 2), L, 1e-4);
  [M, run, c] = go({ audio: [{ start: 0, end: 4, name: 'a' }, { start: 4, end: 8, in: 4, name: 'a' }, { start: 8, end: 9, in: 2, name: 'b' }], selected: [] }); r = await run('click'); assert.equal(r.note, '1 cut'); assert.equal(par(c[0], 'Level').keyed, false, 'the same sound goes on: left alone'); close(at(M, c[1], 'Level', 4 - F), 0); close(at(M, c[2], 'Level', 0), 0); close(at(M, c[2], 'Level', 0.5), L, 1e-4);
  for (const keeps of [false, true]) { [M, run, c] = go({ video: two(), audio: [{ start: 0, end: 4 }, { start: 4, end: 8, in: 2 }], selected: [], playhead: 4 }); M.quirks.startKeepsIn = keeps; r = await run('jcut'); assert.equal(r.undo, keeps ? 2 : 1); assert.equal(M.undo.length, r.undo); close(c[2].end, 3.6); close(c[3].start, 3.6); close(c[3].in, 1.6); close(c[3].end, 8); assert.deepEqual([c[0].end, c[1].start], [4, 4], 'the picture stays'); }
  await assert.rejects(go({ audio: two(), selected: [] })[1]('jcut'), /no sound before its cut/);
});
test('Close Gaps: only what is empty on every track, markers go too, and nothing is written with captions', async () => {
  let [M, run, c] = go({ video: [{ start: 1, end: 3 }, { start: 5, end: 7 }, { start: 10, end: 12 }], audio: [{ start: 2, end: 6 }], markers: [0.5, 11], selected: [] }); const r = await run('gaps'); assert.equal(r.undo, 1); assert.match(r.note, /2 gaps closed · markers moved too/);
  assert.deepEqual(c.map((x) => [x.start, x.end].map(Math.round)), [[0, 2], [4, 6], [6, 8], [1, 5]]); assert.deepEqual(M.state.markers.map((m) => m.at.seconds), [0, 7]); await assert.rejects(run('gaps'), /no gap/);
  [M, run] = go({ video: [{ start: 1, end: 3 }], captions: 1 }); await assert.rejects(run('gaps'), { code: 'CAPTIONS' }); assert.equal(M.undo.length, 0);
});
test('Cut to Beat: clips end on the markers with their sound, are never made longer, and never lie over each other', async () => {
  const v = [{ start: 0, end: 5 }, { start: 5, end: 8 }, { start: 8, end: 9 }]; let [M, run, c] = go({ video: v, audio: v, markers: [4, 6, 20] }); const r = await run('beatcut'); assert.equal(r.undo, 1); assert.equal(r.note, '2 of 3 clips end on a marker · the others are too short');
  for (const k of [0, 3]) assert.deepEqual(c.slice(k, k + 3).map((x) => [x.start, x.end].map((t) => Math.round(t * 100) / 100)), [[0, 4], [4, 6], [6, 7]]);
  [M, run] = go({ video: v, markers: [4], selected: [1, 3] }); await assert.rejects(run('beatcut'), /every clip/); assert.equal(M.undo.length, 0);
});
test('Vertical Fill, Split Screen, PiP Corner: sizes from the clip’s own picture', async () => {
  let [M, run] = go({ video: [{ start: 0, end: 4 }], frame: [1080, 1920] }); let r = await run('fill'); assert.equal(M.undo.length, r.undo); const c = M.state.clips; assert.equal(c.length, 2); assert.deepEqual(c.map((x) => x.track), [0, 1]); close(par(c[0], 'Scale').v, 1920 / 1080 * 105, 0.01); close(par(c[0], 'Blurriness').v, 60); close(par(c[1], 'Scale').v, 56.25, 0.01); assert.equal(par(c[1], 'Blurriness'), null);
  await assert.rejects(go({ video: [{}] })[1]('fill'), /fills the frame/); await assert.rejects(go({ video: [{ track: 2 }], frame: [1080, 1920] })[1]('fill'), /no free video track/);
  let x = go({ video: [{ track: 0 }, { track: 1 }] }); r = await x[1]('split'); assert.equal(r.undo, 2); close(par(x[2][0], 'Position').v[0], 0.25, 0.01); close(par(x[2][1], 'Position').v[0], 0.75, 0.01); close(par(x[2][0], 'Left').v, par(x[2][0], 'Right').v); assert.ok(par(x[2][0], 'Left').v > 24 && par(x[2][0], 'Top').v < 1);
  await assert.rejects(go({ video: two() })[1]('split'), /at the same time/); await assert.rejects(go({ video: [{ info: '' }, { track: 1, info: '' }] })[1]('split'), { code: 'UNREAD' });
  x = go({ video: [{ track: 1 }] }); r = await x[1]('pip'); assert.equal(r.undo, 2); const one = par(x[2][0], 'Position').v; r = await x[1]('pip'); assert.equal(r.undo, 1); assert.match(r.note, /next corner/); assert.ok(par(x[2][0], 'Position').v[0] < one[0]); assert.equal(x[2][0].comps.filter((k) => k.n === 'Drop Shadow').length, 1);
});
test('Final Check: marks what it finds, changes no clip, and its own marks never pile up', async () => {
  const [M, run, c] = go({ video: [{ start: 0, end: 2 }, { start: 3, end: 3.04 }, { start: 3.04, end: 5, disabled: true }], markers: [1], selected: [] }), was = JSON.stringify(c); const r = await run('check'); assert.equal(r.undo, 1); assert.match(r.note, /Black gap: 2/); assert.match(r.note, /Very short clip: 1/); assert.match(r.note, /Clip is off: 1/); assert.equal(JSON.stringify(c), was);
  const n = M.state.markers.length; await run('check'); assert.equal(M.state.markers.length, n); assert.equal(M.state.markers.filter((m) => !m.n).length, 1);
  const x = go({ video: [{ start: 0, end: 2 }] }); assert.equal((await x[1]('check')).undo, 0); assert.equal(x[0].undo.length, 0);
});
test('a Premiere that wants the clock on first, or adds a key of its own, still gets the same keys, and the steps are said', async () => {
  for (const q of ['separate', 'stray']) { const [M, run, c] = go({ video: [{ start: 0, end: 4 }], playhead: 2 }); M.quirks[q] = true; const r = await run('punch'); assert.equal(r.undo, 2, q); assert.equal(M.undo.length, 2); close(at(M, c[0], 'Scale', 1), 100); close(at(M, c[0], 'Scale', 3), 112); assert.equal(par(c[0], 'Scale').keys.length, 3); }
});
test('left alone: own keyframes, another speed; a refusal writes nothing', async () => {
  const [M, run, c] = go({ video: two() }); par(c[0], 'Scale').keyed = true; const r = await run('push'); assert.match(r.note, /on 1 clip · 1 with its own keyframes left alone/);
  await assert.rejects(go({ video: [{ speed: 2 }], playhead: 1 })[1]('punch'), /speed was changed/); assert.equal(M.undo.length, 1);
  for (const id of require('../premiere/uxp/pro').createPro({}, {}).ids) { const x = go({}); await assert.rejects(x[1](id), (e) => /^[A-Z].{8,90}$/.test(e.message) && !/undefined|null|NaN/.test(e.message)); assert.equal(x[0].undo.length, 0);
    const y = go({ video: two(), audio: two(), playhead: 3.5 }); y[0].quirks.refuse = true; try { assert.equal((await y[1](id)).undo, 0, id); } catch (e) { assert.ok(['REFUSED', 'NOTHING'].includes(e.code), `${id}: ${e.message}`); } assert.equal(y[0].undo.length, 0); }
  await assert.rejects(go({ video: [{}] })[1]('constructor'), { code: 'BAD_ARGS' });
});
