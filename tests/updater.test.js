'use strict';
/** In-panel updates: feed validation, verified download, launch modes, install detection, release script. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const U = require('../extension/core/updater');

const FEED_URL = 'https://updates.example.com/moe/latest.json';
const SHA = 'b'.repeat(64);
const feed = (over = {}) => Object.assign({
  format: 'moe-update', version: 1, product: U.PRODUCT,
  release: { version: '0.7.0', published: '2026-11-01T00:00:00Z', notes: 'Notes', minAE: '25.0' },
  installer: { url: 'MOE-Motion-AI-Setup-0.7.0.exe', sha256: SHA, size: 1000 }
}, over);

test('Versions compare numerically', () => {
  assert.equal(U.compare('0.10.0', '0.9.9'), 1);
  assert.equal(U.compare('1.0.0', '1.0.0'), 0);
  assert.equal(U.compare('0.6.1', '0.7.0'), -1);
  assert.equal(U.compare('bad', '0.1.0'), -1);
});

test('Feed: relative installer URL resolves against the feed; newer detected', () => {
  const r = U.parseFeed(JSON.stringify(feed()), { feedUrl: FEED_URL, current: '0.6.1' });
  assert.equal(r.ok, true);
  assert.equal(r.newer, true);
  assert.equal(r.update.url, 'https://updates.example.com/moe/MOE-Motion-AI-Setup-0.7.0.exe');
  assert.equal(U.parseFeed(feed(), { feedUrl: FEED_URL, current: '0.7.0' }).newer, false);
});

test('Feed: untrusted fields are rejected', () => {
  const bad = (f, msg) => { const r = U.parseFeed(JSON.stringify(f), { feedUrl: FEED_URL, current: '0.6.1' }); assert.equal(r.ok, false, msg); return r.error; };
  assert.match(bad(feed({ format: 'other' })), /format/);
  assert.match(bad(feed({ product: 'com.evil' })), /another product/);
  assert.match(bad(feed({ release: { version: 'latest' } })), /version/);
  assert.match(bad(feed({ installer: { url: 'x.exe', sha256: 'nope', size: 10 } })), /SHA-256/);
  assert.match(bad(feed({ installer: { url: 'x.exe', sha256: SHA, size: 0 } })), /size/);
  assert.match(bad(feed({ installer: { url: 'x.exe', sha256: SHA, size: U.MAX_SIZE + 1 } })), /size/);
  assert.match(bad(feed({ installer: { url: 'http://plain.example.com/x.exe', sha256: SHA, size: 10 } })), /HTTPS/);
  assert.match(bad(feed({ installer: { url: 'https://x.example.com/setup.zip', sha256: SHA, size: 10 } })), /\.exe/);
  assert.equal(U.parseFeed('{oops', { feedUrl: FEED_URL, current: '0.6.1' }).ok, false);
});

function fakeSystem({ bytes = 1000, sha = SHA, fail = null } = {}) {
  const calls = { launch: [], removed: [] };
  return {
    calls,
    tempPath: (n) => `/tmp/moe/${n}`,
    download: async (url, dest, { maxBytes }) => { if (fail) throw Object.assign(new Error(fail), { code: fail }); calls.url = url; calls.max = maxBytes; },
    fileSize: () => bytes,
    sha256File: async () => sha,
    removeFile: (p) => calls.removed.push(p),
    launch: (file, args) => calls.launch.push([file, args]),
    extensionInfo: (root) => ({ root, linked: false, install: { installer: 'nsis', version: '0.6.1' } })
  };
}
const make = (http, system, server = 'https://updates.example.com/moe') => U.createUpdater({ http, system, current: '0.6.1', getSettings: () => ({ updates: { server } }), root: '/ext' });
const okHttp = { request: async () => ({ status: 200, body: JSON.stringify(feed()) }) };

test('check(): HTTPS feed only; HTTP errors and offline are reported, never thrown', async () => {
  assert.match((await make(okHttp, fakeSystem(), 'http://updates.example.com').check()).error, /https/);
  const none = await make({ request: async () => ({ status: 404, body: '' }) }, fakeSystem()).check();
  assert.equal(none.none, true, 'an empty server is not a failure'); assert.match(none.error, /No release/);
  assert.match((await make({ request: async () => ({ status: 500, body: '' }) }, fakeSystem()).check()).error, /500/);
  assert.match((await make({ request: async () => { throw Object.assign(new Error('x'), { code: 'ENOTFOUND' }); } }, fakeSystem()).check()).error, /ENOTFOUND/);
  const r = await make(okHttp, fakeSystem()).check();
  assert.equal(r.ok, true);
  assert.equal(r.newer, true);
});

test('download(): verified file kept; size or hash mismatch deletes it', async () => {
  const update = U.parseFeed(feed(), { feedUrl: FEED_URL, current: '0.6.1' }).update;
  const good = fakeSystem();
  const r = await make(okHttp, good).download(update);
  assert.equal(r.ok, true);
  assert.equal(good.calls.max, 1000 + 1024, 'size cap passed to the downloader');
  for (const sys of [fakeSystem({ bytes: 999 }), fakeSystem({ sha: 'c'.repeat(64) })]) {
    const x = await make(okHttp, sys).download(update);
    assert.equal(x.ok, false);
    assert.match(x.error, /does not match/);
    assert.equal(sys.calls.removed.length, 1, 'bad file deleted');
  }
  const off = fakeSystem({ fail: 'ETIMEDOUT' });
  assert.match((await make(okHttp, off).download(update)).error, /ETIMEDOUT/);
});

test('launch(): /WAITAE when installing on close; only .exe files', () => {
  const sys = fakeSystem();
  const up = make(okHttp, sys);
  assert.equal(up.launch('C:/t/MOE-Motion-AI-Setup-0.7.0.exe', 'on-close').ok, true);
  assert.equal(up.launch('C:/t/MOE-Motion-AI-Setup-0.7.0.exe', 'now').ok, true);
  assert.deepEqual(sys.calls.launch.map((c) => c[1]), [['/WAITAE'], []]);
  assert.equal(up.launch('C:/t/evil.bat').ok, false);
  assert.equal(up.installInfo().kind, 'installer');
});

test('Install detection: installer record, developer link, manual copy', () => {
  assert.equal(U.installKind({ linked: true, install: null }), 'dev-link');
  assert.equal(U.installKind({ linked: false, install: { installer: 'nsis' } }), 'installer');
  assert.equal(U.installKind({ linked: false, install: null }), 'manual');
  assert.equal(U.installKind(null), 'unknown');
});

test('Node platform helpers: sha256File and extensionInfo on a real folder and a symlink', async (t) => {
  const { createNodePlatform } = require('../extension/core/platform/node');
  process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
  const sys = createNodePlatform().system;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-ext-'));
  const file = path.join(dir, 'a.bin');
  fs.writeFileSync(file, 'hello');
  assert.equal(await sys.sha256File(file), crypto.createHash('sha256').update('hello').digest('hex'));
  fs.writeFileSync(path.join(dir, 'install.json'), '{"installer":"nsis","version":"0.6.1"}');
  assert.equal(U.installKind(sys.extensionInfo(dir)), 'installer');
  // Windows refuses symlinkSync with EPERM unless Developer Mode or an elevated shell is on;
  // that is the OS, not the updater, so check the link case only where the OS allows one.
  const link = `${dir}-link`;
  let linked = false;
  try { fs.symlinkSync(dir, link, 'junction'); linked = true; } catch (e) { if (e.code !== 'EPERM' && e.code !== 'EACCES') throw e; }
  if (linked) assert.equal(U.installKind(sys.extensionInfo(link)), 'dev-link');
  else t.diagnostic('symlink not permitted by the OS; dev-link case not checked here');
  await assert.rejects(sys.download('http://example.com/x.exe', path.join(dir, 'x.exe')), /HTTPS/);
});

test('Release script: versions agree across files; notes come from the CHANGELOG', () => {
  const R = require('../tools/build-release');
  const v = R.versions();
  assert.equal(v, require('../package.json').version);
  assert.match(R.notes(v), new RegExp(`^## \\[${v.replace(/\./g, '\\.')}\\]`));
});

test('End to end over real HTTPS (local server, self-signed): redirect followed, file verified, oversize refused', async (t) => {
  const { execFileSync } = require('child_process');
  const https = require('https');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-tls-'));
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, 'c.pem'), '-days', '1', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost'], { stdio: 'ignore' });
  } catch (e) { t.skip('openssl not available'); return; }
  const cert = fs.readFileSync(path.join(dir, 'c.pem'));
  const payload = crypto.randomBytes(50000);
  const sha = crypto.createHash('sha256').update(payload).digest('hex');
  const server = https.createServer({ key: fs.readFileSync(path.join(dir, 'k.pem')), cert }, (req, res) => {
    if (req.url === '/latest.json') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify(feed({ installer: { url: 'go/MOE-Motion-AI-Setup-0.7.0.exe', sha256: sha, size: payload.length } }))); }
    if (req.url === '/go/MOE-Motion-AI-Setup-0.7.0.exe') { res.writeHead(302, { location: '/files/MOE-Motion-AI-Setup-0.7.0.exe' }); return res.end(); }
    if (req.url === '/files/MOE-Motion-AI-Setup-0.7.0.exe') { res.writeHead(200, { 'content-length': payload.length }); return res.end(payload); }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, 'localhost', r));
  const prevCa = https.globalAgent.options.ca;
  https.globalAgent.options.ca = cert;
  try {
    const { createNodePlatform } = require('../extension/core/platform/node');
    process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
    const plat = createNodePlatform();
    const base = `https://localhost:${server.address().port}`;
    const up = U.createUpdater({ http: plat.http, system: plat.system, current: '0.6.1', getSettings: () => ({ updates: { server: base } }), root: dir });
    const c = await up.check();
    assert.equal(c.ok, true, c.error);
    assert.equal(c.newer, true);
    let progress = 0;
    const d = await up.download(c.update, (got) => { progress = got; });
    assert.equal(d.ok, true, d.error);
    assert.equal(progress, payload.length);
    assert.deepEqual(fs.readFileSync(d.file), payload);
    fs.unlinkSync(d.file);
    // The feed lies about the size: the download is cut off and nothing is kept.
    const lying = Object.assign({}, c.update, { size: 1000 });
    const bad = await up.download(lying);
    assert.equal(bad.ok, false);
    assert.equal(fs.existsSync(d.file), false);
  } finally {
    https.globalAgent.options.ca = prevCa;
    server.close();
  }
});

/* ---------- v1.23 (docs/features/UPDATES.md): the owner approves, everyone gets it, one press ---------- */
const memStore = () => { const m = new Map(); return { get: (k, d) => (m.has(k) ? JSON.parse(m.get(k)) : d), set: (k, v) => m.set(k, JSON.stringify(v)) }; };
const SERVER = 'https://updates.example.com/moe/';
/** A server that holds the feeds of some products; everything else is 404. */
function serverOf(versions, notes = 'Notes') {
  const asked = [];
  return { asked, get: async (url) => {
    asked.push(url);
    const [product] = Object.entries(U.SUITE).find(([, s]) => url === SERVER + s.feed) || [];
    if (!product || !versions[product]) return { status: 404, body: '' };
    return { status: 200, body: JSON.stringify(feed({ product, release: { version: versions[product], notes }, installer: { url: `${U.SUITE[product].file}-Setup-${versions[product]}.exe`, sha256: SHA, size: 1000 } })) };
  } };
}
const suiteSystem = (near) => Object.assign(fakeSystem(), { siblings: () => near.map(([bundle, version, o]) => Object.assign({ bundle, linked: false, install: { installer: 'nsis', version } }, o)) });
const makeSuite = (o = {}) => U.createUpdater({ http: o.http, system: o.system, current: o.current || '1.23.0', store: o.store || memStore(), now: o.now, getSettings: () => ({ updates: { server: SERVER } }), root: '/ext' });
const LOOK = 'tv.madtomato.moe.look', ANIM = 'tv.madtomato.moe.animate';

