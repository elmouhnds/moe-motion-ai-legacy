'use strict';
/**
 * v1.24 "Send the problem" (docs/features/SEND_PROBLEM.md — the screens the owner approved): when a tool does not
 * finish, a card says so and offers to tell MOE; the sheet says what goes and what never goes, and nothing leaves
 * before the person presses Send. The same sheet sends the result of the tool check. The report is core/report.js.
 */
const { h, icon } = require('./dom');
const R = require('../../core/report');
const PIC = require('./panelPicture');
const { defaults } = require('../../core/schema');

const st = { phase: 'edit', note: '', shot: true, id: null, subject: null, copy: null, error: '' };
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
  // the names the person typed for their own clients, presets, curves and recipes: they show in the picture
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
function open(app, subject) {
  // the page is copied now, before this sheet covers it; it is drawn only if Send is pressed with the switch on
  const names = namesOf(app);
  Object.assign(st, { phase: 'edit', note: '', shot: true, id: R.newId(), subject, error: '', copy: subject.kind === 'problem' ? PIC.copyPage(app, names) : null });
  app.state.set({ modal: 'report' });
}
function reportOf(app) {
  const SC = require('./scope'), P = SC.pluginOf(app), info = app.services.platform.info || {}, host = app.state.get().hostInfo || {};
  const sys = info.platform === 'win32' ? 'Windows' : info.platform === 'darwin' ? 'macOS' : String(info.platform || '');
  return R.build({ id: st.id, subject: st.subject, note: st.note, names: namesOf(app), version: app.services.version, product: P ? SC.NAMES[P] : 'MOE Motion',
    ae: host.appVersion, system: [sys, info.release].filter(Boolean).join(' ') });
}
async function send(app) {
  if (st.phase === 'sending') return;
  st.phase = 'sending'; st.error = ''; app.scheduleRender();
  const id = st.id, report = reportOf(app);
  if (st.shot && st.copy) { const p = await PIC.draw(st.copy); if (p) report.picture = p; }
  const r = await R.send(app.services.platform.http, report);
  if (st.id !== id) return; // another report was opened meanwhile
  st.noPicture = st.shot && !!st.copy && !report.picture;
  st.phase = r.ok ? 'sent' : 'edit'; st.error = r.ok ? '' : r.error;
  if (r.ok && app.state.get().modal !== 'report') app.toast(`Sent. Your number is ${id}`, 5000, 'ok');
  if (r.ok) app.state.set({ problem: null });
  app.scheduleRender();
}

const list = (title, items) => h('div', {}, h('b', {}, title), h('ul', {}, items.map((x) => h('li', {}, x))));
function sheet(app) {
  const close = () => app.state.set({ modal: null }), check = !!st.subject && st.subject.kind === 'check', busy = st.phase === 'sending';
  if (!st.subject) return ['Send the problem', h('div', { class: 'why' }, 'Nothing to send.')];
  if (st.phase === 'sent') {
    return ['Sent', h('div', { class: 'pb-ok' }, h('span', { class: 'pb-ok-i' }, icon('check')), h('b', {}, `Thank you. Your number is ${st.id}`),
      h('span', { class: 'why' }, `Keep it if you write to us about this.${st.noPicture ? ' The picture could not be made, so it went without one.' : ''}`), h('button', { class: 'btn primary', 'data-key': 'pb-done', onclick: close }, 'Done'))];
  }
  return [check ? 'Send the result' : 'Send the problem', h('div', { class: 'pb-form' },
    h('textarea', { class: 'pb-note', rows: '3', dir: 'auto', maxlength: '2000', disabled: busy, placeholder: check ? 'Anything you noticed? (optional, Arabic or English)' : 'What were you doing? (optional, Arabic or English)', 'data-fk': 'pb-note', 'aria-label': check ? 'Anything you noticed' : 'What were you doing', oninput: (e) => { st.note = e.target.value; } }, st.note),
    h('div', { class: 'pb-two' },
      list('Goes to MOE', [check ? 'Passed or failed, and the numbers read' : 'Tool and its settings', check ? 'Errors After Effects gave' : 'The error After Effects gave', 'MOE, After Effects and system versions']),
      list('Never goes', ['Your project or footage', 'Comp and layer names', 'File paths, keys and your texts'])),
    check ? null : st.copy
      ? h('div', { class: 'field pb-f', title: 'Names, typed texts and previews are covered in it' }, h('label', {}, 'Add a picture of this panel'), h('button', { class: 'toggle', role: 'switch', disabled: busy, 'data-key': 'pb-shot', 'aria-checked': String(st.shot), 'aria-label': 'Add a picture of this panel', onclick: () => { st.shot = !st.shot; app.scheduleRender(); } }))
      : null,
    st.error ? h('div', { class: 'notice err', role: 'alert', 'data-key': 'pb-err' }, `Not sent. ${st.error}. Copy instead keeps the report.`) : null,
    h('div', { class: 'actions' },
      h('button', { class: 'btn primary', 'data-key': 'pb-send', disabled: busy, onclick: () => send(app) }, icon('send', 'sm'), busy ? 'Sending' : st.error ? 'Send again' : 'Send'),
      h('button', { class: 'btn ghost', 'data-key': 'pb-copy', onclick: () => app.copy(R.asText(reportOf(app))) }, icon('copy', 'sm'), 'Copy instead')))];
}

module.exports = { watch, after, absorb, card, open, sheet, st, namesOf, reportOf, ownLabel };
