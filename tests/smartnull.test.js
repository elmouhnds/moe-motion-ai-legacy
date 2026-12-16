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