test('checkAll(): this product and the MOE products beside it, each against its own feed; copies it must not touch are left out', async () => {
  const http = serverOf({ [U.PRODUCT]: '1.24.0', [LOOK]: '1.24.0', [ANIM]: '1.24.0' });
  const sys = suiteSystem([[U.PRODUCT, '1.23.0'], [LOOK, '1.22.0'], [ANIM, '1.24.0'], ['tv.madtomato.moe.design', '1.0.0', { linked: true }], ['tv.madtomato.moe.quick', '1.0.0', { install: null }], ['tv.madtomato.moe.panels', '1.1.0']]);
  const r = await makeSuite({ http, system: sys }).checkAll();
  assert.deepEqual(r.items.map((x) => [x.name, x.from, x.update.version]), [['MOE Motion', '1.23.0', '1.24.0'], ['MOE Look', '1.22.0', '1.24.0']]);
  assert.equal(http.asked.length, 3, 'a developer link, a hand-made copy and a retired product are never asked about');
  // before the first approval the server is empty: nothing to say
  const none = await makeSuite({ http: serverOf({}), system: sys }).checkAll();
  assert.deepEqual([none.ok, none.none, none.items.length], [false, true, 0]);
  // a feed that answers for ANOTHER product is refused
  const wrong = { get: async () => ({ status: 200, body: JSON.stringify(feed({ product: LOOK, release: { version: '9.0.0' } })) }) };
  assert.equal((await makeSuite({ http: wrong, system: suiteSystem([]) }).checkAll()).items.length, 0);
});

