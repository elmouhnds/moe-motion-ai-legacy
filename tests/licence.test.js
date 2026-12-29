'use strict';
/**
 * v1.25 the licence (docs/features/LICENCE.md): the real panel code against the real server handler, with a store made for the test.
 * Real Ed25519 signatures; no real store and no network, and After Effects is the mock.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { createLicence, RULES, readPass } = require('../extension/core/licence');
const { createHandler, sign } = require('../server/licence/handler');
const { createNodePlatform } = require('../extension/core/platform/node');
const DAY = 86400e3, P = 'tv.madtomato.moe.animate', KEY = 'MOE-ANIM-4F7K-22QX';

const pair = () => { const k = crypto.generateKeyPairSync('ed25519'); return { publicKey: k.publicKey.export({ type: 'spki', format: 'pem' }), privateKey: k.privateKey }; };
const keys = pair();
const verifyEd25519 = (() => { process.env.MOE_DATA_DIR = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'moe-lic-')); const s = createNodePlatform().system; delete process.env.MOE_DATA_DIR; return s.verifyEd25519; })();

/** A store with one key, like a real one: it counts the computers. */
function shop() {
  const seats = new Map(), s = { ended: false, seats,
    async activate(key, machine, product, limit) {
      if (key !== KEY) return { ok: false, code: 'UNKNOWN_KEY' };
      if (product !== P) return { ok: false, code: 'WRONG_PRODUCT' };
      if (s.ended) return { ok: false, code: 'ENDED' };
      if (!seats.has(machine) && seats.size >= limit) return { ok: false, code: 'TOO_MANY' };
      seats.set(machine, `seat-${machine.slice(0, 6)}`);
      return { ok: true, seat: seats.get(machine), used: seats.size };
    },
    async renew(key, seat) { return s.ended || ![...seats.values()].includes(seat) ? { ok: false, code: 'ENDED' } : { ok: true, seat, used: seats.size }; },
    async release(key, seat) { for (const [m, v] of seats) if (v === seat) seats.delete(m); return { ok: true }; } };
  return s;
}
function world() {
  const w = { t: Date.parse('2027-01-01T00:00:00Z'), shop: shop(), online: true, sent: [] };
  const handle = createHandler({ shop: w.shop, privateKey: keys.privateKey, now: () => w.t });
  w.http = { async request({ url, body }) { if (!w.online) throw Object.assign(new Error('x'), { code: 'ENOTFOUND' }); w.sent.push(body); const r = await handle(url.split('/').pop(), JSON.parse(body)); return { status: r.status, body: JSON.stringify(r.body) }; } };
  w.computer = (n, over) => {
    const mem = new Map(), store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => mem.set(k, JSON.stringify(v)) };
    const machine = crypto.createHash('sha256').update(String(n)).digest('hex');
    const make = (o) => createLicence(Object.assign({ store, http: w.http, system: { machineId: () => machine, verifyEd25519 }, product: P, now: () => w.t, live: true, publicKey: keys.publicKey }, over, o));
    return Object.assign(make(), { store, make });
  };
  return w;
}

test('off: nothing is asked, stored, sent or refused — and it is off in this version', () => {
  const w = world(), c = w.computer(1, { live: false });
  assert.deepEqual([c.active, c.state().mode, c.refuses('motion.smartEase')], [false, 'off', '']);
  assert.deepEqual([c.store.get('licence', null), w.sent.length], [null, 0]);
  const M = require('../extension/core/licence');
  assert.equal(M.LIVE, false);
  if (M.LIVE) assert.ok(M.PUBLIC_KEY.includes('PUBLIC KEY'));
});

