'use strict';
/**
 * v1.27 a name with its number, and a slice pulled for it (docs/features/QUICK_NUMBERS.md - the owner approved both on a live
 * preview, 2026-12-26). The real host .jsx on the mock and the real wheel in jsdom: nothing here says what After Effects does.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
global.requestAnimationFrame = dom.window.requestAnimationFrame; global.cancelAnimationFrame = dom.window.cancelAnimationFrame;
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;

const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const { createState } = require('../extension/app/ui/state');
const AM = require('../extension/features/quickapply/amounts');
const K = require('../extension/app/ui/quickLooks');
const P = require('../extension/app/ui/pie');
const Q = require('../extension/app/ui/quickPie');
const QS = require('../extension/app/ui/quickSearch');
const SC = require('../extension/app/ui/scope');

const BLUR = 'ADBE Gaussian Blur 2';
const three = (effectsOptions) => { const f = studioComp([1, 2, 3].map((n) => ({ name: `Card ${n}`, selected: n < 3, transform: TA({ pos: [n * 300, 300] }) })), { comp: { name: 'Main' } }); if (effectsOptions) f.comp.effectsOptions = effectsOptions; return createTestServices(f); };
const layer = (t, n) => t.env.project.activeItem._layers.find((l) => l.name === n);
const tr = (t, n, mn) => layer(t, n).property('ADBE Transform Group').property(mn);
const fx = (t, n) => layer(t, n).property('ADBE Effect Parade')._children;
const run = (t, id, args) => t.services.executor.run(id, args, { origin: 'user' });
const why = (r) => JSON.stringify([r.errors, r.reasons, r.verification]);

test('the words: a number with or without a space, a unit, Arabic digits, colours, and what is only a name', () => {
  const v = (q) => { const p = AM.parse(q); return p && [p.words, p.value]; };
  assert.deepEqual(v('blur 40'), ['blur', 40]); assert.deepEqual(v('blur40'), ['blur', 40]); assert.deepEqual(v('blur 40px'), ['blur', 40]);
  assert.deepEqual(v('opacity 50%'), ['opacity', 50]); assert.deepEqual(v('rotate -45'), ['rotate', -45]); assert.deepEqual(v('scale .5'), ['scale', 0.5]);
  assert.deepEqual(v('توهج ٦٠'), ['توهج', 60]); assert.deepEqual(v('توهج٦٠'), ['توهج', 60]); assert.deepEqual(v('شفافية ٣٣٫٥٪'), ['شفافية', 33.5]);
  for (const q of ['blur', 'blur -', '50', '#fff', '4-color gradient', '']) assert.equal(AM.parse(q), null, q);
  assert.equal(AM.parse('fill #ff5a3c').colour, '#ff5a3c'); assert.equal(AM.parse('fill #F53').colour, '#ff5533'); assert.equal(AM.parse('fill ff5a3c').colour, '#ff5a3c');
  assert.equal(AM.parse('fill #ff5a').partial, '#ff5a'); assert.equal(AM.parse('fill #ff5a3c9'), null);
  assert.deepEqual([AM.parse('opacity 100000').value, AM.parse('opacity 100000').colour], [100000, '#100000'], 'six digits may be either');
  for (const [w, n] of [['opacity', 'Opacity'], ['op', 'Opacity'], ['t', 'Opacity'], ['s', 'Scale'], ['r', 'Rotation'], ['rotate', 'Rotation'], ['الحجم', 'Scale'], ['شفافية', 'Opacity'], ['دوران', 'Rotation']]) assert.deepEqual(AM.valuesFor(w).map((x) => x.name), [n], w);
  assert.deepEqual(AM.valuesFor('blur'), []);
});

test('the table: what After Effects 26.5.3 answered for each effect it holds; the rest is marked unread and has no match name', () => {
  const T = require('./fixtures/ae-main-params.json');
  for (const [mn, s] of Object.entries(AM.EFFECTS)) {
    assert.equal(!!s.unread, !T[mn], `${mn}: unread is what the recording does not hold`);
    for (const p of s.params) {
      if (!T[mn]) { assert.equal(p.mn, '', `${mn}: no match name without evidence`); continue; }
      const r = T[mn].find((x) => x.name === p.name);
      assert.ok(r && r.matchName === p.mn, `${mn} ${p.name}`);
      if (s.colour) assert.equal(r.type, 'COLOR'); else assert.ok(s.min >= r.min && s.max <= r.max, `${mn}: ${s.min}..${s.max} inside ${r.min}..${r.max}`);
    }
    if (!s.colour) assert.ok(s.from >= s.low && s.from <= s.max && s.top > s.low, mn);
  }
});

test('quick.applyEffect with a number: one undo step, read back; on an adjustment layer too; a colour for Fill', async () => {
  const t = await three(), n0 = t.env.undo.entries.length;
  const r = await run(t, 'quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', amount: 40 });
  assert.equal(r.status, 'success', why(r)); assert.match(r.summary, /40 on 2 layer/);
  assert.deepEqual(['Card 1', 'Card 2', 'Card 3'].map((n) => fx(t, n).length), [1, 1, 0]);
  assert.equal(fx(t, 'Card 1')[0].property('Blurriness').value, 40);
  assert.equal(t.env.undo.entries.length - n0, 1); assert.match(String(t.env.undo.entries.at(-1).name || t.env.undo.entries.at(-1)), /40$/);
  const a = await run(t, 'quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', amount: 12, target: 'adjustment' });
  assert.equal(a.status, 'success', why(a));
  const adj = t.env.project.activeItem._layers.find((l) => l.adjustmentLayer); assert.equal(adj.property('ADBE Effect Parade')._children[0].property('Blurriness').value, 12);
  t.env.project.activeItem._layers.forEach((l) => { l.selected = /Card [12]/.test(l.name); }); // After Effects selects the layer it has just made
  const f = await run(t, 'quick.applyEffect', { matchName: 'ADBE Fill', effectName: 'Fill', colour: '#ff5a3c' });
  assert.equal(f.status, 'success', why(f)); assert.deepEqual([...fx(t, 'Card 1')[1].property('Color').value].slice(0, 3).map((v) => Math.round(v * 255)), [255, 90, 60]);
  const m = await run(t, 'quick.applyEffect', { matchName: 'ADBE Mosaic', effectName: 'Mosaic', amount: 24 });
  assert.equal(m.status, 'success', why(m)); assert.deepEqual(['Horizontal Blocks', 'Vertical Blocks'].map((p) => fx(t, 'Card 1')[2].property(p).value), [24, 24]);
  assert.equal(t.env.undo.mismatch || 0, 0);
  // without a number it is what it was
  const p = await run(t, 'quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur' }); assert.equal(p.status, 'success', why(p));
});

test('refused before anything is written: a number the effect does not take, no number for it, a colour that is not one', async () => {
  const t = await three();
  for (const [args, re] of [[{ matchName: 'ADBE Noise', amount: 400 }, /goes from 0 to 100/], [{ matchName: 'ADBE Ramp', amount: 4 }, /no number/], [{ matchName: BLUR, colour: '#ff0000' }, /no colour/], [{ matchName: 'ADBE Fill', colour: 'red' }, /six digits/]]) {
    const r = await run(t, 'quick.applyEffect', args); assert.notEqual(r.status, 'success'); assert.match(why(r), re);
  }
  assert.equal(fx(t, 'Card 1').length, 0);
});

test('a parameter with another name: found by its match name (another language), or everything is taken off and the list is given', async () => {
  const ar = await three({ locale: 'xx' });
  const r = await run(ar, 'quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', amount: 40 });
  assert.equal(r.status, 'success', why(r)); assert.equal(fx(ar, 'Card 1')[0]._children[0].value, 40);
  const fl = await run(ar, 'quick.applyEffect', { matchName: 'ADBE Fill', effectName: 'Fill', colour: '#0000ff' }); assert.equal(fl.status, 'success', why(fl));
  for (const target of ['layers', 'adjustment']) {
    const t = await three({ dropParams: ['Blurriness'] }), items = t.env.project._items.length;
    const b = await run(t, 'quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', amount: 40, target });
    assert.notEqual(b.status, 'success'); assert.match(why(b), /has no \\?"Blurriness\\?".*Blur Dimensions/);
    assert.deepEqual([fx(t, 'Card 1').length, fx(t, 'Card 2').length, t.env.project.activeItem.numLayers, t.env.project._items.length], [0, 0, 3, items], target);
  }
});

test('quick.setValue: static, animated (a key at the playhead, on a frame), mirrored; an expression or a lock is left out and named', async () => {
  const t = await three(), comp = t.env.project.activeItem;
  let r = await run(t, 'quick.setValue', { prop: 'opacity', value: 50 });
  assert.equal(r.status, 'success', why(r)); assert.deepEqual(['Card 1', 'Card 2', 'Card 3'].map((n) => tr(t, n, 'ADBE Opacity').value), [50, 50, 100]);
  const o = tr(t, 'Card 1', 'ADBE Opacity'); o.setValueAtTime(0, 0); o.setValueAtTime(2, 100);
  comp.time = 1.013; const n0 = t.env.undo.entries.length;
  r = await run(t, 'quick.setValue', { prop: 'opacity', value: 25 });
  assert.equal(r.status, 'success', why(r)); assert.equal(o.numKeys, 3); assert.equal(t.env.undo.entries.length - n0, 1);
  const fd = comp.frameDuration, at = o.keyTime(2); assert.ok(Math.abs(at / fd - Math.round(at / fd)) < 1e-6, 'on a frame'); assert.equal(o.keyValue(2), 25); assert.match(r.summary, /1 with a keyframe/);
  tr(t, 'Card 2', 'ADBE Scale').setValue([-80, 80]);
  r = await run(t, 'quick.setValue', { prop: 'scale', value: 120 });
  assert.equal(r.status, 'success', why(r)); assert.deepEqual([...tr(t, 'Card 2', 'ADBE Scale').value], [-120, 120]); assert.deepEqual([...tr(t, 'Card 1', 'ADBE Scale').value], [120, 120]);
  const rot = tr(t, 'Card 1', 'ADBE Rotate Z'); rot.expression = 'time*10'; 
  r = await run(t, 'quick.setValue', { prop: 'rotation', value: -45 });
  assert.equal(r.status, 'success', why(r)); assert.equal(tr(t, 'Card 2', 'ADBE Rotate Z').value, -45); assert.equal(rot.expression, 'time*10'); assert.match(r.summary, /left out: Card 1 has an expression on Rotation/);
  tr(t, 'Card 2', 'ADBE Rotate Z').expression = '5'; const n1 = t.env.undo.entries.length;
  r = await run(t, 'quick.setValue', { prop: 'rotation', value: 10 }); assert.notEqual(r.status, 'success'); assert.match(why(r), /Card 1 has an expression.*Card 2 has an expression/); assert.equal(t.env.undo.entries.length, n1, 'no empty undo step');
  layer(t, 'Card 1').locked = true;
  r = await run(t, 'quick.setValue', { prop: 'opacity', value: 80 }); assert.equal(tr(t, 'Card 2', 'ADBE Opacity').value, 80); assert.equal(o.numKeys, 3, 'the locked one is not touched');
  r = await run(t, 'quick.setValue', { prop: 'opacity', value: 180 }); assert.match(why(r), /goes from 0 to 100/);
  assert.equal(t.env.undo.mismatch || 0, 0);
});

test('quick.easeKeys: Easy Ease with your influence, both sides or one, and Restore puts the ease back', async () => {
  const t = await createTestServices(require('../dev/preview-fixture'));
  const r = await run(t, 'quick.easeKeys', { sides: 'out', influence: 80 });
  assert.equal(r.status, 'success', why(r));
  const k = r.result.targets[0]; assert.ok(k.after.every((x) => x.outInterp === 'HOLD' || x.easeOut.every((e) => Math.abs(e.influence - 80) < 0.01)));
  assert.deepEqual(k.after.map((x) => x.easeIn), k.before.map((x) => x.easeIn), 'the other side is left');
  assert.ok((await t.services.executor.restore(r.checkpointId)).ok, 'Restore puts it back');
  assert.ok(!t.services.registry.search('ease').some((x) => x.id === 'quick.easeKeys') && !t.services.registry.search('').some((x) => /setValue|easeKeys/.test(x.id)), 'no second result in Ctrl+K');
});

/* ---------- the wheel and its search ---------- */
async function quick({ n = 2, pie = {}, keys = 0 } = {}) {
  const t = await createTestServices(require('../dev/preview-fixture'));
  const layers = Array.from({ length: n }, (_, i) => ({ id: i + 1, index: i + 1, name: `L${i}`, type: 'av' }));
  const app = { services: t.services, ran: [], toasts: [], toast: (m, ms, kind) => app.toasts.push([m, kind]), render() {}, answer: { status: 'success', summary: 'ok' },
    state: createState({ ctx: { comp: { id: 1, name: 'Main', width: 1920, height: 1080 }, layers, properties: keys ? [{ selectedKeys: Array.from({ length: keys }, (_, i) => i + 1) }] : [] }, args: {}, results: {}, view: 'home' }),
    env: { mode: 'quick', cs: { getExtensionID: () => 'tv.madtomato.moe.quick.window', getExtensions: () => [] } },
    runTool: (id, args, o) => { app.ran.push([id, args, o.label]); return Promise.resolve(app.answer); } };
  t.services.settings.update({ ui: { pie } });
  await QS.catalogOf(app).get();
  const cat = QS.catalogOf(app).data; cat.effects.forEach((e) => { e.n = { [BLUR]: 'Gaussian Blur', 'ADBE Glo2': 'Glow', 'ADBE Fill': 'Fill' }[e.m] || e.n; }); // the mock names an effect after its match name
  if (!cat.commands.includes('Easy Ease')) cat.commands.push('Easy Ease', 'Easy Ease In', 'Easy Ease Out');
  return app;
}
const MINE = { qmode: 'mine', mine: [`fx:${BLUR}|Gaussian Blur`, 'ae:Null Object', 'fx:ADBE Glo2|Glow', 'fx:ADBE Fill|Fill', 'ae:Duplicate', 'ae:Solid...', 'ae:Text', 'ae:Select All'] };
const ev = (type, x, y, o = {}) => Object.assign(new dom.window.Event(type, { bubbles: true, cancelable: true }), { clientX: x, clientY: y, button: 0, buttons: 1 }, o);
const key = (k, o = {}) => document.dispatchEvent(Object.assign(new dom.window.Event('keydown', { bubbles: true, cancelable: true }), { key: k }, o));
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const open = (app) => P.open(app, 0, 0, { standalone: true });
const type = (v) => { const i = $('.pie-q'); i.value = v; i.dispatchEvent(ev('input')); };
const rows = () => $$('[role=option]').map((r) => `${r.querySelector('.pn').textContent}|${(r.querySelector('.pie-am') || {}).textContent || ''}`);

