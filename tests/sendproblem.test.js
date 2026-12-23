'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md): what a report holds, what is left out of it, and the email it
 * becomes. No email program is opened here.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../extension/core/report');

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

/** What the email program receives from a link. */
const read = (url) => { const u = new URL(url); return { to: u.protocol === 'mailto:' ? u.pathname : u.searchParams.get('to'), subject: u.searchParams.get('subject') || u.searchParams.get('su'), body: u.searchParams.get('body').replace(/\r\n/g, '\n') }; };

test('Send is a new email to the owner with the whole report in it, in an email program or in Gmail', () => {
  assert.equal(R.TO, ["keyframe", "moemotion.com"].join("@"));
  const r = problem({ error: 'A & B = 50% + ? #1' });
  for (const way of ['app', 'gmail']) {
    const m = R.mail(r, way), got = read(m.url);
    assert.equal(m.url.startsWith(way === 'app' ? `mailto:${R.TO}?` : 'https://mail.google.com/mail/?'), true);
    assert.equal(m.whole, true);
    assert.deepEqual(got, { to: R.TO, subject: 'MOE-7K2F9Q · Clear did not finish', body: R.asText(r) });
    assert.match(got.body, /^كنت بعمل glass\n/);
    assert.match(got.body, /Error: A & B = 50% \+ \? #1 \[HOST_EXCEPTION\]/);
    assert.ok(/^[\x21-\x7e]+$/.test(m.url) && !/["'<>^|`]/.test(m.url.replace(/'/g, '')), 'a link is plain characters');
  }
});

test('a report too long for a link asks to paste it, stays under the limit and never cuts a letter in two', () => {
  const rows = Array.from({ length: 21 }, (_, i) => ({ id: `t${i}`, status: i === 20 ? 'fail' : 'pass', detail: 'x'.repeat(200) }));
  const check = R.build(Object.assign({}, base, { subject: { kind: 'check', check: { rows, totals: { pass: 20, fail: 1 } } } }));
  for (const [name, r] of [['check', check], ['arabic', R.build(Object.assign({}, base, { note: 'مشكلة في الأداة '.repeat(100), subject: { kind: 'problem', toolId: 'a', error: 'b' } }))],
    ['emoji', R.build(Object.assign({}, base, { note: '😀'.repeat(900), subject: { kind: 'problem', toolId: 'a', error: 'b' } }))]]) {
    for (const way of ['app', 'gmail']) {
      const m = R.mail(r, way), got = read(m.url);
      assert.equal(m.whole, false, name);
      assert.ok(m.url.length <= R.MAX_URL && m.url.length > R.MAX_URL - 60, `${name} ${m.url.length}`);
      assert.ok(got.body.startsWith(R.PASTE));
      assert.ok(!got.body.includes('\ufffd'));
      assert.equal(m.text, R.asText(r), 'the clipboard holds all of it');
    }
  }
  assert.match(R.asText(check), /Tool check: 20 passed, 1 failed[\s\S]*?\n\nFAIL  t20/, 'what failed comes first');
  assert.doesNotThrow(() => R.mail(R.build(Object.assign({}, base, { note: 'half \ud83d', subject: { kind: 'problem', toolId: 'a', error: 'b' } }))));
});

test('ids are readable', () => { for (let i = 0; i < 200; i++) assert.match(R.newId(), /^MOE-[2-9A-HJKMNP-Z]{6}$/); });