test('updateAll(): one press downloads and verifies all, then every installer waits for After Effects; one bad file starts none', async () => {
  const http = serverOf({ [U.PRODUCT]: '1.24.0', [LOOK]: '1.24.0' });
  const sys = suiteSystem([[LOOK, '1.22.0']]);
  const store = memStore(), up = makeSuite({ http, system: sys, store });
  const { items } = await up.checkAll();
  const seen = [];
  assert.equal((await up.updateAll(items, (p) => seen.push(p))).ok, true);
  assert.deepEqual(sys.calls.launch, [['/tmp/moe/MOE-Look-Setup-1.24.0.exe', ['/WAITAE']], ['/tmp/moe/MOE-Motion-AI-Setup-1.24.0.exe', ['/WAITAE']]]);
  assert.ok(up.waiting(items, Date.now() - 60e3));
  assert.equal(up.arrived(), null, 'still the old version');
  // after After Effects reopened: said once
  const after = makeSuite({ http, system: sys, store, current: '1.24.0' });
  assert.equal(after.arrived(), '1.24.0'); assert.equal(after.arrived(), null);
  const bad = suiteSystem([[LOOK, '1.22.0']]);
  bad.sha256File = async (f) => (/Look/.test(f) ? 'c'.repeat(64) : SHA);
  const r = await makeSuite({ http, system: bad }).updateAll(items);
  assert.equal(r.ok, false); assert.match(r.error, /^MOE Look: .*does not match/);
  assert.equal(bad.calls.launch.length, 0); assert.equal(bad.calls.removed.length, 2, 'the good file goes too');
});

