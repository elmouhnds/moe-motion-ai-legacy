'use strict';
/* MOE Panels edition (docs/features/PANELS_EDITION.md): the same source, its own product. Mock only. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const E = require('../tools/edition');
const P = require('../extension/app/ui/panels');
const S = require('../extension/app/ui/studio/sections');

function copyDir(a, b) { fs.mkdirSync(b, { recursive: true }); for (const d of fs.readdirSync(a, { withFileTypes: true })) { const s = path.join(a, d.name), t = path.join(b, d.name); if (d.isDirectory()) copyDir(s, t); else fs.copyFileSync(s, t); } }
function staged() { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moep-')); copyDir(path.join(__dirname, '../extension'), dir); E.apply(dir, '9.9.9'); return dir; }

test('every page a panel shows is a page of the full panel (no second copy of any tool)', () => {
  const AE = require('../extension/app/ui/layoutAE');
  const ids = new Set([...S.SECTIONS.map((s) => s.id), 'deliver', 'settings', 'diagnostics', 'kit']);
  for (const [k, p] of Object.entries(P.PANELS)) for (const [id] of p.pages) assert.ok(ids.has(id) || id === P.groupsTab(k), `${k}: ${id}`);
  // v1.1.2: the groups tab is MOE's own tab (layoutAE) — the same groups, never a copy
  for (const [k, p] of Object.entries(P.PANELS)) for (const t of p.ae || []) assert.ok(AE.TAB_IDS.includes(t), `${k}: ${t}`);
  assert.equal(P.startPage('animate', { layers: [{ type: 'text' }, { type: 'text' }] }), 'text');
  assert.equal(P.startPage('animate', { layers: [{ type: 'shape' }] }), 'ae-animate');
  assert.equal(P.startPage('mograph', {}), 'layout');
});

test('the edition rewrites the host global, bundle, data folder and manifest — and leaves no MOE_ global behind', () => {
  const dir = staged();
  const host = fs.readFileSync(path.join(dir, 'host/index.jsx'), 'utf8');
  assert.match(host, /G\.MOEP_dispatch = function/);
  assert.match(host, /'MOEP_HOST_READY '/);
  for (const f of fs.readdirSync(path.join(dir, 'host/ops'))) {
    const src = fs.readFileSync(path.join(dir, 'host/ops', f), 'utf8');
    assert.ok(!/\bG\.MOE\b|\bMOE_dispatch\b|\bMOE_ROOT\b/.test(src), `${f} still names the full edition's global`);
  }
  const bridge = fs.readFileSync(path.join(dir, 'core/host/bridge.js'), 'utf8');
  assert.match(bridge, /MOEP_ROOT/); assert.match(bridge, /MOEP_dispatch/); assert.ok(!/\bMOE_dispatch\b/.test(bridge));
  assert.match(fs.readFileSync(path.join(dir, 'core/platform/node.js'), 'utf8'), /APP_DIR_NAME = 'MOE Panels'/);
  assert.match(fs.readFileSync(path.join(dir, 'app/main.js'), 'utf8'), /EDITION_PANELS = true/);
  const m = fs.readFileSync(path.join(dir, 'CSXS/manifest.xml'), 'utf8');
  assert.match(m, /ExtensionBundleId="tv\.madtomato\.moe\.panels"/);
  for (const menu of ['MOE Motion', 'MOE Animate', 'MOE MoGraph', 'MOE Design', 'MOE Look', 'MOE Quick', 'MOE Full Panel']) assert.ok(m.includes(`<Menu>${menu}</Menu>`), menu);
  assert.ok(!/motionai/.test(m), 'nothing of the full edition in its manifest');
  for (const page of m.match(/<MainPath>\.\/([^<]+)<\/MainPath>/g).map((x) => x.slice(12, -11))) assert.ok(fs.existsSync(path.join(dir, page)), page);
});

test('the renamed host loads and answers under MOEP — and the full edition\'s MOE global is untouched beside it', () => {
  const dir = staged();
  const { installAE } = require('./mock/ae-mock');
  const sandbox = {};
  const context = vm.createContext(sandbox);
  installAE(sandbox, { comp: { name: 'C', width: 100, height: 100, duration: 5, frameRate: 25, layers: [] } }, { readFile: (p) => fs.readFileSync(p, 'utf8'), evalCode: (c) => vm.runInContext(c, context) });
  sandbox.MOE = { mine: 'full edition' };
  vm.runInContext(`$.global.MOEP_ROOT = ${JSON.stringify(dir)};`, context);
  const ready = vm.runInContext(`String($.evalFile(new File(${JSON.stringify(path.join(dir, 'host/index.jsx'))})))`, context);
  assert.match(ready, /^MOEP_HOST_READY/);
  const r = JSON.parse(vm.runInContext('MOEP_dispatch("host.ping", "{}")', context));
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(sandbox.MOE, { mine: 'full edition' });
});

test('v1.1.2: the Motion Kit is the MOE Motion panel — its header says Motion in this edition only', () => {
  const dir = staged();
  assert.match(fs.readFileSync(path.join(dir, 'app/ui/shell.js'), 'utf8'), /h\('div', \{ class: 'title' \}, 'Motion'\)/);
  assert.match(fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8'), /h\('div', \{ class: 'title' \}, 'Motion Kit'\)/);
});

test('the edition installer never touches the full edition', () => {
  const out = E.nsi(fs.readFileSync(path.join(__dirname, '../installer/moe-motion-ai.nsi'), 'utf8'));
  assert.match(out, /!define BUNDLE {4}"tv\.madtomato\.moe\.panels"/);
  assert.match(out, /Uninstall\\MOEPanels"/);
  assert.match(out, /RMDir \/r "\$APPDATA\\MOE Panels"/);
  assert.match(out, /FindFirst \$R2 \$R3 "\$R1\\moe-panels\*"/);
  const code = out.split('\n').filter((l) => !/^\s*;/.test(l)).join('\n');
  assert.ok(!/motionai|MOEMotionAI|MOE Motion AI/.test(code), 'no line of code names the full edition');
});

test('only one panel holds the global shortcut; another takes over when the holder is gone', () => {
  const QL = require('../extension/app/quickLauncher');
  const data = {}; let t = 1000;
  const services = { store: { get: (k, d) => (k in data ? data[k] : d), set: (k, v) => { data[k] = v; } } };
  const a = QL.claimer(services, 'animate', () => t), b = QL.claimer(services, 'look', () => t);
  assert.equal(a.take(), true);
  assert.equal(b.take(), false, 'a fresh claim is respected');
  t += QL.CLAIM_MS / 3; assert.equal(a.take(), true, 'the holder renews');
  t += QL.CLAIM_MS + 1; assert.equal(b.take(), true, 'a stale claim is taken over');
  b.release(); assert.equal(data[QL.CLAIM_KEY], null);
});

test('v1.1.2: a panel opens on MOE\'s twirl-down groups for its job, without the Motion Control', async () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
  // tile thumbnails draw later on a canvas; jsdom has none — a context that accepts every call
  const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
  dom.window.HTMLCanvasElement.prototype.getContext = () => noop;
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const AE = require('../extension/app/ui/layoutAE');
  const app = { services, env: { mode: 'panel', panel: 'design' }, state: createState({ ctx, studio: {}, args: {}, running: null, view: 'ae-design' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  const el = AE.panelGroups(app, app.state.get(), P.PANELS.design.ae);
  const names = [...el.querySelectorAll('.ae-twirl span')].map((e) => e.textContent);
  const want = ['ae-design', 'ae-comp'].flatMap((id) => AE.TABS.find((t) => t.id === id).groups.map((g) => g.label));
  assert.deepEqual(names, want, 'Design gathers MOE\'s Design and Deliver groups, in their order');
  assert.equal(el.querySelector('.ae-control'), null, 'no Motion Control in a panel (it is the MOE Motion panel)');
});

test('v1.1.2: the panels have one look — Settings offers the style choice only in the full panel', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/views/settings.js'), 'utf8');
  assert.match(src, /const oneLook = !!\(app\.env && \(app\.env\.mode === 'panel' \|\| app\.env\.mode === 'kit'\)\)/);
  assert.match(src, /oneLook \? null : h\('div', \{ class: 'field', title: 'Bento \(default\)/);
  const shell = fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8');
  assert.match(shell, /class: `app one-panel layout-moe /, 'a panel is drawn in the MOE style');
});
