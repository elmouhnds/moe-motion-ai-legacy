'use strict';
/** The pages of MOE Quick for Premiere Pro: the wheel's window, and Quick Home (it holds the shortcut and the link). */
const { h, icon, clear, morph } = require('./dom');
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
  app.applyAppearance = () => { require('./quickSettings').wear(app); };
  app.applyDensity = () => {};
  app.go = (view) => state.set({ view });
  app.boot = () => { app.startUpdates(); };
  app.openPie = (x, y) => pie.open(app, x, y);
  app.copy = (t) => { const a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (_) { /* the text is in the email too */ } a.remove(); };
  app.dialog = () => Promise.resolve(null);
  require('./appUpdates').attach(app, env, { lastInput: () => lastInput, pressing: () => pressing });

  /* ---------- Premiere ---------- */
  services.onLink = (l) => { state.set({ linked: l.linked }); if (l.linked) setTimeout(() => require('./quickSearch').catalogOf(app).get().then(() => app.scheduleRender()).catch(() => {}), 600); };
  /* the link says it when the selection changes; nothing is asked for in the background */
  services.onSel = (ctx) => { if (ctx) state.set({ ctx }); };
  app.reconnect = async () => {
    try { const e = env.cs.getHostEnvironment(); state.set({ hostInfo: { appVersion: String((e && e.appVersion) || '') } }); } catch (_) { /* preview */ }
    try { await services.link.join(); } catch (e) { services.logger.info('link', `no link: ${e.code || e.message}`); }
    state.set({ linked: services.link.linked });
    try { state.set({ ctx: services.link.linked && services.link.sel ? services.link.sel : await RUN.read(app) }); } catch (e) { services.logger.info('quick', `the selection was not read: ${e.message}`); }
  };
  app.refreshContext = async () => { try { state.set({ ctx: await RUN.read(app) }); } catch (_) { /* what is known stays */ } };
  require('../../core/pr/keys').hold(app);
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => services.link.stop());

  /* ---------- Quick Home ---------- */
  const old = (v) => { const m = /^(\d+)\.(\d+)/.exec(v || ''); return !!m && (Number(m[1]) < 25 || (Number(m[1]) === 25 && Number(m[2]) < 6)); };
  function linkRow(s) {
    if (s.linked) return h('div', { class: 'prq-link on', role: 'status', 'data-key': 'prq-link' }, h('i', { 'aria-hidden': 'true' }), h('span', {}, 'Linked: effects and transitions work'));
    if (old(s.hostInfo.appVersion)) return h('div', { class: 'prq-link', role: 'status', 'data-key': 'prq-link' }, h('span', {}, 'Effects and transitions need Premiere Pro 25.6 or newer. Commands and numbers work here.'));
    return h('div', { class: 'prq-link', role: 'status', 'data-key': 'prq-link' }, h('span', {}, h('b', {}, 'One step for effects and transitions'), 'Open Window › UXP Plugins › MOE Quick Link and leave it docked.'),
      h('button', { class: 'btn sm', 'data-key': 'prq-get', title: 'It is not in that menu? This installs it with Creative Cloud', onclick: () => app.installLink() }, 'Not there? Install it'));
  }
  app.installLink = () => {
    const file = require('path').join(services.rootPath, 'link', 'MOE-Quick-Link.ccx');
    try { if (process.platform !== 'win32') throw new Error('Windows only'); require('child_process').spawn('explorer.exe', [file], { detached: true, stdio: 'ignore' }).unref(); app.toast('Creative Cloud installs it. Then open Premiere Pro again', 6000, 'info'); } catch (e) { app.toast(`Open this file: ${file}`, 9000, 'err'); }
  };
  /** The shortcuts MOE Quick presses, and the person's own where they changed one. */
  function keysPage() {
    const own = RUN.keysOf(app);
    const put = (name, text) => {
      const t = text.trim(), k = C.parseKey(t), next = Object.assign({}, own), c = C.commandOf(name);
      if (t && !k) { app.toast(`“${t}” is not a shortcut. Write it like Ctrl+Shift+N`, 4000, 'err'); app.render(); return; }
      if (!t || k.text === c[2]) delete next[name]; else next[name] = k.text;
      services.store.set('pr-keys', next); app.render();
    };
    return h('div', { class: 'prq-keys', 'data-key': 'prq-keys' }, h('p', {}, 'For what Adobe gives plugins no way to do, MOE Quick presses Premiere’s own shortcut. These are Adobe’s defaults: write yours where you changed one.'),
      C.COMMANDS.map((c) => { const i = h('input', { class: 'txt', type: 'text', value: C.keyFor(c[0], own), placeholder: 'None', spellcheck: 'false', 'aria-label': `Shortcut of ${C.base(c[0])}`, 'data-fk': `prk-${c[0]}` });
        i.addEventListener('change', () => put(c[0], i.value)); i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); });
        return h('label', { 'data-key': `prk-${c[0]}` }, h('span', {}, C.base(c[0])), i); }));
  }
  function updateRow(s) {
    const u = s.update, it = (u.items || [])[0]; if (s.view !== 'quick-home' || !it || !/^(available|downloading|scheduled)$/.test(u.phase)) return null;
    return h('div', { class: 'prq-link', role: 'status', 'data-key': 'prq-upd' }, h('span', {}, u.phase === 'scheduled' ? `Version ${it.update.version} installs when you close Premiere Pro` : u.phase === 'downloading' ? `Downloading… ${Math.round((u.progress || 0) * 100)} %` : `Version ${it.update.version} is ready`),
      u.phase === 'available' ? h('button', { class: 'btn primary sm', 'data-key': 'prq-upd-b', onclick: () => app.updateNow() }, 'Update') : null);
  }
  const TITLE = { settings: 'Settings', 'pr-keys': 'Premiere’s shortcuts' };
  function home(s) {
    const page = s.view, body = page === 'settings' ? require('./quickSettings').page(app) : page === 'pr-keys' ? keysPage() : require('./views/quickHome').render(app);
    const el = h('div', { class: 'app prq' },
      h('div', { class: 'prq-h' }, TITLE[page] ? h('button', { class: 'icon-btn', title: 'Back', 'aria-label': 'Back', 'data-key': 'prq-back', onclick: () => app.go('quick-home') }, icon('chevronLeft', 'sm')) : null, h('b', {}, TITLE[page] || 'MOE Quick'), h('span', {}, TITLE[page] ? '' : 'for Premiere Pro')),
      TITLE[page] ? null : linkRow(s), updateRow(s),
      h('div', { class: 'prq-b', 'data-key': `prq-${page}` }, body, TITLE[page] ? null : h('button', { class: 'prq-more', 'data-key': 'prq-keys-b', onclick: () => app.go('pr-keys') }, icon('menu', 'sm'), 'Premiere’s shortcuts')),
      s.toast ? h('div', { class: `toast ${s.toastKind || ''}`, role: 'status', 'data-key': 'toast' }, s.toast) : null);
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('prq')) {
      const a = document.activeElement, fk = a && root.contains(a) && a.getAttribute('data-fk'), was = fk ? [a.value, a.selectionStart, a.selectionEnd] : null;
      const b = root.querySelector('.prq-b'), top = b && b.getAttribute('data-key') === `prq-${page}` ? b.scrollTop : 0;
      morph(root.firstChild, el); const n = root.querySelector('.prq-b'); if (n) n.scrollTop = top;
      const f = fk && [...root.querySelectorAll('[data-fk]')].find((x) => x.getAttribute('data-fk') === fk);
      if (f && f !== a) { f.value = was[0]; require('./dom').focusOwn(f, { preventScroll: true }); try { f.setSelectionRange(was[1], was[2]); } catch (_) { /* no caret */ } }
    } else { clear(root); root.appendChild(el); }
  }
  const quick = require('./quickWindow').attach(app, env, root);
  /* Premiere keeps the page of a closed window alive. What is selected is read behind the wheel each time it opens: without the link nobody says it, and a missed event must not leave the wrong eight. */
  const show = app.showQuick;
  app.showQuick = (o) => {
    const r = show(o);
    if (!app.quickParked && (!o || o.waited)) setTimeout(() => { RUN.read(app).then((ctx) => { if (JSON.stringify(ctx) === JSON.stringify(state.get().ctx)) return; state.set({ ctx }); if (pie.isOpen() && !pie.aiming()) show({ still: true }); }).catch(() => { /* what is known stays */ }); }, 120);
    return r;
  };
  app.render = () => { const s = state.get(); if (env.mode === 'quick') quick(s); else home(s); };
  theme.apply(services.settings.get().ui);
  return app;
}
module.exports = { createApp };
