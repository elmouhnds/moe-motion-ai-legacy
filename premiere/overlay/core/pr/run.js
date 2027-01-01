'use strict';
/**
 * One thing done in Premiere Pro, and what is honestly known of it.
 *   1. the link (Adobe's UXP API): one Ctrl+Z, and read back;  2. ExtendScript for reading the selection and for a clip's own numbers
 *   (Premiere 25.0 to 25.5 have no UXP);  3. Premiere's own shortcut. An effect or a transition by name needs the link.
 */
const C = require('./commands');
const oops = (code, message) => Object.assign(new Error(message), { code });
const NEED = 'Effects are not ready in this Premiere Pro. Close it and open it again (they need version 25.6 or newer)';
const clips = (n) => `${n} clip${n === 1 ? '' : 's'}`;
/** "on 2 of 3 clips" */
const on = (r) => { const d = r.done || 0, all = d + (r.skipped || 0); return d ? `on ${all > d ? `${d} of ${clips(all)}` : clips(d)}` : ''; };
let mine = {}; // the person's own shortcuts, as last read
const keysOf = (app) => { if (app) try { mine = app.services.store.get('pr-keys', {}) || {}; } catch (_) { /* as they were */ } return mine; };

/** ExtendScript: fixed functions of premiere/host/pr.jsx, a name and plain values, never a script made from data. */
function es(app, fn, args = []) {
  const cs = app.env.cs, root = app.services.rootPath, q = (v) => (typeof v === 'number' ? String(v) : JSON.stringify(String(v)).replace(/[\u007f-\uffff]/g, (c) => `\\u${(`000${c.charCodeAt(0).toString(16)}`).slice(-4)}`));
  const ask = (s) => new Promise((ok, no) => { const t = setTimeout(() => no(oops('SLOW', 'Premiere Pro did not answer')), 9000); cs.evalScript(s, (r) => { clearTimeout(t); ok(String(r)); }); });
  return (async () => {
    if (es.ready !== cs) { /* loaded for this page, not for another one */ const r = await ask(`$.evalFile(${q(`${root}/host/pr.jsx`)}); typeof MOE_pr`); if (r !== 'function') throw oops('NO_HOST', 'Premiere Pro did not load MOE Quick’s script'); es.ready = cs; }
    let j; const text = await ask(`MOE_pr(${[fn].concat(args).map(q).join(',')})`);
    try { j = JSON.parse(text); } catch (_) { es.ready = false; throw oops('NO_HOST', 'Premiere Pro did not answer as expected'); }
    if (!j.ok) throw oops(j.code || 'FAILED', j.error || 'Premiere Pro refused');
    return j.data;
  })();
}

/** What is selected now and where the playhead stands, in the shape the wheel reads. */
async function read(app) {
  const { cleanSel } = require('./link'), L = app.services.link;
  const s = cleanSel(L.linked ? await L.call('read', { here: true }) : await es(app, 'read'));
  return s;
}

/* v1.39 Add Edit is the one everybody presses again and again, and Adobe gives plugins no command for it. Premiere's shortcut is pressed, and then the clips are counted. */
const CUTS = ['Add Edit', 'Add Edit to All Tracks'], LOOKS = [30, 50, 80, 140, 250];
/** How many clips there are, asked behind the wheel that has just come: known before the press, so counting costs a cut no time. */
function count(app) { app.prClips = null; const mine = app.prCount = {}; return es(app, 'clips').then((r) => { if (app.prCount === mine) app.prClips = Number(r.clips); }).catch(() => { /* then the answer says only what was pressed */ }); }
async function cut(app, name) {
  const was = app.prClips; app.prClips = null; app.prCount = null;
  const more = async () => { for (const ms of LOOKS) { await new Promise((ok) => setTimeout(ok, ms)); if (Number((await es(app, 'clips')).clips) > was) return true; } return false; };
  const r = await press(app, name); if (!Number.isFinite(was)) return r;
  const good = { on: 'at the playhead', undo: true };
  let u; try { if (await more()) return good; u = await es(app, 'under'); } catch (_) { return r; }
  if (!u.under) throw oops('NOTHING', 'the playhead is not inside a clip');
  if (u.selected && !u.mine && name === CUTS[0]) throw oops('NOTHING', 'the playhead is not inside the selected clip');
  await press(app, name); // a second cut in the same place does nothing, so it is safe to press again
  try { if (await more()) return good; } catch (_) { return r; }
  throw oops('NOT_CUT', 'Premiere Pro did not cut. Click the timeline, see that the track is not locked, and try again');
}

async function press(app, name) {
  const t = C.keyFor(name, keysOf(app)), k = C.parseKey(t);
  if (!k) throw oops('NO_KEY', `${C.base(name)} has no shortcut in Premiere Pro. Give it one there (Edit › Keyboard Shortcuts), then write it in the wheel’s settings › About › Premiere’s shortcuts`);
  if (app.env.mode === 'panel') throw oops('FROM_WHEEL', 'Run this one from the wheel: Premiere Pro must be in front');
  const w = await require('./keys').press(app, k);
  if (w) throw oops('NOT_SENT', w);
  return { on: `${t.split('+').join(' ')} pressed in Premiere Pro`, undo: false, window: /\.\.\.$/.test(name) };
}

