'use strict';
/**
 * v1.36 Entry's touches on the other pages (docs/features/PAGE_TOUCHES.md): trying a choice changes nothing, every number has
 * its words, and the bar that knows what is in the comp replaces it in place. Mock After Effects: this proves MOE's logic,
 * not After Effects' own behaviour.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { pretendToBeVisual: true });
Object.assign(global, { window: dom.window, document: dom.window.document, Node: dom.window.Node, HTMLElement: dom.window.HTMLElement, getComputedStyle: dom.window.getComputedStyle, requestAnimationFrame: () => 1, cancelAnimationFrame() {} });
const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'measureText' ? () => ({ width: 10 }) : noop), apply: () => noop, set: () => true });
dom.window.HTMLCanvasElement.prototype.getContext = () => noop;
test.after(() => dom.window.close());

const { createTestServices } = require('./helpers/harness');
const { createState } = require('../extension/app/ui/state');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const NW = require('../extension/app/ui/numberWords');
const PB = require('../extension/app/ui/pageBar');
const TO = require('../extension/app/ui/tryOn');
const SC = require('../extension/app/ui/scrub');
const S = require('../extension/core/schema');
const LIB = require('../extension/app/ui/studio/library');
const SEC = (id) => require('../extension/app/ui/studio/sections').byId(id);

const textLayer = (name, text) => ({ name, matchName: 'ADBE Text Layer', kind: 'text', text, selected: true, transform: TA({ pos: [500, 500] }) });
async function setup(plug, view, layers) {
  PB.forget();
  const list = layers || Array.from({ length: 2 }, (_, i) => ({ name: `Card ${i + 1}`, selected: true, transform: TA({ pos: [400 + i * 300, 540] }) }));
  const r = await createTestServices(studioComp(list, { comp: { time: 1 } })), said = [], calls = [];
  r.env.undo.menu = true;
  const real = r.services.host.call; r.services.host.call = (op, a, o) => { calls.push(op); return real(op, a, o); };
  const views = { counter: require('../extension/app/ui/views/counter'), backgrounds: { render: (a) => LIB.render(a, SEC('backgrounds')) }, layout: { render: (a) => LIB.render(a, SEC('layout')) } };
  const app = { services: r.services, env: { mode: 'panel', panel: plug }, state: createState({ ctx: await r.services.executor.readContext(), studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, update: {}, view }),
    toast: (m) => said.push(m), go() {}, render() {}, scheduleRender() {}, applyDensity() {} };
  app.pageBody = Object.assign((a, id) => [views[id] ? views[id].render(a) : null], { has: (id) => !!views[id] });
  app.refreshContext = async () => { app.state.set({ ctx: await r.services.executor.readContext() }); };
  app.runTool = async (id, args, o = {}) => { const x = await r.services.executor.run(id, args, { at: o.at }); await app.refreshContext(); return x; };
  const comp = r.env.project.activeItem;
  const page = () => { document.body.textContent = ''; const el = TO.pageOf(app); document.body.appendChild(el); return el; };
  const names = () => comp._layers.map((l) => l.name);
  const pick = async (...ns) => { comp._layers.forEach((l) => { l.selected = ns.includes(l.name); }); await app.refreshContext(); };
  const spec = (tool, args, label) => ({ tool, label, args: Object.assign(S.defaults(r.services.registry.get(tool).params), args) });
  const mode = (sp) => PB.look(app, app.state.get(), sp, { ok: true }).mode;
  return Object.assign(r, { app, said, calls, comp, page, names, pick, spec, mode });
}
const PAGES = [['animate', 'cc-move'], ['animate', 'cc-text'], ['animate', 'counter'], ['mograph', 'layout'], ['design', 'backgrounds'], ['design', 'cc-design'], ['look', 'cc-looks'], ['look', 'cc-styles']];
const words = (el) => el.textContent.replace(/\s+/g, ' ').trim();

test('small words: a time is counted in the frames of the comp that is open, every other number says what it means', () => {
  NW.setRate(25); assert.equal(NW.wordsOf('any-time', 's')(2), '50 f');
  NW.setRate(60); assert.equal(NW.wordsOf('any-time', 's')(2), '120 f'); assert.equal(NW.WORDS['mb-d-frames'](30), '0.50 s');
  NW.setRate(0); NW.setRate('x'); assert.equal(NW.rate(), 60, 'a wrong rate is not taken'); NW.setRate(25);
  for (const [k, f] of Object.entries(NW.WORDS)) for (const v of [-180, -1, 0, 0.1, 1, 7, 50, 100, 300, 5000]) { const w = f(v); assert.ok(typeof w === 'string' && w.length <= 20 && !/NaN|undefined|Infinity/.test(w), `${k} ${v}: ${w}`); }
  assert.equal(NW.wordsOf('unknown', '%')(5), '', 'no words are invented');
});

for (const [plug, view] of PAGES) test(`${view}: a choice can be tried on the page's own stage, and trying changes nothing`, async () => {
  const layers = view === 'cc-text' || view === 'counter' ? [textLayer('Title A', 'Hello'), textLayer('Title B', 'World')] : null;
  const t = await setup(plug, view, layers);
  const el = t.page();
  assert.equal(el.querySelectorAll('.ky:not(.fine)').length, 0, 'one slider for every number, with its words');
  const cells = [...el.querySelectorAll(TO.CELLS)].filter(TO.canTry);
  assert.ok(cells.length >= 2, `${cells.length} choices`);
  const store = JSON.stringify(t.services.store.data || {}), sets = [], set = t.services.store.set;
  t.services.store.set = (k, v) => { sets.push(k); return set(k, v); };
  const st = JSON.stringify(Object.assign({}, t.app.state.get(), { ctx: null })), calls = t.calls.length;
  let shown = 0, none = [];
  for (const c of cells) { const p = TO.picture(t.app, c); if (p) { shown++; assert.ok(p.el.querySelector('.try-b b').textContent, 'it is named'); assert.ok(p.el.childNodes.length > 1, 'with a picture'); assert.ok(document.contains(p.host)); } else none.push(c.getAttribute('data-key')); }
  assert.ok(shown >= Math.min(cells.length, 4), `${shown} of ${cells.length} play; not: ${none.join(' ')}`);
  assert.deepEqual(sets, [], 'nothing is saved'); assert.equal(JSON.stringify(t.services.store.data || {}), store);
  assert.equal(JSON.stringify(Object.assign({}, t.app.state.get(), { ctx: null })), st, 'your page is as it was');
  assert.equal(t.calls.length, calls, 'After Effects is not asked');
});

test('trying a page never takes the place of the bars on screen: your bar still writes yours', () => {
  const mk = (got) => { const i = document.createElement('input'), b = document.createElement('div'); i.value = '5'; b.setAttribute('data-key', 'same'); b.appendChild(i); SC.attach(i, { surface: b, step: 1, min: 0, max: 10, reset: 2, live() {}, commit: (v) => got.push(v) }); return b; };
  const dbl = (el) => el.dispatchEvent(new dom.window.MouseEvent('dblclick', { bubbles: true }));
  const yours = [], dry = [], bar = mk(yours); document.body.textContent = ''; document.body.appendChild(bar);
  SC.muted(() => mk(dry)); dbl(bar); assert.deepEqual([yours, dry], [[2], []]);
  assert.throws(() => SC.muted(() => { throw new Error('x'); }));
  const next = []; mk(next); dbl(bar); assert.equal(next.length, 1, 'an error inside does not leave it muted: the newest render wins again');
});

test('the dry copy cannot reach After Effects or run a tool', async () => {
  const t = await setup('animate', 'counter', [textLayer('A', '1')]), a = TO.dry(t.app), n = t.calls.length;
  await assert.rejects(a.services.host.call('context.get', {}), { code: 'DRY' });
  await assert.rejects(a.services.executor.run('quick.counter', {}), { code: 'DRY' });
  assert.equal(await a.runTool('quick.counter', {}), null); assert.equal(t.calls.length, n);
  a.services.store.set('counter', { to: 7 }); assert.deepEqual(a.services.store.get('counter'), { to: 7 }); assert.notDeepEqual(t.services.store.get('counter', null), { to: 7 });
});

/* ---------- the bar ---------- */
const CASES = [
  ['quick.counter', { to: 100 }, { to: 200 }, true], ['text.title', { titleId: 'glide' }, { titleId: 'rise' }, true],
  ['design.style', { style: 'softShadow' }, { style: 'deepShadow' }], ['design.background', { motion: 'drift' }, { motion: 'orbit' }],
  ['design.template', { template: 'lowerThird' }, { template: 'titleCard' }], ['glass.thick', { look: 'clear' }, { look: 'prism' }], ['glass.apply', { look: 'frosted' }, { look: 'clear' }]
];
for (const [tool, A, B, text] of CASES) test(`${tool}: Apply → Applied → Update in its place → Remove leaves the comp as it was`, async () => {
  const t = await setup('animate', 'cc-text', text ? [textLayer('Title A', 'Hello'), textLayer('Title B', 'World')] : null);
  const P = t.services.registry.get(tool).params, idOf = (k, v) => { const o = (P[k] || {}).options; if (!o) return v; const vals = o.map((x) => (x && x.value !== undefined ? x.value : x)); return vals.includes(v) ? v : vals[v === Object.values(A)[0] ? 0 : 1]; };
  const fix = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, idOf(k, v)]));
  const a = t.spec(tool, fix(A), 'One'), b = t.spec(tool, fix(B), 'Two');
  const was = t.names(), sel = () => t.comp._layers.filter((l) => l.selected).map((l) => l.name), sel0 = sel();
  assert.equal(t.mode(a), 'go');
  const r = await PB.apply(t.app, a); assert.equal(r.status, 'success', JSON.stringify(r.errors || r.reasons)); assert.equal(t.mode(a), 'is');
  const n1 = t.names().length;
  const again = await PB.apply(t.app, a); assert.ok(again.already, 'the same thing is not made twice'); assert.equal(t.names().length, n1);
  assert.equal(t.mode(b), 'up'); assert.ok(PB.changes(t.app, PB.onNow(t.app, t.app.state.get(), b), b).length >= 1);
  t.comp.time = 1.4; await t.app.refreshContext();
  if (tool === 'design.template') { const m = t.names().find((x) => !was.includes(x)); await t.pick(m); }
  const u = await PB.apply(t.app, b); assert.ok(u && u.status === 'success', JSON.stringify([u, t.said]));
  if (!tool.startsWith('glass')) assert.equal(t.names().length, n1, 'no second copy'); // (another glass look has other parts) assert.equal(t.mode(b), 'is'); assert.equal(t.mode(a), 'up');
  const d = PB.onNow(t.app, t.app.state.get(), b); assert.equal(d.at, 1, 'it still starts where it was first put');
  assert.equal(PB.recordsOf(t.app, t.app.state.get()).length, 1, 'one record');
  await PB.confirm(t.app); assert.equal(t.mode(b), 'is', 'After Effects agrees');
  assert.ok((await PB.takeOff(t.app, d)).ok); assert.deepEqual(t.names(), was, 'nothing left'); assert.equal(t.mode(b), 'go');
  if (!['design.background', 'design.template'].includes(tool)) assert.deepEqual(sel(), sel0, 'your selection is back');
});

