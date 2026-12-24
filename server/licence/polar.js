'use strict';
/**
 * Polar as the store behind the licence address (docs/features/LICENCE.md). The three calls handler.js asks for, on Polar's
 * REST API, version pinned. Read in Polar's own open source (polarsource/polar, server/polar/license_key: service.py, endpoints.py,
 * schemas.py; 2026-12-24) and its SDK 1.0.2:
 *   POST /v1/license-keys/validate   { key, organization_id, activation_id? } → the key { id, benefit_id, limit_activations, … }
 *                                    404 "Not found" (no such key or activation) or 404 "… no longer active" / "… has expired."
 *   GET  /v1/license-keys/{id}       → the same + activations [{ id, meta }]
 *   POST /v1/license-keys/activate   { key, organization_id, label, meta } → { id } · 403 over the limit or not active
 *   POST /v1/license-keys/deactivate { key, organization_id, activation_id } → 204 · 404
 *
 * What Polar does not do by itself, so it is done here:
 *   - activating the same computer twice makes TWO activations: the computer's own one is looked for first (meta.machine);
 *   - a wrong organisation id answers "Not found" for every key, which would end every licence: before a renewal says
 *     "ended" for a key that is not found, Polar must show that this organisation has keys at all.
 * Only a clear 404 / 403 is a "no". Anything else (401, 422, 429, 5xx, a timeout) throws: the panel keeps its pass.
 */
const API = { production: 'https://api.polar.sh', sandbox: 'https://sandbox-api.polar.sh' }, VERSION = '2026-10';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const no = (code) => ({ ok: false, code });

/** { token, org, products: { [benefit id]: [product ids] }, env: 'sandbox' | 'production', fetch? } */
function createPolar({ token, org, products, env, fetch: get = globalThis.fetch }) {
  if (!token || !UUID.test(org || '') || !API[env] || !products || !Object.keys(products).length) throw new Error('Polar is not set up');
  async function call(method, path, body, allow = []) {
    const res = await get(API[env] + path, {
      method, redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: Object.assign({ authorization: `Bearer ${token}`, accept: 'application/json', 'polar-version': VERSION }, body ? { 'content-type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    });
    if (res.status === 204) return { status: 204 };
    if (!res.ok && !allow.includes(res.status)) throw new Error(`Polar answered ${res.status}`);
    const data = await res.json();
    return { status: res.status, data, detail: String((data && data.detail) || '') };
  }
  const covers = (lk, product) => (products[lk.benefit_id] || []).includes(product);
  const look = (key, seat) => call('POST', '/v1/license-keys/validate', Object.assign({ key, organization_id: org }, seat ? { activation_id: seat } : {}), [404]);
  const seatsOf = async (lk) => (await call('GET', `/v1/license-keys/${lk.id}`)).data.activations;
  const free = (key, seat) => call('POST', '/v1/license-keys/deactivate', { key, organization_id: org, activation_id: seat }, [404]);
  const missing = (r) => r.status === 404 && !/no longer active|expired/i.test(r.detail);

  return {
    async activate(key, machine, product, limit) {
      const r = await look(key);
      if (r.status === 404) return no(missing(r) ? 'UNKNOWN_KEY' : 'ENDED');
      const lk = r.data;
      if (!covers(lk, product)) return no('WRONG_PRODUCT');
      if (!lk.limit_activations) throw new Error('This benefit has no activation limit in Polar');
      const seats = await seatsOf(lk), mine = seats.filter((a) => a.meta && a.meta.machine === machine);
      if (mine.length) {
        for (const extra of mine.slice(1)) await free(key, extra.id); // two activations at the same moment
        return { ok: true, seat: mine[0].id, used: seats.length - (mine.length - 1) };
      }
      if (seats.length >= Math.min(limit, lk.limit_activations)) return no('TOO_MANY');
      const a = await call('POST', '/v1/license-keys/activate', { key, organization_id: org, label: `Computer ${machine.slice(0, 6).toUpperCase()}`, meta: { machine } }, [403, 404]);
      if (a.status !== 200 && a.status !== 201) return no(/limit already reached/i.test(a.detail) ? 'TOO_MANY' : 'ENDED');
      return { ok: true, seat: a.data.id, used: seats.length + 1 };
    },
    async renew(key, seat, product) {
      if (!UUID.test(seat)) return no('ENDED');
      const r = await look(key, seat);
      if (r.status === 404) {
        if (missing(r) && !((await call('GET', `/v1/license-keys/?organization_id=${org}&limit=1`)).data.items || []).length) throw new Error('This organisation has no keys: check its id');
        return no('ENDED');
      }
      if (!covers(r.data, product)) return no('WRONG_PRODUCT');
      return { ok: true, seat, used: Math.max(1, (await seatsOf(r.data)).length) };
    },
    async release(key, seat) {
      if (UUID.test(seat)) await free(key, seat); // 404 = it is free already
      return { ok: true };
    }
  };
}
module.exports = { createPolar, API, VERSION };
