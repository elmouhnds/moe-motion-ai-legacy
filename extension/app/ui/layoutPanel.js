'use strict';
/**
 * One MOE plugin drawn in the Control style (v1.2, docs/features/PANELS_EDITION.md — the owner chose Control).
 * Made only of Control's own parts (layoutControl / layoutControlPages): the selection head, the page tabs, the squares
 * and the Mix for Motion, a page's hero + squares + its Apply bar for Text / Design / Deliver / Look, and the full
 * panel's library pages. No second engine: every square is the same tool + args as in the Control style.
 */
const { h, icon } = require('./dom');
const A = require('./actions');
const studio = require('./studio/sections');
const PN = require('./panels');

/** The plugin's tabs, in Control's look (icons + names; a dot where the selection fits). */
function tabs(app, s, P, view) {
  const tabView = PN.TAB_OF[view] || view; // v1.13.2: the Counter lights the Text tab (it is its Numbers side)
  const mine = P.tabs.some(([id]) => id === tabView);
  if (P.tabs.length < 2 && mine) return null;
  const kind = A.profile(s.ctx);
  const fit = require('./layoutControlPages').fitsPage(kind);
  const foreign = !mine;
  return h('nav', { class: 'cc-pages op-cc-tabs', 'data-key': 'op-tabs', role: 'tablist', 'aria-label': `${P.label} pages` },
    P.tabs.map(([id, label, ic]) => {
      const on = id === tabView, dot = !on && PN.ccPage(id) === fit && P.tabs.length > 1;
      return h('button', { class: `cc-tab ${on ? 'on' : ''}`, role: 'tab', 'data-key': `op-tab-${id}`, 'aria-selected': String(on), title: dot ? `${label} — fits what you selected` : label, onclick: () => app.go(id) },
        icon(ic, 'sm'), h('span', {}, label), dot ? h('span', { class: 'ae-dot', 'aria-hidden': 'true' }) : null);
    }),
    foreign ? h('button', { class: 'cc-tab on op-foreign', role: 'tab', 'data-key': 'op-tab-foreign', 'aria-selected': 'true', title: `Back to ${P.tabs[0][1]}`, onclick: () => app.go(P.tabs[0][0]) },
      icon((studio.byId(view) || {}).icon || 'chev', 'sm'), h('span', {}, (studio.byId(view) || {}).label || view.charAt(0).toUpperCase() + view.slice(1)), icon('x', 'xs')) : null);
}

/**
 * { top, content, bottom, hideCtx } for one plugin (an id of panels.PANELS, or a definition such as panels.FULL — the
 * full panel's Control style) and its current view. body(view) draws a full-panel page.
 */
/** v1.13.2: Text and Numbers are two sides of the Text tab — the same switch, in the same place, on both pages.
    v1.16 (the owner chose the prototype): three sides — Animate (In · Out · Titles) · Tools (every text tool) · Numbers.
    v1.24 (the owner: one Text tab): the text library is its fourth side, My presets. */
function textSwitch(app, cur) {
  const CP = require('./layoutControlPages');
  const side = cur === 'counter' ? 'counter' : cur === 'text' ? 'library' : CP.textSide(app);
  const go = (id) => {
    if (id === 'counter' || id === 'library') { const to = id === 'library' ? 'text' : 'counter'; if (cur !== to) app.go(to); return; }
    try { app.services.store.set(CP.TEXT_SIDE, id); } catch (_) { /* preview */ }
    if (cur === 'counter' || cur === 'text') app.go('cc-text'); else app.render();
  };
  return h('div', { class: 'tx-switch four', role: 'tablist', 'aria-label': 'Animate, tools, numbers or my presets', 'data-key': 'tx-switch' },
    [['anim', 'Animate', 'type', 'Text animations: In, Out and whole Titles'], ['tools', 'Tools', 'split', 'Text tools: split, kashida, path, lens, rotator, captions…'], ['counter', 'Numbers', 'counter', 'The Number Counter: from → to, signs, Arabic digits'], ['library', 'My presets', 'folder', 'Every text preset with its settings, and your own .ffx files']].map(([id, label, ic, title]) => h('button', {
      class: `tx-sw ${side === id ? 'on' : ''}`, role: 'tab', 'aria-selected': String(side === id), 'data-key': `tx-sw-${id}`, title, onclick: () => go(id)
    }, icon(ic, 'sm'), h('span', {}, label))));
}

