'use strict';
/**
 * Updates (docs/features/UPDATES.md, v1.23 - the owner: "I approve a release, everyone who installed the plugin gets
 * it, and one press on Update does the rest").
 *
 * The server is the owner's own: https://updates.moemotion.com/ - one small feed per MOE product, next to its installer:
 *   { format: 'moe-update', version: 1, product: 'tv.madtomato.moe.animate',
 *     release: { version, published, notes, minAE },
 *     installer: { url (absolute or relative to the feed), sha256, size } }
 * Nothing is there until the owner approves a release.
 *
 * Flow: check (this product AND the other MOE products installed beside it) -> one press -> download each installer to
 * the temp folder -> verify size + SHA-256 -> start it. v1.24.9 (the owner approved it): /LIVE replaces the installed copy
 * while After Effects stays open and the panel loads again; where that is not possible, or fails, /WAITAE waits until
 * After Effects closes. Nothing runs without the user's press; a file that fails verification is deleted.
 * The feed is untrusted input: every field is validated here.
 */

const PRODUCT = 'tv.madtomato.moe.motionai';
const SERVER = 'https://updates.moemotion.com/';
/**
 * v1.24.2 - the owner: "I can't install by hand every time". Trial versions, for the owner's own computer only: a trial
 * copy (built with --trial, it carries trial.json) also looks here, downloads by itself and installs when After Effects
 * closes. A released copy never carries trial.json, so a customer's panel never reads this address.
 */
/* Trials also come from a private address the trial copy itself carries (server/trial), so the source repository can be private. It is never written in this file. */
const TRIAL = 'https://raw.githubusercontent.com/elmouhnds/moe-motion-ai-legacy/trial/';
/** Every MOE product: its bundle id (= its extension folder) → name and feed file (tools/build-release.js writes them). */
const SUITE = {
  'tv.madtomato.moe.motionai': { name: 'MOE Motion', feed: 'latest.json', file: 'MOE-Motion-AI' },
  'tv.madtomato.moe.animate': { name: 'MOE Animate', feed: 'MOE-Animate-latest.json', file: 'MOE-Animate' },
  'tv.madtomato.moe.mograph': { name: 'MOE MoGraph', feed: 'MOE-MoGraph-latest.json', file: 'MOE-MoGraph' },
  'tv.madtomato.moe.design': { name: 'MOE Design', feed: 'MOE-Design-latest.json', file: 'MOE-Design' },
  'tv.madtomato.moe.look': { name: 'MOE Look', feed: 'MOE-Look-latest.json', file: 'MOE-Look' },
  'tv.madtomato.moe.quick': { name: 'MOE Quick', feed: 'MOE-Quick-latest.json', file: 'MOE-Quick' }
};
/** From this version a panel notices by itself that it was replaced; an older one, still open, would keep old code. */
const LIVE_FROM = '1.24.9';
const MAX_SIZE = 300 * 1024 * 1024;

function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || ''));
  return m ? m.slice(1).map(Number) : null;
}
/** -1 / 0 / 1; invalid versions sort lowest. */
function compare(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  if (!x || !y) return x ? 1 : y ? -1 : 0;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  return 0;
}

function resolveUrl(url, feedUrl) {
  try { return new URL(url, feedUrl).toString(); } catch (e) { return null; }
}

/** Validate a feed document. Returns { ok, error?, update? }. */
function parseFeed(text, { feedUrl, current, allowHttp = false, product = PRODUCT }) {
  let doc;
  try { doc = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { ok: false, error: 'The update feed is not valid JSON' }; }
  if (!doc || doc.format !== 'moe-update') return { ok: false, error: 'Not a MOE update feed (format "moe-update")' };
  if (doc.product !== product) return { ok: false, error: `This feed is for another product (${String(doc.product).slice(0, 60)})` };
  const r = doc.release || {}, ins = doc.installer || {};
  if (!parseVersion(r.version)) return { ok: false, error: 'The feed has no valid version' };
  if (!/^[a-f0-9]{64}$/i.test(ins.sha256 || '')) return { ok: false, error: 'The feed has no valid SHA-256 for the installer' };
  if (!(Number.isInteger(ins.size) && ins.size > 0 && ins.size <= MAX_SIZE)) return { ok: false, error: 'The feed has no valid installer size' };
  const url = resolveUrl(ins.url, feedUrl);
  if (!url) return { ok: false, error: 'The installer URL is not valid' };
  const proto = new URL(url).protocol;
  if (!(proto === 'https:' || (allowHttp && proto === 'http:'))) return { ok: false, error: 'Updates are only downloaded over HTTPS' };
  if (!/\.exe$/i.test(new URL(url).pathname)) return { ok: false, error: 'The installer must be a .exe' };
  const update = {
    version: r.version, published: typeof r.published === 'string' ? r.published.slice(0, 40) : '',
    notes: typeof r.notes === 'string' ? r.notes.slice(0, 4000) : '', minAE: typeof r.minAE === 'string' ? r.minAE.slice(0, 10) : '',
    url, sha256: ins.sha256.toLowerCase(), size: ins.size
  };
  return { ok: true, update, newer: compare(update.version, current) > 0 };
}

