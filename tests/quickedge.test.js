'use strict';
/**
 * v1.49 (docs/features/QUICK_EDGE.md) MOE Quick: a smooth edge at 100 %, a click anywhere else closes the wheel, and fewer scripts per command.
 * What Windows does with it is run by tools/win-check (Wine, a stand-in), never here, and none of it is an After Effects result.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const SE = require('../extension/core/platform/softEdge'), HK = require('../extension/core/platform/hotkeyWin'), S = require('../extension/core/platform/shapeWin');
const read = (p) => fs.readFileSync(path.join(__dirname, '../extension', p), 'utf8');
const RIM = 'rim 90,160,3120,3120,1560,1560,5a459d,94587a,9d715a';

test('the line of the edge: only numbers and colours that make sense', () => {
  assert.equal(SE.check(RIM), RIM);
  for (const bad of ['', 'rim ', `${RIM};`, `${RIM};calc`, 'rim 1,2,3', RIM.replace('5a459d', 'zz459d'), RIM.replace('3120', '10'), RIM.replace('90', '999999'), `${RIM}\r\nopen`, Array(9).fill(RIM.slice(4)).join(';'), null]) assert.equal(SE.check(bad), '', String(bad));
  assert.equal(SE.solid('#5A459D'), '5a459d'); assert.equal(SE.solid('rgb(1, 2, 3)'), '010203'); assert.equal(SE.solid('rgba(255, 255, 255, 0.5)', '#000000'), '808080'); assert.equal(SE.solid('none'), null);
});

test('a square end reaches into the box it touches, like the cut of the window', () => {
  const b = { left: 8, top: 49, width: 314, height: 200 }, c = ['010101', '010101', '010101'];
  assert.equal(SE.partOf(b, 0, 14, c), '80,350,3140,2140,0,140,010101,010101,010101');
  assert.equal(S.partOf(b, 0, 14, 1).y, 34);
  assert.ok(SE.line([SE.partOf(b, 14, 14, c)])); assert.equal(SE.line([]), ''); assert.equal(SE.line(null), '');
});

test('the helper draws the edge in a window that takes nothing: no click, no keyboard, no place in the taskbar', () => {
  const t = HK.script(6, 32, true);
  assert.match(t, /CreateWindowEx\(0x080800A0u, "Static", "", 0x80000000u/, 'layered, click-through, a tool window, never active - and not visible: a window made visible takes the keyboard');
  assert.match(t, /0x0001u \| 0x0002u \| 0x0010u \| 0x4000u/, 'moved and shown without becoming active, and nobody waits for it');
  assert.match(t, /static string Cut\(string spec\)/); assert.match(t, /public static string Apply\(string spec\)/);
  assert.equal((t.match(/static string Apply\(/g) || []).length, 1);
  assert.match(t, /wornRim = null; string s = Cut\(spec\)/, 'whatever does not work leaves the plain cut');
});

test('a click anywhere else: seen by the helper, said once, and only while the wheel is up', () => {
  const t = HK.script(6, 32, true), park = t.slice(t.indexOf('static void Park('), t.indexOf('static void Parked(')), hide = t.slice(t.indexOf('static void Hide('), t.indexOf('static void Hide(') + 500);
  assert.match(park, /loose = false;/); assert.match(hide, /loose = false;/);
  assert.match(t, /if \(w == IntPtr\.Zero \|\| \(!away && OnIt\(w, p\)\)\) \{ continue; \}/, 'a click on the wheel is the wheel\'s');
  // v1.51 (the owner: a click on the search or the gear closed it): the cut shape decides, and IsChild is never asked - it says no to CEP's page
  assert.match(t, /static bool OnIt[\s\S]{0,900}PtInRegion/); assert.equal((t.match(/IsChild\(/g) || []).length, 1, 'only its declaration');
  assert.doesNotMatch(t, /SetWindowsHookEx/);
  const { EventEmitter } = require('events'), child = new EventEmitter(), wrote = []; child.stdout = new EventEmitter(); child.kill = () => {};
  child.stdin = { write: (s) => { if (!/MOE-END/.test(s)) wrote.push(s.trim()); }, on() {}, end() {} };
  let out = 0; const hk = HK.start({ combo: 'ctrl+shift+space', spawn: () => child, onKey() {}, onOutside: () => { out++; }, platform: 'win32' });
  child.stdout.emit('data', 'READY\r\nOUTSIDE\r\n'); assert.equal(out, 1);
  for (const l of ['loose', 'firm', 'mine', RIM]) assert.equal(hk.tell(l), true, l);
  assert.equal(hk.tell('rim 1;calc'), false); assert.deepEqual(wrote, ['loose', 'firm', 'mine', RIM]);
  assert.match(read('app/main.js'), /shaper\.loosen\(require\('\.\/ui\/pie'\)\.isOpen\(\) && !app\.quickPick && !app\.quickSheet\)/, 'the settings and the pages over the wheel stay');
});

test('fewer scripts per command: a menu command reads nothing first, and a reading made for this wheel is used once', async () => {
  const { createExecutor } = require('../extension/core/executor'), calls = [];
  const T = require('../extension/features/quickapply/tools'), list = Object.values(T).flat().filter((x) => x && x.id), cmd = list.find((x) => x.id === 'quick.runCommand'), fx = list.find((x) => x.id === 'quick.applyEffect');
  const ctx = { comp: { id: 7, name: 'A', time: 0 }, layers: [{ id: 1, name: 'L', type: 'shape' }], properties: [], compLayers: [] };
  const host = { call: async (op) => { calls.push(op); return op === 'context.get' ? ctx : op === 'quick.runCommand' ? { ran: 'Easy Ease' } : { effect: 'Blur', added: [{ name: 'L', effect: 'Blur', count: 1 }], skipped: [] }; } };
  const ex = createExecutor({ registry: { get: (id) => list.find((x) => x.id === id) }, host, store: { get: (k, d) => d, set() {}, append() {}, compact() {}, tail: () => [] }, logger: { info() {}, warn() {}, error() {} }, getSettings: () => ({ limits: {}, permissions: {} }) });
  assert.equal(cmd.contextFree, true); assert.ok(!fx.contextFree);
  const go = async (id, args, o) => { calls.length = 0; const r = await ex.run(id, args, Object.assign({ approved: true }, o)); assert.ok(r.ok, JSON.stringify(r)); return calls.slice(); };
  assert.deepEqual(await go('quick.runCommand', { command: 'Easy Ease' }), ['quick.runCommand']);
  assert.deepEqual(await go('quick.applyEffect', { matchName: 'X' }), ['context.get', 'quick.applyEffect']);
  assert.deepEqual(await go('quick.applyEffect', { matchName: 'X' }, { ctx }), ['quick.applyEffect']);
  const sh = read('app/ui/shell.js');
  assert.match(sh, /app\.ctxAt >= app\.quickShownAt && Date\.now\(\) - app\.ctxAt < 8000 && \/\^quick\\\.\/\.test\(toolId\)/); assert.match(sh, /: undefined; app\.ctxAt = 0;/);
});

test('v1.51 letters: the helper asks Windows for the keys only while the wheel is up and After Effects in front, and gives every one of them back', () => {
  const t = HK.script(6, 32, true), take = t.slice(t.indexOf('static void Taking('), t.indexOf('static void Watch(')), watch = t.slice(t.indexOf('static void Watch('), t.indexOf('static void Watch(') + 2600);
  assert.doesNotMatch(t, /SetWindowsHookEx/);
  assert.equal((take.match(/UnregisterHotKey\(/g) || []).length, (take.match(/[^n]RegisterHotKey\(/g) || []).length);
  assert.match(t, /taken && Now\(\) - beat > 1500\) \{ Process\.GetCurrentProcess\(\)\.Kill\(\)/, 'a program that hangs cannot keep the keyboard from anybody'); assert.match(t, /new Thread\(Guard\)/);
  assert.match(watch, /want = o && !mine && !veiled/); assert.match(watch, /PostThreadMessage\(home, 0x8003, UIntPtr\.Zero, IntPtr\.Zero\); Say\("OUTSIDE"\); Alpha\(w, 0\); \}\s+\}\s+PostThreadMessage\(home, 0x8003, UIntPtr\.Zero, IntPtr\.Zero\);/, 'however the wheel goes, the keys go back');
  const { EventEmitter } = require('events'), child = new EventEmitter(), got = []; child.stdout = new EventEmitter(); child.kill = () => {}; child.stdin = { write() {}, on() {}, end() {} };
  HK.start({ combo: 'ctrl+shift+space', spawn: () => child, onKey() {}, onTyped: (k) => got.push(k), platform: 'win32' }); child.stdout.emit('data', 'READY\r\nTYPED 66\r\nTYPED x\r\nTYPED 8\r\n'); assert.deepEqual(got, [66, 8]);
  assert.match(read('app/main.js'), /e\.keyCode !== 232/);
});
