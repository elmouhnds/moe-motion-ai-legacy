'use strict';
/**
 * v1.27.2 no black window behind the wheel (docs/features/QUICK_APPLY.md).
 *
 * The owner: "a black screen for about half a second behind the circles, then it goes". After Effects opens the window
 * as a black rectangle; the page draws in it later, and the shape waited for a second PowerShell to compile. Now the
 * helper that heard the shortcut holds the window at alpha 0 until the page says that the wheel is painted.
 *
 * What runs here: the scripts' text and the panel's side of the talk. The helper itself was run against a real Win32
 * window under Wine (TEST_REPORT.md): 377 ms of black before, 0 after. Not After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('events');
const HK = require('../extension/core/platform/hotkeyWin');
const S = require('../extension/core/platform/shapeWin');
const QL = require('../extension/app/quickLauncher');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const WHEEL = [{ x: 8, y: 15, w: 314, h: 314, r: 157 }];

global.CSEvent = global.CSEvent || function CSEvent(type) { this.type = type; };
/** Two pages of one After Effects: what one dispatches, both hear. */
function bus() {
  const on = {}, log = [];
  return { log, cs: { addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, dispatchEvent: (e) => { log.push([e.type, e.data]); (on[e.type] || []).forEach((f) => f({ data: e.data })); }, requestOpenExtension: () => { log.push(['open']); } } };
}
function helper() {
  const wrote = [], child = new EventEmitter();
  child.stdout = new EventEmitter(); child.stdin = { write: (s) => { if (!/\/\/MOE-END/.test(s)) wrote.push(s.trim()); }, on() {}, end() {} }; child.kill = () => {};
  return { wrote, child, spawn: () => child, says: (l) => child.stdout.emit('data', `${l}\r\n`) };
}

