'use strict';
/* v1.24 Unify (docs/features/UNIFY.md): the interface changes the owner approved from the live proposals. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;
const PN = require('../extension/app/ui/panels');
const CP = require('../extension/app/ui/layoutControlPages');
const L = require('../extension/app/ui/studio/library');
const studio = require('../extension/app/ui/studio/sections');

const make = () => require('./helpers/harness').createTestServices(require('../dev/preview-fixture.js'));
async function mk(view = 'cc-design') {
  const { createState } = require('../extension/app/ui/state');
  const { services } = await make();
  const ctx = await services.executor.readContext();
  const app = { env: { mode: 'main' }, services, state: createState({ ctx, studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, view }), render() {}, scheduleRender() {}, toast() {}, go() {} };
  return { app, services };
}

test('Reveals: six kinds, every tile it lists has one, the moves that left still resolve everywhere', () => {
  const sec = studio.byId('animate');
  assert.equal(sec.label, 'Reveals');
  const listed = sec.tiles.filter((t) => sec.modes.some(([m]) => t.tags.includes(m)));
  assert.ok(listed.length >= 80, String(listed.length));
  for (const t of listed) assert.equal(sec.modes.filter(([m]) => t.tags.includes(m)).length, 1, `${t.id} is in one kind`);
  const A = require('../extension/app/ui/actions');
  for (const id of ['fadeIn', 'popIn', 'fadeOut', 'easeSmooth']) assert.ok(A.resolve(`tile:animate/${id}`), id);
  for (const P of [PN.PANELS.animate]) assert.equal(P.tabs.find(([id]) => id === 'animate')[1], 'Reveals');
});

test('Templates: one page — its tab, its links, and your own words reach Apply', async () => {
  const { app } = await mk();
  for (const P of [PN.PANELS.design, PN.FULL]) assert.deepEqual(P.tabs.find(([id]) => id === 'cc-design').slice(1), ['Templates', 'uiKit']);
  const gs = CP.groupsFor(app, 'design', {}, {});
  assert.deepEqual(gs.map((g) => g.id), ['tpl', 'mk'], 'no empty My templates');
  assert.equal(gs[0].items.length, studio.byId('templates').tiles.length, 'every template, not a part of them');
  for (const id of ['shapes', 'productui', 'brand']) assert.ok(gs[1].links.some(([x]) => x === id), id);
  assert.match(fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8'), /view === 'templates'\) view = 'cc-design'/);
  const it = gs[0].items[1];
  L.fill(app, it.tile); L.setSt(app, it.section, { tile: it.tile.id, filled: it.tile.id });
  app.state.set((s) => ({ args: Object.assign({}, s.args, { 'design.template': Object.assign({}, s.args['design.template'], { title: 'My words' }) }) }));
  assert.equal(CP.argsOf(app, 'design', it).title, 'My words', 'the settings under the picture are what Apply sends');
  assert.notEqual(CP.argsOf(app, 'design', gs[0].items[2]).title, 'My words', 'another template keeps its own');
  // a template you saved is on the page
  app.services.presets.save('design.template', 'Mine A', CP.argsOf(app, 'design', it), { id: 'pre_x', tile: it.tile.id });
  const mine = CP.groupsFor(app, 'design', {}, {}).find((g) => g.id === 'mine');
  assert.equal(mine.items[0].label, 'Mine A'); assert.equal(CP.argsOf(app, 'design', mine.items[0]).title, 'My words');
});

test('one word, Apply — except where the button takes away, reads, copies or asks', async () => {
  const { services } = await make();
  const { verbOf } = require('../extension/app/ui/toolBlock');
  const own = {};
  for (const t of services.registry.list()) { const v = verbOf(t); if (v !== 'Apply') own[v] = t.id; }
  for (const id of ['design.style', 'glass.thick', 'grid.build', 'grid.effector', 'quick.counter', 'text.title', 'design.template']) assert.equal(verbOf(services.registry.get(id)), 'Apply', id);
  for (const w of Object.keys(own)) assert.match(w, /^(Remove|Trash|Purge|Release|Freeze|Analy[sz]e|Inspect|Validate|Measure|Read|Select|Copy|Suggest|Ask|Write|Import)/, `${own[w]}: ${w}`);
  assert.equal(verbOf(services.registry.get('grid.effectorRemove')), 'Remove Effector');
});

test('Effector: the main settings first, the moves it already makes beside them, all the rest one click away', async () => {
  const { services } = await make();
  const tool = services.registry.get('grid.effector'), { defaults } = require('../extension/core/schema');
  const { renderForm } = require('../extension/app/ui/form');
  const args = Object.assign(defaults(tool.params), { scale: 60, rotate: 0 });
  const labels = (o) => [...renderForm(tool.params, args, () => {}, Object.assign({ first: tool.ui.first, firstIfSet: tool.ui.firstIfSet }, o)).querySelectorAll('.field > label')].map((x) => x.textContent);
  const few = labels({}), all = labels({ advancedOpen: true });
  assert.deepEqual(few, ['Size', 'Softness', 'Strength', 'Scale']);
  assert.equal(all.length, labels({ first: null, firstIfSet: null, advancedOpen: true }).length, 'nothing is lost');
  const more = renderForm(tool.params, args, () => {}, { first: tool.ui.first, firstIfSet: tool.ui.firstIfSet }).querySelector('.adv-toggle');
  assert.equal(more.textContent, `More settings (${all.length - few.length})`);
  for (const k of tool.ui.first.concat(tool.ui.firstIfSet)) assert.ok(tool.params[k], k);
});

test('Deliver has its own icon (a clapper board), from Lucide', () => {
  assert.equal(PN.FULL.tabs.find(([id]) => id === 'cc-deliver')[2], 'deliver');
  assert.ok(require('../extension/app/ui/icons-ui.js').deliver);
  assert.equal(require('../tools/build-ui-icons').MAP.deliver, 'clapperboard');
});