const API = { remove: ['remove', { ripple: true }], clear: ['remove', { ripple: false }], enable: ['enable', {}], marker: ['marker', {}] };
async function command(app, name, v) {
  const c = C.commandOf(name), L = app.services.link;
  if (!c) throw oops('UNKNOWN', name);
  if (CUTS.includes(c[0])) return cut(app, c[0]);
  if (c[6] === 'dissolve' && (L.linked || v !== undefined)) return transition(app, `tr:|${c[0]}`, v); // Premiere's shortcut has one length only
  if (!c[6] || !L.linked) return press(app, c[0]);
  const r = await L.call(API[c[6]][0], API[c[6]][1]);
  return { on: [c[6] === 'enable' ? (r.enabled ? 'enabled' : 'disabled') : '', c[6] === 'marker' ? 'at the playhead' : on(r)].filter(Boolean).join(' '), undo: true, unsure: r.confirmed === false };
}
async function value(app, prop, v) {
  const L = app.services.link, r = L.linked ? await L.call('value', { prop, value: v }) : await es(app, 'value', [prop, v]);
  return { on: `${on(r)}${r.undo > 1 ? ` · ${r.undo} undo steps` : ''}`, undo: !(r.undo > 1) };
}
async function effect(app, ref, v) {
  const L = app.services.link, [m, n] = splitRef(ref), a = v === undefined ? null : C.AMOUNTS[n];
  if (!L.linked) throw oops('NO_LINK', NEED);
  const r = await L.call('effect', { matchName: m, name: n, params: a ? a[0] : [], value: a ? v : null });
  return { on: `${on(r)}${r.missing ? ' · its number was not found' : r.undo > 1 ? ` · ${r.undo} undo steps` : ''}`, undo: !(r.undo > 1) };
}
/** v: its length in frames (v1.44). Where Premiere made another length, the answer says which. */
async function transition(app, ref, v) {
  const L = app.services.link, [m, n] = splitRef(ref);
  if (!L.linked) throw oops('NO_LINK', NEED.replace('Effects', 'Transitions'));
  const cut = C.kindOf(app.state.get().ctx) === 'cut'; // v1.45 there it goes on that cut
  const r = await L.call('transition', Object.assign({ matchName: m, name: n }, v === undefined ? {} : { frames: v }, cut ? { cut } : {})), made = Array.isArray(r.made) ? r.made.map(Number).filter(Number.isFinite) : [];
  return { on: `${cut && r.done === 1 ? 'at this cut' : on(r)}${made.length ? ` · Premiere Pro made it ${made.length > 1 ? `${made[0]} to ${made[made.length - 1]}` : made[0]} frames` : ''}`, undo: true, unsure: r.confirmed === false };
}
/** v1.40 the Pro commands: several things in one press (premiere/uxp/pro.js). The link says what was done and in how many steps. */
async function pro(app, id) {
  const L = app.services.link; if (!L.linked) throw oops('NO_LINK', NEED.replace('Effects', 'Pro commands'));
  const M = require('./music'), r = M.NAMES[id] ? await M.finish(app, id) : await L.call('pro', { id }), steps = Number(r.undo) || 0;
  return { on: `${String(r.note || on(r)).slice(0, 160)}${steps > 1 ? ` · Ctrl Z ${steps} times undoes it` : ''}`, undo: steps === 1 };
}
/** "fx:<match name>|<name>" -> [match name, name] */
const splitRef = (ref) => { const b = ref.slice(3), i = b.lastIndexOf('|'); return i < 0 ? ['', b] : [b.slice(0, i), b.slice(i + 1)]; };

/** Do it, and give the wheel its answer. */
async function run(app, ref, name, v) {
  const S = app.services;
  if (S.executor.running) { app.toast('Still working on the one before', 2500, 'err'); return null; }
  S.executor.running = true;
  if (!app.quickPicked) app.quickPicked = { name };
  const p = app.quickPicked;
  try {
    const k = ref.slice(0, ref.indexOf(':'));
    const r = k === 'ae' ? await command(app, ref.slice(3), v) : k === 'val' ? await value(app, ref.slice(4), v === undefined ? C.VALUES[ref.slice(4)].from : v) : k === 'pro' ? await pro(app, ref.slice(4)) : k === 'fx' ? await effect(app, ref, v) : await transition(app, ref, v);
    p.on = r.unsure ? `Asked Premiere Pro. Check the timeline` : r.on; p.undo = !!r.undo && !r.unsure;
    if (r.window) app.quickPicked = null; else app.toast(`${name}: ${p.on || 'Done'}`, 2600, 'ok'); // its own window opened: no answer over it
    return r;
  } catch (e) {
    S.logger.info('quick', `${ref}: ${e.code || ''} ${e.message}`);
    app.toast(`${name}: ${e.message}`, 5000, 'err');
    return { error: e.message, code: e.code };
  } finally { S.executor.running = false; }
}
module.exports = { run, read, count, es, on, splitRef, keysOf, NEED };
