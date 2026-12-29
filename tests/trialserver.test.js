'use strict';
/* Trials from a private repository (server/trial): what the address hands on, what it refuses, and how a copy learns it.
   A stand-in for GitHub, on this computer; not GitHub and not Vercel. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { execFileSync, execFile } = require('child_process');
const trial = require('../server/trial/api/trial');
const U = require('../extension/core/updater');
const { PRODUCTS, serverConfig } = require('../tools/stage-update');
const { trialFrom } = require('../tools/build-release');

const KEY = 'k'.repeat(40), env = { SOURCE_TOKEN: 'read-only', TRIAL_KEY: KEY };
const FEED = (v) => JSON.stringify({ format: 'moe-update', version: 1, product: 'tv.madtomato.moe.quick', release: { version: v }, installer: { url: `MOE-Quick-Setup-${v}.exe`, sha256: 'a'.repeat(64), size: 9 } });

async function served(t, github, e = env) {
  const asked = [], errors = [], real = console.error; console.error = (m) => errors.push(m); t.after(() => { console.error = real; });
  const s = http.createServer((q, r) => { const m = /^\/t\/([^/]*)\/([^/]*)$/.exec(new URL(q.url, 'http://x').pathname) || []; if (!/Quick-latest/.test(q.url)) q.url = `/api/trial?key=${m[1] || ''}&file=${m[2] || ''}`; trial(q, r, { env: e, get: async (u, o) => { asked.push([u, o.headers.authorization]); return github(u); } }); });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); t.after(() => s.close());
  return { asked, errors, at: (p, method = 'GET') => new Promise((ok, no) => http.request({ host: '127.0.0.1', port: s.address().port, path: p, method, agent: false }, (r) => { const b = []; r.on('data', (c) => b.push(c)).on('end', () => ok({ status: r.statusCode, body: Buffer.concat(b), headers: r.headers })); }).on('error', no).end()) };
}

test('every plugin\'s feed and installer pass through whole; anything else is the same 404 and never reaches GitHub', async (t) => {
  const exe = Buffer.alloc(5e6, 7);
  const w = await served(t, (u) => new Response(/\.exe\?/.test(u) ? exe : FEED('2.0.0'), { status: 200 }));
  for (const p of PRODUCTS) for (const f of [p.feed, `${p.file}-Setup-2.0.0.exe`]) assert.equal((await w.at(`/t/${KEY}/${f}`)).status, 200, f);
  const r = await w.at(`/t/${KEY}/MOE-Quick-Setup-2.0.0.exe`);
  assert.ok(r.body.equals(exe)); assert.equal(r.headers['cache-control'], 'no-store');
  assert.ok(w.asked.every(([u, a]) => /^https:\/\/api\.github\.com\/repos\/elmouhnds\/moe-motion-ai-legacy\/contents\/[\w.-]+\?ref=trial$/.test(u) && a === 'Bearer read-only'));
  const n = w.asked.length;
  for (const p of [`/t/${'x'.repeat(40)}/latest.json`, '/t//latest.json', `/t/${KEY}/package.json`, `/t/${KEY}/..%2Flatest.json`, `/t/${KEY}/MOE-Quick-Setup-2.0.0.exe%3Fref=main`, '/']) {
    const x = await w.at(p); assert.deepEqual([x.status, x.body.length], [404, 0], p);
  }
  assert.equal((await w.at(`/t/${KEY}/latest.json`, 'POST')).status, 405);
  assert.equal(w.asked.length, n);
});

test('the log names the file a MOE panel took, and nothing else', async (t) => {
  const lines = [], real = console.log; console.log = (m) => lines.push(m);
  try {
    for (const ua of ['curl/8', 'x MOE-Motion-AI-Updater']) {
      const res = { setHeader() {}, end() {} };
      await trial({ method: 'HEAD', url: `/t/${KEY}/latest.json`, headers: { 'user-agent': ua } }, res, { env, get: async () => new Response(FEED('2.0.0')) });
    }
  } finally { console.log = real; }
  assert.deepEqual(lines, ['trial: a panel took latest.json']);
});

test('a token that ran out is an error to see, not "no trial"; without its settings the server gives nothing', async (t) => {
  const w = await served(t, () => new Response('Bad credentials', { status: 401 }));
  const r = await w.at(`/t/${KEY}/latest.json`);
  assert.deepEqual([r.status, r.body.length], [502, 0]); assert.match(w.errors[0], /answered 401/); assert.doesNotMatch(w.errors.join(), /read-only|kkkk/);
  assert.equal((await (await served(t, () => new Response('', { status: 404 }))).at(`/t/${KEY}/latest.json`)).status, 404);
  for (const e of [{ TRIAL_KEY: KEY }, { SOURCE_TOKEN: 'x', TRIAL_KEY: 'short' }]) assert.equal((await (await served(t, () => new Response(FEED('9.0.0')), e)).at('/t/short/latest.json')).status, 503);
});

test('a trial copy reads its private address, still finds a trial when GitHub is closed, and a customer copy asks neither', async () => {
  const asked = [], from = `https://trial.example/t/${KEY}/`;
  const http2 = { get: async (u) => { asked.push(u); return u.startsWith(from) ? { status: 200, body: FEED('2.0.0').replace(/moe\.quick/, 'moe.motionai') } : { status: 404, body: '' }; } };
  const made = (updates) => U.createUpdater({ http: http2, system: { extensionInfo: () => ({ install: { installer: 'nsis' } }), siblings: () => [] }, getSettings: () => ({ updates }), current: '1.0.0', root: '/x' });
  const r = await made({ trial: true, trialFrom: from }).checkAll();
  assert.equal(r.items[0].update.version, '2.0.0'); assert.equal(r.items[0].update.url, `${from}MOE-Quick-Setup-2.0.0.exe`);
  asked.length = 0; assert.equal((await made({ trialFrom: from }).checkAll()).items.length, 0);
  assert.deepEqual(asked, [`${U.SERVER}latest.json`], 'no trial mark: only the public server');
  assert.deepEqual(made({ trial: true, trialFrom: 'http://trial.example/' }).trialSources(), [U.TRIAL], 'HTTPS only');
});

test('the address comes with the trial copy only, and a wrong one is not built in', () => {
  const none = path.join(os.tmpdir(), 'moe-no-such-file'), from = `https://trial.example/t/${KEY}/`;
  assert.deepEqual(trialFrom({}, none), {}); assert.deepEqual(trialFrom({ MOE_TRIAL_FROM: from }, none), { from });
  for (const bad of ['https://trial.example/', 'http://trial.example/t/' + KEY + '/', 'https://trial.example/t/short/']) assert.throws(() => trialFrom({ MOE_TRIAL_FROM: bad }, none), /trial address/);
  process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
  const { extensionInfo: info } = require('../extension/core/platform/node').createNodePlatform().system;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-tr-'));
  fs.writeFileSync(path.join(dir, 'trial.json'), JSON.stringify({ trial: true, from })); assert.deepEqual([info(dir).trial, info(dir).trialFrom], [true, from]); fs.writeFileSync(path.join(dir, 'trial.json'), '{"trial":true}'); assert.deepEqual([info(dir).trial, info(dir).trialFrom], [true, null]);
  const tracked = execFileSync('git', ['ls-files', 'server/trial'], { cwd: path.join(__dirname, '..') }).toString();
  assert.doesNotMatch(tracked, /address/, 'not while the repository is public');
});

test('a release is built from a private repository with the token, and without one as before', async (t) => {
  const seen = [], s = http.createServer((q, r) => { seen.push([q.url, q.headers.authorization || '']); r.end('process.exit(0)'); });
  await new Promise((r) => s.listen(0, '127.0.0.1', r)); t.after(() => s.close());
  const cmd = serverConfig('a'.repeat(40)).buildCommand.replace('https://raw.githubusercontent.com', `http://127.0.0.1:${s.address().port}`);
  const run = (extra) => new Promise((ok) => execFile('sh', ['-c', cmd], { cwd: fs.mkdtempSync(path.join(os.tmpdir(), 'moe-b-')), env: Object.assign({ PATH: process.env.PATH, no_proxy: '127.0.0.1' }, extra) }, (e, o, er) => ok(e ? er : 0)));
  assert.equal(await run({ SOURCE_TOKEN: 'abc' }), 0); assert.equal(await run({}), 0);
  assert.deepEqual(seen.map((x) => x[1]), ['token abc', 'token abc', '', '']);
  assert.match(seen[1][0], /\/a{40}\/release\.json$/);
});

test('1.33 the private address hands on Premiere’s trials too, and still nothing else', async (t) => {
  const w = await served(t, () => new Response('FEED', { status: 200 }));
  const code = async (f) => (await w.at(`/t/${KEY}/${f}`)).status;
  assert.equal(await code('MOE-Quick-Premiere-latest.json'), 200); assert.equal(await code('MOE-Quick-Premiere-Setup-1.33.0.exe'), 200); assert.equal(await code('MOE-Premiere-latest.json'), 404);
});
