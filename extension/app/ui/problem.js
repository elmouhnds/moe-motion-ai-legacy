'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md): when a tool does not finish, a card says so and offers to tell
 * MOE. The sheet says what the email holds and what is never in it; Send opens it in the person's own email, and only they
 * can send it from there. The same sheet sends the result of the tool check. The report is core/report.js.
 */
const { h, icon } = require('./dom');
const R = require('../../core/report');
const openUrl = require('./openUrl');
const { defaults } = require('../../core/schema');

const st = { phase: 'edit', note: '', id: null, subject: null, error: '', whole: true };
const MAX_NAMES = 6000;

/* ---------- the names that must never leave: everything this panel has read since it opened ---------- */
function noteNames(app, ctx) {
  const set = app._names || (app._names = new Set()), add = (v) => { if (typeof v === 'string' && v.trim()) { set.delete(v); set.add(v); } };
  if (ctx) {
    if (ctx.project && ctx.project.name !== 'Untitled Project') { add(ctx.project.name); add(String(ctx.project.name || '').replace(/\.aep[x]?$/i, '')); }
    if (ctx.comp) add(ctx.comp.name);
    for (const l of (ctx.compLayers || []).concat(ctx.layers || [])) { add(l.name); if (l.text) { add(l.text); String(l.text).split(/[\r\n\u0003]+/).forEach(add); } }
  }
  while (set.size > MAX_NAMES) set.delete(set.values().next().value);
}
function namesOf(app) {
  noteNames(app, app.state.get().ctx);
  const out = new Set(app._names);
  // the names the person typed for their own clients, presets, curves and recipes: an error can hold them
  for (const doc of ['brands', 'presets', 'recipes', 'kit-curves', 'text-presets', 'snippets', 'favorites']) {
    try { const d = app.services.store.get(doc, []); (Array.isArray(d) ? d : Object.values(d || {})).forEach((x) => { if (x && typeof x === 'object') [x.name, x.label].forEach((n) => { if (typeof n === 'string' && n.trim()) out.add(n); }); }); } catch (_) { /* nothing saved */ }
  }
  return out;
}

/** A name MOE gave (a tile, a Quick action). A name the person gave to a preset of theirs is not sent. */
function ownLabel(label) {
  if (!label) return '';
  const { SECTIONS } = require('./studio/sections');
  const known = SECTIONS.some((s) => Array.isArray(s.tiles) && s.tiles.some((t) => t.label === label)) || (require('../../features/quick/bar').ACTIONS || []).some((a) => a.label === label);
  return known ? label : '';
}

/* ---------- a run that failed ---------- */
function watch(app) { app.state.sub((s) => { if (s.ctx !== app._namedCtx) { app._namedCtx = s.ctx; noteNames(app, s.ctx); } }); noteNames(app, app.state.get().ctx); }

/** Called by app.runTool with every result. */
function after(app, toolId, args, label, r) {
  if (!R.isProblem(r)) return;
  const tool = app.services.registry.get(toolId) || { name: toolId, params: {} };
  const error = R.reasonOf(r);
  app.state.set({ problem: { at: Date.now(), name: label || tool.name, line: error, subject: { kind: 'problem', toolId, toolName: tool.name, label: ownLabel(label), params: tool.params, args: Object.assign(defaults(tool.params || {}), JSON.parse(JSON.stringify(args || {}))), error, code: r.code } } });
}

/** The page's own message about the same failure becomes the card's second line, so the two never cover each other. */
function absorb(app, msg, kind) {
  const p = app.state.get().problem;
  if (!p || kind === 'ok' || Date.now() - p.at > 1500) return false;
  const text = String(msg), line = text.startsWith(`${p.name}: `) ? text.slice(p.name.length + 2) : text;
  app.state.set({ problem: Object.assign({}, p, { line }) });
  return true;
}

function card(app, s) {
  const p = s.problem;
  if (!p || s.modal) return null; // never over a sheet
  return h('div', { class: 'toast err problem', role: 'alert', 'data-key': 'problem' },
    h('span', { class: 'toast-ic' }, icon('x', 'sm')),
    h('span', { class: 'pb-t' }, h('b', {}, `${p.name} did not finish`), h('span', { class: 'pb-l', title: p.line }, p.line)),
    h('button', { class: 'btn primary', 'data-key': 'problem-send', onclick: () => open(app, p.subject) }, 'Send the problem'),
    h('button', { class: 'icon-btn', 'data-key': 'problem-x', 'aria-label': 'Close', onclick: () => app.state.set({ problem: null }) }, icon('x', 'sm')));
}

