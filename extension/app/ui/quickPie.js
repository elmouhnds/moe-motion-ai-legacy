'use strict';
/**
 * MOE Quick's own pie (v1.12 — the owner: "a separate Q pie that installs on its own, whose default settings are
 * After Effects' own shortcuts, and smart ones").
 *
 * The default pie is After Effects itself: eight of its own menu commands, picked by what is selected (keyframes,
 * one layer, several layers, text, shapes, nothing), each slice showing the keyboard shortcut After Effects gives it,
 * so the pie is also the cheat sheet. A command runs only through the registered tool quick.runCommand, which finds
 * it again by NAME in this After Effects (never a numeric id) — a name this After Effects does not know is said, not
 * guessed.
 *
 *   mode 'ae'    (default) After Effects' commands, smart by selection
 *   mode 'moe'   MOE's own smart set (actions.SETS)
 *   mode 'mine'  the user's eight (any MOE action or After Effects command)
 *
 * The shortcuts are After Effects' DEFAULT Windows shortcuts as Adobe publishes them; a user who changed theirs in
 * Edit › Keyboard Shortcuts sees the default here.
 */
const A = require('./actions');
const SC = require('./scope');
const PICS = require('./quickPictures');

/* [menu name (as After Effects names it), label, default Windows shortcut or '', icon, needs] —
   v1.29: the library (quickPictures.js) adds the rest; what this After Effects does not know is not offered.
   needs: 'any' nothing · 'keys' selected keyframes · 'layer' ≥ 1 layer · 'text' a text layer · 'comp' an open comp */
const COMMANDS = [
  ['Easy Ease', 'Easy Ease', 'F9', 'ease', 'keys'],
  ['Easy Ease In', 'Easy Ease In', 'Shift+F9', 'easeCurve', 'keys'],
  ['Easy Ease Out', 'Easy Ease Out', 'Ctrl+Shift+F9', 'easeCurve', 'keys'],
  ['Toggle Hold Keyframe', 'Hold Keyframe', 'Ctrl+Alt+H', 'kHold', 'keys'],
  ['Time-Reverse Keyframes', 'Reverse Keys', '', 'reverse', 'keys'],
  ['Convert Expression to Keyframes', 'Expression to Keys', '', 'expr', 'layer'],
  ['Select All', 'Select All', 'Ctrl+A', 'cursor', 'comp'],
  ['Deselect All', 'Deselect All', 'Ctrl+Shift+A', 'x', 'comp'],
  ['Pre-compose...', 'Pre-compose', 'Ctrl+Shift+C', 'layers', 'layer'],
  ['Duplicate', 'Duplicate', 'Ctrl+D', 'clone', 'layer'],
  ['Split Layer', 'Split Layer', 'Ctrl+Shift+D', 'scissors', 'layer'],
  ['Center Anchor Point in Layer Content', 'Centre Anchor', 'Ctrl+Alt+Home', 'anchor', 'layer'],
  ['Fit to Comp', 'Fit to Comp', 'Ctrl+Alt+F', 'resize', 'layer'],
  ['Fit to Comp Width', 'Fit Width', 'Ctrl+Alt+Shift+H', 'moveLR', 'layer'],
  ['Time-Reverse Layer', 'Reverse Layer', 'Ctrl+Alt+R', 'reverse', 'layer'],
  ['Enable Time Remapping', 'Time Remap', 'Ctrl+Alt+T', 'clock', 'layer'],
  ['Freeze Frame', 'Freeze Frame', '', 'snowflake', 'layer'],
  ['Sequence Layers...', 'Sequence Layers', '', 'stagger', 'layer'],
  ['Create Shapes from Text', 'Shapes from Text', '', 'shapes', 'text'],
  ['Create Masks from Text', 'Masks from Text', '', 'type', 'text'],
  ['Trim Comp to Work Area', 'Trim Comp', 'Ctrl+Shift+X', 'scissors', 'comp'],
  ['Null Object', 'New Null', 'Ctrl+Alt+Shift+Y', 'target', 'comp'],
  ['Solid...', 'New Solid', 'Ctrl+Y', 'square', 'comp'],
  ['Adjustment Layer', 'Adjustment', 'Ctrl+Alt+Y', 'grade', 'comp'],
  ['Shape Layer', 'New Shape', '', 'shapes', 'comp'],
  ['Text', 'New Text', 'Ctrl+Alt+Shift+T', 'type', 'comp'],
  ['Camera...', 'New Camera', 'Ctrl+Alt+Shift+C', 'camera', 'comp'],
  ['Composition Settings...', 'Comp Settings', 'Ctrl+K', 'gear', 'comp'],
  ['Add to Render Queue', 'Render Queue', 'Ctrl+M', 'download', 'comp']
].concat(PICS.COMMANDS.map(([name, label, keys, ic, needs]) => [name, label, keys, `lu-${PICS.iconOf(ic)}`, needs]));
/* the quiet colour of a new one (quickLooks.famOf); the rest are 'place' */
const FAM = { 'Convert Audio to Keyframes': 'key', 'Keyframe Velocity...': 'key', 'Lift Work Area': 'time', 'Extract Work Area': 'time', 'Time Stretch...': 'time',
  'Keyframe Interpolation...': 'key', 'Rove Across Time': 'key', 'Reveal Properties with Keyframes': 'key', 'Add Expression': 'key', 'Frame Mix': 'time', 'Scene Edit Detection...': 'time',
  'Import File...': 'make', 'New Folder': 'make', 'Create Nulls From Paths': 'make', 'Light...': 'make', 'New Mask': 'make', 'New Composition...': 'make', 'Create Shapes from Vector Layer': 'make', 'Auto-trace...': 'make' };
