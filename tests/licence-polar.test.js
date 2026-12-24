'use strict';
/**
 * The licence with Polar as the store (server/licence/polar.js + api/licence.js): the real panel code → the real address over HTTP
 * → the real adapter → a stand-in for Polar that answers as Polar's own source does (license_key/service.py, 2026-12-24).
 * Not Polar itself: its sandbox comes when there is an account.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const http = require('http');
const { createLicence } = require('../extension/core/licence');
const { createPolar } = require('../server/licence/polar');
const { createNodePlatform } = require('../extension/core/platform/node');
const DAY = 86400e3, ORG = crypto.randomUUID(), ANIMATE = crypto.randomUUID(), LOOK = crypto.randomUUID(), P = 'tv.madtomato.moe.animate';
const pc = (n) => crypto.createHash('sha256').update(String(n)).digest('hex');

/** Polar, as its source behaves: activating twice makes two activations; a wrong organisation finds nothing. */
function fakePolar() {
  const w = { keys: [], calls: [], down: 0 };
  w.sell = (benefit, limit = 2) => { const k = { id: crypto.randomUUID(), key: `MOE-${crypto.randomUUID().toUpperCase()}`, benefit_id: benefit, status: 'granted', limit_activations: limit, activations: [] }; w.keys.push(k); return k; };
  const out = (status, data) => ({ ok: status < 300, status, json: async () => JSON.parse(JSON.stringify(data)) });
  const gone = (detail = 'Not found') => out(404, { error: 'ResourceNotFound', detail }), denied = (detail) => out(403, { error: 'NotPermitted', detail });
  w.fetch = async (url, o) => {
    const u = new URL(url), b = o.body ? JSON.parse(o.body) : {}, what = u.pathname.replace('/v1/license-keys/', '');
    w.calls.push(`${o.method} ${what || 'list'}`);
    assert.equal(u.origin, 'https://sandbox-api.polar.sh'); assert.equal(o.headers['polar-version'], '2026-10');
    if (w.down) return out(w.down, { error: 'x', detail: 'Not found' });
    if (o.headers.authorization !== 'Bearer polar_oat_test') return out(401, { error: 'Unauthorized', detail: 'Unauthorized' });
    if (o.method === 'GET' && !what) return out(200, { items: u.searchParams.get('organization_id') === ORG ? w.keys.slice(0, 1) : [] });
    if (o.method === 'GET') { const k = w.keys.find((x) => x.id === what); return k ? out(200, k) : gone(); }
    const k = b.organization_id === ORG && w.keys.find((x) => x.key === b.key);
    if (!k) return gone();
    const seat = k.activations.find((a) => a.id === b.activation_id);
    if (what === 'validate') return k.status !== 'granted' ? gone('License key is no longer active.') : b.activation_id && !seat ? gone() : out(200, k);
    if (what === 'deactivate') { if (!seat) return gone(); k.activations.splice(k.activations.indexOf(seat), 1); return { ok: true, status: 204 }; }
    if (what === 'activate') {
      if (k.status !== 'granted') return denied('License key is no longer active. This license key can not be activated.');
      if (!k.limit_activations) return denied('This license key does not support activations. Use the /validate endpoint instead to check license validity.');
      if (k.activations.length >= k.limit_activations) return denied('License key activation limit already reached');
      const a = { id: crypto.randomUUID(), label: b.label, meta: b.meta }; k.activations.push(a); return out(200, a);
    }
    return out(422, {});
  };
  w.shop = (o) => createPolar(Object.assign({ token: 'polar_oat_test', org: ORG, env: 'sandbox', products: { [ANIMATE]: [P], [LOOK]: ['tv.madtomato.moe.look'] }, fetch: w.fetch }, o));
  return w;
}

test('a key on two computers; the same computer keeps its place; Remove frees it; another plugin\'s key is refused', async () => {
  const w = fakePolar(), s = w.shop(), k = w.sell(ANIMATE), look = w.sell(LOOK);
  const a = await s.activate(k.key, pc('a'), P, 2);
  assert.equal(a.ok, true); assert.equal(a.used, 1);
  assert.deepEqual(await s.activate(k.key, pc('a'), P, 2), a, 'again: the same place');
  assert.equal(k.activations.length, 1);
  assert.equal((await s.activate(k.key, pc('b'), P, 2)).used, 2);
  assert.equal((await s.activate(k.key, pc('c'), P, 2)).code, 'TOO_MANY');
  assert.deepEqual(await s.renew(k.key, a.seat, P), { ok: true, seat: a.seat, used: 2 });
  assert.equal((await s.release(k.key, a.seat, P)).ok, true); assert.equal((await s.release(k.key, a.seat, P)).ok, true, 'twice is fine');
  assert.equal((await s.activate(k.key, pc('c'), P, 2)).ok, true);
  assert.equal((await s.renew(k.key, a.seat, P)).code, 'ENDED', 'the place was given back');
  assert.equal((await s.activate(look.key, pc('a'), P, 2)).code, 'WRONG_PRODUCT'); assert.equal(look.activations.length, 0);
  assert.equal((await s.activate(`MOE-${crypto.randomUUID().toUpperCase()}`, pc('a'), P, 2)).code, 'UNKNOWN_KEY');
  // Polar allows more than MOE does: MOE's two computers count
  const five = w.sell(ANIMATE, 5); for (const n of [1, 2]) await s.activate(five.key, pc(n), P, 2);
  assert.equal((await s.activate(five.key, pc(3), P, 2)).code, 'TOO_MANY');
  // the same computer twice at one moment made two activations: the next one tidies up
  const two = w.sell(ANIMATE); await Promise.all([s.activate(two.key, pc('z'), P, 2), s.activate(two.key, pc('z'), P, 2)]);
  assert.equal(two.activations.length, 2);
  assert.equal((await s.activate(two.key, pc('z'), P, 2)).used, 1); assert.equal(two.activations.length, 1);
});

