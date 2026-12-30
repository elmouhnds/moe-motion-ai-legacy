'use strict';
/**
 * The two pages of MOE Quick for Premiere Pro (v1.34, the owner: "I will open nothing else"): the wheel's window, and a page nobody sees that Premiere
 * starts itself (env.mode 'panel', background.html). That one holds the shortcut, the link and the updates, draws nothing, and runs no script in Premiere.
 */
const { createState } = require('./state');
const pie = require('./pie'), theme = require('./theme'), C = require('../../core/pr/commands'), RUN = require('../../core/pr/run');

function createApp(root, services, env) {
  const state = createState({ ctx: null, view: 'quick-home', toast: null, toastKind: null, modal: null, running: false, update: { phase: 'idle', items: [] }, hostInfo: {}, linked: false });
  const app = { env, services, state, stats: { deferred: 0 } };
  let toastTimer = null, queued = false, pressing = false, waiting = false, lastInput = Date.now();
  /* nothing is drawn again between a press and its release, so a click always lands */
  app.scheduleRender = () => { if (pressing) { waiting = true; return; } if (queued) return; queued = true; Promise.resolve().then(() => { queued = false; if (pressing) waiting = true; else app.render(); }); };
  state.sub(() => app.scheduleRender());
  document.addEventListener('pointerdown', () => { pressing = true; lastInput = Date.now(); }, true);
  const release = () => { if (pressing) setTimeout(() => { pressing = false; if (waiting) { waiting = false; app.scheduleRender(); } }, 0); };
  ['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, release, true)); window.addEventListener('blur', release);
  document.addEventListener('keydown', () => { lastInput = Date.now(); }, true);

  app.toast = (msg, ms = 2600, kind = null) => { clearTimeout(toastTimer); state.set({ toast: msg, toastKind: kind }); toastTimer = setTimeout(() => state.set({ toast: null, toastKind: null }), ms); };
  /* a shortcut that is not offered here (1.33's was Premiere's own Play In to Out) is the one it comes with */
  const SHORT = require('../../core/platform/hostWin').COMBOS, was = (services.settings.get().ui.pie || {}).globalKey;
  if (was && was !== 'off' && !SHORT.includes(was)) services.settings.update({ ui: { pie: { globalKey: SHORT[0] } } });
  /* Alt is still down when the wheel comes: letting it go must not open a menu, and a Q that repeats is not a letter for the search */
  ['keydown', 'keyup'].forEach((t) => document.addEventListener(t, (e) => { if (e.key === 'Alt' || (e.altKey && !e.ctrlKey && /^Key[QW]$/.test(e.code || ''))) e.preventDefault(); }, true));

  if (env.mode !== 'quick') services.store.set('quick-back', { at: Date.now() }); // when Premiere started (main.js putBack)
  app.applyAppearance = () => { require('./quickSettings').wear(app); };
  app.applyDensity = () => {};
  app.go = (view) => state.set({ view });
  app.boot = () => { app.startUpdates(); };
  app.openPie = (x, y) => pie.open(app, x, y);
  app.copy = (t) => { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (_) { /* the text is in the email too */ } a.remove(); };
  app.dialog = () => Promise.resolve(null);
  require('./appUpdates').attach(app, env, { lastInput: () => lastInput, pressing: () => pressing });

  /* ---------- Premiere ---------- */
  services.onLink = (l) => { state.set({ linked: l.linked }); if (l.linked && env.mode === 'quick' && !app.quickParked && pie.isOpen()) look(); if (l.linked) setTimeout(() => require('./quickSearch').catalogOf(app).get().then(() => app.scheduleRender()).catch(() => {}), 600); };
  /* the link says it when the selection changes; nothing is asked for in the background */
  services.onSel = (ctx) => { if (ctx) state.set({ ctx: (state.get().ctx || {}).set ? Object.assign({}, ctx, { set: 'ends' }) : ctx }); };
  /* 1.34 Premiere says it itself (app.bind, ppro-scripting.docsforadobe.dev), so the waiting wheel has the right eight without the link too */
  if (env.mode === 'quick' && env.cs.addEventListener) env.cs.addEventListener('tv.madtomato.moe.quickpr.sel', (e) => {
    if (services.link.linked) return;
    try { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data, c = d && d.ok && require('../../core/pr/link').cleanSel(d.data); if (c) state.set({ ctx: c }); } catch (_) { /* the wheel reads when it opens */ }
  });
  app.reconnect = async () => {
    try { const e = env.cs.getHostEnvironment(); state.set({ hostInfo: { appVersion: String((e && e.appVersion) || '') } }); } catch (_) { /* preview */ }
    try { await services.link.join(); } catch (e) { services.logger.info('link', `no link: ${e.code || e.message}`); }
    state.set({ linked: services.link.linked });
    if (env.mode !== 'quick') return; // Premiere may be starting
    RUN.es(app, 'follow').catch((e) => services.logger.info('quick', `the selection is read when the wheel opens: ${e.message}`));
    if (services.link.linked && !app.quickParked && pie.isOpen()) { await look(); return; }
    try { state.set({ ctx: services.link.linked && services.link.sel ? services.link.sel : await RUN.read(app) }); } catch (e) { services.logger.info('quick', `the selection was not read: ${e.message}`); }
  };
  app.refreshContext = async () => { try { state.set({ ctx: await RUN.read(app) }); } catch (_) { /* what is known stays */ } };
  require('../../core/pr/keys').hold(app);
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => services.link.stop());

  const quick = require('./quickWindow').attach(app, env, root);
  /* Premiere keeps the page of a closed window alive. What is selected is read behind the wheel each time it opens: without the link nobody says it, and a missed event must not leave the wrong eight. */
  /* never under a hand that points at a slice: it turns when the hand is back in the middle */
  let drawn = '', mine = null; const wheel = () => document.querySelector('.pie-ov:not(.gone)'), now = () => JSON.stringify(state.get().ctx); // what the wheel shows, not what is known: something else may have said it first
  const turn = (n) => { if (app.quickParked || !pie.isOpen() || !mine || wheel() !== mine || drawn === now()) return; if (!pie.aiming()) { drawn = now(); show({ still: true }); mine = wheel(); } else if (n) setTimeout(() => turn(n - 1), 60); };
  const show = app.showQuick, look = () => RUN.read(app).then((ctx) => { if (!ctx || (state.get().ctx || {}).set) return; if (JSON.stringify(ctx) !== now()) state.set({ ctx }); turn(30); }).catch(() => { /* what is known stays */ });
  /* v1.45 the playhead moves and Premiere tells nobody: the wheel that waits is the usual one, and where the person stands is read as it opens */
  const forget = () => { const c = state.get().ctx; if (c && (c.cut || c.keys || c.set)) { const n = Object.assign({}, c); delete n.cut; delete n.keys; delete n.set; state.set({ ctx: n }); } }, shut = app.closeQuick;
  app.closeQuick = () => { forget(); shut(); };
  /** The second wheel: the eight endings of the selected music. */
  app.openEnds = () => { app.quickPicked = null; app.pro = false; state.set({ ctx: Object.assign({ layers: [], properties: [] }, state.get().ctx, { smart: true, set: 'ends' }) }); setTimeout(() => app.showQuick({ still: true }), 0); return null; };
  app.showQuick = (o) => {
    drawn = now(); const r = show(o); mine = wheel();
    if (!app.quickParked && (!o || o.waited)) { setTimeout(() => RUN.count(app), 120); setTimeout(look, services.link.linked ? 0 : 120); }
    return r;
  };
  app.render = () => { const s = state.get(); if (env.mode === 'quick') quick(s); };
  theme.apply(services.settings.get().ui);
  return app;
}
module.exports = { createApp };