const BY = new Map(COMMANDS.map((c) => [c[0], c]));

/* Eight directions per selection (N, NE, E, SE, S, SW, W, NW) — opposites face each other. */
const SETS = {
  keys: ['Easy Ease', 'Easy Ease Out', 'Toggle Hold Keyframe', 'Deselect All', 'Time-Reverse Keyframes', 'Easy Ease In', 'Convert Expression to Keyframes', 'Select All'],
  layer: ['Pre-compose...', 'Center Anchor Point in Layer Content', 'Split Layer', 'Enable Time Remapping', 'Duplicate', 'Fit to Comp', 'Freeze Frame', 'Time-Reverse Layer'],
  layers: ['Pre-compose...', 'Center Anchor Point in Layer Content', 'Sequence Layers...', 'Trim Comp to Work Area', 'Duplicate', 'Fit to Comp', 'Split Layer', 'Null Object'],
  text: ['Create Shapes from Text', 'Center Anchor Point in Layer Content', 'Pre-compose...', 'Split Layer', 'Create Masks from Text', 'Fit to Comp Width', 'Duplicate', 'Time-Reverse Layer'],
  shapes: ['Center Anchor Point in Layer Content', 'Pre-compose...', 'Split Layer', 'Enable Time Remapping', 'Duplicate', 'Fit to Comp', 'Freeze Frame', 'Time-Reverse Layer'],
  shapesMany: ['Pre-compose...', 'Center Anchor Point in Layer Content', 'Sequence Layers...', 'Trim Comp to Work Area', 'Duplicate', 'Fit to Comp', 'Split Layer', 'Null Object'],
  none: ['Solid...', 'Null Object', 'Shape Layer', 'Add to Render Queue', 'Text', 'Adjustment Layer', 'Camera...', 'Composition Settings...']
};
const MODES = [['ae', 'After Effects', 'After Effects’ own commands, by what is selected, with their shortcuts'], ['moe', 'MOE', 'MOE’s own one-click tools, by what is selected'], ['mine', 'My pie', 'The same eight every time — any MOE tool or After Effects command']];

const ref = (name) => `ae:${name}`;
const CS = () => require('./quickCases');

/** Pure: the eight refs for this selection kind and pie settings. */
/** Quick's own mode (ui.pie.qmode) — kept apart from the full panel's in-panel pie (ui.pie.mode). */
function modeOf(pie) {
  const p = pie || {};
  if (p.qmode === 'ae' || p.qmode === 'moe' || p.qmode === 'mine') return p.qmode;
  return p.mode === 'mine' ? 'mine' : 'ae';
}
function slotsForKind(kind, pie) {
  const p = pie || {};
  const m = modeOf(p);
  if (m === 'mine' && Array.isArray(p.mine) && p.mine.some(Boolean)) return Array.from({ length: 8 }, (_, i) => p.mine[i] || null);
  if (m === 'moe') return (A.SETS[kind] || A.SETS.none).slice();
  const own = CS().ownOf(kind, p); // v1.50 (docs/features/QUICK_CASES.md) the person's own eight for this selection
  return own || (kind === 'audio' ? CS().sound() : (SETS[kind] || SETS.none).map(ref));
}
/**
 * v1.25 (docs/features/QUICK_REACH.md): the mode this computer can show. MOE's own set needs a MOE plugin beside Quick.
 */
