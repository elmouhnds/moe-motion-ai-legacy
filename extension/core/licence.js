'use strict';
/**
 * The licence (docs/features/LICENCE.md, the owner approved the screen and its numbers on 2026-12-22): 14 days of trial,
 * one key on 2 computers, 30 days with no internet.
 *
 * OFF until LIVE is true: a store has to be chosen first. While it is off every tool runs and nothing is asked, stored
 * or sent.
 *
 * The panel talks to MOE's own address, never to the store: the store can change without touching an installed copy. The
 * address answers with a PASS, `<payload>.<signature>` in base64url: payload = { v, product, machine, seat, tail, used,
 * issued, until }, signed with Ed25519. The panel holds only the public key, so it can check a pass with no internet and
 * cannot make one. A pass is for this product on this computer. The answer of the server is untrusted until it verifies.
 *
 * What it cannot do: this is JavaScript on the person's own computer. It keeps honest people honest; it does not stop
 * someone who edits the files.
 */
const LIVE = false;
const SERVER = 'https://licence.moemotion.com/';
const PUBLIC_KEY = ''; // SPKI PEM; the private half lives only on the server
const BUY_URL = ''; // the store page; the Buy button is not shown without it
const RULES = { trialDays: 14, computers: 2, offlineDays: 30 };

const DAY = 86400e3, RENEW = 3 * DAY, DOC = 'licence';
/** What still runs with no licence: taking MOE's own work away, and repairing what is already made. */
const FREE = new Set(['kit.trash', 'kit.removeRig', 'links.relink']);

const SAY = {
  BAD_KEY: 'This key is not complete. Copy all of it from your email.',
  UNKNOWN_KEY: 'This key was not found. Copy it again from your email.',
  WRONG_PRODUCT: 'This key is for another MOE product.',
  TOO_MANY: `This key is on ${RULES.computers} computers already. On one of them open Settings, Licence, and press Remove.`,
  ENDED: 'This licence is no longer active. Write to us if that is a mistake.',
  OFFLINE: 'No internet right now. Connect and try again.',
  SERVER: 'The licence server did not answer as it should. Try again in a few minutes.'
};

const cleanKey = (k) => String(k || '').trim().replace(/\s+/g, '').toUpperCase();
const goodKey = (k) => /^[A-Z0-9]{2,}(-[A-Z0-9]{2,}){2,7}$/.test(k) && k.length <= 64;

