'use strict';
/**
 * v1.24 Tool Check card (docs/features/TOOL_CHECK.md — the design the owner approved on 2026-12-22): one plain line per
 * tool, a progress bar, Stop, and the result to send (problem.js) or copy. It shows only the tools this plugin holds (app/ui/scope.js).
 */
const { h, icon } = require('../dom');
const TC = require('../../../features/selftest/toolChecks');

const st = { step: 'idle', report: null, rows: [], list: [], i: 0, stop: false };
const KEY = 'toolcheck-last';

function own(app) {
  const SC = require('../scope'), P = SC.pluginOf(app);
  return TC.checksFor(P ? (id) => (SC.TOOLS[P] || []).includes(id) : null);
}

/** Run these checks (all of this plugin's when none are given); what already passed stays in the result. */
async function run(app, checks) {
  if (st.step === 'running') return;
  // the user started it: the door to After Effects stays open until it ends (core/host/bridge.js)
  const host = app.services.host, release = host.hold ? host.hold() : null;
  const list = checks || own(app), was = st.report;
  Object.assign(st, { step: 'running', rows: [], list, i: 0, stop: false }); app.scheduleRender();
  try {
    const now = await TC.runToolChecks(app.services, { checks: list, shouldStop: () => st.stop, onProgress: (i, n, c, rows) => { st.i = i; st.rows = rows.slice(); app.scheduleRender(); } });
    st.report = Object.assign(TC.mergeReport(was, now), { liveUpdate: app.live ? app.live.proof() : null });
    try { app.services.store.set(KEY, st.report); } catch (_) { /* the store is optional */ }
  } catch (e) { st.report = Object.assign({ rows: [], totals: {} }, was, { error: String(e.message || e) }); } finally { if (release) release(); }
  st.step = 'done';
  try { await app.refreshContext(true); } catch (_) { /* the panel re-reads on its own */ }
  app.scheduleRender();
}

const RESULT = { pass: 'Passed', fail: 'Failed', unread: 'Not read', now: 'Checking' };
function line(app, c, r, now, can) {
  const s = r ? r.status : now ? 'now' : '';
  const note = r && (r.status === 'fail' || r.status === 'unread') ? r.detail : c.what;
  return h('div', { class: `tc-row ${s}`, 'data-key': `tc-${TC.idOf(c)}` },
    h('span', { class: 'tc-dot', 'aria-hidden': 'true' }),
    h('span', { class: 'tc-t' }, h('b', {}, c.label), h('span', {}, note)),
    h('span', { class: 'tc-s' }, RESULT[s] || ''),
    h('button', { class: 'icon-btn tc-one', 'data-key': `tc-one-${TC.idOf(c)}`, disabled: !can, title: `Check only ${c.label}`, 'aria-label': `Check only ${c.label}`, onclick: () => run(app, [c]) }, icon(r ? 'refresh' : 'play', 'sm')));
}

/** The card, or null when this plugin has none of the new tools. */
function toolCheckCard(app) {
  const list = own(app);
  if (!list.length) return null;
  if (!st.report && st.step === 'idle') { try { st.report = app.services.store.get(KEY, null); } catch (_) { st.report = null; } }
  const busy = st.step === 'running', r = st.report, by = new Map((busy && st.list.length === list.length ? [] : (r && r.rows) || []).map((x) => [x.id, x]));
  if (busy) st.rows.forEach((x) => by.set(x.id, x));
  const rows = list.filter((c) => by.has(TC.idOf(c))), left = TC.leftOf(list, r, (app.state.get().hostInfo || {}).appVersion), some = rows.length > 0 && left.length > 0 && left.length < list.length;
  const connected = !!app.state.get().hostInfo, t = (r && r.totals) || {}, now = busy && st.list[st.i];
  const start = (key, cls, ic, label, checks) => h('button', { class: `btn ${cls}`, 'data-key': key, disabled: !connected, title: connected ? 'Run the check in After Effects' : 'Connect to After Effects first', onclick: () => run(app, checks) }, icon(ic, 'sm'), label);
  return h('div', { class: 'toolcheck', 'data-key': 'toolcheck' },
    h('div', { class: 'section-h' }, `Check the ${list.length} new tools`),
    h('div', { class: 'why pad' }, 'MOE makes its own test comp, runs each tool, reads the result back from After Effects, presses Ctrl+Z, then deletes the comp. Your comps are not touched. Leave After Effects alone while it runs.'),
    h('div', { class: 'actions pad' },
      busy ? h('button', { class: 'btn', disabled: st.stop, onclick: () => { st.stop = true; app.scheduleRender(); } }, icon('x', 'sm'), st.stop ? 'Stopping after this tool' : 'Stop')
        : some ? start('tc-left', 'primary', 'play', left.length === 1 ? `Check ${left[0].label}` : `Check the ${left.length} left`, left)
          : start('tc-run', rows.length ? '' : 'primary', rows.length ? 'refresh' : 'play', rows.length ? `Check all ${list.length} again` : `Check ${list.length} tools`),
      !busy && rows.length ? h('button', { class: `btn ${some ? '' : 'primary'}`, 'data-key': 'tc-send', title: 'Send this result to MOE — you see what goes first', onclick: () => require('../problem').open(app, { kind: 'check', check: r }) }, icon('send', 'sm'), 'Send the result') : null,
      !busy && rows.length ? h('button', { class: 'btn ghost', 'data-key': 'tc-copy', title: 'Copy the result', onclick: () => app.copy(JSON.stringify(r, null, 1)) }, icon('copy', 'sm'), 'Copy the result') : null,
      !busy && some ? start('tc-run', 'ghost', 'refresh', `All ${list.length}`) : null,
      h('span', { class: 'spacer' }),
      busy ? h('span', { class: 'why', role: 'status' }, `${st.i + 1} of ${st.list.length}`)
        : rows.length ? h('span', { class: 'why' }, `${t.pass || 0} passed · ${t.fail || 0} failed${t.unread ? ` · ${t.unread} not read` : ''}${r.stopped ? ' · stopped' : ''}`) : null),
    busy ? h('div', { class: 'tc-prog', 'data-key': 'tc-prog' }, h('i', { style: { width: `${Math.round((st.i / (st.list.length || 1)) * 100)}%` } })) : null,
    !busy && t.undoUnmeasured ? h('div', { class: 'why pad', 'data-key': 'tc-undo' }, `Undo was not measured on ${t.undoUnmeasured}: After Effects ignored the press. Try Ctrl+Z on them by hand.`) : null,
    r && r.error ? h('div', { class: 'notice err' }, r.error) : null,
    !busy && r && r.startedAt ? h('div', { class: 'why pad' }, `${r.ae && r.ae.appVersion ? `After Effects ${r.ae.appVersion} · ` : ''}MOE ${r.moe} · last run ${r.startedAt.slice(0, 16).replace('T', ' ')}`) : null,
    h('div', { class: 'tc-rows' }, list.map((c) => line(app, c, now && TC.idOf(now) === TC.idOf(c) ? null : by.get(TC.idOf(c)), !!now && TC.idOf(now) === TC.idOf(c), connected && !busy))));
}

module.exports = { toolCheckCard, run, own, st, KEY };
