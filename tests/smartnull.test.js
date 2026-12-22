'use strict';
/* v1.17 Smart Null (docs/features/SMART_NULL.md). Mock only — the mock records parenting, it does not move pixels:
   that "nothing jumps" is After Effects' own documented Layer.parent compensation, still to be seen in After Effects. */
const test = require('node:test');
const assert = require('node:assert/strict');
const NP = require('../extension/features/quick/nullPlan');
const { createTestServices } = require('./helpers/harness');
const { T, studioComp } = require('./fixtures/studio');

const L = (id, name, index, parentId = null, extra = {}) => Object.assign({ id, name, index, parentId, threeD: false, type: 'av', selectionOrder: index }, extra);
const ctxOf = (all, selIds) => ({ compLayers: all.map((l) => ({ id: l.id, name: l.name, index: l.index, parentId: l.parentId })), layers: all.filter((l) => selIds.includes(l.id)) });

test('hard case 1: a hierarchy in the selection — only its top goes under the null, Arm → Hand stays', () => {
  const all = [L(1, 'Arm', 1), L(2, 'Hand', 2, 1), L(3, 'Finger', 3, 2), L(4, 'Box', 4)];
  const s = NP.structure(ctxOf(all, [1, 2, 3, 4]));
  assert.deepEqual(s.roots.map((r) => r.name), ['Arm', 'Box']);
  assert.deepEqual(s.kept.map((k) => `${k.name}>${k.under}`), ['Hand>Arm', 'Finger>Hand']);
  assert.equal(s.parentId, null);
  // a selected grandparent with an unselected middle still counts: Finger follows Arm through Hand
  const s2 = NP.structure(ctxOf(all, [1, 3]));
  assert.deepEqual(s2.roots.map((r) => r.name), ['Arm']);
});

test('hard case 2 + 3: a shared parent is kept; different parents are named before Apply, Keep links leaves them out', () => {
  const all = [L(1, 'Character', 1), L(2, 'Body', 2, 1), L(3, 'Arm', 3, 2), L(4, 'Leg', 4, 2), L(5, 'Hat', 5, 1), L(6, 'Logo', 6)];
  // Arm + Leg share Body → the null goes under Body, nothing relinked
  let s = NP.structure(ctxOf(all, [3, 4]));
  assert.equal(s.parentName, 'Body'); assert.equal(s.relinked.length, 0);
  // Arm (Body) + Hat (Character) → the deepest shared parent is Character; Arm loses Body → warned
  s = NP.structure(ctxOf(all, [3, 5]));
  assert.equal(s.parentName, 'Character');
  assert.deepEqual(s.relinked.map((r) => `${r.name}<${r.from}`), ['Arm<Body']);
  assert.match(NP.warnings(s, [])[0], /Arm \(now under Body\) will follow the null instead/);
  // Keep links: Arm stays with Body, the null takes Hat only (and its own parent again)
  s = NP.structure(ctxOf(all, [3, 5]), { keepLinks: true });
  assert.deepEqual(s.roots.map((r) => r.name), ['Hat']); assert.deepEqual(s.left.map((r) => r.name), ['Arm']); assert.equal(s.parentName, 'Character');
  // nothing shared at all → the comp
  s = NP.structure(ctxOf(all, [3, 6]));
  assert.equal(s.parentId, null); assert.deepEqual(s.relinked.map((r) => r.name), ['Arm']);
});

test('hard case 4: 3D — the anchor points in the shared parent\'s space, never a 2D guess', () => {
  const all = [L(1, 'Rig', 1, null, { threeD: true }), L(2, 'A', 2, 1, { threeD: true }), L(3, 'B', 3, 1, { threeD: true })];
  const s = NP.structure(ctxOf(all, [2, 3]));
  assert.equal(s.threeD, true); assert.equal(s.parentName, 'Rig');
  const p = NP.place(s, { positions: new Map([[2, [0, 0, -200]], [3, [100, 50, 200]]]), boxes: new Map(), comp: { width: 1920, height: 1080 } }, 'centre');
  assert.deepEqual(p.position, [50, 25, 0]); assert.equal(p.space, 'parent');
  // a 2D selection: the measured comp box, at its centre / bottom / first
  const s2 = NP.structure(ctxOf([L(1, 'A', 1), L(2, 'B', 2)], [1, 2]));
  const boxes = new Map([[1, [100, 100, 300, 200]], [2, [500, 300, 700, 500]]]);
  assert.deepEqual(NP.place(s2, { boxes, comp: { width: 1920, height: 1080 } }, 'centre').position, [400, 300]);
  assert.deepEqual(NP.place(s2, { boxes, comp: { width: 1920, height: 1080 } }, 'bottom').position, [400, 500]);
  assert.deepEqual(NP.place(s2, { boxes, comp: { width: 1920, height: 1080 } }, 'first').position, [200, 150]);
  assert.deepEqual(NP.place(s2, { boxes, comp: { width: 1920, height: 1080 } }, 'comp').position, [960, 540]);
});

