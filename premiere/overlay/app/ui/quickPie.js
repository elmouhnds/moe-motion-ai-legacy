'use strict';
/** The wheel's eight in Premiere Pro (the shared pages ask here what a slice holds; extension/app/ui/quickPie.js is After Effects'). */
const C = require('../../core/pr/commands'), R = require('../../core/pr/run'), W = require('./host');
const MODES = [['ae', W.app, `${W.app}’s own commands, by what is selected, with their shortcuts`], ['mine', 'My pie', 'The same eight every time: any command, effect or transition']];
const modeHere = (app, pie) => ((pie || {}).qmode === 'mine' ? 'mine' : 'ae');
const CS = () => require('./quickCases');
/** The page of the eight: music without the link, and the endings, are the sound's. */
const kindHere = (app, ctx) => { const k = C.kindOf(ctx); return k === 'audio' || k === 'ends' ? 'sound' : k; };
function slotsHere(app, kind, pie) {
  if (modeHere(app, pie) === 'mine') return Array.from({ length: 8 }, (_, i) => ((pie || {}).mine || [])[i] || null);
  const own = CS().ownOf(kind, pie); if (own) return own;
  const l = (C.SETS[kind] || C.SETS.none).slice(), nest = l.indexOf('ae:Nest...');
  if (nest >= 0 && !C.keyFor('Nest...', app ? R.keysOf(app) : null)) l[nest] = 'ae:Unlink'; // Nest has no shortcut in Premiere until the person gives it one
  return l;
}
const refOf = (it) => it.ref || it.id || null;
/** What the answer says before the run has said more (core/pr/run.js writes the rest). */
const picked = (app, x) => ({ name: x.label || x.name, on: '', undo: false });
const catalog = (app) => C.COMMANDS.map(([n, label]) => { const k = C.keyFor(n, app ? R.keysOf(app) : null); return { ref: `ae:${n}`, group: W.app, label: k ? `${C.base(n)} · ${k}` : label }; });
module.exports = { MODES, modeOf: (p) => modeHere(null, p), kindHere, modeHere, slotsHere, slotsForKind: (kind, pie) => slotsHere(null, kind, pie), slotsFor: (app, ctx, pie) => slotsHere(app, C.kindOf(ctx), pie), refOf, picked, catalog };
