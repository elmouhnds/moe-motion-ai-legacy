'use strict';
/**
 * Premiere's own shortcut, pressed by the helper that holds MOE Quick's shortcut (hotkeyWin.js "send"). It answers SENT or why not.
 * The panel that holds the helper tells every page (SENT event); a page asks with WINDOW, like for the window's shape.
 */
const QL = require('../../app/quickLauncher');
const SENT = `${QL.WINDOW}.sent`;
const WHY = { front: 'Premiere Pro was not in front. Click its timeline and try again', keys: 'A key or the mouse was still held. Let go and try again', '': '' };
const say = (cs, type, data) => { try { const e = new CSEvent(type, 'APPLICATION'); e.data = data; cs.dispatchEvent(e); } catch (_) { /* preview */ } };
let on = null, wired = null;
function wire(cs) { if (wired === cs || !cs.addEventListener) return; wired = cs; cs.addEventListener(SENT, (e) => { if (on) on(String((e && e.data) || '')); }); }

/** -> '' when Premiere's window got the key, else the reason in words. */
function press(app, key, ms = app.quickAlone ? 9000 : 2600) {
  const cs = app.env.cs, l = `send ${key.mods} ${key.vk}`; wire(cs);
  return new Promise((ok) => {
    const done = (w) => { if (!on) return; on = null; clearTimeout(t); ok(w); };
    const t = setTimeout(() => { const k = app.quickKey, why = k && !k.on && k.reason && !/taken/.test(k.reason) ? k.reason : ''; done(why ? `The Windows helper that presses keys did not start: ${why}` : 'The Windows helper did not answer. Close this window and open it again from Window › Extensions'); }, ms);
    on = (d) => done(d === 'sent' ? '' : WHY[d] || WHY.front);
    // this page holds the helper - and when the wheel has just been opened, it may still be starting: asked again until it takes the line, so it is pressed once
    const go = () => { if (!on || (app.quickTell && app.quickTell(l))) return; if (app.quickAlone) setTimeout(go, 100); else say(cs, QL.WINDOW, l); }; go();
  });
}
/** In the page that holds the helper. */
function hold(app) { app.quickSent = (why) => { const d = why || 'sent'; if (on) on(d); say(app.env.cs, SENT, d); }; }
module.exports = { press, hold, SENT };