test('hard cases 5–7: an expression without value is named; a matte pair is never split; names never repeat', () => {
  assert.equal(NP.usesValue('value + wiggle(2, 20)'), true);
  assert.equal(NP.usesValue('[960, 540] // value'), false);
  assert.equal(NP.usesValue('thisComp.layer("A").transform.value'), false, 'another property\'s .value is not this one');
  const s = NP.structure(ctxOf([L(1, 'A', 1)], [1]));
  assert.match(NP.warnings(s, [{ name: 'A', code: '[960, 540]' }])[0], /does not use value/);
  assert.deepEqual(NP.warnings(s, [{ name: 'A', code: 'value + [0, 10]' }]), []);
  const all = [L(1, 'Matte', 1), L(2, 'Photo', 2, null, { matteId: 1 }), L(3, 'Text', 3)];
  assert.equal(NP.above(NP.structure(ctxOf(all, [2, 3])), ctxOf(all, [2, 3])), 1, 'above the matte, not between');
  assert.equal(NP.above(NP.structure(ctxOf(all, [3])), ctxOf(all, [3])), 3);
  assert.equal(NP.uniqueName('Control', ['Control', 'Control 2']), 'Control 3');
  assert.equal(NP.uniqueName('  ', []), 'Control');
});

test('on the mock: roots only, under the shared parent, one undo, read back, restore exact', async () => {
  const fx = studioComp([
    { name: 'Character', transform: T({ pos: [960, 540] }) },
    { name: 'Arm', transform: T({ pos: [100, 0] }), rect: { left: -50, top: -20, width: 100, height: 40 } },
    { name: 'Hand', transform: T({ pos: [80, 0] }), rect: { left: -20, top: -20, width: 40, height: 40 } },
    { name: 'Hat', transform: T({ pos: [0, -200] }), rect: { left: -40, top: -40, width: 80, height: 80 } },
    { name: 'Control', transform: T({ pos: [0, 0] }) }
  ]);
  const { services, comp } = await createTestServices(fx);
  const N = (n) => comp._layers.find((l) => l.name === n);
  N('Arm').setParentWithJump(N('Character')); N('Hat').setParentWithJump(N('Character')); N('Hand').setParentWithJump(N('Arm'));
  comp._layers.forEach((l) => { l.selected = ['Arm', 'Hand', 'Hat'].includes(l.name); });
  const before = comp._layers.map((l) => l.name);
  const card = await services.executor.check('quick.parentToNull', { name: 'Control' });
  assert.ok(card.ok, JSON.stringify(card.errors));
  assert.match(card.prepared.preview.items.join(' · '), /under Character/);
  assert.match(card.prepared.preview.items.join(' · '), /keeps Hand → Arm/);
  const r = await services.executor.run('quick.parentToNull', { name: 'Control' });
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const ctl = N('Control 2');
  assert.ok(ctl, 'a unique name ("Control" was taken)');
  assert.equal(ctl.parent, N('Character'), 'the null joined the shared parent');
  assert.equal(N('Arm').parent, ctl); assert.equal(N('Hat').parent, ctl);
  assert.equal(N('Hand').parent, N('Arm'), 'the hierarchy inside the selection is untouched');
  assert.equal(comp._layers.indexOf(ctl), comp._layers.indexOf(N('Arm')) - 1, 'right above the topmost root');
  assert.ok(ctl.selected && !N('Arm').selected, 'the null is selected, ready to animate');
  const restored = await services.executor.restore(r.checkpointId);
  assert.ok(restored.ok);
  assert.equal(N('Control 2'), undefined);
  assert.equal(N('Arm').parent, N('Character')); assert.equal(N('Hat').parent, N('Character')); assert.equal(N('Hand').parent, N('Arm'));
  assert.deepEqual(comp._layers.map((l) => l.name), before);
});

