'use strict';
/**
 * v1.28 MOE Quick's own settings (docs/features/QUICK_SETTINGS.md - the owner approved the preview): the gear on the wheel, the
 * card where the wheel is, the same card in MOE Quick Home. Mock / jsdom only: nothing here says what After Effects does.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
global.requestAnimationFrame = dom.window.requestAnimationFrame; global.cancelAnimationFrame = dom.window.cancelAnimationFrame;
global.CSEvent = global.CSEvent || function CSEvent(type) { this.type = type; };
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop; dom.window.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';

const { createTestServices } = require('./helpers/harness');
const { createState } = require('../extension/app/ui/state');
const S = require('../extension/app/ui/quickSettings');
const P = require('../extension/app/ui/pie');
const SC = require('../extension/app/ui/scope');
const HK = require('../extension/core/platform/hotkeyWin');
const QL = require('../extension/app/quickLauncher');
const R = require('../extension/core/report');

test.after(() => dom.window.close()); // its animation clock would keep the file running
const $ = (s) => document.querySelector(s), $k = (k, el = document) => el.querySelector(`[data-key="${k}"]`);
/** The wheel's window: of the plugin, or (full) the one that comes with the full panel. */
let last = null;
async function wheel({ full = false } = {}) {
  if (last) S.drop(last); document.body.innerHTML = '';
  const t = await createTestServices(require('../dev/preview-fixture')), said = [], alpha = [];
  const cs = { getExtensionID: () => (full ? 'tv.madtomato.moe.motionai.quick' : 'tv.madtomato.moe.quick.window'), getExtensions: () => [], dispatchEvent: (e) => said.push([e.type, e.data]), closeExtension: () => said.push(['closed']) };
  const app = { services: t.services, said, alpha, quickAlpha: (n) => alpha.push(n), env: { mode: 'quick', cs }, state: createState({ ctx: null, args: {}, results: {}, view: 'home', update: { phase: 'idle' } }),
    toast() {}, copy() {}, render: () => { if (last === app) S.draw(app); }, scheduleRender: () => app.render(), showQuick: () => { said.push(['wheel']); P.open(app, 0, 0, { standalone: true }); }, closeQuick: () => cs.closeExtension() };
  last = app; app.state.sub(() => app.render());
  return app;
}
const ui = (app) => app.services.settings.get().ui;

test('the gear is on the wheel of the plugin, never on the one that comes with the full panel', async () => {
  let app = await wheel({ full: true });
  assert.equal(SC.quickAlone(app), false);
  P.open(app, 0, 0, { standalone: true }); assert.equal($('.pie-set'), null); P.close();
  app = await wheel();
  P.open(app, 0, 0, { standalone: true });
  $('.pie-set').click();
  assert.equal(P.isOpen(), false); assert.ok(S.isOpen() && app.quickSheet); assert.ok($('.qs[role=dialog]'));
  $k('qs-back').click();
  assert.ok(!S.isOpen() && !app.quickSheet && P.isOpen(), 'and back to the wheel'); P.close();
  // the window is cut to the card, and a press of the shortcut brings the wheel
  const main = fs.readFileSync(path.join(__dirname, '../extension/app/main.js'), 'utf8');
  assert.match(main, /const SHAPED = '[^']*\.pie-set[^']*\.qs, /); assert.match(main, /quickSettings'\)\.drop\(app\);[^\n]*\n[\s\S]*app\.showQuick\(/);
});

test('theme, colour and motion are Quick’s own; the ones the other plugins share do not move', async () => {
  const app = await wheel(), before = JSON.stringify([ui(app).theme, ui(app).accent, ui(app).motion]);
  S.open(app, 'look');
  assert.equal(document.documentElement.getAttribute('data-theme'), 'black', 'as it was previewed');
  $k('qs-t-light').click(); $k('qs-a-mint').click(); $k('qs-l-fan').click(); $k('qs-tab-about').click(); $k('qs-motion').click();
  assert.deepEqual(ui(app).quick, { theme: 'light', accent: 'mint', motion: 'reduced', glass: 14 });
  assert.equal(JSON.stringify([ui(app).theme, ui(app).accent, ui(app).motion]), before);
  assert.equal(document.documentElement.getAttribute('data-theme'), 'light'); assert.equal(ui(app).pie.look, 'fan');
  assert.ok(app.said.some(([t, d]) => t === QL.CHANGED && d === S.ME), 'MOE Quick Home is told');
  app.services.settings.update({ ui: { quick: { theme: 'x', accent: '<b>', glass: 900, motion: 'full' } } });
  assert.deepEqual(S.own(app), { theme: 'black', accent: 'moe', motion: 'calm', glass: 40 }, 'a damaged file is read as something it knows');
});

