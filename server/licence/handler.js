'use strict';
/**
 * The licence address (docs/features/LICENCE.md). It stands between the panel and the store: it asks the store about a key
 * and answers with a signed pass. It keeps nothing itself; the store counts the computers.
 * The store is Polar (polar.js); api/licence.js is the address. NOT DEPLOYED: it needs the store's account and the private key
 * (an environment secret, never in this repository).
 *
 * createHandler({ shop, privateKey, now }) → async (what, body) → { status, body }
 * shop (one adapter per store) answers { ok: true, seat, used } or { ok: false, code }:
 *   activate(key, machine, product, limit) · renew(key, seat, product) · release(key, seat, product)
 *   code: UNKNOWN_KEY · WRONG_PRODUCT · TOO_MANY · ENDED. The same computer asking again must get its own seat back.
 */
const crypto = require('crypto');
const { RULES } = require('../../extension/core/licence');

const PRODUCT = /^tv\.madtomato\.moe\.[a-z]{2,20}$/, KEY = /^[A-Z0-9-]{8,64}$/, MACHINE = /^[a-f0-9]{32,64}$/;
const CODES = { UNKNOWN_KEY: 404, WRONG_PRODUCT: 403, TOO_MANY: 409, ENDED: 403 };
const b64 = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function sign(payload, privateKey) {
  const p = b64(JSON.stringify(payload));
  return `${p}.${b64(crypto.sign(null, Buffer.from(p), privateKey))}`;
}

function createHandler({ shop, privateKey, now = () => Date.now() }) {
  return async function handle(what, body) {
    const b = body && typeof body === 'object' ? body : {}, no = (status, code) => ({ status, body: { ok: false, code } });
    if (!['activate', 'renew', 'release'].includes(what)) return no(404, 'NOT_FOUND');
    if (!PRODUCT.test(b.product) || !KEY.test(b.key) || !MACHINE.test(b.machine)) return no(400, 'BAD_REQUEST');
    if (what !== 'activate' && !(typeof b.seat === 'string' && b.seat.length > 0 && b.seat.length <= 200)) return no(400, 'BAD_REQUEST');
    let r;
    try {
      r = what === 'activate' ? await shop.activate(b.key, b.machine, b.product, RULES.computers) : await shop[what](b.key, b.seat, b.product);
    } catch (e) { return no(502, 'STORE'); } // the store is down: the panel keeps its pass
    if (!r || !r.ok) return CODES[r && r.code] ? no(CODES[r.code], r.code) : no(502, 'STORE');
    if (what === 'release') return { status: 200, body: { ok: true } };
    const t = now();
    return { status: 200, body: { ok: true, pass: sign({ v: 1, product: b.product, machine: b.machine, seat: r.seat, tail: b.key.slice(-4), used: r.used, issued: t, until: t + RULES.offlineDays * 86400e3 }, privateKey) } };
  };
}
module.exports = { createHandler, sign };