function modeHere(app, pie) {
  const m = modeOf(pie), r = SC.reach(app);
  return m === 'moe' && r && !r.length ? 'ae' : m;
}
/** The eight here: MOE's set keeps the tools that are installed and fills the rest from the installed plugins' own pies, then with After Effects' commands. */
function slotsHere(app, kind, pie) {
  const m = modeHere(app, pie), r = SC.reach(app), list = slotsForKind(kind, Object.assign({}, pie, { qmode: m }));
  // another maker's effect gets the picture of its category: that is in the catalogue, read only when a slice needs it
  if (list.some((x) => x && x.indexOf('fx:') === 0 && !PICS.known(x.slice(3, x.lastIndexOf('|')), x.slice(x.lastIndexOf('|') + 1)))) { try { PICS.learn(require('./quickSearch').catalogOf(app).data.effects); } catch (_) { /* the general picture */ } }
  if (m !== 'moe' || !r) return list;
  const fits = (x) => { const a = x && !/^(nav|cmd):/.test(x) && A.resolve(x); return !!a && !SC.missing(app, a); };
  const out = list.map((x) => (fits(x) ? x : null)), sets = r.map((p) => SC.pieSet(p, kind) || []), own = (SETS[kind] || SETS.none).map(ref);
  for (let i = 0; i < 8; i++) {
    if (out[i]) continue;
    const pool = sets.map((s) => s[i]).concat(...sets);
    out[i] = pool.find((x) => fits(x) && !out.includes(x)) || own.find((x) => !out.includes(x)) || null; // no more of MOE's: After Effects' own
  }
  return out;
}
/** What is selected, in one word; only sound is a word of MOE Quick's own plugin (the full panel's Quick stays as it was). */
function kindHere(app, ctx) { const k = A.profile(ctx); return k !== 'keys' && k !== 'none' && app && SC.quickAlone(app) && CS().isSound(ctx) ? 'audio' : k; }
function slotsFor(app, ctx, pie) { return slotsHere(app, kindHere(app, ctx), pie); }

/** Pure: is a command possible on this selection? → { ok, hint } */
function readyOn(needs, ctx) {
  const c = ctx || {};
  if (needs === 'any') return { ok: true };
  if (!c.comp) return { ok: false, hint: 'open a comp' };
  const keys = (c.properties || []).reduce((n, p) => n + ((p.selectedKeys || []).length), 0);
  const layers = (c.layers || []).filter((l) => !/^(camera|light)$/.test(l.type));
  if (needs === 'keys' && !keys) return { ok: false, hint: 'select keyframes' };
  if (needs === 'layer' && !layers.length) return { ok: false, hint: 'select a layer' };
  if (needs === 'text' && !layers.some((l) => l.type === 'text')) return { ok: false, hint: 'select a text layer' };
  return { ok: true };
}

/** The name this After Effects knows ("..." or "…"), from the catalogue once it is read. */
function knownName(app, name) {
  try {
    const cat = require('./quickSearch').catalogOf(app).data;
    if (!cat) return name;
    const base = name.replace(/(\.\.\.|…)$/, '');
    return cat.commands.find((c) => c.replace(/(\.\.\.|…)$/, '') === base) || name;
  } catch (_) { return name; }
}

/* v1.26 a slice of My pie may hold an effect or a preset: `fx:<match name>|<name>` · `pr:<the .ffx file>`. */
const refOf = (it) => (it.kind === 'ae-effect' ? `fx:${it.matchName}|${it.name}` : it.kind === 'ae-preset' ? `pr:${it.path}` : it.kind === 'ae-command' ? ref(it.command) : it.ref || null);
function resolveItem(r) {
  const fx = r.indexOf('fx:') === 0, body = r.slice(3), cut = body.lastIndexOf('|');
  const it = fx ? { kind: 'ae-effect', matchName: cut > 0 ? body.slice(0, cut) : body, name: cut > 0 ? body.slice(cut + 1) : body } : { kind: 'ae-preset', path: body, name: body.split(/[\\/]/).pop().replace(/\.ffx$/i, '') };
  if (!body) return null;
  return { id: r, label: (fx && PICS.SHORT[it.name]) || it.name, icon: PICS.of(r).icon, where: 'After Effects', kbd: null, hint: fx ? 'After Effects effect' : 'Animation preset',
    tool: fx ? 'quick.applyEffect' : 'quick.applyPreset', args: fx ? { matchName: it.matchName, effectName: it.name } : { path: it.path, presetName: it.name },
    ready: (app) => readyOn('layer', app.state.get().ctx), run: (app) => require('./quickSearch').runAe(app, it, {}) };
}

