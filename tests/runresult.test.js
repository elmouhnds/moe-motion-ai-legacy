'use strict';
/**
 * v1.20.1 — a run never ends in silence or in a bare "failed" (the click-every-button audit, mock host): the Brand
 * buttons failed with no message at all ("Font not installed: …" was lost), and Repeat (F4) said only "Keys to
 * Playhead: failed" when every key was already at the playhead. The rule lives in app/ui/runResult.js.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const RR = require('../extension/app/ui/runResult');

test('why: errors, else reasons, else the failed checks — never a bare status when a reason exists', () => {
  assert.equal(RR.why({ status: 'failed', errors: ['Font not installed: Georgia-Bold'] }), 'Font not installed: Georgia-Bold');
  assert.equal(RR.why({ status: 'needs-approval', reasons: ['AI change'] }), 'AI change');
  // Keys to Playhead with every key already there: the reason is in its read-back checks
  assert.equal(RR.why({ status: 'failed', summary: 'Keys moved to the playhead on 0 properties', verification: { ok: false, checks: [{ ok: false, label: 'Title › Position', detail: 'already at the playhead' }, { ok: true, label: 'x' }] } }), 'Title › Position — already at the playhead');
  assert.equal(RR.why({ status: 'failed' }), 'failed');
  assert.equal(RR.why(null), 'not run');
  assert.deepEqual(require('../extension/app/ui/quickbar').whyFailed, RR.whyFailed, 'the Quick Bar reads the same rule');
});

test('no toast builds its own failure message: every one reads runResult (the old pattern missed the failed checks)', () => {
  const root = path.join(__dirname, '../extension/app/ui');
  const files = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.js$/.test(e.name) && files.push(path.join(d, e.name))));
  walk(root);
  const bad = files.filter((f) => !/runResult\.js$/.test(f) && /\.errors \|\| \w+\.reasons \|\| \[\w+\.status\]/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(bad.map((f) => path.relative(root, f)), []);
  assert.match(fs.readFileSync(path.join(root, 'shell.js'), 'utf8'), /require\('\.\/runResult'\)\.why\(r\)/, 'Repeat (F4) says why');
});

test('Apply brand says why it failed (it used to end in silence)', async () => {
  const A = require('../extension/app/ui/actions');
  A.setBrandSource(() => ({ id: 'b1', name: 'Nile Roast' }));
  try {
    const toasts = [];
    const app = { toast: (msg, ms, kind) => toasts.push({ msg, kind }), runTool: async () => ({ ok: false, status: 'failed', errors: ['Font not installed: Georgia-Bold'] }) };
    for (const [ref, label] of [['brand:apply', 'Apply brand'], ['brand:applyComp', 'Brand whole comp']]) {
      toasts.length = 0;
      await A.resolve(ref).run(app);
      assert.deepEqual(toasts, [{ msg: `${label}: Nile Roast: Font not installed: Georgia-Bold`, kind: 'err' }]);
    }
    // a cancelled approval says nothing; a success says its summary
    toasts.length = 0;
    app.runTool = async () => ({ status: 'needs-approval', reasons: ['x'] });
    await A.resolve('brand:apply').run(app);
    assert.deepEqual(toasts, []);
    app.runTool = async () => ({ ok: true, status: 'success', summary: 'Brand applied to 2 layers' });
    await A.resolve('brand:apply').run(app);
    assert.deepEqual(toasts, [{ msg: 'Brand applied to 2 layers', kind: 'ok' }]);
  } finally { A.setBrandSource(null); }
});
