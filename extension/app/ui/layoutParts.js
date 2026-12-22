'use strict';
/**
 * Parts of the panel's interface the Control style and the MOE plugins share (v1.24, docs/features/ONE_STYLE.md): the
 * Motion Control for a selection, the search row and its results, the panel menu, and a labelled row of actions.
 * It was layoutAE.js, whose tabs and groups went with the retired Bento, Glass and MOE styles.
 */
const { h, icon } = require('./dom');
const A = require('./actions');

/** v0.46: "Shift add · Alt remove" — the Select modifiers, said once under the rows (a quiet line, not in the header). */
const keysHint = () => h('div', { class: 'ae-keys', 'data-key': 'sel-keys', title: 'Shift-click a Select button: add to the selection · Alt-click: take away from it' },
  h('kbd', {}, 'Shift'), ' add · ', h('kbd', {}, 'Alt'), ' remove');

/** One labelled row of actions (the sidebar menus): the family side by side. */
function subRow(app, [label, refs, short]) {
  const acts = refs.map((r, i) => [r, A.resolve(r), (short || [])[i]]).filter(([, a]) => a);
  return h('div', { class: 'ae-subrow', role: 'group', 'aria-label': label, 'data-key': `row-${label}` }, h('span', { class: 'ae-sub-l' }, label),
    h('div', { class: `ae-sub-b n${Math.min(acts.length, 4)}` }, acts.map(([r, a, s]) => { const rd = a.ready(app); return h('button', { class: `ae-act ${rd.ok ? '' : 'off'}`, 'data-key': `a-${a.id}`, 'aria-label': a.label, title: `${rd.ok ? a.label : `${a.label} — ${rd.hint}`}${a.hint ? `\n${a.hint}` : ''}`,
      onclick: (e) => (rd.ok ? a.run(app, e) : app.toast(`${a.label}: ${rd.hint}`, 4500, 'warn')) }, icon(a.icon || 'bolt', 'sm'), h('span', {}, s || a.label)); })));
}

/* ---------- the Motion Control (keys + anchor + align) ---------- */
/* v0.81 (LAYOUT_PLAN.md): with keys selected the job is the ease - anchor and align took ~220 px of the first screen,
   so they wait behind one button (remembered). */
const PLACE_KEY = 'mc-place-keys';
/** Is the rail (anchor + align) left out of the Motion Control right now? */
const placeHidden = (app, kind) => kind === 'keys' && !app.services.store.get(PLACE_KEY, false);
/** The button that brings anchor + align back (null when it does not apply). */
function placeToggle(app, kind) {
  if (kind !== 'keys') return null;
  const open = !!app.services.store.get(PLACE_KEY, false);
  return h('button', { class: `btn ghost sm mc-place ${open ? 'on' : ''}`, 'data-key': 'mc-place', 'aria-expanded': String(open), title: open ? 'Hide anchor and align (keys are selected: the ease is the job)' : 'Anchor point, align and distribute — for the layers of these keys',
    onclick: () => { app.services.store.set(PLACE_KEY, !open); app.render(); } }, icon('anchor', 'xs'), open ? 'Hide anchor · align' : 'Anchor · Align');
}
function controlTop(app, kind, parts) {
  const c = app.state.get().ctx;
  if (!c || !c.comp || kind === 'none') return null;
  const kit = require('./views/kit');
  if (!parts && placeHidden(app, kind)) parts = ['bar'];
  // v0.31: the graph opens when keys are selected; with layers only, the compact strip (curve · Copy / Paste ·
  // anchor · align) keeps every placement tool in ~90 px. Open or fold it yourself: remembered per kind of selection.
  // v0.65 (WORKSPACES.md): the compact Motion Bar by default for every selection — the full graph opens from its Graph
  // button (remembered per kind of selection)
  const prev = kit.K.scope; kit.K.scope = { ctx: `__bar-${kind}`, focus: ['pinned'], parts };
  try { return kit.controlBlock(app); } finally { kit.K.scope = prev; }
}
/** v0.65: the full Motion Control (graph open) — Control's Motion tab with keys selected. */
function controlFull(app, kind, o = {}) {
  const c = app.state.get().ctx;
  if (!c || !c.comp) return null;
  const kit = require('./views/kit');
  const prev = kit.K.scope; kit.K.scope = { ctx: `__timing-${kind}`, focus: ['ease', 'pinned'], placeLast: !!o.placeLast };
  try { return kit.controlBlock(app); } finally { kit.K.scope = prev; }
}