test('on the mock: a 3D selection gets a 3D null at its anchor points; the host refuses a cycle', async () => {
  const fx = studioComp([
    { name: 'A', threeD: true, transform: T({ threeD: true, pos: [100, 200, -300] }) },
    { name: 'B', threeD: true, transform: T({ threeD: true, pos: [300, 400, 300] }) }
  ]);
  const { services, comp, sandbox } = await createTestServices(fx);
  const N = (n) => comp._layers.find((l) => l.name === n);
  comp._layers.forEach((l) => { l.selected = true; });
  const r = await services.executor.run('quick.parentToNull', {});
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const ctl = N('Control');
  assert.equal(ctl.threeDLayer, true);
  assert.deepEqual(Array.from(ctl.property('ADBE Transform Group').property('ADBE Position').value), [200, 300, 0]);
  // the op itself: a shared parent inside the selection is refused before anything is made
  const n0 = comp._layers.length;
  const out = JSON.parse(sandbox.MOE_dispatch('layers.parentToNull', JSON.stringify({ compId: comp.id, layerIds: [N('A').id], name: 'X', position: [0, 0], parentId: N('A').id })));
  assert.equal(out.ok, false); assert.match(out.error.message, /inside the selection/);
  assert.equal(comp._layers.length, n0);
});

test('v1.18 Release Null: nested nulls in one click, the nearest kept ancestor, locked / animated / used are handled', () => {
  const all = [L(1, 'Character', 1), L(2, 'Control', 2, 1), L(3, 'Inner', 3, 2), L(4, 'Arm', 4, 3), L(5, 'Hat', 5, 2), L(6, 'Logo', 6)];
  const s = NP.releaseStructure(ctxOf(all, [2, 3]));
  assert.deepEqual(s.released.map((r) => r.name), ['Control', 'Inner']);
  assert.deepEqual(s.moves.map((m) => `${m.name}>${m.to}`).sort(), ['Arm>Character', 'Hat>Character'], 'past both released nulls to Character');
  const U = (o) => Object.assign({ isNull: true, parentId: null, animated: false, children: [], usedBy: [], matteFor: [] }, o);
  let p = NP.releasePlan([U({ id: 2, name: 'Control', parentId: 1, children: [{ id: 3, name: 'Inner' }, { id: 5, name: 'Hat' }] }), U({ id: 3, name: 'Inner', parentId: 2, children: [{ id: 4, name: 'Arm' }] })]);
  assert.ok(p.ok); assert.deepEqual(p.moves.map((m) => [m.name, m.parentId]), [['Hat', 1], ['Arm', 1]]); assert.deepEqual(p.remove, [2, 3]);
  p = NP.releasePlan([U({ id: 2, name: 'Control', children: [{ id: 5, name: 'Hat', locked: true }] })]);
  assert.equal(p.ok, false); assert.match(p.error, /Unlock first: Hat/);
  p = NP.releasePlan([U({ id: 2, name: 'Control', animated: true, children: [{ id: 5, name: 'Hat' }] })]);
  assert.equal(p.ok, false); assert.match(p.error, /animated/);
  assert.ok(NP.releasePlan([U({ id: 2, name: 'Control', animated: true, children: [{ id: 5, name: 'Hat' }] })], { evenIfAnimated: true }).ok);
  p = NP.releasePlan([U({ id: 2, name: 'Control', usedBy: ['Shadow'], children: [{ id: 5, name: 'Hat' }] }), U({ id: 7, name: 'Box', isNull: false, children: [{ id: 8, name: 'Dot' }] })]);
  assert.deepEqual(p.remove, []); assert.deepEqual(p.kept.map((k) => k.name), ['Control', 'Box']);
  assert.match(p.kept[0].why, /expression uses it \(Shadow\)/); assert.match(p.kept[1].why, /not a null/);
});