test('v1.57 a look, a theme or a colour is only tried on: nothing is saved without a click, and it goes back when the mouse leaves', async () => {
  const app = await wheel(); S.open(app, 'look'); const was = JSON.stringify([ui(app).quick, ui(app).pie]), go = (k, t) => $k(k).dispatchEvent(new dom.window.Event(t));
  assert.deepEqual(require('../extension/app/ui/quickLooks').LOOKS.map((l) => l.slice(0, 2)), [['screen', 'Cinema'], ['fan', 'Bloom'], ['light', 'Lantern'], ['playhead', 'MOE'], ['halo', 'Eclipse']], 'the saved ids never change');
  go('qs-l-playhead', 'pointerenter'); assert.ok($('.qa-stage .look-playhead')); go('qs-t-light', 'pointerenter'); assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(JSON.stringify([ui(app).quick, ui(app).pie]), was);
  $('.qs-dots').dispatchEvent(new dom.window.Event('pointerleave')); assert.equal(document.documentElement.getAttribute('data-theme'), 'black'); assert.ok($('.qa-stage .look-screen'));
  go('qs-t-light', 'pointerenter'); S.drop(app); assert.equal(document.documentElement.getAttribute('data-theme'), 'black', 'leaving the settings puts it back too');
});

test('v1.57 the shortcut is rehearsed on a real wheel, and nothing runs', async () => {
  const app = await wheel(); let ran = 0; app.runTool = () => { ran++; }; app.services.executor.run = async () => { ran++; }; S.open(app, 'open');
  const pad = $('.qa-pad'), b = { left: 0, top: 0, width: 100, height: 100 }; $('.qa-big').getBoundingClientRect = () => b;
  const at = (t, x, y, o) => Object.assign(new dom.window.Event(t, { bubbles: true, cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 1, pointerId: 1 }, o);
  pad.dispatchEvent(at('pointerdown', 50, 50)); await new Promise((r) => setTimeout(r, P.tapMs(app) + 60)); assert.ok(pad.classList.contains('open'));
  for (const el of [window, pad]) el.dispatchEvent(at('pointermove', 50, 10)); for (const el of [window, pad]) el.dispatchEvent(at('pointerup', 50, 10, { buttons: 0 }));
  assert.match(pad.textContent, /That is how it runs/); assert.equal(ran, 0); S.drop(app);
});

test('v1.57 a right click on the wheel changes that button and goes straight back', async () => {
  const app = await wheel(); app.state.set({ ctx: { comp: { id: 1 }, layers: [{ id: 1, type: 'text', name: 'L' }], properties: [] } }); P.open(app, 0, 0, { standalone: true });
  const s = document.querySelectorAll('.pie-slot')[2]; s.dispatchEvent(Object.assign(new dom.window.Event('contextmenu', { bubbles: true, cancelable: true }), { button: 2 }));
  assert.ok(S.isOpen() && $('.qa-top')); $k('qc-t-ae:Motion Blur').click(); assert.equal(ui(app).pie.byKind.text[2], 'ae:Motion Blur'); assert.ok(P.isOpen() && !S.isOpen(), 'not through the settings');  P.close();
});

test('See-through is the window’s: 0 to 40 %, the card itself stays solid', async () => {
  assert.deepEqual([0, 14, 40, 90, 'x'].map(HK.alphaFor), [255, 219, 153, 153, 255]);
  const app = await wheel();
  S.open(app, 'look'); await new Promise((r) => setTimeout(r, 260)); assert.deepEqual(app.alpha.slice(-6), [225, 231, 237, 243, 249, 255], 'in steps, not in one jump (1.54)');
  const n = $('.ky input'); n.value = '30'; n.dispatchEvent(new dom.window.Event('change'));
  assert.equal(ui(app).quick.glass, 30); assert.equal(app.alpha.pop(), 255, 'the card stays solid'); assert.equal($('.qa-stage .qa-w').style.opacity, '0.7', 'the wheel on the page shows it (1.57)');
  S.drop(app); S.solid(app); assert.equal(app.alpha.pop(), HK.alphaFor(30));
  assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../extension/css/app.css'), 'utf8'), /\.qs[^{]*\{[^}]*[; ]opacity: 0?\.[0-6]/);
});

test('the shortcut: said "Ready" only when the panel that holds it said so', async () => {
  const app = await wheel(), st = app.services.store, claim = (at) => st.set(QL.CLAIM_KEY, { token: 'panel:1', at });
  S.open(app, 'open');
  const say = () => { app.render(); return $k('qs-key-say').textContent; };
  assert.match(say(), /MOE Quick Home/);
  claim(Date.now()); st.set(QL.KEY_STATE, { combo: 'ctrl+shift+space', on: true });
  assert.match(say(), /Ready/);
  claim(Date.now() - 60000); assert.doesNotMatch(say(), /Ready/, 'its panel was closed');
  claim(Date.now());
  $k('qs-c-ctrl+alt+q').click();
  assert.equal(ui(app).pie.globalKey, 'ctrl+alt+q'); assert.ok(app.said.some(([t]) => t === QL.RENEW), 'the panel that holds it is asked');
  assert.match($k('qs-key-say').textContent, /One moment/, 'said at once: never a warning about a shortcut that is only starting (1.28.2)');
  assert.match(say(), /One moment/, 'the old answer is about the old shortcut');
  st.set(QL.KEY_STATE, { combo: 'ctrl+alt+q', on: true }); assert.match(say(), /Ready/);
  $k('qs-c-off').click(); assert.match(say(), /Window › Extensions › MOE Quick/); assert.doesNotMatch(say(), /Ready/);
});

test('the panel that holds the shortcut takes the new one when it is asked, writes the answer, and stops answering when it stops', async () => {
  const { EventEmitter } = require('events');
  const kids = [], on = {}, t = await createTestServices(require('../dev/preview-fixture'));
  const cs = { requestOpenExtension() {}, addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); }, dispatchEvent() {} };
  const spawn = (c, a) => { const k = new EventEmitter(); k.stdout = new EventEmitter(); k.wrote = []; k.stdin = { on() {}, write(l) { if (/\/\/MOE-END/.test(l)) { k.src = l; return; } k.wrote.push(l.trim()); } }; k.kill = () => { k.dead = true; }; k.run = Buffer.from(a[a.length - 1], 'base64').toString('utf16le'); kids.push(k); return k; };
  const app = { services: t.services, scheduleRender() {} }, h = QL.attach(app, cs, { spawn, platform: 'win32' });
  const pick = (id) => { t.services.settings.update({ ui: { pie: { globalKey: id } } }); on[QL.RENEW].forEach((f) => f({ data: 'key' })); }, state = () => t.services.store.get(QL.KEY_STATE), says = (l) => kids[kids.length - 1].stdout.emit('data', `${l}\r\n`);
  says('READY'); assert.equal(state().combo, 'ctrl+shift+space');
  // v1.28.2: the same helper takes it, at once
  pick('ctrl+alt+q'); assert.equal(kids.length, 1, 'no second helper to wait for'); assert.deepEqual(kids[0].wrote, ['key 3 81']);
  says('READY'); assert.equal(state().combo, 'ctrl+alt+q'); assert.equal(state().on, true);
  // the owner's recording: another program holds it. The one that works stays, in the settings too, and it is said
  pick('ctrl+alt+space'); says('FAIL 1409');
  assert.equal(t.services.settings.get().ui.pie.globalKey, 'ctrl+alt+q'); assert.equal(state().combo, 'ctrl+alt+q'); assert.equal(state().on, true); assert.equal(state().refused, 'Ctrl+Alt+Space');
  assert.equal(S.keyState(app).on, true); assert.match(S.keyState(app).say, /^Ctrl Alt Space is used by another program\. This one still works\.$/);
  pick('ctrl+shift+space'); says('READY'); assert.equal(state().combo, 'ctrl+shift+space'); assert.equal(state().refused, ''); assert.equal(S.keyState(app).say, null);
  // a helper that has died cannot: a new one
  kids[0].emit('exit'); pick('ctrl+alt+q'); assert.equal(kids.length, 2); assert.ok(kids[1].run.includes('Run(3, 81)'));
  h.stop(); on[QL.RENEW].forEach((f) => f({ data: 'key' }));
  assert.equal(kids.length, 2); assert.ok(kids[1].dead);
});

