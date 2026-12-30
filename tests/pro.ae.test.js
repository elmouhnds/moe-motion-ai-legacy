'use strict';
/**
 * v1.43 the sixteen Pro commands of MOE Quick in After Effects (docs/features/QUICK_PRO.md): the maths, and each command on the
 * mock with the eases After Effects plays (env.mode.bezier): what it writes, what it leaves out, one Ctrl+Z, nothing moved on
 * screen. Mock results - not run in After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const M = require('../extension/features/pro/plan');
const X = require('./mock/ae-expr');

const fd = 1 / 25, close = (a, b, tol = 0.01, msg) => [].concat(a).forEach((x, i) => assert.ok(Math.abs(x - [].concat(b)[i]) <= tol, `${msg || ''} ${JSON.stringify(a)} is not ${JSON.stringify(b)}`));
const T = (o = {}) => [
  { name: 'Anchor Point', matchName: 'ADBE Anchor Point', valueType: 'TwoD_SPATIAL', value: o.anchor || [0, 0] },
  { name: 'Position', matchName: 'ADBE Position', valueType: 'TwoD_SPATIAL', value: o.position || [960, 540], keys: o.pk },
  { name: 'Scale', matchName: 'ADBE Scale', valueType: 'TwoD', value: o.scale || [100, 100], keys: o.sk },
  { name: 'Rotation', matchName: 'ADBE Rotate Z', valueType: 'OneD', value: o.rotation || 0, keys: o.rk },
  { name: 'Opacity', matchName: 'ADBE Opacity', valueType: 'OneD', value: 100, keys: o.ok }];
const shot = (name, w, h, o = {}) => Object.assign({ name, width: w, height: h, rect: { left: 0, top: 0, width: w, height: h }, source: Object.assign({ kind: 'video' }, o.source), transform: T(Object.assign({ anchor: [w / 2, h / 2] }, o)) }, o.layer);
const text = (name, o = {}) => Object.assign({ name, text: name, transform: T(o), rect: { left: -100, top: -30, width: 200, height: 60 } }, o.layer);
async function comp(layers, o = {}) {
  const h = await createTestServices(Object.assign({ comp: Object.assign({ name: 'Main', layers }, o) }, o.project));
  h.env.mode.bezier = true; h.env.undo.deep = true;
  h.L = (n) => h.comp._layers.find((l) => l.name === n); h.tf = (n, mn) => h.L(n).property('ADBE Transform Group').property(`ADBE ${mn}`);
  h.run = (id, args) => h.services.executor.run(`pro.${id}`, args || {}, { origin: 'user' });
  h.ok = async (id, args) => {
    const before = h.env.undo.entries.length, r = await h.run(id, args); assert.equal(r.status, 'success', JSON.stringify([r.error, r.summary, ((r.result || {}).checks || []).filter((c) => !c.ok)]));
    h.steps = h.env.undo.entries.slice(before); assert.equal(h.env.undo.mismatch || 0, 0); return r;
  };
  h.no = async (id, re, args) => { const before = JSON.stringify(h.comp._layers.map((l) => [l.name, l.inPoint, l.outPoint])), r = await h.run(id, args); assert.notEqual(r.status, 'success'); assert.match(JSON.stringify(r.error || r), re); assert.equal(JSON.stringify(h.comp._layers.map((l) => [l.name, l.inPoint, l.outPoint])), before, 'nothing was changed'); return r; };
  return h;
}
const sel = { selected: true };
const corners = (L, t) => { const r = L.sourceRectAtTime(t); return [[r.left, r.top], [r.left + r.width, r.top + r.height]].map((p) => X.toCompPt(L, p, t).slice(0, 2)); };

test('silky: soft at both ends, never a stop or a jump in the middle, a turn rests, and a value never runs past its keys', async () => {
  const h = await comp([text('A', { layer: sel, pk: [{ time: 0, value: [0, 0] }, { time: 1, value: [300, 0] }, { time: 3, value: [500, 0] }], sk: [{ time: 0, value: [50, 50] }, { time: 1, value: [120, 120] }, { time: 2, value: [100, 100] }] })]);
  await h.ok('silky');
  assert.equal(h.steps.length, 1, 'one Ctrl+Z');
  const p = h.tf('A', 'Position'), s = h.tf('A', 'Scale'), k = p._keys;
  assert.deepEqual([k[0].easeOut[0].speed, k[0].easeOut[0].influence, k[2].easeIn[0].speed, k[2].easeIn[0].influence], [0, 60, 0, 75]);
  close([k[1].easeIn[0].speed, k[1].easeOut[0].speed], [150, 150], 0.5, 'the harmonic mean of 300 and 100');
  close(s._keys[1].easeOut.map((e) => e.speed), [0, 0], 0.001, 'Scale turns back at 120, so it rests there');
  let last = -1; for (let t = 0; t <= 3; t += 0.04) { const x = p.valueAtTime(t, false)[0]; assert.ok(x >= last - 1e-6 && x <= 500.001, `never back, never past: ${t}`); last = x; }
  assert.ok(h.L('A').motionBlur && h.comp.motionBlur);
  await (await comp([text('B', { layer: sel })])).no('silky', /two or more keyframes/);
});

test('push: a null with Life at 0 holds the scene, the first frame stays, it only ever comes closer; a second one is refused', async () => {
  const h = await comp([text('A', { position: [300, 200] }), text('Kid', {}), shot('BG', 1920, 1080), Object.assign(text('Locked'), { locked: true })]);
  h.L('Kid')._parent = h.L('A'); const was = ['A', 'Kid', 'BG'].map((n) => corners(h.L(n), 0));
  const r = await h.ok('push'); assert.equal(h.steps.length, 1);
  ['A', 'Kid', 'BG'].forEach((n, i) => close([].concat(...corners(h.L(n), 0)), [].concat(...was[i]), 0.01, n));
  assert.equal(h.L('Kid').parent.name, 'A', 'the person’s own parents stay'); assert.equal(h.L('A').parent.name, 'MOE Slow Zoom');
  assert.match(r.summary, /Locked \(locked\)/);
  const life = h.L('MOE Slow Zoom').property('ADBE Effect Parade').property('MOE Life').property(1);
  life.setValue(100);
  for (let t = 0; t < 10; t += 0.2) { const [a, b] = corners(h.L('BG'), t); assert.ok(a[0] <= 0.01 && a[1] <= 0.01 && b[0] >= 1919.99 && b[1] >= 1079.99, `no edge at ${t}: ${a} ${b}`); }
  await h.no('push', /here already/);
});

test('ramp: the same start, end and playhead frame, slow in the middle, never backwards; Frame Blending only without spare frames', async () => {
  for (const [fps, slow, blend] of [[25, 0.5, true], [100, 0.25, false], [50, 0.5, false]]) {
    const h = await comp([shot('Clip', 1920, 1080, { layer: sel, source: { frameRate: fps, duration: 10 } })], { time: 4 });
    h.L('Clip').inPoint = 1; h.L('Clip').outPoint = 9;
    await h.ok('ramp'); assert.equal(h.steps.length, 1);
    const p = h.L('Clip').property('ADBE Time Remapping'), at = (t) => p.valueAtTime(t, false);
    assert.equal(p.numKeys, 4); close([at(1), at(4), at(9)], [1, 4, 9], 0.002); close((at(4.02) - at(3.98)) / 0.04, slow, 0.01, 'slow');
    let last = 0; for (let t = 1; t <= 9; t += 0.02) { const v = at(t); assert.ok(v >= last - 1e-6, `backwards at ${t}`); last = v; }
    assert.equal(h.L('Clip').frameBlending, blend); assert.equal(!!h.comp.frameBlending, blend); assert.deepEqual([h.L('Clip').inPoint, h.L('Clip').outPoint], [1, 9]);
    await h.no('ramp', /already time remapped/);
  }
  await (await comp([text('A', { layer: sel })], { time: 4 })).no('ramp', /no footage/);
});

test('tight: as big and as long as the content over its whole move, and every layer where it was on screen', async () => {
  const h = await comp([text('A', { layer: sel, pk: [{ time: 2, value: [400, 300] }, { time: 3, value: [800, 300] }] }), text('B', { layer: sel, position: [500, 420] }), shot('BG', 1920, 1080)], { time: 2 });
  h.L('A').inPoint = 2; h.L('A').outPoint = 6; h.L('B').inPoint = 2; h.L('B').outPoint = 5;
  await h.ok('tight'); assert.equal(h.steps.length, 2, 'the measurement, then ONE step for all of it');
  const H = h.L('A + 1'), inner = H.source; assert.ok(H, h.comp._layers.map((l) => l.name).join());
  assert.deepEqual([inner.width, inner.height, inner.duration], [616, 196, 4], '300..900 and 270..450 with 8 around it');
  assert.deepEqual([H.inPoint, H.outPoint], [2, 6]);
  const A = inner._layers.find((l) => l.name === 'A'), o = [0, 0].map((_, i) => H.property('ADBE Transform Group').property('ADBE Position').value[i] - H.property('ADBE Transform Group').property('ADBE Anchor Point').value[i]);
  for (const t of [2, 2.5, 3]) { const p = X.toCompPt(A, [0, 0], t - 2); close([p[0] + o[0], p[1] + o[1]], [400 + 400 * (t - 2), 300], 0.01, `A at ${t}`); }
  const g = await comp([text('A', { layer: sel }), text('B')]); g.L('B')._parent = g.L('A');
  await g.no('tight', /child of a selected layer/);
});

test('dup: the copies share no pre-comp with the original', async () => {
  const deep = { name: 'Card', source: { kind: 'precomp', name: 'Card', comp: { layers: [{ name: 'Icon', source: { kind: 'precomp', name: 'Icon', comp: { layers: [text('T')] } } }] } }, selected: true };
  const h = await comp([deep, text('X')]), r = await h.ok('dup'); assert.equal(h.steps.length, 1);
  const cards = h.comp._layers.filter((l) => /^Card/.test(l.name)); assert.equal(cards.length, 2);
  assert.notEqual(cards[0].source, cards[1].source); assert.notEqual(cards[0].source._layers[0].source, cards[1].source._layers[0].source); assert.match(r.summary, /2 separate comps/);
  h.comp._layers.forEach((l) => { l.selected = false; }); await h.ok('dup'); assert.notEqual(h.env.project.activeItem, h.comp, 'the copy of the whole comp is open');
});

test('matte: Alpha with transparency, Luma for black and white; a layer with its own matte is left alone', async () => {
  const bw = (u) => [u, u, u, 1], cut = (u) => [1, 0, 0, u > 0.5 ? 1 : 0];
  for (const [px, type] of [[bw, 5015], [cut, 5013]]) {
    const h = await comp([Object.assign(shot('Matte', 1920, 1080, { layer: sel }), { pixels: px }), shot('A', 1920, 1080, { layer: sel }), shot('B', 1920, 1080, { layer: sel }), shot('Own', 1920, 1080, { layer: sel }), text('Z')]);
    h.L('Own').setTrackMatte(h.L('Z'), 5013);
    const r = await h.ok('matte'); assert.equal(h.L('A').trackMatteLayer.name, 'Matte'); assert.equal(h.L('A').trackMatteType, type); assert.equal(h.L('Own').trackMatteLayer.name, 'Z'); assert.equal(h.L('Matte').enabled, false); assert.match(r.summary, /Own \(it has its own matte\)/);
    assert.equal(h.steps.filter((x) => !/temporary|sample|measure/i.test(x)).length, 1, h.steps.join());
  }
});

test('seq: top to bottom, the overlap fits the shortest, each fades over the next; the person’s Opacity keys stay', async () => {
  const h = await comp([text('A', { layer: sel }), text('B', { layer: sel, ok: [{ time: 0, value: 0 }, { time: 1, value: 100 }] }), text('C', { layer: sel })]);
  h.L('A').outPoint = 2; h.L('B').outPoint = 1; h.L('C').outPoint = 3;
  await h.ok('seq'); assert.equal(h.steps.length, 1); const at = (n) => [h.L(n).inPoint, h.L(n).outPoint];
  close(at('A'), [0, 2]); close(at('B'), [1.76, 2.76]); close(at('C'), [2.52, 5.52]);
  assert.equal(h.tf('A', 'Opacity').numKeys, 2); assert.equal(h.tf('A', 'Opacity').valueAtTime(2, false), 0); assert.equal(h.tf('B', 'Opacity').numKeys, 2); assert.equal(h.tf('C', 'Opacity').numKeys, 0, 'the last one stays');
});

test('check: finds a missing file and font, a broken expression, Solo, Guide, too large - inside pre-comps too - and changes nothing', async () => {
  const inner = { layers: [shot('Small', 400, 300, { scale: [90, 90], source: { kind: 'image' } }), shot('Gone', 100, 100, { source: { missing: true } })] };
  const h = await comp([{ name: 'Pre', source: { kind: 'precomp', name: 'Pre', comp: inner }, transform: T({ scale: [200, 200] }) }, text('Font', { layer: { textStyle: { font: 'Lost-Bold' } } }), text('Bad'), Object.assign(text('G'), { guide: true })], { project: { missingFonts: [{ postScriptName: 'Lost-Bold', familyName: 'Lost', styleName: 'Bold' }] } });
  h.L('G').solo = true; h.tf('Bad', 'Opacity').expression = 'thisComp.layer("Nope").opacity';
  const r = await h.ok('check'); assert.equal(h.steps.length, 0);
  const kinds = r.result.items.map((i) => `${i.kind}:${i.layer}`).sort(); assert.deepEqual(kinds, ['expression:Bad', 'font:Font', 'guide:G', 'large:Small', 'missing:Gone', 'solo:G']);
  assert.match(r.result.items.find((i) => i.kind === 'large').text, /180%/);
  const it = r.result.items.find((i) => i.kind === 'missing'); await h.ok('goTo', { compId: it.compId, layerId: it.layerId, time: it.time }); assert.equal(h.env.project.activeItem.name, 'Pre'); assert.equal(h.env.project.activeItem.selectedLayers[0].name, 'Gone');
});

test('freeze: stops for a second and goes on along the same curve; footage and keys; later layers only when asked', async () => {
  const pk = [{ time: 0, value: [0, 0], outInterp: 'BEZIER' }, { time: 2, value: [400, 300], inInterp: 'BEZIER' }];
  const make = () => comp([text('A', { layer: sel, pk, rk: [{ time: 0, value: 0 }, { time: 2, value: 90 }] }), shot('Clip', 1920, 1080, { layer: sel }), text('Later')], { time: 0.8 });
  const h = await make(); h.L('Later').startTime = 3; h.L('A').outPoint = 5; h.L('Clip').outPoint = 6;
  const p = h.tf('A', 'Position'); p._keys[0].easeOut = [{ speed: 0, influence: 70 }]; p._keys[1].easeIn = [{ speed: 0, influence: 40 }]; p._keys[0].outTan = [200, 0]; p._keys[1].inTan = [0, -150];
  const was = (t) => [p.valueAtTime(t, false), h.tf('A', 'Rotate Z').valueAtTime(t, false)].flat(), before = [0.2, 0.5, 0.8, 1, 1.4, 1.8].map((t) => [t, was(t)]);
  await h.ok('freeze'); assert.equal(h.steps.length, 1);
  before.forEach(([t, v]) => close(was(t > 0.8 ? t + 1 : t), v, 0.8, `the move at ${t}`)); close(was(1.3), was(0.8), 0.001); close(was(1.75), was(0.8), 0.001);
  const tr = h.L('Clip').property('ADBE Time Remapping'); close([0, 0.8, 1.3, 1.8, 3].map((t) => tr.valueAtTime(t, false)), [0, 0.8, 0.8, 0.8, 2], 0.001);
  assert.deepEqual([h.L('A').outPoint, h.L('Clip').outPoint, h.L('Later').startTime], [6, 7, 3]);
  const g = await make(); g.L('Later').startTime = 3; await g.ok('freeze', { push: true }); assert.equal(g.L('Later').startTime, 4);
  await (await comp([text('A', { layer: sel })], { time: 2 })).no('freeze', /nothing moves/);
});

test('loop: closes on the first key, repeats, the Work Area is one turn; the person’s own expression stays', async () => {
  const h = await comp([text('A', { layer: sel, sk: [{ time: 1, value: [100, 100] }, { time: 1.4, value: [120, 120] }, { time: 2, value: [90, 90] }], rk: [{ time: 1, value: 0 }, { time: 2.4, value: 360 }] }), text('B', { layer: sel })]);
  h.tf('B', 'Opacity').expression = 'wiggle(1, 5)';
  const r = await h.ok('loop'); assert.equal(h.steps.length, 1); const s = h.tf('A', 'Scale'), z = h.tf('A', 'Rotate Z');
  assert.equal(s.numKeys, 4); assert.equal(z.numKeys, 2, 'a whole turn is closed already'); close([h.comp.workAreaStart, h.comp.workAreaDuration], [1, 1.4]);
  for (const t of [1, 1.3, 1.9]) { close(s.valueAtTime(t + 1.4, false), s.valueAtTime(t, false), 0.001); close(s.valueAtTime(t + 2.8, false), s.valueAtTime(t, false), 0.001); }
  assert.equal(h.tf('B', 'Opacity').expression, 'wiggle(1, 5)'); assert.match(r.summary, /own expression/);
});

test('depth: the first frame does not change, the background never shows its edge, each layer at its own depth', async () => {
  const h = await comp([text('Title', { layer: sel, position: [600, 400] }), shot('Mid', 800, 600, { layer: sel, position: [1200, 700] }), shot('BG', 1920, 1080, { layer: sel })]);
  const was = ['Title', 'Mid', 'BG'].map((n) => corners(h.L(n), 0)); await h.ok('depth');
  assert.equal(h.steps.length, 2, 'the first measurement, then ONE step'); assert.ok(!/temporary/i.test(h.steps[1]), h.steps.join());
  ['Title', 'Mid', 'BG'].forEach((n, i) => close([].concat(...corners(h.L(n), 0)), [].concat(...was[i]), 0.05, n));
  for (const d of [0, 100, 300]) { h.L('MOE Parallax').property('ADBE Effect Parade').property('MOE Depth').property(1).setValue(d); for (let t = 0; t < 10; t += 0.25) { const [a, b] = corners(h.L('BG'), t); assert.ok(a[0] <= 0.05 && a[1] <= 0.05 && b[0] >= 1919.9 && b[1] >= 1079.9, `edge at ${t}, depth ${d}: ${a} ${b}`); } }
  const move = (n) => corners(h.L(n), 9.9)[0][0] - corners(h.L(n), 0)[0][0]; assert.notEqual(Math.round(move('Title')), Math.round(move('BG')));
  assert.deepEqual(h.comp.selectedLayers.map((l) => l.name), ['MOE Parallax'], 'its number is what you see in Effect Controls'); ['Title', 'BG'].forEach((n) => { h.L(n).selected = true; }); await h.no('depth', /camera here already/);
});

test('cover: fills without stretching; a tall picture in a wide frame fits, with one blurred copy behind it', async () => {
  const h = await comp([shot('Wide', 1280, 720, { layer: sel, position: [100, 100] }), shot('Tall', 1080, 1920, { layer: sel, scale: [20, 20] }), shot('Turned', 1080, 1920, { layer: sel, rotation: 90 }), text('T', { layer: sel })]);
  const r = await h.ok('cover'); assert.equal(h.steps.length, 1);
  close(h.tf('Wide', 'Scale').value, [150, 150]); close(corners(h.L('Wide'), 0).flat(), [0, 0, 1920, 1080]); close(h.tf('Tall', 'Scale').value, [56.25, 56.25]); close(h.tf('Turned', 'Scale').value, [100, 100]);
  const f = h.L('MOE Fill · Tall'); assert.equal(f.index, h.L('Tall').index + 1); const [a, b] = corners(f, 0); assert.ok(a[0] < 0 && a[1] < 0 && b[0] > 1920 && b[1] > 1080); assert.ok(f.property('ADBE Effect Parade').property('MOE Blur')); assert.equal(h.L('MOE Fill · Wide'), undefined);
  assert.match(r.summary, /T \(not a picture\)/); assert.match(r.summary, /1 enlarged past 130%/);
});

test('scenes: one layer per shot, end to end, on frames; no cuts is said', async () => {
  const h = await comp([shot('Film', 1920, 1080, { layer: sel, source: { cuts: [2.01, 2.05, 5, 9.95] } }), text('X')]);
  await h.ok('scenes'); const s = h.comp._layers.filter((l) => /^Shot/.test(l.name)); assert.deepEqual(s.map((l) => [l.name, Math.round(l.inPoint * 100) / 100, l.outPoint]), [['Shot 01', 0, 2], ['Shot 02', 2, 5], ['Shot 03', 5, 10]]);
  assert.equal(h.steps.filter((x) => !/no undo group/.test(x)).length <= 2, true, h.steps.join());
  await (await comp([shot('One', 1920, 1080, { layer: sel })])).no('scenes', /no cuts/);
});

test('colour: shapes and solids on one null; changing it there changes all of them; a keyed colour stays', async () => {
  const red = [1, 0, 0], h = await comp([{ name: 'S1', source: { kind: 'solid', color: red }, selected: true }, { name: 'S2', source: { kind: 'solid', color: [0.98, 0.02, 0] }, selected: true }, { name: 'S3', source: { kind: 'solid', color: [0, 0, 1] }, selected: true }]);
  const r = await h.ok('colour'); assert.equal(h.steps.length, 1); assert.match(r.summary, /3 colours linked to 2/);
  const fx = h.L('MOE Colours').property('ADBE Effect Parade'); fx.property('Colour 1').property(1).setValue([0, 1, 0, 1]);
  const col = (n) => h.L(n).property('ADBE Effect Parade').property('MOE Colour Link')._children.find((c) => c.name === 'Color').valueAtTime(0, false);
  close(col('S1'), [0, 1, 0, 1]); close(col('S2'), [0, 1, 0, 1]); close(col('S3'), [0, 0, 1, 1]);
  assert.deepEqual(h.L('S1').source.mainSource.color, red, 'the shared solid itself is never changed');
});

test('time: ends with the last thing you see, backgrounds come along; inside another comp it asks first', async () => {
  const h = await comp([text('A', { ok: [{ time: 3, value: 100 }, { time: 4, value: 0 }] }), shot('BG', 1920, 1080, { source: { kind: 'solid' } })], { otherComps: [] });
  await h.ok('time'); assert.equal(h.steps.length, 1); close([h.comp.duration, h.L('BG').outPoint, h.comp.workAreaDuration], [4, 4, 4]);
  const g = await comp([text('A', { ok: [{ time: 3, value: 100 }, { time: 4, value: 0 }] })]); g.env.project.items.addComp('Outer', 1920, 1080, 1, 10, 25).layers.add(g.comp);
  const r = await g.no('time', /Press it again/); assert.equal(r.code, 'ASK'); await g.ok('time', { anyway: true }); close(g.comp.duration, 4);
});

test('render: the Work Area on the content, the next free number in the folder; nothing is rendered', async () => {
  const h = await comp([text('A', { ok: [{ time: 3, value: 100 }, { time: 4, value: 0 }] })], { project: { projectFile: '/p/Promo.aep', outputFile: '/out/Main.mov', files: ['/out/Promo_Main_v01.mov', '/out/Promo_Main_v07.mov'] } });
  const r = await h.ok('render'); assert.match(r.summary, /Promo_Main_v08\.mov/); const q = h.env.project.renderQueue; assert.equal(q._items.length, 1); assert.equal(q.renders.length, 0); close(q._items[0].timeSpanDuration, 4);
  const r2 = await h.ok('render'); assert.match(r2.summary, /v09/, 'one waiting in the queue counts too');
});
