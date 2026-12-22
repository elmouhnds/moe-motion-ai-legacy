'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md): what a report holds, what never leaves, and the server
 * function that emails it — with a stand-in for the email service. No real email is sent here.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const R = require('../extension/core/report');
const S = require('../server/reports/api/report');

const NAMES = ['Client Logo', 'فيلم الشركة', 'Q4 Launch (v2)', 'Q4', 'Comp 1'];
const base = { id: 'MOE-7K2F9Q', names: NAMES, version: '1.24.0', product: 'MOE Look', ae: '25.5x12', system: 'Windows 10.0.26100', note: 'كنت بعمل glass', at: '2026-12-22T10:00:00.000Z' };
const problem = (o) => R.build(Object.assign({}, base, { subject: Object.assign({ kind: 'problem', toolId: 'glass.thick', toolName: 'Thick Glass', label: 'Clear', code: 'HOST_EXCEPTION',
  params: { blur: { type: 'number' }, look: { type: 'enum' }, title: { type: 'text' }, layer: { type: 'layer' }, tint: { type: 'string' }, on: { type: 'boolean' } },
  args: { blur: 12, look: 'clear', title: 'سر العميل', layer: 4, tint: '#FF5A3C', on: true, extra: { a: 1 } }, error: 'boom' }, o) }));

test('names, paths, addresses, keys and typed texts never leave; the note is the person\'s own', () => {
  const dirty = 'Layer "Client Logo" in Q4 Launch (v2) / فيلم الشركة failed at C:\\Users\\Someone\\Desktop\\Big Job\\shot 1.aep';
  const r = problem({ error: dirty });
  const all = JSON.stringify(r);
  for (const x of ['Client Logo', 'Q4', 'فيلم', 'Someone', 'Big Job', 'shot 1', 'سر العميل']) assert.ok(!all.includes(x), x);
  assert.equal(r.error.message, 'Layer "[name]" in [name] / [name] failed at [path]');
  assert.deepEqual(r.settings, { blur: 12, look: 'clear', title: '(a text of 9 characters)', layer: '(a layer)', tint: '#FF5A3C', on: true, extra: '(not sent)' });
  assert.equal(r.note, 'كنت بعمل glass');
  assert.match(R.asText(r), /MOE-7K2F9Q[\s\S]*Thick Glass \(glass\.thick\)/);
  for (const p of ['/c/Users/me/a b.mov', '~/Movies/a.mov', '/Users/me/x.aep', '\\\\nas\\jobs\\x.aep', 'file:///D:/x/y.aep', 'D:/Jobs/x.aep']) assert.equal(R.redact(`Cannot open ${p}`, []), 'Cannot open [path]', p);
  assert.equal(R.redact('sk-ant-abcdefghijkl mail me@studio.com', []), '[redacted-key] mail [email]');
  assert.equal(R.redact('Position/Scale at 24/25 fps, https://x.y', []), 'Position/Scale at 24/25 fps, https://x.y');
  assert.equal(R.redact('Logotype beside Logo', ['Logo']), 'Logotype beside [name]', 'whole words only');
});

test('a refusal the person can fix is not a problem; everything else is', () => {
  assert.equal(R.isProblem({ status: 'failed', code: 'LAYER_LOCKED', errors: ['x'] }), false);
  assert.equal(R.isProblem({ status: 'failed', errors: ['Nothing to animate: A (locked)'] }), false);
  assert.equal(R.isProblem({ status: 'blocked', errors: ['Select a layer'] }), false);
  assert.equal(R.isProblem({ status: 'stopped' }), false);
  assert.equal(R.isProblem({ status: 'success' }), false);
  assert.equal(R.isProblem({ status: 'failed', code: 'HOST_EXCEPTION', errors: ['x'] }), true);
  const v = { status: 'failed', verification: { ok: false, checks: [{ ok: true, label: 'A' }, { ok: false, label: 'Keys', detail: '0 of 2' }] } };
  assert.equal(R.isProblem(v), true);
  assert.equal(R.reasonOf(v), 'Keys: 0 of 2');
});

test('the check result keeps every row, redacted, and is cut to fit', () => {
  const rows = Array.from({ length: 21 }, (_, i) => ({ id: `t${i}`, status: i ? 'pass' : 'fail', detail: 'Client Logo stayed', numbers: { a: 'x'.repeat(5000) } }));
  const r = R.build(Object.assign({}, base, { subject: { kind: 'check', check: { rows, totals: { pass: 20, fail: 1 }, ae: { appVersion: '25.5' } } } }));
  assert.equal(r.check.rows.length, 21);
  assert.equal(r.check.rows[0].detail, '[name] stayed');
  const same = R.build(Object.assign({}, base, { names: ['Title'], subject: { kind: 'check', check: { rows: [{ id: 'text.title', status: 'pass', detail: 'Title is in' }] } } }));
  assert.deepEqual(same.check.rows[0], { id: 'text.title', status: 'pass', detail: '[name] is in', undo: undefined, numbers: undefined });
  assert.ok(JSON.stringify(r).length < 60000);
});

