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
const WINDOW = 'tv.madtomato.moe.quick.window'; // the page → the panel that holds the shortcut
const HEARD = 'tv.madtomato.moe.quick.heard';   // … and its answer
/* v1.28 (docs/features/QUICK_SETTINGS.md): the settings are in the wheel's window too, and the shortcut is held by a panel -
   MOE Quick Home or another MOE plugin. RENEW asks the holder to take the shortcut from the settings again; what it answers is
   KEY_STATE in the shared data folder, and CHANGED tells every page of Quick to read the settings again. */
const RENEW = 'tv.madtomato.moe.quick.renew';
const CHANGED = 'tv.madtomato.moe.quick.changed';
const KEY_STATE = 'quick-key';
/**
 * v1.0.2: the selection, handed from this panel to the MOE Quick window through the shared data folder.
 * MOE Quick is a second CEP window with its own everything, and reading the comp itself costs a host connection -
 * seconds of a grey window before the pie could know what is selected. This panel already knows, and it is the one
 * that opens the window, so it writes what it knows first and the pie is right on its first frame.
 */
const QUICK_CTX = 'quick-ctx';
/* v1.32 in After Effects too, for MOE Quick's own plugin; the Quick inside the full panel stays as it was. The wheel's window waits, painted and out of sight (hotkeyWin STAY_CS). */
const STAY = !!require('../core/platform/hostWin').STAY && QUICK_ID.indexOf('.motionai.') < 0;
const BLOCKS = `${WINDOW}.blocks`; // Windows says a waiting window would take clicks: it is closed after each use, as before

/* v1.49 (docs/features/QUICK_EDGE.md), MOE Quick's own plugin only: a click anywhere else, seen by the helper; and the smooth edge */
const TYPED = `${WINDOW}.typed`; // v1.51 a key pressed while the wheel is up, heard by the helper
const OUTSIDE = `${WINDOW}.outside`, ITS = QUICK_ID.indexOf('.motionai.') < 0;
const LOOSE = !!require('../core/platform/hostWin').LOOSE && ITS, SOFT = !!require('../core/platform/hostWin').SOFT && ITS;

const send = (cs, type, data) => { try { const e = new CSEvent(type, 'APPLICATION'); e.data = data; cs.dispatchEvent(e); } catch (_) { /* preview */ } };

/**
 * The page's side of the window's shape (v1.27.2). The panel that heard the shortcut has a helper that is already
 * running and holds the window invisible until the wheel is painted (core/platform/hotkeyWin.js), so the page tells
 * it. When nobody answers (the window was opened from the menu, or by an older MOE plugin) the page starts its own helper, as before.
 */