test('slices: my eight is filled with the wheel’s own search', async () => {
  const app = await wheel({ full: true }); // the Quick of the full panel; the plugin's own page is tests/quickcases.test.js
  S.open(app, 'slices'); $k('qs-mode-mine').click();
  assert.equal(ui(app).pie.mine.filter(Boolean).length, 8, 'it starts from what is there');
  $k('qs-s-1').click();
  const q = $k('qh-pick'); q.value = 'easy ease'; q.dispatchEvent(new dom.window.Event('input')); $('.qh-pick-i').click();
  assert.equal(ui(app).pie.mine[1], 'ae:Easy Ease'); assert.ok($k('qs-s-1').textContent.includes('Easy Ease'));
});

test('about: the update is the real one, a problem is only the person’s words, a reset keeps my eight', async () => {
  const app = await wheel(); let asked = 0, went = 0;
  app.checkUpdates = () => { asked++; app.state.set({ update: { phase: 'available', items: [{ product: app.services.updater.product, name: 'MOE Quick', from: '1.0.0', update: { version: '9.0.0', size: 1 } }] } }); };
  app.updateNow = () => { went++; };
  S.open(app, 'about');
  $k('qs-upd').click(); assert.equal(asked, 1); assert.match($k('qs-upd').textContent, /Update to 9\.0\.0/); assert.equal(went, 0, 'nothing installs before the press');
  $k('qs-upd').click(); assert.equal(went, 1);
  assert.equal($k('qs-trial'), null); app.services.settings.update({ updates: { trial: true } }); app.render(); $k('qs-trial').click();
  assert.equal(app.services.settings.get().updates.trial, false, 'a trial copy keeps its switch');
  $k('qs-i-send').click(); const n = $('.qs textarea'); n.value = 'it stopped'; n.dispatchEvent(new dom.window.Event('input')); n.focus(); app.render();
  assert.equal($('.qs textarea').value, 'it stopped');
  const r = require('../extension/app/ui/problem').reportOf(app); assert.equal(r.kind, 'note');
  assert.deepEqual(Object.keys(r).sort(), ['app', 'at', 'id', 'kind', 'note', 'v', 'versions']);
  assert.match(R.asText(r), /^it stopped\n\nMOE-\w{6} · A problem in MOE Quick\nMOE /);
  app.services.settings.update({ ui: { quick: { theme: 'light', glass: 3 }, pie: { mine: ['ae:Easy Ease'], look: 'halo', globalKey: 'off' } } }); app.render();
  const was = () => JSON.stringify([S.own(app), ui(app).pie.look, ui(app).pie.globalKey, ui(app).pie.mine]), chosen = was(); $k('qs-i-reset').click();
  assert.deepEqual(ui(app).quick, S.DEF); assert.equal(ui(app).pie.look, 'screen'); assert.equal(ui(app).pie.globalKey, 'ctrl+shift+space'); assert.deepEqual(ui(app).pie.mine, ['ae:Easy Ease']);
  $k('qs-i-reset').click(); assert.equal(was(), chosen, 'and one press puts them back');
});

