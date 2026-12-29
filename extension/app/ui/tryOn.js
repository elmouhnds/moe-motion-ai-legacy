'use strict';
/**
 * Trying a choice (v1.37, docs/features/PAGE_TOUCHES.md — the owner approved it from a live preview): rest the mouse on a
 * choice and the page's own stage plays it, with a "Preview <name>" badge; leave, and your own choice is back. A click picks.
 *
 * It is never a second drawing. The page's own button is pressed on a DRY copy of the panel — its own state and store kept in
 * memory, no After Effects, no tool run — the page is drawn aside from that copy, and its stage is laid over the real one. So
 * a new choice on a page can be tried with nothing written for it here, and what plays is what the page would show if you
 * picked it. Trying changes nothing: not your settings, not the bars you drag (`scrub.muted`), not the comp.
 * Entry has its own stage for this (entryStage.js) and is left alone.
 */
const W = require('./widgets');
const { ownsFocus } = require('./dom');

const CELLS = '.ccx-cell, .cc-item, .tx-tool, .bgc-pal, .mb-dmode .en-life-b';
const REST = 140; // ms the mouse rests before anything is drawn, so crossing a row draws nothing
/** Controls that lie on a stage and are not part of its picture. */
const NOT_PICTURE = ['en-life', 'mg-morph', 'cn-edge', 'mb-note', 'wf-bub', 'bgx-angle', 'mg-bub', 'try', 'cc-stage-drag'];

/** A dry copy of the panel: its buttons work on it, nothing is kept and After Effects cannot be reached from it. */
function dry(app) {
  const kept = new Map(), real = app.services.store, no = () => {}, never = () => Promise.reject(Object.assign(new Error('Only a preview'), { code: 'DRY' }));
  const store = Object.create(real, { get: { value: (k, d) => (kept.has(k) ? kept.get(k) : real.get(k, d)) }, set: { value: (k, v) => { kept.set(k, v); } } });
  ['append', 'compact', 'remove', 'delete', 'update'].forEach((k) => { if (typeof real[k] === 'function') Object.defineProperty(store, k, { value: no }); });
  let st = app.state.get();
  const state = Object.create(app.state, { get: { value: () => st }, set: { value: (p) => { st = Object.assign({}, st, typeof p === 'function' ? p(st) : p); } } });
  const services = Object.create(app.services, { store: { value: store }, host: { value: { call: never, hold: () => no } },
    executor: { value: Object.create(app.services.executor || null, { run: { value: never }, restore: { value: never }, batch: { value: never } }) } });
  return Object.assign(Object.create(app), { trying: true, state, services, render: no, scheduleRender: no, toast: no, go: no, openTool: no, dialog: () => Promise.resolve(null), restore: never, refreshContext: () => Promise.resolve(), runTool: () => Promise.resolve(null) });
}

/** The page `a` shows, drawn aside: a detached element. */
function pageOf(a) {
  const PN = require('./panels'), s = a.state.get(), one = a.env.mode === 'panel';
  const P = one ? PN.PANELS[a.env.panel] || PN.PANELS.animate : PN.FULL;
  const known = P.tabs.some(([id]) => id === s.view) || PN.TAB_OF[s.view] || a.pageBody.has(s.view);
  const view = known ? s.view : one ? PN.startPage(a.env.panel) : PN.fullTab(a);
  const p = require('./layoutPanel').build(a, s, one ? a.env.panel : PN.FULL, view, (id) => a.pageBody(a, id)), root = document.createElement('div');
  [].concat(p.content, p.bottom || []).flat(9).forEach((x) => { if (x && x.nodeType) root.appendChild(x); });
  return root;
}
const quietly = (fn) => require('./scrub').muted(fn);
const byKey = (root, k) => Array.from(root.querySelectorAll('[data-key]')).find((x) => x.getAttribute('data-key') === k) || null;

