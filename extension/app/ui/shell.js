'use strict';
/**
 * Panel shell + UI controller. Owns UI state and translates user actions into
 * service calls. All project changes go through services.executor.
 */
const { h, icon, clear, morph, ownsFocus, focusOwn } = require('./dom');
const { createState } = require('./state');
const palette = require('./palette');
const copilot = require('./copilot');
const quickbar = require('./quickbar');
const studio = require('./studio/sections');
const library = require('./studio/library');
const chrome = require('./chrome');
const art = require('./art');
const theme = require('./theme');
const views = {
  motion: require('./views/motion'),
  expressions: require('./views/expressions'),
  tools: require('./views/tools'),
  favorites: require('./views/favorites'),
  history: require('./views/history'),
  settings: require('./views/settings'),
  diagnostics: require('./views/diagnostics'),
  // Compositing lists its tools classically; glass lives in Looks & Glass.
  compositing: { render: (app) => require('./views/motion').renderCategory(app, 'compositing', (t) => !/^glass\./.test(t.id)) },
  text: require('./views/text'),
  brand: require('./views/brand'),
  kits: require('./views/kits'),
  scene: require('./views/scene'),
  reader: require('./views/reader'),
  select: require('./views/select'),
  quick: { render: (app) => quickbar.view(app) },
  deliver: require('./views/deliver'),
  kit: { render: (app) => require('./views/kit').renderToolbox(app) },
  shapes: require('./views/shapes'),
  // v1.6: the Number Counter composer (docs/features/COUNTER.md) — a page every style can open
  counter: require('./views/counter'),
  // v1.12: MOE Quick's own page (the standalone Q pie plugin)
  'quick-home': require('./views/quickHome')
};
// Studio library sections (tiles + inspector).
for (const sec of studio.SECTIONS.filter((x) => x.kind === 'library')) views[sec.id] = { render: (app) => library.render(app, sec) };

const resolveView = (v) => studio.ALIAS[v] || v;
const TOAST_ICON = { ok: 'check', err: 'x', warn: 'pulse', info: 'info' };

