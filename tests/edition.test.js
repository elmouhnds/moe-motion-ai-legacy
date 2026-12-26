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
function staged(id = 'animate') { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moep-')); copyDir(path.join(__dirname, '../extension'), dir); E.apply(dir, '9.9.9', E.PLUGINS[id]); return dir; }
const NSI = () => fs.readFileSync(path.join(__dirname, '../installer/moe-motion-ai.nsi'), 'utf8');

test('v1.2: every tab of a plugin is a Control page or a page of the full panel (no second copy of any tool)', () => {
  const CP = require('../extension/app/ui/layoutControlPages');
  const ids = new Set([...S.SECTIONS.map((s) => s.id), 'deliver']);
  for (const [k, p] of Object.entries(P.PANELS)) {
    assert.ok(p.tabs.length, k);
    for (const [id] of p.tabs) { const cc = P.ccPage(id); assert.ok(cc ? CP.PAGES.some((x) => x.id === cc) : P.OWN.includes(id) || P.VIEWS.includes(id) || ids.has(id), `${k}: ${id}`); }
    assert.equal(P.startPage(k), p.tabs[0][0]);
  }
  // v1.3: Motion is merged into Animate — Entry first, the Motion Control open on its Motion tab, no Move squares twice
  assert.equal(P.PANELS.motion, undefined);
  assert.equal(P.startPage('animate'), 'cc-move', 'v1.17 (the owner): Motion first, then Entry');
  assert.deepEqual(P.PANELS.animate.tabs.slice(0, 2).map((t) => t[0]), ['cc-move', 'entry']);
  assert.deepEqual(P.FULL.tabs.slice(0, 2).map((t) => t[0]), ['cc-move', 'entry']);
  assert.equal(P.PANELS.animate.control, 'full'); assert.equal(P.PANELS.animate.noMove, true);
  // v1.3: Design opens on the animated Backgrounds, and its Design page does not show them again
  assert.equal(P.startPage('design'), 'backgrounds'); assert.deepEqual(P.PANELS.design.skip, ['bg']);
  // one plugin per job: no Control page in two plugins
  const all = Object.values(P.PANELS).flatMap((p) => p.tabs.map(([id]) => id));
  assert.equal(new Set(all).size, all.length);
});

test('v1.2: each plugin is its own product — bundle, host global, installer; one shared data folder', () => {
  const ids = Object.keys(E.PLUGINS);
  assert.deepEqual(ids, ['animate', 'mograph', 'design', 'look', 'quick']);
  const uniq = (f) => new Set(ids.map((i) => E.PLUGINS[i][f])).size === ids.length;
  for (const f of ['bundle', 'global', 'file', 'uninstKey', 'name']) assert.ok(uniq(f), `${f} is unique per plugin`);
  for (const i of ids) {
    assert.equal(E.PLUGINS[i].dataDir, 'MOE Panels');
    assert.ok(!/motionai/.test(E.PLUGINS[i].bundle) && !E.RETIRED.some((r) => r.bundle === E.PLUGINS[i].bundle));
    assert.match(E.PLUGINS[i].global, /^MOEP[A-Z]$/);
  }
});

for (const id of ['animate', 'look', 'quick']) {
  test(`v1.2: the ${id} plugin rewrites the host global, bundle, data folder and manifest — and only its own window`, () => {
    const X = E.PLUGINS[id], dir = staged(id), g = X.global;
    const host = fs.readFileSync(path.join(dir, 'host/index.jsx'), 'utf8');
    assert.ok(host.includes(`G.${g}_dispatch = function`), 'dispatch renamed');
    for (const f of fs.readdirSync(path.join(dir, 'host/ops'))) {
      const src = fs.readFileSync(path.join(dir, 'host/ops', f), 'utf8');
      assert.ok(!/\bG\.MOE\b|\bMOE_dispatch\b|\bMOE_ROOT\b/.test(src), `${f} still names the full edition's global`);
    }
    const bridge = fs.readFileSync(path.join(dir, 'core/host/bridge.js'), 'utf8');
    assert.ok(bridge.includes(`${g}_ROOT`) && bridge.includes(`${g}_dispatch`) && !/\bMOE_dispatch\b/.test(bridge));
    assert.match(fs.readFileSync(path.join(dir, 'core/platform/node.js'), 'utf8'), /APP_DIR_NAME = 'MOE Panels'/);
    assert.match(fs.readFileSync(path.join(dir, 'app/main.js'), 'utf8'), /EDITION_PANELS = true/);
    assert.ok(fs.readFileSync(path.join(dir, 'app/quickLauncher.js'), 'utf8').includes(`const QUICK_ID = '${E.QUICK_WINDOW}'`), 'every plugin opens the one MOE Quick window');
    const m = fs.readFileSync(path.join(dir, 'CSXS/manifest.xml'), 'utf8');
    assert.ok(m.includes(`ExtensionBundleId="${X.bundle}"`));
    const menus = (m.match(/<Menu>[^<]+<\/Menu>/g) || []).map((x) => x.slice(6, -7));
    // v1.12: MOE Quick has its home panel too (the pie window keeps the title the shortcut helpers look for)
    assert.deepEqual(menus, id === 'quick' ? ['MOE Quick Home', 'MOE Quick'] : [X.name], 'its own menu items only');
    if (id === 'quick') { assert.ok(m.includes(`<Extension Id="${E.QUICK_WINDOW}">`)); assert.match(m, /<Type>Modeless<\/Type>/); } else assert.ok(!m.includes('quick.html'));
    assert.ok(!/motionai/.test(m), 'nothing of the full edition in its manifest');
    for (const page of m.match(/<MainPath>\.\/([^<]+)<\/MainPath>/g).map((x) => x.slice(12, -11))) assert.ok(fs.existsSync(path.join(dir, page)), page);
  });
}

test('v1.2: two plugins load side by side in one ExtendScript engine — and beside the full edition', () => {
  const { installAE } = require('./mock/ae-mock');
  const sandbox = {};
  const context = vm.createContext(sandbox);
  installAE(sandbox, { comp: { name: 'C', width: 100, height: 100, duration: 5, frameRate: 25, layers: [] } }, { readFile: (p) => fs.readFileSync(p, 'utf8'), evalCode: (c) => vm.runInContext(c, context) });
  sandbox.MOE = { mine: 'full edition' };
  for (const id of ['animate', 'design']) {
    const dir = staged(id), g = E.PLUGINS[id].global;
    vm.runInContext(`$.global.${g}_ROOT = ${JSON.stringify(dir)};`, context);
    const ready = vm.runInContext(`String($.evalFile(new File(${JSON.stringify(path.join(dir, 'host/index.jsx'))})))`, context);
    assert.ok(ready.indexOf(`${g}_HOST_READY`) === 0, ready);
  }
  for (const id of ['animate', 'design']) {
    const r = JSON.parse(vm.runInContext(`${E.PLUGINS[id].global}_dispatch("host.ping", "{}")`, context));
    assert.equal(r.ok, true, JSON.stringify(r));
  }
  assert.deepEqual(sandbox.MOE, { mine: 'full edition' });
});

test('v1.2: a plugin\'s installer never touches the full edition, keeps the shared data unless asked, removes the retired MOE Panels 1.1 and MOE Motion 1.2', () => {
  const out = E.nsi(NSI(), E.PLUGINS.animate);
  assert.match(out, /!define BUNDLE {4}"tv\.madtomato\.moe\.animate"/);
  assert.match(out, /Uninstall\\MOEAnimate"/);
  assert.match(out, /RMDir \/r "\$R1\\tv\.madtomato\.moe\.motion"/, 'MOE Motion 1.2.0 (merged into Animate) is removed');
  assert.match(out, /MessageBox MB_YESNO[^\n]*AskData[\s\S]*RMDir \/r "\$APPDATA\\MOE Panels"/, 'the shared data goes only after the question');
  assert.match(out, /shared by every MOE plugin/);
  assert.match(out, /RMDir \/r "\$R1\\tv\.madtomato\.moe\.panels"/, 'the combined 1.1 bundle is removed');
  const code = out.split('\n').filter((l) => !/^\s*;/.test(l)).join('\n');
  assert.ok(!/motionai|MOEMotionAI|MOE Motion AI/.test(code), 'no line of code names the full edition');
  assert.throws(() => E.nsi(NSI()), /which plugin/);
});

test('v1.2: without MOE Quick installed no plugin takes the global shortcut', () => {
  const QL = require('../extension/app/quickLauncher');
  assert.equal(QL.quickInstalled({ getExtensions: () => [] }), false);
  assert.equal(QL.quickInstalled({ getExtensions: (ids) => ids.map((id) => ({ id })) }), true);
  assert.equal(QL.quickInstalled({}), true, 'an old CEP without getExtensions behaves as before');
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

test('v1.2: the plugins have one look (Control) — and so has the full panel (v1.24)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/views/settings.js'), 'utf8');
  assert.ok(!/ui: \{ layout|\{ layout:|glassBlur|banners/.test(src), 'no style, glass or banner choice in Settings');
  const shell = fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8');
  assert.match(shell, /class: `app one-panel layout-control /, 'v1.2: a plugin is drawn in the Control style (the owner)');
});

test('v1.12: each plugin installer ships only its own pages and the previews its tiles play', () => {
  const want = { animate: /^(quick|reveal)-/, mograph: null, look: /^interact-/, quick: null };
  for (const id of Object.keys(want)) {
    const dir = staged(id), X = E.PLUGINS[id];
    const pages = fs.readdirSync(dir).filter((f) => /\.html$/.test(f)).sort();
    assert.deepEqual(pages, X.windows.map(([, p]) => p).concat(X.quick ? ['quick.html'] : []).sort(), `${id}: pages`);
    const prev = fs.readdirSync(path.join(dir, 'assets/previews')).filter((f) => f !== 'index.json');
    assert.ok(want[id] ? prev.length && prev.every((f) => want[id].test(f)) : !prev.length, `${id}: previews`);
    const idx = JSON.parse(fs.readFileSync(path.join(dir, 'assets/previews/index.json'), 'utf8'));
    for (const k of Object.keys(idx)) assert.ok(fs.existsSync(path.join(dir, 'assets/previews', idx[k].file)), `${id}: ${k} is listed but not shipped`);
    // the plugin's own tiles that have a bundled preview still find it
    const SC = require('../extension/app/ui/scope');
    const all = require('../extension/assets/previews/index.json');
    for (const [k, e] of Object.entries(all)) if (want[id] && want[id].test(e.file)) assert.ok(idx[k], `${id}: ${k} missing`);
    if (SC.TOOLS[id]) assert.ok(SC.TOOLS[id].length);
  }
});

test('1.16.0 (the owner\'s installer report): a plugin installer\'s read-back checks a page the plugin really ships', () => {
  // A plugin ships panel-<id>.html and no index.html, so "check after copying" failed on every plugin installer.
  const dir = staged('animate');
  try {
    for (const [id, P] of Object.entries(E.PLUGINS)) {
      const out = E.nsi(NSI(), P);
      const m = out.match(/\$\{OrIfNot\} \$\{FileExists\} "\$INSTDIR\\([^"]+)"/);
      assert.ok(m, `${id}: the read-back checks a page`);
      assert.notEqual(m[1], 'index.html', id);
      assert.equal(m[1], P.windows[0][1], `${id}: it is the plugin's own page`);
    }
    E.trim(dir, E.PLUGINS.animate);
    assert.ok(fs.existsSync(path.join(dir, 'panel-animate.html')), 'the page the Animate installer checks is in its build');
    assert.ok(!fs.existsSync(path.join(dir, 'index.html')), 'and index.html is not (that is why the old check failed)');
    assert.match(fs.readFileSync(path.join(dir, 'CSXS/manifest.xml'), 'utf8'), /ExtensionBundleVersion="9\.9\.9"/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  // the full panel keeps checking index.html
  assert.match(NSI(), /\$\{OrIfNot\} \$\{FileExists\} "\$INSTDIR\\index\.html"/);
});

test('v1.25: in its own installer MOE Quick knows it stands alone, even when no extension id can be read', () => {
  const at = (id, rel) => require(path.join(staged(id), rel));
  const app = (id) => ({ env: { mode: 'quick', cs: {} }, services: { updater: at(id, 'core/updater').createUpdater({ version: '1.25.0' }) } });
  assert.equal(app('quick').services.updater.product, E.QUICK_BUNDLE);
  assert.deepEqual(at('quick', 'app/ui/scope').reach(app('quick')), [], "After Effects' items only");
  assert.ok(fs.existsSync(path.join(staged('quick'), 'app/ui/quickRank.js')));
});