test('the keyboard: Esc closes the window, a drag and the search keep theirs, and Q opens no second pie', async () => {
  const app = await wheel(); let heard = 0; const shell = () => { heard++; }; document.addEventListener('keydown', shell);
  const key = (k, el = document.body, o = {}) => el.dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: k }, o));
  S.open(app, 'about'); key('q'); key('/'); key('F4'); key('k', document.body, { ctrlKey: true }); assert.equal(heard, 0);
  key('Tab'); assert.equal(heard, 1);
  document.documentElement.classList.add('moe-scrub-x'); key('Escape'); assert.ok(S.isOpen()); document.documentElement.classList.remove('moe-scrub-x');
  key('Escape'); assert.ok(!S.isOpen()); assert.ok(app.said.some(([t]) => t === 'closed'));
  document.removeEventListener('keydown', shell);
});

test('nothing in the card names another plugin, and Home shows the same card', async () => {
  const app = await wheel(); app.env.mode = 'panel'; app.env.panel = 'quick';
  for (const t of ['look', 'open', 'slices', 'about']) { S.tab(t); const el = S.page(app); assert.ok(el.classList.contains('page') && !$k('qs-back', el)); assert.doesNotMatch(el.textContent, /MOE (Animate|MoGraph|Design|Look|Motion)/, t); }
});