/** A pass → its payload, or null when it is not signed by MOE, or is for another product or computer. */
function readPass(pass, { publicKey, verify, product, machine }) {
  try {
    const m = /^([\w-]{10,2000})\.([\w-]{40,200})$/.exec(String(pass || ''));
    if (!m || !publicKey || !verify(publicKey, m[1], m[2])) return null;
    const p = JSON.parse(Buffer.from(m[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    const ok = p && p.v === 1 && p.product === product && p.machine === machine && Number.isFinite(p.issued) && Number.isFinite(p.until) && typeof p.seat === 'string';
    return ok ? { seat: p.seat.slice(0, 200), tail: String(p.tail || '').slice(0, 8), used: Math.max(1, Math.min(99, Number(p.used) || 1)), issued: p.issued, until: p.until } : null;
  } catch (e) { return null; }
}

/**
 * Where a product stands at time t. rec = what is stored: { trialFrom, key, pass, ended, seen }.
 * → { mode, days?, tail?, used? }: first (nothing yet) · trial · on · check (30 days with no internet) · over (trial or licence ended)
 */
function stateOf(rec, pass, t) {
  const r = rec || {}, at = Math.max(t, Number(r.seen) || 0); // a clock set back gives no extra days
  if (pass) {
    // `until` never reaches further than the rule, whatever the server says
    const until = Math.min(pass.until, pass.issued + RULES.offlineDays * DAY), base = { tail: pass.tail, used: pass.used };
    return at < until ? Object.assign({ mode: 'on', days: Math.ceil((until - at) / DAY) }, base) : Object.assign({ mode: 'check' }, base);
  }
  if (r.ended) return { mode: 'over', why: 'licence' };
  if (Number.isFinite(r.trialFrom)) {
    const left = r.trialFrom + RULES.trialDays * DAY - at;
    return left > 0 ? { mode: 'trial', days: Math.min(RULES.trialDays, Math.ceil(left / DAY)) } : { mode: 'over', why: 'trial' };
  }
  return { mode: 'first' };
}

/** deps: { store, http, system, product, logger, now?, live?, server?, publicKey?, buyUrl? } (the last four: tests and the preview) */
function createLicence({ store, http, system, product, logger, now = () => Date.now(), live = LIVE, server = SERVER, publicKey = PUBLIC_KEY, buyUrl = BUY_URL }) {
  const active = !!(live && publicKey);
  let machine = null, asking = null;
  const rec = () => (store.get(DOC, {}) || {})[product] || {};
  const save = (patch) => { const all = store.get(DOC, {}) || {}; store.set(DOC, Object.assign({}, all, { [product]: Object.assign({}, all[product], patch) })); };
  /** This computer as a one-way code: the name of the computer or the person is never sent. */
  function machineId() {
    if (machine) return machine;
    machine = (system && system.machineId && system.machineId()) || rec().machine || '';
    if (!machine) { machine = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join(''); save({ machine }); }
    return machine;
  }
  const passOf = (p) => readPass(p, { publicKey, verify: (system && system.verifyEd25519) || (() => false), product, machine: machineId() });
  const fail = (code) => ({ ok: false, code, error: SAY[code] || SAY.SERVER });

  async function ask(what, body) {
    let res;
    try {
      res = await http.request({ method: 'POST', url: server + what, headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(Object.assign({ product, machine: machineId() }, body)), timeoutMs: 20000 });
    } catch (e) { return fail('OFFLINE'); }
    let d;
    try { d = JSON.parse(String(res.body).slice(0, 20000)); } catch (e) { return fail('SERVER'); }
    if (d && d.ok === true && res.status === 200) return { ok: true, pass: d.pass };
    return fail(d && ['UNKNOWN_KEY', 'WRONG_PRODUCT', 'TOO_MANY', 'ENDED'].includes(d.code) ? d.code : 'SERVER');
  }

  const L = {
    active, rules: RULES, buyUrl, free: FREE,
    state() {
      if (!active) return { mode: 'off' };
      const r = rec(), t = now();
      if (t > (Number(r.seen) || 0) + 3600e3) save({ seen: t });
      return stateOf(r, passOf(r.pass), t);
    },
    /** The executor asks this before every run: '' = go on, else the reason in words. */
    refuses(toolId) {
      if (!active || FREE.has(toolId)) return '';
      const s = L.state();
      if (s.mode === 'on' || s.mode === 'trial') return '';
      return s.mode === 'first' ? 'Start the free trial or add your key first' : s.mode === 'check' ? 'Connect to the internet once, so MOE can check your licence' : s.why === 'trial' ? 'Your trial has ended. Add your key to use the tools again' : SAY.ENDED;
    },
    startTrial() {
      if (L.state().mode !== 'first') return L.state();
      save({ trialFrom: now(), seen: now() });
      return L.state();
    },
    async activate(typed) {
      const key = cleanKey(typed);
      if (!goodKey(key)) return fail('BAD_KEY');
      const a = await ask('activate', { key });
      if (!a.ok) return a;
      if (!passOf(a.pass)) return fail('SERVER');
      save({ key, pass: a.pass, ended: false, seen: now(), asked: now() });
      if (logger) logger.info('licence', 'activated');
      return { ok: true, state: L.state() };
    },
    /** Look again, quietly, when the pass is a few days old. No internet changes nothing; only a clear "no" ends it. */
    renew(force) {
      const r = rec(), p = active && r.key ? passOf(r.pass) : null;
      if (!p) return Promise.resolve(null);
      if (!force && (now() - p.issued < RENEW || now() - (Number(r.asked) || 0) < DAY / 2)) return Promise.resolve(null);
      if (asking) return asking;
      asking = (async () => {
        save({ asked: now() });
        const a = await ask('renew', { key: r.key, seat: p.seat });
        if (a.ok && passOf(a.pass)) { save({ pass: a.pass, seen: now() }); return { ok: true, state: L.state() }; }
        if (a.code === 'ENDED' || a.code === 'UNKNOWN_KEY') { save({ pass: '', ended: true }); return Object.assign(fail('ENDED'), { state: L.state() }); }
        return a.ok ? fail('SERVER') : a;
      })().finally(() => { asking = null; });
      return asking;
    },
    /** Take the licence off this computer. The place is freed on the server first: with no internet nothing changes. */
    async release() {
      const r = rec(), p = passOf(r.pass);
      if (!p) return fail('SERVER');
      const a = await ask('release', { key: r.key, seat: p.seat });
      if (!a.ok && a.code !== 'UNKNOWN_KEY' && a.code !== 'ENDED') return a;
      save({ key: '', pass: '', ended: false });
      return { ok: true, state: L.state() };
    }
  };
  return L;
}

module.exports = { createLicence, stateOf, readPass, cleanKey, goodKey, RULES, SAY, LIVE, SERVER, PUBLIC_KEY, BUY_URL, FREE };
