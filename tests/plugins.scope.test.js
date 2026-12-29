'use strict';
/**
 * v1.12 — each MOE plugin holds only its own job (app/ui/scope.js), and MOE Quick stands on its own (quickPie.js,
 * views/quickHome.js). The owner: "every separate plugin has things that have nothing to do with what it holds" and
 * "a separate Q pie that installs on its own, whose defaults are After Effects' own shortcuts". Mock / preview only.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const SC = require('../extension/app/ui/scope');
const A = require('../extension/app/ui/actions');
const Q = require('../extension/app/ui/quickPie');
const studio = require('../extension/app/ui/studio/sections');
const { TOOLS } = require('../extension/features/index');
const CAT = require('../extension/features/quickapply/catalog');

const PLUGINS = ['animate', 'mograph', 'design', 'look'];
const KINDS = ['keys', 'text', 'shapes', 'shapesMany', 'layers', 'layer', 'none'];

async function appFor(panel) {
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const r = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await r.services.executor.readContext();
  const app = { services: r.services, env: { mode: 'panel', panel }, state: createState({ ctx, studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, view: 'home' }),
    toast: () => {}, render: () => {}, scheduleRender: () => {}, applyAppearance: () => {}, stats: {} };
  return app;
}

test('Every tool belongs to at most one plugin, and every one named is registered', () => {
  const ids = new Set(TOOLS.map((t) => t.id));
  const seen = new Map();
  for (const p of PLUGINS) {
    for (const id of SC.TOOLS[p]) {
      assert.ok(ids.has(id), `${p}: ${id} is not a registered tool`);
      assert.ok(!seen.has(id), `${id} is in both ${seen.get(id)} and ${p}`);
      seen.set(id, p);
    }
  }
  // the v1.12 moves the owner approved
  assert.equal(seen.get('proximity.apply'), 'mograph');
  assert.equal(seen.get('rig.bake'), 'mograph');
  assert.equal(seen.get('grid.guidePreset'), 'design');
  assert.equal(seen.get('interact.click'), 'look');
  assert.equal(seen.get('quick.typewriter'), 'animate');
  assert.ok(!seen.has('quick.applyEffect') && !seen.has('quick.applyPreset'), 'Apply Effect / Preset are MOE Quick’s');
  for (const p of PLUGINS) for (const id of SC.AI[p]) assert.ok(SC.TOOLS[p].includes(id), `${p}: its Claude feature ${id} must be one of its tools`);
});

test('Each plugin’s smart pie: eight slots per selection, every ref resolves and is the plugin’s own', () => {
  for (const p of PLUGINS) {
    for (const k of KINDS) {
      const refs = SC.pieSet(p, k);
      assert.equal(refs.length, 8, `${p}/${k}`);
      for (const r of refs.filter(Boolean)) {
        const a = A.resolve(r);
        assert.ok(a, `${p}/${k}: ${r} does not resolve`);
        if (a.tool) assert.ok(SC.hasTool(p, a.tool), `${p}/${k}: ${r} runs ${a.tool}, another plugin’s tool`);
        if (a.nav) assert.ok(r === 'cmd:search' || SC.opens(p, r.slice(4)), `${p}/${k}: ${r} opens another plugin’s page`);
      }
    }
  }
  // the full panel keeps its own set; a plugin ignores My pie (it belongs to MOE Quick)
  assert.deepEqual(A.slotsFor(null, {}, null), A.SETS.none);
  assert.deepEqual(A.slotsFor(null, {}, 'look'), SC.pieSet('look', 'none'));
});

test('MOE Quick’s pie: After Effects’ own commands by selection, each with its shortcut, only names the catalogue asks', () => {
  const asked = new Set(CAT.MENU);
  for (const [name, label, keys] of Q.COMMANDS) {
    assert.ok(asked.has(name), `${name} must be one of the menu names the catalogue asks After Effects for`);
    assert.ok(label && label.length <= 18, `${label}: a short slice name`);
    assert.ok(keys === '' || /^((Ctrl|Alt|Shift)\+)*(F\d+|[A-Z]|Home|Space)$/.test(keys), `${name}: ${keys}`);
  }
  for (const k of KINDS) {
    const refs = Q.slotsForKind(k, {});
    assert.equal(refs.length, 8, k);
    assert.equal(new Set(refs).size, 8, `${k}: no command twice`);
    for (const r of refs) { const a = A.resolve(r); assert.ok(a && a.tool === 'quick.runCommand', `${k}: ${r}`); assert.equal(a.args.command, r.slice(3)); }
  }
  assert.equal(A.resolve('ae:Easy Ease').kbd, 'F9');
  assert.equal(A.resolve('ae:Pre-compose...').kbd, 'Ctrl+Shift+C');
  // modes: After Effects (default) · MOE · My pie — kept apart from the full panel's own pie mode
  assert.equal(Q.modeOf({}), 'ae');
  assert.equal(Q.modeOf({ mode: 'smart' }), 'ae');
  assert.deepEqual(Q.slotsForKind('keys', { qmode: 'moe' }), A.SETS.keys);
  assert.deepEqual(Q.slotsForKind('keys', { qmode: 'mine', mine: ['ae:Duplicate'] }), ['ae:Duplicate', null, null, null, null, null, null, null]);
  // readiness says what is missing instead of running blind
  assert.equal(Q.readyOn('keys', { comp: {}, properties: [], layers: [] }).hint, 'select keyframes');
  assert.equal(Q.readyOn('layer', { comp: {}, layers: [{ type: 'shape' }] }).ok, true);
  assert.equal(Q.readyOn('comp', null).hint, 'open a comp');
});

test('Library pages inside a plugin: no other plugin’s tiles, modes or links', async () => {
  const lib = require('../extension/app/ui/studio/library');
  const MC = require('../extension/app/ui/studio/mographComposer');
  const animate = lib.scoped(await appFor('animate'), studio.byId('animate'));
  assert.ok(!animate.tiles.some((t) => /^proximity\./.test(t.tool)), 'Proximity left Animate');
  assert.ok(!(animate.modes || []).some(([m]) => m === 'Proximity'));
  assert.ok(!animate.elsewhere.some(([id]) => id === 'kit'), 'no Ease › link to the full Toolbox');
  const mg = await appFor('mograph');
  const more = lib.scoped(mg, MC.moreSection(studio.byId('layout'), 'mograph'));
  assert.ok(more.tiles.some((t) => t.id === 'proxGrow'), 'Proximity is in MoGraph › More');
  assert.ok(more.modes.some(([m]) => m === 'Proximity') && more.modes.some(([m]) => m === '3D'), 'Proximity and the Carousel can be found');
  assert.ok(!more.tiles.some((t) => /^grid\.guide/.test(t.tool)) && !more.modes.some(([m]) => m === 'Guides'), 'guides are Design’s');
  assert.ok(more.tools({ id: 'rig.bake' }) && more.tools({ id: 'proximity.remove' }), 'Bake and Remove Proximity in More › All tools');
  const look = await appFor('look');
  const comp = lib.scoped(look, studio.byId('compositing'));
  for (const id of ['quick.applyEffect', 'quick.applyPreset']) assert.ok(!comp.tools({ id, category: 'compositing' }), `${id} is MOE Quick’s`);
  const ui = lib.scoped(await appFor('design'), studio.byId('productui'));
  assert.ok(!ui.tiles.some((t) => /^interact\./.test(t.tool)), 'the Click lives in Look › Zoom');
  // v1.35.1: the click effects and Tap are MOE Look's tools; Product UI is Design's page, so Zoom shows them there
  const zoom = lib.scoped(look, studio.byId('zoom'));
  assert.deepEqual(zoom.tiles.filter((t) => t.tool === 'interact.clickFx').map((t) => t.id), ['cfx-ripple', 'cfx-neon', 'cfx-burst', 'cfx-pixel']);
  assert.ok(zoom.tiles.some((t) => t.id === 'ui-tap') && zoom.filters.includes('Click FX') && !zoom.tiles.some((t) => t.id === 'ui-click'), 'no second Cursor · Clicks');
  assert.equal(new Set(zoom.tiles.map((t) => t.id)).size, zoom.tiles.length);
  const main = await appFor(null); main.env = { mode: 'main' };
  assert.ok(!lib.scoped(main, studio.byId('zoom')).tiles.some((t) => /^cfx/.test(t.id)), 'the full panel has them once, in Product UI');
  // a preset found by search opens a page this plugin has, on that preset or on its tool
  const P = require('../extension/app/ui/palette');
  for (const [p, q, page, tile] of [['look', 'neon', 'zoom', 'cfx-neon'], ['look', 'click on layer', 'zoom', 'clickLayers']]) {
    const app = await appFor(p); let went = null; app.go = (v) => { went = v; };
    const x = P.results(app, q).find((r) => r.kind === 'preset' && /^productui:/.test(r.id));
    assert.ok(x, `${p}: ${q}`); x.open();
    assert.deepEqual([went, app.state.get().studio[page].tile], [page, tile]);
  }
  // the full panel keeps everything
  const full = await appFor(null); full.env = { mode: 'main' };
  assert.equal(lib.scoped(full, studio.byId('animate')), studio.byId('animate'));
});

test('Control pages inside a plugin: Deliver no longer opens MoGraph, Make no Style Kits; Motion has no second Typewriter', async () => {
  const CP = require('../extension/app/ui/layoutControlPages');
  const C = require('../extension/app/ui/layoutControl');
  const design = await appFor('design');
  const s = design.state.get();
  for (const page of ['deliver', 'design']) {
    for (const g of CP.groupsFor(design, page, s, {})) {
      assert.ok(!g.more || SC.opens('design', g.more), `${page}/${g.id}: All › ${g.more}`);
      for (const [id] of g.links || []) assert.ok(SC.opens('design', id), `${page}/${g.id}: link ${id}`);
      for (const it of g.items || []) assert.ok(!it.tile || SC.hasTool('design', it.tile.tool), `${page}/${g.id}: ${it.key}`);
    }
  }
  assert.ok(CP.groupsFor(design, 'deliver', s, {}).some((g) => g.id === 'so' && g.items.length), 'the social safe zones stay on Deliver');
  // the full panel keeps its links
  const full = await appFor(null); full.env = { mode: 'main' };
  assert.ok(CP.groupsFor(full, 'design', full.state.get(), {}).some((g) => (g.links || []).some(([id]) => id === 'kits')));
  const cc = { move: { on: false }, type: { on: true }, wiggle: { on: false }, loop: { on: false }, beats: { on: false } };
  assert.ok(C.plan(cc, 'text', 1).some((r) => r.tool === 'quick.typewriter'), 'full panel: Typewriter rides on the Mix');
  assert.ok(!C.plan(cc, 'text', 1, { noType: true }).some((r) => r.tool === 'quick.typewriter'), 'MOE Animate: Typewriter is on Text only');
  assert.ok(!C.modulesFor('text', { noType: true }).includes('type'));
});

test('Search inside a plugin finds only its tools and pages; the full panel’s own Quick finds everything (Quick alone: quickreach.test.js)', async () => {
  const P = require('../extension/app/ui/palette');
  for (const p of PLUGINS) {
    const app = await appFor(p);
    for (const q of ['', 'zoom', 'grid', 'ease', 'brand', 'glass']) {
      for (const x of P.results(app, q)) {
        if (x.kind === 'tool') assert.ok(SC.TOOLS[p].includes(x.id), `${p} “${q}”: ${x.id}`);
        if (x.tool) assert.ok(SC.hasTool(p, x.tool), `${p} “${q}”: ${x.name} runs ${x.tool}`);
        if (x.kind === 'nav') assert.ok(SC.opens(p, x.id), `${p} “${q}”: page ${x.id}`);
        assert.notEqual(x.id, 'copilot');
      }
    }
  }
  const quick = await appFor('quick');
  assert.ok(P.results(quick, 'grid').some((x) => x.kind === 'tool' && /^grid\./.test(x.id)));
  assert.ok(P.results(quick, 'zoom').some((x) => x.kind === 'tool' && /^zoom\./.test(x.id)));
});

test('Settings, About and History follow the plugin', async () => {
  const settings = require('../extension/app/ui/views/settings');
  const chrome = require('../extension/app/ui/chrome');
  const heads = (el) => [...el.querySelectorAll('.section-h')].map((x) => x.textContent);
  const mg = await appFor('mograph');
  mg.services.updater = mg.services.updater || { installInfo: () => ({ kind: 'unknown' }) };
  const s1 = heads(settings.render(mg));
  assert.deepEqual(s1, ['Updates', 'Appearance', 'Pie', 'My Presets', 'Data'], 'MoGraph has no Claude feature, no permissions, no Bento options');
  assert.ok(settings.render(mg).textContent.includes('MOE MoGraph 1.'), 'Updates names the plugin');
  const lk = await appFor('look');
  assert.ok(heads(settings.render(lk)).includes('Claude'), 'Look has Look Assist and the green-screen prompt');
  const qk = await appFor('quick');
  assert.deepEqual(heads(settings.render(qk)), ['Updates', 'Appearance', 'Data'], 'MOE Quick keeps its pie settings on its Home');
  lk.state.set({ modal: 'about' });
  const about = chrome.sheet ? chrome.sheet(lk, 'about') : null;
  if (about) { assert.equal(about.querySelector('.about-name').textContent, 'MOE Look'); assert.ok(about.textContent.includes('About MOE Look')); }
  // History: only the plugin's own runs
  const hist = require('../extension/app/ui/views/history');
  lk.services.executor.history = () => [{ toolId: 'design.style', toolName: 'Style', summary: 'Soft Shadow', status: 'success', t: new Date().toISOString(), origin: 'user' }, { toolId: 'grid.build', toolName: 'Grid Builder', summary: 'Grid', status: 'success', t: new Date().toISOString(), origin: 'user' }];
  const h = hist.render(lk).textContent;
  assert.ok(h.includes('Soft Shadow') && !h.includes('Grid Builder'));
});

test('MOE Quick Home: the real wheel for a picked selection, its shortcut caps, the looks, the Tap time and My pie', async () => {
  const QH = require('../extension/app/ui/views/quickHome');
  const app = await appFor('quick');
  const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  app.state.set({ [QH.KEY]: { more: true } }); // v1.26: how it opens is one line until Change
  let el = QH.render(app);
  const k = keys(el);
  for (let i = 0; i < 8; i++) assert.ok(k.includes(`qh-slot-${i}`));
  for (const want of ['qh-mode-ae', 'qh-mode-moe', 'qh-mode-mine', 'qh-k-keys', 'qh-k-none', 'qh-c-ctrl+shift+space', 'qh-c-off', 'qh-w-window', 'qh-sw-bare', 'qh-sw-holdq', 'qh-sw-right', 'ccx-n-qh-tap', 'qh-look-screen', 'qh-look-halo']) assert.ok(k.includes(want), want);
  // the preview fixture has keyframes selected: the stage shows After Effects' key commands, with F9 on Easy Ease
  assert.ok(el.querySelector('[data-key="qh-slot-0"]').textContent.includes('F9'));
  // pick another selection kind
  app.state.set({ [QH.KEY]: { kind: 'none', slot: 0 } });
  el = QH.render(app);
  assert.ok(el.querySelector('[data-key="qh-slot-0"]').textContent.includes('Ctrl Y'), 'nothing selected: New Solid · Ctrl+Y');
  assert.ok(el.querySelector('[data-key="qh-card"]').textContent.includes('New Solid'));
  // Make it mine copies the eight; My pie shows a picker that holds After Effects' commands and MOE's tools
  el.querySelector('[data-key="qh-copy"]').click();
  const pie = app.services.settings.get().ui.pie;
  assert.equal(pie.qmode, 'mine');
  assert.equal(pie.mine[0], 'ae:Solid...');
  // v1.26: what a slice holds is found with the wheel's own search
  app.state.set({ [QH.KEY]: { slot: 1, pick: true, more: true } });
  el = QH.render(app);
  const q = el.querySelector('[data-key="qh-pick"]');
  q.value = 'easy ease'; q.dispatchEvent(new dom.window.Event('input'));
  el.querySelector('.qh-pick-i').click();
  assert.equal(app.services.settings.get().ui.pie.mine[1], 'ae:Easy Ease');
  assert.ok(QH.pickItems(app, 'pop in', null).some((x) => /^tile:/.test(x.ref)), 'and MOE’s tools');
  // the look is a setting of the wheel
  el.querySelector('[data-key="qh-look-fan"]').click();
  assert.equal(app.services.settings.get().ui.pie.look, 'fan');
  // the global shortcut is a key-cap choice
  el.querySelector('[data-key="qh-c-ctrl+alt+q"]').click();
  assert.equal(app.services.settings.get().ui.pie.globalKey, 'ctrl+alt+q');
});

test('Pie Tap / Hold: the setting is clamped and read by the pie', () => {
  const P = require('../extension/app/ui/pie');
  const app = (v) => ({ services: { settings: { get: () => ({ ui: { pie: { tapMs: v } } }) } } });
  assert.equal(P.tapMs(app(undefined)), 350);
  assert.equal(P.tapMs(app(50)), P.TAP.min);
  assert.equal(P.tapMs(app(5000)), P.TAP.max);
  assert.equal(P.tapMs(app(420)), 420);
});

test('The MOE Quick installer: a home panel and the pie window it opens', () => {
  const ED = require('../tools/edition');
  const xml = ED.manifest(ED.PLUGINS.quick, '9.9.9');
  assert.ok(xml.includes('<MainPath>./panel-quick.html</MainPath>') && xml.includes('<Menu>MOE Quick Home</Menu>'));
  assert.ok(xml.includes('<MainPath>./quick.html</MainPath>') && /<Type>Modeless<\/Type>\s*<Menu>MOE Quick<\/Menu>/.test(xml), 'the pie window keeps its title — the shortcut helpers find it by name');
  assert.ok(require('fs').existsSync(require('path').join(__dirname, '../extension/panel-quick.html')));
});