test('Update starts where it was first put: the title and the count keep their time, not the playhead\'s', async () => {
  const t = await setup('animate', 'counter', [textLayer('A', '1')]);
  const slider = () => { const l = t.comp._layers.find((x) => x.name === 'A'), fx = l.property('ADBE Effect Parade'); const p = fx.property(1).property(1); return Array.from({ length: p.numKeys }, (_, i) => Math.round(p.keyTime(i + 1) * 100) / 100); };
  await PB.apply(t.app, t.spec('quick.counter', { duration: 1 }, 'Count')); const first = slider()[0]; assert.equal(first, 1);
  t.comp.time = 3; await t.app.refreshContext();
  await PB.apply(t.app, t.spec('quick.counter', { duration: 2 }, 'Count')); assert.deepEqual([slider()[0], slider().length], [1, 2]); assert.equal(slider()[1], 3);
});

test('Applied is said only while it is there: a Ctrl+Z, a delete or a change by hand takes it back; AWAY waits', async () => {
  for (const [tool, args, text] of [['quick.counter', { to: 9 }, true], ['text.title', {}, true], ['design.style', {}], ['design.background', {}]]) {
    const t = await setup('animate', 'cc-text', text ? [textLayer('A', 'x y')] : null), sp = t.spec(tool, args, 'It');
    await PB.apply(t.app, sp); assert.equal(t.mode(sp), 'is', tool);
    const real = t.services.host.call; t.services.host.call = async () => { throw Object.assign(new Error('away'), { code: 'AWAY' }); };
    await PB.confirm(t.app); assert.equal(t.mode(sp), 'is', 'refused is not gone'); t.services.host.call = real;
    const n = t.calls.length; await PB.confirm(t.app); assert.deepEqual(t.calls.slice(n), ['rigs.present'], 'one read'); assert.equal(t.mode(sp), 'is');
    const L = tool === 'design.background' ? t.comp._layers.find((l) => l.name === 'MOE Background') : t.comp._layers[0];
    if (tool === 'design.background') L.remove(); else if (tool === 'text.title') { const an = L.property('ADBE Text Properties').property('ADBE Text Animators'); an.property(1).remove(); }
    else if (tool === 'design.style') { const e = L.property('ADBE Effect Parade').property(1), pr = [...Array(e.numProperties).keys()].map((i) => e.property(i + 1)).find((q) => /Distance|Softness/.test(q.name)); pr.setValue(pr.value + 5); } else { const p = L.property('ADBE Effect Parade').property(1).property(1); p.removeKey(1); }
    await PB.confirm(t.app); assert.equal(t.mode(sp), 'go', `${tool}: it is not there as it was`);
    const k = t.calls.length; await PB.confirm(t.app); assert.equal(t.calls.length, k, 'no record, no call');
  }
});

