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
  const ids = new Set([...S.SECTIONS.map((s) => s.id), 'deliver', 'settings', 'diagnostics', 'kit']);
  for (const [k, p] of Object.entries(P.PANELS)) for (const [id] of p.pages) assert.ok(ids.has(id), `${k}: ${id}`);
  assert.equal(P.startPage('animate', { layers: [{ type: 'text' }, { type: 'text' }] }), 'text');
  assert.equal(P.startPage('animate', { layers: [{ type: 'shape' }] }), 'animate');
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
