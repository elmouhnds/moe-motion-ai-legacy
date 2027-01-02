'use strict';
/**
 * MOE Quick for Premiere Pro (docs/features/QUICK_PREMIERE.md): the plugin as it is installed (tools/build-premiere.js stages it), on a strict
 * stand-in for Premiere's API and a real link on this computer. Nothing here says what Premiere Pro does.
 */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
global.requestAnimationFrame = dom.window.requestAnimationFrame; global.cancelAnimationFrame = dom.window.cancelAnimationFrame;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const B = require('../tools/build-premiere'), { createPpro } = require('./mock/ppro-mock'), { createOps, edges, toLevel } = require('../premiere/uxp/ops');
const PRE = path.join(__dirname, '../premiere'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-pr-')), ROOT = B.stageAt(TMP, '9.9.9');
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));
const st = (r) => require(path.join(ROOT, r));
const C = st('core/pr/commands'), LINK = st('core/pr/link'), R = st('core/pr/run'), A = st('app/ui/actions'), Q = st('app/ui/quickPie'), QS = st('app/ui/quickSearch'), AM = st('features/quickapply/amounts'), HK = st('core/platform/hotkeyWin');
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const until = async (f, ms = 3000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('waited too long'); await wait(5); } };
/* what a test opens is closed after it, also when it failed: an open link kept the whole run from ending */
const OPEN = [], opened = (x) => { OPEN.push(x); return x; }, makeLink = LINK.createLink; LINK.createLink = (o) => opened(makeLink(o));
test.afterEach(() => { while (OPEN.length) { const x = OPEN.pop(); if (x.stop) x.stop(); else x.close(); } });
let port = 48100; const nextPort = () => port++;

/* ---------- the plugin's files ---------- */
test('the staged plugin is Premiere’s own: its bundle, its data folder, its feed, and no word of After Effects', () => {
  const m = fs.readFileSync(path.join(ROOT, 'CSXS/manifest.xml'), 'utf8');
  assert.match(m, /Host Name="PPRO" Version="\[25\.0/); assert.match(m, /ExtensionBundleId="tv\.madtomato\.moe\.quickpr"/); assert.doesNotMatch(m, /AEFT/);
  assert.match(fs.readFileSync(path.join(ROOT, 'core/platform/node.js'), 'utf8'), /APP_DIR_NAME = 'MOE Quick for Premiere'/);
  const U = st('core/updater'); assert.equal(U.PRODUCT, 'tv.madtomato.moe.quickpr'); assert.deepEqual(Object.keys(U.SUITE), [U.PRODUCT]); assert.equal(U.SERVER, require('../extension/core/updater').SERVER);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(ROOT)) if (!/CSInterface/.test(f) && /\.(js|html|jsx)$/.test(f)) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /After Effects/, f);
  assert.equal(fs.existsSync(path.join(ROOT, 'trial.json')), false);
  const W = st('app/quickLauncher'); assert.equal(W.QUICK_ID, 'tv.madtomato.moe.quickpr.window'); assert.match(W.WINDOW, /^tv\.madtomato\.moe\.quickpr\./);
  // the wheel's window is found by its title: page, helper and manifest say the same one, and it is not After Effects' Quick
  assert.match(fs.readFileSync(path.join(ROOT, 'quick.html'), 'utf8'), new RegExp(`<title>${st('core/platform/hostWin').TITLE}</title>`));
  assert.notEqual(st('core/platform/hostWin').TITLE, require('../extension/core/platform/hostWin').TITLE);
});
test('MOE Quick Link is a UXP plugin for Premiere 25.6+, with its files and a version of its own that moves when it changes', () => {
  const l = execFileSync('unzip', ['-Z1', path.join(ROOT, 'link/MOE-Quick-Link.ccx')], { encoding: 'utf8' }).split('\n');
  for (const f of ['manifest.json', 'index.html', 'index.js', 'ops.js', 'icons/panel.png', 'icons/panel@2x.png', 'icons/plugin.png']) assert.ok(l.includes(f), f);
  const m = JSON.parse(execFileSync('unzip', ['-p', path.join(ROOT, 'link/MOE-Quick-Link.ccx'), 'manifest.json'], { encoding: 'utf8' }));
  assert.equal(m.version, B.LINK.version); assert.equal(fs.readFileSync(path.join(ROOT, 'link/version.txt'), 'utf8'), B.LINK.version);
  assert.equal(B.linkSum(), B.LINK.sum, 'premiere/uxp changed: raise LINK.version in tools/build-premiere.js and put this sum'); assert.equal(m.manifestVersion, 5); assert.deepEqual(m.host, { app: 'premierepro', minVersion: '25.6.0', data: { loadEvent: 'startup' } }); assert.equal(m.hostUIContext.hideFromMenu, true);
});
test('the installer waits for Premiere, checks Premiere’s page, and gives the link to Adobe’s own installer', () => {
  const s = B.nsi(fs.readFileSync(path.join(__dirname, '../installer/moe-motion-ai.nsi'), 'utf8'));
  assert.match(s, /tasklist \/NH \/FO CSV \| find "Adobe Premiere"/); assert.match(s, /'\.exe","'\n[\s\S]{0,60}StrCpy \$4 \$3 "" 7/); assert.match(s, /\$INSTDIR\\background\.html/);
  assert.match(s, /UnifiedPluginInstallerAgent\.exe" \/install "\$INSTDIR\\link\\MOE-Quick-Link\.ccx"/); assert.doesNotMatch(s, /After Effects|AfterFX|moe\.panels|tv\.madtomato\.moe\.motion"/);
  assert.ok(s.indexOf('FileRead $4 $LinkWas') < s.indexOf('File /r "${SRC}'), 'the installed link is read before its files go'); assert.match(s, /\$\{If\} \$\{Silent\}\n {2}\$\{AndIf\} \$LinkWas == "\d+\.\d+\.\d+"\n {4}StrCpy \$R6 "0"/);
  assert.equal('"Adobe Premiere Pro.exe","1234"'.slice('"Adobe Premiere Pro.exe","1234"'.indexOf('.exe","')).slice(7, 11), '1234');
});

/* ---------- pure ---------- */
test('every command has a sound shortcut or says it has none; no slice of any wheel is empty or refuses its own selection', () => {
  for (const c of C.COMMANDS) { if (c[2]) assert.equal(C.parseKey(c[2]).text, c[2], c[0]); assert.ok(['time', 'place', 'make'].includes(c[5])); assert.ok(['', 'dissolve', 'remove', 'clear', 'enable', 'marker'].includes(c[6])); }
  const ctx = { clip: [1, 1], clips: [3, 2], audio: [0, 1], none: [0, 0], picture: [1, 0], sound: [0, 1], cut: [0, 0], keys: [1, 1], ends: [0, 1] }, more = ['picture', 'sound', 'cut', 'keys', 'ends'];
  for (const k of Object.keys(C.SETS)) { assert.equal(new Set(C.SETS[k]).size, 8);
    const c = LINK.cleanSel({ project: true, sequence: true, video: ctx[k][0], audio: ctx[k][1], link: more.includes(k), cut: k === 'cut', keys: k === 'keys' }); if (k === 'ends') c.set = k; assert.equal(C.kindOf(c), k);
    for (const r of C.SETS[k]) { const a = A.resolve(r); assert.ok(a, r); assert.equal(a.ready({ state: { get: () => ({ ctx: c }) }, services: { link: { linked: true } } }).ok, true, `${k} ${r}`); assert.ok(a.label.length <= 18, a.label); } }
  
});
test('shortcuts: what a person writes is read, and Undo, Alt+F4 and nonsense are refused', () => {
  assert.deepEqual(C.parseKey('shift + ctrl + n'), { mods: 6, vk: 78, text: 'Ctrl+Shift+N' }); assert.equal(C.parseKey('F').vk, 70); assert.equal(C.parseKey("'").vk, 0xDE); assert.equal(C.parseKey('Shift+Delete').vk, 0x2E);
  for (const b of ['', 'Ctrl+', 'Ctrl', 'Ctrl+Ctrl+K', 'K+L', 'Ctrl+Z', 'Alt+F4', 'Win+R', 'ص', 'constructor']) assert.equal(C.parseKey(b), null, b);
  assert.equal(C.keyFor('Nest...', {}), ''); assert.equal(C.keyFor('Nest...', { 'Nest...': 'ctrl+shift+n' }), 'Ctrl+Shift+N'); assert.equal(C.keyFor('Add Edit', { 'Add Edit': 'junk' }), 'Ctrl+K');
  assert.ok(Q.slotsHere(null, 'clip', {}).includes('ae:Unlink')); // Nest has no shortcut until it is given one
  for (const c of C.COMMANDS) if (c[2]) { const k = C.parseKey(c[2]); assert.ok(HK.sendable(`send ${k.mods} ${k.vk}`), c[0]); }
});
test('a transition goes on the cuts between several clips, and on the edge nearest the playhead of one', () => {
  assert.deepEqual(edges([{ id: 2, track: 0, start: 5, end: 9 }, { id: 1, track: 0, start: 0, end: 5 }, { id: 3, track: 1, start: 0, end: 4 }], 3.5).map((e) => [e.id, e.atStart]), [[2, true], [3, false]]);
});