test('v1.18 Release Null on the mock: Parent to Null, then Release — every parent back, the null and its solid gone', async () => {
  const fx = studioComp([
    { name: 'Character', transform: T({ pos: [960, 540] }) },
    { name: 'Arm', transform: T({ pos: [100, 0] }), rect: { left: -50, top: -20, width: 100, height: 40 } },
    { name: 'Hat', transform: T({ pos: [0, -200] }), rect: { left: -40, top: -40, width: 80, height: 80 } }
  ]);
  const { services, comp, sandbox } = await createTestServices(fx);
  const N = (n) => comp._layers.find((l) => l.name === n);
  N('Arm').setParentWithJump(N('Character')); N('Hat').setParentWithJump(N('Character'));
  const items0 = sandbox.app.project._items.length;
  comp._layers.forEach((l) => { l.selected = ['Arm', 'Hat'].includes(l.name); });
  const a = await services.executor.run('quick.parentToNull', {});
  assert.equal(a.status, 'success', JSON.stringify(a.verification || a.errors));
  assert.equal(N('Arm').parent, N('Control'));
  comp._layers.forEach((l) => { l.selected = l.name === 'Control'; });
  const card = await services.executor.check('quick.releaseNull', {});
  assert.ok(card.ok, JSON.stringify(card.errors));
  assert.match(card.prepared.preview.items.join(' · '), /Arm → Character/);
  const r = await services.executor.run('quick.releaseNull', {});
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  assert.equal(N('Control'), undefined, 'the null is gone');
  assert.equal(N('Arm').parent, N('Character')); assert.equal(N('Hat').parent, N('Character'));
  assert.equal(sandbox.app.project._items.length, items0, 'its "Null N" solid went with it');
  // an animated null is refused before anything changes
  comp._layers.forEach((l) => { l.selected = ['Arm', 'Hat'].includes(l.name); });
  await services.executor.run('quick.parentToNull', {});
  N('Control').property('ADBE Transform Group').property('ADBE Position').setValueAtTime(0, [0, 0]);
  N('Control').property('ADBE Transform Group').property('ADBE Position').setValueAtTime(1, [100, 0]);
  comp._layers.forEach((l) => { l.selected = l.name === 'Control'; });
  const no = await services.executor.run('quick.releaseNull', {});
  assert.notEqual(no.status, 'success'); assert.match(JSON.stringify(no.errors), /animated/);
  assert.equal(N('Arm').parent, N('Control'), 'nothing changed');
});

/* ---------- v1.18 Follow Position Only: the expression IS the maths ---------- */
const FP = require('../extension/features/quick/followPlan');
// evaluate SRC the way After Effects would, with stub layers whose world point we know
const V = (a, b, f) => a.map((x, i) => f(x, b[i] || 0));
function evalSrc(code, env) {
  const fn = new Function('thisComp', 'effect', 'time', 'value', 'hasParent', 'parent', 'add', 'sub', 'mul', code.replace(/\nout;$/, '\nreturn out;'));
  const leader = { anchorPoint: { valueAtTime: () => [0, 0, 0] }, toWorld: (p, t) => env.world(t) };
  return fn({ layer: () => leader }, () => () => env.amount, env.time, env.value, !!env.fromParent, { fromWorld: env.fromParent },
    (a, b) => V(a, b, (x, y) => x + y), (a, b) => V(a, b, (x, y) => x - y), (a, k) => a.map((x) => x * k));
}

test('v1.18 Follow Position: the written expression equals followPlan.at — lag, axes, amount, a parent\'s space', () => {
  const world = (t) => [100 + 200 * t, 50 + 30 * t * t, 10 * t];
  const fromParent = (p) => [p[0] / 2, p[1] / 2, p[2] / 2]; // a parent scaled 200 %
  for (const axes of ['all', 'x', 'y']) for (const lag of [0, 0.2]) for (const amount of [100, 40]) for (const par of [null, fromParent]) for (const value of [[300, 400], [300, 400, -50]]) {
    const o = { leader: 'Car', t0: 1, lag, axes, point: 'anchor' };
    for (const time of [0, 1, 1.5, 3.2]) {
      const env = { world, amount, fromParent: par, time, value };
      const got = evalSrc(FP.SRC(o), env), want = FP.at(o, env, time, value);
      assert.equal(got.length, value.length);
      got.forEach((g, i) => assert.ok(Math.abs(g - want[i]) < 1e-9, `${axes} lag ${lag} amt ${amount} ${par ? 'parent' : ''} t ${time}: ${g} vs ${want[i]}`));
    }
  }
  // at t0 nothing moves; X only never moves Y
  const o = { leader: 'Car', t0: 1, lag: 0, axes: 'x' };
  assert.deepEqual(FP.at(o, { world }, 1, [300, 400]), [300, 400]);
  assert.equal(FP.at(o, { world }, 3, [300, 400])[1], 400);
  assert.equal(FP.leaderOf(FP.SRC({ leader: 'A "b"', t0: 0 })), 'A "b"');
  assert.ok(FP.isMine(FP.SRC({ leader: 'x', t0: 0 })));
});