function createApp(root, services, env = {}) {
  if (services.settings.get().ui.motionV !== 2) {
    // v0.6.2: "Calm" becomes the default (v0.6.0/0.6.1 saved "full" for everyone).
    const m = services.settings.get().ui.motion;
    services.settings.update({ ui: { motion: !m || m === 'full' ? 'calm' : m, motionV: 2 } });
    theme.apply(services.settings.get().ui);
  }
  // v0.29 / v1.24: the older styles are gone — a panel that still had one opens in Control (told once, below)
  const retiredStyle = require('./layouts').RETIRED.includes(services.settings.get().ui.layout) ? services.settings.get().ui.layout : null;
  if (services.settings.get().ui.layout !== 'control') services.settings.update({ ui: { layout: 'control' } });
  const ui = services.settings.get().ui;
  const app = {
    services,
    env,
    state: createState({
      view: resolveView(ui.workspace || 'home'),
      ctx: null, hostError: null, hostInfo: null,
      running: null, results: {}, args: {}, open: {}, advanced: {},
      expr: { code: '', assist: { mode: 'generate', request: '', result: null } },
      factory: { description: '', draft: null, busy: false, error: null },
      copilot: { open: false, request: '', phase: 'idle', validated: null, progress: {}, run: null, error: null, thread: [], planEntry: null },
      keyStatus: null, toast: null, toastKind: null, problem: null, activity: null, modal: null, update: { phase: 'idle' }, compact: false, wide: false
    })
  };

  let scrollTop = 0;
  let toastTimer = null;

  /* ---------- rendering ---------- */
  app.stats = { renders: 0, ctxReads: 0, ctxMs: 0, deferred: 0 };
  app.render = function render() {
    app.stats.renders++;
    const s = app.state.get();
    const content = root.querySelector('.content');
    if (content) scrollTop = content.scrollTop;
    // Keep focus, caret and uncommitted text of keyed fields across re-renders.
    const active = document.activeElement;
    const fk = active && active.getAttribute && active.getAttribute('data-fk');
    const kept = fk ? { fk, value: active.value, a: active.selectionStart, b: active.selectionEnd } : null;
    // (the uncommitted text is kept either way; only the focus waits for the panel to have it)
    if (env.mode === 'kit') return renderKitPanel(s);
    if (env.mode === 'quick') return renderQuickPanel(s);
    if (env.mode === 'panel') return renderOnePanel(s);
    return renderLayout(s, kept);
  };

  /** One line for the strip: which file/line or what kind of failure. */
  function shortReason(msg) {
    const m = String(msg || '');
    const file = /host\/[\w/]+\.jsx line \S+/.exec(m);
    if (file) return `· ${file[0]}`;
    if (/did not answer|is still working on/.test(m)) return '· AE is busy (render / dialog?)';
    if (/EvalScript error/.test(m)) return '· ExtendScript could not run';
    return m ? `· ${m.slice(0, 60)}${m.length > 60 ? '…' : ''}` : '';
  }

  function contextStrip(s) {
    if (s.hostError) {
      return h('div', { class: 'ctx ctx-err', title: s.hostError },
        h('span', { class: 'dot err' }), h('span', { class: 'comp' }, 'After Effects not connected'),
        h('span', { class: 'ctx-reason' }, shortReason(s.hostError)), h('span', { class: 'spacer' }),
        h('button', { class: 'btn ghost ctx-btn', title: 'Show the full error and copy a report', onclick: () => app.go('diagnostics') }, 'Details'),
        h('button', { class: 'icon-btn', title: 'Reconnect', onclick: () => app.reconnect() }, icon('refresh', 'sm')));
    }
    const c = s.ctx;
    if (!c) return h('div', { class: 'ctx' }, h('span', { class: 'dot' }), 'Reading selection…');
    if (!c.comp) {
      return h('div', { class: 'ctx' }, h('span', { class: 'dot live' }), h('span', { class: 'comp' }, c.project ? 'No active composition' : 'No project open'), h('span', { class: 'spacer' }),
        h('button', { class: 'icon-btn', title: 'Refresh selection', onclick: () => app.refreshContext(true) }, icon('refresh', 'sm')));
    }
    const keys = c.properties.reduce((n, p) => n + p.selectedKeys.length, 0);
    const fps = Math.round(c.comp.frameRate * 1000) / 1000;
    return h('div', { class: 'ctx', title: c.truncated ? 'Large selection: only the first part is read (see Settings › Performance)' : '' },
      h('span', { class: 'dot live' }),
      h('span', { class: 'comp', title: c.comp.name }, c.comp.name),
      h('span', { class: 'chip opt' }, `${fps} fps`),
      h('span', { class: 'sep' }, '·'),
      h('span', { class: 'chip' }, h('b', {}, c.layers.length + (c.truncated ? '+' : '')), ' lyr'),
      h('span', { class: 'chip' }, h('b', {}, c.properties.length), ' prop'),
      h('span', { class: 'chip' }, h('b', {}, keys), ' keys'),
      h('span', { class: 'spacer' }),
      s.last ? h('button', { class: 'ctx-repeat', title: `Repeat “${s.last.label}” on the current selection (F4)`, disabled: !!s.running, onclick: () => app.repeatLast() }, icon('repeat', 'sm'), h('span', { class: 'ctx-repeat-l' }, s.last.label)) : null,
      h('button', { class: 'icon-btn', title: 'Refresh selection', onclick: () => app.refreshContext(true) }, icon('refresh', 'sm')));
  }

  /*
   * Render scheduling: state changes in one tick are coalesced into one render, and nothing
   * re-renders between pointer-down and pointer-up (the press finishes on the same element,
   * so the click always registers). The deferred render runs right after the click.
   */
  let renderQueued = false, pressing = false, pendingAfterPress = false;
  app.scheduleRender = () => {
    if (pressing) { pendingAfterPress = true; app.stats.deferred++; return; }
    if (renderQueued) return;
    renderQueued = true;
    Promise.resolve().then(() => { renderQueued = false; if (pressing) { pendingAfterPress = true; return; } app.render(); });
  };
  app.state.sub(() => app.scheduleRender());
  document.addEventListener('pointerdown', () => { pressing = true; app.lastPressAt = Date.now(); }, true);
  const release = () => { if (!pressing) return; setTimeout(() => { pressing = false; if (pendingAfterPress) { pendingAfterPress = false; app.scheduleRender(); } }, 0); };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', release);

  /* v0.63 (docs/features/PROGRESS.md): a run that takes longer than half a second shows what it is doing — the step's
     name, the step count, the time — and a Stop button (honoured before the next step). Fast runs never flash it. */
  let actTimer = null, actStart = 0, act = null;
  services.executor.on((e) => {
    if (e.type === 'start') {
      actStart = Date.now();
      const t = services.registry.get(e.toolId);
      act = { tool: t ? t.name : e.toolId, label: 'Starting', step: 0, stopping: false };
      clearInterval(actTimer);
      actTimer = setInterval(() => { const ms = Date.now() - actStart; if (act && ms > 500) app.state.set({ activity: Object.assign({}, act, { ms }) }); }, 250);
    } else if (e.type === 'step' && act) { act.label = e.label; act.step = e.step; }
    else if (e.type === 'stopping' && act) { act.stopping = true; app.state.set({ activity: Object.assign({}, act, { ms: Date.now() - actStart }) }); }
    else if (e.type === 'end') { clearInterval(actTimer); act = null; if (app.state.get().activity) app.state.set({ activity: null }); }
  });
  app.activityBar = (s) => {
    const a = s.activity;
    if (!a) return null;
    return h('div', { class: `moe-activity ${a.stopping ? 'stopping' : ''}`, role: 'status', 'aria-live': 'polite', 'data-key': 'activity' },
      h('div', { class: 'act-track', 'aria-hidden': 'true' }, h('div', { class: 'act-run' })),
      h('div', { class: 'act-text' },
        h('span', { class: 'act-tool' }, a.tool),
        h('span', { class: 'act-step' }, a.stopping ? 'Stopping before the next step…' : `${a.label}${a.step ? ` · step ${a.step}` : ''}`)),
      h('span', { class: 'act-time' }, `${(a.ms / 1000).toFixed(1)} s`),
      h('button', { class: 'btn sm act-stop', 'data-key': 'act-stop', disabled: a.stopping, title: 'Stop before the next step — anything already made stays as one Ctrl+Z', onclick: () => services.executor.stop() }, icon('x', 'sm'), a.stopping ? 'Stopping' : 'Stop'));
  };

  /** kind: 'ok' | 'err' | 'warn' | 'info' (optional; adds an icon and colour). */
  app.toast = (msg, ms = 2600, kind = null) => {
    if (env.mode !== 'quick' && require('./problem').absorb(app, msg, kind)) return; // v1.24: the card of a failed run says it
    clearTimeout(toastTimer);
    app.state.set({ toast: msg, toastKind: kind });
    toastTimer = setTimeout(() => app.state.set({ toast: null, toastKind: null }), ms);
  };
  app.applyAppearance = () => theme.apply(services.settings.get().ui);
  /** First paint: splash (optional), then What's New once per version. */
  app.boot = (again) => {
    const ui = services.settings.get().ui;
    app.startUpdates(); // v1.23: every MOE panel looks for an approved release (docs/features/UPDATES.md)
    if (env.mode !== 'quick' && env.mode !== 'kit') setTimeout(() => require('./licenceSheet').start(app, whenFree), 1200);
    if (env.mode === 'panel') return; // MOE Panels: a one-job panel opens straight on its tools
    const next = () => { if (ui.seenVersion !== services.version) { app.state.set({ modal: 'whatsnew' }); services.settings.update({ ui: { seenVersion: services.version } }); } };
    if (ui.splash !== false && !again) document.body.appendChild(chrome.splash(next)); else next();
  };

  /* ---------- navigation ---------- */
  app.go = (view) => {
    view = resolveView(view);
    if (view === 'templates') view = 'cc-design'; // v1.24 (the owner): one Templates page
    /* v1.12 (app/ui/scope.js): a MOE plugin never opens another plugin's page — it says where that page lives. */
    {
      const SC = require('./scope'), P = SC.pluginOf(app);
      if (P && P !== 'quick' && !SC.opens(P, view)) {
        const home = SC.homeOf(view);
        app.toast(home ? `That page is in ${SC.NAMES[home]}` : 'That page is in the full MOE Motion AI panel', 3200, 'info');
        return;
      }
    }
    app.state.set({ view });
    if (studio.NAV.includes(view)) services.settings.update({ ui: { workspace: view } });
    const w = studio.workspaceOf(view);
    if (w) services.settings.update({ ui: { wsLast: Object.assign({}, services.settings.get().ui.wsLast, { [w.id]: view }) } });
    if (view === 'settings') app.loadKeyStatus();
  };
  /** Pie menu (v0.8) at a screen point; hold = 'key' | 'mouse' | null. */
  app.openPie = (x, y, { hold = null } = {}) => require('./pie').open(app, x, y, { hold });
  /** Open a workspace on the section used last there (or its first visible section). */
  app.goWorkspace = (wsId) => {
    const w = studio.WORKSPACES.find((x) => x.id === wsId);
    if (!w) return;
    const ui = services.settings.get().ui;
    const hidden = ui.hiddenSections || [];
    const items = w.items.filter((id) => !hidden.includes(id));
    const last = (ui.wsLast || {})[wsId];
    app.go(items.includes(last) ? last : (items[0] || w.items[0]));
  };
  /** v1.37 (tryOn.js): a full-panel page drawn on another copy of the panel. */
  app.pageBody = Object.assign((a, id) => [views[id] ? views[id].render(a) : null], { has: (id) => !!views[id] });
  if (env.mode !== 'kit' && env.mode !== 'quick') require('./tryOn').bind(app);
  /** Fill a tool's settings (e.g. from an analysis or an AI suggestion) and open it — nothing runs. */
  app.prefillTool = (toolId, args) => {
    const tool = services.registry.get(toolId);
    const { defaults } = require('../../core/schema');
    app.state.set((s) => ({ args: Object.assign({}, s.args, { [toolId]: Object.assign({}, s.args[toolId] || defaults(tool.params || {}), args) }) }));
    app.openTool(tool);
    app.toast(`${tool.name} settings filled — review, then apply`);
  };
  app.toggleTool = (id, open) => app.state.set((s) => ({ open: Object.assign({}, s.open, { [id]: open }) }));
  app.openTool = (tool) => {
    if (/^director\./.test(tool.id)) { app.openDirector(); return; } // v1.47: its page is its window
    let view = studio.sectionOf(tool);
    {
      // v1.12: in MOE MoGraph, Proximity and Bake live under More (mographComposer.moreSection)
      const SC = require('./scope'), P = SC.pluginOf(app);
      if (P === 'mograph' && SC.hasTool(P, tool.id) && view !== 'layout') {
        const MC = require('./studio/mographComposer');
        try { services.store.set(MC.KEY, Object.assign({}, MC.stateOf(app), { mode: 'more' })); } catch (_) { /* the store is optional */ }
        app.state.set((s) => ({ view: 'layout', studio: Object.assign({}, s.studio, { 'layout-more': Object.assign({}, (s.studio || {})['layout-more'], { tab: 'all', filter: 'All' }) }) }));
        return;
      }
      if (P && P !== 'quick' && !SC.opens(P, view)) { app.go(view); return; }
    }
    const sec = studio.byId(view);
    app.state.set((s) => {
      const patch = { view, open: Object.assign({}, s.open, { [tool.id]: true }) };
      if (sec && sec.kind === 'library') {
        const tile = library.scoped(app, sec).tiles.find((t) => t.tool === tool.id);
        const cur = Object.assign({ tab: 'library', filter: 'All', q: '' }, (s.studio || {})[sec.id]);
        // Keep settings filled by the caller (prefill): mark the tile as already filled.
        patch.studio = Object.assign({}, s.studio, { [sec.id]: tile ? Object.assign(cur, { tab: 'library', tile: tile.id, filled: tile.id, filter: 'All' }) : Object.assign(cur, { tab: 'all' }) });
      }
      if (view === 'deliver') patch.deliver = Object.assign({}, s.deliver, { tab: 'tool' });
      return patch;
    });
    setTimeout(() => { const el = root.querySelector(`[data-tool="${tool.id}"]`); if (el) el.scrollIntoView({ block: 'nearest' }); }, 0);
  };

  const toastEl = (s) => (s.problem && !s.toast ? require('./problem').card(app, s) : s.toast ? h('div', { class: `toast ${s.toastKind || ''}`, role: 'status', 'data-key': 'toast' }, s.toastKind ? h('span', { class: 'toast-ic' }, icon(TOAST_ICON[s.toastKind] || 'info', 'sm')) : null, h('span', {}, s.toast)) : null);
  /* v1.22 (the owner's screenshot: a message over the Mix's chips and Apply): where a page has a bar at the bottom, a
     message stands on top of that bar — whatever its height — never over it. */
  const bottomDock = (s, bottom) => h('div', { class: 'bot-dock', 'data-key': 'bot-dock' }, toastEl(s), bottom);

  /* v1.24: on a narrow panel the tabs scroll sideways — opening a page brings its tab into sight (once, then it is yours). */
  let shownTab = null;
  const showTab = () => {
    const on = root.querySelector('.op-cc-tabs .cc-tab.on'), key = on && on.getAttribute('data-key') + (on.textContent || '');
    if (!on || key === shownTab) return;
    shownTab = key;
    const nav = on.parentNode;
    if (on.offsetLeft < nav.scrollLeft || on.offsetLeft + on.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  };

  /* The full panel (app/ui/layouts.js): Control around the views. */
  function renderLayout(s, kept) {
    const L = require('./layouts');
    const body = (id) => [views[id] ? views[id].render(app) : h('div', { class: 'empty' }, 'This page moved — open it from Home or search (Ctrl+K)')];
    const p = L.build(app, s, body);
    const dock = !!p.bottom;
    const appEl = h('div', { class: `app layout-${L.STYLE} ${s.kitBand || ''} ${s.compact ? 'compact' : ''} ${s.wide ? 'wide' : ''} ${s.studioWide ? 'roomy' : ''} ${s.tilesCompact ? 'tiles-compact' : ''} ${(studio.byId(s.view) || {}).kind === 'library' || s.view === 'text' ? 'has-actbar' : ''} fab-${app.services.store.get('assistant-side', 'right') === 'left' ? 'left' : 'right'}` },
      p.side || null, // v0.25: a layout's own sidebar (MOE)
      h('div', { class: 'main' },
        p.header,
        p.hideCtx ? null : contextStrip(s), // v0.71: Control's home shows the comp in its own head
        p.top,
        require('./retune').strip(app, s), // v0.79: tune what just ran — numbers, variations
        require('./kitRun').focusStrip(app, s), // v0.76: the kit you are working in — its next step, on every style's Home
        h('div', { class: 'content' }, p.content),
        dock ? bottomDock(s, p.bottom) : p.bottom || null,
        require('./assistant').render(app)),
      p.overlay || null,
      quickbar.popover(app),
      quickbar.restPopover(app),
      app.activityBar(s), dock ? null : toastEl(s),
      s.modal ? chrome.sheet(app, s.modal) : null);
    const content = root.querySelector('.content');
    const top = content ? content.scrollTop : 0;
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('app')) morph(root.firstChild, appEl);
    else { clear(root); root.appendChild(appEl); }
    // Calm / reduced motion: illustrations hold still (SMIL paused) — fewer repaints inside AE.
    if (theme.stillArt()) root.querySelectorAll('svg.moe-art').forEach((el) => { if (el.pauseAnimations && !el.__paused) { el.pauseAnimations(); el.__paused = true; } });
    else root.querySelectorAll('svg.moe-art').forEach((el) => { if (el.__paused) { el.unpauseAnimations(); el.__paused = false; } });
    const c2 = root.querySelector('.content');
    if (c2 && content) c2.scrollTop = top;
    showTab();
    if (!app._densityPending) { app._densityPending = true; setTimeout(() => { app._densityPending = false; app.applyDensity(); }, 0); }
    // v1.14.1: give a field its focus back only while this panel HAS the focus — a render while After Effects has it
    // (another panel's context arriving, a toast) must never pull the keyboard out of After Effects' own text edit
    if (kept && ownsFocus()) { const el = root.querySelector(`[data-fk="${kept.fk}"]`); if (el) { el.value = kept.value; el.focus(); try { el.setSelectionRange(kept.a, kept.b); } catch (e) { /* not a text field */ } } }
  }

  /* Second dockable panel (Window › Extensions › MOE Motion Kit): only the kit, like Motion 4 docked
     next to the timeline. Same tools, same history, same settings file as the main panel. */
  function renderKitPanel(s) {
    const appEl = h('div', { class: `app kit-panel ${s.kitBand || ''}` },
      h('div', { class: 'main' },
        h('div', { class: 'hdr' },
          h('span', { class: 'brand-mark', html: art.logo(18) }),
          h('div', { class: 'title' }, 'Motion Kit'),
          h('span', { class: 'spacer' }),
          h('button', { class: 'icon-btn', title: 'Search tools (Ctrl+K)', 'aria-label': 'Search tools', onclick: () => palette.open(app) }, icon('search', 'sm'))),
        contextStrip(s),
        h('div', { class: 'content' }, require('./views/kit').render(app))),
      quickbar.popover(app),
      quickbar.restPopover(app),
      app.activityBar(s), toastEl(s));
    const content = root.querySelector('.content');
    const top = content ? content.scrollTop : 0;
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('app')) morph(root.firstChild, appEl);
    else { clear(root); root.appendChild(appEl); }
    const c2 = root.querySelector('.content');
    if (c2) c2.scrollTop = top;
    if (!app._densityPending) { app._densityPending = true; setTimeout(() => { app._densityPending = false; app.applyDensity(); }, 0); }
  }

  /* MOE plugins (docs/features/PANELS_EDITION.md): one job per plugin, drawn in the Control style (v1.2, the owner) —
     its Control pages and library pages as tabs, the full panel's own page renderers, toasts and dialogs. No sidebar,
     no Home, no splash. */
  function renderOnePanel(s) {
    const PN = require('./panels'), P = PN.PANELS[env.panel] || PN.PANELS.animate;
    const view = s.view && (views[s.view] || PN.isOwn(s.view)) ? s.view : PN.startPage(env.panel);
    const body = (id) => [views[id] ? views[id].render(app) : h('div', { class: 'empty' }, 'Open it from search (Ctrl+K)')];
    const p = require('./layoutPanel').build(app, s, env.panel, view, body);
    const dock = !!p.bottom;
    const appEl = h('div', { class: `app one-panel layout-control panel-${env.panel} ${s.kitBand || ''} ${s.compact ? 'compact' : ''} ${s.studioWide ? 'roomy' : ''} ${(studio.byId(view) || {}).kind === 'library' || view === 'text' ? 'has-actbar' : ''}` },
      h('div', { class: 'main' },
        h('div', { class: 'hdr lay-hdr op-hdr' },
          h('button', { class: 'lay-logo', title: `${P.label} — About`, 'aria-label': 'About', onclick: () => app.state.set({ modal: 'about' }), html: art.logo(18) }),
          h('div', { class: 'title' }, P.label),
          h('span', { class: 'spacer' }),
          h('button', { class: 'icon-btn', 'data-key': 'op-search', title: 'Search tools, presets and After Effects (Ctrl+K)', 'aria-label': 'Search', onclick: () => require('./palette').open(app) }, icon('search', 'sm')),
          h('button', { class: 'icon-btn', 'data-key': 'op-history', title: 'History (undo MOE changes)', 'aria-label': 'History', 'aria-pressed': String(view === 'history'), onclick: () => app.go('history') }, icon('history', 'sm')),
          h('button', { class: `icon-btn ${s.update.phase === 'available' ? 'has-dot' : ''}`, 'data-key': 'op-settings', title: s.update.phase === 'available' ? 'Settings — an update is ready' : 'Settings', 'aria-label': 'Settings', onclick: () => app.go('settings') }, icon('gear', 'sm'))),
        p.hideCtx ? null : contextStrip(s),
        p.top,
        require('./retune').strip(app, s),
        h('div', { class: 'content' }, p.content),
        dock ? bottomDock(s, p.bottom) : null),
      quickbar.popover(app),
      app.activityBar(s), dock ? null : toastEl(s),
      s.modal ? chrome.sheet(app, s.modal) : null);
    const content = root.querySelector('.content');
    const top = content ? content.scrollTop : 0;
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('app')) morph(root.firstChild, appEl);
    else { clear(root); root.appendChild(appEl); }
    const c2 = root.querySelector('.content');
    if (c2 && content && view === s.view) c2.scrollTop = top;
    showTab();
    if (!app._densityPending) { app._densityPending = true; setTimeout(() => { app._densityPending = false; app.applyDensity(); }, 0); }
  }

  /* v1.0 MOE Quick (docs/features/QUICK_APPLY.md): a floating window over After Effects that is only the pie and its
     search. It opens with the pie in the middle; running something or cancelling closes the window. */
  /** v1.26 the answer, where the wheel was: what ran, on what, and that Ctrl+Z takes it back - or what stopped it. */
  function doneCard(s) {
    const p = app.quickPicked || {}, name = p.name || 'MOE Quick', plain = !p.name, bad = !!s.toastKind && s.toastKind !== 'ok';
    const n = /(\d+) layer(?:s|\(s\))?\b/.exec(String(s.toast)), on = p.on || (n && !bad ? `on ${n[1]} layer${n[1] === '1' ? '' : 's'}` : '');
    const why = String(s.toast).indexOf(`${name}: `) === 0 ? String(s.toast).slice(name.length + 2) : String(s.toast);
    return h('div', { class: `qk-done ${bad ? 'bad' : ''}`, role: 'status' }, h('span', { class: 'qk-ic' }, icon(bad ? 'info' : 'check')),
      h('span', { class: 'qk-t' }, h('b', {}, name), h('span', {}, bad || plain ? why : [on, on && p.undo ? ' · ' : '', p.undo ? [h('kbd', {}, 'Ctrl Z'), ' undoes it'] : on ? '' : 'Done'])));
  }
  function renderQuickPanel(s) {
    const appEl = h('div', { class: 'app app-quick' }, s.toast && !require('./pie').isOpen() ? doneCard(s) : null);
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('app')) morph(root.firstChild, appEl);
    else { clear(root); root.appendChild(appEl); }
    /* v1.0.2: the window is the shape of what is drawn, and a toast after a run is drawn — so the window becomes
       the toast, and goes back to nothing when it does. */
    if (app.quickShape) requestAnimationFrame(app.quickShape);
  }
  // v1.0.2: this paints at once and waits for nothing. The selection is handed over by the panel that opened the
  // window (quickLauncher's QUICK_CTX), and main.js redraws the pie if the host later disagrees — reading the comp
  // here first is what kept the window grey.
  app.showQuick = () => {
    // the window closes when what was picked has FINISHED (closing it would stop its run) — at once after a cancel
    const pie = require('./pie');
    const close = () => {
      const started = Date.now();
      /* v1.0.2: the window is SHAPED like what this page draws (core/platform/shapeWin.js), and the pie has just
         been taken out of the page — so the window must stop being the pie NOW, or the chips stay behind as empty
         black silhouettes over After Effects until it closes (the owner saw that twice). The measuring is in
         main.js; a timeout of 0 is only so a redraw, which opens the next pie in this same breath, is measured
         with that pie in the page instead of between the two. */
      if (app.quickShape) setTimeout(app.quickShape, 0);
      const tick = () => {
        // v1.0.2: a pie is open again — this close came from REPLACING the pie (the selection arrived and it was
        // redrawn), not from the user leaving. Without this the window shut itself about a second after it opened.
        if (pie.isOpen()) return;
        if ((services.executor.running || Date.now() - started < 400) && Date.now() - started < 600000) { setTimeout(tick, 250); return; }
        // v1.26: long enough to read the answer - longer when something stopped it
        // (something was picked and no answer yet: wait for it a little, and start again if it begins in that time)
        const st = app.state.get(), stay = !st.toast ? (app.quickPicked ? 900 : 0) : st.toastKind && st.toastKind !== 'ok' ? 3200 : 1500;
        setTimeout(() => { if (pie.isOpen()) return; if (!st.toast && (services.executor.running || app.state.get().toast)) { tick(); return; } try { if (env.cs && env.cs.closeExtension) env.cs.closeExtension(); } catch (_) { /* preview */ } }, stay);
      };
      tick();
    };
    pie.open(app, 0, 0, { standalone: true, onClose: close, onShape: app.quickShape || null });
  };

  /* ---------- host / context ---------- */
  let ctxInFlight = null;
  let lastCtxAt = 0;
  let lastProject = null;
  /* v1.11.1 (ctxShare.js): a read that is not forced is a background read — QUIET, so the host reads nothing while a
     Type tool is active and answers { typing: true }. Such an answer keeps what the panel shows: no new context, no
     relink, no client switch. Forced reads (a click on Refresh, after a run) read everything. */
  const share = require('./ctxShare').create(services, 'panel');
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => share.release());
  let typingAt = 0, changedAt = Date.now();
  app.ctxShare = share;
  let ctxInFlightForced = false;
  app.refreshContext = async (force) => {
    // v1.19.1: a forced read never waits behind a quiet one and stops there — a quiet answer can be `typing` (the
    // Type tool is still active in After Effects) and keep the old selection; the user's own read must really read.
    if (ctxInFlight) return force && !ctxInFlightForced ? ctxInFlight.then(() => app.refreshContext(true)) : ctxInFlight;
    if (!force && Date.now() - lastCtxAt < 400) return null;
    if (services.executor.running) return null;
    ctxInFlightForced = !!force;
    ctxInFlight = (async () => {
      try {
        const t0 = Date.now();
        const ctx = await services.executor.readContext({ quiet: !force });
        app.stats.ctxReads++; app.stats.ctxMs = Date.now() - t0;
        lastCtxAt = Date.now();
        if (ctx && ctx.typing) {
          typingAt = lastCtxAt; app.stats.ctxTyping = (app.stats.ctxTyping || 0) + 1;
          if (app.state.get().hostError) app.state.set({ hostError: null });
          return;
        }
        const prevCtx = app.state.get().ctx, prev = JSON.stringify(prevCtx);
        if (JSON.stringify(ctx) !== prev) { changedAt = lastCtxAt; share.publish(ctx); }
        if (JSON.stringify(ctx) !== prev || app.state.get().hostError) app.state.set({ ctx, hostError: null });
        // v0.99.7: tile previews draw on the comp the user actually has open, not a hard-coded 16:9 frame, so a
        // template tile shows what it will really build in a 9:16 or square comp (features/design/fit.js).
        try { require('./studio/thumbs').setFrame(ctx && ctx.comp); if (ctx && ctx.comp) require('./numberWords').setRate(ctx.comp.frameRate); } catch (eF) { /* previews keep the last frame */ }
        // v0.62 (LINKS.md): a renamed layer that MOE expressions read is relinked at once (one undo step, a toast)
        require('./linkwatch').watch(app, prevCtx, ctx).catch((e) => services.logger.warn('ui', 'relink failed', { message: e.message }));
        // v0.28: each AE project remembers its client — switching projects switches the client too
        const sync = require('./workflow').syncProject(services.store, ctx, services.brands, lastProject);
        if (sync.switched) app.toast(`${sync.project} → client ${sync.switched.name}`, 3200, 'ok');
        lastProject = sync.project || lastProject;
        // v1.35: Entry's bar says "Applied" only while After Effects agrees (one read, only when this selection has a record)
        // v1.37: the bar of the other pages the same way (pageBar.js; one read for all of them)
        if (force || JSON.stringify(ctx) !== prev) require('./entryBar').confirm(app).then(() => require('./pageBar').confirm(app)).catch((e) => services.logger.warn('ui', 'the check of what is applied failed', { message: e.message }));
      } catch (e) {
        if (e.code === 'AWAY') return; // v1.14.1: After Effects has the focus — the panel reads when you are back in it
        services.logger.warn('ui', 'context read failed', { code: e.code, message: e.message });
        if (app.state.get().hostError !== e.message) app.state.set({ hostError: e.message });
      } finally { ctxInFlight = null; ctxInFlightForced = false; }
    })();
    return ctxInFlight;
  };
  /** v1.11.1: take a context another MOE panel read (ctxShare.pick) — no host call, so no relink and no client
      switch here; the panel that read it did those. */
  app.adoptContext = (ctx) => {
    if (!ctx || services.executor.running) return;
    const st = app.state.get();
    if (JSON.stringify(ctx) === JSON.stringify(st.ctx)) return;
    changedAt = Date.now();
    app.state.set({ ctx });
    try { require('./studio/thumbs').setFrame(ctx && ctx.comp); if (ctx && ctx.comp) require('./numberWords').setRate(ctx.comp.frameRate); } catch (eF) { /* previews keep the last frame */ }
  };
  /* Connect to the ExtendScript side. At start-up AE can still be busy, so a failed attempt is
     retried a few times (2 s, 5 s, 10 s, 20 s); the strip shows the reason meanwhile. */
  let retryTimer = null, retries = 0;
  app.reconnect = async (auto = false) => {
    clearTimeout(retryTimer);
    if (!auto) retries = 0;
    app._connecting = true; // v1.14.1: connecting (at start-up, or on the user's focus) passes the gate
    try {
      await services.host.init();
      const info = await services.host.call('host.ping', {});
      retries = 0;
      app.state.set({ hostInfo: info, hostError: null });
      await app.refreshContext(true);
    } catch (e) {
      services.logger.error('host', 'connect failed', { code: e.code, message: e.message, attempt: retries + 1 });
      app.state.set({ hostError: e.message });
      const delays = [2000, 5000, 10000, 20000];
      // v1.14.1: a retry is a host call too — it waits until the user is in the panel (the focus retries at once)
      if (retries < delays.length) retryTimer = setTimeout(() => { if (ownsFocus()) app.reconnect(true); else app._reconnectOnFocus = true; }, delays[retries++]);
    } finally { app._connecting = false; }
  };

  /* ---------- dialogs ---------- */
  app.dialog = ({ title, body, input, okLabel = 'OK', danger }) => new Promise((resolve) => {
    const field = input !== undefined ? h('input', { class: 'txt', value: input, spellcheck: 'false' }) : null;
    const done = (v) => { overlay.remove(); resolve(v); };
    const overlay = h('div', { class: 'overlay', onmousedown: (e) => { if (e.target === overlay) done(null); } },
      h('div', { class: 'palette', style: { padding: '12px' } },
        h('div', { class: 'tn', style: { fontWeight: 600, marginBottom: '6px' } }, title),
        body ? (Array.isArray(body) ? h('ul', { class: 'preview-list' }, body.map((b) => h('li', {}, b))) : h('div', { class: 'why' }, body)) : null,
        field ? h('div', { style: { marginTop: '8px' } }, field) : null,
        h('div', { class: 'actions' },
          h('button', { class: `btn primary ${danger ? 'danger' : ''}`, onclick: () => done(field ? field.value : true) }, okLabel),
          h('button', { class: 'btn ghost', onclick: () => done(null) }, 'Cancel'))));
    overlay.addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); if (e.key === 'Enter') done(field ? field.value : true); });
    document.body.appendChild(overlay);
    focusOwn(field || overlay.querySelector('.btn.primary')); // v1.14.1: never out of After Effects' own text edit
  });

  /* ---------- running tools ---------- */
  /** Tools whose last successful run can be repeated (F4): anything that changes the comp. */
  const repeatable = (tool) => tool && (tool.permissions || []).some((p) => p !== 'read') && !(tool.ai === null && tool.destructive);
  require('./kitRun').bind(app); // v0.78: recipes of your own resolve as refs (Quick Bar, pie, Ctrl+K)
  require('./problem').watch(app);
  services.reach = (toolId) => require('./scope').refuses(app, toolId); // v1.25: MOE Quick runs what is installed
  app.runTool = async (toolId, args, { resultKey, label, at } = {}) => {
    const key = resultKey || toolId;
    app.lastStart = { toolId, at: Date.now() }; // v0.44: what the user just started (gridPanel's one-time scroll)
    const selBefore = ((app.state.get().ctx || {}).layers || []).map((l) => l.id);
    app.state.set({ running: toolId, problem: null });
    try {
      let r = await services.executor.run(toolId, args, { origin: 'user', at });
      if (r.stage === 'licence' && env.mode === 'kit') app.toast(r.errors[0], 5000, 'warn'); // no windows in the docked kit
      if (r.stage === 'licence' && env.mode !== 'quick' && env.mode !== 'kit') { require('./licenceSheet').open(app); return r; }
      if (r.status === 'needs-approval') {
        app.state.set({ running: null });
        const ok = await app.dialog({ title: r.preview.summary, body: [...r.preview.items.slice(0, 8), ...r.reasons], okLabel: 'Apply' });
        if (!ok) return r;
        app.state.set({ running: toolId });
        r = await services.executor.run(toolId, args, { origin: 'user', approved: true, at });
      }
      app.state.set((s) => ({ results: Object.assign({}, s.results, { [key]: r }) }));
      if ((r.status === 'success' || r.status === 'partial') && repeatable(services.registry.get(toolId))) {
        app.state.set({ last: { toolId, args: JSON.parse(JSON.stringify(args || {})), label: label || services.registry.get(toolId).name, at: Date.now() } });
      }
      if (env.mode !== 'quick') require('./problem').after(app, toolId, args, label, r); // v1.24: Send the problem (docs/features/SEND_PROBLEM.md)
      require('./retune').remember(app, toolId, args, label, r, selBefore); // v0.79: the numbers stay within reach after a run
      if (r.status === 'success' && r.summary && r.checkpointId) app.toast(r.summary, 2600, 'ok');
      if (r.status === 'stopped') app.toast(r.summary, 5200, 'warn'); // v0.63: says what is left and how to remove it
      return r;
    } finally {
      app.state.set({ running: null });
      app.refreshContext(true);
    }
  };
  /** Repeat the last successful change on whatever is selected now (F4 / the ↻ chip). */
  app.repeatLast = async () => {
    const last = app.state.get().last;
    if (!last || app.state.get().running) return null;
    await app.refreshContext(true);
    const r = await app.runTool(last.toolId, last.args, { label: last.label });
    if (r) {
      const ok = r.status === 'success' || r.status === 'partial';
      app.toast(ok ? `${last.label} — ${r.summary || 'done'}` : `${last.label}: ${(r.errors || r.reasons || [r.status]).join(' · ')}`, ok ? 2600 : 5000, ok ? 'ok' : (r.status === 'blocked' ? 'warn' : 'err'));
    }
    return r;
  };
  app.clearResult = (key) => app.state.set((s) => { const results = Object.assign({}, s.results); delete results[key]; return { results }; });
  app.restore = async (checkpointId, key) => {
    const r = await services.executor.restore(checkpointId);
    if (r.ok) { app.toast('Restored previous state'); if (key) app.clearResult(key); } else app.toast(`Restore failed: ${r.errors.join(' · ')}`, 5000);
    app.render();
    app.refreshContext(true);
  };
  app.savePreset = async (tool, args) => {
    const name = await app.dialog({ title: `Save ${tool.name} preset`, input: `My ${tool.name}`, okLabel: 'Save' });
    if (!name) return;
    services.presets.save(tool.id, name.slice(0, 40), args);
    app.render();
  };
  app.saveSnippet = async (code) => {
    const name = await app.dialog({ title: 'Save expression preset', input: 'My expression', okLabel: 'Save' });
    if (!name) return;
    services.store.update('snippets', [], (all) => [...all, { id: `snip_${Date.now().toString(36)}`, label: name.slice(0, 40), code, user: true }]);
    app.render();
  };

  /* ---------- expressions assistant ---------- */
  app.askExpression = async () => {
    const ex = app.state.get().expr;
    const r = await app.runTool('expressions.assist', { mode: ex.assist.mode, request: ex.assist.request || '' }, { resultKey: 'assist' });
    app.state.set((s) => ({ expr: Object.assign({}, s.expr, { assist: Object.assign({}, s.expr.assist, { result: r }) }) }));
  };

  /* v0.26: brand actions (Apply brand, Brand ease) use the client you work for */
  require('./actions').setBrandSource(() => { try { return require('../../features/brand/kit').activeBrand(services.store, services.brands); } catch (e) { return null; } });

  /* ---------- fonts (cached once per session) ---------- */
  let fontsPromise = null;
  app.fonts = () => {
    if (!fontsPromise) fontsPromise = services.host.call('fonts.list', {}).then((r) => r.fonts).catch((e) => { fontsPromise = null; throw e; });
    return fontsPromise;
  };

  /* ---------- copilot ---------- */
  const setC = (patch) => app.state.set((s) => ({ copilot: Object.assign({}, s.copilot, patch) }));
  app.openCopilot = () => setC({ open: true, director: false });
  app.closeCopilot = () => setC({ open: false, director: false });
  app.toggleAssistant = () => setC({ open: !app.state.get().copilot.open, director: false });
  app.openDirector = () => require('./director').open(app); // v1.47 (docs/features/DIRECTOR.md)
  /* v0.28 assistant: ask a question and/or describe a change. Claude answers and plans; without a key
     (or offline) the assistant matches your words to tools locally. Plans still need your approval. */
  let turnN = 0;
  app.askAssistant = async (text) => {
    const t = String(text || '').trim();
    if (!t || app.state.get().copilot.phase === 'thinking') return;
    const W = require('./workflow');
    const c0 = app.state.get().copilot;
    const thread = c0.thread.concat([{ id: `t${++turnN}`, role: 'user', text: t }]);
    setC({ thread, request: '', phase: 'thinking', error: null });
    const say = (entry, patch) => setC(Object.assign({ thread: app.state.get().copilot.thread.concat([Object.assign({ id: `t${++turnN}`, role: 'assistant' }, entry)]), phase: 'idle' }, patch || {}));
    try {
      await app.refreshContext(true);
      const ctx = app.state.get().ctx;
      const history = thread.slice(0, -1).map((e) => ({ role: e.role, text: e.text || e.summary || '' }));
      const res = await services.assistant.ask(t, ctx, history, W.formatOf(ctx && ctx.comp));
      const validated = res.steps && res.steps.length ? await services.assistant.validate(res, ctx) : null;
      const id = `t${turnN + 1}`;
      say({ text: res.answer || (validated ? '' : res.clarification || 'No answer came back.'), clarification: validated ? res.clarification : '', summary: validated ? validated.summary : '', plan: !!validated },
        validated ? { validated, planEntry: id, phase: 'review', progress: {}, run: null } : null);
    } catch (e) {
      const offline = ['AI_NO_KEY', 'AI_DISABLED', 'AI_NETWORK', 'AI_BUDGET'].includes(e.code);
      say({ kind: 'local', keywords: W.keywordsOf(t), code: e.code || 'ERR',
        text: offline ? (e.code === 'AI_NO_KEY' ? 'Working offline (no Claude key) — here is what I found in MOE:' : `${e.message} Here is what I found in MOE:`) : `Claude could not answer (${e.message}). Here is what I found in MOE:` });
    }
  };
  app.clearAssistant = () => setC({ thread: [], validated: null, planEntry: null, phase: 'idle', progress: {}, run: null, error: null });
  app.planCopilot = async () => {
    const req = (app.state.get().copilot.request || '').trim();
    if (!req) return;
    setC({ phase: 'planning', error: null, validated: null, progress: {}, run: null });
    try {
      await app.refreshContext(true);
      const ctx = app.state.get().ctx;
      const plan = await services.copilot.plan(req, ctx);
      const validated = await services.copilot.validate(plan, ctx);
      setC({ phase: validated.steps.length ? 'review' : 'idle', validated });
    } catch (e) {
      setC({ phase: 'idle', error: e.message });
    }
  };
  app.approvePlan = async () => {
    const v = app.state.get().copilot.validated;
    setC({ phase: 'running', progress: {} });
    app.state.set({ running: 'copilot' });
    const run = await services.copilot.run(v, ({ step, state, result }) => {
      setC({ progress: Object.assign({}, app.state.get().copilot.progress, { [step.index]: { state, result } }) });
    });
    app.state.set({ running: null });
    setC({ phase: 'done', run });
    app.refreshContext(true);
  };
  app.rollbackPlan = async () => {
    const run = app.state.get().copilot.run;
    const rb = await services.copilot.rollback(run.results);
    app.toast(rb.ok ? `Rolled back ${rb.restored} step(s)` : 'Some steps could not be rolled back — see History', 4000);
    setC({ phase: 'idle', validated: null, run: null, progress: {} });
    app.refreshContext(true);
  };
  app.savePlanAsRecipe = async () => {
    const v = app.state.get().copilot.validated;
    const name = await app.dialog({ title: 'Save as reusable tool', body: 'Runs again without Claude, on whatever you select.', input: v.summary.slice(0, 60), okLabel: 'Save' });
    if (!name) return;
    const r = services.recipes.fromPlan(v, name);
    app.toast(r.ok ? 'Saved to Tools' : r.errors.join(' · '));
  };

  /* ---------- tool factory ---------- */
  const setF = (patch) => app.state.set((s) => ({ factory: Object.assign({}, s.factory, patch) }));
  app.draftRecipe = async () => {
    const d = (app.state.get().factory.description || '').trim();
    if (!d) return setF({ error: 'Describe the tool you want first.' });
    setF({ busy: true, error: null, draft: null });
    try { setF({ busy: false, draft: await services.factory.draft(d) }); } catch (e) { setF({ busy: false, error: e.message }); }
  };
  app.saveDraft = () => {
    const r = services.recipes.save(app.state.get().factory.draft.recipe);
    if (r.ok) { setF({ draft: null, description: '' }); app.toast('Tool saved'); } else setF({ error: r.errors.join(' · ') });
  };
  app.preflightRecipe = async (recipe, values) => {
    const pf = await services.recipes.preflight(recipe, values);
    const message = pf.ok ? `Ready: ${pf.steps[0].preview ? pf.steps[0].preview.summary : 'all steps valid'}` : (pf.errors || pf.steps.flatMap((s) => s.errors)).join(' · ');
    app.state.set((s) => ({ results: Object.assign({}, s.results, { [recipe.id]: { ok: pf.ok, message } }) }));
  };
  app.runRecipe = async (recipe, values) => {
    app.state.set({ running: recipe.id });
    try {
      const r = await services.recipes.run(recipe, values);
      const message = r.ok ? `Done — ${r.results.length} step(s) verified` : (r.errors || r.results.filter((x) => !x.result.ok).flatMap((x) => x.result.errors || [x.result.summary])).join(' · ');
      app.state.set((s) => ({ results: Object.assign({}, s.results, { [recipe.id]: { ok: r.ok, message } }) }));
    } finally {
      app.state.set({ running: null });
      app.refreshContext(true);
    }
  };

  /* ---------- settings ---------- */
  app.loadKeyStatus = async () => app.state.set({ keyStatus: await services.platform.secrets.status() });
  app.saveKey = async (key) => {
    const k = String(key || '').trim();
    if (!k) return app.toast('Paste a key first');
    if (!/^sk-ant-/.test(k)) return app.toast('That does not look like a Claude API key (sk-ant-…)');
    try { await services.platform.secrets.setApiKey(k); app.toast('API key saved'); } catch (e) { app.toast(`Could not save key: ${e.message}`, 5000); }
    app.loadKeyStatus();
  };
  app.clearKey = async () => {
    if (!(await app.dialog({ title: 'Remove the saved API key?', okLabel: 'Remove', danger: true }))) return;
    await services.platform.secrets.clear();
    app.loadKeyStatus();
  };
  /** My Presets pack: saved next to the settings (data folder) and copied to the clipboard. */
  /* ---------- updates (docs/features/UPDATES.md) ---------- */
  const setU = (patch) => app.state.set((s) => ({ update: Object.assign({}, s.update, patch) }));
  const bornAt = Date.now();
  let checking = null;
  /**
   * manual = "Check now" in Settings. Quiet otherwise: no message when there is nothing, offline or no server; when a
   * release is there the offer opens by itself once (never over another window or a running tool, never taking the
   * keyboard), and Settings shows a dot until it is installed.
   */
  app.checkUpdates = (manual = true) => {
    if (checking) return checking;
    const ph = app.state.get().update.phase;
    if (ph === 'downloading' || ph === 'installing') return Promise.resolve(null);
    // v1.24.8: an update that waits for After Effects to close must not hide a newer one. It used to stop the looking, so a
    // panel left open installed the old one and was always one version behind
    const ready = ph === 'scheduled';
    checking = (async () => {
      if (manual && !ready) setU({ phase: 'checking', error: null });
      const r = await services.updater.checkAll();
      services.settings.update({ updates: { lastCheck: new Date().toISOString() } });
      if (ready && (!r.items.length || services.updater.waiting(r.items, bornAt - 30 * 60e3))) { // nothing newer than what waits
        if (manual) app.toast(r.ok ? 'Nothing newer. The update that is ready installs when you close After Effects.' : r.error, 5000, r.ok ? 'ok' : 'err');
        return r;
      }
      if (r.items.length) {
        const waiting = services.updater.waiting(r.items, bornAt - 30 * 60e3);
        setU({ phase: waiting ? 'scheduled' : 'available', items: r.items, error: null });
        if (!waiting && services.updater.trial) await trialUpdate(r.items, manual);
        else if (!waiting && !manual) offerWhenFree(r.items);
      } else if (!r.ok) setU({ phase: manual ? (r.none ? 'none' : 'error') : 'idle', error: r.error, items: [] });
      else setU({ phase: 'current', items: [], error: null });
      return r;
    })().finally(() => { checking = null; });
    return checking;
  };
  /** v1.24.2: a computer on trial versions asked for this once - no press: download, verify, install (v1.24.9: at once, when nobody is at the panel). */
  async function trialUpdate(items, manual) {
    if (!manual && !services.updater.mayPrompt(items)) return; // another MOE panel is already on it
    services.updater.shown(items);
    const r = await app.updateNow({ auto: !manual });
    if (r && r.ok && r.waiting.length) app.toast(`Trial ${items[0].update.version} is ready. It installs when you close After Effects.`, 8000, 'ok');
    else if (r && !r.ok) app.toast(`Trial ${items[0].update.version} did not arrive: ${r.error}. It tries again in 15 minutes.`, 12000, 'error'); // v1.24.10: never silent
  }
  /** Run fn when nothing else is on the screen; look again shortly when something is. */
  function whenFree(fn, tries = 0) {
    const s = app.state.get();
    if (s.modal || s.running || app.paletteOpen || document.querySelector('.overlay')) { if (tries < 240) { const t = setTimeout(() => whenFree(fn, tries + 1), 3e3); if (t && t.unref) t.unref(); } return; }
    fn();
  }
  /** Open the offer when nothing else is on the screen; try again shortly when something is. */
  function offerWhenFree(items, tries = 0) {
    const s = app.state.get();
    if (s.update.phase !== 'available' || !services.updater.mayPrompt(items)) return;
    if (s.modal || s.running || app.paletteOpen || document.querySelector('.overlay')) { if (tries < 240) setTimeout(() => offerWhenFree(items, tries + 1), 15e3); return; }
    services.updater.shown(items);
    app.state.set({ modal: 'update' });
  }
  /** At the panel's start (after it has drawn), then every 4 hours while it stays open. HTTPS only — never the host. */
  app.startUpdates = () => {
    live.watch(); // v1.24.9: another panel may replace this one while it is open
    if (env.mode === 'kit') return; // the docked kit sits beside a panel that already looks
    const info = services.updater.installInfo();
    const now = services.updater.arrived();
    if (now) setTimeout(() => app.toast(`Updated to ${now}`, 5000, 'ok'), 1500);
    if (info.trial && typeof (services.settings.get().updates || {}).trial !== 'boolean') services.settings.update({ updates: { trial: true } });
    if (info.trialFrom && (services.settings.get().updates || {}).trialFrom !== info.trialFrom) services.settings.update({ updates: { trialFrom: info.trialFrom } });
    const auto = () => (services.settings.get().updates || {}).autoCheck !== false;
    if (info.kind !== 'installer' && info.kind !== 'manual') return; // a developer link follows git; a preview has nothing to update
    const quiet = () => { if (auto()) app.checkUpdates(false).catch(() => {}); };
    setTimeout(quiet, 4000);
    const t = setInterval(quiet, services.updater.trial ? 15 * 60e3 : 4 * 3600e3);
    if (t && t.unref) t.unref();
  };
  /** v1.24.9 (docs/features/UPDATES.md): replaced while After Effects stays open. */
  const live = require('./liveUpdate').attach(app, env, { lastInput: () => lastInput, pressing: () => pressing });
  app.live = live;
  /**
   * The one press: download + verify every MOE product that has a newer release, replace them now, load this page again.
   * What cannot be replaced now waits for After Effects to close. auto = no press (trial versions): only when the panel is quiet.
   */
  app.updateNow = async ({ auto = false } = {}) => {
    const items = app.state.get().update.items || [];
    if (!items.length || /^(downloading|installing)$/.test(app.state.get().update.phase)) return null;
    setU({ phase: 'downloading', progress: 0, error: null });
    const r = await services.updater.updateAll(items, (p) => { const q = Math.round(p * 100) / 100; if (q !== app.state.get().update.progress) setU({ progress: q }); },
      { ready: async (version) => { const go = await live.ready(auto, version); if (go) { setU({ phase: 'installing' }); app.state.set({ modal: null }); } return go; } });
    if (r.ok && r.live.includes(services.updater.product) && live.reload(services.updater.installedVersion())) return r;
    live.done();
    if (!r.ok) { setU({ phase: 'error', error: r.error }); return r; }
    const left = items.filter((x) => r.waiting.includes(x.product));
    setU(left.length ? { phase: 'scheduled', items: left } : { phase: 'current', items: [] });
    const done = items.filter((x) => r.live.includes(x.product));
    if (done.length) app.toast(`Updated: ${done.map((x) => `${x.name} ${x.update.version}`).join(', ')}`, 5000, 'ok');
    return r;
  };
  app.updateLater = () => { services.updater.later(app.state.get().update.items || []); app.state.set({ modal: null }); };
  /** Pick a downloaded Setup .exe (CEP file dialog when available, else paste a path). */
  app.installFromFile = async () => {
    let file = null;
    try {
      const r = window.cep && window.cep.fs && window.cep.fs.showOpenDialogEx ? window.cep.fs.showOpenDialogEx(false, false, 'Choose a MOE Setup .exe', '', ['exe']) : null;
      if (r && !r.err && r.data && r.data.length) file = r.data[0];
    } catch (e) { file = null; }
    if (!file) file = await app.dialog({ title: 'Install from file', body: 'Path of a downloaded MOE …-Setup-x.y.z.exe', input: '', okLabel: 'Install when AE closes' });
    if (!file) return null;
    const r = services.updater.launch(String(file).trim().replace(/^"|"$/g, ''), 'on-close');
    app.toast(r.ok ? 'The installer runs when you close After Effects' : r.error, 5000, r.ok ? 'ok' : 'err');
    if (r.ok) setU({ phase: 'scheduled', items: [] });
    return r;
  };

  app.exportPresets = () => {
    const json = services.presets.exportPack();
    const name = `MOE-Presets-${new Date().toISOString().slice(0, 10)}.moepack.json`;
    let where = '';
    try { const fsa = services.platform && services.platform.fs; if (fsa && fsa.join && fsa.writeText) { where = fsa.join(fsa.dataDir, name); fsa.writeText(where, json); } } catch (e) { where = ''; }
    app.copy(json);
    app.toast(where ? `Pack saved: ${where} (also copied)` : 'Pack copied to the clipboard', 5000, 'ok');
  };
  app.importPresets = async () => {
    const text = await app.dialog({ title: 'Import preset pack', body: 'Paste a MOE preset pack (JSON). Every preset is checked against its tool before it is added.', input: '', okLabel: 'Import' });
    if (!text) return;
    const r = services.presets.importPack(text);
    app.toast(r.imported ? `Imported ${r.imported} preset(s)${r.skipped.length ? ` · skipped ${r.skipped.length}` : ''}` : `Nothing imported: ${r.skipped.slice(0, 2).join(' · ')}`, 5000, r.imported ? 'ok' : 'err');
    app.render();
  };
  // v0.78: your recipes as a small data file (same way as preset packs: saved to the data folder + copied)
  app.exportRecipes = () => {
    const R = require('./kitRun'); const x = R.exportMine(app);
    if (!x.count) { app.toast('You have no recipes of your own yet — make one with New recipe in a kit', 4000, 'warn'); return; }
    const name = `MOE-Recipes-${new Date().toISOString().slice(0, 10)}.moerecipes.json`;
    let where = '';
    try { const fsa = services.platform && services.platform.fs; if (fsa && fsa.join && fsa.writeText) { where = fsa.join(fsa.dataDir, name); fsa.writeText(where, x.json); } } catch (e) { where = ''; }
    app.copy(x.json);
    app.toast(where ? `${x.count} recipe(s) saved: ${where} (also copied)` : `${x.count} recipe(s) copied to the clipboard`, 5000, 'ok');
  };
  app.importRecipes = async () => {
    const text = await app.dialog({ title: 'Import recipes', body: 'Paste a MOE recipe file (JSON). Each recipe is checked against its kit\'s own tools before it is added; nothing runs.', input: '', okLabel: 'Import' });
    if (!text) return;
    const r = require('./kitRun').importMine(app, text);
    app.toast(r.imported ? `Imported ${r.imported} recipe(s)${r.skipped.length ? ` · skipped ${r.skipped.length}: ${r.skipped[0]}` : ''}` : `Nothing imported: ${r.skipped.slice(0, 2).join(' · ')}`, 6000, r.imported ? 'ok' : 'err');
    app.render();
  };
  app.copy = (text) => {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }, text);
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); app.toast('Copied'); } catch (e) { app.toast('Copy failed'); }
    ta.remove();
  };

  /* ---------- layout density ---------- */
  app.applyDensity = () => {
    const d = services.settings.get().ui.density;
    const w = root.clientWidth;
    // Auto: compact when narrow, or when the header measurably overflows (fonts/locales vary).
    const compact = d === 'compact' || (d === 'auto' && w < 340);
    const wide = d === 'expanded' || (d === 'auto' && w >= 500);
    // Studio: labelled sidebar and the inspector beside the library from 600 px.
    const studioWide = w >= 600; // v0.32: Inspector beside the tiles from 600 px (was 760)
    // Tiles (Settings › Appearance): compact = 3–4 columns of smaller tiles; auto = compact under 520 px.
    const tiles = services.settings.get().ui.tiles || 'auto';
    const tilesCompact = tiles === 'compact' || (tiles === 'auto' && w < 520);
    // Motion Kit layout follows the panel's own width (not the window's — they differ in the web preview).
    const kitBand = w >= 760 ? 'kit-wide' : w < 250 ? 'kit-tiny' : w < 330 ? 'kit-narrow kit-slim' : w < 400 ? 'kit-narrow' : w < 560 ? 'kit-mid' : '';
    // Quick Bar "fit" mode: how wide the bar is (its width does not depend on its buttons → no loop)
    const qb = root.querySelector('.qbar');
    const qbarW = qb ? Math.round(qb.clientWidth) : 0;
    const st = app.state.get();
    if (compact !== st.compact || wide !== st.wide || studioWide !== st.studioWide || tilesCompact !== st.tilesCompact || kitBand !== st.kitBand || (qbarW && qbarW !== st.qbarW)) app.state.set({ compact, wide, studioWide, tilesCompact, kitBand, qbarW: qbarW || st.qbarW });
  };

  /* v0.67 (SMART_LAYER.md): the Tool Card on a resting pointer, for every one-click button */
  require('./hovercard').install(app, root);

  /* ---------- global keys & context polling ---------- */
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); const box = document.querySelector('.ae-search'); if (box) { box.focus(); box.select(); } else if (!app.paletteOpen) palette.open(app); }
    else if (e.key === '/' && !typing && !app.paletteOpen) { e.preventDefault(); palette.open(app); }
    else if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); app.toggleAssistant(); }
    else if (e.code === 'Backquote' && !typing && !e.ctrlKey && !e.altKey && !e.metaKey && !app.state.get().modal) { e.preventDefault(); app.toggleAssistant(); }
    else if (e.key === 'Escape' && app.state.get().copilot.open && !app.state.get().modal) { e.preventDefault(); app.closeCopilot(); }
    else if (e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[0-9]$/.test(e.code) && !typing) {
      // v0.28 Everyday: Alt+1…0 runs the first ten Quick Bar buttons
      e.preventDefault();
      const n = (Number(e.code.slice(5)) + 9) % 10;
      if (app.state.get().running) app.toast('Wait for the running tool to finish', 2000, 'warn');
      else if (!quickbar.runSlot(app, n)) app.toast(`Alt+${(n + 1) % 10}: that Quick Bar slot is empty — add buttons in Customize Quick Bar`, 3500, 'warn');
    }
    else if (e.key === 'Escape' && app.state.get().modal) { e.preventDefault(); app.state.set({ modal: null }); }
    else if (e.key === 'Escape' && app.state.get().layMenu) { e.preventDefault(); app.state.set({ layMenu: null }); }
    else if (e.key === 'Escape' && app.state.get().aeMenu) { e.preventDefault(); app.state.set({ aeMenu: false }); }
    else if (e.key === '?' && !typing) { e.preventDefault(); app.state.set({ modal: 'shortcuts' }); }
    else if ((e.ctrlKey || e.metaKey) && /^Digit[1-9]$/.test(e.code) && env.mode !== 'kit' && env.mode !== 'quick') {
      // Control (v0.72): Ctrl+1…5 were its pages; v1.4 its tabs; v1.17 Ctrl+1…9 = Motion · Entry · Text · MoGraph · Backgrounds · Design · Styles · Looks · Deliver
      // (v1.24: in a MOE plugin, that plugin's own tabs)
      const PN = require('./panels'), t = ((env.mode === 'panel' && PN.PANELS[env.panel]) || PN.FULL).tabs[Number(e.code.slice(5)) - 1];
      if (t) { e.preventDefault(); app.state.set({ aeQ: '' }); app.go(t[0]); }
    } else if (!typing && e.key === 'Enter' && !e.ctrlKey && !e.altKey && !app.state.get().modal && !app.paletteOpen &&
      (app.state.get().view === 'entry' || (app.state.get().view === 'home' && require('./panels').fullTab(app) === 'entry'))) {
      // v1.3 Entry composer: Enter applies it (MOE Animate, and Control's Entry tab)
      e.preventDefault(); require('./entryComposer').apply(app);
    } else if (!typing && (e.key === 'Enter' || e.key === 'Escape') && !e.ctrlKey && !e.altKey && ['home', 'cc-move'].includes(app.state.get().view) && !app.state.get().modal && !app.paletteOpen) {
      // Control (v0.74): Enter applies the Mix, Esc switches it off — only when something is in it
      const C = require('./layoutControl'); const st = app.state.get(); const cc = C.ccOf(st);
      if (Object.keys(cc).some((k) => cc[k].on)) { e.preventDefault(); if (e.key === 'Enter') C.applyMix(app); else app.state.set({ cc: Object.assign({}, cc, ...Object.keys(cc).map((k) => ({ [k]: Object.assign({}, cc[k], { on: false }) }))) }); }
    } else if (e.key === 'F4' && !e.ctrlKey && !e.altKey) { e.preventDefault(); app.repeatLast(); }
    else if ((e.key === 'q' || e.key === 'Q') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !app.paletteOpen && !app.state.get().modal) {
      const pieUi = services.settings.get().ui.pie || {};
      if (pieUi.holdQ !== false && !require('./pie').isOpen()) { e.preventDefault(); app.openPie(mouse.x, mouse.y, { hold: 'key' }); }
    }
  });
  // AE sends no selection-change events to panels: re-read on focus / hover,
  // and poll lightly only while the pointer is over the panel.
  let poll = null;
  // Selection polling is light and adaptive: only while the pointer has been over the panel in
  // the last 20 s, never while a button is pressed or right after an interaction, and slower
  // when After Effects answers slowly (each read runs on AE's main thread).
  let lastPointer = 0, lastInput = 0, lastHoverRead = 0;
  const mouse = { x: 200, y: 200 };
  document.addEventListener('pointermove', (e) => {
    const now = Date.now();
    lastPointer = now; mouse.x = e.clientX; mouse.y = e.clientY;
    /* v0.99.5 (manual test, After Effects 26.5.3): the timer poll alone left the panel stale for tens of
       seconds while the user worked in After Effects — with three shape layers selected the strip still said
       "Nothing selected · 0 layers" after 24 s with the pointer resting on the panel, and ANCHOR / ALIGN were
       not even rendered, so Align was unreachable until something was clicked in the panel. The pointer
       arriving on the panel IS the "re-read on hover" signal this file promises; do it on the event rather
       than hoping the next tick runs. Throttled (one read per 1.2 s), never while a button is down or right
       after an interaction — each read runs on After Effects' main thread. */
    // v1.14.1 (ctxShare.js): and only while this panel has the focus — a pointer passing over it while the user types
    // in After Effects must not run a script there
    if (ownsFocus() && !pressing && now - lastHoverRead > 1200 && now - lastInput > 400) { lastHoverRead = now; app.refreshContext(); }
  }, { passive: true, capture: true });
  // Right button held on the panel (not on a control with its own right-click menu, not in a field) → pie.
  document.addEventListener('pointerdown', (e) => {
    if (e.button !== 2 || require('./pie').isOpen()) return;
    const pieUi = services.settings.get().ui.pie || {};
    if (pieUi.rightHold === false) return;
    for (let n = e.target; n && n !== document; n = n.parentNode) {
      if (n.__oncontextmenu || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName || '') || (n.classList && n.classList.contains('overlay'))) return;
    }
    e.preventDefault();
    app.openPie(e.clientX, e.clientY, { hold: 'mouse' });
  }, true);
  /* v1.19.1 (the owner's report: select more layers in After Effects, come back to the panel, and the page still acts
     on one layer — no order / reverse / random for many — until another tab is opened and closed). While After Effects
     has the focus the panel may not read (the focus gate), so what it shows is from before. The FIRST thing the user
     does back in the panel — a press, a key, or the window taking the focus — now reads the selection in full at once
     (forced, like Refresh: After Effects is not editing text any more, the user is here), and the page re-renders
     with it. Before, that read was quiet: with the Type tool still active in After Effects (usual after editing text)
     it answered `typing` and kept the old selection, and a first read in flight swallowed the next one. */
  let backReadDone = true;
  const cameBack = () => {
    if (backReadDone || !ownsFocus() || env.mode === 'quick') return;
    backReadDone = true;
    app.refreshContext(true);
  };
  window.addEventListener('blur', () => { backReadDone = false; });
  document.addEventListener('pointerdown', () => { lastPointer = lastInput = Date.now(); cameBack(); }, true);
  document.addEventListener('keydown', () => { lastInput = Date.now(); cameBack(); }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cameBack(); });
  // v0.28: hold Alt to see the Everyday numbers on the Quick Bar
  const altView = (on) => { try { document.documentElement.classList.toggle('alt-held', on); } catch (_) { /* no DOM */ } };
  document.addEventListener('keydown', (e) => { if (e.key === 'Alt') altView(true); }, true);
  document.addEventListener('keyup', (e) => { if (e.key === 'Alt') altView(false); }, true);
  window.addEventListener('blur', () => altView(false));
  let lastFocusRead = 0;
  window.addEventListener('focus', () => {
    if (app._reconnectOnFocus) { app._reconnectOnFocus = false; app.reconnect(true); return; }
    if (!backReadDone) { lastFocusRead = Date.now(); cameBack(); } // v1.19.1: back from After Effects — a full read
    else if (Date.now() - lastFocusRead > 1500) { lastFocusRead = Date.now(); app.refreshContext(); }
    app.scheduleRender(); // a page that waited while After Effects had the focus (grid, keys, counts) reads now
  });
  /* v1.14.1 (the owner's report: "having to focus on ourselves (76 :: 59)" — After Effects stopped on ANY text edit
     while MOE panels were open). THE gate on the one door to After Effects (core/host/bridge.js): a call goes through
     only while this panel has the keyboard focus, while a job the user started runs (a tool, a batch, Tile Test,
     Self-Test, a preview render, the Test Bridge — each holds the door open), right after the user pressed in the
     panel or the global shortcut, or while the panel connects. Otherwise it is refused with AWAY and nothing runs on
     After Effects' main thread — so nothing can interrupt After Effects' own text edit, whatever field it is in.
     MOE Quick's window (env.mode 'quick') opens only because the user pressed its shortcut, so it has no gate. */
  if (env.mode !== 'quick' && services.host.setGate) {
    services.host.setGate(() => {
      if (ownsFocus() || services.executor.running || app._connecting) return null;
      const now = Date.now();
      if (now - lastInput < 1500 || now - (app.intentAt || 0) < 3000) return null;
      return 'After Effects has the focus — MOE reads when you are back in the panel';
    });
  }
  /* v0.99.5 (manual test, After Effects 26.5.3): this used to poll ONLY while the pointer had been over the
     panel in the last 20 s. Measured on the owner's machine: a CEP panel gets NO pointer events at all while
     After Effects has the keyboard focus — hovering a button does not even light it up — so `lastPointer`
     never moved and the poll never ran. The panel then showed the WRONG PAGE: with three shape layers
     selected it read "Nothing selected · 0 layers" and did not render ANCHOR / ALIGN at all, and after
     switching comps it still named the old one. Only a click in the panel (window focus) put it right.
     So the poll now runs whenever the panel is visible; the pointer only decides how OFTEN. Each read still
     runs on After Effects' main thread, so it stays adaptive to the host's answer time, never fires while a
     button is down, and backs off to at least 4 s when the pointer is elsewhere. */
  /* v1.11.1 (the owner's report, ctxShare.js): the timer read is QUIET (nothing is read while a Type tool is active),
     only ONE MOE panel reads for all of them when nobody is at a panel, and the reads slow down while the user types
     and when nothing changes. */
  const pollTick = () => {
    // v1.19.1: a press whose release never arrived (the pointer let go over After Effects) must not hold renders and
    // reads back for ever — 20 s with no release ends it
    if (pressing && Date.now() - (app.lastPressAt || 0) > 20000) { pressing = false; if (pendingAfterPress) { pendingAfterPress = false; app.scheduleRender(); } }
    const focused = ownsFocus();
    // v1.14.1 (ctxShare.js): a read only while THIS panel has the focus — never while After Effects has it
    const t = require('./ctxShare').tick({ now: Date.now(), hidden: document.hidden, pressing, lastInput, focused, typingAt, changedAt, ctxMs: app.stats.ctxMs || 0 });
    if (t.act === 'read') app.refreshContext();
    else if (t.act === 'pick') app.adoptContext(share.pick());
    poll = setTimeout(pollTick, t.wait);
  };
  poll = setTimeout(pollTick, 2500);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => app.applyDensity()).observe(root);

  if (retiredStyle) setTimeout(() => app.toast('MOE has one style now: Control. Every tool is still here — Ctrl+K finds it', 6000, 'info'), 1200);
  return app;
}

module.exports = { createApp };