test('every command, number, effect and transition the wheel offers has its moving picture', () => {
  const PR = st('app/ui/prPictures'), L = st('app/ui/quickPictures'), K = st('app/ui/quickLooks');
  const refs = C.COMMANDS.map((c) => `ae:${c[0]}`).concat(Object.keys(C.VALUES).map((v) => `val:${v}`), C.EFFECTS.map(([n]) => `fx:|${n}`), C.TRANSITIONS.map((n) => `tr:|${n}`));
  const pen = () => { let n = 0; const c = new Proxy({}, { get: (t, k) => (k === 'fill' || k === 'fillRect' || k === 'stroke' || k === 'fillText' ? () => { n++; } : noop), set: () => true }); return { A: '#a', T: '#t', G: '#g', O: '#o', Y: '#y', B: '#b', c, box: () => { n++; }, rect: () => { n++; }, line: () => { n++; }, dot: () => { n++; }, arrow: () => { n++; }, text: () => { n++; }, get n() { return n; } }; };
  for (const r of refs) { assert.ok(K.demoOf(A.resolve(r)), r); if (r.startsWith('fx:')) assert.ok(PR.of(r) || L.FX.has(r.slice(4)), `${r}: only its family's picture`); const f = PR.of(r); if (f) for (const t of [0, 0.3, 0.5, 0.8, 1]) { const d = pen(); f(d, t); assert.ok(d.n > 0, `${r} at ${t}`); } }
});

/* ---------- Premiere's side ---------- */
const ops = (o) => { const M = createPpro(o); return [M, createOps(M.api)]; };
test('numbers: one undo step, read back; a keyframed clip is left alone; an unknown volume scale changes nothing', async () => {
  let [M, O] = ops({ video: [{}, {}, {}], audio: [{}] });
  M.state.clips[1].comps[1].params[1].keyed = true;
  assert.deepEqual(await O.run('value', { prop: 'scale', value: 140 }), { done: 2, skipped: 1, undo: 1 });
  assert.deepEqual(M.state.clips.slice(0, 3).map((c) => c.comps[1].params[1].v), [140, 100, 140]); assert.deepEqual(M.undo, ['MOE Quick: Scale']);
  await O.run('value', { prop: 'opacity', value: 0 }); assert.equal(M.state.clips[0].comps[0].params[0].v, 0);
  await O.run('value', { prop: 'volume', value: 0 }); assert.ok(Math.abs(M.state.clips[3].comps[0].params[1].v - 0.17783) < 1e-4); assert.equal(toLevel(15), 1);
  [M, O] = ops({ audio: [{}], level: -12 }); await assert.rejects(O.run('value', { prop: 'volume', value: 3 }), { code: 'UNREAD' }); assert.equal(M.undo.length, 0);
  [M, O] = ops({ video: [{}] }); M.quirks.wrongRead = true; await assert.rejects(O.run('value', { prop: 'scale', value: 50 }), { code: 'NOT_READ_BACK' });
  for (const a of [{ prop: 'constructor', value: 1 }, { prop: 'scale', value: 'x' }, { prop: 'scale', value: NaN }]) await assert.rejects(O.run('value', a), { code: 'BAD_ARGS' });
});
test('an effect: by its name, on every video clip, in one step; with a number, two steps and said so', async () => {
  let [M, O] = ops({ video: [{}, {}], audio: [{}] });
  assert.deepEqual(await O.run('effect', { matchName: '', name: 'gaussian blur', params: ['Blurriness'], value: 40 }), { done: 2, skipped: 0, undo: 2 });
  for (const c of M.state.clips.filter((x) => x.kind === 'video')) { assert.equal(c.comps[2].mn, 'AE.ADBE Gaussian Blur 2'); assert.equal(c.comps[2].params[0].v, 40); }
  assert.deepEqual(await O.run('effect', { matchName: 'AE.ADBE Lumetri', name: 'Lumetri Color', params: [], value: null }), { done: 2, skipped: 0, undo: 1 });
  assert.equal((await O.run('effect', { matchName: '', name: 'Mosaic', params: ['Gone'], value: 4 })).missing, true);
  await assert.rejects(O.run('effect', { matchName: '', name: 'Nothing' }), { code: 'NO_EFFECT' });
  [M, O] = ops({ video: [{}] }); M.quirks.noAppend = true; await assert.rejects(O.run('effect', { matchName: '', name: 'Crop' }), { code: 'NOT_READ_BACK' });
  [M, O] = ops({ video: [{}] }); M.quirks.refuse = true; await assert.rejects(O.run('effect', { matchName: '', name: 'Crop' }), { code: 'REFUSED' }); assert.equal(M.undo.length, 0);
});
test('transitions, enable, delete, ripple and marker: each one undo step, read back', async () => {
  let [M, O] = ops({ video: [{ start: 0, end: 5 }, { start: 5, end: 9 }], audio: [{}], playhead: 2 });
  assert.deepEqual(await O.run('transition', { name: 'Cross Dissolve' }), { done: 1, skipped: 0, undo: 1, confirmed: true });
  assert.deepEqual(M.state.clips[1].trans, [['AE.ADBE Cross Dissolve New', true]]); assert.deepEqual(M.state.clips[0].trans, []);
  await assert.rejects(O.run('transition', { name: 'Zoom Boom' }), { code: 'NO_TRANSITION' });
  assert.equal((await O.run('enable')).enabled, false); assert.ok(M.state.clips.every((c) => c.disabled)); assert.equal((await O.run('enable')).enabled, true);
  M.state.clips[0].disabled = true; assert.equal((await O.run('enable')).enabled, false);
  await O.run('marker'); assert.equal(M.state.markers[0].at.seconds, 2); assert.equal(M.state.markers[0].n, '');
  assert.equal((await O.run('remove', { ripple: true })).confirmed, true); assert.equal(M.state.clips.length, 0); assert.equal(M.state.ripple, true);
  assert.equal(M.undo.length, 6);
});
test('1.44 a transition with its length in frames: at the rate of the sequence, in one step, and a shorter one Premiere made is said', async () => {
  const two = [{ start: 0, end: 5 }, { start: 5, end: 9 }];
  for (const [fps, want] of [[25, 0.48], [24000 / 1001, 0.5005]]) { const [M, O] = ops({ video: two, fps }); assert.deepEqual(await O.run('transition', { name: 'Cross Dissolve', frames: 12 }), { done: 1, skipped: 0, undo: 1, confirmed: true }); assert.ok(Math.abs(M.state.clips[1].trans[0][2] - want) < 1e-6); }
  let [M, O] = ops({ video: two }); M.quirks.shortTransition = 0.2; assert.deepEqual((await O.run('transition', { name: 'Cross Dissolve', frames: 60 })).made, [5]);
  for (const frames of [0, -4, 2.5, NaN, '12', 1e6]) { [M, O] = ops({ video: two }); await assert.rejects(O.run('transition', { name: 'Cross Dissolve', frames }), { code: 'BAD_ARGS' }); assert.equal(M.undo.length, 0); }
});
test('1.44 the slice of a transition is pulled for its length, any transition by its own name; a click keeps Premiere’s own length', async (t) => {
  const p = nextPort(), M = createPpro({ video: [{ start: 0, end: 4 }, { start: 4, end: 8 }] }), x = plugin({ p, es: {} }); let c = null; t.after(() => { if (c) c.stop(); x.stop(); }); const s = AM.of(A.resolve('ae:Cross Dissolve')), last = () => { const l = M.state.clips[1].trans; return l[l.length - 1]; };
  assert.equal(AM.of({ ref: 'ae:Constant Power' }), null, 'Adobe gives no length for sound'); assert.equal(AM.pulled(s, -50), 2); assert.equal(AM.show(s, 12), '12 frames'); assert.equal(AM.of(A.resolve('ae:Cross Dissolve')), s);
  R.es.ready = false; assert.equal((await QS.runAmount(x.app, s, 'Cross Dissolve', 12)).code, 'NO_LINK', 'never the shortcut: it would make another length');
  await x.app.reconnect(); c = companion(M, p); await until(() => x.services.link.linked); await QS.catalogOf(x.app).get();
  let r = await QS.runAmount(x.app, s, 'Cross Dissolve', 12); assert.deepEqual([r.on, r.undo, last()], ['on 1 clip', true, ['AE.ADBE Cross Dissolve New', true, 0.48]]); assert.match(x.app.state.get().toast, /^Cross Dissolve 12 frames: on 1 clip/);
  await QS.runAmount(x.app, AM.of(A.resolve('tr:ADBE Wipe|Wipe')), 'Wipe', 25); assert.deepEqual(last(), ['ADBE Wipe', true, 1]);
  await R.run(x.app, 'ae:Cross Dissolve', 'Cross Dissolve'); assert.equal(last().length, 2);
  for (const q of ['dissolve 30', 'انتقال ٣٠']) { const n = QS.numbers(x.app, q)[0]; assert.deepEqual([n.ref, n.amount, n.tag], ['ae:Cross Dissolve', 30, 'Length'], q); }
  assert.equal(QS.numbers(x.app, 'dissolve 0')[0].amount, 2); assert.equal(QS.numbers(x.app, 'blur 40')[0].name, 'Gaussian Blur');
  M.quirks.shortTransition = 0.4; r = await QS.runAmount(x.app, s, 'Cross Dissolve', 60); assert.equal(r.on, 'on 1 clip · Premiere Pro made it 10 frames');
});
test('nothing to work on is said in words, and an op that does not exist is refused', async () => {
  await assert.rejects(ops({ project: false })[1].run('marker'), { code: 'NO_PROJECT' }); await assert.rejects(ops({ sequence: false })[1].run('enable'), { code: 'NO_SEQUENCE' });
  await assert.rejects(ops({ video: [] })[1].run('effect', { name: 'Crop' }), { code: 'NOTHING' }); await assert.rejects(ops({ video: [{}] })[1].run('value', { prop: 'volume', value: 1 }), { code: 'NOTHING' });
  assert.deepEqual(await ops({ sequence: false })[1].run('read'), { project: true, sequence: false, video: 0, audio: 0 });
  await assert.rejects(ops({})[1].run('__proto__'), { code: 'UNKNOWN_OP' });
});

