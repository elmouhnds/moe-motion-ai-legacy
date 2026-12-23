'use strict';
/**
 * v1.24 Tool Check card (docs/features/TOOL_CHECK.md — the design the owner approved on 2026-12-22): one plain line per
 * tool, a progress bar, Stop, and the result to send (problem.js) or copy. It shows only the tools this plugin holds (app/ui/scope.js).
 */
const { h, icon } = require('../dom');
const TC = require('../../../features/selftest/toolChecks');

const st = { step: 'idle', report: null, rows: [], i: 0, stop: false };
const KEY = 'toolcheck-last';

function own(app) {
  const SC = require('../scope'), P = SC.pluginOf(app);
  return TC.checksFor(P ? (id) => (SC.TOOLS[P] || []).includes(id) : null);
}

async function run(app) {
  if (st.step === 'running') return;
  // the user started it: the door to After Effects stays open until it ends (core/host/bridge.js)
  const host = app.services.host, release = host.hold ? host.hold() : null;
  Object.assign(st, { step: 'running', report: null, rows: [], i: 0, stop: false }); app.scheduleRender();
  try {
    st.report = await TC.runToolChecks(app.services, { checks: own(app), shouldStop: () => st.stop, onProgress: (i, n, c, rows) => { st.i = i; st.rows = rows.slice(); app.scheduleRender(); } });
    try { app.services.store.set(KEY, st.report); } catch (_) { /* the store is optional */ }
  } catch (e) { st.report = { error: String(e.message || e), rows: st.rows, totals: {} }; } finally { if (release) release(); }
  st.step = 'done';
  try { await app.refreshContext(true); } catch (_) { /* the panel re-reads on its own */ }
  app.scheduleRender();
}

const RESULT = { pass: 'Passed', fail: 'Failed', unread: 'Not read', now: 'Checking' };
function line(c, r, now) {
  const s = r ? r.status : now ? 'now' : '';
  const note = r && (r.status === 'fail' || r.status === 'unread') ? r.detail : c.what;
  return h('div', { class: `tc-row ${s}`, 'data-key': `tc-${c.tool}` },
    h('span', { class: 'tc-dot', 'aria-hidden': 'true' }),
    h('span', { class: 'tc-t' }, h('b', {}, c.label), h('span', {}, note)),
    h('span', { class: 'tc-s' }, RESULT[s] || ''));
}

/** The card, or null when this plugin has none of the new tools. */
function toolCheckCard(app) {
  const list = own(app);
  if (!list.length) return null;
  if (!st.report && st.step === 'idle') { try { st.report = app.services.store.get(KEY, null); } catch (_) { st.report = null; } }
  const busy = st.step === 'running', r = st.report, rows = busy ? st.rows : (r && r.rows) || [], by = new Map(rows.map((x) => [x.id, x]));
  const connected = !!app.state.get().hostInfo, t = (r && r.totals) || {};
  return h('div', { class: 'toolcheck', 'data-key': 'toolcheck' },
    h('div', { class: 'section-h' }, `Check the ${list.length} new tools`),
    h('div', { class: 'why pad' }, 'MOE makes its own test comp, runs each tool, reads the result back from After Effects, presses Ctrl+Z, then deletes the comp. Your comps are not touched. Leave After Effects alone while it runs.'),
    h('div', { class: 'actions pad' },
      busy ? h('button', { class: 'btn', disabled: st.stop, onclick: () => { st.stop = true; app.scheduleRender(); } }, icon('x', 'sm'), st.stop ? 'Stopping after this tool' : 'Stop')
        : h('button', { class: `btn${rows.length ? '' : ' primary'}`, 'data-key': 'tc-run', disabled: !connected, title: connected ? 'Run the check in After Effects' : 'Connect to After Effects first', onclick: () => run(app) }, icon(rows.length ? 'refresh' : 'play', 'sm'), rows.length ? 'Check again' : `Check ${list.length} tools`),
      !busy && rows.length ? h('button', { class: 'btn primary', 'data-key': 'tc-send', title: 'Send this result to MOE — you see what goes first', onclick: () => require('../problem').open(app, { kind: 'check', check: r }) }, icon('send', 'sm'), 'Send the result') : null,
      !busy && rows.length ? h('button', { class: 'btn ghost', 'data-key': 'tc-copy', title: 'Copy the result', onclick: () => app.copy(JSON.stringify(r, null, 1)) }, icon('copy', 'sm'), 'Copy the result') : null,
      h('span', { class: 'spacer' }),
      busy ? h('span', { class: 'why', role: 'status' }, `${st.i + 1} of ${list.length}`)
        : rows.length ? h('span', { class: 'why' }, `${t.pass || 0} passed · ${t.fail || 0} failed${t.unread ? ` · ${t.unread} not read` : ''}${r.stopped ? ' · stopped' : ''}`) : null),
    busy ? h('div', { class: 'tc-prog', 'data-key': 'tc-prog' }, h('i', { style: { width: `${Math.round((st.i / list.length) * 100)}%` } })) : null,
    !busy && t.undoUnmeasured ? h('div', { class: 'why pad', 'data-key': 'tc-undo' }, `Undo was not measured on ${t.undoUnmeasured}: After Effects ignored the press. Try Ctrl+Z on them by hand.`) : null,
    r && r.error ? h('div', { class: 'notice err' }, r.error) : null,
    !busy && r && r.startedAt ? h('div', { class: 'why pad' }, `${r.ae && r.ae.appVersion ? `After Effects ${r.ae.appVersion} · ` : ''}MOE ${r.moe} · ${r.startedAt.slice(0, 16).replace('T', ' ')}`) : null,
    h('div', { class: 'tc-rows' }, list.map((c, i) => line(c, by.get(c.tool), busy && i === st.i))));
}

module.exports = { toolCheckCard, run, own, st, KEY };