/** How this copy was installed: 'installer' | 'dev-link' | 'manual' | 'unknown'. */
function installKind(info) {
  if (!info) return 'unknown';
  if (info.linked) return 'dev-link';
  if (info.install && info.install.installer === 'nsis') return 'installer';
  return 'manual';
}

function createUpdater({ http, system, getSettings, current, logger, root, store = null, now = () => Date.now() }) {
  const log = (msg, data) => { if (logger) logger.info('update', msg, data); };
  const server = () => { const u = (getSettings().updates || {}).server; return u ? String(u).replace(/\/*$/, '/') : SERVER; };
  /* What the MOE panels tell each other (one data folder): which update one of them already showed, started or put off. */
  const KEY = 'update-state';
  const state = () => (store && store.get(KEY, null)) || {};
  const save = (patch) => { if (store) store.set(KEY, Object.assign({}, state(), patch)); };
  /** One feed: { ok, error?, update?, newer? }. Redirects are followed (HTTPS only), the size is capped. */
  async function read(feedUrl, product, have) {
    let u;
    try { u = new URL(feedUrl); } catch (e) { return { ok: false, error: 'The update address is not valid' }; }
    if (u.protocol !== 'https:') return { ok: false, error: 'The update address must start with https://' };
    let res;
    try {
      res = http.get ? await http.get(feedUrl, { maxBytes: 256 * 1024, timeoutMs: 20000, accept: 'application/json' })
        : await http.request({ method: 'GET', url: feedUrl, headers: { accept: 'application/json' }, timeoutMs: 20000 });
    } catch (e) {
      return { ok: false, offline: true, error: `Cannot reach the update server (${e.code || e.message})` };
    }
    if (res.status === 404) return { ok: false, none: true, error: 'No release has been published yet' };
    if (res.status !== 200) return { ok: false, error: `The update server answered ${res.status}` };
    return parseFeed(res.body, { feedUrl, current: have, product });
  }
  const U = {
    current, product: PRODUCT, root,
    get server() { return server(); },
    /** Is this computer on trial versions? (settings.updates.trial - set by the first trial copy, switched off in Settings) */
    get trial() { return (getSettings().updates || {}).trial === true; },
    /** Where trials are read: the private address a trial copy brought, and the branch while it can be read. */
    trialSources() {
      const from = String((getSettings().updates || {}).trialFrom || '');
      return [/^https:\/\/[^\s?#]+$/.test(from) ? from.replace(/\/*$/, '/') : null, TRIAL].filter(Boolean);
    },
    installInfo() {
      const info = system && system.extensionInfo ? system.extensionInfo(root) : null;
      return Object.assign({ kind: installKind(info) }, info || {});
    },
    /** This product + the other MOE products installed beside it (their install.json, written by the installer). */
    installed() {
      const out = [{ product: PRODUCT, version: current }];
      const near = system && system.siblings ? system.siblings(root) : [];
      for (const x of near) if (SUITE[x.bundle] && x.bundle !== PRODUCT && !x.linked && x.install && x.install.installer === 'nsis' && parseVersion(x.install.version)) out.push({ product: x.bundle, version: x.install.version });
      return out;
    },
    /** The version on disk now (install.json): this product's, or a neighbour's. null when it cannot be read. */
    installedVersion(product = PRODUCT) {
      const x = product === PRODUCT ? U.installInfo() : ((system && system.siblings ? system.siblings(root) : []).find((s) => s.bundle === product) || {});
      const v = x.install && x.install.version;
      return parseVersion(v) ? v : null;
    },
    /** May this one be replaced while After Effects is open? */
    canLive: (x) => !!(system && system.run) && U.installInfo().kind === 'installer' && compare(x.from, LIVE_FROM) >= 0,
    /** Read this product's feed only. */
    async check(feedUrl = server() + SUITE[PRODUCT].feed) {
      const r = await read(feedUrl, PRODUCT, current);
      log('checked', { ok: r.ok, latest: r.update && r.update.version, newer: r.newer });
      return r;
    },
    /** Every installed MOE product: { ok, error?, items: [{ product, name, from, update }] } - items = the newer ones. */
    async checkAll() {
      const list = U.installed();
      const got = await Promise.all(list.map(async (x) => {
        const feed = SUITE[x.product].feed, live = read(server() + feed, x.product, x.version);
        if (!U.trial) return live;
        const all = await Promise.all([live, ...U.trialSources().map((s) => read(s + feed, x.product, x.version))]);
        return all.reduce((a, b) => (b.ok && (!a.ok || compare(b.update.version, a.update.version) > 0) ? b : a)); // the newest of released and trial
      }));
      const items = list.map((x, i) => ({ product: x.product, name: SUITE[x.product].name, from: x.version, update: got[i].update, newer: got[i].ok && got[i].newer })).filter((x) => x.newer);
      log('checked all', { products: list.length, newer: items.map((x) => `${x.name} ${x.update.version}`).join(', ') });
      return { ok: got[0].ok || items.length > 0, error: got[0].error, none: got[0].none, offline: got[0].offline, latest: got[0].update || null, items };
    },
    /** Download + verify. Returns { ok, file?, error? }; a bad file is deleted. */
    async download(update, onProgress, product = PRODUCT) {
      if (!system || !system.download) return { ok: false, error: 'Downloads are not available here' };
      const file = system.tempPath(`${SUITE[product].file}-Setup-${update.version}.exe`);
      try {
        await system.download(update.url, file, { maxBytes: update.size + 1024, onProgress });
      } catch (e) {
        system.removeFile(file);
        return { ok: false, error: `Download failed (${e.code || e.message})` };
      }
      const size = system.fileSize(file);
      const sha = await system.sha256File(file);
      if (size !== update.size || sha !== update.sha256) {
        system.removeFile(file);
        log('verification failed', { size, expected: update.size });
        return { ok: false, error: 'The download does not match the feed (size or SHA-256) — it was deleted' };
      }
      log('downloaded', { product, version: update.version, size });
      return { ok: true, file, sha256: sha };
    },
    /** Start the installer. when: 'on-close' (wait for After Effects to quit) | 'now'. */
    launch(file, when = 'on-close') {
      if (!system || !system.launch) return { ok: false, error: 'Cannot start programs here' };
      if (!/\.exe$/i.test(file)) return { ok: false, error: 'Choose a MOE Setup .exe' };
      system.launch(file, when === 'on-close' ? ['/WAITAE'] : []);
      log('installer started', { when });
      return { ok: true };
    },
    /**
     * One press: every item is downloaded and verified first; only when ALL are good do the installers start. A failure
     * starts nothing. `ready(version)` is asked once before the first live one: the panel covers itself, or says no.
     * Returns { ok, live: [products replaced now], waiting: [products that wait for After Effects to close] }.
     */
    async updateAll(items, onProgress, { ready = null } = {}) {
      const total = items.reduce((n, x) => n + x.update.size, 0);
      const files = [];
      let before = 0;
      for (const x of items) {
        const r = await U.download(x.update, (got) => { if (onProgress) onProgress(Math.min(1, (before + got) / total), x); }, x.product);
        if (!r.ok) { for (const f of files) system.removeFile(f.file); return { ok: false, error: `${x.name}: ${r.error}` }; }
        files.push({ x, file: r.file });
        before += x.update.size;
      }
      const live = [], waiting = [];
      const mark = (x) => save({ started: Object.assign({}, state().started, { [x.product]: { version: x.update.version, at: now() } }), later: null });
      const mine = items.find((x) => x.product === PRODUCT) || items[0];
      const may = !!ready && files.some((f) => U.canLive(f.x)) && await ready(mine.update.version);
      // this product last: its panel loads again right after
      for (const f of files.slice().sort((a, b) => (a.x.product === PRODUCT) - (b.x.product === PRODUCT))) {
        if (may && U.canLive(f.x)) {
          mark(f.x);
          const r = await system.run(f.file, ['/LIVE'], { timeoutMs: 90000 });
          const on = U.installedVersion(f.x.product);
          log('live update', { product: f.x.product, version: f.x.update.version, code: r.code, installed: on });
          if (r.code === 0 && on === f.x.update.version) { system.removeFile(f.file); live.push(f.x.product); continue; }
        }
        const r = U.launch(f.file, 'on-close');
        if (!r.ok) return r;
        mark(f.x); waiting.push(f.x.product);
      }
      return { ok: true, items, live, waiting };
    },
    /** One name for an offer (what is new, at which version) - "later" and "already shown" are remembered by it. */
    keyOf: (items) => items.map((x) => `${x.product}@${x.update.version}`).sort().join(' '),
    /** Not now: ask again after `hours`. A newer release asks at once. */
    later(items, hours = 24) { save({ later: { key: U.keyOf(items), until: now() + hours * 3600e3 } }); },
    /** May the panel open the offer by itself? No when it was put off, or another MOE panel shows it right now. */
    mayPrompt(items) {
      const s = state(), key = U.keyOf(items);
      if (s.later && s.later.key === key && now() < s.later.until) return false;
      if (s.shown && s.shown.key === key && now() - s.shown.at < 10 * 60e3) return false;
      return true;
    },
    shown(items) { save({ shown: { key: U.keyOf(items), at: now() } }); },
    /** Items an installer is already waiting to install in this After Effects session (`since` = when it started). */
    waiting(items, since) {
      const st = state().started || {};
      return items.length > 0 && items.every((x) => st[x.product] && st[x.product].version === x.update.version && st[x.product].at >= since);
    },
    /** The version an update just brought this product to (said once), or null. */
    arrived() {
      const started = Object.assign({}, state().started), mine = started[PRODUCT];
      if (!mine || compare(current, mine.version) < 0) return null;
      delete started[PRODUCT];
      save({ started });
      return current;
    }
  };
  return U;
}

module.exports = { createUpdater, parseFeed, compare, installKind, PRODUCT, SERVER, TRIAL, SUITE, MAX_SIZE, LIVE_FROM };