test('a refund that revokes the key ends it; a fault of ours or Polar\'s never does', async () => {
  const w = fakePolar(), s = w.shop(), k = w.sell(ANIMATE), a = await s.activate(k.key, pc('a'), P, 2);
  for (const code of [401, 422, 429, 500, 503]) { w.down = code; await assert.rejects(s.renew(k.key, a.seat, P), /Polar answered/, String(code)); }
  w.down = 0;
  await assert.rejects(w.shop({ org: crypto.randomUUID() }).renew(k.key, a.seat, P), /check its id/, 'a wrong organisation id must not end every licence');
  await assert.rejects(w.shop({ token: 'old' }).renew(k.key, a.seat, P));
  await assert.rejects(s.activate(w.sell(ANIMATE, null).key, pc('a'), P, 2), /no activation limit/);
  k.status = 'revoked';
  assert.equal((await s.renew(k.key, a.seat, P)).code, 'ENDED'); assert.equal((await s.activate(k.key, pc('b'), P, 2)).code, 'ENDED');
  for (const o of [{ token: '' }, { org: 'x' }, { env: 'live' }, { products: {} }]) assert.throws(() => w.shop(o), /not set up/);
});

test('the whole way over HTTP: panel → address → Polar, with a real key format and a real signature', async (t) => {
  const w = fakePolar(), k = w.sell(ANIMATE), pair = crypto.generateKeyPairSync('ed25519');
  const env = { POLAR_TOKEN: 'polar_oat_test', POLAR_ORG: ORG, POLAR_ENV: 'sandbox', POLAR_PRODUCTS: JSON.stringify({ [ANIMATE]: [P] }), LICENCE_PRIVATE_KEY: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).replace(/\n/g, '\\n') };
  const realFetch = globalThis.fetch, file = require.resolve('../server/licence/api/licence');
  const before = Object.fromEntries(Object.keys(env).map((x) => [x, process.env[x]])), said = [], err = console.error;
  console.error = (...x) => said.push(x.join(' '));
  delete require.cache[file];
  const srv = http.createServer(require(file)); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const at = `http://127.0.0.1:${srv.address().port}/`;
  t.after(() => { srv.close(); globalThis.fetch = realFetch; console.error = err; for (const x of Object.keys(env)) if (before[x] === undefined) delete process.env[x]; else process.env[x] = before[x]; });
  const post = (what, body, o) => realFetch(at + what, Object.assign({ method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'application/json' } }, o));
  assert.equal((await post('activate', {})).status, 503, 'not set up yet: the panel keeps what it has');
  Object.assign(process.env, env); globalThis.fetch = w.fetch;
  assert.equal((await realFetch(at + 'activate')).status, 405);
  assert.equal((await post('activate', 'not json')).status, 400); assert.equal((await post('activate', 'x'.repeat(5000))).status, 413); assert.equal((await post('sell', {})).status, 404);

  process.env.MOE_DATA_DIR = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'moe-pol-')); const { verifyEd25519 } = createNodePlatform().system; delete process.env.MOE_DATA_DIR;
  const time = { t: Date.now() }, mem = {};
  const L = createLicence({ store: { get: (n, d) => mem[n] || d, set: (n, v) => { mem[n] = v; } }, product: P, live: true, server: at, publicKey: pair.publicKey.export({ type: 'spki', format: 'pem' }), now: () => time.t,
    system: { machineId: () => pc('me'), verifyEd25519 }, http: { async request({ url, method, headers, body }) { const r = await realFetch(url, { method, headers, body }); return { status: r.status, body: await r.text() }; } } });
  assert.equal((await L.activate(` ${k.key.toLowerCase()} `)).ok, true);
  assert.deepEqual([L.state().mode, L.state().tail, L.state().used], ['on', k.key.slice(-4), 1]);
  assert.deepEqual(k.activations[0].meta, { machine: pc('me') }, 'Polar is told a code for the computer, nothing else');
  w.down = 503; assert.equal((await L.renew(true)).code, 'SERVER'); assert.equal(L.state().mode, 'on');
  w.down = 0; assert.equal((await L.renew(true)).ok, true);
  k.status = 'revoked'; assert.equal((await L.renew(true)).code, 'ENDED'); assert.equal(L.state().mode, 'over');
  assert.ok(said.length && !said.join(' ').includes(k.key), 'the log never holds a key');
});

test('what is put together for the server runs on its own, and the web can read none of it', () => {
  const fs = require('fs'), path = require('path'), out = path.join(fs.mkdtempSync(path.join(require('os').tmpdir(), 'moe-srv-')), 'site');
  require('../tools/stage-licence').stage(out);
  assert.equal(typeof require(path.join(out, 'api/licence.js')), 'function', 'every file it asks for is there');
  const cfg = JSON.parse(fs.readFileSync(path.join(out, 'vercel.json'), 'utf8'));
  assert.equal(cfg.outputDirectory, 'public'); assert.deepEqual(fs.readdirSync(path.join(out, 'public')), ['index.html']);
});
