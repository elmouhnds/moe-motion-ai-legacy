'use strict';
/**
 * v1.43 the Pro side of MOE Quick's wheel in After Effects (docs/features/QUICK_PRO.md): the sixteen, the eight, the search, Shift, the
 * second press, and the list of Comp Check. Mock / jsdom only: nothing here says what After Effects does.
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
const { createState } = require('../extension/app/ui/state');
const PRO = require('../extension/app/ui/pro'), P = require('../extension/app/ui/pie'), SC = require('../extension/app/ui/scope'), QS = require('../extension/app/ui/quickSearch');
test.after(() => { P.close(); dom.window.close(); });
const all = (s) => [...document.querySelectorAll(s)], names = () => all('.pie-slot').map((x) => x.getAttribute('title').replace(/^\d · /, ''));
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
async function wheel({ full = false, run } = {}) {
  P.close(); document.body.innerHTML = '';
  const t = await createTestServices(require('../dev/preview-fixture')), ran = [];
  const app = {
    services: t.services, ran, closed: 0, env: { mode: 'quick', cs: { getExtensionID: () => (full ? 'tv.madtomato.moe.motionai.quick' : 'tv.madtomato.moe.quick.window'), getExtensions: () => [] } },
    state: createState({ ctx: await t.services.host.call('context.get', {}), args: {}, results: {}, view: 'home' }),
    toast() {}, copy() {}, render() {}, scheduleRender() {}, showQuick: () => P.open(app, 0, 0, { standalone: true }), closeQuick: () => { app.closed++; },
    runTool: async (id, args) => { ran.push([id, args]); return (run && run(id, args)) || { ok: true, status: 'success', result: {} }; }
  };
  app.showQuick(); return app;
}

test('Pro turns the wheel to its first eight and back; it is MOE Quick\'s own, not the full panel\'s', async () => {
  await wheel({ full: true }); assert.equal(all('.pie-pro').length, 0);
  await wheel(); const day = names(); all('.pie-pro')[0].click();
  assert.deepEqual(names(), ['Silky Keys', 'Slow Zoom', 'Speed Ramp', 'Tight Pre-comp', 'True Duplicate', 'Auto Matte', 'Smart Sequence', 'Comp Check']);
  all('.pie-pro')[0].click(); assert.deepEqual(names(), day);
});

test('sixteen, each with a tool Quick may run alone, a picture, an icon and Arabic words; the eight are the person\'s', async () => {
  const app = await wheel(); assert.equal(PRO.all.length, 16);
  PRO.all.forEach((ref) => {
    const r = PRO.resolve(ref);
    assert.ok(app.services.registry.get(r.tool), ref); assert.ok(!SC.refuses(app, r.tool), ref); assert.equal(typeof PRO.picture(ref), 'function');
    assert.ok(r.hint && r.icon && /[\u0621-\u064a]/.test(PRO.ABOUT[ref.slice(4)][2]), ref);
  });
  assert.equal(PRO.resolve('pro:nope'), null);
  all('.pie-pro')[0].click(); all('.pie-set')[0].click();
  const card = (re) => all('.pro-g button').find((b) => re.test(b.textContent));
  assert.equal(all('.pro-g button').length, 16);
  card(/Silky/).click(); card(/Render/).click(); all('.pro-ok')[0].click();
  assert.equal(app.services.settings.get().ui.pie.pro.length, 8); assert.ok(names().includes('Render Ready') && !names().includes('Silky Keys'));
});

test('the search finds a Pro command by its name and by its Arabic words', async () => {
  const app = await wheel(), find = (q) => QS.results(app, q).map((x) => x.name);
  assert.equal(find('freeze hold')[0], 'Freeze Hold'); assert.ok(find('كاميرا').includes('Parallax 2.5D')); assert.ok(find('اخطاء').includes('Comp Check'));
  await QS.runAe(app, QS.results(app, 'speed ramp').find((x) => x.kind === 'ae-pro'), {}); assert.deepEqual(app.ran, [['pro.ramp', {}]]);
  assert.ok(!QS.results(await wheel({ full: true }), 'freeze hold').some((x) => x.kind === 'ae-pro'));
});

test('Shift on Freeze moves the later layers; Fit Time asks once, and the same press again does it', async () => {
  let n = 0;
  const app = await wheel({ run: (id) => (id === 'pro.time' && !n++ ? { ok: false, status: 'failed', code: 'ASK', errors: ['Press it again'] } : null) });
  await PRO.resolve('pro:freeze').run(app, { shiftKey: true }); await PRO.resolve('pro:freeze').run(app);
  for (let i = 0; i < 3; i++) await PRO.resolve('pro:time').run(app);
  assert.deepEqual(app.ran, [['pro.freeze', { push: true }], ['pro.freeze', {}], ['pro.time', {}], ['pro.time', { anyway: true }], ['pro.time', {}]]);
});

test('what Comp Check found is a list: a row goes to its layer, Esc closes, and the shortcut takes it away', async () => {
  const items = [{ kind: 'font', layer: 'Title', comp: 'Main', text: 'The font is missing', compId: 5, layerId: 9, time: 1 }];
  const open = async () => { const app = await wheel({ run: (id) => (id === 'pro.check' ? { ok: true, status: 'success', result: { items } } : null) }); P.close(); await PRO.resolve('pro:check').run(app); return app; };
  let app = await open();
  assert.ok(app.quickSheet && /1 to look at/.test(all('.pro-list')[0].textContent)); all('.pro-l button')[0].click(); await wait();
  assert.deepEqual(app.ran[1], ['pro.goTo', { compId: 5, layerId: 9, time: 1 }]); assert.ok(app.closed === 1 && !app.quickSheet && !all('.pro-list').length);
  app = await open(); document.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: 'Escape' })); await wait(); assert.ok(app.closed === 1 && !all('.pro-list').length);
  app = await open(); app.quickPick(true); assert.ok(!app.closed && !app.quickSheet && !all('.pro-list').length);
});