function windowOf(cs, startOwn, wait = 500) {
  let own = null, direct = null, last = '', edge = '', loose = null, drawn = null, timer = null, heard = false, gone = false, acks = [];
  const NOTHING = '0,0,1,1,0', frames = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
  /** Said, and heard by the panel that holds the window - or nobody answered in `ms`. */
  const said = (ms) => new Promise((ok) => { const f = () => { clearTimeout(t); acks = acks.filter((x) => x !== f); ok(); }, t = setTimeout(f, ms); acks.push(f); });
  const heardIt = () => { heard = true; clearTimeout(timer); timer = null; acks.slice().forEach((f) => f()); };
  if (cs.addEventListener) cs.addEventListener(HEARD, heardIt);
  /** To the helper: this page's own (ALONE), else the panel that holds the shortcut. */
  const tell = (line) => { if (direct && direct(line)) setTimeout(heardIt, 0); else send(cs, WINDOW, line); };
  const say = (line) => { tell(line); if (!heard && !own && !timer) timer = setTimeout(() => { timer = null; if (heard || own) return; own = startOwn(); put(); }, wait); };
  const put = () => { if (own && last) { if (last === 'all') own.clear(); else own.set(drawn); } };
  return {
    /** rim: the smooth edge of this outline (softEdge.js), or nothing. */
    shape(parts, rim) { const s = require('../core/platform/shapeWin').spec(parts), r = rim || ''; if (!s || (s === last && r === edge)) return; last = s; edge = r; drawn = parts; if (r) tell(r); say(`shape ${s}`); put(); if (gone && s !== NOTHING) { gone = false; frames(() => tell('ready')); } },
    /** v1.48 this page starts its helper now, whoever answers. */
    takeOver() { if (own) return; clearTimeout(timer); timer = null; own = startOwn(); },
    /** v1.33 this page holds the helper now: it is told first, and directly. */
    holdBy(f) { direct = f; },
    /** STAY: what is drawn from here on is the next wheel, out of sight until the shortcut. false = nobody holds the window. */
    park() { let ok = false; gone = false; last = ''; const p = new Promise((done) => { const f = () => { ok = true; clearTimeout(t); acks = acks.filter((x) => x !== f); done(true); }, t = setTimeout(() => { acks = acks.filter((x) => x !== f); done(ok); }, 400); acks.push(f); }); tell('park'); return p; },
    /** v1.34 another page holds the helper, and this window was opened by hand: its frame goes. */
    adopt() { send(cs, WINDOW, 'adopt'); },
    /** v1.48 the wheel that waited is asked for by hand: shown when its next picture is painted. */
    byHand() { tell('show'); },
    /** v1.49 a click anywhere else closes what is on the screen (the wheel), or does not (its settings). */
    loosen(on) { if (!LOOSE || on === loose) return; loose = on; tell(on ? 'loose' : 'firm'); },
    /** v1.51 the page hears the keyboard itself: the helper lets the letters go. */
    mine() { if (LOOSE) tell('mine'); },
    painted() { frames(() => tell('ready')); },
    /** v1.28.2 invisible at once, before anything After Effects has to do (hotkeyWin Hide); what is drawn next is shown when it is painted. */
    hide() { if (gone) return Promise.resolve(); gone = true; last = ''; const p = said(120); tell('hide'); return p; },
    heard: said,
    clear() { last = 'all'; say('shape all'); put(); },
    /** How solid the window is (hotkeyWin.alphaFor). An older holder does not know the line and keeps its own number. */
    alpha(n) { tell(`alpha ${n}`); },
    ready() { tell('ready'); },
    // the window is opened again: say the shape again even when it is the same, to a helper that has forgotten it
    again() { heard = false; gone = false; last = ''; loose = null; },
    stop() { clearTimeout(timer); if (own) own.stop(); }
  };
}

