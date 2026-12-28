'use strict';
/**
 * Updates in a panel (docs/features/UPDATES.md): look, offer, download, install (moved out of shell.js; MOE Quick for Premiere Pro
 * uses the same). attach(app, env, { lastInput, pressing }) gives the app checkUpdates / updateNow / startUpdates / live.
 */
const W = require('./host');

function attach(app, env, { lastInput, pressing }) {
  const { services } = app;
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
        if (manual) app.toast(r.ok ? `Nothing newer. The update that is ready installs when you close ${W.app}.` : r.error, 5000, r.ok ? 'ok' : 'err');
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
    if (r && r.ok && r.waiting.length) app.toast(`Trial ${items[0].update.version} is ready. It installs when you close ${W.app}.`, 8000, 'ok');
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
  const live = require('./liveUpdate').attach(app, env, { lastInput, pressing });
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
    app.toast(r.ok ? `The installer runs when you close ${W.app}` : r.error, 5000, r.ok ? 'ok' : 'err');
    if (r.ok) setU({ phase: 'scheduled', items: [] });
    return r;
  };
  return { whenFree };
}

module.exports = { attach };