test('what may stand side by side does: an Out beside an In, a glow beside a shadow; Alt adds another background', async () => {
  const t = await setup('look', 'cc-styles'), sh = t.spec('design.style', { style: 'softShadow' }, 'Soft Shadow'), gl = t.spec('design.style', { style: 'glow' }, 'Glow'), dp = t.spec('design.style', { style: 'deepShadow' }, 'Deep Shadow');
  await PB.apply(t.app, sh); assert.equal(t.mode(gl), 'go', 'a glow is another thing'); assert.equal(t.mode(dp), 'up', 'a shadow replaces a shadow');
  await PB.apply(t.app, gl); assert.equal(t.mode(sh), 'is'); assert.equal(PB.recordsOf(t.app, t.app.state.get()).length, 2);
  const lib = t.services.textLibrary, of = (k) => lib.all().find((p) => p.kind === k);
  if (of('in') && of('out')) assert.notEqual(PB.TOOLS['text.animate'].slot({ presetId: of('in').id }, t.app), PB.TOOLS['text.animate'].slot({ presetId: of('out').id }, t.app));
  const b = await setup('design', 'backgrounds'), bg = b.spec('design.background', {}, 'BG'), n = b.names().length;
  await PB.apply(b.app, bg); await PB.apply(b.app, bg, { add: true }); assert.equal(b.names().length, n + 2);
});

