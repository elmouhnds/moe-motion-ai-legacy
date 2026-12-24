'use strict';
/** v1.24.2 trial versions, in the real shell: no press downloads, verifies and starts the installer. Mock + jsdom, not After Effects. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const U = require('../extension/core/updater');

test('a trial copy joins by itself and installs without a press; a customer copy still asks; the owner can leave', { timeout: 30e3 }, async (t) => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
  // the panel's own timers (its poll never ends) must not keep the run alive
  const real = global.setTimeout;
  global.setTimeout = (...a) => { const x = real(...a); x.unref(); return x; };
  t.after(() => { global.setTimeout = real; dom.window.close(); });
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
  global.requestAnimationFrame = (f) => setTimeout(f, 0); global.cancelAnimationFrame = (id) => clearTimeout(id);
  dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}) });
  const { createTestServices } = require('./helpers/harness');
  const { createApp } = require('../extension/app/ui/shell');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const sha = 'b'.repeat(64), launched = [], asked = [];
  let trial = false, latest = '99.0.0';
  const system = { tempPath: (n) => `/tmp/moe/${n}`, download: async (url) => { asked.push(url); }, fileSize: () => 1000, sha256File: async () => sha, removeFile() {}, siblings: () => [],
    launch: (f, a) => launched.push([f, a]), extensionInfo: (root) => ({ root, linked: false, trial, install: { installer: 'nsis' } }) };
  const http = { get: async () => ({ status: 200, body: JSON.stringify({ format: 'moe-update', version: 1, product: U.PRODUCT, release: { version: latest }, installer: { url: `MOE-Motion-AI-Setup-${latest}.exe`, sha256: sha, size: 1000 } }) }) };
  const mem = new Map(), store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => mem.set(k, JSON.stringify(v)) };
  services.updater = U.createUpdater({ http, system, current: services.version, getSettings: services.settings.get, store, root: '/ext' });
  services.settings.update({ ui: { seenVersion: services.version } });
  const app = createApp(document.getElementById('app'), services, { mode: 'main' });

  app.startUpdates();
  await app.checkUpdates(true);
  assert.deepEqual([app.state.get().update.phase, launched.length], ['available', 0], 'a released copy waits for the press');
  assert.equal(services.settings.get().updates.trial, undefined);
  // the full panel must DRAW it: until v1.24.1 its header threw while an update was waiting
  app.state.set({ modal: 'update' }); app.render();
  assert.ok(document.querySelector('[data-key=upd-go]'), 'the offer is on the screen');
  assert.equal(document.querySelector('.hdr-update .label').textContent, '99.0.0');
  app.state.set({ modal: null });

  trial = true;
  app.startUpdates();
  assert.equal(services.settings.get().updates.trial, true, 'the first trial copy joins');
  await app.checkUpdates(false);
  assert.equal(app.state.get().update.phase, 'scheduled');
  assert.deepEqual(launched, [['/tmp/moe/MOE-Motion-AI-Setup-99.0.0.exe', ['/WAITAE']]], 'it waits for After Effects to close');
  await app.checkUpdates(false);
  assert.equal(launched.length, 1, 'once');

  // v1.24.8: a panel left open with an update waiting still finds the next one (it used to stop looking: always one behind)
  latest = '99.0.1';
  await app.checkUpdates(false);
  assert.deepEqual([launched.length, launched[1] && launched[1][0], app.state.get().update.phase], [2, '/tmp/moe/MOE-Motion-AI-Setup-99.0.1.exe', 'scheduled']);
  await app.checkUpdates(true);
  assert.deepEqual([launched.length, app.state.get().update.phase], [2, 'scheduled'], 'Check now with nothing newer keeps the one that waits');
  assert.match(app.state.get().toast.msg || app.state.get().toast.text || JSON.stringify(app.state.get().toast), /Nothing newer/);

  services.settings.update({ updates: { trial: false } });
  app.startUpdates();
  assert.equal(services.settings.get().updates.trial, false, 'switched off stays off');
});