test('v1.18 Follow Position: leader = first selected; parented-to-leader left out; duplicate names refused', () => {
  const ctx = (sel, extra = []) => ({ compLayers: [{ id: 1, name: 'Car' }, { id: 2, name: 'Label', parentId: null }, { id: 3, name: 'Wheel', parentId: 1 }].concat(extra), layers: sel });
  let s = FP.structure(ctx([{ id: 2, name: 'Label', selectionOrder: 1 }, { id: 1, name: 'Car', selectionOrder: 0, type: 'av' }, { id: 3, name: 'Wheel', selectionOrder: 2, parentId: 1 }]));
  assert.equal(s.leader.name, 'Car'); assert.deepEqual(s.followers.map((l) => l.name), ['Label']); assert.deepEqual(s.skipped.map((l) => l.name), ['Wheel']);
  s = FP.structure(ctx([{ id: 1, name: 'Car', selectionOrder: 0 }, { id: 3, name: 'Wheel', selectionOrder: 1, parentId: 1 }]));
  assert.match(s.error, /already moves with Car/);
  s = FP.structure(ctx([{ id: 1, name: 'Car', selectionOrder: 0 }, { id: 2, name: 'Label', selectionOrder: 1 }], [{ id: 9, name: 'Car' }]));
  assert.match(s.error, /Two layers are named "Car"/);
  assert.equal(FP.structure(ctx([{ id: 1, name: 'Cam', type: 'camera', selectionOrder: 0 }, { id: 2, name: 'Label', selectionOrder: 1 }])).point, 'origin');
});

test('v1.18 Follow Position on the mock: one plan, the slider + the expression, refusals before writing, exact restore', async () => {
  const fx = studioComp([
    { name: 'Car', transform: T({ pos: [200, 500] }) },
    { name: 'Label', transform: T({ pos: [200, 400] }) },
    { name: 'Badge', transform: T({ pos: [260, 400] }) }
  ]);
  const { services, comp } = await createTestServices(fx);
  const N = (n) => comp._layers.find((l) => l.name === n);
  const pos = (n) => N(n).property('ADBE Transform Group').property('ADBE Position');
  const sel = (names) => { comp._layers.forEach((l) => { l.selected = names.includes(l.name); }); names.forEach((n, i) => { N(n)._selOrder = i; }); };
  sel(['Car', 'Label', 'Badge']);
  const ctx = await services.executor.readContext();
  assert.equal(ctx.layers.find((l) => l.selectionOrder === 0).name, comp.selectedLayers[0].name, 'the context follows After Effects\' selection order');
  const r = await services.executor.run('quick.followPosition', { lag: 3, amount: 80 });
  assert.equal(r.status, 'success', JSON.stringify(r.verification || r.errors));
  const followers = ['Car', 'Label', 'Badge'].filter((n) => /MOE Follow Position/.test(pos(n).expression || ''));
  assert.equal(followers.length, 2);
  for (const n of followers) {
    assert.match(pos(n).expression, /MOE-LINK:\d+/, 'the leader is linked by id (LINKS.md)');
    assert.match(pos(n).expression, /lag = 0\.12/, '3 frames at 25 fps');
    const fxp = N(n).property('ADBE Effect Parade').property('MOE Follow');
    assert.ok(fxp); assert.equal(fxp.property(1).value, 80);
  }
  // re-applying replaces it (never a second slider)
  const again = await services.executor.run('quick.followPosition', { lag: 0 });
  assert.equal(again.status, 'success', JSON.stringify(again.errors || again.verification));
  for (const n of followers) assert.equal(N(n).property('ADBE Effect Parade').numProperties, 1);
  assert.ok((await services.executor.restore(again.checkpointId)).ok);
  assert.ok((await services.executor.restore(r.checkpointId)).ok);
  for (const n of followers) { assert.equal(pos(n).expression || '', ''); assert.equal(N(n).property('ADBE Effect Parade').numProperties, 0); }
  // a user's own Position expression is never replaced: that layer is left out and named (v1.22), all of them = refused
  pos(followers[0]).expression = 'value + [0, 10]';
  if (followers.length > 1) {
    const some = await services.executor.run('quick.followPosition', {});
    assert.equal(some.status, 'success', JSON.stringify(some.errors || some.verification));
    assert.ok(some.summary.includes(`left alone: ${followers[0]} (your own expression, kept)`), some.summary);
    assert.equal(pos(followers[0]).expression, 'value + [0, 10]');
    await services.executor.restore(some.checkpointId);
    followers.slice(1).forEach((n) => { pos(n).expression = 'value + [0, 10]'; });
  }
  const no = await services.executor.run('quick.followPosition', {});
  assert.notEqual(no.status, 'success'); assert.match(JSON.stringify(no.errors), /your own expression/);
  assert.equal(pos(followers[0]).expression, 'value + [0, 10]');
});