test('typed: the things that take the number, each with it; Enter runs that; a name with digits is still found', async () => {
  const app = await quick(), blurs = QS.catalogOf(app).data.effects; blurs.push({ n: 'Directional Blur', m: 'ADBE Motion Blur', c: '' }, { n: 'Fast Box Blur', m: 'ADBE Box Blur2', c: '' });
  blurs.unshift(blurs.pop()); // whatever the order After Effects lists them in
  open(app); type('blur 40'); assert.equal(rows()[0], 'Gaussian Blur|40'); assert.match($('.pie-res-item .ws').textContent, /^Blurriness/); assert.match($('.pie-res-foot').textContent, /on 2 layers.*adjustment layer/);
  key('Enter'); assert.ok(!P.isOpen()); assert.deepEqual(app.ran, [['quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', target: 'layers', amount: 40 }, 'Gaussian Blur 40']]);
  assert.deepEqual(app.quickPicked, { name: 'Gaussian Blur 40', on: 'on 2 layers', undo: true });
  open(app); type('توهج ٦٠'); assert.equal(rows()[0], 'Glow|60'); key('Enter', { ctrlKey: true }); assert.equal(app.ran[1][1].target, 'adjustment'); assert.equal(app.quickPicked.on, 'on a new adjustment layer');
  open(app); type('opacity 150'); assert.equal(rows()[0], 'Opacity|100%', 'the row shows the number it will really use'); key('Enter'); assert.deepEqual(app.ran[2].slice(0, 2), ['quick.setValue', { prop: 'opacity', value: 100 }]);
  open(app); type('fill #ff5a'); assert.deepEqual(rows(), ['Fill|#ff5a']); key('Enter'); assert.ok(P.isOpen() && app.ran.length === 3, 'half a colour runs nothing');
  type('fill #ff5a3c'); assert.deepEqual(rows(), ['Fill|#ff5a3c']); key('Enter'); assert.deepEqual(app.ran[3][1], { matchName: 'ADBE Fill', effectName: 'Fill', target: 'layers', colour: '#ff5a3c' });
  open(app); type('gaussian blur'); assert.equal(rows()[0], 'Gaussian Blur|', 'without a number it is as it was'); key('Enter'); assert.equal(app.ran[4][1].amount, undefined);
  open(app); type('zzqq 40'); assert.match($('.pie-res-head').textContent, /^Nothing is called “zzqq 40”/); P.close();
  assert.ok(!Object.keys(QS.usedOf(app)).some((x) => /^value:/.test(x)));
});

