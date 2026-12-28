'use strict';
/**
 * The live update (v1.24.9, docs/features/UPDATES.md - the owner approved it on the proposals page): the panel is replaced
 * while After Effects stays open. A solid cover for the seconds the files change, then the page loads again as the new
 * version, on the page the user was on.
 *
 *   attach(app, env, o) → { quiet(), install(go), watch(), resumed() }
 *
 * Rules:
 *  - never while a tool runs; without a press (trial copies) only when nobody is using the panel.
 *  - every open panel of the product watches its own install.json and loads again once per version, so none keeps old code.
 *  - after it, the panel calls After Effects only when it has the focus (the focus gate): it may be in a text edit.
 */
const { h, ownsFocus } = require('./dom');
const { compare } = require('../../core/updater'), W = require('./host');

const IDLE = 8000, LOOK = 3000, FRESH = 60000;

function cover(version) {
  return h('div', { class: 'live-cover', role: 'status', 'aria-live': 'polite', 'data-key': 'live-cover' },
    h('div', { class: 'live-mark', html: require('./art').logo(52) }), h('b', {}, version ? `Updating to ${version}` : 'Updating'),
    h('span', {}, `${W.app} stays open. Your project is not touched.`), h('i', { 'aria-hidden': 'true' }, h('u', {})));
}

function attach(app, env, { lastInput, pressing }) {
  const { services } = app, { store, updater } = services;
  const KEY = `live-${updater.product}-${env.panel || env.mode || 'main'}`.replace(/[^a-z0-9-]/gi, '-'); // a store name: letters, digits, dashes
  let el = null;
  const busy = () => services.executor.running || (services.host.held || 0) > 0;
  /** Nobody is using this panel now. */
  const quiet = () => {
    const s = app.state.get(), a = document.activeElement;
    if (busy() || pressing() || s.modal || app.paletteOpen || document.querySelector('.overlay') || (app.bridge && app.bridge.on)) return false;
    if (ownsFocus() && a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName || '')) return false;
    return Date.now() - lastInput() > IDLE;
  };
  const until = (ok, ms) => new Promise((done) => { const end = Date.now() + ms; const look = () => (ok() ? done(true) : Date.now() > end ? done(false) : setTimeout(look, 250)); look(); });
  // nothing may start while the files change
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const show = (version) => {
    if (el) return;
    el = document.body.appendChild(cover(version));
    window.addEventListener('keydown', stop, true);
  };
  const hide = () => { if (el) el.remove(); el = null; window.removeEventListener('keydown', stop, true); };
  /** Load the page again as `version`; once per version, so a copy that stays old cannot loop. */
  const reload = (version) => {
    const was = store.get(KEY, null);
    if (was && was.version === version) return false;
    store.set(KEY, { version, view: app.state.get().view, at: Date.now() });
    show(version);
    if (services.platform.system && services.platform.system.forget) services.platform.system.forget(updater.root);
    (app.reloadPage || (() => window.location.reload()))();
    return true;
  };
  const stale = (version) => { if (stale.said === version) return; stale.said = version; app.toast(`${version} is installed. Close and open ${W.app} to use it.`, 8000, 'info'); };
  let timer = null;
  return {
    quiet, reload,
    /** Before the installers run: `auto` waits until the panel is quiet (30 min at most), a press only for a running tool. */
    async ready(auto, version) {
      if (!(await until(auto ? quiet : () => !busy(), auto ? 30 * 60e3 : 60e3))) return false;
      show(version);
      await new Promise((r) => setTimeout(r, 120)); // the cover is on the screen first
      return true;
    },
    done: hide,
    /** Another panel (or the installer) replaced this product: load again as soon as no tool runs here. */
    watch() {
      if (timer || updater.installInfo().kind !== 'installer') return;
      timer = setInterval(() => {
        const v = updater.installedVersion();
        if (!v || compare(v, services.version) <= 0 || busy() || pressing() || app.state.get().update.phase === 'installing') return;
        if (!reload(v)) stale(v);
      }, LOOK);
      if (timer && timer.unref) timer.unref();
    },
    /** For the Tool Check's result (v1.24.11): did this panel really load again while After Effects stayed open, as which version, when? */
    proof() { const r = store.get(KEY, null); return r ? { version: r.version, reached: !!r.used, at: new Date(r.at).toISOString() } : null; },
    /** What the page was doing before it loaded again: { view } or null. Kept as the "once per version" mark. */
    resumed() {
      const r = store.get(KEY, null);
      if (!r || r.used || r.version !== services.version || Date.now() - r.at > FRESH) return null;
      store.set(KEY, Object.assign({}, r, { used: true }));
      return { view: r.view };
    }
  };
}

module.exports = { attach, cover };