test('The offer opens once: Later waits a day, another MOE panel does not repeat it, a newer release asks again', async () => {
  let t = 1e12; const store = memStore(), now = () => t;
  const sys = suiteSystem([]), a = makeSuite({ http: serverOf({ [U.PRODUCT]: '1.24.0' }), system: sys, store, now }), b = makeSuite({ http: serverOf({}), system: sys, store, now });
  const { items } = await a.checkAll();
  assert.ok(a.mayPrompt(items)); a.shown(items);
  assert.equal(b.mayPrompt(items), false, 'the other panel stays quiet');
  a.later(items); t += 23 * 3600e3; assert.equal(a.mayPrompt(items), false);
  const newer = (await makeSuite({ http: serverOf({ [U.PRODUCT]: '1.25.0' }), system: sys }).checkAll()).items;
  assert.ok(a.mayPrompt(newer)); t += 2 * 3600e3; assert.ok(a.mayPrompt(items));
});

test('siblings(): the MOE folders beside this one, on a real disk', () => {
  process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
  const sys = require('../extension/core/platform/node').createNodePlatform().system;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-cep-'));
  for (const [n, v] of [['tv.madtomato.moe.animate', '1.22.0'], ['tv.madtomato.moe.look', null], ['com.other.panel', '1.0.0']]) { fs.mkdirSync(path.join(dir, n)); if (v) fs.writeFileSync(path.join(dir, n, 'install.json'), JSON.stringify({ installer: 'nsis', version: v })); }
  assert.deepEqual(sys.siblings(path.join(dir, 'tv.madtomato.moe.animate')).map((x) => [x.bundle, x.install && x.install.version]), [['tv.madtomato.moe.animate', '1.22.0'], ['tv.madtomato.moe.look', null]]);
  assert.deepEqual(sys.siblings(path.join(dir, 'nowhere', 'x')), []);
});

