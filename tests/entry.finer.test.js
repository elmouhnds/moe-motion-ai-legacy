'use strict';
/**
 * v1.35 Entry, finer (docs/features/ENTRY_COMPOSER.md): the user's own feel, the ready values, the page with its stage, and the
 * bar that knows what is on the layers. Mock After Effects: this proves MOE's logic, not After Effects' own behaviour.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { createState } = require('../extension/app/ui/state');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const EC = require('../extension/app/ui/entryComposer');
const B = require('../extension/app/ui/entryBar');
const M = require('../extension/app/ui/entryModel');
const G = require('../extension/app/ui/entryStage');
const PLAN = require('../extension/features/quick/animatePlan');
const S = require('../extension/core/schema');
const tool = require('../extension/features/quick/tools').animate;

const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
test.before(() => Object.assign(global, { document: dom.window.document, window: dom.window, Node: dom.window.Node, HTMLElement: dom.window.HTMLElement }));
test.after(() => dom.window.close());

const COMP = { width: 1920, height: 1080, frameRate: 25 };
const key = (el, k) => el.querySelector(`[data-key="${k}"]`);
const txt = (el) => el.textContent.replace(/\s+/g, ' ').trim();

async function setup(n = 3) {
  const s = await createTestServices(studioComp(Array.from({ length: n }, (_, i) => ({ name: `Card ${i + 1}`, selected: true, transform: TA({ pos: [400 + i * 300, 540] }) })), { comp: { time: 1 } }));
  const said = [], calls = [];
  const real = s.services.host.call; s.services.host.call = (op, a, o) => { calls.push(op); return real(op, a, o); };
  const app = { services: s.services, env: { mode: 'panel' }, state: createState({ ctx: await s.services.executor.readContext(), studio: {}, args: {}, open: {}, results: {}, advanced: {}, running: null, view: 'entry' }),
    toast: (m) => said.push(m), go() {}, render() {}, scheduleRender() {} };
  app.refreshContext = async () => { app.state.set({ ctx: await s.services.executor.readContext() }); };
  app.runTool = async (id, args) => { const r = await s.services.executor.run(id, args); await app.refreshContext(); return r; };
  const comp = s.env.project.activeItem, prop = (i, mn) => comp._layers.find((l) => l.name === `Card ${i + 1}`).property('ADBE Transform Group').property(mn);
  const times = (i, mn = 'ADBE Position') => { const p = prop(i, mn); return Array.from({ length: p.numKeys }, (_, k) => Math.round(p.keyTime(k + 1) * 100) / 100); };
  const bar = () => B.bar(app, app.state.get()), mode = () => /m-(\w+)/.exec(bar().className)[1];
  return Object.assign(s, { app, said, calls, comp, prop, times, bar, mode, set: (p) => EC.setSt(app, p) });
}

test('your own feel: the keys have your two influences, the preview draws the same', async () => {
  const t = await setup(1);
  t.set({ move: 'rise', feel: 'custom', cust: [70, 20], fade: false });
  const args = EC.runs(EC.stateOf(t.app), 1)[0].args;
  assert.deepEqual([args.ease, args.easeOut, args.easeIn], ['custom', 70, 20]);
  assert.ok(await EC.apply(t.app));
  const p = t.prop(0, 'ADBE Position');
  assert.equal(p.numKeys, 2);
  assert.ok(Math.abs(p.keyOutTemporalEase(1)[0].influence - 70) < 0.01 && Math.abs(p.keyInTemporalEase(2)[0].influence - 20) < 0.01);
  assert.deepEqual(PLAN.influenceOf('custom', { easeOut: 70, easeIn: 20 }), { out: 70, in: 20 });
  const box = EC.layoutItems(1, COMP)[0], at = (a) => EC.itemAt(a, box, COMP, 0.15).dy;
  assert.notEqual(at(args), at(Object.assign({}, args, { ease: 'snappy' })), 'the stage moves by your curve');
  assert.equal(S.validateArgs(tool.params, Object.assign(S.defaults(tool.params), args, { easeOut: 300 })).ok, false, 'out of range is refused');
});

test('every ready value of every move is a valid run, whole frames, inside the sliders; and only one is lit', () => {
  for (const m of EC.MOVES) for (const n of [1, 5, 30]) {
    const ids = M.TAKES[m.id].map(([id]) => id);
    assert.equal(ids.length, 3, m.id);
    for (const id of ids) {
      const base = Object.assign({}, EC.DEFAULTS, { amounts: {}, move: m.id }), st = Object.assign({}, base, M.withTake(base, m.id, id, n, COMP));
      const a = EC.runs(st, n)[0].args, v = S.validateArgs(tool.params, Object.assign(S.defaults(tool.params), a));
      assert.ok(v.ok, `${m.id}/${id}: ${JSON.stringify(v.errors)}`);
      assert.ok(Math.abs(st.duration * 25 - Math.round(st.duration * 25)) < 1e-6, `${m.id}/${id} whole frames`);
      assert.deepEqual(ids.filter((x) => M.isTake(st, x, n, COMP)), [id], `${m.id}/${id}/${n}`);
    }
  }
});

test('the bar: Apply → Applied → Update (in place, where it started, never a second copy) → Reset → Remove', async () => {
  const t = await setup();
  const still = t.prop(0, 'ADBE Position').value.slice();
  assert.equal(t.mode(), 'go'); assert.match(txt(t.bar()), /3 layers · starts at 1\.00 s.*Apply/);
  assert.equal(key(t.bar(), 'en-undo'), null, 'nothing to remove yet');
  assert.ok(await EC.apply(t.app));
  assert.equal(t.mode(), 'is'); assert.match(txt(t.bar()), /On 3 layers.*Remove.*Applied/);
  assert.equal(t.app.state.get().tune, null, 'the tune strip is not a second place for the same numbers');
  const first = t.times(0), h0 = t.calls.length;
  assert.equal(await EC.apply(t.app), true); assert.deepEqual(t.times(0), first, 'pressed again: nothing is written');
  assert.ok(t.calls.slice(h0).every((op) => op === 'keys.snapshot'), 'it only looks');
  // another number: Update says what changes
  t.set({ duration: 1.2, blur: 20 });
  assert.equal(t.mode(), 'up'); assert.match(txt(t.bar()), /2 changes to update.*Duration 0\.6 → 1\.2 s.*\+1 more.*Reset.*Update/);
  t.comp.time = 3; await t.app.refreshContext(); // the playhead went somewhere else meanwhile
  assert.ok(await EC.apply(t.app));
  assert.deepEqual(t.times(0), [1, 2.2], 'where it started, two keys, not four'); assert.equal(t.mode(), 'is');
  // changed again, then back to what is on the layers
  t.set({ duration: 0.4 }); key(t.bar(), 'en-undo').click();
  assert.equal(EC.stateOf(t.app).duration, 1.2); assert.equal(t.mode(), 'is');
  key(t.bar(), 'en-undo').click(); await new Promise((r) => setTimeout(r, 80));
  assert.deepEqual(t.times(0), []); assert.deepEqual([...t.prop(0, 'ADBE Position').value].slice(0, 2), [...still].slice(0, 2), 'exactly where it was'); assert.equal(t.mode(), 'go');
  assert.equal(t.env.undo.mismatch || 0, 0);
});

test('an exit made later on the same layers is a new move: the entrance stays, and each keeps its own record', async () => {
  const t = await setup();
  await EC.apply(t.app);
  t.set({ life: 'out' });
  assert.equal(t.mode(), 'up', 'at the same time it is a change of mind');
  t.comp.time = 4; await t.app.refreshContext();
  assert.equal(t.mode(), 'go', 'somewhere else it is another move');
  assert.ok(await EC.apply(t.app));
  assert.deepEqual(t.times(0), [1, 1.6, 4, 4.6]);
  t.set({ life: 'in' }); assert.equal(t.mode(), 'is', 'the entrance is still known');
  t.set({ duration: 0.8 }); await EC.apply(t.app);
  assert.deepEqual(t.times(0), [1, 1.8, 4, 4.6], 'only the entrance changed');
  t.set({ life: 'out', duration: 0.6 }); assert.equal(t.mode(), 'is');
  // Alt+click adds one more at the playhead on purpose
  t.comp.time = 6; await t.app.refreshContext();
  assert.ok(await EC.apply(t.app, { add: true })); assert.deepEqual(t.times(0), [1, 1.8, 4, 4.6, 6, 6.6]);
});

test('In + Out is one record: Update replaces both, Remove takes both off', async () => {
  const t = await setup(2);
  t.set({ life: 'both', hold: 1 });
  await EC.apply(t.app); assert.equal(t.times(0).length, 4); assert.equal(t.mode(), 'is');
  t.set({ hold: 2 }); assert.match(txt(t.bar()), /Hold 1 → 2 s/);
  await EC.apply(t.app); assert.deepEqual(t.times(0), [1, 1.6, 3.6, 4.2]);
  await B.takeOff(t.app); assert.deepEqual(t.times(0), []); assert.equal(t.mode(), 'go');
});

test('Applied is said only while After Effects agrees: undone there or restored from History, the bar is back to Apply', async () => {
  const t = await setup(2);
  await EC.apply(t.app); assert.equal(t.mode(), 'is');
  await B.confirm(t.app); assert.equal(t.mode(), 'is', 'the keys are there');
  const p = t.prop(0, 'ADBE Position'); while (p.numKeys) p.removeKey(1); // Ctrl+Z or a hand in the timeline
  const n = t.calls.length; await B.confirm(t.app);
  assert.deepEqual(t.calls.slice(n), ['keys.snapshot'], 'one read, nothing else'); assert.equal(t.mode(), 'go');
  const k = t.calls.length; await B.confirm(t.app); assert.equal(t.calls.length, k, 'no record: no call');
  // refused while After Effects has the focus: wait, never forget
  await EC.apply(t.app); const real = t.services.host.call;
  t.services.host.call = async () => { throw Object.assign(new Error('away'), { code: 'AWAY' }); };
  await B.confirm(t.app); t.services.host.call = real; assert.equal(t.mode(), 'is');
  const cp = t.services.store.get('checkpoints') || [];
  await t.services.executor.restore((Array.isArray(cp) ? cp : cp.items || []).slice(-1)[0].id); assert.equal(t.mode(), 'go', 'restored from History');
});

test('another selection has its own answer, and what stops Apply is said', async () => {
  const t = await setup(2);
  await EC.apply(t.app); assert.equal(t.mode(), 'is');
  t.comp._layers.find((l) => l.name === 'Card 2').selected = false; await t.app.refreshContext();
  assert.equal(t.mode(), 'go');
  t.comp._layers.forEach((l) => { l.selected = false; }); await t.app.refreshContext();
  assert.equal(t.mode(), 'no'); assert.ok(key(t.bar(), 'en-apply').disabled); assert.ok(txt(t.bar()).length > 12, 'it says why');
});

test('the page: moves, ready values, order, numbers, feel; Mine appears only with a feel of your own; trying writes nothing', async () => {
  const t = await setup(4);
  let el = EC.render(t.app, t.app.state.get());
  const all = [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  for (const k of ['en-badge', 'en-takes', 'en-graph', 'ccx-mv-spin', 'ccx-n-en-dur']) assert.ok(all.includes(k), k);
  assert.ok(!all.includes('ccx-feel-custom'));
  assert.equal(el.querySelectorAll('.ky.fine').length, el.querySelectorAll('.ky').length, 'one slider for every number');
  const was = JSON.stringify(EC.stateOf(t.app)), calls = t.calls.length, spin = key(el, 'ccx-mv-spin');
  spin.dispatchEvent(new (spin.ownerDocument.defaultView.Event)('pointerenter'));
  await new Promise((r) => setTimeout(r, 180));
  spin.dispatchEvent(new (spin.ownerDocument.defaultView.Event)('pointerleave'));
  assert.equal(JSON.stringify(EC.stateOf(t.app)), was); assert.equal(t.calls.length, calls, 'After Effects is not asked');
  t.set({ feel: 'custom', cust: [40, 88] }); el = EC.render(t.app, t.app.state.get());
  assert.equal(key(el, 'ccx-feel-custom').getAttribute('aria-checked'), 'true');
  assert.ok(typeof G.words({ out: 40, in: 88 }) === 'string');
});