function build(app, s, panel, view, body) {
  const P = typeof panel === 'object' ? panel : Object.assign({ id: panel }, PN.PANELS[panel] || PN.PANELS.animate);
  const C = require('./layoutControl'), CP = require('./layoutControlPages');
  if (!s.cc && !build.restored) { build.restored = true; setTimeout(() => C.restoreTune(app), 0); }
  const kind = A.profile(s.ctx);
  const page = PN.ccPage(view);
  const nav = tabs(app, s, P, view);
  if (view === 'entry') {
    // v1.3: the Entry composer (app/ui/entryComposer.js) — Quick Animate's own args, previewed with its own maths
    const EC = require('./entryComposer');
    return { hideCtx: !s.hostError, top: null, bottom: EC.bar(app, s),
      content: h('div', { class: 'view cc-page p-entry', 'data-key': 'cc-page-entry' }, C.selectionHead(app, s, kind), nav, EC.render(app, s)) };
  }
  if (page === 'move') {
    return { hideCtx: !s.hostError, top: null, bottom: C.mixBar(app, s, kind),
      content: h('div', { class: 'view cc-page', 'data-key': 'cc-page' }, C.selectionHead(app, s, kind), nav, C.moveBody(app, s, kind, { control: P.control, libs: P.libs, noMove: P.noMove })) };
  }
  if (view === 'counter') {
    // v1.13.2 (the owner: keep the Counter page — it is excellent — and show the two pages in step): the Counter is the
    // Text tab's Numbers side: the same head, the same tabs (Text lit), the same switch; its page is unchanged
    const CV = require('./views/counter');
    return { hideCtx: !s.hostError, top: null, bottom: CV.bar(app, s, CV.argsOf(app)),
      content: h('div', { class: 'view cc-page p-counter', 'data-key': 'cc-page-counter' }, C.selectionHead(app, s, kind), nav, textSwitch(app, 'counter'), CV.render(app, { barOutside: true })) };
  }
  if (page === 'looks' || page === 'styles') {
    // v1.11 (docs/features/LOOK_INSTRUMENTS.md): Looks and Styles are instruments — a live stage of the real result
    const LI = require('./lookComposer');
    return { hideCtx: !s.hostError, top: null, bottom: LI.bar(app, s, page),
      content: h('div', { class: `view cc-page p-${page}`, 'data-key': `cc-page-${page}` }, C.selectionHead(app, s, kind), nav, LI.render(app, s, page)) };
  }
  if (page) {
    const o = { skip: P.skip };
    return { hideCtx: !s.hostError, top: null, bottom: CP.pickBar(app, s, page, o),
      content: h('div', { class: `view cc-page p-${page}`, 'data-key': `cc-page-${page}` }, C.selectionHead(app, s, kind), nav, page === 'text' ? textSwitch(app, 'cc-text') : null, CP.render(app, s, page, o)) };
  }
  if (view === 'text') {
    return { hideCtx: !s.hostError, top: null, bottom: null,
      content: h('div', { class: 'view cc-page p-textlib', 'data-key': 'cc-page-textlib' }, C.selectionHead(app, s, kind), nav, textSwitch(app, 'text'), body(view)) };
  }
  // v1.24 (the owner: one header everywhere): a library page has the same head as every other page, not the thin strip
  return { hideCtx: !s.hostError, top: null, bottom: view === 'layout' ? require('./studio/mographComposer').bottomBar(app, s) : null, content: [h('div', { class: 'op-cc-head', 'data-key': 'cc-lib-head' }, C.selectionHead(app, s, kind), nav), body(view)] };
}

module.exports = { build, tabs, textSwitch };