/* Menu commands Ctrl+Z does not take back, or that nobody has seen it take back: they change the selection, the clipboard, a view, a
   file or a list outside the comp, or go on working after the command (tracking). The answer promises nothing for them. */
const NO_UNDO = ['Select All', 'Deselect All', 'Add to Render Queue', 'Copy', 'Copy Expression Only', 'Copy with Property Links', 'Open Layer', 'Open Layer Source', 'Reveal Layer Source in Project', 'Reveal in Project',
  'Reduce Project', 'Remove Unused Footage', 'Consolidate All Footage', 'Track Camera', 'Track Motion', 'Stabilize Motion', 'Increment and Save', 'Save', 'Scripts']
  // v1.36: nobody has seen these taken back yet
  .concat(require('./quickPicturesMore').NAMES);
const base = (n) => String(n || '').replace(/(\.\.\.|…)$/, '');
const many = (n, w) => (n ? `on ${n} ${w}${n > 1 ? 's' : ''}` : '');
/** v1.26: what the wheel's answer says after a run: the name, on what, and whether Ctrl+Z takes it back. x = a slice's
    action or a search result. Only what is known before the run; a command that opens its own window promises nothing. */
function picked(app, x, mods) {
  const c = app.state.get().ctx || {}, nl = (c.layers || []).length, nk = (c.properties || []).reduce((n, p) => n + ((p.selectedKeys || []).length), 0);
  const name = x.label || x.name, args = x.args || {}, command = x.command || args.command;
  // v1.27 a name with its number: Easy Ease lands on keys, the rest on layers
  if (x.spec) return { name, on: mods && mods.adjustment && x.spec.matchName && !x.spec.prop ? 'on a new adjustment layer' : x.spec.sides ? many(nk, 'key') : many(nl, 'layer'), undo: true };
  if (x.matchName || args.matchName) return { name, on: mods && mods.adjustment ? 'on a new adjustment layer' : many(nl, 'layer'), undo: true };
  if (x.path || args.path) return { name, on: many(nl, 'layer'), undo: true };
  if (command) {
    const k = COMMANDS.find((q) => base(q[0]) === base(command)), asks = /(\.\.\.|…)$/.test(command) || (!!k && /\.\.\.$/.test(k[0]));
    return { name, on: k && !asks ? (k[4] === 'keys' ? many(nk, 'key') : k[4] === 'layer' || k[4] === 'text' ? many(nl, 'layer') : '') : '', undo: !!k && !asks && !NO_UNDO.includes(k[0]) };
  }
  const tool = x.tool ? app.services.registry.get(x.tool) : null;
  return { name, on: '', undo: !!tool && /undo/.test(tool.recovery || '') };
}

/** An `ae:` ref → the same action shape as actions.resolve, or null. */
function resolve(r) {
  if (r && /^(fx|pr):/.test(r)) return resolveItem(r);
  if (!r || r.indexOf('ae:') !== 0) return null;
  const name = r.slice(3);
  const c = BY.get(name) || COMMANDS.find((x) => base(x[0]) === base(name)); // "Solid..." and "Solid…" are one
  const [, label, keys, ic, needs] = c || [name, name.replace(/(\.\.\.|…)$/, ''), '', 'menu', 'comp'];
  return { id: r, label, icon: ic, fam: c && FAM[c[0]], where: 'After Effects', kbd: keys || null, hint: keys ? `After Effects: ${keys}` : 'After Effects menu command', tool: 'quick.runCommand', args: { command: name },
    ready: (app) => readyOn(needs, app.state.get().ctx),
    run: (app) => require('./quickSearch').runAe(app, { kind: 'ae-command', command: knownName(app, name), name: label }) };
}

/** Everything My pie may hold from After Effects (Quick's slot picker). */
function catalog(app) {
  // a command of the library is offered once this After Effects has said it knows the name
  const cat = app && require('./quickSearch').catalogOf(app).data, has = new Set(((cat && cat.commands) || []).map(base));
  return COMMANDS.filter((c, i) => i < COMMANDS.length - PICS.COMMANDS.length || !app || has.has(base(c[0]))).map(([name, label, keys]) => ({ ref: ref(name), group: 'After Effects', label: keys ? `${label} · ${keys}` : label }));
}

module.exports = { refOf, picked, COMMANDS, SETS, MODES, modeOf, modeHere, slotsHere, kindHere, slotsFor, slotsForKind, readyOn, resolve, catalog, knownName };