test('The suite table is the products that are really built; a plugin asks for its own feed', () => {
  const ED = require('../tools/edition');
  const built = Object.values(ED.PLUGINS).map((E) => [E.bundle, E.name, `${E.file}-latest.json`, E.file]);
  for (const [b, name, feedFile, file] of built) assert.deepEqual(U.SUITE[b], { name, feed: feedFile, file });
  assert.equal(Object.keys(U.SUITE).length, built.length + 1);
  assert.match(U.SERVER, /^https:\/\/updates\.moemotion\.com\/$/);
});

test('A release needs words for customers; the server build copies only files that match, and one mismatch stops it', async () => {
  const S = require('../tools/stage-update');
  assert.ok(S.customerNotes(require('../package.json').version).length > 40);
  assert.throws(() => S.customerNotes('0.0.1'), /release-notes\/0\.0\.1\.txt/);
  assert.throws(() => S.serverConfig('main'), /40-character/);
  assert.match(S.serverConfig('a'.repeat(40)).buildCommand, /^S=https:\/\/raw\.githubusercontent\.com\/[^;]+\/a{40}; curl -fsSL --retry 5 \$\{SOURCE_TOKEN:\+-H "Authorization: token \$SOURCE_TOKEN"\} -O \$S\/build\.js -O \$S\/release\.json && MOE_SOURCE=\$S node build\.js$/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-srv-')), files = path.join(dir, 'files');
  fs.mkdirSync(files);
  for (const s of Object.values(U.SUITE)) fs.writeFileSync(path.join(files, `${s.file}-Setup-2.0.0.exe`), crypto.randomBytes(2000));
  let faults = 0, asked = 0;
  const http = require('http').createServer((q, r) => { asked++; if (faults > 0) { faults--; r.writeHead(503); return r.end(); } const f = path.join(files, path.basename(q.url)); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.end(fs.readFileSync(f)); });
  await new Promise((r) => http.listen(0, '127.0.0.1', r));
  const { execFile } = require('child_process');
  const build = () => new Promise((r) => execFile(process.execPath, [path.join(dir, 'build.js')], { env: Object.assign({}, process.env, { NODE_USE_ENV_PROXY: '', HTTP_PROXY: '', http_proxy: '', MOE_RETRY_MS: '1' }) }, (e, out, err) => r({ code: e ? e.code : 0, out: out + err })));
  fs.copyFileSync(path.join(__dirname, '../server/updates/build.js'), path.join(dir, 'build.js'));
const rel = S.manifestOf({ version: '2.0.0', ids: S.PRODUCTS.map((p) => p.id), dir: files, published: '2027-01-01T00:00:00Z', notes: () => 'New <b>things</b>' });
  rel.source = `http://127.0.0.1:${http.address().port}`;
  try {
    fs.writeFileSync(path.join(dir, 'release.json'), JSON.stringify(rel));
    const ok = await build(); assert.equal(ok.code, 0, ok.out);
    for (const [product, s] of Object.entries(U.SUITE)) {
      const p = U.parseFeed(fs.readFileSync(path.join(dir, 'public', s.feed), 'utf8'), { feedUrl: `https://u.example/${s.feed}`, current: '1.23.0', product });
      assert.equal(p.ok && p.newer, true, `${s.name} ${p.error}`);
      assert.equal(p.update.url, `https://u.example/${s.file}-Setup-2.0.0.exe`);
      assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, 'public', `${s.file}-Setup-2.0.0.exe`))).digest('hex'), p.update.sha256);
    }
    assert.match(fs.readFileSync(path.join(dir, 'public/index.html'), 'utf8'), /New &lt;b&gt;things/);
    // GitHub's odd 503 is asked again; a fault that stays, or a file that is not there, stops the build
    faults = 3; const again = await build(); assert.equal(again.code, 0, again.out); assert.match(again.out, /answered 503, asking again/);
    faults = 99; assert.equal((await build()).code, 1); faults = 0;
    const gone = path.join(files, 'MOE-Look-Setup-2.0.0.exe'); fs.renameSync(gone, `${gone}.x`); asked = 0;
    const missing = await build(); assert.equal(missing.code, 1); assert.match(missing.out, /MOE-Look-Setup-2\.0\.0\.exe: the source answered 404/); assert.ok(asked <= S.PRODUCTS.length); fs.renameSync(`${gone}.x`, gone);
    fs.appendFileSync(path.join(files, 'MOE-Look-Setup-2.0.0.exe'), 'x');
    const bad = await build(); assert.equal(bad.code, 1); assert.match(bad.out, /MOE-Look-Setup-2\.0\.0\.exe: size or SHA-256/);
  } finally { http.close(); }
});

