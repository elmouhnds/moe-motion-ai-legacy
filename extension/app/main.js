'use strict';
/**
 * Panel entry (runs in CEP mixed context: DOM + Node in one context).
 * Wires the Node platform and the CSInterface host bridge, then mounts the UI.
 */
const { createServices } = require('../core/services');
const { createApp } = require('./ui/shell');
const theme = require('./ui/theme');

const QUICK_EVENT = require('./quickLauncher').SHOW;
/* true in the MOE Panels build (tools/edition.js sets it); the full edition keeps its single listener */
const EDITION_PANELS = false;

/* v1.34 a page nobody sees (MOE Quick for Premiere) gets Chromium's timers once a minute, and a claim that is not renewed looks like nobody holds the shortcut: Node's own timers */
const unseen = () => { if (!require('../core/platform/hostWin').ALONE) return {}; try { const T = require('timers'); return { setInterval: (f, ms) => T.setInterval(f, ms), clearInterval: (t) => T.clearInterval(t) }; } catch (_) { return {}; } };

async function start({ cs, root, platform, mount, ui, mode, panel }) {
  const plat = platform || require('../core/platform/node').createNodePlatform();
  const services = createServices({ platform: plat, evalScript: (script, cb) => cs.evalScript(script, cb), rootPath: root });
  let app = null;
  const dress = () => (app ? app.applyAppearance() : theme.apply(services.settings.get().ui));
  // Appearance: follow AE's interface brightness unless the user picked a theme.
  if (cs.getHostEnvironment) {
    theme.readHost(cs);
    cs.addEventListener('com.adobe.csxs.events.ThemeColorChanged', () => { theme.readHost(cs); dress(); });
  }
  if (ui) services.settings.update({ ui }); // preview / tests: appearance overrides
  dress();
  app = createApp(mount || document.getElementById('app'), services, { cs, mode: mode || 'main', panel: panel || null });
  // v1.28 (docs/features/QUICK_SETTINGS.md): MOE Quick as its own plugin wears its own settings, and hears its other page change them
  if (require('./ui/scope').quickAlone(app)) {
    app.applyAppearance();
    // the switch for a frame around the wheel is gone: a copy that had it off would be left with a frame
    if ((services.settings.get().ui.pie || {}).bare === false) services.settings.update({ ui: { pie: { bare: true } } });
    if (cs.addEventListener) cs.addEventListener(require('./quickLauncher').CHANGED, (e) => { if (e && e.data === require('./ui/quickSettings').ME) return; app.applyAppearance(); app.render(); });
  }
  /*
   * v1.0.2 MOE Quick: the window IS the pie, so the pie is the first thing painted — nothing else.
   *
   * It used to draw the whole panel shell, run the splash and the what's-new, and only then WAIT for the host to
   * load its ExtendScript before the pie appeared: a grey window sitting over After Effects for seconds, every
   * time. Nothing in that was needed. The selection comes from the panel that opened the window (quickLauncher
   * wrote it), the host connects behind the pie, and a pick awaits the host anyway — so it cannot be too early.
   */
  if (mode === 'quick') {
    /* The bare styling hangs off body.quick, because the pie's overlay is appended to document.body (ui/pie.js),
       not inside the shell's .app-quick div. quick.html already carries the class; the browser preview
       (dev/preview.html?mode=quick) does not, so quick mode sets it itself and both look the same. */
    try { document.documentElement.classList.add('quick'); document.body.classList.add('quick'); } catch (_) { /* no DOM */ }
    app.applyDensity();
    /*
     * After Effects owns this window completely. Measured in 26.5.3x9, all three were tried and none of them do
     * anything: --enable-transparent-visuals (the window stays opaque), window.resizeTo and window.moveTo. So the
     * page cannot make itself see-through, cannot resize and cannot place itself at the pointer. What is ours is
     * the manifest's size (330 x 344, hugging the wheel) and what is drawn inside.
     */
    /* v1.0.2: nothing around the tools (the owner). The frame and the title bar come off in hotkeyWin.js; the
       window's own rectangle goes here - the pie measures what it drew and the helper clips the window to it
       (core/platform/shapeWin.js). Only while the wheel is bare: with its frame on, the window keeps its shape. */
    const isBare = () => ((services.settings.get().ui.pie || {}).bare) !== false;
    let shaper = null, cut = null;
    try {
      const { spawn } = require('child_process');
      /* v1.33 (the owner's pictures of Premiere: "it does not work"): opened from the Window menu with Quick Home closed, nobody held the shortcut or pressed
         Premiere's own, and the window's frame stayed. This page then does all of it, for as long as Premiere is open. */
      const alone = () => {
        document.documentElement.classList.add('framed'); // a plain window until the helper is ready
        const L = require('./quickLauncher'); app.quickAlone = true;
        const up = () => { document.documentElement.classList.remove('framed'); shaper.holdBy((l) => !!app.quickTell && app.quickTell(l)); app.quickTell('adopt'); shaper.again();
          if (app.quickAlpha) app.applyAppearance(); if (require('./ui/pie').isOpen() || app.quickSheet || document.querySelector('.qk-done')) cut(); else if (!app.quickParked) shaper.hide(); };
        const h = L.attach(app, cs, { shared: true, who: 'window', spawn, alone: { up, show: (lifted) => app.quickPressed(lifted), outside: () => app.quickOutside(), typed: (vk) => app.quickTyped(vk) } });
        if (!require('../core/platform/hostWin').HOME) try { cs.requestOpenExtension(L.PANEL_ID, ''); } catch (_) { /* v1.34 the page nobody sees did not start with the program: it brings the updates */ }
        /* it was only still starting: its helper takes this window's frame off when it is ready */
        let t = null; if (!h.holds()) { t = setInterval(() => { if (h.holds()) clearInterval(t); else shaper.adopt(); }, 300);
          cs.addEventListener(L.HEARD, () => { if (!t || h.holds()) return; clearInterval(t); t = null; app.quickAlone = false; document.documentElement.classList.remove('framed'); shaper.again(); if (require('./ui/pie').isOpen() || app.quickSheet) cut(); }); }
        return { set() {}, clear() {}, stop: () => h.stop() };
      };
      shaper = require('./quickLauncher').windowOf(cs, () => (require('./quickLauncher').STAY && require('../core/platform/hostWin').ALONE && isBare() ? alone() : require('../core/platform/shapeWin').start({
        spawn,
        onState: (st) => services.logger.info('quick', `window shape ${st.on ? 'on' : 'off'}${st.line ? `: ${st.line}` : ''}${st.reason ? `: ${st.reason}` : ''}`)
      })));
      /* The window is exactly what this page draws, and nothing else — measured here, never assumed, because the
         drawing changes: the wheel, the search with its results, the toast a run leaves behind. Whatever is drawn
         at this moment is the window; when nothing is, the window is one pixel, because a shape that outlives its
         drawing is a row of empty black silhouettes sitting over After Effects (the owner saw exactly that). */
      const { partOf } = require('../core/platform/shapeWin'), SE = require('./quickLauncher').SOFT ? require('../core/platform/softEdge') : null;
      const SHAPED = '.pie-ring .pie-disc, .pie-centre, .pie-x, .pie-set, .pie-res, .qk-done, .qs, .pro-pick'; // v1.26: the slices are on the disc
      const NOTHING = [{ x: 0, y: 0, w: 1, h: 1, r: 0 }];
      const drawn = () => {
        const d = window.devicePixelRatio || 1;
        const parts = []; parts.rim = SE && d === 1 ? [] : null; // v1.49 the smooth edge, on a 100 % screen (docs/features/QUICK_EDGE.md)
        document.querySelectorAll(SHAPED).forEach((el) => {
          if (el.closest('.gone, .hold .pie-ring')) return; // still painted for a moment, no longer part of the window
          const cs = window.getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
          const b = el.getBoundingClientRect();
          if (b.width < 2 || b.height < 2) return;
          // the wheel's own circle: an SVG circle has no corner radius to read, and half its size is the same thing
          const disc = el.classList.contains('pie-disc'); if (disc && !el.getClientRects().length) return;
          const top = disc ? b.width / 2 : parseFloat(cs.borderTopLeftRadius) || 0, low = disc ? b.width / 2 : parseFloat(cs.borderBottomLeftRadius) || 0;
          parts.push(partOf(b, top, low, d));
          if (!parts.rim) return;
          const g = SE.solid(window.getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()) || '0b0b0b', lit = disc && el.ownerSVGElement.dataset.rim;
          parts.rim.push(SE.partOf(b, top, low, lit ? lit.split(',') : Array(3).fill(SE.solid(disc ? cs.stroke : parseFloat(cs.borderLeftWidth) ? cs.borderLeftColor : cs.backgroundColor, g) || g)));
        });
        return parts;
      };
      /* v1.28.2 (the owner's recording): a window that has no size yet has its wheel round the top left corner, and was cut to that
         quarter - black, for about a tenth of a second. Not cut before the wheel stands in the middle; pie.js asks again on resize. */
      const settled = () => { const el = document.querySelector('.pie-ov:not(.gone) .pie-disc'); if (!el) return true; const b = el.getBoundingClientRect();
        return !b.width || (window.innerWidth >= 100 && Math.abs(b.left + b.width / 2 - window.innerWidth / 2) < 9 && Math.abs(b.top + b.height / 2 - window.innerHeight / 2) < 9); };
      cut = () => { if (!settled()) return; const p = drawn(); shaper.shape(p.length ? p : NOTHING, SE && p.length ? SE.line(p.rim) : ''); if (!app.quickParked) shaper.loosen(require('./ui/pie').isOpen() && !app.quickPick && !app.quickSheet); };
      // v1.26: a font that arrives after the measuring makes its words wider than the window: read them now, and measure
      // again whenever one arrives
      try { ['700 14px', '520 23px'].forEach((w) => document.fonts.load(`${w} "MOE Display"`).catch(() => { /* the next face in the list stands */ })); document.fonts.addEventListener('loadingdone', () => { if (app.quickShape) app.quickShape(); }); } catch (_) { /* no font list: the first measuring stands */ }
      if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => shaper.stop());
    } catch (e) { services.logger.warn('quick', 'the window keeps its rectangle', { message: e.message }); }
    const QL = require('./quickLauncher');
    const handed = () => { try { const h = services.store.get(QL.QUICK_CTX, null); return h && Date.now() - h.at < 60000 ? h : {}; } catch (_) { return {}; } };
    /* v1.27.2: the window is invisible until the wheel is really painted (quickLauncher.windowOf): two frames after it was
       drawn - a page that is not shown yet gets no frames, so "ready" is never said for a picture nobody made. */
    let seen = null;
    /* The wheel that waits (hostWin STAY, docs/features/QUICK_FAST.md): when it is done the window is not closed. The next wheel is drawn at once, out of
       sight, and follows the selection; the shortcut only shows it. Nobody holds the window (Home is closed): it closes as before. */
    let shutAt = 0;
    const shutWindow = () => { app.quickParked = false; shutAt = Date.now(); try { if (cs.closeExtension) cs.closeExtension(); } catch (_) { /* preview */ } };
    const picture = () => { app.applyAppearance(); app.quickShape = cut; app.quickHide = shaper.hide; app.quickHeard = shaper.heard; app.quickAlpha = shaper.alpha; app.showQuick({ still: true }); cut(); };
    const inPanel = () => (services.settings.get().ui.pie || {}).globalTarget === 'panel'; // the shortcut opens the wheel in Home: no window waits
    const park = () => {
      if (!QL.STAY || !shaper || !isBare() || inPanel()) { shutWindow(); return Promise.resolve(); }
      if (app.quickParked) return Promise.resolve();
      app.quickParked = true;
      return shaper.park().then((held) => { if (!app.quickParked) return; if (!held) { shutWindow(); return; } picture(); shaper.painted(); });
    };
    /* v1.49 a click anywhere else: the helper has taken the wheel off the screen already, and the page follows. */
    app.quickOutside = () => { const p = require('./ui/pie'); if (!app.quickParked && !app.quickSheet && !app.quickPick && p.isOpen()) p.close(); };
    if (QL.LOOSE && cs.addEventListener) {
      cs.addEventListener(QL.OUTSIDE, () => app.quickOutside()); cs.addEventListener(QL.TYPED, (e) => app.quickTyped(Number(e && e.data)));
    }
    /* v1.51 letters go to the search from the first one: the helper hears them until this page does (key 232 is its question) */
    // a wheel that is on the screen and has not heard so yet: the letter waits for it, in its place
    const early = []; let soon = null;
    app.quickTyped = (vk, late) => {
      if (!late) early.push([vk, Date.now()]);
      clearTimeout(soon); soon = null; while (early.length && Date.now() - early[0][1] > 600) early.shift();
      if (app.quickParked) { if (early.length) soon = setTimeout(() => app.quickTyped(0, true), 15); return; }
      early.splice(0).forEach(([k]) => { if (!app.quickSheet && !app.quickPick) require('./ui/pie').typed(k); });
    };
    if (QL.LOOSE && shaper) document.addEventListener('keydown', (e) => { if (e.keyCode !== 232) return; e.preventDefault(); e.stopImmediatePropagation(); if (!app.quickParked) shaper.mine(); }, true);
    const GATED = !!require('../core/platform/hostWin').GATED;
    /* After a press, behind the wheel that is already on the screen: After Effects is connected (the first time) or read again, and the wheel is drawn again if
       the selection is another one. First the keyboard: a script holds After Effects, and the keyboard would come after it. */
    let joined = false;
    const behind = async () => {
      for (let i = 0; i < 12 && !document.hasFocus(); i++) await new Promise((ok) => setTimeout(ok, 20));
      if (app.quickParked) return;
      const was = JSON.stringify(app.state.get().ctx), one = !joined; joined = true;
      try { await (one ? app.reconnect() : app.refreshContext(true)); } catch (_) { return; /* the pie says what is missing */ }
      const p = require('./ui/pie');
      if (!app.quickParked && p.isOpen() && !p.aiming() && (one || JSON.stringify(app.state.get().ctx) !== was)) app.showQuick({ still: true });
    };
    if (QL.STAY) {
      // a waiting wheel runs nothing in After Effects: the person may be in its text edit
      if (GATED && services.host.setGate) services.host.setGate(() => (app.quickParked && !services.executor.running && !app._connecting ? 'MOE Quick is waiting for its shortcut' : null));
      if (cs.addEventListener) cs.addEventListener(QL.BLOCKS, () => { const p = app.quickParked; app.quickPark = null; app.quickParked = false; if (p) { require('./ui/pie').close(); shutWindow(); } });
      app.quickPark = park;
      app.quickRedraw = () => { if (app.quickParked) picture(); };
      if (cs.addEventListener) cs.addEventListener(QL.CHANGED, () => setTimeout(() => { if (app.quickParked && inPanel()) { app.quickParked = false; shaper.hide().then(shutWindow); return; } app.quickRedraw(); }, 0));
      let was = null; app.state.sub((s) => { if (s.ctx === was) return; was = s.ctx; if (app.quickParked) setTimeout(app.quickRedraw, 0); });
      // the window got the keyboard and nobody pressed the shortcut: it was asked for in the Window menu
      window.addEventListener('focus', () => { if (app.quickParked) setTimeout(() => { if (app.quickParked && document.hasFocus()) { const shown = show(); if (GATED) shown.then(behind); } }, 250); });
    }
    // id: the press that asked. What the file says may be one press behind, and then the same press brought the wheel back after it was closed (v1.31)
    app.quickPressed = (lifted) => { const v = services.updater.installedVersion(); if (v && require('../core/updater').compare(v, services.version) > 0 && app.live.reload(v)) return; const id = `${lifted ? 'l' : 'p'}${Date.now()}`; app.services.store.set(QL.QUICK_CTX, { at: Date.now(), id, ctx: app.state.get().ctx || null }); const shown = show(id); if (GATED) shown.then(behind); };
    /* v1.33 opened again from the Window menu: the program kept the page of the closed window, and nobody told it to draw - an empty window. */
    const reopened = (n) => setTimeout(() => { if (!shutAt || app.quickParked || app.quickSheet || services.executor.running || Date.now() - shutAt < 500 || app.state.get().toast || require('./ui/pie').isOpen()) return; if (!document.hasFocus()) { if (!(n > 14)) reopened((Number(n) || 0) + 1); return; } shutAt = 0; const s = show(); if (GATED) s.then(behind); }, n > 0 ? 100 : 60);
    window.addEventListener('focus', reopened); document.addEventListener('visibilitychange', () => { if (!document.hidden) reopened(); });
    const show = (id) => {
      const c = handed(); seen = id || c.id || seen; app.quickShownAt = Date.now();
      const b = shaper && isBare(), waited = !!app.quickParked, lifted = waited && /^l/.test(seen || '');
      // a wheel that waited is on the screen with what it knows, and reads again; what the other panel hands over may be older (it reads only while it has the keyboard)
      if (c.ctx && !(lifted && GATED && app.state.get().ctx)) app.state.set({ ctx: c.ctx });
      app.quickParked = false;
      if (shaper && !lifted) shaper.again();
      if (b && waited && !id) shaper.byHand();
      if (b && !id && QL.STAY && require('../core/platform/hostWin').ALONE && QL.foreign(services)) shaper.takeOver();
      app.quickShape = b ? cut : null;
      app.quickHide = b ? shaper.hide : null; app.quickHeard = b ? shaper.heard : null;
      if (app.quickPick) app.quickPick(true);
      require('./ui/quickSettings').drop(app); // the settings were open: the shortcut always brings the wheel
      if (require('./ui/scope').quickAlone(app)) { app.applyAppearance(); app.quickAlpha = shaper ? shaper.alpha : null; require('./ui/quickSettings').solid(app); }
      app.showQuick(waited ? { waited: true, still: true } : undefined);
      // the keyboard did not come with it: the program's own way
      if (waited) setTimeout(() => { if (!document.hasFocus() && require('./ui/pie').isOpen() && !app.quickParked) { try { cs.requestOpenExtension(QL.QUICK_ID, ''); } catch (_) { /* preview */ } } }, 150);
      if (shaper && !b) shaper.clear(); // an ordinary window: its rectangle, and no shape of an earlier, bare, run
      return new Promise((ok) => { setTimeout(ok, 600); requestAnimationFrame(() => requestAnimationFrame(() => { if (shaper) shaper.ready(); ok(); })); });
    };
    /* v1.34 the program put the window of the last time back as it started: nobody asked for a wheel, so it waits */
    const putBack = () => { try { const b = services.store.get('quick-back', null); return !handed().id && !document.hasFocus() && !!b && Date.now() - b.at < 60000; } catch (_) { return false; } };
    // the two pages load beside each other: the unseen one has 0.7 s to say that the program is only starting (storage looks at a file twice a second)
    const asked = async () => { for (let i = 0; i < 7 && !putBack() && !document.hasFocus() && !seen; i++) await new Promise((ok) => setTimeout(ok, 100)); if (seen || app.quickParked) return; await (putBack() ? park() : show()); };
    const first = QL.STAY && require('../core/platform/hostWin').ALONE && !handed().id ? asked() : QL.STAY && /^w/.test(String(handed().id || '')) ? (seen = handed().id, handed().ctx && app.state.set({ ctx: handed().ctx }), park()) : show();
    services.logger.info('app', `MOE Quick ${services.version}`, plat.info);
    if (cs.addEventListener) cs.addEventListener(QUICK_EVENT, (e) => {
      const id = (e && e.data) || null; // one press is asked for several times and answered once
      if (id && id === seen) return;
      if (id) seen = id;
      const P = require('./ui/pie');
      if (/^w/.test(String(id)) && ((P.isOpen() && !app.quickParked) || app.quickSheet)) return; // asked to wait, and in use
      if (P.isOpen() && (!id || P.aiming())) { app.quickParked = false; return; }
      // v1.24.9: replaced by a live update since this window was loaded - it loads again and opens as the new version
      const v = services.updater.installedVersion();
      if (v && require('../core/updater').compare(v, services.version) > 0 && app.live.reload(v)) return;
      if (/^w/.test(String(id))) { app.quickParked = false; park(); return; } // a new holder is told the whole of it again
      const shown = show(id); if (GATED) shown.then(behind);
    });
    // the host, behind the pie — and if it brings a different selection before the user has touched anything, redraw
    // (v1.27.2 not before the wheel is on the screen: loading the host's scripts holds After Effects, and the window with it)
    if (GATED) { if (!app.quickParked) first.then(() => new Promise((ok) => setTimeout(ok, 90))).then(behind); return app; }
    first.then(() => new Promise((ok) => setTimeout(ok, 90))).then(() => app.reconnect()).then(() => { const p = require('./ui/pie'); if (p.isOpen() && !p.aiming()) app.showQuick({ still: true }); }).catch(() => { /* the pie says what is missing */ });
    return app;
  }
  app.render();
  app.applyDensity();
  const back = app.live.resumed(); // v1.24.9: this page was loaded again by a live update
  app.boot(!!back);
  services.logger.info('app', `MOE Motion AI ${services.version} starting${mode === 'kit' ? ' (Motion Kit panel)' : ''}`, plat.info);
  // v1.24.9: loaded again by a live update - the user may be in After Effects' own text edit, so it is called only when
  // this panel has the focus (the focus gate); otherwise the first focus connects
  if (back && !require('./ui/dom').ownsFocus()) app._reconnectOnFocus = true;
  else await app.reconnect();
  // v1.0: the main panel opens MOE Quick for the global shortcut and for the "MOE Quick" script (quickLauncher.js)
  // MOE Panels edition: every panel can hold the shortcut, one at a time (quickLauncher claim); the full edition as before
  if (EDITION_PANELS || mode === 'panel') require('./quickLauncher').attach(app, cs, Object.assign({ shared: true, who: panel || mode }, unseen()));
  else if (mode !== 'kit') require('./quickLauncher').attach(app, cs);
  // a plugin opens on its first tab (Control page or library)
  if (mode === 'panel') app.go((back && back.view) || require('./ui/panels').startPage(panel));
  else if (back && back.view) app.go(back.view);
  // v0.99 Claude Test Bridge: back on after a reload the bridge itself was asked for (moe_deploy), never otherwise
  if (mode !== 'kit') {
    try {
      const r = services.store.get('bridge-resume', null);
      if (r && r.until > Date.now()) { services.store.set('bridge-resume', null); const b = require('./ui/views/diagnostics').bridgeOf(app); if (b) await b.start(); }
    } catch (e) { services.logger.warn('bridge', 'could not turn the bridge back on', { message: e.message }); }
  }
  return app;
}

module.exports = { start, QUICK_EVENT };
