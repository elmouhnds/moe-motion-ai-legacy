'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md): one function on MOE's own server. A MOE panel posts a
 * report; this checks it and emails it. It stores nothing and never logs what a report holds.
 *
 * Settings (Vercel > the project > Environment Variables — never in this repository):
 *   REPORT_TO        the address the reports go to
 *   RESEND_API_KEY   the key of the email service (resend.com)
 *   REPORT_FROM      optional; the default works only when REPORT_TO is the address of the Resend account itself
 *
 * A report is untrusted: fixed fields, size limits, plain-text email only, a picture only when its bytes are a JPEG.
 */
const crypto = require('crypto');

const MAX_BODY = 2.5 * 1024 * 1024, MAX_PICTURE = 1.6 * 1024 * 1024;
const PER_HOUR = 12, HOUR = 3600e3;
const ID = /^MOE-[2-9A-HJKMNP-Z]{6}$/;

const line = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, n);
const block = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f\u007f]+/g, '').trim().slice(0, n);

/** Memory of one running copy only: a brake on a loop, not a wall. The email service has its own daily limit. */
function tooMany(seen, ip, now) {
  if (seen.size > 5000) seen.clear();
  const list = (seen.get(ip) || []).filter((t) => now - t < HOUR);
  if (list.length >= PER_HOUR) { seen.set(ip, list); return true; }
  list.push(now); seen.set(ip, list);
  return false;
}

/** A JPEG picture as { filename, content }, null when there is none, false when it is not one. */
function pictureOf(v) {
  if (v === undefined || v === null || v === '') return null;
  const m = typeof v === 'string' && v.length <= MAX_PICTURE ? /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(v) : null;
  if (!m) return false;
  const b = Buffer.from(m[1], 'base64');
  return b.length > 100 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? { filename: 'panel.jpg', content: m[1] } : false;
}

/** The email, or { error } for a body that is not a MOE report. */
function mailOf(r) {
  if (!r || typeof r !== 'object' || r.app !== 'moe-motion' || r.v !== 1 || !ID.test(String(r.id)) || !['problem', 'check'].includes(r.kind)) return { error: 'Not a MOE report' };
  const ver = r.versions || {}, picture = pictureOf(r.picture);
  if (picture === false) return { error: 'Not a picture' };
  const versions = `MOE ${line(ver.moe, 20)} (${line(ver.product, 40)}) · After Effects ${line(ver.afterEffects, 40) || 'not read'} · ${line(ver.system, 60)}`;
  const L = [];
  let what;
  if (r.kind === 'check') {
    const c = r.check || {}, t = c.totals || {}, rows = Array.isArray(c.rows) ? c.rows.slice(0, 200) : [];
    what = `Tool check: ${Number(t.pass) || 0} passed, ${Number(t.fail) || 0} failed`;
    L.push(what + (c.stopped ? ', stopped by the user' : ''), c.error ? `Error: ${line(c.error, 600)}` : '', '');
    const order = rows.filter((x) => x && x.status !== 'pass').concat(rows.filter((x) => x && x.status === 'pass'));
    for (const x of order) L.push(`${x.status === 'pass' ? 'pass' : 'FAIL'}  ${line(x.id, 60)}: ${line(x.detail, 400)}`);
  } else {
    const tool = r.tool || {}, err = r.error || {};
    what = `${line(tool.label || tool.name, 80) || 'A tool'} did not finish`;
    L.push(`Tool: ${line(tool.name, 80)} (${line(tool.id, 60)})`, `Error: ${line(err.message, 1200)}${err.code ? ` [${line(err.code, 40)}]` : ''}`, '', 'Settings:', block(JSON.stringify(r.settings || {}, null, 1), 6000));
  }
  const note = block(r.note, 2000);
  const attachments = [{ filename: `${r.id}.json`, content: Buffer.from(JSON.stringify(Object.assign({}, r, { picture: undefined }), null, 1)).toString('base64') }];
  if (picture) attachments.push(picture);
  return {
    subject: `[${r.id}] ${what} · ${line(ver.product, 40)} ${line(ver.moe, 20)}`,
    text: [`${r.id} · ${line(r.at, 40)}`, versions, '', note ? `What the person was doing:\n${note}\n` : 'The person wrote no note.\n', ...L].join('\n'),
    attachments
  };
}

async function bodyOf(req) {
  if (Number(req.headers['content-length'] || 0) > MAX_BODY) return { big: true };
  if (req.body !== undefined) { // Vercel has read it already
    if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) return { value: req.body };
    try { return { value: JSON.parse(String(req.body)) }; } catch (_) { return {}; }
  }
  const parts = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > MAX_BODY) return { big: true }; parts.push(c); }
  try { return { value: JSON.parse(Buffer.concat(parts).toString('utf8')) }; } catch (_) { return {}; }
}

function createHandler({ env = process.env, fetchFn = (...a) => fetch(...a), now = () => Date.now(), log = console } = {}) {
  const seen = new Map();
  return async function handler(req, res) {
    const answer = (status, o) => { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); };
    const ready = !!(env.REPORT_TO && env.RESEND_API_KEY);
    if (req.method === 'GET') return answer(200, { ok: true, ready }); // is it set up? never the address
    if (req.method !== 'POST') return answer(405, { ok: false, error: 'POST only' });
    let got;
    try { got = await bodyOf(req); } catch (_) { got = {}; } // Vercel's own body reader throws on bad JSON
    if (got.big) return answer(413, { ok: false, error: 'Too big' });
    const mail = mailOf(got.value);
    if (mail.error) return answer(400, { ok: false, error: mail.error });
    if (!ready) return answer(503, { ok: false, error: 'Not set up yet' });
    if (tooMany(seen, String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown', now())) return answer(429, { ok: false, error: 'Too many' });
    const body = JSON.stringify(Object.assign({ from: env.REPORT_FROM || 'MOE reports <onboarding@resend.dev>', to: [env.REPORT_TO] }, mail));
    try {
      const r = await fetchFn('https://api.resend.com/emails', {
        method: 'POST',
        // the same report twice (a retry after a slow answer) is one email; an edited note is a new one with the same number
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json', 'user-agent': 'moe-reports/1', 'idempotency-key': `${got.value.id}-${crypto.createHash('sha256').update(body).digest('hex').slice(0, 24)}` },
        body
      });
      if (!r.ok) { log.error(`email service answered ${r.status}`); return answer(502, { ok: false, error: 'The email service refused it' }); }
      return answer(200, { ok: true, id: got.value.id });
    } catch (e) { log.error(`email service: ${(e && e.name) || 'error'}`); return answer(502, { ok: false, error: 'The email service did not answer' }); }
  };
}

module.exports = createHandler();
Object.assign(module.exports, { createHandler, mailOf, pictureOf });