test('The installer: a second copy leaves, an older one never goes over a newer, 24 h without a close installs nothing', () => {
  const src = fs.readFileSync(path.join(__dirname, '../installer/moe-motion-ai.nsi'), 'utf8');
  assert.match(src, /MOE-wait-\$\{BUNDLE\}-\$\{VERSION\}/); assert.match(src, /MOE-install-\$\{BUNDLE\}/);
  assert.match(src, /giveup:\n\s+Quit/); assert.match(src, /StrCmp \$R7 "waited" 0 \+2\n\s+Quit/);
  // v1.24.8: it waits on After Effects' own process; a look every 3 s missed a quick close-and-open and installed nothing
  const wait = src.slice(src.indexOf('Function WaitForAE'), src.indexOf('; Remove one legacy folder'));
  assert.match(wait, /OpenProcess\(i 0x100000, i 0, i r4\)/); assert.match(wait, /WaitForSingleObject\(p r5, i 60000\) i \.r6/);
  assert.doesNotMatch(wait, /Sleep (?!1000\b)\d+/, 'nothing in the wait is longer than a second');
});

/* ---------- v1.24.2: trial versions reach the owner's computer by themselves, and nobody else's ---------- */
test('Trial: only a computer on trial versions reads the trial address; the newer of trial and released wins', async () => {
  const at = (trial, trialV, liveV) => {
    const asked = [];
    const http = { get: async (url) => {
      asked.push(url);
      const v = url.startsWith(U.TRIAL) ? trialV : liveV;
      return v ? { status: 200, body: JSON.stringify(feed({ release: { version: v }, installer: { url: `MOE-Motion-AI-Setup-${v}.exe`, sha256: SHA, size: 1000 } })) } : { status: 404, body: '' };
    } };
    return U.createUpdater({ http, system: suiteSystem([]), current: '1.24.2', store: memStore(), getSettings: () => ({ updates: { server: SERVER, trial } }), root: '/ext' }).checkAll().then((r) => ({ asked, r, url: r.items[0] && r.items[0].update.url }));
  };
  const customer = await at(undefined, '1.24.9', '1.23.1');
  assert.deepEqual([customer.r.items.length, customer.asked.some((u) => u.startsWith(U.TRIAL))], [0, false]);
  assert.equal((await at(true, '1.24.3', '1.23.1')).url, `${U.TRIAL}MOE-Motion-AI-Setup-1.24.3.exe`);
  assert.equal((await at(true, null, '1.25.0')).url, `${SERVER}MOE-Motion-AI-Setup-1.25.0.exe`, 'a release reaches the trial computer too');
  assert.equal((await at(true, '1.24.9', '1.25.0')).url, `${SERVER}MOE-Motion-AI-Setup-1.25.0.exe`);
  assert.equal((await at(true, '1.24.3', null)).r.ok, true);
});

test('Trial: the mark is only in a trial build, a release refuses it, and a trial must go up', () => {
  process.env.MOE_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-data-'));
  const sys = require('../extension/core/platform/node').createNodePlatform().system, ext = path.join(__dirname, '../extension');
  assert.equal(sys.extensionInfo(ext).trial, false, 'the source has no trial.json');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-tr-')); fs.writeFileSync(path.join(dir, 'trial.json'), '{}');
  assert.equal(sys.extensionInfo(dir).trial, true);
  assert.match(fs.readFileSync(path.join(__dirname, '../tools/stage-update.js'), 'utf8'), /This is a trial build/);
  const T = require('../tools/trial'), was = (f) => (f === 'latest.json' ? { release: { version: '1.24.2' } } : null);
  assert.throws(() => T.checkNewer('1.24.2', ['full'], was), /already on trial/);
  T.checkNewer('1.24.3', ['full', 'animate'], was);
});