/** how: 'lifted' = the helper has shown the waiting wheel already; 'warm' = make it ready, out of sight. */
function openQuick(cs, app, how) {
  const id = `${how === 'warm' ? 'w' : how === 'lifted' ? 'l' : 'p'}${Date.now()}`; // one press: the page answers it once, however often it hears of it
  if (app) { try { app.services.store.set(QUICK_CTX, { at: Date.now(), id, ctx: app.state.get().ctx || null }); } catch (_) { /* the store is optional */ } }
  if (how === 'lifted') { send(cs, SHOW, id); setTimeout(() => send(cs, SHOW, id), 120); return; }
  try { cs.requestOpenExtension(QUICK_ID, ''); } catch (_) { /* not in a panel */ }
  /* v1.27.2: After Effects keeps the page of a closed window alive, and it used to be asked for the wheel once, 350 ms
     after the press: 350 ms of a black window. Now it is asked at once, and again in case it was not listening yet. */
  send(cs, SHOW, id); // not on a timer: a page nobody sees gets its timers once a second
  for (const ms of [60, 160, 350]) setTimeout(() => send(cs, SHOW, id), ms);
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
function openFor(cs, app, how) {
  const where = ((app.services.settings.get().ui.pie || {}).globalTarget) || 'window';
  if (where === 'panel') openInPanel(cs, app); else openQuick(cs, app, how);
}

/*
 * MOE Panels edition: several small panels may be open at once, and only ONE of them may hold the global shortcut
 * (a second RegisterHotKey of the same keys fails, and the shortcut would open MOE Quick twice). The panels share the
 * data folder, so the holder writes a claim there and renews it; another panel takes over only when the claim is
 * older than CLAIM_MS (its panel was closed). One panel alone behaves exactly as before.
 */
const CLAIM_KEY = 'quick-listener';
const CLAIM_MS = 15000;
/* v1.48 MOE Quick's own pages take the shortcut from another MOE plugin (it may be an older version, whose helper leaves the frame on); that one lets go when it looks again. */
const OWN = /^(quick|window):/;
/** Another MOE plugin holds the shortcut now. */
function foreign(services, now = Date.now()) { let c = null; try { c = services.store.get(CLAIM_KEY, null); } catch (_) { /* nobody */ } return !!c && now - c.at < CLAIM_MS && !OWN.test(c.token); }

/** A claim in the shared data folder that one panel holds at a time. `key` / `ms` default to the shortcut's
    claim; v1.11.1 uses the same mechanism for the one panel that reads the context in the background (ctxShare.js). */
function claimer(services, who, now = () => Date.now(), key = CLAIM_KEY, ms = CLAIM_MS, own = null) {
  const token = `${who}:${Math.random().toString(36).slice(2, 10)}`;
  const read = () => { try { return services.store.get(key, null); } catch (_) { return null; } };
  return {
    token,
    /** true when this panel holds (or just took) the shortcut */
    take() {
      const c = read();
      if (c && c.token !== token && now() - c.at < ms && !(own && !own.test(c.token))) return false;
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
  if (!deps.alone && !quickInstalled(cs)) { app.services.logger.info('quick', 'MOE Quick is not installed: no global shortcut'); return { stop() {}, holds: () => false }; }
  const c = claimer(app.services, deps.who || 'panel', deps.now, undefined, undefined, STAY && OWN.test(`${deps.who}:`) ? OWN : null);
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
  const alone = deps.alone || null; // v1.33 the wheel's own page: its window is open already, and it is told without the bus of events
  let hk = { tell: () => false, stop() {} }, over = false, turn = 0, warmed = !!alone, again = 0;
  const tell = (l) => hk.tell(l);
  let onRequest = () => { tell('open'); openQuick(cs, app); };
  if (cs.addEventListener) cs.addEventListener(REQUEST, (e) => onRequest(e));
  if (cs.addEventListener) cs.addEventListener(WINDOW, (e) => { if (tell(e && e.data)) send(cs, HEARD, 'ok'); });
  if (cs.addEventListener) cs.addEventListener(RENEW, () => { if (!over) apply(); });
  /* The first wheel is made ready out of sight. Opening its window takes the keyboard for a moment, so never while the person may be typing in After Effects
     (docs/features/FOCUS_GATE.md): when this panel has the keyboard, or when the program has just started (the helper knows, hotkeyWin Young). Else the first
     press opens it the old way, and it waits from then on. */
  let up = false;
  const mayWarm = () => STAY && up && !warmed && !over && ((services.settings.get().ui.pie || {}).globalTarget || 'window') === 'window';
  const warm = () => { if (mayWarm()) tell(require('./ui/dom').ownsFocus() ? 'warm now' : 'warm'); };
  const warmSoon = (mine, n) => { const t = setTimeout(() => { if (mine !== turn || !mayWarm()) return; warm(); if (n < 11) warmSoon(mine, n + 1); }, n ? 5000 : deps.warmAfter === undefined ? 1200 : deps.warmAfter); if (t.unref) t.unref(); };
  const atPanel = () => { if (mayWarm()) setTimeout(warm, 400); };
  if (typeof window !== 'undefined' && STAY) window.addEventListener('focus', atPanel);
  const apply = () => {
    /* v1.0.2: the default is Ctrl+Shift+Space (the owner, after his own test). Ctrl+Alt+Space was the default and
       RegisterHotKey refused it on his machine with FAIL 1409 - another program already holds it - which is a quiet
       way to ship a shortcut that does nothing. Both are still in the list in Settings. */
    const combo = ((services.settings.get().ui.pie || {}).globalKey) || require('../core/platform/hostWin').COMBOS[0];
    const bare = ((services.settings.get().ui.pie || {}).bare) !== false;
    // v1.28.2: the helper that is running changes its shortcut itself, at once (a new one takes seconds to compile)
    if (combo !== 'off' && hk.key && hk.bare === bare && hk.combo !== combo && hk.key(combo)) { hk.asked = combo; return; }
    const mine = ++turn; hk.stop(); warmed = !!alone; up = false; // a new helper knows of no waiting wheel
    hk = require('../core/platform/hotkeyWin').start({
      combo, spawn: deps.spawn || require('child_process').spawn, platform: deps.platform || process.platform,
      // v1.0.2: bare = no frame, no title bar, no background — only the wheel and its search float over After
      // Effects. The helper does it from outside (the page cannot), so it is a switch here, not a stylesheet.
      bare,
      // v1.28: only MOE Quick's own plugin has the number; the full panel's Quick stays as it was
      alpha: QUICK_ID.indexOf('.motionai.') < 0 ? require('../core/platform/hotkeyWin').alphaFor(require('./ui/quickSettings').own(app).glass) : undefined,
      // v1.14.1: the shortcut is the user's own act — the panel may read for it for a moment (shell.js gate, intentAt)
      onSent: (why) => { if (app.quickSent) app.quickSent(why); }, // MOE Quick for Premiere: its own shortcut was pressed, or not
      onKey: (lifted) => { app.intentAt = Date.now(); warmed = true; if (alone) { alone.show(lifted); return; } openFor(cs, app, lifted ? 'lifted' : ''); },
      onWarm: () => { warmed = true; openQuick(cs, app, 'warm'); },
      onBlocks: () => { services.logger.warn('quick', 'the waiting window takes clicks: closed instead'); send(cs, BLOCKS, 'close'); },
      onOutside: () => { if (alone) alone.outside(); else send(cs, OUTSIDE, 'close'); },
      onTyped: (vk) => { if (alone) alone.typed(vk); else send(cs, TYPED, String(vk)); },
      onShown: (l) => services.logger.info('quick', l), // how long from the press to the picture
      // v1.0.2: the helper answers a second or two after the page drew Settings, so the line there ("Listening: …" /
      // "Not listening: …") kept the state it had at render time — it read "Not listening: stopped." while the
      // shortcut was working. The state belongs on screen the moment it changes.
      onState: (st) => { if (mine !== turn) return;
        if (alone && !over && (st.on || /taken/.test(st.reason || ''))) alone.up();
        if (st.stopped && !over && again < 2) { again++; const t = setTimeout(() => { if (mine === turn && !over) apply(); }, 1500); if (t.unref) t.unref(); }
        if (STAY && bare && (st.on || /taken/.test(st.reason || ''))) { up = true; warmSoon(mine, 0); }
        const want = hk.asked; hk.asked = null;
        if (want && !st.refused) hk.combo = want;
        // refused: the shortcut that works is the one in the settings again
        if (st.refused && !over) { const ui = services.settings.get().ui; services.settings.update({ ui: { pie: Object.assign({}, ui.pie, { globalKey: hk.combo }) } }); }
        app.quickKey = Object.assign({ at: Date.now() }, st); if (!over) { try { services.store.set(KEY_STATE, { combo: hk.combo || combo, on: !!st.on, reason: st.reason || '', refused: st.refused || '', at: Date.now() }); } catch (_) { /* only the word beside the shortcut */ } send(cs, CHANGED, 'key'); } services.logger.info('quick', `global shortcut ${st.on ? `on (${st.label})` : `off: ${st.reason}`}`); if (app.scheduleRender) app.scheduleRender(); }
    });
    hk.combo = combo; hk.bare = bare;
  };
  apply();
  app.applyQuickKey = apply; app.quickTell = tell;
  if (typeof window !== 'undefined') window.addEventListener('beforeunload', () => hk.stop());
  return { stop: () => { over = true; turn++; hk.stop(); if (typeof window !== 'undefined' && window.removeEventListener) window.removeEventListener('focus', atPanel); onRequest = () => {}; app.applyQuickKey = null; app.quickKey = null; } };
}

/** After a change of the shortcut: this panel's own helper, or the panel that holds it. */
function renew(app, cs) { if (app.applyQuickKey) app.applyQuickKey(); else if (cs && cs.dispatchEvent) send(cs, RENEW, 'key'); }
/** After any change in Quick's settings: its other page reads them again. */
function changed(cs, who) { if (cs && cs.dispatchEvent) send(cs, CHANGED, who); }

module.exports = { STAY, LOOSE, SOFT, OUTSIDE, TYPED, foreign, BLOCKS, renew, changed, RENEW, CHANGED, KEY_STATE, windowOf, WINDOW, HEARD, quickInstalled, claimer, CLAIM_KEY, CLAIM_MS, attach, openQuick, openInPanel, openFor, QUICK_ID, PANEL_ID, REQUEST, SHOW, QUICK_CTX };