test('trial: 14 days, then the tools stop; a clock set back gives nothing; taking MOE away always works', () => {
  const w = world(), c = w.computer(1);
  assert.equal(c.state().mode, 'first');
  assert.match(c.refuses('motion.smartEase'), /free trial/);
  assert.deepEqual(c.startTrial(), { mode: 'trial', days: RULES.trialDays });
  w.t += 13.5 * DAY; assert.deepEqual([c.state().days, c.refuses('motion.smartEase')], [1, '']);
  w.t += 1 * DAY; assert.deepEqual([c.state().mode, c.state().why], ['over', 'trial']);
  w.t -= 10 * DAY; assert.equal(c.state().mode, 'over', 'the clock was set back');
  assert.equal(c.startTrial().mode, 'over', 'one trial');
  assert.match(c.refuses('motion.smartEase'), /trial has ended/);
  const { registerAll } = require('../extension/features/index'), { Registry } = require('../extension/core/registry'), reg = registerAll(new Registry());
  for (const id of c.free) { assert.ok(reg.get(id), `${id} is a real tool`); assert.equal(c.refuses(id), ''); }
});

test('key: two computers, the third is told what to do, Remove frees a place', async () => {
  const w = world(), a = w.computer('a'), b = w.computer('b'), c = w.computer('c');
  assert.equal((await a.activate('MOE-ANIM')).code, 'BAD_KEY');
  assert.equal((await a.activate('MOE-ANIM-0000-0000')).code, 'UNKNOWN_KEY');
  assert.equal((await a.activate(`  ${KEY.toLowerCase()} `)).ok, true, 'spaces and small letters are fine');
  assert.deepEqual(a.state(), { mode: 'on', days: 30, tail: '22QX', used: 1 });
  assert.equal((await a.activate(KEY)).state.used, 1, 'the same computer again is not a second one');
  assert.equal((await b.activate(KEY)).state.used, 2);
  const no = await c.activate(KEY);
  assert.equal(no.code, 'TOO_MANY'); assert.match(no.error, /press Remove/); assert.equal(c.state().mode, 'first');
  w.online = false; assert.equal((await a.release()).code, 'OFFLINE'); assert.equal(a.state().mode, 'on', 'no internet: nothing changes');
  w.online = true; assert.equal((await a.release()).ok, true); assert.equal(a.state().mode, 'first');
  assert.equal((await c.activate(KEY)).ok, true);
  assert.equal((await w.computer('d', { product: 'tv.madtomato.moe.look' }).activate(KEY)).code, 'WRONG_PRODUCT');
});

test('30 days with no internet, then one check; it renews quietly; a refund ends it, a server that is down does not', async () => {
  const w = world(), a = w.computer('a');
  await a.activate(KEY);
  assert.equal(await a.renew(), null, 'a fresh pass is not asked about again');
  w.online = false; w.t += 29.9 * DAY; await a.renew(); assert.equal(a.state().mode, 'on');
  w.t += 0.2 * DAY; assert.equal(a.state().mode, 'check'); assert.match(a.refuses('x.y'), /Connect to the internet once/);
  assert.equal((await a.renew(true)).code, 'OFFLINE');
  w.online = true; assert.equal((await a.renew(true)).ok, true); assert.deepEqual([a.state().mode, a.state().days], ['on', 30]);
  w.t += 4 * DAY; assert.equal((await a.renew()).ok, true); assert.equal(a.state().days, 30);
  const real = w.shop.renew; w.shop.renew = async () => { throw new Error('store down'); };
  assert.equal((await a.renew(true)).code, 'SERVER'); assert.equal(a.state().mode, 'on');
  w.shop.renew = real; w.shop.ended = true;
  assert.equal((await a.renew(true)).code, 'ENDED'); assert.deepEqual([a.state().mode, a.state().why], ['over', 'licence']);
});

