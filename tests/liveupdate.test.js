'use strict';
/** v1.24.9 the live update: replaced while After Effects stays open. Mock + jsdom, not After Effects; the installer itself is run by tools/test-installer.sh (Wine). */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { JSDOM } = require('jsdom');
const U = require('../extension/core/updater');

const sha = 'b'.repeat(64), ANIM = 'tv.madtomato.moe.animate';
const memStore = () => { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), set: (k, v) => m.set(k, JSON.stringify(v)) }; };
/** A computer: `disk` = what install.json says; `code` = what the /LIVE installer answers (0 also writes the disk). */
function computer({ version = '1.24.9', next = '1.24.10', code = 0, side = null } = {}) {
  const c = { calls: [], removed: [], disk: { [U.PRODUCT]: version }, code, forgot: [] };
  if (side) c.disk[ANIM] = side;
  const idOf = (f) => (/MOE-Animate/.test(f) ? ANIM : U.PRODUCT);
  c.system = {
    tempPath: (n) => `/tmp/moe/${n}`, download: async () => {}, fileSize: () => 1000, sha256File: async () => sha, removeFile: (f) => c.removed.push(f),
    extensionInfo: (root) => ({ root, linked: false, trial: c.trial || false, install: { installer: 'nsis', version: c.disk[U.PRODUCT] } }),
    siblings: () => (c.disk[ANIM] ? [{ bundle: ANIM, linked: false, install: { installer: 'nsis', version: c.disk[ANIM] } }] : []),
    launch: (f, a) => c.calls.push([path.basename(f), a[0]]), forget: (r) => c.forgot.push(r),
    run: async (f, a) => { c.calls.push([path.basename(f), a[0]]); if (c.code === 0) c.disk[idOf(f)] = next; return { code: c.code }; }
  };
  c.http = { get: async (url) => { const s = Object.keys(U.SUITE).find((k) => url.endsWith(`/${U.SUITE[k].feed}`)); return { status: 200, body: JSON.stringify({ format: 'moe-update', version: 1, product: s, release: { version: next }, installer: { url: `${U.SUITE[s].file}-Setup-${next}.exe`, sha256: sha, size: 1000 } }) }; } };
  return c;
}
const updaterOf = (c, current = '1.24.9', settings = {}) => U.createUpdater({ http: c.http, system: c.system, current, getSettings: () => settings, store: memStore(), root: '/ext' });

test('updateAll: replaced now where it can be, the neighbour first, this product last; the read-back decides', async () => {
  const c = computer({ side: '1.24.9' }), up = updaterOf(c), items = (await up.checkAll()).items;
  let asked = 0;
  const r = await up.updateAll(items, null, { ready: async () => { asked++; return true; } });
  assert.deepEqual([r.ok, r.live, r.waiting, asked], [true, [ANIM, U.PRODUCT], [], 1]);
  assert.deepEqual(c.calls, [['MOE-Animate-Setup-1.24.10.exe', '/LIVE'], ['MOE-Motion-AI-Setup-1.24.10.exe', '/LIVE']]);
  assert.equal(c.removed.length, 2, 'the used installers are removed');
});

test('updateAll: anything that is not replaced waits for After Effects to close, as before', async () => {
  const waits = async (c, ready, current) => { const up = updaterOf(c, current), r = await up.updateAll((await up.checkAll()).items, null, ready ? { ready } : {}); return [r.live, r.waiting, c.calls.map((x) => x[1])]; };
  const yes = async () => true, P = U.PRODUCT;
  assert.deepEqual(await waits(computer({ code: 3 }), yes), [[], [P], ['/LIVE', '/WAITAE']], 'the installer says it could not');
  assert.deepEqual(await waits(computer({ code: null }), yes), [[], [P], ['/LIVE', '/WAITAE']], 'it did not start or did not finish');
  const liar = computer(); liar.system.run = async (f, a) => { liar.calls.push([f, a[0]]); return { code: 0 }; };
  assert.deepEqual(await waits(liar, yes), [[], [P], ['/LIVE', '/WAITAE']], 'it says done but the version on disk is the old one');
  assert.deepEqual(await waits(computer(), async () => false), [[], [P], ['/WAITAE']], 'the panel is busy');
  assert.deepEqual(await waits(computer(), null), [[], [P], ['/WAITAE']], 'nobody can cover the panel');
  assert.deepEqual(await waits(computer({ version: '1.24.8' }), yes, '1.24.8'), [[], [P], ['/WAITAE']], 'a version that cannot notice it was replaced');
  assert.deepEqual(await waits(computer({ side: '1.23.1' }), yes), [[P], [ANIM], ['/WAITAE', '/LIVE']], 'only the old neighbour waits');
});

test('Node: run() answers the exit code and never throws; forget() drops only this extension from memory', async () => {
  process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
  const sys = require('../extension/core/platform/node').createNodePlatform().system;
  assert.deepEqual([await sys.run(process.execPath, ['-e', 'process.exit(3)']), await sys.run('/no/such.exe', [])], [{ code: 3 }, { code: null }]);
  assert.deepEqual(await sys.run(process.execPath, ['-e', 'setTimeout(()=>{},1500)'], { timeoutMs: 100 }), { code: null });
  assert.ok(sys.tempPath('a.exe').includes(`${path.sep}${process.pid}${path.sep}`), 'two panels (two processes) never write the same download');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-ext-')), f = path.join(dir, 'v.js');
  fs.writeFileSync(f, 'module.exports = 1'); assert.equal(require(f), 1);
  fs.writeFileSync(f, 'module.exports = 2'); assert.equal(require(f), 1, 'kept in memory');
  const kept = Object.keys(require.cache).length;
  sys.forget(dir); assert.equal(require(f), 2); assert.equal(Object.keys(require.cache).length, kept);
});