/* ---------- the link, for real: sockets on this computer ---------- */
/** MOE Quick Link's own index.js, with a browser's WebSocket. */
function companion(M, p) {
  const vm = require('vm'), src = fs.readFileSync(path.join(__dirname, '../premiere/uxp/index.js'), 'utf8').replace(':47653', `:${p}`), socks = [];
  class WS extends WebSocket { constructor(u) { super(u); socks.push(this); } }
  const timers = new Set(); let dead = false;
  vm.runInNewContext(src, { require: (n) => (n === 'premierepro' ? M.api : n === 'uxp' ? { host: { version: '26.0.0' } } : { createOps }), document: { getElementById: () => ({}) }, WebSocket: WS, console,
    setTimeout: (f, ms) => { if (dead) return 0; const t = setTimeout(f, ms); timers.add(t); return t; }, clearTimeout });
  return opened({ drop: () => socks[socks.length - 1].close(), stop: () => { dead = true; timers.forEach(clearTimeout); socks.forEach((s) => s.close()); } });
}
const token = 'a'.repeat(48);
test('the link: Quick Home listens, the wheel speaks through it, the selection arrives by itself', async () => {
  const p = nextPort(), M = createPpro({ video: [{}, {}], audio: [{}] }), sels = [];
  const home = LINK.createLink({ token, port: p }), wheel = LINK.createLink({ token, port: p, onSel: (s) => sels.push(s) });
  await home.join(); await wheel.join(); assert.equal(home.role, 'hub'); assert.equal(wheel.role, 'page');
  await assert.rejects(wheel.call('read'), { code: 'NO_LINK' });
  const c = companion(M, p); await until(() => wheel.linked && home.sel);
  assert.equal(home.version, '26.0.0'); assert.equal(C.kindOf(home.sel), 'clips');
  M.select([1]); M.api.EventManager.on.sel(); await until(() => C.kindOf(wheel.sel) === 'picture');
  // many at once: Premiere is asked one at a time
  const all = await Promise.all([wheel.call('value', { prop: 'scale', value: 120 }), home.call('value', { prop: 'opacity', value: 50 }), wheel.call('effect', { name: 'Crop' }), wheel.call('read')]);
  assert.equal(all[3].video, 1); assert.equal(M.undo.length, 3);
  await assert.rejects(wheel.call('effect', { name: 'Nope' }), { code: 'NO_EFFECT' }); await assert.rejects(wheel.call('eval', {}), { code: 'UNKNOWN_OP' });
  c.drop(); await until(() => !wheel.linked); await until(() => wheel.linked); // it comes back by itself
  home.stop(); await until(() => wheel.role === 'hub'); await until(() => wheel.linked, 6000); // Quick Home was closed: the wheel listens instead
  assert.equal((await wheel.call('read')).video, 1); c.stop(); wheel.stop();
});
test('the link refuses web pages, a wrong token and a flood; a big list crosses it whole', async () => {
  const p = nextPort(), big = Array.from({ length: 3000 }, (_, i) => [`AE.Maker Effect ${i}`, `تأثير ${i}`, []]), M = createPpro({ effects: big, video: [{}] }), home = LINK.createLink({ token, port: p }); await home.join();
  const tryWs = (h, q = '') => new Promise((ok) => { const r = http.request({ host: '127.0.0.1', port: p, path: `/moe-quick${q}`, headers: Object.assign({ Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'x' }, h) }); r.on('response', (x) => { x.resume(); ok(x.statusCode); }); r.on('upgrade', (x, s) => { s.destroy(); ok(101); }); r.on('error', () => ok('error')); r.end(); });
  assert.equal(await tryWs({ Origin: 'https://evil.example' }), 403); assert.equal(await tryWs({}, '?page=wrong'), 403); assert.equal(await tryWs({}, `?page=${token}`), 101);
  const c = companion(M, p); await until(() => home.linked); const wheel = LINK.createLink({ token, port: p }); await wheel.join();
  const l = await wheel.call('lists'); assert.equal(l.effects.length, 3000); assert.equal(l.effects[2999].n, 'تأثير 2999');
  c.stop(); wheel.stop(); home.stop();
});
test('Premiere that does not answer is said, and the next request still goes', async () => {
  const p = nextPort(), home = LINK.createLink({ token, port: p, wait: 80 }); await home.join();
  const s = opened(new WebSocket(`ws://127.0.0.1:${p}/moe-quick`)); let n = 0; s.onopen = () => s.send(JSON.stringify({ type: 'hello', version: '26' })); s.onmessage = (e) => { if (n++) s.send(JSON.stringify({ id: JSON.parse(e.data).id, ok: true, data: 7 })); };
  await until(() => home.linked); await assert.rejects(home.call('read'), { code: 'SLOW' }); assert.equal(await home.call('read'), 7); s.close(); home.stop();
});