test('a pass that MOE did not sign, or for another computer or product, is worth nothing', async () => {
  const w = world(), a = w.computer('a');
  await a.activate(KEY);
  const doc = a.store.get('licence')[P], [body, sig] = doc.pass.split('.');
  const put = (pass) => { a.store.set('licence', { [P]: Object.assign({}, doc, { pass }) }); return a.make().state().mode; };
  const payload = JSON.parse(Buffer.from(body, 'base64').toString());
  assert.equal(put(doc.pass), 'on');
  assert.equal(put(`${Buffer.from(JSON.stringify(Object.assign({}, payload, { until: payload.until * 2 }))).toString('base64').replace(/=+$/, '')}.${sig}`), 'first', 'edited');
  assert.equal(put(sign(payload, pair().privateKey)), 'first', 'signed by someone else');
  assert.equal(put(sign(Object.assign({}, payload, { machine: 'f'.repeat(64) }), keys.privateKey)), 'first', 'copied from another computer');
  assert.equal(put(sign(Object.assign({}, payload, { until: payload.until + 900 * DAY }), keys.privateKey)), 'on');
  w.t += 31 * DAY; assert.equal(a.make().state().mode, 'check', 'never longer than the rule');
  for (const bad of ['', 'x', null, '..', 'a.b']) assert.equal(readPass(bad, { publicKey: keys.publicKey, verify: verifyEd25519, product: P, machine: 'm' }), null);
});

test('what is sent: the key, the product and a code for the computer; the server refuses anything odd', async () => {
  const w = world(); await w.computer('a').activate(KEY);
  assert.deepEqual(Object.keys(JSON.parse(w.sent[0])).sort(), ['key', 'machine', 'product']);
  const h = createHandler({ shop: w.shop, privateKey: keys.privateKey });
  const good = { key: KEY, product: P, machine: 'a'.repeat(64) };
  for (const [what, b] of [['activate', null], ['activate', Object.assign({}, good, { machine: '../x' })], ['activate', Object.assign({}, good, { key: { $ne: 1 } })], ['renew', good], ['toString', good]]) assert.ok((await h(what, b)).status >= 400, what);
});

test('in the panel: a tool opens the window, the trial lets it run, then the window says it is over', { timeout: 30e3 }, async (t) => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { pretendToBeVisual: true });
  const real = global.setTimeout; global.setTimeout = (...a) => { const x = real(...a); x.unref(); return x; };
  t.after(() => { global.setTimeout = real; dom.window.close(); });
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node; global.getComputedStyle = dom.window.getComputedStyle;
  global.requestAnimationFrame = (f) => setTimeout(f, 0); global.cancelAnimationFrame = (id) => clearTimeout(id);
  dom.window.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (x, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : () => {}) });
  const { services } = await require('./helpers/harness').createTestServices(require('../dev/preview-fixture.js'));
  const w = world(), $ = (k) => document.querySelector(`[data-key=${k}]`);
  services.settings.update({ ui: { seenVersion: services.version } });
  const app = require('../extension/app/ui/shell').createApp(document.getElementById('app'), services, { mode: 'main' });
  const run = () => app.runTool('expressions.validate', {}), sheet = require('../extension/app/ui/licenceSheet');
  await run(); assert.equal(app.state.get().modal, null, 'off: no window'); assert.equal(sheet.row(app), null);

  services.licence = w.computer('panel');
  assert.equal((await run()).code, 'LICENCE');
  assert.equal(app.state.get().modal, 'licence'); assert.equal(app.state.get().problem, null, 'not a problem to send');
  app.render(); $('lic-trial').click(); app.render();
  assert.equal(app.state.get().modal, null); assert.notEqual((await run()).stage, 'licence');
  w.t += 15 * DAY; await run(); app.render();
  assert.match(document.querySelector('.sheet-title').textContent, /trial has ended/);
  sheet.st.key = KEY; app.render(); $('lic-go').click();
  for (let i = 0; i < 50 && services.licence.state().mode !== 'on'; i++) await new Promise((r) => real(r, 10));
  app.render(); assert.ok($('lic-on'), 'active'); assert.ok($('lic-remove'));
  app.state.set({ modal: null }); app.go('settings'); app.render(); assert.ok($('lic-set'), 'the row in Settings');
});