/* ---------- the sheet ---------- */
/** A new report, nothing written yet. */
function fresh(subject) { Object.assign(st, { phase: 'edit', note: '', id: R.newId(), subject, error: '', whole: true }); }
function open(app, subject) {
  fresh(subject);
  app.state.set({ modal: 'report' });
}
function reportOf(app) {
  const SC = require('./scope'), P = SC.pluginOf(app), info = app.services.platform.info || {}, host = app.state.get().hostInfo || {};
  const sys = info.platform === 'win32' ? 'Windows' : info.platform === 'darwin' ? 'macOS' : String(info.platform || '');
  return R.build({ id: st.id, subject: st.subject, note: st.note, names: namesOf(app), version: app.services.version, product: P ? SC.NAMES[P] : 'MOE Motion',
    ae: host.appVersion, system: [sys, info.release].filter(Boolean).join(' ') });
}
/** Opens the email, never says "Sent": the panel cannot know what the person did with it. */
function send(app, way) {
  const m = R.mail(reportOf(app), way);
  // before the email takes the focus; the open sheet says that it is copied when that matters
  if (!m.whole) app.copy(m.text);
  const ok = openUrl(m.url);
  Object.assign(st, { phase: ok ? 'opened' : 'edit', whole: m.whole, error: ok ? '' : 'Your email could not be opened' });
  if (ok) app.state.set({ problem: null });
  app.scheduleRender();
}

const list = (title, items) => h('div', {}, h('b', {}, title), h('ul', {}, items.map((x) => h('li', {}, x))));
const gmail = (app) => h('button', { class: 'btn', 'data-key': 'pb-gmail', title: 'Opens Gmail in your browser with the report written in it', onclick: () => send(app, 'gmail') }, 'Open in Gmail');
const copy = (app) => h('button', { class: 'btn ghost', 'data-key': 'pb-copy', title: 'Copies the report', onclick: () => app.copy(R.asText(reportOf(app))) }, icon('copy', 'sm'), 'Copy');
function sheet(app) {
  const close = () => app.state.set({ modal: null }), check = !!st.subject && st.subject.kind === 'check';
  if (!st.subject) return ['Send the problem', h('div', { class: 'why' }, 'Nothing to send.')];
  if (st.phase === 'opened') {
    return ['One step left', h('div', { class: 'pb-form', 'data-key': 'pb-opened' },
      h('div', { class: 'pb-ok' }, h('span', { class: 'pb-ok-i' }, icon('send')), h('b', {}, 'Press Send in your email'),
        h('span', { class: 'why' }, st.whole ? 'The report is written in it. Nothing reaches MOE before you send it.' : 'The report is long, so it is copied: paste it in the email (Ctrl+V), then send it.')),
      h('div', { class: 'pb-two one' }, h('div', {}, h('b', {}, 'No email opened?'), h('div', { class: 'pb-to' }, 'Open it in Gmail, or copy the report and send it to ', h('span', { class: 'pb-addr' }, R.TO)))),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-key': 'pb-done', onclick: close }, 'Done'), gmail(app), copy(app)))];
  }
  return [check ? 'Send the result' : 'Send the problem', h('div', { class: 'pb-form' },
    h('textarea', { class: 'pb-note', rows: '3', dir: 'auto', maxlength: '2000', placeholder: check ? 'Anything you noticed? (optional, Arabic or English)' : 'What were you doing? (optional, Arabic or English)', 'data-fk': 'pb-note', 'aria-label': check ? 'Anything you noticed' : 'What were you doing', oninput: (e) => { st.note = e.target.value; } }, st.note),
    h('div', { class: 'pb-two' },
      list('In the email', [check ? 'Passed or failed, and what was read' : 'Tool and its settings', check ? 'Errors After Effects gave' : 'The error After Effects gave', 'MOE, After Effects and system versions']),
      list('Never in it', ['Your project or footage', 'Comp and layer names', 'File paths, keys and your texts'])),
    h('div', { class: 'why' }, 'Opens a new email from your own address. You read it first, and you send it.'),
    st.error ? h('div', { class: 'notice err', role: 'alert', 'data-key': 'pb-err' }, `${st.error}. Try Gmail, or copy the report and send it to ${R.TO}.`) : null,
    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', 'data-key': 'pb-send', title: 'Opens your email program with the report written in it', onclick: () => send(app, 'app') }, icon('send', 'sm'), 'Send'), gmail(app), copy(app)))];
}

module.exports = { fresh, watch, after, absorb, card, open, sheet, send, st, namesOf, reportOf, ownLabel };
