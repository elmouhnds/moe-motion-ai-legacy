'use strict';
/**
 * v1.4 (the owner): the main plugin's interface in the Control style — Control is the default, and its home is every
 * MOE plugin at once (panels.FULL): the same tabs, pages and composers, nothing twice. Backgrounds start on Drift.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const PN = require('../extension/app/ui/panels');
const S = require('../extension/app/ui/studio/sections');

test('the full panel\'s Control tabs are every plugin\'s tabs, each job once', () => {
  const CP = require('../extension/app/ui/layoutControlPages');
  const ids = PN.FULL.tabs.map(([id]) => id);
  assert.deepEqual(ids, ['cc-move', 'entry', 'cc-text', 'layout', 'backgrounds', 'cc-design', 'cc-styles', 'cc-looks', 'cc-deliver']);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) { const cc = PN.ccPage(id); assert.ok(cc ? CP.PAGES.some((p) => p.id === cc) : PN.OWN.includes(id) || !!S.byId(id), id); }
  // every plugin's page is in the full panel: its Control pages and composers as tabs, its libraries one click away
  // (the Motion tab's Libraries row lists every page of the full panel)
  for (const [k, p] of Object.entries(PN.PANELS)) for (const [id] of p.tabs) assert.ok(ids.includes(id) || S.NAV.includes(id) || PN.VIEWS.includes(id), `${k}: ${id}`);
  // v1.6: the Counter is one click from the Text tab (its Count link) in the full panel
  assert.equal(PN.FULL.libs, undefined, 'the full panel keeps the whole Libraries row');
  assert.deepEqual(PN.FULL.skip, ['bg'], 'Design does not show the backgrounds twice');
  assert.equal(PN.FULL.noMove, true, 'the Entry composer is the Move job');
});

test('Control\'s home draws the remembered tab with the plugins\' tabs; Ctrl+1…8 and Enter follow them', async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
  const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
  dom.window.HTMLCanvasElement.prototype.getContext = () => noop;
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const mk = (view) => ({ services, env: { mode: 'main' }, state: createState({ ctx, studio: {}, args: {}, running: null, view }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} });
  const C = require('../extension/app/ui/layoutControl');
  const body = () => document.createElement('div');
  let app = mk('home');
  let p = C.build(app, app.state.get(), body);
  const root = document.createElement('div'); [].concat(p.content).forEach((x) => x && root.appendChild(x));
  assert.ok(root.querySelector('[data-key="op-tab-entry"]'), 'the plugins\' tabs');
  assert.ok(root.querySelector('[data-key="op-tab-cc-move"][aria-selected="true"]'), 'v1.17 (the owner): Home opens on Motion, the first tab');
  services.store.set(PN.FULL_TAB_KEY, 'entry');
  app = mk('home'); p = C.build(app, app.state.get(), body);
  const r1 = document.createElement('div'); [].concat(p.content).forEach((x) => x && r1.appendChild(x));
  assert.ok(r1.querySelector('[data-key="en"]'), 'Entry is the second tab');
  assert.ok(p.bottom, 'with its Apply bar');
  services.store.set(PN.FULL_TAB_KEY, 'cc-looks');
  app = mk('home'); p = C.build(app, app.state.get(), body);
  const r2 = document.createElement('div'); [].concat(p.content).forEach((x) => x && r2.appendChild(x));
  assert.ok(r2.querySelector('[data-key="cc-page-looks"]'), 'Home opens on the tab you picked last');
  app = mk('shapes'); p = C.build(app, app.state.get(), body);
  const r3 = document.createElement('div'); [].concat(p.content).forEach((x) => x && r3.appendChild(x));
  assert.ok(r3.querySelector('[data-key="op-tab-foreign"]') && r3.querySelector('[data-key="cc-head"]'), 'v1.24: a page that is not a tab has the same head, and its own lit tab with a way back');
  assert.ok(p.hideCtx, 'no second comp line');
  const shell = fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8');
  assert.match(shell, /\^Digit\[1-9\]\$\/\.test\(e\.code\) && require\('\.\/layouts'\)\.layoutOf\(app\) === 'control'/);
  assert.match(shell, /app\.go\(PN\.FULL\.tabs\[Number\(e\.code\.slice\(5\)\) - 1\]\[0\]\)/);
  assert.match(shell, /require\('\.\/entryComposer'\)\.apply\(app\)/, 'Enter applies the Entry composer');
});

test('Backgrounds start on Drift — the stage and the Apply bar read the same start; a look with its own motion keeps it', () => {
  const B = require('../extension/app/ui/studio/bgComposer');
  const sec = S.byId('backgrounds');
  const plain = sec.tiles.find((t) => t.args.motion === undefined && t.args.drift === undefined);
  assert.ok(plain, 'a plain palette');
  assert.equal(B.startArgs(plain).motion, 'drift');
  const own = sec.tiles.find((t) => t.args.motion !== undefined);
  if (own) assert.equal(B.startArgs(own).motion, own.args.motion);
  assert.equal(B.startArgs({ args: { style: 'solid', palette: 'x' } }).motion, undefined, 'a flat colour has nothing to move');
  const lib = fs.readFileSync(path.join(__dirname, '../extension/app/ui/studio/library.js'), 'utf8');
  assert.match(lib, /section\.composer === 'background' \? require\('\.\/bgComposer'\)\.startArgs\(tile\)/, 'Apply uses the same start');
});
