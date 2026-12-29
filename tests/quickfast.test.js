'use strict';
/** v1.32 (docs/features/QUICK_FAST.md): the wheel waits in After Effects too, and the Windows helpers start however long their script is. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), EV = require('events');
const E = require('../tools/edition'), P = require('../extension/core/platform/psRun'), HK = require('../extension/core/platform/hotkeyWin'), SW = require('../extension/core/platform/shapeWin');
const { createTestServices } = require('./helpers/harness'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
global.CSEvent = global.CSEvent || function CSEvent(type) { this.type = type; };
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-qf-')), EXT = path.join(DIR, 'extension');
fs.cpSync(path.join(__dirname, '../extension'), EXT, { recursive: true, filter: (f) => !/assets[\\/]previews$/.test(f) }); E.apply(EXT, '9.9.9', E.PLUGINS.quick);
test.after(() => fs.rmSync(DIR, { recursive: true, force: true }));
const QL = require(path.join(EXT, 'app/quickLauncher'));
const kid = (kids) => (cmd, args) => { const k = Object.assign(new EV(), { cmd, args, all: [], wrote: [], stdout: new EV(), stderr: new EV(), kill() { k.dead = true; } }); k.stdin = { on() {}, end() {}, write: (l) => { k.all.push(l); if (!l.includes(P.END)) k.wrote.push(l.trim()); } }; k.says = (l) => k.stdout.emit('data', `${l}\r\n`); kids.push(k); return k; };

test('a helper’s command line is one Windows starts: short, fixed, and the C# goes in whole through its input', () => {
  // 32,767 characters is all CreateProcessW takes. Since 1.28.2 the shortcut's helper was longer: on Windows it never started, and no test of the script saw it
  const scripts = [HK.script(6, 32, true), HK.script(6, 32, false), SW.script()];
  for (const s of scripts) {
    const line = ['powershell.exe', ...P.args(s)].join(' '), p = P.parts(s); assert.ok(line.length < 2000, String(line.length)); assert.ok(line.length < P.LIMIT);
    const run = Buffer.from(P.args(s).pop(), 'base64').toString('utf16le'); assert.match(run, /\[Console\]::In\.ReadLine\(\)/); assert.match(run, /Add-Type -IgnoreWarnings -TypeDefinition \$b/, 'a warning is not an error'); assert.doesNotMatch(run, /Invoke-Expression|\biex\b/i); assert.ok(run.endsWith(p.run));
    const kids = []; P.start(kid(kids), s); assert.equal(kids[0].all.length, 1); assert.equal(kids[0].all[0], `${p.source}\r\n${P.END}\r\n`); assert.ok(s.includes(p.source));
  }
  for (const bad of ['calc', scripts[0].replace('using System;', 'using System; // $x'), scripts[0].replace('using System;', 'using System; // \u0645')]) assert.throws(() => P.parts(bad));
});

test('After Effects: the helper lifts a waiting wheel, gives the keyboard back, and can press nothing', () => {
  const t = HK.script(6, 32, true), W = require('../extension/core/platform/hostWin'); assert.deepEqual([W.STAY, W.GATED, W.KEYS], [true, true, false]);
  assert.match(t, /Front\(n\); if \(!Lift\(cp\)\) \{ Open\(cp, false\); \}/); assert.match(t, /static void GiveBack/); assert.doesNotMatch(t, /keybd_event|"send /);
  const warm = t.slice(t.indexOf('static void Warm(')); assert.ok(warm.indexOf('if (!asked && !Young()) { return; }') < warm.indexOf('Open(p, true)'), 'never by itself into a program that is being used');
  assert.match(t, /WindowFromPoint/, 'and a waiting window that would take clicks says so');
});

test('only MOE Quick’s own plugin has a waiting wheel: the full panel’s stays as it was', () => { assert.equal(QL.STAY, true); assert.equal(require('../extension/app/quickLauncher').STAY, false); });

test('the first wheel is made ready without taking the keyboard from After Effects: it is asked of the helper, unless the panel has the keyboard', async () => {
  const kids = [], on = {}, opened = [], t = await createTestServices(require('../dev/preview-fixture'));
  const cs = { requestOpenExtension: (id) => opened.push(id), addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); }, dispatchEvent() {} }, app = { services: t.services, state: { get: () => ({ ctx: null }) }, scheduleRender() {} };
  const h = QL.attach(app, cs, { spawn: kid(kids), platform: 'win32', warmAfter: 5 }), k = kids[0]; k.says('READY'); await wait(30); assert.deepEqual(k.wrote, ['warm'], 'the helper decides (hotkeyWin Young)'); assert.equal(opened.length, 0, 'nothing is opened before it is watched for');
  k.says('WARMING'); assert.equal(opened.length, 1); assert.match(t.services.store.get(QL.QUICK_CTX).id, /^w/); h.stop();
  t.services.settings.update({ ui: { pie: { globalTarget: 'panel' } } }); const h2 = QL.attach(app, cs, { spawn: kid(kids), platform: 'win32', warmAfter: 5 }); kids[1].says('READY'); await wait(30); assert.deepEqual(kids[1].wrote, [], 'a wheel that opens in the panel has no window to wait'); h2.stop();
});