const JPEG = `data:image/jpeg;base64,${Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 1)]).toString('base64')}`;
function call(handler, { method = 'POST', body, headers = {} } = {}) {
  return new Promise((resolve) => {
    const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(s) { resolve({ status: this.statusCode, body: s }); } };
    handler({ method, headers, body }, res);
  });
}
function server(answer = { ok: true, status: 200 }, env = { REPORT_TO: 'owner@example.com', RESEND_API_KEY: 'test-key' }) {
  const sent = [], logs = [];
  let t = 0;
  const handler = S.createHandler({ env, now: () => t, log: { error: (m) => logs.push(m) }, fetchFn: async (url, o) => { sent.push({ url, o, mail: JSON.parse(o.body) }); if (answer instanceof Error) throw answer; return answer; } });
  return { handler, sent, logs, later: (ms) => { t += ms; } };
}
const through = (handler) => ({ request: async ({ method, headers, body }) => call(handler, { method, headers, body }) });

test('panel → server → one plain-text email with the report and the picture', async () => {
  const s = server(), r = Object.assign(problem(), { picture: JPEG });
  assert.deepEqual(await R.send(through(s.handler), r), { ok: true });
  assert.equal(s.sent.length, 1);
  const { url, o, mail } = s.sent[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.deepEqual(mail.to, ['owner@example.com']);
  assert.equal(mail.subject, '[MOE-7K2F9Q] Clear did not finish · MOE Look 1.24.0');
  assert.match(mail.text, /كنت بعمل glass/);
  assert.equal(mail.html, undefined);
  assert.deepEqual(mail.attachments.map((a) => a.filename), ['MOE-7K2F9Q.json', 'panel.jpg']);
  assert.equal(JSON.parse(Buffer.from(mail.attachments[0].content, 'base64').toString()).picture, undefined);
  await R.send(through(s.handler), r);
  assert.equal(s.sent[1].o.headers['idempotency-key'], o.headers['idempotency-key'], 'the same report again is the same email');
  await R.send(through(s.handler), Object.assign({}, r, { note: 'more' }));
  assert.notEqual(s.sent[2].o.headers['idempotency-key'], o.headers['idempotency-key']);
});

test('the server refuses what is not a report, never says the address, and brakes a loop', async () => {
  const s = server(), ok = problem();
  for (const [b, status] of [[{}, 400], ['{bad', 400], [Object.assign({}, ok, { id: 'x' }), 400], [Object.assign({}, ok, { picture: 'data:image/jpeg;base64,AAAA' }), 400], [Object.assign({}, ok, { picture: 'data:text/html;base64,AAAA' }), 400]]) assert.equal((await call(s.handler, { body: b })).status, status);
  assert.equal((await call(s.handler, { body: ok, headers: { 'content-length': '9999999' } })).status, 413);
  assert.equal((await call(s.handler, { method: 'PUT' })).status, 405);
  assert.equal(s.sent.length, 0);
  assert.equal((await call(s.handler, { method: 'GET' })).body, '{"ok":true,"ready":true}');
  assert.equal((await call(server(undefined, {}).handler, { body: ok })).status, 503);
  for (let i = 0; i < 12; i++) assert.equal((await call(s.handler, { body: ok })).status, 200);
  assert.equal((await call(s.handler, { body: ok })).status, 429);
  s.later(3600e3 + 1);
  assert.equal((await call(s.handler, { body: ok })).status, 200);
  const evil = S.mailOf(Object.assign({}, ok, { tool: { name: 'a\r\nBcc: x@y.z', id: 'q' } }));
  assert.ok(!/[\r\n]/.test(evil.subject));
});

test('a refused or unreachable email is "not sent", in plain words, and nothing of the report is logged', async () => {
  for (const a of [{ ok: false, status: 403 }, new Error('owner@example.com down')]) {
    const s = server(a), r = await R.send(through(s.handler), problem());
    assert.equal(r.ok, false);
    assert.match(r.error, /could not take/);
    assert.ok(s.logs.length === 1 && !/owner@|boom|glass/.test(s.logs[0]), s.logs[0]);
  }
  const off = await R.send({ request: async () => { throw Object.assign(new Error('x'), { code: 'ENOTFOUND' }); } }, problem());
  assert.deepEqual(off, { ok: false, error: 'No connection to the MOE server' });
  assert.equal((await R.send({ request: async () => ({ status: 200, body: '<html>' }) }, problem())).ok, false, 'a page that is not the server is not "sent"');
});

test('ids are readable; no address or key is written in the plugin or the server code', () => {
  for (let i = 0; i < 200; i++) assert.match(R.newId(), /^MOE-[2-9A-HJKMNP-Z]{6}$/);
  for (const f of ['extension/core/report.js', 'extension/app/ui/problem.js', 'extension/app/ui/panelPicture.js', 'server/reports/api/report.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace('onboarding@resend.dev', '');
    assert.ok(!/[\w.+-]+@[\w-]+\.(com|tv|net|io|dev)/.test(src), f);
  }
});