test('the window is invisible first, and shown only when the shape is on and the page has painted', () => {
  const t = HK.script(6, 32, true);
  const veil = t.slice(t.indexOf('static void Veil('), t.indexOf('static void Open('));
  const at = (s) => { const i = veil.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('Alpha(w, 0)') < at('Undress(w); }\r\n          if (fresh || frame)'), 'invisible before the frame comes off or it moves');
  assert.ok(at('Alpha(w, 0)') < at('Alpha(w, BARE ? solid'));
  assert.match(veil, /bool painted = worn != null && vis && Now\(\) - cut >= \d+ && \(rd \|\|/);
  assert.match(veil, /bool over = Now\(\) - t0 > \d+;/, 'and it never stays invisible for good');
  assert.match(veil, /vis && !shown/, 'a window After Effects kept hidden is veiled again when it comes back');
  assert.doesNotMatch(t, /Thread\.Sleep\(60\)/, 'the 60 ms steps in which a black window could be seen are gone');
  assert.match(HK.script(6, 32, false), /const bool BARE = false;/);
  assert.match(t, /static byte solid = 220;/); assert.match(HK.script(6, 32, true, 178), /static byte solid = 178;/);
  for (const bad of [0, 152, 256, '200; calc', null]) assert.match(HK.script(6, 32, true, bad), /static byte solid = 220;/, 'only a checked number reaches the script');
});

test('the helper takes only the lines it knows, with numbers that were checked', () => {
  const h = helper();
  const hk = HK.start({ combo: 'ctrl+shift+space', spawn: h.spawn, onKey() {}, platform: 'win32' });
  assert.equal(hk.tell('ready'), false, 'not before it has said that it runs');
  h.says('READY');
  assert.equal(hk.tell('shape 8,15,314,314,157'), true);
  assert.equal(hk.tell('shape all'), true);
  assert.equal(hk.tell('ready'), true);
  assert.equal(hk.tell('open'), true);
  assert.equal(hk.tell('alpha 219'), true);
  for (const bad of ['alpha 0', 'alpha 152', 'alpha 256', 'alpha 200;1', 'alpha', 'shape 1,2;calc', 'shape', 'shape 1,2,3', 'exit', '', null, 'shape 1,2,3,4,5\r\nopen', 'shape 0,0,99999,10,0']) assert.equal(hk.tell(bad), false, String(bad));
  assert.deepEqual(h.wrote, ['shape 8,15,314,314,157', 'shape all', 'ready', 'open', 'alpha 219']);
  h.child.emit('exit');
  assert.equal(hk.tell('ready'), false, 'and nobody is told that a dead helper listened');
  assert.equal(S.check('1,2,3,4,5;6,7,8,9,1'), '1,2,3,4,5;6,7,8,9,1');
});

test('a shortcut that was taken still serves the window, and is reported when it becomes free', () => {
  const h = helper(), states = [];
  const hk = HK.start({ combo: 'ctrl+shift+space', spawn: h.spawn, onKey() {}, onState: (s) => states.push(s.on), platform: 'win32' });
  h.says('FAIL 1409');
  assert.equal(hk.tell('open'), true);
  h.says('READY');
  assert.deepEqual(states, [false, true]);
});

test('the page speaks to the panel that heard the shortcut and starts no second helper', async () => {
  const b = bus(); let own = 0; const told = [];
  b.cs.addEventListener(QL.WINDOW, (e) => { told.push(e.data); b.cs.dispatchEvent(Object.assign(new CSEvent(QL.HEARD, 'APPLICATION'), { data: 'ok' })); });
  const w = QL.windowOf(b.cs, () => { own++; return { set() {}, clear() {}, stop() {} }; }, 20);
  w.shape(WHEEL); w.ready();
  w.shape(WHEEL); // the same drawing again: nothing to say
  w.again(); w.shape(WHEEL);
  await wait(50);
  assert.deepEqual(told, ['shape 8,15,314,314,157', 'ready', 'shape 8,15,314,314,157'], 'an opened window hears its shape again even when it did not change');
  assert.equal(own, 0);
});

test('with nobody listening the page cuts its window itself, with the shape as it is then', async () => {
  const b = bus(), set = [];
  const w = QL.windowOf(b.cs, () => ({ set: (p) => set.push(p), clear: () => set.push('all'), stop() {} }), 20);
  w.shape(WHEEL); w.shape([{ x: 0, y: 0, w: 90, h: 40, r: 20 }]);
  assert.equal(set.length, 0);
  await wait(50);
  assert.deepEqual(set, [[{ x: 0, y: 0, w: 90, h: 40, r: 20 }]]);
  w.clear(); assert.equal(set[1], 'all');
});

test('a page that is alive is asked at once, and one press is one id', async () => {
  const b = bus(), data = {};
  const app = { services: { store: { set: (k, v) => { data[k] = v; } } }, state: { get: () => ({ ctx: null }) } };
  QL.openQuick(b.cs, app);
  await wait(25);
  const shows = b.log.filter(([t]) => t === QL.SHOW);
  assert.equal(shows.length, 1, 'no 350 ms of an empty window first');
  await wait(380);
  const all = b.log.filter(([t]) => t === QL.SHOW).map(([, d]) => d);
  assert.ok(all.length > 1 && new Set(all).size === 1, 'said again for a page that was not listening yet, as the same press');
  assert.equal(data[QL.QUICK_CTX].id, all[0]);
});

test('v1.28.2 out of sight first: what was picked starts after that, and the answer is shown when it is painted', async () => {
  const b = bus(), told = []; let answer = true;
  global.requestAnimationFrame = global.requestAnimationFrame || ((f) => setTimeout(f, 16));
  b.cs.addEventListener(QL.WINDOW, (e) => { told.push(e.data); if (answer) b.cs.dispatchEvent(new CSEvent(QL.HEARD, 'APPLICATION')); });
  const w = QL.windowOf(b.cs, () => ({ set() {}, clear() {}, stop() {} }), 20);
  w.shape(WHEEL); await w.hide(); w.hide();
  assert.deepEqual(told.slice(1), ['hide'], 'once');
  w.shape([{ x: 0, y: 0, w: 1, h: 1, r: 0 }]); await wait(60); assert.ok(!told.includes('ready'), 'nothing drawn, nothing shown');
  w.shape([{ x: 0, y: 0, w: 90, h: 40, r: 20 }]); await wait(60); assert.equal(told.pop(), 'ready');
  answer = false; const t0 = Date.now(); await w.hide(); assert.ok(Date.now() - t0 < 200, 'an older plugin that does not know the line holds nothing up');
  const t = HK.script(6, 32, true), hide = t.slice(t.indexOf('static void Hide('), t.indexOf('static void Back('));
  assert.match(hide, /Alpha\(w, 0\)/); assert.doesNotMatch(hide, /Apply/, 'cutting waits for After Effects, the alpha does not');
});