test('typed on keys: Easy Ease with its influence, and the footer counts keys', async () => {
  const app = await quick({ keys: 4 });
  open(app); type('easy ease 60'); assert.equal(rows()[0], 'Easy Ease|60%'); assert.match($('.pie-res-foot').textContent, /on 4 keys/); key('Enter');
  assert.deepEqual(app.ran[0].slice(0, 2), ['quick.easeKeys', { sides: 'both', influence: 60 }]); assert.equal(app.quickPicked.on, 'on 4 keys');
  for (const id of ['quick.setValue', 'quick.easeKeys']) assert.equal(SC.refuses(app, id), '', `${id} is MOE Quick's own: it runs in Quick alone`);
});

test('the answer says on how many it landed when some were left out, and that it is a key', async () => {
  const app = await quick(); app.answer = { status: 'success', summary: 'x', result: { set: [{ key: true }], skipped: ['L1 has an expression on Opacity'] } };
  open(app); type('opacity 50'); key('Enter'); await new Promise((r) => setTimeout(r, 0));
  assert.equal(app.quickPicked.on, 'on 1 of 2 layers, as a key');
});

const pointAt = (i, r = 105) => K.polar(i * 45, r);
const painted = () => new Promise((r) => setTimeout(r, 25)); // a drag paints at most once per 16 ms
/** Press slice i and move outward by px, in steps. */
async function pull(i, px, o = {}) {
  const [x, y] = pointAt(i), [ux, uy] = K.polar(i * 45, 1), ov = $('.pie-ov');
  ov.dispatchEvent(ev('pointermove', x, y, { buttons: 0 })); ($$('.pie-slot')[i]).dispatchEvent(ev('pointerdown', x, y));
  for (let d = 5; d <= px; d += 5) window.dispatchEvent(ev('pointermove', x + ux * d, y + uy * d, o));
  await painted();
  return { up: () => { window.dispatchEvent(ev('pointerup', x + ux * px, y + uy * px, { buttons: 0 })); $$('.pie-slot')[i] && $$('.pie-slot')[i].dispatchEvent(ev('click', x, y)); } };
}
const num = () => $('.pie-say.val b') && $('.pie-say.val b').textContent;

