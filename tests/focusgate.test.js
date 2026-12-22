'use strict';
/**
 * v1.14.1 — the owner's report: with MOE panels open, After Effects stopped whenever ANY text was edited, with
 * "having to focus on ourselves (76 :: 59)". The cause: the panel ran scripts on After Effects' main thread in the
 * background (a timer, a pointer passing over, a page re-reading after a render) and gave a field its focus back after
 * a render — both while After Effects had its own text field in edit. These tests pin the fix in place:
 * one gate on the one door (core/host/bridge.js), jobs the user started hold it open, focus is only ever taken by a
 * panel that has it. Mock / Node results — the After Effects behaviour is to be confirmed on the owner's machine.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createHostBridge } = require('../extension/core/host/bridge');

const ROOT = path.join(__dirname, '..', 'extension');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

function bridge() {
  const calls = [];
  const evalScript = (script, cb) => { calls.push(script); setImmediate(() => cb(JSON.stringify({ ok: true, data: { ok: 1 }, ms: 1 }))); };
  const b = createHostBridge({ evalScript, rootPath: '/x', logger: { info() {}, warn() {}, error() {}, debug() {} } });
  return { b, calls };
}

test('the gate refuses a call with AWAY and runs NO script; hold() keeps the door open for a job until released', async () => {
  const { b, calls } = bridge();
  let away = true;
  b.setGate(() => (away ? 'After Effects has the focus' : null));
  await assert.rejects(b.call('context.get', {}), (e) => e.code === 'AWAY');
  assert.equal(calls.length, 0, 'nothing reached After Effects');
  const release = b.hold();
  await b.call('context.get', {}).catch(() => {});
  assert.ok(calls.length > 0, 'a held job goes through');
  release(); release(); // twice is harmless
  assert.equal(b.held, 0);
  const n = calls.length;
  await assert.rejects(b.call('context.get', {}), (e) => e.code === 'AWAY');
  assert.equal(calls.length, n);
  away = false;
  await b.call('context.get', {}).catch(() => {});
  assert.ok(calls.length > n, 'the panel has the focus: it goes through');
});

test('every job the user starts holds the door: a tool run, a batch, a Restore, Tile Test / Self-Test / previews, the Test Bridge', () => {
  const ex = read('core/executor.js');
  assert.ok((ex.match(/host\.hold \? host\.hold\(\) : null/g) || []).length >= 3, 'run, batch and restore hold');
  const dg = read('app/ui/views/diagnostics.js');
  for (const f of ['runTileTest', 'runTest', 'runRender']) assert.match(dg, new RegExp(`const ${f} = held\\(`), f);
  const tb = read('core/testbridge.js');
  assert.ok((tb.match(/services\.host\.hold\(\)/g) || []).length >= 2, 'each command and each job');
});

test('no background read while After Effects has the focus: the timer, the pointer, the reconnect retry and the shell gate all ask the focus', () => {
  const sh = read('app/ui/shell.js');
  assert.match(sh, /const focused = ownsFocus\(\);/, 'the timer tick asks the focus');
  assert.match(sh, /if \(ownsFocus\(\) && !pressing && now - lastHoverRead/, 'a pointer passing over the panel does not read');
  assert.match(sh, /if \(ownsFocus\(\)\) app\.reconnect\(true\); else app\._reconnectOnFocus = true;/, 'a retry waits for the user');
  assert.match(sh, /services\.host\.setGate\(\(\) => \{\s*if \(ownsFocus\(\) \|\| services\.executor\.running/, 'the gate');
  assert.match(sh, /if \(e\.code === 'AWAY'\) return;/, 'a refused read is not an error on screen');
});

test('focus is never taken by a render, a timer or an answer: only through focusOwn / ownsFocus', () => {
  const dom = require('../extension/app/ui/dom');
  assert.equal(typeof dom.ownsFocus, 'function');
  assert.equal(dom.focusOwn({ focus() { throw new Error('must not focus'); } }), false, 'no document focus here → no focus taken');
  const sh = read('app/ui/shell.js');
  assert.match(sh, /if \(kept && ownsFocus\(\)\)/, 'a render gives a field its focus back only while the panel has it');
  assert.match(read('app/ui/assistant.js'), /require\('\.\/dom'\)\.focusOwn\(input\)/, 'an Assistant answer never takes the focus');
  // nothing else in the panel's code calls .focus() outside a handler the user triggered in the panel
  const allowed = /pie\.js|palette\.js|scrub\.js|layoutParts\.js|shell\.js|assistant\.js|dom\.js|views\/kit\.js|views\/brand\.js/;
  const files = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f)) files.push(p); } })(path.join(ROOT, 'app'));
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    if (/\.focus\(/.test(src) && !allowed.test(f.replace(/\\/g, '/'))) assert.fail(`${path.relative(ROOT, f)} calls .focus() — use dom.focusOwn`);
  }
});

test('the page readers that run after a render wait quietly on AWAY and read again once the panel has the focus', () => {
  assert.match(read('app/ui/gridPanel.js'), /err\.code === 'AWAY'\) \{ entry\.away = true; return; \}/);
  assert.match(read('app/ui/views/kit.js'), /e\.code === 'AWAY'\) \{ K\.awaySig = sig; return; \}/);
  assert.match(read('app/ui/views/select.js'), /if \(e\.code !== 'AWAY'\) setS/);
});
