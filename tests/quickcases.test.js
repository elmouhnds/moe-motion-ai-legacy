'use strict';
/**
 * v1.50 the eight of each selection (docs/features/QUICK_CASES.md - the owner approved the preview). Mock / jsdom only: nothing here says what After Effects does.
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
const C = require('../extension/app/ui/quickCases'), Q = require('../extension/app/ui/quickPie'), A = require('../extension/app/ui/actions');
const L = (type, o) => Object.assign({ id: 1, type, name: 'L' }, o), ctx = (...layers) => ({ comp: { id: 1 }, layers, properties: [] });
const names = () => [...document.querySelectorAll('.qc-s')].map((b) => b.getAttribute('aria-label').replace(/^Slice \d, /, ''));

test('every selection has a list with its own eight first, nothing twice, and every tool in it is real', () => {
  const menu = new Set(require('../extension/features/quickapply/catalog').MENU.concat(Q.COMMANDS.map((c) => c[0])));
  for (const [k] of C.CASES) {
    const own = Q.slotsForKind(k, {}), l = C.listOf(k, own);
    assert.ok(l.length >= 28, `${k}: ${l.length}`); assert.deepEqual(l.slice(0, 8), own); assert.equal(new Set(l).size, l.length);
    assert.equal(new Set(C.LISTS[k]).size, C.LISTS[k].length, `${k}: a name is written twice`);
    for (const x of C.LISTS[k]) assert.ok(x.slice(0, 2) === 'e:' ? C.one(x) : menu.has(x), `${k}: ${x}`);
    const said = l.map((r) => { const a = A.resolve(r); assert.ok(a && a.icon, r); return a.label; }); assert.equal(new Set(said).size, said.length, `${k}: two tools share a name`);
  }
});

test('a tool this After Effects does not have is not offered', () => {
  const cat = { has: new Set(['Split Layer']), fx: new Set(['ADBE Aud Reverb']) };
  const l = C.listOf('audio', [], cat); assert.ok(l.includes('ae:Split Layer') && l.includes('fx:ADBE Aud Reverb|Reverb')); assert.ok(!l.includes('ae:Solo') && !l.some((r) => /Stereo Mixer/.test(r)));
  // one that knows no name (another language): the everyday commands are offered all the same, as the wheel itself does
  for (const [k] of C.CASES) assert.ok(C.listOf(k, Q.slotsForKind(k, {}), { has: new Set(), fx: new Set() }).length > 8, k);
});

test('the list on the page, once After Effects was read: its effects stay in it', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('text')) }); await require('../extension/app/ui/quickSearch').catalogOf(app).get();
  const d = app.services.quickCatalog.data; assert.ok(d.effects.some((e) => e.m === 'ADBE Gaussian Blur 2'), 'the catalogue as the host says it');
  S.open(app, 'slices'); $k('qc-8-0').click(); assert.ok($k('qc-t-fx:ADBE Gaussian Blur 2|Gaussian Blur')); assert.ok($k('qc-t-ae:Null Object')); S.drop(app);
});

test('only sound: said by the host, a wheel of its own in the plugin, and nothing new in the full panel', async () => {
  const t = await createTestServices({ comp: { name: 'S', layers: [{ name: 'Song', selected: true, source: { kind: 'audio', name: 'song.wav' } }, { name: 'Clip', source: { kind: 'video', name: 'clip.mp4' } }] } });
  const c = await t.services.host.call('context.get', {}); assert.equal(c.layers.length, 1); assert.equal(c.layers[0].sound, true);
  const app = await wheel(), full = await wheel({ full: true });
  assert.equal(Q.kindHere(app, c), 'audio'); assert.equal(Q.slotsFor(app, c, {})[1], 'ae:Convert Audio to Keyframes');
  assert.equal(Q.kindHere(full, c), 'layer'); assert.deepEqual(Q.slotsFor(full, c, {}), Q.slotsForKind('layer', {}));
  assert.equal(Q.kindHere(app, ctx(L('av', { sound: true }), L('text'))), 'layers', 'sound and a picture are several layers');
  assert.equal(Q.kindHere(app, Object.assign(ctx(L('av', { sound: true })), { properties: [{ selectedKeys: [1] }] })), 'keys');
  const v = await createTestServices({ comp: { name: 'S', layers: [{ name: 'Clip', selected: true, source: { kind: 'video', name: 'clip.mp4' } }] } });
  assert.equal((await v.services.host.call('context.get', {})).layers[0].sound, false);
});

test('the page: pick a selection, a slice and its tool; the wheel of that selection has it and the others do not', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('text')) }); S.open(app, 'slices');
  assert.equal($k('qc-k-text').getAttribute('aria-checked'), 'true', 'it opens on what is selected');
  const was = Q.slotsForKind('text', {}); $k('qc-8-2').click(); $k('qc-t-ae:Motion Blur').click();
  assert.equal(names()[2], 'Motion Blur'); assert.equal(ui(app).pie.byKind.text[2], 'ae:Motion Blur');
  assert.equal(Q.slotsFor(app, ctx(L('text')), ui(app).pie)[2], 'ae:Motion Blur');
  assert.deepEqual(Q.slotsFor(app, ctx(L('solid')), ui(app).pie), Q.slotsForKind('layer', {}));
  $k('qc-8-3').click(); assert.equal($k('qc-t-ae:Motion Blur').querySelector('i').textContent, '3', 'the list says where it is'); assert.ok($k(`qc-t-${was[2]}`), 'and what left it is there'); $k(`qc-t-${was[3]}`).click();
  assert.ok($k('qc-k-text').querySelector('u') && !$k('qc-k-keys').querySelector('u'));
  // the next wheel, and the next day
  S.drop(app); P.open(app, 0, 0, { standalone: true }); assert.ok([...document.querySelectorAll('.pie-slot')].some((x) => /Motion Blur/.test(x.textContent))); P.close();
  S.open(app, 'slices'); $k('qc-reset').click(); assert.deepEqual(Q.slotsFor(app, ctx(L('text')), ui(app).pie), was, 'Reset'); assert.equal($k('qc-reset'), null); assert.equal($k('qc-k-text').querySelector('u'), null);
});

test('several shapes and several layers are one; what is stored wrong never empties the wheel', async () => {
  const pie = { byKind: { layers: ['ae:Solo'], text: 'x', keys: [null, 5, ''] } };
  for (const k of ['layers', 'shapesMany']) assert.deepEqual(Q.slotsForKind(k, pie), ['ae:Solo'].concat(Array(7).fill(null)));
  for (const k of ['text', 'keys']) assert.deepEqual(Q.slotsForKind(k, pie), Q.slotsForKind(k, {}));
  assert.deepEqual(Q.slotsForKind('shapesMany', {}), Q.slotsForKind('layers', {}));
});

test('the search finds any other tool; Enter takes the first, Esc empties it before it closes the card', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('solid')) }); S.open(app, 'slices'); $k('qc-8-0').click();
  const type = (v) => { const q = $k('qc-q'); q.focus(); q.value = v; q.dispatchEvent(new dom.window.Event('input')); };
  const key = (k) => $k('qc-q').dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: k }));
  type('easy ease in'); assert.ok($k('qc-t-ae:Easy Ease In')); await new Promise((r) => setTimeout(r, 5)); assert.equal(document.activeElement, $k('qc-q'), 'the typing stays');
  key('Escape'); assert.ok(S.isOpen()); assert.equal($k('qc-q').value, '');
  type('easy ease in'); key('Enter'); assert.equal(ui(app).pie.byKind.layer[0], 'ae:Easy Ease In'); assert.equal($k('qc-q'), null, 'back to the wheel'); $k('qc-8-0').click();
  type('zzzz'); assert.match($('.qc-g').textContent, /Nothing is called/); key('Escape'); key('Escape'); assert.ok(S.isOpen() && $('.qc-w'), 'then back to the wheel'); document.dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape' })); assert.ok(!S.isOpen());
});

test('a slice dragged on another changes places with it', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('solid')) }); S.open(app, 'slices');
  const was = Q.slotsForKind('layer', {}), w = $('.qc-w'); w.getBoundingClientRect = () => ({ left: 0, top: 0, width: 236, height: 236 });
  const at = (t, i, o) => Object.assign(new dom.window.Event(t, { bubbles: true, cancelable: true }), { clientX: 118 + 80 * Math.sin(i * Math.PI / 4), clientY: 118 - 80 * Math.cos(i * Math.PI / 4), button: 0, buttons: 1, pointerId: 1 }, o), tick = () => new Promise((r) => setTimeout(r, 40));
  w.dispatchEvent(at('pointerdown', 0)); window.dispatchEvent(at('pointermove', 3)); await tick(); app.render(); assert.equal($('.qc-w'), w, 'a render in the middle of a drag leaves the wheel');
  window.dispatchEvent(at('pointermove', 5)); await tick(); window.dispatchEvent(at('pointerup', 5, { buttons: 0 }));
  const l = ui(app).pie.byKind.layer; assert.equal(l[5], was[0]); assert.equal(l[0], was[5]);
  $k('qc-undo').click(); assert.deepEqual(Q.slotsFor(app, ctx(L('solid')), ui(app).pie), was, 'Undo'); assert.equal($k('qc-undo'), null);
  // a plain click anywhere on a slice opens its tools
  const v = $('.qc-w'); v.getBoundingClientRect = w.getBoundingClientRect; v.dispatchEvent(at('pointerdown', 2)); window.dispatchEvent(at('pointerup', 2, { buttons: 0 })); assert.match($('.qc-n').textContent, /On button 3 now/);
});

test('the tools of a slice: by kind, what the mouse is on is said before it is chosen, Remove leaves the slice empty', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('text')) }); S.open(app, 'slices'); const was = Q.slotsForKind('text', {}); $k('qc-8-1').click();
  const keys = () => [...document.querySelectorAll('.qa-t')].map((b) => b.getAttribute('data-key').slice(5)), whole = keys();
  const kinds = [...document.querySelectorAll('.qc-f button')].map((b) => b.getAttribute('data-key')).slice(1), all = []; for (const g of kinds) { $k(g).click(); assert.ok(keys().length, g); all.push(...keys()); }
  assert.deepEqual(all.sort(), whole.slice().sort(), 'every tool is in one kind'); $k('qc-f-fx').click(); assert.ok(keys().every((r) => /^fx:/.test(r)));
  const glow = keys().find((r) => /Glow/.test(r)); $k(`qc-t-${glow}`).dispatchEvent(new dom.window.Event('pointermove')); assert.equal($('.qc-n b').textContent, 'Glow'); assert.match($('.qc-n small').textContent, /^Instead of /);
  app.render(); assert.equal($('.qc-n b').textContent, 'Glow', 'and stays after another render');
  $k('qc-empty').click(); assert.equal(ui(app).pie.byKind.text[1], null); assert.equal(names()[1], 'empty'); $k('qc-8-1').click(); assert.equal($k('qc-empty'), null); $k('qc-t-' + was[3]).click();
  assert.deepEqual([names()[1], names()[3]], [A.resolve(was[3]).label, 'empty'], 'a tool that was on the wheel moves'); $k('qc-undo').click(); $k('qc-undo').click(); assert.deepEqual(Q.slotsFor(app, ctx(L('text')), ui(app).pie), was);
  $k('qc-8-1').click(); $k('qs-tab-slices').click(); assert.ok($('.qc-w'), 'the tab goes back to the wheel'); S.drop(app);
});

test('eight that were the same everywhere stay so, until the person says otherwise', async () => {
  const app = await wheel(), mine = ['ae:Solo', 'ae:Lock'].concat(Q.slotsForKind('layer', {}).slice(2)); app.services.settings.update({ ui: { pie: { qmode: 'mine', mine } } }); app.state.set({ ctx: ctx(L('text')) });
  S.open(app, 'slices'); assert.equal($('.qc-k'), null); assert.deepEqual(names().slice(0, 2), ['Solo', 'Lock Layer']);
  $k('qc-each').click(); assert.ok($('.qc-k')); assert.equal(ui(app).pie.qmode, 'ae'); assert.deepEqual(ui(app).pie.mine, mine, 'kept');
  assert.deepEqual(Q.slotsFor(app, ctx(L('text')), ui(app).pie), Q.slotsForKind('text', {}));
});

test('v1.51 the keys the helper heard: letters go to the search, 1 to 8 choose, and the pointer on the wheel keeps it open', async () => {
  const app = await wheel(); app.state.set({ ctx: ctx(L('solid')) }); P.open(app, 0, 0, { standalone: true, onShape() {} });
  await require('../extension/app/ui/quickSearch').catalogOf(app).get(); const q = () => $('.pie-ov:not(.gone) .pie-q').value;
  for (const k of [66, 76, 85, 82, 32, 52, 48, 190, 53]) P.typed(k); assert.equal(q(), 'blur 40.5');
  P.typed(8); P.typed(8); assert.equal(q(), 'blur 40'); assert.ok($('.pie.searching')); P.typed(97); assert.equal(q(), 'blur 401');
  const row = () => [...document.querySelectorAll('.pie-ov:not(.gone) [role=option]')].findIndex((x) => x.getAttribute('aria-selected') === 'true'); for (let i = 0; i < 9; i++) P.typed(8); [69, 65, 83, 89].forEach(P.typed); const r0 = row(); P.typed(40); assert.equal(row(), r0 + 1);
  P.typed(27); assert.equal(P.isOpen(), false); P.typed(66);
  const was = QL.LOOSE; QL.LOOSE = true; // as in the plugin's own copy
  P.open(app, 0, 0, { standalone: true, onShape() {} }); const real = Date.now; Date.now = () => real() + 900;
  try {
    window.dispatchEvent(new dom.window.Event('blur')); assert.ok(P.isOpen(), 'the pointer is on it: a click on the search is no click elsewhere');
    document.documentElement.dispatchEvent(new dom.window.Event('mouseleave')); window.dispatchEvent(new dom.window.Event('blur')); assert.equal(P.isOpen(), false);
  } finally { Date.now = real; QL.LOOSE = was; }
});

test('the full panel keeps its page', async () => {
  const app = await wheel({ full: true }); S.open(app, 'slices'); assert.equal($('.qc-8'), null); assert.ok($('.qs-eight')); S.drop(app);
});