/* ---------- v1.23.1: choose the plugins of every release ---------- */
test('Who needs a release: the tool\'s plugin, MOE Quick (it runs every tool) and the full panel; shared files reach all', () => {
  const R = require('../tools/release-scope');
  const of = (...f) => R.affected(f).ids;
  assert.deepEqual(of('extension/features/motion/keyPlan.js'), ['full', 'animate', 'quick']);
  assert.deepEqual(of('extension/features/glass/thick.js', 'docs/a.md', 'tests/b.test.js'), ['full', 'look', 'quick']);
  assert.deepEqual(of('extension/host/ops/glass.jsx'), ['full', 'look', 'quick'], 'a host file reaches the tools that use its ops');
  assert.deepEqual(of('extension/app/ui/lookComposer.js'), ['full', 'look'], 'a page is one plugin\'s own');
  assert.deepEqual(of('extension/app/ui/views/reader.js'), ['full']);
  for (const f of ['extension/app/ui/shell.js', 'extension/css/styles.css', 'extension/core/updater.js', 'installer/moe-motion-ai.nsi']) assert.deepEqual(of(f), R.IDS, f);
  assert.deepEqual(of('CHANGELOG.md', 'tools/x.js', 'extension/features/selftest/runner.js'), []);
  for (const list of Object.values(R.PAGES)) for (const p of list) assert.ok(fs.existsSync(path.join(__dirname, '../extension/app/ui', `${p}.js`)), p);
  assert.deepEqual(R.parse('Look, animate'), ['full', 'animate', 'look']); assert.deepEqual(R.parse('all'), R.IDS);
  assert.deepEqual(R.parse('quick'), ['quick'], 'MOE Quick is its own product: its release moves nobody else'); assert.deepEqual(R.parse('quick,look'), ['full', 'look', 'quick']);
  assert.throws(() => R.parse(''), /Say who gets it/); assert.throws(() => R.parse('luck'), /Unknown: luck/);
});

test('A release changes only its own plugins: the rest stay exactly as approved, one never released stays absent', () => {
  const S = require('../tools/stage-update');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-rel-'));
  const exe = (id, v) => fs.writeFileSync(path.join(dir, `${S.PRODUCTS.find((p) => p.id === id).file}-Setup-${v}.exe`), `${id} ${v}`);
  const make = (version, ids, live) => { ids.forEach((id) => exe(id, version)); return S.manifestOf({ version, ids, dir, live, published: `on ${version}`, code: `c${version}`, notes: (v, id) => `${id} news ${v}` }); };
  const at = (r) => Object.fromEntries(r.products.map((p) => [p.name, `${p.version}${p.fresh ? '*' : ''}`]));
  const one = make('1.0.0', ['full', 'animate']);
  assert.deepEqual(at(one), { 'MOE Motion': '1.0.0*', 'MOE Animate': '1.0.0*' });
  const two = make('1.1.0', ['full', 'look'], one);
  assert.deepEqual(at(two), { 'MOE Motion': '1.1.0*', 'MOE Animate': '1.0.0', 'MOE Look': '1.1.0*' });
  const A = (r) => { const p = Object.assign({}, r.products.find((x) => x.name === 'MOE Animate')); delete p.fresh; return p; };
  assert.deepEqual(A(two), A(one), 'file, SHA-256, words and date untouched');
  assert.equal(two.products.find((p) => p.name === 'MOE Look').notes, 'look news 1.1.0');
  assert.throws(() => make('1.1.0', ['full', 'animate'], two), /MOE Motion is already at 1\.1\.0/);
});

test('The panel: someone with Animate and Look gets only the one that was released, with its own words', async () => {
  const http = serverOf({ [ANIM]: '1.24.0', [LOOK]: '1.23.0' });
  const r = await makeSuite({ http, system: suiteSystem([[ANIM, '1.23.0'], [LOOK, '1.23.0']]) }).checkAll();
  assert.deepEqual(r.items.map((x) => x.name), ['MOE Animate']);
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/views/settings.js'), 'utf8');
  assert.match(src, /notesOf\(items, mine\)/);
});
