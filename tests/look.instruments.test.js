'use strict';
/**
 * v1.11 Looks + Styles Instruments (docs/features/LOOK_INSTRUMENTS.md): the pages write glass.thick / glass.apply /
 * design.style args only (the schemas decide), the stage draws with the tools' own values, and Apply runs the tool.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const LC = require('../extension/app/ui/lookComposer');
const S = require('../extension/core/schema');
const GL = require('../extension/features/glass/tools');
const TH = require('../extension/features/glass/thick');
const ST = require('../extension/features/design/styles');

async function setup() {
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const r = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await r.services.executor.readContext();
  const app = { services: r.services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, view: 'cc-looks' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  return Object.assign(r, { app, ctx });
}
const valid = (services, r) => S.validateArgs(services.registry.get(r.tool).params, Object.assign(S.defaults(services.registry.get(r.tool).params), r.args));
const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));

test('every look × tint × parts (thick and flat) and every style × amount writes valid args of the right tool', async () => {
  const { services } = await setup();
  for (const [id] of LC.THICK) for (const tint of ['', '#FF6A4D']) for (const off of [null, 'prism', 'caustics']) {
    const st = Object.assign({}, LC.LDEF, { family: 'thick', thick: id, tint, merge: !!tint, parts: { thick: off ? { [off]: false } : {}, flat: {} } });
    const r = LC.argsFor('looks', st);
    assert.equal(r.tool, 'glass.thick'); const v = valid(services, r); assert.ok(v.ok, `${id}: ${JSON.stringify(v.errors)}`);
    if (off) assert.equal(r.args[off], false, `${off} off is written off`);
    assert.equal(r.args.tint, tint);
  }
  for (const [id] of LC.FLAT) for (const off of [null, 'rim', 'tintLayer', 'shadow']) {
    const r = LC.argsFor('looks', Object.assign({}, LC.LDEF, { family: 'flat', flat: id, parts: { thick: {}, flat: off ? { [off]: false } : {} } }));
    assert.equal(r.tool, 'glass.apply'); const v = valid(services, r); assert.ok(v.ok, `${id}: ${JSON.stringify(v.errors)}`);
    if (off) assert.equal(r.args[off], false);
  }
  for (const id of Object.keys(ST.STYLES)) for (const amount of [0.2, 1, 3]) {
    const r = LC.argsFor('styles', { style: id, amount, every: 4 });
    assert.equal(r.tool, 'design.style'); assert.ok(valid(services, r).ok, id);
  }
});

test('the look\'s numbers are the tool\'s own values (with your tint)', () => {
  const flat = LC.lookNumbers(Object.assign({}, LC.LDEF, { family: 'flat', flat: 'frosted' }));
  assert.deepEqual(flat.map((x) => x[1]), [GL.LOOKS.frosted.frost, GL.LOOKS.frosted.refraction, GL.LOOKS.frosted.brightness, GL.LOOKS.frosted.rim]);
  const th = LC.lookNumbers(Object.assign({}, LC.LDEF, { family: 'thick', thick: 'prism' }));
  const v = TH.thickValues('prism', '');
  assert.deepEqual(th.map((x) => x[1]), [v.refraction, v.bevel, v.frost, v.dispersion]);
});

test('Looks: Thick / Flat on the stage, the looks beside it, tint and parts under it; One piece needs 2+ layers', async () => {
  const { app, services, ctx } = await setup();
  services.store.set(LC.LKEY, Object.assign({}, LC.LDEF));
  let el = LC.render(app, app.state.get(), 'looks'), k = keys(el);
  for (const want of ['lk-stage', 'lk-fam-thick', 'lk-fam-flat', 'ccx-strip-lk-look', 'ccx-lk-look-prism', 'lk-tint', 'lk-tint-own', 'lk-sw-FF6A4D', 'lk-parts', 'lk-part-prism', 'lk-part-caustics', 'lk-nums', 'lk-led-merge']) assert.ok(k.includes(want), want);
  assert.ok(el.querySelector('[data-key="lk-frame"] [data-key="lk-fam"]'), 'Thick / Flat is on the stage');
  assert.equal(el.querySelector('[data-key="lk-led-merge"]').disabled, (ctx.layers || []).length < 2);
  el.querySelector('[data-key="lk-part-caustics"]').click();
  assert.equal(LC.argsFor('looks', LC.lookSt(app)).args.caustics, false, 'a part switched off is written off');
  el.querySelector('[data-key="lk-fam-flat"]').click();
  el = LC.render(app, app.state.get(), 'looks'); k = keys(el);
  for (const want of ['ccx-lk-look-frosted', 'lk-part-rim', 'lk-part-tintLayer']) assert.ok(k.includes(want), want);
  for (const gone of ['lk-led-merge', 'lk-part-prism']) assert.ok(!k.includes(gone), `flat: no ${gone}`);
  el.querySelector('[data-key="lk-sw-3A7BFF"]').click();
  assert.equal(LC.argsFor('looks', LC.lookSt(app)).args.tint, '#3A7BFF');
});

test('Styles: the styles beside the stage, Amount, Every only for the Light Sweep, the exact values After Effects gets', async () => {
  const { app, services } = await setup();
  services.store.set(LC.SKEY, { style: 'deepShadow', amount: 1.5 });
  let el = LC.render(app, app.state.get(), 'styles'), k = keys(el);
  for (const want of ['st-stage', 'ccx-strip-st-style', 'ccx-st-style-glow', 'ccx-b-st-amount', 'lk-nums', 'lk-m-Distance', 'lk-m-Softness']) assert.ok(k.includes(want), want);
  assert.ok(!k.includes('ccx-b-st-every'), 'Every only for the sweep');
  assert.match(el.querySelector('[data-key="lk-m-Distance"]').textContent, /60 px/, 'Deep Shadow at 1.5× = Distance 40 × 1.5');
  services.store.set(LC.SKEY, { style: 'lightSweep', amount: 1, every: 5 });
  el = LC.render(app, app.state.get(), 'styles'); k = keys(el);
  assert.ok(k.includes('ccx-b-st-every') && k.includes('lk-m-Width'));
});

test('Apply runs the page\'s tool on the real host code (mock): a style, then flat glass — each one Ctrl+Z', async () => {
  const { app, services, comp } = await setup();
  const runs = [];
  app.runTool = async (tool, args, o) => { const r = await services.executor.run(tool, args); runs.push([tool, r.status]); return r; };
  services.store.set(LC.SKEY, { style: 'softShadow', amount: 2 });
  const rs = await LC.apply(app, 'styles');
  assert.equal(rs.status, 'success', JSON.stringify(rs.errors || rs.verification));
  const L = comp._layers.find((l) => l.selected);
  const fx = L._parade._children.find((x) => x.name === 'MOE Style • Soft Shadow');
  assert.ok(fx, 'one named effect');
  await services.executor.restore(rs.checkpointId);
  assert.ok(!L._parade._children.some((x) => x.name === 'MOE Style • Soft Shadow'), 'restored away');
  services.store.set(LC.LKEY, Object.assign({}, LC.LDEF, { family: 'flat', flat: 'frosted', parts: { thick: {}, flat: { shadow: false } } }));
  const rg = await LC.apply(app, 'looks');
  assert.equal(rg.status, 'success', JSON.stringify(rg.errors || rg.verification));
  assert.ok(!comp._layers.some((l) => / Shadow$/.test(l.name) && /Glass/.test(l.name)), 'no shadow layer when Shadow is off');
  await services.executor.restore(rg.checkpointId);
  assert.deepEqual(runs.map((x) => x[0]), ['design.style', 'glass.apply']);
});
