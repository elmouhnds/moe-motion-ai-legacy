'use strict';
/**
 * v1.0 Open MOE Quick from the After Effects window, not only from the panel (the owner's request).
 * The main panel stays the listener (CEP panels hear keys only while focused):
 *   1. a global shortcut (Windows, Settings › Pie menu, default Ctrl+Alt+Space) — core/platform/hotkeyWin.js;
 *   2. the script "MOE Quick.jsx" (File › Scripts, or a shortcut on it) sends the CSXS event REQUEST;
 * and either opens the floating MOE Quick window (CSInterface.requestOpenExtension), then tells it to show the pie.
 * Window › Extensions › MOE Quick opens the same window by hand.
 */
const QUICK_ID = 'tv.madtomato.moe.motionai.quick';
const PANEL_ID = 'tv.madtomato.moe.motionai.panel';
const REQUEST = 'tv.madtomato.moe.quick.request';
const SHOW = 'tv.madtomato.moe.quick.show';
/**
 * v1.0.2: the selection, handed from this panel to the MOE Quick window through the shared data folder.
 * MOE Quick is a second CEP window with its own everything, and reading the comp itself costs a host connection -
 * seconds of a grey window before the pie could know what is selected. This panel already knows, and it is the one
 * that opens the window, so it writes what it knows first and the pie is right on its first frame.
 */
const QUICK_CTX = 'quick-ctx';

function openQuick(cs, app) {
  if (app) { try { app.services.store.set(QUICK_CTX, { at: Date.now(), ctx: app.state.get().ctx || null }); } catch (_) { /* the store is optional */ } }
  try { cs.requestOpenExtension(QUICK_ID, ''); } catch (_) { /* not in a panel */ }
  // already open: the window is not opened twice — ask it to show its pie again
  setTimeout(() => { try { const e = new CSEvent(SHOW, 'APPLICATION'); e.data = ''; cs.dispatchEvent(e); } catch (_) { /* preview */ } }, 350);
}

/**
 * v1.0.2: the shortcut's other home — the pie in THIS panel, with no second window at all.
 * Nothing to open and nothing to boot, so it is as fast as the panel is. Two costs, both measured in After
 * Effects 26.5.3x9: it appears where the panel is docked, not over the timeline, and requestOpenExtension on an
 * already-open panel does NOT hand it the keyboard — typing after the shortcut still goes to After Effects. So
 * this mode is picked with the mouse (which works), and the search box and 1-8 need one click on the panel first.
 */
function openInPanel(cs, app) {
  try { cs.requestOpenExtension(PANEL_ID, ''); } catch (_) { /* not in a panel */ }
  const P = require('./ui/pie');
  if (P.isOpen()) P.close();
  const w = (typeof window !== 'undefined' && window.innerWidth) || 360;
  const hgt = (typeof window !== 'undefined' && window.innerHeight) || 620;
  app.openPie(w / 2, hgt / 2);
}

/** Where the global shortcut puts the pie: its own small window (default), or this panel. */
function openFor(cs, app) {
  const where = ((app.services.settings.get().ui.pie || {}).globalTarget) || 'window';
  if (where === 'panel') openInPanel(cs, app); else openQuick(cs, app);
}

/*
 * MOE Panels edition: several small panels may be open at once, and only ONE of them may hold the global shortcut
 * (a second RegisterHotKey of the same keys fails, and the shortcut would open MOE Quick twice). The panels share the
 * data folder, so the holder writes a claim there and renews it; another panel takes over only when the claim is
 * older than CLAIM_MS (its panel was closed). One panel alone behaves exactly as before.
 */
const CLAIM_KEY = 'quick-listener';
const CLAIM_MS = 15000;

/** A claim in the shared data folder that one panel holds at a time. `key` / `ms` default to the shortcut's
    claim; v1.11.1 uses the same mechanism for the one panel that reads the context in the background (ctxShare.js). */
