'use strict';
/**
 * MOE UXP Test (docs/features/UXP_TEST.md): the last step of the plan the owner approved, "one tool on UXP". Smart Null
 * runs through MOE's own executor; the Tool Check then tells how many of the 25 tools After Effects' UXP can carry.
 * A test, separate from the plugin: it saves nothing, sends nothing and has no update.
 */
const { createServices } = require('../../extension/core/services');
const { createMemPlatform } = require('../../dev/platform-mem');
const TC = require('../../extension/features/selftest/toolChecks');
const { startHost, evalScriptFor } = require('./host');

function createTest({ ae, files, version }) {
  const evalScript = evalScriptFor(() => startHost(ae, files, { version }));
  const services = createServices({ platform: createMemPlatform(), evalScript, rootPath: '/uxp' });
  const facts = () => ({ via: 'UXP', missing: evalScript.host ? evalScript.host.missing : null, notes: evalScript.host ? [...evalScript.host.notes] : [] });
  return {
    services, facts,
    async connect() { await services.host.init(); return services.host.call('host.ping', {}); },
    apply: () => services.executor.run('quick.parentToNull', {}, { origin: 'user', approved: true }),
    async check(onProgress) { return Object.assign(await TC.runToolChecks(services, { onProgress, checks: TC.CHECKS.filter((c) => !c.reads) }), facts()); }
  };
}

function start({ ae, files, version, document, navigator }) {
  const $ = (id) => document.getElementById(id), test = createTest({ ae, files, version });
  let busy = false, report = null;
  const say = (id, text, cls) => { $(id).textContent = text; $(id).className = `out ${cls || ''}`; };
  const paint = (on) => { busy = on; $('apply').className = `b${on ? ' off' : ''}`; $('check').className = `b${on ? ' off' : ''}`; $('copy').className = `b quiet${on || !report ? ' off' : ''}`; };
  const job = (fn) => async () => { if (busy) return; paint(true); try { await fn(); } finally { paint(false); } };
  function rows(list) {
    const box = $('rows');
    while (box.firstChild) box.removeChild(box.firstChild);
    for (const r of list) {
      const d = document.createElement('div'), b = document.createElement('b'), t = document.createElement('div');
      d.className = `row ${r.status}`; b.textContent = `${r.label}: ${r.status}`; t.textContent = r.status === 'pass' ? '' : r.detail;
      d.appendChild(b); d.appendChild(t); box.appendChild(d);
    }
  }
  $('apply').addEventListener('click', job(async () => {
    say('applied', 'Working');
    try {
      const r = await test.apply();
      if (r.status === 'success') say('applied', r.summary || 'Done', 'good'); else say('applied', (r.errors || []).join('\n') || `Not done: ${r.status}`, 'bad');
    } catch (e) { say('applied', String(e.message || e), 'bad'); }
  }));
  $('check').addEventListener('click', job(async () => {
    report = null; rows([]);
    try {
      report = await test.check((i, n, c, done) => { say('state', `${i + 1} of ${n}: ${c.label}`); rows(done); });
      rows(report.rows);
      say('state', `${report.totals.pass} passed, ${report.totals.fail} failed${report.totals.unread ? `, ${report.totals.unread} not read` : ''}. Copy the result and send it.`, report.totals.fail ? 'bad' : 'good');
    } catch (e) { report = Object.assign({ kind: 'toolcheck', error: String(e.message || e) }, test.facts()); say('state', report.error, 'bad'); }
  }));
  $('copy').addEventListener('click', async () => {
    if (busy || !report) return;
    const text = JSON.stringify(report, null, 1), c = navigator.clipboard;
    try { if (c.writeText) await c.writeText(text); else await c.setContent({ 'text/plain': text }); say('state', 'Copied. Paste it in the chat.', 'good'); } catch (e) { say('state', `Not copied: ${e.message || e}`, 'bad'); }
  });
  return test.connect().then((i) => { $('where').textContent = `After Effects ${i.appVersion} · MOE ${version} on UXP`; }, (e) => { $('where').textContent = `Not connected: ${e.message}`; paint(true); });
}

module.exports = { createTest, start };