test('pulled: only the slices that take a number show the dots; the number grows, nothing runs until the release, then once', async () => {
  for (const [look] of K.LOOKS) {
    const app = await quick({ pie: Object.assign({ look }, MINE) });
    open(app); assert.equal($$('.pie-grip').length, 2, `${look}: Gaussian Blur and Glow, not Fill (a colour) or a command`);
    const p = await pull(0, 60); assert.equal(num(), '80', `${look}: 20 to start and a pixel each`); assert.ok($('.pie.pulling') && $('.pie-level').getAttribute('d')); assert.equal(app.ran.length, 0);
    p.up(); assert.ok(!P.isOpen()); assert.deepEqual(app.ran, [['quick.applyEffect', { matchName: BLUR, effectName: 'Gaussian Blur', target: 'layers', amount: 80 }, 'Gaussian Blur 80']]);
    assert.equal(app.quickPicked.name, 'Gaussian Blur 80');
  }
});

test('a press that trembles is still a click; Ctrl is fine; inward goes down to nothing; Esc puts the slice back', async () => {
  const app = await quick({ pie: MINE });
  open(app); (await pull(0, 5)).up(); assert.ok(!P.isOpen()); assert.deepEqual(app.ran.map((x) => x[1]), [{ matchName: BLUR, effectName: 'Gaussian Blur', target: 'layers' }], 'a plain click, once');
  open(app); await pull(0, 50, { ctrlKey: true }); assert.equal(num(), '30'); key('Escape');
  assert.ok(P.isOpen() && !$('.pie.pulling') && !num() && !$('.pie-level').getAttribute('d'), 'Esc ends the pull, not the wheel'); assert.match($('.pie-say').textContent, /^Gaussian Blur/);
  window.dispatchEvent(ev('pointerup', 0, 0, { buttons: 0 })); $$('.pie-slot')[0].dispatchEvent(ev('click', ...pointAt(0))); assert.equal(app.ran.length, 1, 'the release after Esc runs nothing');
  const [x, y] = pointAt(0), ov = $('.pie-ov'); $$('.pie-slot')[0].dispatchEvent(ev('pointerdown', x, y)); for (let d = 5; d <= 40; d += 5) window.dispatchEvent(ev('pointermove', x, y + d)); await painted(); assert.equal(num(), '0'); key('3'); assert.ok(P.isOpen(), 'the keys rest during a pull');
  P.close(); window.dispatchEvent(ev('pointerup', x, y + 40, { buttons: 0 })); assert.equal(app.ran.length, 1, 'the window lost the attention: nothing runs'); assert.ok(ov);
  open(app); (await pull(4, 60)).up(); if (P.isOpen()) P.close(); assert.equal(app.ran.at(-1)[0], 'quick.runCommand', 'a slice with no number: a click, as before');
});

test('Easy Ease on the wheel of the selected keys can be pulled', async () => {
  const app = await quick({ keys: 2 });
  open(app); assert.equal($$('.pie-grip').length, 3, 'Easy Ease, In and Out'); (await pull(0, 30)).up();
  assert.deepEqual(app.ran[0].slice(0, 2), ['quick.easeKeys', { sides: 'both', influence: 63 }]);
  const none = await quick({ keys: 0 }); open(none); assert.equal($$('.pie-grip').length, 0, 'nothing to pull on the wheel of layers'); P.close();
  // a pull in the panel's own pie does not exist
  P.open(app, 100, 100); assert.equal($$('.pie-grip').length, 0); P.close();
});