test('another selection, or another place for a template, has its own answer', async () => {
  const t = await setup('look', 'cc-styles'), sp = t.spec('design.style', {}, 'Shadow');
  await PB.apply(t.app, sp); await t.pick('Card 1'); assert.equal(t.mode(sp), 'go');
  await t.pick('Card 1', 'Card 2'); assert.equal(t.mode(sp), 'is');
  const d = await setup('design', 'cc-design'), T1 = d.spec('design.template', {}, 'T');
  await PB.apply(d.app, T1); assert.equal(d.mode(T1), 'is'); d.comp.time = 5; await d.pick(); assert.equal(d.mode(T1), 'go', 'further on it is a new one');
});

test('a restore from History takes the record with it, and a failed read of the host op never says it is there', async () => {
  const t = await setup('look', 'cc-styles'), sp = t.spec('design.style', {}, 'Shadow');
  const r = await PB.apply(t.app, sp); await t.services.executor.restore(r.checkpointId); assert.equal(t.mode(sp), 'go');
  const id = t.comp.id, L = t.comp._layers[0].id, there = (await t.services.host.call('rigs.present', { compId: id, items: [{ layerId: L }, { layerId: 99999 }, { layerId: L, effect: 'MOE Nope' }, { layerId: L, animator: 'MOE Nope' }, { layerId: L, address: { layerId: L, matchNames: ['ADBE Transform Group', 'ADBE Position'] }, keys: [] }] })).there;
  assert.deepEqual(there, [true, false, false, false, true]);
});

test('each of the six pages shows the bar with one height of parts: name, line, and Apply', async () => {
  for (const [plug, view] of PAGES.filter(([, v]) => !['cc-move', 'layout'].includes(v))) {
    const t = await setup(plug, view, /text|counter/.test(view) ? [textLayer('A', 'Hi there')] : null), el = t.page(), bar = el.querySelector('.ab');
    assert.ok(bar, view); assert.match(words(bar.querySelector('.cc-apply')), /Apply/); assert.ok(!bar.querySelector('.ab-u'), 'nothing to remove yet');
    bar.querySelector('.cc-apply').click(); await new Promise((r) => setTimeout(r, 400));
    const after = t.page().querySelector('.ab'); assert.match(after.className, /m-is/, `${view}: ${words(after)} ${t.said.join(' ')}`);
    assert.match(words(after), /Remove/); assert.match(words(after), /Applied/);
  }
});

test('Backgrounds has no button that does nothing: its bar holds the star, Remove and Apply only', async () => {
  const t = await setup('design', 'backgrounds'); const el = t.page();
  assert.ok(!el.querySelector('[data-key="act-settings"]')); assert.ok(el.querySelector('[data-key="bgc-fine"]'), 'More opens the rest');
});

test('morphing into a Fan makes a fan, not a full ring', () => {
  const MC = require('../extension/app/ui/studio/mographComposer'), st = Object.assign({}, MC.DEFAULTS, { layout: 'grid', morphTo: 'fan' });
  assert.equal(MC.argsFor(st).args.arc, 120); assert.equal(MC.argsFor(Object.assign({}, st, { morphTo: 'ring' })).args.arc, 360);
  assert.equal(MC.argsFor(Object.assign({}, st, { morphTo: null })).args.arc, undefined);
});