/** The stage a choice plays on: its block's (Motion), the page's picture, or the instrument's frame. */
function stageOf(root, cell) {
  const block = cell.closest('.mb');
  if (block) { const b = byKey(root, block.getAttribute('data-key')); return b && b.querySelector('.mb-stage-box'); }
  return root.querySelector('.cc-page-hero .cc-hero-art') || root.querySelector('.en-stage .en-frame');
}
const nameOf = (cell) => ((cell.querySelector('.ccx-cell-t, .cc-item-name, .pc-name') || {}).textContent || cell.getAttribute('aria-label') || cell.textContent || '').trim();
const canTry = (cell) => !!cell && !cell.disabled && !cell.closest('.en35') && cell.getAttribute('aria-checked') !== 'true' && cell.getAttribute('aria-pressed') !== 'true';

/** Draw what `cell` would make, or null (it has no stage, or it leaves the picture as it is). */
function picture(app, cell) {
  const key = cell.getAttribute('data-key'), host = stageOf(document, cell);
  if (!key || !host) return null;
  const a = dry(app);
  // the page once more, only for its button — bound to the copy
  let mine = null; W.setAside(() => quietly(() => pageOf(a)), (root) => { mine = byKey(root, key); return null; });
  if (!mine || mine.disabled) return null;
  const layout = /^ccx-mg-layout-(.+)$/.exec(key), before = layout && require('./studio/mographComposer').stateOf(a);
  mine.click();
  if (layout) { // your squares travel from the layout you have to this one, with the grid's own Morph
    a.services.store.set(require('./studio/mographComposer').KEY, Object.assign({}, before, { morphTo: layout[1], morph: 100, build: false }, layout[1] === 'fan' ? { arc: 120 } : {}));
    a.glideFrom = performance.now();
  }
  const el = document.createElement('div');
  el.className = `try ${host.className.replace(/\b(mb-hov|cc-hero-art)\b/g, '')}`; el.setAttribute('data-key', 'try'); el.setAttribute('aria-hidden', 'true');
  W.setAside(() => quietly(() => pageOf(a)), (root) => {
    const got = stageOf(root, cell);
    if (got) Array.from(got.childNodes).forEach((n) => { if (n.nodeType !== 1 || !NOT_PICTURE.some((c) => n.classList.contains(c))) el.appendChild(n); });
    return el;
  });
  if (!el.childNodes.length) return null;
  const b = document.createElement('span'), nm = document.createElement('b');
  b.className = 'try-b'; nm.textContent = nameOf(cell); b.append('Preview ', nm); el.appendChild(b);
  return { host, el };
}

let timer = 0, cur = null, live = null;
function stop() {
  clearTimeout(timer); cur = null;
  if (live) { const l = live; live = null; l.classList.remove('in'); setTimeout(() => l.remove(), 180); }
}
/** Lay the picture over the page's stage. */
function show(app, cell) {
  if (!cell.isConnected || !canTry(cell)) return false;
  const p = picture(app, cell); if (!p) return false;
  if (live) live.remove();
  p.host.appendChild(p.el); live = p.el; p.el.getBoundingClientRect(); p.el.classList.add('in');
  return true;
}

/** One listener for every page (the cells are morphed, not rebuilt). Nothing happens while After Effects has the focus. */
function bind(app) {
  if (typeof document === 'undefined' || bind.done) return;
  bind.done = true;
  document.addEventListener('mouseover', (e) => {
    const cell = e.target && e.target.closest ? e.target.closest(CELLS) : null;
    if (cell === cur) return;
    stop();
    if (!canTry(cell) || !ownsFocus() || e.buttons || app.state.get().running) return;
    cur = cell;
    timer = setTimeout(() => {
      try { show(app, cell); } catch (x) { if (app.services.logger) app.services.logger.warn('ui', 'preview of a choice failed', { message: x.message }); }
    }, REST);
  }, true);
  document.addEventListener('mouseout', (e) => { if (!e.relatedTarget) stop(); }, true);
  // a press picks (or starts a drag): the preview makes way at once
  document.addEventListener('pointerdown', () => { clearTimeout(timer); if (live) { const l = live; live = null; setTimeout(() => l.remove(), 160); } }, true);
  window.addEventListener('blur', stop);
}

module.exports = { bind, show, stop, dry, pageOf, picture, canTry, CELLS };
