'use strict';
/**
 * v1.10 MoGraph Instrument (docs/features/MOGRAPH_INSTRUMENT.md): every control writes grid.build / grid.effector's own
 * args (the schema decides), the effector variants are the library's own tiles, nothing the section had becomes
 * unreachable (More keeps the rest), and the page shows only what the choice uses.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const MGC = require('../extension/app/ui/studio/mographComposer');
const S = require('../extension/core/schema');
const sec = require('../extension/app/ui/studio/sections').byId('layout');

async function setup() {
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const app = { services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, view: 'layout' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {}, runTool: async () => ({ status: 'success' }) };
  return { app, services };
}
const valid = (services, r) => S.validateArgs(services.registry.get(r.tool).params, Object.assign(S.defaults(services.registry.get(r.tool).params), r.args));
const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));

test('every layout × Arrange / Clone × build × morph writes valid grid.build args; Clone makes copies, Arrange none', async () => {
  const { services } = await setup();
  for (const [id] of MGC.LAYOUTS) for (const mode of ['arrange', 'clone']) for (const build of [false, true]) for (const morphTo of [null, 'phyllo']) {
    const st = Object.assign({}, MGC.DEFAULTS, { mode, layout: id, build, morphTo, animateMorph: !!morphTo, cols: 3, spacingX: 120, spacingY: 90, rowOffset: 50, arc: 180 });
    const r = MGC.argsFor(st);
    assert.equal(r.tool, 'grid.build');
    const v = valid(services, r); assert.ok(v.ok, `${id}/${mode}: ${JSON.stringify(v.errors)}`);
    assert.equal(r.args.clones > 0, mode === 'clone', `${id}/${mode}: clones only when cloning`);
    if (id === 'grid') { assert.equal(r.args.rowOffset, 50); assert.equal(r.args.columns, mode === 'clone' ? st.ccols : 3); } else assert.equal(r.args.spacingX, 0, 'spacing only for the grid');
    if (id === 'ring' || id === 'fan') assert.equal(r.args.arc, 180);
    assert.equal(r.args.morphTo, morphTo && morphTo !== id ? 'phyllo' : 'none');
    assert.equal(r.args.animateIn, build);
  }
  const grid = MGC.argsFor(Object.assign({}, MGC.DEFAULTS, { mode: 'clone', layout: 'grid', ccols: 6, crows: 3 })).args;
  assert.deepEqual([grid.clones, grid.columns], [18, 6], 'Columns × Rows = the copies');
});

test('Effect: the variants ARE the library tiles (same args) and your changes override them — Invert, falloff, size, spring', async () => {
  const { services } = await setup();
  for (const it of MGC.INTENTS) for (const id of it.tiles) {
    const t = sec.tiles.find((x) => x.id === id);
    assert.ok(t && t.tool === 'grid.effector', `${id} is an effector tile`);
    const r = MGC.argsFor(Object.assign({}, MGC.DEFAULTS, { mode: 'effect', intent: it.id, tile: id, fx: {} }));
    assert.deepEqual(r.args, t.args, `${id}: the tile's own args`);
    for (const fx of [{ invert: true }, { falloff: 'box', size: 300, softness: 40 }, { spring: 100, frequency: 3, decay: 6 }, { sweep: false, scale: -50 }]) {
      const rr = MGC.argsFor(Object.assign({}, MGC.DEFAULTS, { mode: 'effect', tile: id, fx }));
      const v = valid(services, rr); assert.ok(v.ok, `${id} + ${JSON.stringify(fx)}: ${JSON.stringify(v.errors)}`);
      for (const [k, val] of Object.entries(fx)) assert.equal(rr.args[k], val);
    }
  }
});

test('nothing becomes unreachable: every section tile is on the instrument or in More; a tile chosen elsewhere lands right', () => {
  const more = MGC.moreSection(sec);
  for (const t of sec.tiles) assert.ok(MGC.COVERED.has(t.id) || more.tiles.includes(t), `${t.id} reachable`);
  assert.ok(more.tiles.some((t) => t.id === 'trOrder') && more.tiles.some((t) => t.tags.includes('Guides')) && more.tiles.some((t) => t.tags.includes('Cells')), 'tracers, guides, cells in More');
  for (const [m] of more.modes) assert.ok(more.tiles.some((t) => t.tags.includes(m)), `More › ${m} has tiles`);
  const d = Object.assign({}, MGC.DEFAULTS);
  assert.deepEqual([MGC.adopt(d, 'honey').mode, MGC.adopt(d, 'honey').rowOffset], ['arrange', 50]);
  assert.deepEqual([MGC.adopt(d, 'cloneRing').mode, MGC.adopt(d, 'cloneRing').layout], ['clone', 'ring']);
  assert.deepEqual([MGC.adopt(d, 'efMagnet').mode, MGC.adopt(d, 'efMagnet').intent, MGC.adopt(d, 'efMagnet').tile], ['effect', 'move', 'efMagnet']);
  assert.equal(MGC.adopt(d, 'trHub').mode, 'more');
});

test('the page shows only what the choice uses — lights on the caption, controls under the stage', async () => {
  const { app, services } = await setup();
  const set = (st) => services.store.set(MGC.KEY, Object.assign({}, MGC.DEFAULTS, { seen: 'grid' }, st));
  set({ mode: 'arrange', layout: 'grid' });
  let k = keys(MGC.render(app, sec));
  for (const want of ['mg-stage', 'mg-modes', 'mg-mode-effect', 'ccx-strip-mg-layout', 'ccx-mg-layout-ring', 'mg-cols', 'mg-spacing', 'mg-led-build', 'mg-bar', 'mg-apply']) assert.ok(k.includes(want), want);
  for (const gone of ['mg-clones', 'mg-ring', 'mg-build', 'mg-falloff']) assert.ok(!k.includes(gone), `arrange grid: no ${gone}`);
  set({ mode: 'clone', layout: 'grid', build: true });
  k = keys(MGC.render(app, sec));
  for (const want of ['mg-clones', 'mg-spacing', 'mg-build', 'ccx-mg-border-3']) assert.ok(k.includes(want), want);
  set({ mode: 'arrange', layout: 'fan', morphTo: 'phyllo' });
  k = keys(MGC.render(app, sec));
  for (const want of ['mg-ring', 'mg-morph', 'mg-led-amorph']) assert.ok(k.includes(want), want);
  assert.ok(!k.includes('mg-spacing'));
  // Effect: falloff on the stage, Invert / Sweep / Spring lights, the variant's own channels
  set({ mode: 'effect', intent: 'size', tile: 'efPush', fx: {} });
  let el = MGC.render(app, sec); k = keys(el);
  for (const want of ['mg-falloff', 'mg-falloff-sphere', 'mg-led-invert', 'mg-led-sweep', 'mg-led-spring', 'ccx-strip-mg-variant', 'ccx-mg-variant-efShrink', 'mg-bip-scale', 'ccx-mg-intent-move']) assert.ok(k.includes(want), want);
  assert.ok(el.querySelector('[data-key="mg-frame"] [data-key="mg-falloff"]'), 'the falloff shapes are on the stage');
  assert.ok(!k.includes('mg-spring'), 'Spring tuner only when Spring is on');
  el.querySelector('[data-key="mg-led-invert"]').click();
  assert.equal(MGC.stateOf(app).fx.invert, true, 'Invert writes the effector\'s invert');
  el = MGC.render(app, sec);
  assert.equal(el.querySelector('[data-key="mg-led-invert"]').getAttribute('aria-checked'), 'true');
  el.querySelector('[data-key="mg-led-spring"]').click();
  k = keys(MGC.render(app, sec));
  assert.ok(k.includes('mg-spring'), 'Spring on → its tuner');
  set({ mode: 'effect', intent: 'move', tile: 'efScatter', fx: {} });
  k = keys(MGC.render(app, sec));
  assert.ok(!k.includes('mg-led-invert') && !k.includes('mg-led-sweep'), 'Everywhere has no inside / outside and nothing to sweep');
  for (const want of ['mg-seed', 'mg-bip-moveX', 'mg-bip-rotate']) assert.ok(k.includes(want), want);
  set({ mode: 'effect', intent: 'move', tile: 'efMagnet', fx: {} });
  el = MGC.render(app, sec);
  assert.match(el.querySelector('[data-key="mg-bip-moveX"]').textContent, /Pull/, 'attract: Move X is a pull');
  set({ mode: 'effect', intent: 'rhythm', tile: 'efRipple', fx: {} });
  k = keys(MGC.render(app, sec));
  assert.ok(k.includes('mg-wave') && k.includes('mg-wave-square'), 'a wave effector: the wave tuner');
  set({ mode: 'effect', intent: 'tint', tile: 'efTint', fx: {} });
  k = keys(MGC.render(app, sec));
  assert.ok(k.includes('mg-tint') && k.includes('mg-bip-colourMix'));
  set({ mode: 'more' });
  el = MGC.render(app, sec); k = keys(el);
  assert.ok(el.getAttribute('data-key') === 'mg-more' && k.includes('mg-mode-arrange') && el.querySelector('.st-tile'), 'More: the library + the way back');
  MGC.resetShared();
});

test('Apply runs the tool the page shows, once, through the app', async () => {
  const { app, services } = await setup();
  services.store.set(MGC.KEY, Object.assign({}, MGC.DEFAULTS, { mode: 'clone', layout: 'ring', n: 12, arc: 180, seen: 'grid' }));
  const runs = [];
  app.runTool = async (tool, args, o) => { runs.push([tool, args, o]); return { status: 'success' }; };
  await MGC.apply(app);
  assert.equal(runs.length, 1);
  assert.equal(runs[0][0], 'grid.build');
  assert.deepEqual([runs[0][1].mode, runs[0][1].clones, runs[0][1].arc], ['radial', 12, 180]);
  assert.ok(valid(services, { tool: runs[0][0], args: runs[0][1] }).ok);
});

test('controls: the strength bar keeps 0 in the middle and its floor; the ring dial and spring say their values', () => {
  const MG = require('../extension/app/ui/mgControls');
  let got = null;
  const bar = MG.strength('scale', { label: 'Scale', min: -200, max: 200, unit: '%', step: 5, floor: -100, value: 80, commit: (v) => { got = v; } });
  assert.equal(bar.getAttribute('aria-valuenow'), '80');
  assert.equal(bar.querySelector('.mg-bip-z').style.left, '50%', 'zero in the middle');
  bar.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'ArrowLeft', shiftKey: true, bubbles: true }));
  assert.equal(got, 30, 'Shift ← = 10 steps of 5');
  assert.equal(MG.settleOf(5).toFixed(2), '1.84');
  assert.deepEqual(MG.ARC_SNAPS, [90, 120, 180, 270, 360]);
  assert.equal(MG.waveAt('square', 0.25), 1); assert.equal(MG.waveAt('square', 0.75), -1);
});

test('what the page writes runs on the real host code (mock): a clone grid with build + morph, then an inverted box effector with a spring', async () => {
  const { createTestServices: cts } = require('./helpers/harness');
  const { gridItems } = require('./fixtures/layout');
  // Arrange first (the selected cards), then an effector on that grid — the page's own args, defaults filled like Apply
  const r0 = await cts(gridItems(6));
  const full = (r) => Object.assign(S.defaults(r0.services.registry.get(r.tool).params), r.args);
  const build = MGC.argsFor(Object.assign({}, MGC.DEFAULTS, { mode: 'arrange', layout: 'grid', cols: 3, spacingX: 160, spacingY: 120, rowOffset: 50, build: true, morphTo: 'phyllo', animateMorph: true }));
  const rb = await r0.services.executor.run(build.tool, full(build));
  assert.equal(rb.status, 'success', JSON.stringify(rb.verification || rb.errors));
  const G = r0.comp._layers.find((l) => l.name === 'MOE Grid 1');
  assert.ok(G, 'the grid null');
  r0.comp._layers.forEach((l) => { l.selected = l === G; });
  await r0.services.executor.readContext();
  const fx = MGC.argsFor(Object.assign({}, MGC.DEFAULTS, { mode: 'effect', intent: 'size', tile: 'efPush', fx: { falloff: 'box', invert: true, size: 260, softness: 40, spring: 100, frequency: 3, decay: 6, sweep: false } }));
  const re = await r0.services.executor.run(fx.tool, full(fx));
  assert.equal(re.status, 'success', JSON.stringify(re.verification || re.errors));
  const E = r0.comp._layers.find((l) => /^MOE Effector \d+$/.test(l.name));
  assert.ok(E, 'the effector null');
  const val = (name) => { const f = E._parade._children.find((x) => x.name === name); return f ? f._children[0].value : undefined; };
  assert.equal(val('Invert'), 1, 'Invert written');
  assert.equal(val('Falloff'), 3, 'Box is the 3rd falloff');
  assert.equal(val('Size'), 260);
  assert.equal(val('Spring'), 100);
  // one Ctrl+Z each: restoring the effector leaves the grid; restoring the grid removes it
  await r0.services.executor.restore(re.checkpointId);
  assert.ok(!r0.comp._layers.some((l) => /^MOE Effector \d+$/.test(l.name)), 'effector restored away');
  await r0.services.executor.restore(rb.checkpointId);
  assert.ok(!r0.comp._layers.some((l) => l.name === 'MOE Grid 1'), 'grid restored away');
});

test('spacing: Auto spacing is a switch and the rows one choice — the default shows both, so no chip is a dead click (v1.20.1)', () => {
  const MG = require('../extension/app/ui/mgControls');
  const got = [];
  const on = (el) => [...el.querySelectorAll('.mg-chip')].filter((c) => c.getAttribute('aria-checked') === 'true' || c.getAttribute('aria-pressed') === 'true').map((c) => c.textContent);
  const el = MG.spacing({ sx: 0, sy: 0, rowOffset: 0, n: 9, cols: 3, commit: (v) => got.push(v) });
  assert.deepEqual(on(el), ['Auto spacing', 'Straight'], 'auto + straight rows is the default: both lit');
  const chip = (l) => [...el.querySelectorAll('.mg-chip')].find((c) => c.textContent === l);
  chip('Brick').click(); chip('Auto spacing').click();
  assert.deepEqual(got, [{ spacingX: 0, spacingY: 0, rowOffset: 25 }], 'Brick keeps auto spacing; Auto spacing when already auto writes nothing');
  const hand = MG.spacing({ sx: 120, sy: 80, rowOffset: 50, n: 9, cols: 3, commit: (v) => got.push(v) });
  assert.deepEqual(on(hand), ['Honeycomb']);
  [...hand.querySelectorAll('.mg-chip')].find((c) => c.textContent === 'Auto spacing').click();
  assert.deepEqual(got.pop(), { spacingX: 0, spacingY: 0, rowOffset: 50 }, 'back to auto keeps the row style');
});
