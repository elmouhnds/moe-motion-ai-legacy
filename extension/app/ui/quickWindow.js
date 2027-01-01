'use strict';
/**
 * MOE Quick's window: the wheel, the answer where the wheel was, and when the window goes (moved out of shell.js so that MOE Quick
 * for Premiere Pro has the same one). attach(app, env, root) gives the app showQuick / closeQuick and returns its drawing.
 */
const { h, icon, clear, morph } = require('./dom');
const W = require('./host');
const COUNT = new RegExp(`(\\d+) ${W.ONE}(?:s|\\(s\\))?\\b`);

function attach(app, env, root) {
  const { services } = app;
  /* v1.0 MOE Quick (docs/features/QUICK_APPLY.md): a floating window over After Effects that is only the pie and its
     search. It opens with the pie in the middle; running something or cancelling closes the window. */
  /** v1.26 the answer, where the wheel was: what ran, on what, and that Ctrl+Z takes it back - or what stopped it. */
  function doneCard(s) {
    const p = app.quickPicked || {}, name = p.name || 'MOE Quick', plain = !p.name, bad = !!s.toastKind && s.toastKind !== 'ok';
    const n = COUNT.exec(String(s.toast)), on = p.on || (n && !bad ? `on ${n[1]} ${n[1] === '1' ? W.ONE : W.MANY}` : '');
    const why = String(s.toast).indexOf(`${name}: `) === 0 ? String(s.toast).slice(name.length + 2) : String(s.toast);
    return h('div', { class: `qk-done ${bad ? 'bad' : ''}`, role: 'status' }, h('span', { class: 'qk-ic' }, icon(bad ? 'info' : 'check')),
      h('span', { class: 'qk-t' }, h('b', {}, name), h('span', {}, bad || plain ? why : [on, on && p.undo ? ' · ' : '', p.undo ? [h('kbd', {}, 'Ctrl Z'), ' undoes it'] : on ? '' : 'Done'])));
  }
  let answered = false;
  function renderQuickPanel(s) {
    // v1.28.2: the answer is over - the window goes out of sight before the card leaves the page, or its shape stays there, black
    const card = !!s.toast && !require('./pie').isOpen() && !app.quickSheet;
    if (answered && !card && app.quickHide && !require('./pie').isOpen() && !app.quickSheet) { answered = false; app.quickHide().then(() => app.render()); return; }
    answered = card;
    const appEl = h('div', { class: 'app app-quick' }, s.toast && !require('./pie').isOpen() && !app.quickSheet ? doneCard(s) : null);
    if (root.firstChild && root.firstChild.classList && root.firstChild.classList.contains('app')) morph(root.firstChild, appEl);
    else { clear(root); root.appendChild(appEl); }
    /* v1.0.2: the window is the shape of what is drawn, and a toast after a run is drawn — so the window becomes
       the toast, and goes back to nothing when it does. */
    if (app.quickSheet) require('./quickSettings').draw(app);
    if (app.quickShape) requestAnimationFrame(app.quickShape);
  }
  // v1.0.2: this paints at once and waits for nothing. The selection is handed over by the panel that opened the
  // window (quickLauncher's QUICK_CTX), and main.js redraws the pie if the host later disagrees — reading the comp
  // here first is what kept the window grey.
  /** The window goes - or, where it waits for the next press (hostWin STAY), the next wheel is drawn out of sight (main.js). */
  app.closeQuick = () => { app.pro = false; if (app.quickPick) app.quickPick(true); if (app.quickPark) { app.quickPark(); return; } try { if (env.cs && env.cs.closeExtension) env.cs.closeExtension(); } catch (_) { /* preview */ } };
  app.showQuick = (o) => {
    // the window closes when what was picked has FINISHED (closing it would stop its run) — at once after a cancel
    const pie = require('./pie');
    const close = () => {
      if (app.quickParked) return; // the waiting wheel was drawn again
      if (app.quickSheet) return; // the settings took the wheel's place: the window stays
      const started = Date.now();
      /* v1.0.2: the window is SHAPED like what this page draws (core/platform/shapeWin.js), and the pie has just
         been taken out of the page — so the window must stop being the pie NOW, or the chips stay behind as empty
         black silhouettes over After Effects until it closes (the owner saw that twice). The measuring is in
         main.js; a timeout of 0 is only so a redraw, which opens the next pie in this same breath, is measured
         with that pie in the page instead of between the two. */
      if (app.quickShape) setTimeout(() => { if (app.quickHide && !pie.isOpen() && !app.quickSheet) app.quickHide(); if (app.quickShape) app.quickShape(); }, 0); // v1.28.2: out of sight first, cut after
      const tick = () => {
        // v1.0.2: a pie is open again — this close came from REPLACING the pie (the selection arrived and it was
        // redrawn), not from the user leaving. Without this the window shut itself about a second after it opened.
        if (pie.isOpen() || app.quickSheet) return;
        // v1.49 looked at every 40 ms, and no longer than the answer needs: the next wheel is ready sooner
        if ((services.executor.running || (!app.state.get().toast && Date.now() - started < (app.quickPark && !app.quickPicked ? 0 : 400))) && Date.now() - started < 600000) { setTimeout(tick, 40); return; }
        // v1.26: long enough to read the answer - longer when something stopped it
        // (something was picked and no answer yet: wait for it a little, and start again if it begins in that time)
        const st = app.state.get(), stay = !st.toast ? (app.quickPicked ? 900 : 0) : st.toastKind && st.toastKind !== 'ok' ? 3200 : 1500;
        setTimeout(() => { if (pie.isOpen() || app.quickSheet) return; if (!st.toast && (services.executor.running || app.state.get().toast)) { tick(); return; } app.closeQuick(); }, stay);
      };
      tick();
    };
    pie.open(app, 0, 0, { standalone: true, onClose: close, onShape: app.quickShape || null, still: !!(o && o.still), soft: !!(o && o.soft) });
  };
  return renderQuickPanel;
}

module.exports = { attach };