/* ---------- search (Effects & Presets › Contains) ---------- */
function searchBox(app, s) {
  const input = h('input', { class: 'txt ae-search', type: 'search', 'data-fk': 'ae-q', placeholder: 'Search tools & presets', 'aria-label': 'Search tools and presets', value: s.aeQ || '' });
  input.addEventListener('input', (e) => app.state.set({ aeQ: e.target.value }));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); app.state.set({ aeQ: '' }); }
    if (e.key === 'Enter') { const r = require('./palette').results(app, e.target.value)[0]; if (r) { app.state.set({ aeQ: '' }); r.run(); } }
  });
  return h('div', { class: 'ae-searchrow' }, icon('search', 'sm'), input);
}
function searchResults(app, q) {
  const list = require('./palette').results(app, q);
  if (!list.length) return h('div', { class: 'empty' }, `Nothing matches “${q}”`);
  return h('div', { class: 'ae-results', role: 'list' }, list.map((it) => h('button', {
    class: 'ae-res', role: 'listitem', 'data-key': `r-${it.kind}-${it.id}`, title: it.desc,
    onclick: () => { app.state.set({ aeQ: '' }); it.run(); }
  }, icon(it.icon || 'tools', 'sm'), h('span', { class: 'ae-res-n' }, it.name), h('span', { class: 'ae-res-d' }, it.desc), it.kind === 'preset' || it.kind === 'action' ? h('span', { class: 'ae-res-a' }, 'apply') : h('span', { class: 'ae-res-w' }, it.ws))));
}

/* ---------- ≡ panel menu ---------- */
function panelMenu(app, s) {
  const close = () => app.state.set({ aeMenu: false });
  const item = (ic, label, fn, key) => h('button', { class: 'ae-mi', role: 'menuitem', 'data-key': `mi-${key}`, onclick: () => { close(); fn(); } }, icon(ic, 'sm'), h('span', {}, label));
  return h('div', { class: 'overlay qb-overlay', onmousedown: (e) => { if (e.target.classList.contains('overlay')) close(); } },
    h('div', { class: 'ae-menu', role: 'menu', 'aria-label': 'Panel menu', style: { top: `${s.aeMenuAt.top}px`, right: `${s.aeMenuAt.right}px` } },
      item('gift', "What's new", () => app.state.set({ modal: 'whatsnew' }), 'new'),
      item('keyboard', 'Keyboard shortcuts', () => app.state.set({ modal: 'shortcuts' }), 'keys'),
      item('pie', 'Pie menu (hold Q)', () => app.openPie(window.innerWidth / 2, 220, { mode: 'click' }), 'pie'),
      item('sparkles', 'Assistant (` or Ctrl+Space)', () => app.openCopilot(), 'copilot'),
      h('div', { class: 'ae-msep' }),
      item('star', 'Favorites', () => app.go('favorites'), 'fav'),
      item('history', 'History', () => app.go('history'), 'history'),
      item('bolt', 'Customize Quick Bar', () => app.go('quick'), 'qb'),
      item('tools', 'My tools & Tool Factory', () => app.go('tools'), 'tools'),
      h('div', { class: 'ae-msep' }),
      item('gear', 'Settings', () => app.go('settings'), 'settings'),
      item('pulse', 'Diagnostics', () => app.go('diagnostics'), 'diag'),
      item('info', 'About MOE Motion AI', () => app.state.set({ modal: 'about' }), 'about')));
}

/** The panel menu button (≡). */
function menuButton(app, s) {
  return h('button', { class: 'icon-btn ae-menubtn', title: 'Panel menu', 'aria-label': 'Panel menu', 'aria-haspopup': 'true', 'aria-expanded': String(!!s.aeMenu),
    onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(), box = require('./quickbar').fixedBox(e.currentTarget.closest('.app') || document.body); app.state.set({ aeMenu: !s.aeMenu, aeMenuAt: { top: Math.round(r.bottom - box.top + 2), right: Math.max(4, Math.round(box.left + box.width - r.right)) } }); } }, icon('menu', 'sm'));
}

module.exports = { subRow, keysHint, PLACE_KEY, placeHidden, placeToggle, controlTop, controlFull, searchBox, searchResults, panelMenu, menuButton };
