'use strict';
/**
 * v1.19.1 — the owner's report: select one layer, work on it, then select more layers in After Effects; back in the
 * panel the page still acts on one layer (no order / reverse / random for many) until another tab is opened. The
 * first press back in the panel must read the selection in full, even with the Type tool still active in After
 * Effects (a quiet read answers `typing` and keeps the old selection) — and a read already in flight must not swallow
 * it. Mock + jsdom; the CEP focus events themselves are still to be checked in After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

test('back in the panel after changing the selection in After Effects: the first press reads it in full (Type tool active too)', async () => {
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
  global.requestAnimationFrame = (f) => setTimeout(f, 0); global.cancelAnimationFrame = (id) => clearTimeout(id);
  dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}) });
  let focused = true;
  dom.window.document.hasFocus = () => focused;
  const { createTestServices } = require('./helpers/harness');
  const { createApp } = require('../extension/app/ui/shell');
  const h = await createTestServices(require('../dev/preview-fixture.js'));
  const app = createApp(document.getElementById('app'), h.services, { mode: 'main' });
  const comp = h.comp, project = h.env.project;
  const layers = (n) => comp._layers.forEach((l, i) => { l.selected = i < n; });
  const count = () => ((app.state.get().ctx || {}).layers || []).length;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  layers(1);
  await app.refreshContext(true);
  assert.equal(count(), 1, 'one layer to start with');

  // the user goes to After Effects: the Type tool is still active (after editing a text) and three layers get selected
  focused = false; window.dispatchEvent(new window.Event('blur'));
  project.toolType = 4006; // ToolType.Tool_TextH in the mock
  layers(3);
  // a quiet read (what the timer, the hover and the old focus read did) keeps the old selection
  await wait(450);
  focused = true;
  await app.refreshContext(false);
  assert.equal(count(), 1, 'a quiet read with the Type tool active keeps what it showed — the bug the owner saw');

  // the user clicks in the panel: the first press reads in full
  focused = false; window.dispatchEvent(new window.Event('blur'));
  focused = true;
  document.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  document.dispatchEvent(new window.Event('pointerup', { bubbles: true }));
  for (let i = 0; i < 40 && count() !== 3; i++) await wait(25);
  assert.equal(count(), 3, 'the first press back in the panel reads the three layers');

  // a forced read is not swallowed by a quiet one already in flight
  layers(2);
  const quiet = app.refreshContext(false);
  await app.refreshContext(true);
  await quiet;
  assert.equal(count(), 2, 'Refresh / the come-back read waits for the quiet one, then really reads');
  project.toolType = 4001;
  dom.window.close();
});

// the shell's timers (the poll, the activity clock) keep running after the test; node --test runs each file alone
test.after(() => setImmediate(() => process.exit(process.exitCode || 0)));
