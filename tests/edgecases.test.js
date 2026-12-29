'use strict';
/**
 * v1.22 — the far scenarios (docs/features/EDGE_CASES.md): the right kind of property, one odd layer in a selection,
 * the user's own expressions, parented layers, a separated Position, a keyed carousel card.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const Q = require('../extension/features/expressions/quick');
const FITS = require('../extension/features/expressions/fits');
const TOP = require('../extension/features/expressions/onTop');
const schema = require('../extension/core/schema');

const box = (name, pos, o = {}) => Object.assign({ name, selected: true, transform: TA({ pos }), rect: { left: -50, top: -50, width: 100, height: 100 } }, o);
const withExpr = (L, mn, e) => { const i = L.transform.findIndex((x) => x.matchName === mn); L.transform[i] = Object.assign({}, L.transform[i], { expression: e }); return L; };
const tg = (L, mn) => L.property('ADBE Transform Group').property(mn);
const byName = (comp, n) => comp._layers.find((l) => l.name === n);
const run = (s, tool, args) => s.executor.run(tool, Object.assign(schema.defaults(s.registry.get(tool).params), args), { approved: true });
const why = (r) => JSON.stringify([r.status, r.errors, r.reasons, r.verification]);
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

async function maskPath(keys = [0.4, 1, 2]) {
  const t = await createTestServices(studioComp([box('Wipe', [700, 540])]));
  const L = byName(t.comp, 'Wipe');
  await t.services.host.call('masks.ellipse', { compId: t.comp.id, layerId: L.id, center: [50, 50], size: [40, 40], feather: 0 });
  const M = L.property('ADBE Mask Parade').property(1).property('ADBE Mask Shape');
  keys.forEach((k) => M.setValueAtTime(k, M.value.clone()));
  keys.forEach((_, i) => M.setSelectedAtKey(i + 1, true));
  M.selected = true;
  return Object.assign(t, { L, M });
}

/* ---------- the right kind of property ---------- */
test('a Mask Path loops by time, never with loopOut; every preset that needs numbers is refused before writing', async () => {
  for (const id of ['loopCycle', 'loopPingPong', 'loopInOut']) {
    const { services, M } = await maskPath();
    const r = await run(services, 'expressions.quick', { preset: id });
    assert.equal(r.status, 'success', why(r));
    assert.doesNotMatch(M.expression, /loop(Out|In)\(/, id);
    assert.match(M.expression, /valueAtTime/);
    assert.deepEqual(Q.parse(M.expression), { preset: id, live: false, values: {} }, 'the Layer Reader still reads it back');
  }
  for (const id of Object.keys(Q.PRESETS)) {
    const { services, comp, M } = await maskPath();
    const before = M.expression;
    const r = await run(services, 'expressions.quick', { preset: id });
    if (FITS.TIME.has(id)) { assert.equal(r.status, 'success', `${id} ${why(r)}`); continue; }
    assert.notEqual(r.status, 'success', id);
    assert.match(why(r), /path/, id);
    assert.equal(M.expression, before);
    assert.equal(comp._layers[0].property('ADBE Effect Parade').numProperties, 0, `${id}: no slider left behind`);
  }
});

test('the path loops are the loops After Effects makes: same time read, before, inside and after the keys', () => {
  // the generated code, run with a stand-in property whose "value" is the time it is read at
  const evalAt = (id, time) => {
    const keys = [0.4, 1, 2];
    const thisProperty = { numKeys: 3, key: (i) => ({ time: keys[i - 1] }), valueAtTime: (t) => t };
    const body = Q.code(id, {}, false, undefined, 'SHAPE').replace(/^[^\n]*\n/, '');
    const cut = body.lastIndexOf(id === 'loopPingPong' ? '(time <= b' : '\n') + (id === 'loopPingPong' ? 0 : 1);
    return new Function('thisProperty', 'time', 'value', `${body.slice(0, cut)}\nreturn ${body.slice(cut)}`)(thisProperty, time, time); // eslint-disable-line no-new-func
  };
  for (const id of ['loopCycle', 'loopPingPong', 'loopInOut']) for (let t = -3; t < 9; t += 0.13) assert.ok(near(evalAt(id, t), FITS.loopTime(id, t, 0.4, 2)), `${id} @ ${t}`);
  assert.ok(near(FITS.loopTime('loopCycle', 2.5, 0.4, 2), 0.9)); // 0.5 s after the last key = 0.5 s after the first
  assert.ok(near(FITS.loopTime('loopPingPong', 2.5, 0.4, 2), 1.5)); // …and backwards
  assert.ok(near(FITS.loopTime('loopPingPong', 4.1, 0.4, 2), 0.9)); // one length back (1.6 s), then 0.5 s forward again
});

test('one-number presets refuse Position, two-value presets refuse Rotation, numbers still loop with loopOut', () => {
  assert.match(FITS.why('blink', 'TwoD_SPATIAL', 'Blinker'), /made for Opacity/);
  assert.match(FITS.why('swing', 'TwoD', 'Swing'), /made for Rotation/);
  assert.match(FITS.why('orbit', 'OneD', 'Orbit'), /made for Position/);
  assert.match(FITS.why('loopOffset', 'SHAPE', 'Loop Offset'), /cannot keep adding up/);
  for (const t of ['OneD', 'TwoD', 'TwoD_SPATIAL', 'COLOR']) for (const id of ['wiggle', 'loopCycle', 'inertia', 'cascade']) assert.equal(FITS.why(id, t, id), '', `${id} on ${t}`);
  assert.match(Q.code('loopCycle', {}, false, undefined, 'OneD'), /loopOut\("cycle"\)/);
  const ids = [].concat(...Object.values(FITS.ONE), ...Object.values(FITS.TWO), ...FITS.TIME);
  ids.forEach((id) => assert.ok(Q.PRESETS[id], id));
});

/* ---------- on top of your own expression ---------- */
test('On top: the last value is found, everything before it is kept word for word, blocks are refused', () => {
  const ok = [
    ['value', '', 'value'],
    ['value + [0, 10];', '', 'value + [0, 10]'],
    ['var a = 5;\nvalue + a // up', 'var a = 5;', 'value + a'],
    ['x = 1\ny = 2\n[x, y]', 'x = 1', 'y = 2\n[x, y]'], // no ; before [ : JavaScript itself reads it as one statement
    ['x = 1;\ny = 2;\n[x, y]', 'x = 1;\ny = 2;', '[x, y]'],
    ['var s = "a;b\\"}";\nvalue', 'var s = "a;b\\"}";', 'value'],
    ['if (time > 1) { k = 2; } else { k = 1; }\nvalue * k;', 'if (time > 1) { k = 2; } else { k = 1; }', 'value * k'],
    ['function f(x) { return x; }\nf(value)', 'function f(x) { return x; }', 'f(value)'],
    ['value +\n  10', '', 'value +\n  10'],
    ['thisComp.layer("A; B")\n  .transform.position', '', 'thisComp.layer("A; B")\n  .transform.position'],
    ['/* note; */ value', '', 'value']
  ];
  for (const [src, head, last] of ok) { const r = TOP.split(src); assert.equal(r.error, undefined, src); assert.equal(r.last, last, src); assert.equal(r.head.replace(/\/\*.*\*\//, '').trim(), head, src); }
  for (const bad of ['', '  ', 'if (a) { value } else { 0 }', 'var x = 3', 'var x = 3;', 'value + (', '"open', 'for (;;) {}']) assert.ok(TOP.split(bad).error, JSON.stringify(bad));
});

test('On top of yours: your motion + the wiggle\'s own movement; again = not twice; Restore and Trash bring yours back', async () => {
  const mine = 'var k = 10;\nadd(value, [k, 0])';
  const { services, comp } = await createTestServices(studioComp([withExpr(box('A', [700, 540]), 'ADBE Position', mine)]));
  const P = tg(byName(comp, 'A'), 'ADBE Position');
  const r = await run(services, 'expressions.quick', { preset: 'drift', pxs: 100, onTop: true });
  assert.equal(r.status, 'success', why(r));
  assert.match(r.summary, /on top of your expression/);
  // drift adds 100 px a second from the layer's start; yours adds 10
  assert.ok(near(P.valueAtTime(2, false)[0], 700 + 10 + 200, 1e-3), String(P.valueAtTime(2, false)));
  assert.ok(near(P.valueAtTime(2, false)[1], 540, 1e-3));
  assert.doesNotMatch(P.expression, /\/\/ MOE/, 'it stays YOUR expression for every other tool');
  assert.equal(TOP.yours(P.expression), `${mine};`);
  const r2 = await run(services, 'expressions.quick', { preset: 'drift', pxs: 100, onTop: true });
  assert.equal(r2.status, 'success', why(r2));
  assert.ok(near(P.valueAtTime(2, false)[0], 910, 1e-3), 'a second run replaces the first, it does not add to it');
  await services.executor.restore(r2.checkpointId); await services.executor.restore(r.checkpointId);
  assert.equal(P.expression, mine);
  // Trash takes only MOE's part
  await run(services, 'expressions.quick', { preset: 'drift', pxs: 100, onTop: true });
  await services.host.call('rigs.remove', { compId: comp.id, layers: [byName(comp, 'A').id] });
  assert.equal(P.expression, `${mine};`);
  assert.equal(byName(comp, 'A').property('ADBE Effect Parade').numProperties, 0);
});

test('On top of a pick-whipped expression (another layer\'s position; a slider on Rotation)', async () => {
  const { services, comp } = await createTestServices(studioComp([withExpr(box('A', [700, 540]), 'ADBE Position', 'thisComp.layer("Lead").transform.position'), Object.assign(box('Lead', [100, 50]), { selected: false })]));
  const r = await run(services, 'expressions.quick', { preset: 'drift', pxs: 100, onTop: true });
  assert.equal(r.status, 'success', why(r));
  const v = tg(byName(comp, 'A'), 'ADBE Position').valueAtTime(2, false);
  assert.ok(near(v[0], 300, 1e-3) && near(v[1], 50, 1e-3), String(v));
  const t = await createTestServices(studioComp([withExpr(box('A', [700, 540]), 'ADBE Rotate Z', 'thisComp.layer("Lead").transform.rotation'), Object.assign(box('Lead', [100, 50]), { selected: false })]));
  tg(byName(t.comp, 'Lead'), 'ADBE Rotate Z').setValue(15);
  const r2 = await run(t.services, 'expressions.quick', { preset: 'timeRotate', speed: 10, onTop: true });
  assert.equal(r2.status, 'success', why(r2));
  assert.ok(near(tg(byName(t.comp, 'A'), 'ADBE Rotate Z').valueAtTime(2, false), 35, 1e-3));
});

test('On top refuses an expression with no single last value, and leaves it as it was', async () => {
  const mine = 'if (time > 1) { value; } else { [0, 0]; }';
  const { services, comp } = await createTestServices(studioComp([withExpr(box('A', [700, 540]), 'ADBE Position', mine)]));
  const r = await run(services, 'expressions.quick', { preset: 'wiggle', onTop: true });
  assert.notEqual(r.status, 'success'); assert.match(why(r), /ends in an if/);
  assert.equal(tg(byName(comp, 'A'), 'ADBE Position').expression, mine);
});

/* ---------- one odd layer never stops the others ---------- */
test('wiggle on a mixed selection: yours is left alone and named, a camera gets its numbers in the code', async () => {
  const cam = { name: 'Cam', selected: true, camera: true, transform: TA({ pos: [960, 540, -1000], threeD: true }) };
  const { services, comp } = await createTestServices(studioComp([box('A', [700, 540]), withExpr(box('B', [1200, 400]), 'ADBE Position', 'value'), cam]));
  const r = await run(services, 'expressions.quick', { preset: 'wiggle' });
  assert.equal(r.status, 'success', why(r));
  assert.match(r.summary, /left alone: B › position \(your own expression, kept\)/);
  assert.match(tg(byName(comp, 'A'), 'ADBE Position').expression, /effect\("MOE Wiggle Frequency"\)/);
  assert.match(tg(byName(comp, 'Cam'), 'ADBE Position').expression, /wiggle\(2, 30\)/);
  assert.equal(tg(byName(comp, 'B'), 'ADBE Position').expression, 'value');
  await services.executor.restore(r.checkpointId);
  ['A', 'Cam'].forEach((n) => assert.equal(tg(byName(comp, n), 'ADBE Position').expression, ''));
});

test('a grid, a proximity rig and Stare go on without the layer that holds your expression', async () => {
  const make = () => createTestServices(studioComp([box('A', [700, 540]), withExpr(withExpr(box('B', [1200, 400]), 'ADBE Scale', 'value'), 'ADBE Rotate Z', 'time * 10'), box('C', [900, 800]), box('T', [960, 200])]));
  for (const [tool, args, said] of [['grid.build', { mode: 'rect' }, /left out: B/], ['proximity.apply', { scaleUp: true }, null], ['kit.stare', {}, /left alone: B/]]) {
    const { services, comp } = await make();
    const r = await run(services, tool, args);
    assert.equal(r.status, 'success', `${tool} ${why(r)}`);
    assert.match(said ? r.summary : JSON.stringify(r.verification), said || /B \(your own expression, kept/, tool);
    const B = byName(comp, 'B');
    assert.equal(tg(B, 'ADBE Scale').expression, 'value'); assert.equal(tg(B, 'ADBE Rotate Z').expression, 'time * 10');
    if (tool === 'grid.build') { assert.equal(B.parent, null, 'the left-out item is not taken into the grid'); assert.ok(byName(comp, 'A').parent); }
  }
  // Stare on your only layer: refused with the way through, Replace does it, Restore brings yours back
  const { services, comp } = await createTestServices(studioComp([withExpr(box('B', [1200, 400]), 'ADBE Rotate Z', 'time * 10'), box('T', [960, 200])]));
  const no = await run(services, 'kit.stare', {});
  assert.notEqual(no.status, 'success'); assert.match(why(no), /your own expression — turn on Replace existing/);
  assert.equal(byName(comp, 'B').property('ADBE Effect Parade').numProperties, 0);
  const yes = await run(services, 'kit.stare', { replace: true });
  assert.equal(yes.status, 'success', why(yes));
  await services.executor.restore(yes.checkpointId);
  assert.equal(tg(byName(comp, 'B'), 'ADBE Rotate Z').expression, 'time * 10');
});

test('Slide In works on a layer under a turned, scaled null (two of them): on screen it travels the asked way', async () => {
  // comp ← Top (rotated 30°, 200 %) ← Null (rotated −75°, 50 %, mirrored) ← A
  const { services, comp } = await createTestServices(studioComp([box('A', [40, 30]), Object.assign(box('Null', [100, 20]), { selected: false, nullLayer: true }), Object.assign(box('Top', [500, 300]), { selected: false, nullLayer: true })]));
  const [A, N, Top] = ['A', 'Null', 'Top'].map((n) => byName(comp, n));
  tg(N, 'ADBE Rotate Z').setValue(-75); tg(N, 'ADBE Scale').setValue([-50, 50]);
  tg(Top, 'ADBE Rotate Z').setValue(30); tg(Top, 'ADBE Scale').setValue([200, 200]);
  A._parent = N; N._parent = Top;
  // the test's own forward maths: a point of a layer's parent space → the comp
  const up = (L, p) => { for (let q = L._parent; q; q = q._parent) { const s = tg(q, 'ADBE Scale').value, r = tg(q, 'ADBE Rotate Z').value * Math.PI / 180, o = tg(q, 'ADBE Position').value, a = tg(q, 'ADBE Anchor Point').value; const x = (p[0] - a[0]) * s[0] / 100, y = (p[1] - a[1]) * s[1] / 100; p = [o[0] + x * Math.cos(r) - y * Math.sin(r), o[1] + x * Math.sin(r) + y * Math.cos(r)]; } return p; };
  for (const [kind, dx, dy] of [['moveLR', -300, 0], ['moveRL', 300, 0], ['moveBT', 0, 300], ['moveTB', 0, -300]]) {
    const rest = tg(A, 'ADBE Position').value.slice();
    const r = await run(services, 'quick.animate', { kind, dir: 'in', distance: 300, duration: 0.6 });
    assert.equal(r.status, 'success', why(r));
    const P = tg(A, 'ADBE Position'), from = up(A, P.keyValue(1)), to = up(A, P.keyValue(P.numKeys));
    assert.ok(near(from[0] - to[0], dx, 1e-6) && near(from[1] - to[1], dy, 1e-6), `${kind}: ${from} → ${to}`);
    assert.deepEqual(Array.from(P.keyValue(P.numKeys)), Array.from(rest), 'it lands where it was');
    await services.executor.restore(r.checkpointId);
  }
});

test('a layer under a 3D parent, or one scaled to 0, is left out by name — never a guess', async () => {
  for (const [patch, re] of [[(N) => { N._threeD = true; }, /its parent N is 3D/], [(N) => tg(N, 'ADBE Scale').setValue([0, 100]), /scale of 0/]]) {
    const { services, comp } = await createTestServices(studioComp([box('A', [40, 30]), box('Free', [900, 500]), Object.assign(box('N', [100, 20]), { selected: false, nullLayer: true })]));
    byName(comp, 'A')._parent = byName(comp, 'N'); patch(byName(comp, 'N'));
    const r = await run(services, 'quick.animate', { kind: 'moveLR', dir: 'in', distance: 300 });
    assert.equal(r.status, 'success', why(r)); assert.match(why(r), re);
    assert.equal(tg(byName(comp, 'A'), 'ADBE Position').numKeys, 0);
  }
});

test('Carousel: a card with Position keys is left out, untouched; too few still cards = refused before writing', async () => {
  const keyed = (n, p) => { const L = box(n, p); L.transform[1] = Object.assign({}, L.transform[1], { keys: [{ time: 0.5, value: [0, p[1]] }, { time: 1.5, value: p }] }); return L; };
  const { services, comp } = await createTestServices(studioComp([box('A', [400, 540]), box('B', [700, 540]), box('C', [1000, 540]), keyed('K', [1300, 540])]));
  const P = tg(byName(comp, 'K'), 'ADBE Position');
  const r = await run(services, 'layout.carousel', {});
  assert.equal(r.status, 'success', why(r)); assert.match(r.summary, /left out: K \(its Position is animated/);
  assert.equal(P.numKeys, 2); assert.equal(byName(comp, 'K').parent, null);
  const few = await createTestServices(studioComp([box('A', [400, 540]), box('B', [700, 540]), keyed('K', [1300, 540])]));
  const no = await run(few.services, 'layout.carousel', {});
  assert.notEqual(no.status, 'success'); assert.match(why(no), /needs 3 still cards/);
  assert.equal(few.comp._layers.length, 3);
});

test('said in words: 60 organic reveals at once, bars behind an empty text, trimming a layer with no keys', async () => {
  const many = await createTestServices(studioComp(Array.from({ length: 60 }, (_, i) => box(`L${i}`, [100 + (i % 10) * 180, 100 + Math.floor(i / 10) * 150]))));
  const r = await run(many.services, 'reveal.fx', {});
  assert.notEqual(r.status, 'success'); assert.match(why(r), /60 layers are too many for one go — this effect takes up to \d+ at a time/);
  assert.equal(many.comp._layers.length, 60);
  const top = Number(/up to (\d+)/.exec(why(r))[1]);
  const fits = await createTestServices(studioComp(Array.from({ length: top }, (_, i) => box(`L${i}`, [100 + (i % 10) * 180, 100 + Math.floor(i / 10) * 150]))));
  assert.equal((await run(fits.services, 'reveal.fx', {})).status, 'success', `${top} really fit`);
  const t = await createTestServices(studioComp([{ name: 'T', selected: true, text: '', transform: TA({ pos: [960, 540] }), rect: { left: 0, top: 0, width: 0, height: 0 } }]));
  assert.match(why(await run(t.services, 'text.lineBars', {})), /T: the text is empty/);
  const k = await createTestServices(studioComp([box('A', [700, 540])]));
  const tr = await run(k.services, 'kit.trimToKeys', {});
  assert.equal(tr.status, 'failed'); assert.match(why(tr), /Nothing to trim: A \(no keyframes\)/);
});

/* ---------- nothing of a key is lost when its time changes ---------- */
test('key tools keep a mask key\'s own feather points and a key\'s label colour', async () => {
  for (const [tool, args] of [['motion.offsetKeys', { frames: 5 }], ['motion.keysToPlayhead', {}], ['quick.reverseKeys', {}]]) {
    const { services, M } = await maskPath();
    for (let i = 1; i <= 3; i++) { const v = M.keyValue(i); v.featherSegLocs = [1]; v.featherRelSegLocs = [0.5]; v.featherRadii = [30 * i]; v.featherInterps = [0]; v.featherTensions = [0]; v.featherTypes = [0]; v.featherRelCornerAngles = [0]; M.setValueAtKey(i, v); }
    M.setLabelAtKey(2, 9);
    const r = await run(services, tool, args);
    assert.equal(r.status, 'success', `${tool} ${why(r)}`);
    const radii = [1, 2, 3].map((i) => M.keyValue(i).featherRadii[0]);
    assert.deepEqual(radii, tool === 'quick.reverseKeys' ? [90, 60, 30] : [30, 60, 90], tool);
    assert.equal(M.keyLabel(2), 9, tool);
  }
});

test('Self-Test: the three far scenarios run and pass on the mock (their numbers are for After Effects to give)', async () => {
  const { services } = await createTestServices(studioComp([]));
  const rep = await require('../extension/features/selftest/runner').runSelfTest(services, { only: ['pathLoop', 'onTop', 'underNull'] });
  assert.deepEqual(rep.checks.map((c) => [c.id, c.status]), [['pathLoop', 'pass'], ['onTop', 'pass'], ['underNull', 'pass']], JSON.stringify(rep.checks));
});

/* ---------- the panel ---------- */
test('the panel: key jobs come before Loop and Wiggle, a block says what the selection cannot take, On top reaches the tool', () => {
  const MB = require('../extension/app/ui/motionBlocks');
  assert.deepEqual(MB.wiggleArgs({ onTop: true }), { preset: 'zone', wide: 60, tall: 40, angle: 0, freq: 2, mult: 0.5, onTop: true });
  assert.equal('onTop' in MB.wiggleArgs({}), false);
  assert.equal('onTop' in MB.wiggleArgs({ target: 'blink', onTop: true }), false, 'a blinker cannot sit on another expression');
  for (const w of [{ what: 'move' }, { what: 'move', tall: 0, oneWay: true }, { what: 'turn' }, { what: 'size' }]) assert.ok(TOP.ADDS.has(MB.wiggleArgs(w).preset), JSON.stringify(w));
  assert.ok(TOP.ADDS.has(MB.wiggleArgs({}, { what: 'value' }).preset));
  const src = (f) => require('fs').readFileSync(require('path').join(__dirname, '../extension', f), 'utf8');
  assert.match(src('app/ui/layoutControl.js'), /group\('time', 'Timing', sq\.time \|\| \[\]\), group\('add', 'Add'/);
  assert.match(src('app/ui/views/kit.js'), /opts\.rail && last \? placeRow\(app\) : null/);
  // a message stands on the bottom bar, never over it (both places the Control style is drawn)
  assert.equal((src('app/ui/shell.js').match(/dock \? bottomDock\(s, p\.bottom\)/g) || []).length, 2);
  assert.match(src('css/styles.css'), /\.bot-dock > \.toast \{ position: absolute; bottom: 100%/);
});