test('The installer: /LIVE saves the old copy, writes each file and reads the answer, puts the old one back on a failure', () => {
  const src = fs.readFileSync(path.join(__dirname, '../installer/moe-motion-ai.nsi'), 'utf8'), live = src.slice(src.indexOf('Function LiveCopyOne'), src.indexOf('Function .onInit'));
  assert.match(live, /Function LiveFail[\s\S]*?"LiveExtra"[\s\S]*?SetErrorLevel 3/, 'and takes away what the new version had added');
  assert.match(live, /CopyFileW\(w R9/); assert.match(live, /SetErrorLevel 3/); assert.doesNotMatch(live, /CopyFiles|RMDir/);
  assert.match(src, /\$\{If\} \$Live == "1"\s+Call LiveFail/, 'the read-back after copying also puts the old copy back');
});

test('the panel: cover, installer, loads again once as the new version on the same page; no press only when quiet; other panels follow', { timeout: 30e3 }, async (t) => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
  const real = global.setTimeout;
  global.setTimeout = (...a) => { const x = real(...a); x.unref(); return x; };
  const alive = setInterval(() => {}, 500);
  t.after(() => { clearInterval(alive); global.setTimeout = real; dom.window.close(); });
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
  global.requestAnimationFrame = (f) => setTimeout(f, 0); global.cancelAnimationFrame = (id) => clearTimeout(id);
  dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}) });
  const { createTestServices } = require('./helpers/harness');
  const { createApp } = require('../extension/app/ui/shell');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const c = computer({ version: services.version, next: '99.0.0' }), store = services.store; // the real store: it refuses a bad document name
  services.platform.system = c.system;
  services.updater = U.createUpdater({ http: c.http, system: c.system, current: services.version, getSettings: services.settings.get, store, root: '/ext' });
  services.settings.update({ ui: { seenVersion: services.version } });
  const app = createApp(document.getElementById('app'), services, { mode: 'main' });
  let loads = 0; app.reloadPage = () => { loads++; };

  // a customer: the offer says After Effects stays open; one press
  await app.checkUpdates(true);
  app.state.set({ modal: 'update', view: 'text' }); app.render();
  assert.match(document.querySelector('.sheet-update').textContent, /After Effects stays open/);
  let covered = null; const run = c.system.run;
  c.system.run = async (f, a) => { covered = !!document.querySelector('.live-cover'); return run(f, a); };
  await app.updateNow();
  assert.deepEqual([covered, loads, c.calls.map((x) => x[1]), c.forgot], [true, 1, ['/LIVE'], ['/ext']]);
  assert.equal(document.querySelectorAll('.live-cover').length, 1, 'covered until the page loads again');

  // the page that loads: the new version goes back to the same page, once; an old page does not loop
  assert.equal(app.live.resumed(), null, 'still the old code: not resumed');
  assert.equal(app.live.reload('99.0.0'), false, 'and not loaded a second time for the same version');
  const again = require('../extension/app/ui/liveUpdate').attach({ services: Object.assign(Object.create(services), { version: '99.0.0' }), state: app.state }, { mode: 'main' }, { lastInput: () => 0, pressing: () => false });
  assert.equal(again.proof().reached, false, 'loaded again, but not yet as the new version');
  assert.deepEqual([again.resumed(), again.resumed()], [{ view: 'text' }, null]);
  assert.deepEqual([again.proof().version, again.proof().reached], ['99.0.0', true]);

  // a failed replacement: the cover goes and it waits for the close
  app.live.done(); c.disk[U.PRODUCT] = services.version; c.code = 3; c.calls.length = 0;
  app.state.set((s) => ({ update: Object.assign({}, s.update, { phase: 'available' }) }));
  await app.updateNow();
  assert.deepEqual([c.calls.map((x) => x[1]), app.state.get().update.phase, document.querySelector('.live-cover'), loads], [['/LIVE', '/WAITAE'], 'scheduled', null, 1]);

  // v1.24.10: a trial that cannot be downloaded says so
  const down = c.system.download; c.system.download = async () => { throw Object.assign(new Error('x'), { code: 'ECONNRESET' }); };
  services.settings.update({ updates: { trial: true } }); app.state.set({ update: { phase: 'idle', items: [] } }); store.set('update-state', {});
  await app.checkUpdates(true);
  assert.match(String(app.state.get().toast), /did not arrive: .*ECONNRESET/);
  c.system.download = down; services.settings.update({ updates: { trial: false } });

  // without a press: never while a tool runs, a window is open, or a job holds After Effects
  app.state.set({ modal: null });
  assert.equal(app.live.quiet(), true);
  app.state.set({ modal: 'about' }); assert.equal(app.live.quiet(), false); app.state.set({ modal: null });
  const free = services.host.hold(); assert.equal(app.live.quiet(), false); free(); assert.equal(app.live.quiet(), true);
  document.dispatchEvent(new dom.window.Event('pointerdown', { bubbles: true })); assert.equal(app.live.quiet(), false, 'the user is at the panel');

  // another panel of the product: sees the new version on disk and loads again by itself
  let kitLoads = 0;
  const kit = { services, state: app.state, toast() {}, reloadPage: () => { kitLoads++; } }, k = require('../extension/app/ui/liveUpdate').attach(kit, { mode: 'kit' }, { lastInput: () => 0, pressing: () => false });
  k.watch(); await new Promise((r) => real(r, 3200)); assert.equal(kitLoads, 0, 'nothing changed');
  c.disk[U.PRODUCT] = '99.0.0'; await new Promise((r) => real(r, 6400)); assert.equal(kitLoads, 1, 'once');
  k.done();
});
