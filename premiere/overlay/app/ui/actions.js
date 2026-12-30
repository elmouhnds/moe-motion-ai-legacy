'use strict';
/** What a slice of the wheel is in Premiere Pro: `ae:<command>` (the shared pages' word for "the program's own command"), `val:<number>`, `fx:<match name>|<name>`, `tr:<match name>|<name>`. */
const C = require('../../core/pr/commands'), R = require('../../core/pr/run'), PICS = require('./quickPictures'), W = require('./host');
const CONTEXT_LABEL = { picture: 'Picture only', cut: 'On a cut', keys: 'On a keyframe', sound: 'Music', ends: 'Endings', clip: 'One clip', clips: 'Several clips', audio: 'Audio', none: 'Nothing selected' };

/** Pure: is it possible on this selection? A selection that was not read yet refuses nothing. */
function readyOn(needs, ctx) {
  if (needs === 'any' || !ctx) return { ok: true };
  if (ctx.project === false) return { ok: false, hint: 'open a project' };
  if (!ctx.comp) return { ok: false, hint: 'open a sequence' };
  const l = ctx.layers || [];
  if (ctx.cut && !l.length && needs !== 'clip') return { ok: true }; // a transition needs only the cut (v1.45)
  if (needs === 'clip' && !l.length) return { ok: false, hint: 'select a clip' };
  if (needs === 'video' && !l.some((x) => x.type !== 'audio')) return { ok: false, hint: 'select a video clip' };
  if (needs === 'audio' && !l.some((x) => x.type === 'audio')) return { ok: false, hint: 'select an audio clip' };
  return { ok: true };
}
function resolve(r) {
  if (/^pro:/.test(r)) return require('./pro').resolve(r);
  const s = String(r || ''), k = s.slice(0, s.indexOf(':'));
  const make = (o, needs) => Object.assign({ id: s, ref: s, where: W.app, kbd: null, hint: W.app, ready: (app) => readyOn(needs, app.state.get().ctx), run: (app) => R.run(app, s, o.label) }, o);
  if (k === 'ae') {
    const c = C.commandOf(s.slice(3)); if (!c) return null;
    const kbd = C.keyFor(c[0], R.keysOf()) || null;
    return make({ label: c[1], icon: c[3], fam: c[5], soon: !c[6], kbd, hint: kbd ? `${W.app}: ${kbd}` : W.app }, c[4]);
  }
  if (k === 'val') { const v = Object.prototype.hasOwnProperty.call(C.VALUES, s.slice(4)) && C.VALUES[s.slice(4)]; return v ? make({ label: v.name, icon: v.icon, fam: 'key', hint: `Sets it to ${v.from}${v.unit}` }, s === 'val:volume' ? 'audio' : 'video') : null; }
  if (k !== 'fx' && k !== 'tr') return null;
  const [, name] = R.splitRef(s); if (!name) return null;
  const p = k === 'fx' ? PICS.of(s) : null;
  return make({ label: (k === 'fx' && PICS.SHORT[name]) || name, icon: p ? p.icon : 'grade', fam: 'make', hint: k === 'fx' ? 'Effect' : 'Transition' }, 'video');
}
const profile = (ctx) => C.kindOf(ctx);
module.exports = { resolve, readyOn, CONTEXT_LABEL, profile, catalog: () => [], slotsFor: (app, ctx, pie) => require('./quickPie').slotsHere(app, profile(ctx), pie) };
