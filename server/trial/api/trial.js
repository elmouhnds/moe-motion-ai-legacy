'use strict';
/**
 * The owner's trial versions when the source repository is private (docs/features/UPDATES.md > Trial versions). It hands on the files of
 * the branch "trial" and nothing else: GET /t/<key>/<file> (vercel.json sends it here). `npm run trial -- --push` stays the only step per trial.
 *   SOURCE_TOKEN  a GitHub token that can only READ this one repository   TRIAL_KEY  the secret part of the address, 32 characters or more
 * Every refusal is the same 404, so the address does not say whether a key or a file was wrong. The log says which file a MOE panel took,
 * never the key or who asked.
 */
const crypto = require('crypto');
const { Readable } = require('stream');

const FROM = 'https://api.github.com/repos/elmouhnds/moe-motion-ai-legacy/contents/';
const FILE = /^(latest\.json|MOE-(Animate|MoGraph|Design|Look|Quick|Quick-Premiere)-latest\.json|MOE-(Motion-AI|Animate|MoGraph|Design|Look|Quick|Quick-Premiere)-Setup-\d+\.\d+\.\d+\.exe)$/;
const same = (a, b) => crypto.timingSafeEqual(crypto.createHash('sha256').update(a).digest(), crypto.createHash('sha256').update(b).digest());

module.exports = async (req, res, { env = process.env, get = fetch } = {}) => {
  const u = new URL(req.url, 'http://x'), way = /^\/t\/([^/]+)\/([^/]+)$/.exec(u.pathname) || []; // the address as asked, or as the rewrite passes it
  const key = way[1] || u.searchParams.get('key') || '', file = way[2] || u.searchParams.get('file') || '';
  const end = (status) => { res.statusCode = status; res.setHeader('cache-control', 'no-store'); res.end(); };
  if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
  if (!env.SOURCE_TOKEN || String(env.TRIAL_KEY || '').length < 32) { console.error('trial: not set up'); return end(503); }
  if (!same(key, env.TRIAL_KEY) || !FILE.test(file)) return end(404);
  let r;
  try { r = await get(`${FROM}${file}?ref=trial`, { headers: { authorization: `Bearer ${env.SOURCE_TOKEN}`, accept: 'application/vnd.github.raw', 'user-agent': 'trial-server' } }); } catch (e) { r = { status: 0 }; }
  if (r.status === 404) return end(404);
  if (r.status !== 200) { console.error(`trial: the source answered ${r.status}`); return end(502); } // an expired token answers 401: say so, never "no trial"
  if (/MOE-Motion-AI/.test(String((req.headers || {})['user-agent'] || ''))) console.log(`trial: a panel took ${file}`);
  res.statusCode = 200;
  res.setHeader('cache-control', 'no-store');
  res.setHeader('content-type', file.endsWith('.json') ? 'application/json' : 'application/octet-stream');
  if (r.headers.get('content-length')) res.setHeader('content-length', r.headers.get('content-length'));
  if (req.method === 'HEAD') return res.end();
  return Readable.fromWeb(r.body).on('error', () => res.destroy()).pipe(res);
};