function claimer(services, who, now = () => Date.now(), key = CLAIM_KEY, ms = CLAIM_MS) {
  const token = `${who}:${Math.random().toString(36).slice(2, 10)}`;
  const read = () => { try { return services.store.get(key, null); } catch (_) { return null; } };
  return {
    token,
    /** true when this panel holds (or just took) the shortcut */
    take() {
      const c = read();
      if (c && c.token !== token && now() - c.at < ms) return false;
      try { services.store.set(key, { token, at: now() }); } catch (_) { return true; }
      const back = read();
      return !back || back.token === token;
    },
    release() { const c = read(); if (c && c.token === token) { try { services.store.set(key, null); } catch (_) { /* gone */ } } }
  };
}

function attach(app, cs, deps = {}) {
  const services = app.services;
  if (!cs || !cs.requestOpenExtension) return { stop() {} };
  if (deps.shared) return attachShared(app, cs, deps);
  return attachOne(app, cs, deps);
}

/** v1.2 separate plugins: MOE Quick is its own plugin — without it there is no window to open, so no plugin takes the
    shortcut (a held key that does nothing). CSInterface.getExtensions lists the installed extensions by id. */
function quickInstalled(cs) {
  if (!cs.getExtensions) return true;
  try { const l = cs.getExtensions([QUICK_ID]); return !Array.isArray(l) || l.some((x) => x && x.id === QUICK_ID); } catch (_) { return true; }
}

/** Several panels: the one that holds the claim listens; the others check again every CLAIM_MS / 3. */
function attachShared(app, cs, deps) {
  if (!quickInstalled(cs)) { app.services.logger.info('quick', 'MOE Quick is not installed: no global shortcut'); return { stop() {}, holds: () => false }; }
  const c = claimer(app.services, deps.who || 'panel', deps.now);
  let mine = null;
  const tick = () => {
    if (c.take()) { if (!mine) mine = attachOne(app, cs, deps); }
    else if (mine) { mine.stop(); mine = null; }
  };
  tick();
  const timer = (deps.setInterval || setInterval)(tick, CLAIM_MS / 3);
  const stop = () => { (deps.clearInterval || clearInterval)(timer); if (mine) mine.stop(); mine = null; c.release(); };
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', stop);
  return { stop, holds: () => !!mine };
}

function attachOne(app, cs, deps = {}) {
  const services = app.services;
  let onRequest = () => openQuick(cs, app);
  if (cs.addEventListener) cs.addEventListener(REQUEST, (e) => onRequest(e));
  let hk = { stop() {} };
  const apply = () => {
    hk.stop();
    /* v1.0.2: the default is Ctrl+Shift+Space (the owner, after his own test). Ctrl+Alt+Space was the default and
       RegisterHotKey refused it on his machine with FAIL 1409 - another program already holds it - which is a quiet
       way to ship a shortcut that does nothing. Both are still in the list in Settings. */
    const combo = ((services.settings.get().ui.pie || {}).globalKey) || 'ctrl+shift+space';
    hk = require('../core/platform/hotkeyWin').start({
      combo, spawn: deps.spawn || require('child_process').spawn, platform: deps.platform || process.platform,
      // v1.0.2: bare = no frame, no title bar, no background — only the wheel and its search float over After
      // Effects. The helper does it from outside (the page cannot), so it is a switch here, not a stylesheet.
      bare: ((services.settings.get().ui.pie || {}).bare) !== false,
      // v1.14.1: the shortcut is the user's own act — the panel may read for it for a moment (shell.js gate, intentAt)
      onKey: () => { app.intentAt = Date.now(); openFor(cs, app); },
      // v1.0.2: the helper answers a second or two after the page drew Settings, so the line there ("Listening: …" /
      // "Not listening: …") kept the state it had at render time — it read "Not listening: stopped." while the
      // shortcut was working. The state belongs on screen the moment it changes.
      onState: (st) => { app.quickKey = st; services.logger.info('quick', `global shortcut ${st.on ? `on (${st.label})` : `off: ${st.reason}`}`); if (app.scheduleRender) app.scheduleRender(); }
    });
  };
  apply();
  app.applyQuickKey = apply;
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => hk.stop());
  return { stop: () => { hk.stop(); onRequest = () => {}; } };
}

module.exports = { quickInstalled, claimer, CLAIM_KEY, CLAIM_MS, attach, openQuick, openInPanel, openFor, QUICK_ID, PANEL_ID, REQUEST, SHOW, QUICK_CTX };