/* ---------- the whole plugin: pages, link and Premiere's stand-in ---------- */
/** ExtendScript's side: the shipped .jsx on objects of the documented shape. */
function extendScript(o = {}) {
  const vm = require('vm'), log = []; const coll = (l) => Object.assign(l.slice(), { numItems: l.length });
  const param = (n, v, keyed) => ({ displayName: n, v, isTimeVarying: () => !!keyed, getValue() { return this.v; }, setValue(x, ui) { log.push([n, x, ui]); this.v = x; } });
  const at = (s) => ({ seconds: s }), sel = (o.sel || []).map((k) => ({ mediaType: k, start: at((o.span || [0, 4])[0]), end: at((o.span || [0, 4])[1]), components: coll(k === 'Video' ? [{ matchName: 'AE.ADBE Opacity', displayName: 'Opacity', properties: coll([param('Opacity', 100)]) }, { matchName: 'AE.ADBE Motion', displayName: 'Motion', properties: coll([param('Scale', 100, o.keyed)]) }] : [{ matchName: '', displayName: 'Volume', properties: coll([param('Level', 0.1778)]) }]) }));
  const bound = [], events = [], ctx = vm.createContext(Object.assign({ app: Object.assign({ project: { activeSequence: o.none ? null : { getSelection: () => sel, getPlayerPosition: () => at(o.at === undefined ? 1 : o.at), videoTracks: Object.assign([{ get clips() { return coll(o.clips || []); } }], { numTracks: 1 }), audioTracks: Object.assign([], { numTracks: 0 }) } } }, o.bind ? { bind: (n, f) => bound.push([n, f]) } : {}) }, o.bind ? { ExternalObject: function (n) { if (n !== 'lib:PlugPlugExternalObject') throw new Error(n); }, CSXSEvent: function () { this.dispatch = () => events.push(this); } } : {})); ctx.$ = { global: {}, evalFile: (f) => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx) };
  return { log, sel, bound, events, evalScript: (s, cb) => setTimeout(() => { let r; try { r = vm.runInContext(s, ctx); } catch (e) { r = 'EvalScript error.'; } cb(String(r)); }, 1) };
}
global.CSEvent = function CSEvent(type) { this.type = type; };
function plugin({ mode = 'panel', es = {}, p = nextPort(), bus = {} } = {}) {
  const N = st('core/platform/node'), plat = { fs: N.createFs(fs.mkdtempSync(path.join(TMP, 'data-'))), info: { platform: 'test' }, http: {}, system: null };
  const services = st('core/services').createServices({ platform: plat, rootPath: ROOT });
  services.link = LINK.createLink({ token, port: p, onChange: (l) => services.onLink && services.onLink(l), onSel: (x) => services.onSel && services.onSel(x) });
  const host = extendScript(es), cs = { evalScript: host.evalScript, getHostEnvironment: () => ({ appVersion: '25.6.0' }), getExtensionID: () => `tv.madtomato.moe.quickpr.${mode === 'quick' ? 'window' : 'panel'}`,
    addEventListener: (t, f) => { (bus[t] = bus[t] || []).push(f); }, dispatchEvent: (e) => { (bus[e.type] || []).forEach((f) => setTimeout(() => f(e), 0)); } };
  const mount = document.createElement('div'); document.body.appendChild(mount);
  const app = st('app/ui/shell').createApp(mount, services, { cs, mode, panel: 'quick' });
  return { app, services, host, mount, bus, p, stop: () => { services.link.stop(); mount.remove(); } };
}
test('without the link: the selection and the clips’ numbers go through ExtendScript, an effect says what to open', async () => {
  const x = plugin({ mode: 'quick', es: { sel: ['Video', 'Audio', 'Video'] } }); R.es.ready = false;
  await x.app.reconnect(); assert.equal(C.kindOf(x.app.state.get().ctx), 'clips'); assert.equal(x.app.state.get().ctx.layers.length, 3);
  const r = await R.run(x.app, 'val:opacity', 'Opacity 40 %', 40); assert.equal(r.on, 'on 2 clips · 2 undo steps'); assert.deepEqual(x.host.log, [['Opacity', 40, 0], ['Opacity', 40, 1]]);
  await R.run(x.app, 'val:volume', 'Volume', 0); assert.ok(Math.abs(x.host.sel[1].components[0].properties[0].v - 0.17783) < 1e-4);
  const e = await R.run(x.app, 'fx:|Gaussian Blur', 'Gaussian Blur'); assert.equal(e.code, 'NO_LINK'); assert.match(e.error, /Close it and open it again/);
  assert.equal(x.services.executor.running, false); x.stop();
  const y = plugin({ mode: 'quick', es: { sel: ['Video'], keyed: true } }); R.es.ready = false; assert.match((await R.run(y.app, 'val:scale', 'Scale', 50)).error, /has keyframes/); y.stop();
  const z = plugin({ mode: 'quick', es: { none: true } }); R.es.ready = false; await z.app.reconnect(); assert.equal(z.app.state.get().ctx.comp, null); assert.equal(A.resolve('ae:Add Edit').ready(z.app).hint, 'open a sequence'); z.stop();
});
test('a command with no API presses Premiere’s own shortcut through the page that holds the helper, and says what is known', async () => {
  const bus = {}, p = nextPort(), home = plugin({ bus, p }), wheel = plugin({ mode: 'quick', bus, p, es: { sel: ['Video'] } }), sent = []; let answer = '';
  const QL = st('app/quickLauncher'); (bus[QL.WINDOW] = bus[QL.WINDOW] || []).push((e) => { sent.push(e.data); setTimeout(() => home.app.quickSent(answer), 5); });
  let r = await R.run(wheel.app, 'ae:Add Edit', 'Cut Here'); assert.deepEqual(sent, ['send 2 75']); assert.equal(wheel.app.quickPicked.on, 'Ctrl K pressed in Premiere Pro'); assert.equal(wheel.app.quickPicked.undo, false);
  await wait(20); answer = 'front'; r = await R.run(wheel.app, 'ae:Snap', 'Snap'); assert.match(r.error, /not in front/); assert.equal(wheel.app.state.get().toastKind, 'err');
  r = await R.run(wheel.app, 'ae:Nest...', 'Nest'); assert.equal(r.code, 'NO_KEY'); assert.equal(sent.length, 2);
  wheel.services.store.set('pr-keys', { 'Nest...': 'Ctrl+Shift+N' }); await wait(20); answer = ''; await R.run(wheel.app, 'ae:Nest...', 'Nest'); assert.equal(sent[2], 'send 6 78'); assert.equal(wheel.app.quickPicked, null); // its own window opened: no card over it
  assert.equal((await R.run(home.app, 'ae:Snap', 'Snap')).code, 'FROM_WHEEL'); home.stop(); wheel.stop();
});
test('1.39 Cut Here: the clips are counted, so it says it cut only when it did, presses once more when Premiere missed it, and says why when nothing can be cut', async () => {
  const at = (s) => ({ seconds: s }), clip = (a, b) => ({ start: at(a), end: at(b) }), QL = st('app/quickLauncher');
  const go = async (es, miss) => {
    R.es.ready = false; const bus = {}, p = nextPort(), home = plugin({ bus, p }), o = Object.assign({ clips: [clip(0, 4)], sel: ['Video'] }, es), wheel = plugin({ mode: 'quick', bus, p, es: o }), sent = [];
    (bus[QL.WINDOW] = bus[QL.WINDOW] || []).push((e) => { sent.push(e.data); if (sent.length > miss) o.clips = o.clips.concat(clip(9, 10)); setTimeout(() => home.app.quickSent(''), 2); });
    await R.count(wheel.app); const first = wheel.app.prClips, r = await R.run(wheel.app, 'ae:Add Edit', 'Cut Here'); await R.count(wheel.app); const next = await R.run(wheel.app, 'ae:Add Edit', 'Cut Here');
    home.stop(); wheel.stop(); return { first, r, next, sent, card: wheel.app.quickPicked };
  };
  let x = await go({}, 0); assert.equal(x.first, 1); assert.deepEqual([x.r.on, x.r.undo, x.next.on, x.sent.length], ['at the playhead', true, 'at the playhead', 2], 'the second cut is a cut too');
  x = await go({}, 1); assert.equal(x.r.on, 'at the playhead'); assert.deepEqual(x.sent.slice(0, 2), ['send 2 75', 'send 2 75'], 'Premiere missed the first');
  x = await go({}, 99); assert.equal(x.r.code, 'NOT_CUT'); assert.match(x.r.error, /did not cut\. Click the timeline/);
  x = await go({ at: 7 }, 99); assert.match(x.r.error, /playhead is not inside a clip/); assert.equal(x.sent.length, 2, 'not pressed again for nothing');
  x = await go({ clips: [clip(0, 4), clip(4, 9)], at: 7 }, 99); assert.match(x.r.error, /not inside the selected clip/);
});
test('1.39 a slice refused on an old selection is asked again when it is picked', async () => {
  const x = plugin({ mode: 'quick' }), P = st('app/ui/pie'); let ran = 0; x.app.applyAppearance(); x.app.state.set({ ctx: LINK.cleanSel({ sequence: false }) }); x.app.showQuick(); assert.ok(document.querySelector('.pie-ov:not(.gone) .pie-slot').classList.contains('blocked'));
  const key = (k) => document.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true })); key('1'); assert.ok(P.isOpen(), 'still nothing open: refused, and the wheel stays');
  x.app.quickHide = () => { ran++; return new Promise(() => {}); }; x.app.state.get().ctx = LINK.cleanSel({ sequence: true, video: 1 }); key('1'); assert.equal(P.isOpen(), false); assert.equal(ran > 0, true); P.close(); x.stop();
});
test('with the link: the wheel’s run is one Ctrl+Z in Premiere, and its list is Premiere’s own', async () => {
  const p = nextPort(), M = createPpro({ video: [{ start: 0, end: 4 }, { start: 4, end: 8 }] }), x = plugin({ p, es: {} }); await x.app.reconnect(); const c = companion(M, p); await until(() => x.services.link.linked && (x.app.state.get().ctx || { layers: [] }).layers.length === 2);
  await QS.catalogOf(x.app).get(); assert.ok(QS.results(x.app, 'crop').some((i) => i.ref === 'fx:PR.ADBE Crop|Crop')); assert.ok(QS.results(x.app, 'push').some((i) => i.ref === 'tr:AE.ADBE Impact Push|Impact Push'));
  assert.ok(x.services.store.get('pr-list').effects.length); // kept for the next time
  let r = await R.run(x.app, 'ae:Cross Dissolve', 'Cross Dissolve'); assert.equal(r.on, 'on 1 clip'); assert.equal(r.undo, true); r = await R.run(x.app, 'ae:Enable', 'Enable'); assert.equal(r.on, 'disabled on 2 clips');
  const n = QS.numbers(x.app, 'blur 40')[0]; assert.equal(n.name, 'Gaussian Blur'); await n.run(); assert.equal(M.state.clips[0].comps[2].params[0].v, 40); assert.match(x.app.quickPicked.on, /2 undo steps/);
  await QS.runAmount(x.app, AM.of({ ref: 'val:scale' }), 'Scale', 130); assert.equal(M.state.clips[1].comps[1].params[1].v, 130);
  r = await R.run(x.app, 'ae:Ripple Delete', 'Ripple Delete'); assert.equal(M.state.clips.length, 0); assert.equal(r.undo, true); c.stop(); x.stop();
});
test('the search: English, Arabic, one slip of the finger, and numbers in any order', async () => {
  const x = plugin({}), first = (q) => (QS.results(x.app, q)[0] || {}).name;
  assert.equal(first('gaussian'), 'Gaussian Blur'); assert.equal(first('قص'), 'Add Edit'); assert.equal(first('سرعة'), 'Speed/Duration'); assert.equal(first('انتقال'), 'Cross Dissolve'); assert.equal(first('ماركر'), 'Add Marker'); assert.equal(first('lumetir'), 'Lumetri Color'); assert.equal(first('الوان'), 'Lumetri Color');
  const n = (q) => { const r = QS.numbers(x.app, q)[0]; return r && [r.ref, r.amount]; };
  assert.deepEqual(n('opacity 50'), ['val:opacity', 50]); assert.deepEqual(n('شفافية ٥٠'), ['val:opacity', 50]); assert.deepEqual(n('حجم 120'), ['val:scale', 120]); assert.deepEqual(n('volume -6'), ['val:volume', -6]); assert.deepEqual(n('opacity 900'), ['val:opacity', 100]); assert.equal(n('blur 40')[0], 'fx:|Gaussian Blur');
  const l = QS.aeItems(x.app); assert.equal(new Set(l.map((i) => i.id)).size, l.length); l.forEach((i) => assert.ok(A.resolve(i.ref), i.ref)); assert.equal(QS.lately(x.app).length, 5); assert.equal(first('zoom'), 'Zoom Cut'); assert.equal(first('beat'), 'Beat Hit'); assert.equal(first('موسيقى'), 'Duck Music'); assert.equal(first('هزة'), 'Impact Shake'); assert.equal(first('final'), 'Final Check'); x.stop();
});
test('1.34 one thing to open: no panel in Premiere’s menu, and the page that holds the shortcut starts itself, unseen', () => {
  const m = fs.readFileSync(path.join(ROOT, 'CSXS/manifest.xml'), 'utf8'), W = st('core/platform/hostWin'), QL = st('app/quickLauncher'); assert.deepEqual([...m.matchAll(/<Menu>([^<]*)</g)].map((x) => x[1]), ['MOE Quick for Premiere']);
  const back = m.slice(m.indexOf('<Extension Id="tv.madtomato.moe.quickpr.background">'), m.indexOf('<Extension Id="tv.madtomato.moe.quickpr.window">')); assert.match(back, /<AutoVisible>false</); assert.match(back, /<Type>Custom</); assert.match(back, /<StartOn>\s*<Event>com\.adobe\.csxs\.events\.ApplicationActivate</); assert.doesNotMatch(back, /<Menu>/);
  assert.equal(QL.PANEL_ID, 'tv.madtomato.moe.quickpr.background'); assert.ok(fs.existsSync(path.join(ROOT, 'background.html'))); assert.ok(!fs.existsSync(path.join(ROOT, 'panel-quick.html')));
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(path.join(ROOT, 'core/pr')).concat(walk(path.join(PRE, 'overlay/app')), walk(path.join(PRE, 'uxp')))) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /Quick Home|UXP Plugins ›/, f);
  // the shortcut: its own, taken from no other program, and none that Adobe lists for Premiere
  assert.equal(W.COMBOS[0], 'alt+q'); assert.ok(!W.COMBOS.includes('ctrl+shift+space') && !W.COMBOS.includes('ctrl+alt+q')); const t = HK.script(1, 0x51, true); assert.match(t, /seenRival = !\(n == "Adobe Premiere Pro"/); assert.match(t, /Run\(1, 81\)/);
  assert.match(require('../extension/core/platform/hotkeyWin').script(6, 32, true), /seenRival = n == "Adobe Premiere Pro"/, 'After Effects’ stays as it was');
});
test('1.34 the page nobody sees draws nothing and runs no script in Premiere; a shortcut of 1.33 becomes the new one', async () => {
  const x = plugin(); let ran = 0; const ev = x.app.env.cs.evalScript; x.app.env.cs.evalScript = (...a) => { ran++; ev(...a); }; await x.app.reconnect(); x.app.render(); assert.equal(x.mount.textContent, ''); assert.equal(ran, 0); assert.equal(x.services.link.role, 'hub'); x.stop();
  const N = st('core/platform/node'), dir = fs.mkdtempSync(path.join(TMP, 'old-')), plat = { fs: N.createFs(dir), info: { platform: 'test' }, http: {}, system: null }, S = st('core/services').createServices({ platform: plat, rootPath: ROOT });
  S.settings.update({ ui: { pie: { globalKey: 'ctrl+shift+space', look: 'halo' } } }); st('app/ui/shell').createApp(document.createElement('div'), S, { cs: { addEventListener() {} }, mode: 'panel' }); assert.equal(S.settings.get().ui.pie.globalKey, 'alt+q'); assert.equal(S.settings.get().ui.pie.look, 'halo'); S.link.stop();
});
test('1.34 without the link Premiere itself says the selection changed, once per change, and the waiting wheel follows', async () => {
  const bus = {}, x = plugin({ mode: 'quick', bus, es: { sel: ['Audio'], bind: true } }); R.es.ready = false; await x.app.reconnect(); await until(() => x.host.bound.length === 1); assert.equal(x.host.bound[0][0], 'onActiveSequenceSelectionChanged');
  await R.es(x.app, 'follow'); assert.equal(x.host.bound.length, 1, 'asked once'); x.host.sel.splice(0, 1); x.host.sel.push({ mediaType: 'Video' }, { mediaType: 'Video' }); x.host.bound[0][1](); assert.equal(x.host.events.length, 1);
  bus['tv.madtomato.moe.quickpr.sel'].forEach((f) => f({ data: x.host.events[0].data })); assert.equal(C.kindOf(x.app.state.get().ctx), 'clips'); bus['tv.madtomato.moe.quickpr.sel'].forEach((f) => f({ data: JSON.parse(x.host.events[0].data) })); assert.equal(C.kindOf(x.app.state.get().ctx), 'clips');
  bus['tv.madtomato.moe.quickpr.sel'].forEach((f) => f({ data: 'nonsense' })); assert.equal(C.kindOf(x.app.state.get().ctx), 'clips'); x.stop();
});
test('1.34 the settings are on the wheel, with Premiere’s shortcuts in About', () => {
  const x = plugin({ mode: 'quick' }), S = st('app/ui/quickSettings'), $ = (s) => document.querySelector(`.qs ${s}`); x.app.applyAppearance(); S.open(x.app, 'about'); for (const t of ['open', 'look', 'slices', 'about']) { document.querySelector(`[data-key="qs-tab-${t}"]`).click(); x.app.render(); S.draw(x.app); assert.ok($('.qs-b').textContent.length > 10, t); if (t === 'open') assert.match($('.qs-b').textContent, /AltQ/); }
  $('[data-key="qs-i-keys"]').click(); S.draw(x.app); const put = (v) => { const i = $('[data-fk="prk-Nest..."]'); i.value = v; i.dispatchEvent(new dom.window.Event('change')); S.draw(x.app); };
  put('ctrl+shift+n'); assert.deepEqual(x.services.store.get('pr-keys'), { 'Nest...': 'Ctrl+Shift+N' }); assert.ok(Q.slotsHere(x.app, 'clip', {}).includes('ae:Nest...')); put('ctrl+z'); assert.deepEqual(x.services.store.get('pr-keys'), { 'Nest...': 'Ctrl+Shift+N' }); S.drop(x.app); x.stop();
});
test('1.45 a press that gives up never takes the answer of the next one, and a link that closes before it answers is not waited for', async () => {
  const K = st('core/pr/keys'), app = { env: { cs: {} }, quickTell: () => true }; K.hold(app); const a = K.press(app, { mods: 2, vk: 75 }, 40); await wait(10); const b = K.press(app, { mods: 2, vk: 67 }, 2000); assert.match(await a, /could not press it/); app.quickSent('');
  assert.equal(await Promise.race([b, wait(500).then(() => 'nothing')]), '');
  const p = nextPort(), s = opened(require('http').createServer()); s.on('upgrade', (q, sock) => { sock.end('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); }); await new Promise((ok) => s.listen(p, '127.0.0.1', ok));
  const L = LINK.createLink({ token: 't', port: p }); await assert.rejects(Promise.race([L.join(), wait(1000).then(() => 'nothing')]), { code: 'LINK_LOST' }); L.stop(); s.close();
});
test('without the link the wheel reads the selection each time it opens, and follows it', async () => {
  const x = plugin({ mode: 'quick', es: { sel: ['Audio'] } }), P = st('app/ui/pie'); R.es.ready = false; x.app.applyAppearance(); x.app.state.set({ ctx: LINK.cleanSel({ sequence: true, video: 1 }) }); x.app.showQuick();
  const names = () => [...document.querySelectorAll('.pie-ov:not(.gone) .pie-l')].map((e) => e.textContent).join(); assert.match(names(), /Scale/); await until(() => /Audio Gain/.test(names())); P.close(); x.stop();
});
test('the helper is told a shortcut only in its own words, and its answer comes back', () => {
  const EV = require('events'), out = [], said = [], child = Object.assign(new EV(), { stdout: new EV(), stderr: new EV(), stdin: { write: (l) => { if (/\/\/MOE-END/.test(l)) return; out.push(l); }, on() {} }, kill() {} });
  const hk = HK.start({ combo: 'ctrl+shift+space', spawn: () => child, platform: 'win32', onKey() {}, onState() {}, onSent: (w) => said.push(w) }); child.stdout.emit('data', 'READY\r\n');
  assert.equal(hk.tell('send 2 75'), true); for (const b of ['send 9 75', 'send 2 999', 'send 2 75; calc', 'run x']) assert.equal(hk.tell(b), false, b); assert.deepEqual(out, ['send 2 75\r\n']);
  child.stdout.emit('data', 'SENT\r\nUNSENT front\r\nUNSENT keys\r\n'); assert.deepEqual(said, ['', 'front', 'keys']); hk.stop();
});
test('the wheel’s window: opens on the first call with the right eight, and its answer card speaks of clips', async () => {
  const x = plugin({ mode: 'quick' }), P = st('app/ui/pie'); x.app.applyAppearance(); x.app.state.set({ ctx: LINK.cleanSel({ sequence: true, audio: 1 }) }); x.app.showQuick();
  assert.ok(P.isOpen()); assert.deepEqual([...document.querySelectorAll('.pie-l')].map((e) => e.textContent), C.SETS.audio.map((r) => A.resolve(r).label));
  assert.doesNotMatch(document.body.textContent, /layer|After Effects/i); P.close(); x.stop();
});

/* ---------- 1.52: the eight of each state, a click elsewhere, the smooth edge (docs/features/QUICK_CASES.md, QUICK_EDGE.md) ---------- */
test('1.52 every state of Premiere’s wheel has its list: its own eight first, nothing twice, every tool real and possible there', () => {
  const S = st('app/ui/quickCases'); assert.deepEqual(S.CASES.map((c) => c[0]).sort(), ['clip', 'clips', 'cut', 'keys', 'none', 'picture', 'sound']);
  const on = { clip: [1, 1], clips: [3, 2], none: [0, 0], picture: [1, 0], sound: [0, 1], cut: [0, 0], keys: [1, 1] }, no = [];
  for (const [k, , ic] of S.CASES) {
    assert.ok(S.LISTS[k].length >= 20, `${k}: ${S.LISTS[k].length}`); assert.ok(st('app/ui/dom').icon(ic).innerHTML, ic);
    const l = S.listOf(k, Q.slotsForKind(k, {})); assert.deepEqual(l.slice(0, 8), Q.slotsForKind(k, {})); assert.equal(new Set(l).size, l.length, k);
    const said = l.map((r) => { const a = A.resolve(r); assert.ok(a && a.icon, `${k}: ${r}`); return a.label; }); assert.equal(new Set(said).size, said.length, `${k}: two tools share a name`);
    const ctx = Object.assign(LINK.cleanSel({ project: true, sequence: true, video: on[k][0], audio: on[k][1] }), { smart: true, cut: k === 'cut', keys: k === 'keys' });
    assert.equal(Q.kindHere(null, ctx), k); for (const r of l) { const g = A.resolve(r).ready({ state: { get: () => ({ ctx }) }, services: { link: { linked: true } } }); if (!g.ok) no.push(`${k}: ${r}: ${g.hint}`); }
  }
  assert.deepEqual(no, [], 'a tool its own state refuses');
});
test('1.52 your own eight for a state: on that wheel only, and Reset gives it back', () => {
  const x = plugin({ mode: 'quick' }), S = st('app/ui/quickSettings'), $k = (k) => document.querySelector(`[data-key="${k}"]`), pie = () => x.services.settings.get().ui.pie, was = Q.slotsForKind('cut', {});
  x.app.state.set({ ctx: Object.assign(LINK.cleanSel({ project: true, sequence: true, video: 0, audio: 0 }), { smart: true, cut: true }) }); S.open(x.app, 'slices');
  assert.equal($k('qc-k-cut').getAttribute('aria-checked'), 'true', 'it opens where the person stands'); assert.equal(document.querySelectorAll('.qc-k button').length, 7);
  $k('qc-8-3').click(); S.draw(x.app); $k('qc-t-tr:|Film Dissolve').click(); S.draw(x.app);
  assert.equal(pie().byKind.cut[3], 'tr:|Film Dissolve'); assert.equal(Q.slotsForKind('cut', pie())[3], 'tr:|Film Dissolve'); assert.deepEqual(Q.slotsForKind('clip', pie()), Q.slotsForKind('clip', {}));
  $k('qc-reset').click(); S.draw(x.app); assert.deepEqual(Q.slotsForKind('cut', pie()), was); S.drop(x.app); x.stop();
});
test('1.52 the helper in Premiere: a click elsewhere and the edge, nothing declared twice, and a shortcut waits until the letters are given back', () => {
  const t = HK.script(1, 81, true), QL = st('app/quickLauncher'); assert.ok(QL.LOOSE && QL.SOFT);
  const names = [...t.matchAll(/static extern \S+ (\w+)\(([^)]*)\)/g)].map((m) => `${m[1]}(${m[2].split(',').map((a) => a.trim().split(' ').slice(0, -1).join(' '))})`); assert.equal(new Set(names).size, names.length, names.filter((n, i) => names.indexOf(n) !== i).join());
  const send = t.slice(t.indexOf('static void Send('), t.indexOf('Say("SENT")')), take = t.slice(t.indexOf('static void Taking('), t.indexOf('static void Watch('));
  assert.match(send, /if \(Home\(\) && !held && !taken\) \{ break; \}/); assert.ok(take.indexOf('taken = on;') > take.lastIndexOf('UnregisterHotKey('), 'said only when every letter is given back');
});

/* ---------- 1.31: everything, one after the other; and the wheel that waits ---------- */
const HUMAN = (m) => m && !/undefined|null|NaN|Stale|\[object|is not |Cannot|EvalScript|TypeError|After Effects|layer/i.test(m);
test('everything the search can find, on every kind of selection: done in the steps it says, sent as its shortcut, or refused in plain words', async () => {
  const fx = C.EFFECTS.map(([n]) => [`AE.ADBE ${n}`, n, C.AMOUNTS[n] ? C.AMOUNTS[n][0].map((q) => [q, 0]) : [['Amount', 0]]]), scenes = { clip: { video: [{ start: 0, end: 4 }], audio: [{ start: 0, end: 4 }] }, clips: { video: [{ start: 0, end: 4 }, { start: 4, end: 8 }] }, audio: { audio: [{}] }, none: {}, closed: { sequence: false }, empty: { project: false } };
  let ran = 0; const kinds = {};
  for (const k of Object.keys(scenes)) { // one after the other: the page that presses keys waits for one answer at a time
    const p = nextPort(), bus = {}, home = plugin({ p, bus }), x = plugin({ mode: 'quick', p, bus }), sent = [], QL = st('app/quickLauncher'); (bus[QL.WINDOW] = bus[QL.WINDOW] || []).push((e) => { if (/^send /.test(e.data)) { sent.push(e.data); setTimeout(() => home.app.quickSent(''), 1); } });
    let M = createPpro(Object.assign({ effects: fx }, scenes[k])); const link = { api: M.api }; await home.services.link.join(); await x.services.link.join();
    const ops = () => createOps(link.api); const L0 = x.services.link; x.services.link = { linked: true, version: '26.0.0', call: (op, a) => ops().run(op, a), join: async () => {}, stop: () => L0.stop() };
    await QS.catalogOf(x.app).get(); const items = QS.aeItems(x.app); assert.ok(items.length > 70);
    for (const i of items) for (const v of AM.of(i) ? [undefined, AM.of(i).min, AM.of(i).max] : [undefined]) {
      M = createPpro(Object.assign({ effects: fx }, scenes[k])); link.api = M.api; x.app.quickPicked = null; const n = sent.length;
      const r = await R.run(x.app, i.ref, i.name, v), what = `${k}: ${i.ref} ${v === undefined ? '' : v}`; ran++;
      if (r.error) { assert.ok(HUMAN(r.error), `${what}: ${r.error}`); assert.equal(M.undo.length, 0, `${what}: refused, and yet something was written`); assert.ok(i.kind === 'ae-pro' || !['clip', 'clips'].includes(k) || /shortcut|audio|volume|sound/i.test(r.error), `${what}: ${r.error}`); kinds.refused = (kinds.refused || 0) + 1; }
      else if (sent.length > n) { await wait(3); assert.match(sent[n], /^send [0-7] \d+$/); assert.equal(M.undo.length, 0); kinds.sent = (kinds.sent || 0) + 1; }
      else if (i.ref === 'pro:check' && !M.undo.length) assert.match(x.app.quickPicked.on, /nothing found/);
      else { assert.ok(M.undo.length >= 1 && M.undo.length <= (i.kind === 'ae-pro' ? 3 : 2), `${what}: ${M.undo.length} steps`); assert.equal(!!r.undo, M.undo.length === 1, `${what}: says ${r.undo}, made ${M.undo.length}`); assert.ok(HUMAN(x.app.state.get().toast), what); kinds.done = (kinds.done || 0) + 1; }
      assert.equal(x.services.executor.running, false, what);
    }
    x.stop(); home.stop();
  }
  assert.ok(ran > 400 && kinds.done > 100 && kinds.sent > 50 && kinds.refused > 50, JSON.stringify([ran, kinds]));
});
test('1.31 the next wheel is ready before the shortcut: drawn out of sight, following the selection, and closed only when nobody holds it', async () => {
  const QL = st('app/quickLauncher'), P = st('app/ui/pie'); assert.equal(QL.STAY, true); 
  const told = [], bus = { [QL.WINDOW]: [(e) => { told.push(e.data); const x = new CSEvent(QL.HEARD); (bus[QL.HEARD] || []).slice().forEach((f) => f(x)); }] };
  const cs = { addEventListener: (t, f) => { (bus[t] = bus[t] || []).push(f); }, dispatchEvent: (e) => { (bus[e.type] || []).slice().forEach((f) => f(e)); } };
  const w = QL.windowOf(cs, () => { throw new Error('no second helper'); }, 20); assert.equal(await w.park(), true); w.shape([{ x: 0, y: 0, w: 90, h: 90, r: 45 }]); w.painted(); await wait(60);
  assert.deepEqual(told, ['park', 'shape 0,0,90,90,45', 'ready']);
  assert.equal(await QL.windowOf({ addEventListener() {}, dispatchEvent() {} }, () => ({ set() {}, clear() {}, stop() {} }), 20).park(), false, 'nobody holds it: the window is closed as before');
  const x = plugin({ mode: 'quick' }); let parked = 0; x.app.quickPark = () => { parked++; }; x.app.applyAppearance(); x.app.showQuick(); P.close(); await wait(30); assert.equal(parked, 1, 'after a cancel the next wheel is made at once'); x.stop();
});
test('1.31 the helper: brings the waiting wheel itself, then says the shortcut was pressed', () => {
  const EV = require('events'), out = [], keys = [], shown = [], child = Object.assign(new EV(), { stdout: new EV(), stderr: new EV(), stdin: { write: (l) => { if (/\/\/MOE-END/.test(l)) return; out.push(l.trim()); }, on() {} }, kill() {} }); let warm = 0;
  const hk = HK.start({ combo: 'ctrl+shift+space', spawn: () => child, platform: 'win32', onKey: (l) => keys.push(l), onWarm: () => { warm++; }, onShown: (l) => shown.push(l), onState() {} }); child.stdout.emit('data', 'READY\r\n');
  assert.equal(hk.tell('warm'), true); assert.equal(hk.tell('park'), true); assert.equal(warm, 0, 'the window is opened when it is watched for, not before'); child.stdout.emit('data', 'WARMING\r\nPARKED\r\nSHOWN 6\r\nLIFTED\r\nHOTKEY Adobe Premiere Pro\r\nHOTKEY Adobe Premiere Pro\r\n');
  assert.equal(warm, 1); assert.deepEqual(keys, [true, false]); assert.deepEqual(shown, ['SHOWN 6']); assert.equal(hk.tell('warm now'), true); assert.deepEqual(out, ['warm', 'park', 'warm now']);
  const t = HK.script(6, 32, true), run = t.slice(t.indexOf('static void Run(')); assert.match(run, /if \(!Lift\(cp\)\) \{ Open\(cp, false\); \}[\s\S]*HOTKEY/); assert.ok(run.indexOf('Prime();') < run.indexOf('Take('));
  const ae = require('../extension/core/platform/hotkeyWin').script(6, 32, true); assert.match(ae, /if \(!Lift\(cp\)\)/); assert.doesNotMatch(ae, /"send /, 'After Effects is never sent a key'); // v1.51: only 232, which is no key at all: the question whether the page hears the keyboard
  assert.deepEqual(ae.match(/keybd_event\([^)]*\)/g).filter((x) => !/byte vk/.test(x)), ['keybd_event(232, 0, 0, UIntPtr.Zero)', 'keybd_event(232, 0, 2, UIntPtr.Zero)']);
  assert.match(ae, /Prime\(\);/); hk.stop();
});

test('1.33 a trial copy finds Premiere’s own next trial and nobody else’s; a copy that is no trial asks only the server', async () => {
  const U = st('core/updater'), asked = [], feed = (v) => JSON.stringify({ format: 'moe-update', version: 1, product: B.P.bundle, release: { version: v }, installer: { url: `${B.P.file}-Setup-${v}.exe`, sha256: 'a'.repeat(64), size: 9 } });
  const make = (trial) => U.createUpdater({ current: '9.9.9', root: ROOT, http: { get: async (o) => { const url = o.url || o; asked.push(url); return url.startsWith(U.TRIAL) ? { status: 200, text: feed('10.0.0'), body: feed('10.0.0') } : { status: 404, text: '', body: '' }; } }, getSettings: () => ({ updates: { trial } }), system: null });
  const r = await make(true).checkAll(); assert.deepEqual(r.items.map((x) => [x.product, x.name, x.from, x.update.version]), [[B.P.bundle, B.P.name, '9.9.9', '10.0.0']]);
  assert.ok(asked.includes(`${U.TRIAL}${B.P.feed}`) && asked.every((u) => u.endsWith(B.P.feed)), asked.join()); assert.match(r.items[0].update.url, /MOE-Quick-Premiere-Setup-10\.0\.0\.exe$/);
  asked.length = 0; assert.equal((await make(false).checkAll()).items.length, 0); assert.deepEqual(asked, [`${U.SERVER}${B.P.feed}`]);
});

test('1.33 the whole way in the page that is always open: the trial is found, downloaded, checked, put in while Premiere is open, and the page loads again as it', async (t) => {
  const U = st('core/updater'), x = plugin(), { app, services } = x, now = Date.now; t.after(() => { Date.now = now; x.stop(); });
  let disk = '9.9.9', reloads = 0; const ran = [], sha = 'b'.repeat(64), feed = JSON.stringify({ format: 'moe-update', version: 1, product: B.P.bundle, release: { version: '10.0.0' }, installer: { url: `${B.P.file}-Setup-10.0.0.exe`, sha256: sha, size: 9 } });
  const system = { tempPath: (n) => `/tmp/${n}`, download: async (u) => { ran.push(u); }, fileSize: () => 9, sha256File: async () => sha, removeFile() {}, siblings: () => [], launch: () => ran.push('waits'),
    extensionInfo: (root) => ({ root, linked: false, trial: true, install: { installer: 'nsis', version: disk } }), run: async (f, a) => { ran.push(a.join()); disk = '10.0.0'; return { code: 0 }; } };
  services.updater = U.createUpdater({ current: '9.9.9', root: ROOT, store: services.store, system, getSettings: services.settings.get, http: { get: async (u) => (u.startsWith(U.TRIAL) ? { status: 200, body: feed } : { status: 404, body: '' }) } });
  const live = st('app/ui/liveUpdate'); services.platform = Object.assign({}, services.platform, { system }); app.reloadPage = () => { reloads++; };
  st('app/ui/appUpdates').attach(app, { mode: 'panel', panel: 'quick' }, { lastInput: () => 0, pressing: () => false }); assert.ok(live);
  app.startUpdates(); assert.equal(services.settings.get().updates.trial, true, 'the copy joins the trials by itself');
  await app.checkUpdates(false);
  assert.deepEqual(ran, [`${U.TRIAL}${B.P.file}-Setup-10.0.0.exe`, '/LIVE']); assert.equal(services.updater.installedVersion(), '10.0.0'); assert.equal(reloads, 1);
});

/* ---------- 1.56: a right click on the wheel changes that tool ---------- */
test('1.56 a right click changes a tool and goes back to the wheel, in Premiere only', () => {
  const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), pie = src('extension/app/ui/pie.js'), C = src('extension/app/ui/quickCases.js');
  assert.match(pie, /const change = gear && W\.settings \?/, 'After Effects’ wheel is as it was');
  assert.match(C, /if \(home\) home\(\(\) => set\(l\)\); else set\(l\)/, 'saved on the way back, never drawn in the settings between');
  assert.match(src('extension/app/ui/quickSettings.js'), /const toWheel = \(app, keep\) => \{ drop\(app\); if \(keep\) keep\(\); app\.showQuick/);
  const css = src('premiere/overlay/app/ui/pr.css'), moving = css.split('\n').filter((l) => /animation: ps-|transition: left/.test(l));
  assert.equal(moving.length, 4); moving.forEach((l) => assert.match(l, /data-motion="reduced"/)); assert.ok(!/pie-disc|pie-ring/.test(moving.join()), 'what the window is cut to stands still');
  const names = require('../premiere/overlay/app/ui/host').KINDS.map((k) => k[0]); for (const [id] of require('../premiere/overlay/app/ui/prCases').CASES) assert.ok(names.includes(id), `${id} has no name for its tab`);
});

/* ---------- 1.55: the settings (premiere/overlay/app/ui/prSettings.js) ---------- */
test('1.55 the settings of Premiere’s wheel: its four pages, every state drawn, and nothing of After Effects’ in them', () => {
  const src = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), own = src('premiere/overlay/app/ui/prSettings.js');
  const tabs = /const TABS = (\[\[.*\]\]);/.exec(own)[1]; assert.deepEqual([...tabs.matchAll(/\['(\w+)', '(\w+)'\]/g)].map((m) => m[1]), ['slices', 'look', 'open', 'about']);
  for (const [id] of require('../premiere/overlay/app/ui/prCases').CASES) assert.match(own, new RegExp(`[{ ]${id}: `), `${id} has no drawing`);
  assert.match(src('premiere/overlay/app/ui/host.js'), /require\('\.\/prSettings'\)/); assert.match(src('extension/app/ui/host.js'), /require\('\.\/aeSettings'\)/);
  const tryOn = /function tryOn[\s\S]*?\n(?=function)/.exec(own)[0]; assert.ok(!/settings\.update|\.save\(|\.set\(|setPie/.test(tryOn), 'trying on never saves');
});
