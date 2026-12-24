'use strict';
/**
 * The address the panel asks: POST /activate · /renew · /release (vercel.json sends them here). It reads its settings from the
 * environment and hands the rest to handler.js. Nothing about a request is logged: a body holds a customer's key.
 *   POLAR_TOKEN (license_keys:read, license_keys:write) · POLAR_ORG (id) · POLAR_ENV (sandbox | production)
 *   POLAR_PRODUCTS  {"<benefit id>": ["tv.madtomato.moe.animate"]}   which plugins a key opens
 *   LICENCE_PRIVATE_KEY  Ed25519, PKCS8 PEM. Never in the repository.
 */
const crypto = require('crypto');
const { createHandler } = require('../handler');
const { createPolar } = require('../polar');
const MAX = 4000;

function setup(env) {
  const privateKey = crypto.createPrivateKey(String(env.LICENCE_PRIVATE_KEY || '').replace(/\\n/g, '\n'));
  if (privateKey.asymmetricKeyType !== 'ed25519') throw new Error('The private key is not Ed25519');
  return createHandler({ shop: createPolar({ token: env.POLAR_TOKEN, org: env.POLAR_ORG, env: env.POLAR_ENV, products: JSON.parse(env.POLAR_PRODUCTS || '{}') }), privateKey });
}
async function read(req) {
  if (req.body !== undefined) return req.body; // Vercel has parsed it (and throws when it is not JSON)
  let s = '';
  for await (const c of req) { s += c; if (s.length > MAX) throw new Error('too long'); }
  return JSON.parse(s);
}

let handle = null;
module.exports = async (req, res) => {
  const send = (status, body) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)); };
  const u = new URL(req.url, 'http://x'), what = u.searchParams.get('what') || u.pathname.slice(1);
  if (req.method !== 'POST') return send(405, { ok: false, code: 'METHOD' });
  if (Number(req.headers['content-length']) > MAX) return send(413, { ok: false, code: 'BAD_REQUEST' });
  let body;
  try { body = await read(req); } catch (e) { return send(400, { ok: false, code: 'BAD_REQUEST' }); }
  try { handle = handle || setup(process.env); } catch (e) { console.error('licence: not set up'); return send(503, { ok: false, code: 'STORE' }); }
  const r = await handle(what, body);
  if (r.status === 502) console.error('licence: the store did not answer');
  return send(r.status, r.body);
};