test('the real window’s talk: the wheel see-through, the card solid and cut to its own shape, the next press brings the wheel', async () => {
  if (last) S.drop(last); P.close(); document.body.innerHTML = '<div id="app"></div>';
  const t = await createTestServices(require('../dev/preview-fixture')), on = {}, told = [];
  let at = -156; // v1.28.2: the window has no size yet, the wheel stands round its corner
  dom.window.Element.prototype.getBoundingClientRect = function () { const c = this.classList; const w = c.contains('qs') ? 314 : c.contains('pie-disc') ? 312 : 0; return { left: at, top: at, width: w, height: w ? (w === 314 ? 328 : 312) : 0, right: at + w, bottom: 336 }; };
  Object.defineProperty(dom.window, 'innerWidth', { value: 328, configurable: true }); Object.defineProperty(dom.window, 'innerHeight', { value: 328, configurable: true });
  dom.window.Element.prototype.getClientRects = function () { return [1]; };
  const cs = { evalScript: (s, cb) => setTimeout(() => cb('EvalScript error.'), 1), getExtensionID: () => 'tv.madtomato.moe.quick.window', getExtensions: () => [], requestOpenExtension() {}, closeExtension() {},
    addEventListener: (k, f) => { (on[k] = on[k] || []).push(f); }, dispatchEvent: (e) => { if (e.type === QL.WINDOW) { told.push(e.data); (on[QL.HEARD] || []).forEach((f) => f({})); } } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // the panel's own long clocks (updates, the licence) must not keep the test alive; the test's short waits do
  for (const k of ['setInterval', 'setTimeout']) { const real = global[k]; global[k] = (f, ms, ...a) => { const c = real(f, ms, ...a); if (ms > 1000 || k === 'setInterval') c.unref(); return c; }; }
  const app = await require('../extension/app/main').start({ cs, root: path.join(__dirname, '../extension'), platform: t.services.platform, mode: 'quick' });
  await wait(60);
  assert.ok(!told.some((x) => /^shape/.test(x)), 'never cut to a quarter of the wheel');
  at = 8; dom.window.dispatchEvent(new dom.window.Event('resize')); await wait(120);
  assert.match(told.filter((x) => /^shape/.test(x)).pop(), /^shape 7,7,314,/);
  assert.ok(told.includes('alpha 219') && told.includes('ready')); assert.ok(told.indexOf('alpha 219') < told.indexOf('ready'), 'before it is shown');
  told.length = 0; $('.pie-set').click();
  assert.ok($('.pie-ov.gone.over'), 'and on top of the card until then');
  assert.ok($('.pie-ov.gone'), 'the wheel stays painted until the window has the card’s shape'); assert.ok(!told.some((x) => /^shape/.test(x)), 'not cut to a card nobody painted');
  await wait(280); assert.equal($('.gone'), null);
  assert.ok(told.includes('alpha 255')); const shape = told.filter((x) => /^shape/.test(x)).pop();
  assert.equal(shape.split(' ')[1].split(',').length, 5, 'one outline: the card'); assert.match(shape, /,316,330,/);
  told.length = 0; on[QL.SHOW].forEach((f) => f({ data: 'p2' })); await wait(120);
  assert.ok(!S.isOpen() && P.isOpen() && !app.quickSheet); assert.ok(told.includes('alpha 219') && told.includes('ready'));
  // Esc: one pixel at once, with the picture still there
  told.length = 0; P.close(); assert.ok($('.pie-ov.gone')); await wait(20); assert.ok(told.includes('shape 0,0,1,1,0')); assert.ok(told.indexOf('hide') === 0, 'out of sight before it is cut');
  await wait(280); assert.equal($('.gone'), null);
});
