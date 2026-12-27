'use strict';
/**
 * v1.26 MOE Quick's five looks and what came with them (docs/features/QUICK_LOOKS.md - the owner chose each on a live
 * preview): the looks only draw; a refused slice keeps the wheel; the search remembers; My pie holds effects and presets.
 * Mock / jsdom only: nothing here says what After Effects does.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
global.requestAnimationFrame = dom.window.requestAnimationFrame; global.cancelAnimationFrame = dom.window.cancelAnimationFrame;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const { createTestServices } = require('./helpers/harness');
const { createState } = require('../extension/app/ui/state');
const K = require('../extension/app/ui/quickLooks');
const P = require('../extension/app/ui/pie');
const Q = require('../extension/app/ui/quickPie');
const QS = require('../extension/app/ui/quickSearch');
const A = require('../extension/app/ui/actions');
const SC = require('../extension/app/ui/scope');

const comp = { id: 1, name: 'Main', width: 1920, height: 1080 };
const layers = (n, type = 'av') => Array.from({ length: n }, (_, i) => ({ id: i + 1, index: i + 1, name: `L${i}`, type }));
async function quick({ n = 0, pie = {}, beside = [] } = {}) {
  const t = await createTestServices(require('../dev/preview-fixture'));
  const app = { services: t.services, ran: [], toasts: [], toast: (m, ms, kind) => app.toasts.push([m, kind]), render() {},
    state: createState({ ctx: { comp, layers: layers(n), properties: [] }, args: {}, results: {}, view: 'home' }),
    env: { mode: 'quick', cs: { getExtensionID: () => 'tv.madtomato.moe.quick.window', getExtensions: (w) => w.filter((id) => beside.includes(id.split('.')[3])).map((id) => ({ id })) } },
    runTool: (id, args) => { app.ran.push([id, args]); return Promise.resolve({ status: 'success', summary: 'ok' }); } };
  t.services.settings.update({ ui: { pie } });
  await QS.catalogOf(app).get();
  return app;
}
const ev = (type, x, y, o = {}) => Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), { clientX: x, clientY: y, button: 0 }, o);
const at = (i, r = 100) => K.polar(i * 45, r);
const point = (i, r) => document.querySelector('.pie-ov').dispatchEvent(ev('pointermove', ...at(i, r)));
const key = (k) => document.dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: k }));
const $ = (s) => document.querySelector(s);
const open = (app) => P.open(app, 0, 0, { standalone: true });

test('five looks, the live screen first; an unknown one is the first one; the panel’s own pie has none', async () => {
  assert.deepEqual(K.LOOKS.map((x) => x[0]), ['screen', 'fan', 'light', 'playhead', 'halo']);
  assert.equal(K.idOf({}), 'screen'); assert.equal(K.idOf({ look: 'dial' }), 'screen'); assert.equal(K.idOf({ look: 'fan' }), 'fan');
  for (const [id] of K.LOOKS) {
    const app = await quick({ n: 1, pie: { look: id } });
    open(app);
    assert.ok($(`.pie.standalone.qk-wheel.look-${id}`), id);
    assert.equal(document.querySelectorAll('.pie-slot').length, 8);
    for (let i = 0; i < 8; i++) { point(i); assert.equal([...document.querySelectorAll('.pie-slot')].findIndex((b) => b.classList.contains('hot')), i, `${id} ${i}`); }
    P.close();
    P.open(app, 100, 100); assert.ok(!$('.qk-wheel') && $('.pie-hole'), 'the pie inside a panel is as it was'); P.close();
  }
});

test('the fan: the eight fill the circle, and the open slice covers the direction that opened it, so it never trembles', () => {
  for (let i = -1; i < 8; i++) {
    const f = K.fanAt(i);
    assert.ok(Math.abs(f.reduce((s, x) => s + x.wide, 0) - 360) < 1e-9);
    if (i >= 0) assert.ok(K.OPEN / 2 >= 22.5 && Math.abs(f[i].at - i * 45) < 1e-9);
    const o = f.map((x) => ({ a: ((x.at % 360) + 360) % 360, w: x.wide })).sort((a, b) => a.a - b.a);
    for (let k = 0; k < 8; k++) { const n = o[(k + 1) % 8], gap = ((n.a - o[k].a) + 360) % 360; assert.ok(Math.abs(gap - (n.w + o[k].w) / 2) < 1e-6, `open ${i}: slices ${k} and next touch`); }
  }
});

test('the live screen: every picture belongs to a command Quick knows, and every slice of the default wheel is drawn', () => {
  const names = Q.COMMANDS.map((c) => c[0]);
  for (const n of Object.keys(K.DEMO)) assert.ok(names.includes(n), `${n} is no command of the wheel`);
  for (const set of Object.values(Q.SETS)) for (const n of set) assert.ok(K.demoOf({ id: `ae:${n}` }), `no picture for ${n}`);
  assert.equal(K.demoOf({ id: 'fx:ADBE Gaussian Blur 2|Gaussian Blur' }), null, 'what it has no picture for keeps its name');
});

test('the lamp keeps names readable on every theme and accent', () => {
  const css = fs.readFileSync(path.join(__dirname, '../extension/css/tokens.css'), 'utf8'), B = {};
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) { const s = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim(); B[s] = Object.assign(B[s] || {}, Object.fromEntries([...m[2].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((x) => [x[1], x[2]]))); }
  let n = 0;
  for (const th of [null, 'midnight', 'black', 'light']) for (const ac of [null].concat(Object.keys(B).map((k) => (k.match(/^:root\[data-accent="(\w+)"\]$/) || [])[1]).filter(Boolean))) {
    const t = Object.assign({}, B[':root'], th && B[`:root[data-theme="${th}"]`], ac && B[`:root[data-accent="${ac}"]`], th === 'light' && ac && B[`:root[data-theme="light"][data-accent="${ac}"]`]);
    const icons = ['key', 'time', 'make', 'place'].map((k) => t[`k-${k}`]), c = K.lampColours({ accent: t.accent, ink: t['accent-ink'], text: t.text, face: t['bg-elev'], icons });
    for (const bg of [c.near, c.mid, c.far]) { assert.ok(K.contrast(t.text, bg) >= 4.5, `${th} ${ac} text on ${bg}`); for (const i of icons) assert.ok(K.contrast(i, bg) >= 3, `${th} ${ac} ${i} on ${bg}`); }
    for (const bg of [c.hot, c.hotFar]) assert.ok(K.contrast(t['accent-ink'], bg) >= 4.4, `${th} ${ac} ink on ${bg} ${K.contrast(t['accent-ink'], bg)}`);
    n++;
  }
  assert.ok(n >= 36);
});

test('the whole slice is the button; the disc never closes the wheel; a click past it does', async () => {
  const app = await quick({ n: 2 });
  open(app); const ov = $('.pie-ov'), e = at(2, 150);
  ov.dispatchEvent(ev('pointermove', ...e)); ov.dispatchEvent(ev('pointerdown', ...e)); assert.ok(P.isOpen());
  ov.dispatchEvent(ev('click', ...e));
  assert.ok(!P.isOpen()); assert.equal(app.ran[0][0], 'quick.runCommand');
  open(app); $('.pie-ov').dispatchEvent(ev('pointerdown', 160, 160)); assert.ok(!P.isOpen(), 'outside the disc');
});

test('refused: the wheel stays open and the middle says what it needs; pointing on clears it', async () => {
  const app = await quick({ pie: { qmode: 'mine', mine: ['ae:Pre-compose...', 'ae:Null Object'] } });
  open(app); point(0); document.querySelectorAll('.pie-slot')[0].click();
  assert.ok(P.isOpen()); assert.equal(app.ran.length, 0); assert.equal(app.toasts.length, 0);
  assert.ok($('.pie.refused')); assert.match($('.pie-say').textContent, /^Select a layer/);
  point(1); assert.ok(!$('.pie.refused')); assert.match($('.pie-say').textContent, /^New Null/);
  key('1'); assert.ok(P.isOpen() && $('.pie.refused'), 'a key is refused the same way');
  P.close();
});

test('a redraw waits only for a hand that is choosing: a trembling pointer still gets the real selection', async () => {
  const app = await quick({ n: 1 });
  open(app); assert.equal(P.aiming(), false);
  $('.pie-ov').dispatchEvent(ev('pointermove', 9, 4)); assert.equal(P.untouched(), false); assert.equal(P.aiming(), false);
  point(3); assert.equal(P.aiming(), true); P.close(); assert.equal(P.aiming(), false);
  assert.match(fs.readFileSync(path.join(__dirname, '../extension/app/main.js'), 'utf8'), /p\.isOpen\(\) && !p\.aiming\(\)\) app\.showQuick\(\{ still: true \}\)/);
});

test('the search remembers: Everyday first, then what was run last, MOE tools too; what is gone is left out', async () => {
  const app = await quick({ n: 1, beside: ['animate', 'look'] });
  open(app); $('.pie-centre').click();
  assert.match($('.pie-res-head').textContent, /^Everyday/); assert.ok($('[role=option]')); P.close();
  const glow = QS.results(app, 'glow').find((x) => x.kind === 'ae-effect'); glow.run({});
  const moe = QS.results(app, 'pop in').find((x) => x.tool); assert.ok(moe, 'a MOE tile'); QS.noteUse(app, moe.id, moe.name);
  const u = QS.usedOf(app); u['ffx:C:/gone.ffx'] = { n: 1, at: Date.now() + 5, name: 'gone' }; u[glow.id].at = 1; app.services.store.set(QS.USED, u);
  assert.deepEqual(QS.lately(app).map((x) => x.id), [moe.id, glow.id]);
  open(app); $('.pie-centre').click(); assert.match($('.pie-res-head').textContent, /^What you used last/);
  assert.equal($('[role=option][aria-selected=true] .pn').textContent, moe.name); P.close();
});

test('nothing by that name: it says so, offers what is used, and Enter runs nothing until one is picked', async () => {
  const app = await quick({ n: 1 });
  open(app); const i = $('.pie-q'); i.value = 'qqzzx'; i.dispatchEvent(ev('input'));
  assert.match($('.pie-res-head').textContent, /^Nothing is called “qqzzx”/); assert.ok(!$('[aria-selected=true]'));
  key('Enter'); assert.ok(P.isOpen() && !app.ran.length);
  key('ArrowDown'); key('Enter'); assert.equal(app.ran.length, 1); assert.ok(!P.isOpen());
});

test('a list that opens under a still pointer keeps its first row for Enter; a hand that moves picks', async () => {
  const app = await quick({ n: 1 });
  open(app); $('.pie-ov').dispatchEvent(ev('pointermove', 5, 5)); $('.pie-centre').click();
  const rows = [...document.querySelectorAll('[role=option]')]; assert.ok(rows.length > 2);
  rows[2].dispatchEvent(ev('pointermove', 5, 5)); assert.equal(rows[0].getAttribute('aria-selected'), 'true');
  rows[2].dispatchEvent(ev('pointermove', 5, 9)); assert.equal(rows[2].getAttribute('aria-selected'), 'true');
  P.close();
});

test('My pie holds effects and presets: the ref is enough to name it and to run it, in Quick alone too', async () => {
  const app = await quick({ n: 2 });
  const fx = A.resolve('fx:ADBE Gaussian Blur 2|Gaussian Blur'), pr = A.resolve('pr:C:\\Presets\\Text\\Fade Up.ffx');
  assert.equal(fx.label, 'Gaussian Blur'); assert.equal(pr.label, 'Fade Up');
  for (const a of [fx, pr]) { assert.equal(SC.missing(app, a), ''); assert.ok(a.ready(app).ok); a.run(app); }
  assert.deepEqual(app.ran, [['quick.applyEffect', { matchName: 'ADBE Gaussian Blur 2', effectName: 'Gaussian Blur', target: 'layers' }], ['quick.applyPreset', { path: 'C:\\Presets\\Text\\Fade Up.ffx', presetName: 'Fade Up' }]]);
  assert.equal(A.resolve('fx:'), null);
  app.state.set({ ctx: { comp, layers: [], properties: [] } }); assert.equal(fx.ready(app).ok, false);
  for (const it of QS.aeItems(app)) assert.equal((A.resolve(Q.refOf(it)) || {}).label !== undefined, true, it.name);
  // the picker finds them, and a slice is never offered what cannot run here
  const H = require('../extension/app/ui/views/quickHome');
  assert.ok(H.pickItems(app, 'glow', null).some((x) => /^fx:/.test(x.ref)));
  for (const q of ['glow', 'ease', 'grid', 'fade']) for (const x of H.pickItems(app, q, null)) assert.equal(SC.missing(app, A.resolve(x.ref)), '', x.ref);
});

test('the answer promises only what is known: on what, and Ctrl+Z only where it takes it back', async () => {
  const app = await quick({ n: 3 }), s = (r, m) => { const p = Q.picked(app, A.resolve(r), m); return [p.name, p.on, p.undo]; };
  assert.deepEqual(s('ae:Duplicate'), ['Duplicate', 'on 3 layers', true]);
  assert.deepEqual(s('ae:Null Object'), ['New Null', '', true]);
  assert.deepEqual(s('ae:Select All'), ['Select All', '', false], 'a selection is not undone');
  assert.deepEqual(s('ae:Pre-compose...'), ['Pre-compose', '', false], 'its own window may be cancelled');
  assert.deepEqual(s('fx:ADBE Glo2|Glow'), ['Glow', 'on 3 layers', true]);
  assert.deepEqual(s('fx:ADBE Glo2|Glow', { adjustment: true }), ['Glow', 'on a new adjustment layer', true]);
  assert.equal(Q.picked(app, { name: 'Open Layer', kind: 'ae-command', command: 'Open Layer' }).undo, false, 'a command it knows nothing about');
});

test('the shape holds a wheel on a 300 % screen', () => {
  const shape = require('../extension/core/platform/shapeWin'), b = { left: 9, top: 16, width: 312, height: 312 };
  const p = shape.partOf(b, 156, 156, 3); assert.ok(p.r > 400);
  assert.equal(shape.spec([p]).split(',').length, 5);
  assert.match(shape.script(), new RegExp(`rr > ${shape.MAX_R}\\b`));
});

test('the window waits for its answer: a run that begins a moment late does not lose it', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/shell.js'), 'utf8');
  assert.match(src, /!st\.toast \? \(app\.quickPicked \? 900 : 0\) : st\.toastKind && st\.toastKind !== 'ok' \? 3200 : 1500/);
  assert.match(src, /if \(!st\.toast && \(services\.executor\.running \|\| app\.state\.get\(\)\.toast\)\) \{ tick\(\); return; \}/);
});

test('the full panel has MOE Quick’s window but no Quick Home: Settings chooses the look', async () => {
  const app = await quick({ n: 1 }); app.env.mode = 'panel'; app.applyAppearance = () => {}; app.scheduleRender = () => {};
  const el = document.createElement('div'); el.append(...[].concat(require('../extension/app/ui/views/settings').render(app)).filter(Boolean));
  const s = el.querySelector('[data-key="set-pie-look"]'); assert.ok(s, 'the choice is there');
  assert.equal(s.options.length, 5); assert.equal(s.value, 'screen');
  s.value = 'halo'; s.dispatchEvent(new dom.window.Event('change'));
  assert.equal(app.services.settings.get().ui.pie.look, 'halo');
});

test('the Timeline look: a slice ends before the keyframes of the ring, so no name lies on one', () => {
  const css = fs.readFileSync(path.join(__dirname, '../extension/css/app.css'), 'utf8'), m = /\.look-playhead \.pie-slot \{ width: (\d+)px;[^}]*margin: -26px 0 0 -(\d+)px/.exec(css);
  assert.ok(m, 'its own width'); assert.equal(Number(m[1]), 2 * Number(m[2]), 'in the middle');
  assert.ok(K.create('playhead', { hold: true }).r + Number(m[2]) <= 134 - 6.5, 'the ring of keyframes is at 134, each 6.5 to a side');
});
