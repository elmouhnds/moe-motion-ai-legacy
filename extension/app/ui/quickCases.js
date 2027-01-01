'use strict';
/**
 * MOE Quick: the eight of each selection (docs/features/QUICK_CASES.md). For every kind of selection a list with most of what is used on it, and the person's
 * own eight out of it (ui.pie.byKind: { text: [8 refs] }). What is not in a list is one search away. MOE Quick's own plugin for After Effects only (host.js cases, scope.quickAlone).
 */
const { h, icon, focusOwn } = require('./dom');
const A = require('./actions');
const Q = () => require('./quickPie'), HOME = () => require('./views/quickHome');
const HERE = typeof require('./host').cases === 'object' ? require('./host').cases : null; // another program's own lists (premiere/overlay)
const E = (n) => `e:${n}`; // an effect, by its English name; the rest are After Effects' menu names
const LAYER = ['Pre-compose...', 'Duplicate', 'Split Layer', 'Center Anchor Point in Layer Content', 'Fit to Comp', 'Fit to Comp Width', 'Fit to Comp Height', 'Center In View', 'Flip Horizontal', 'Flip Vertical', 'Reset', 'Null Object',
  'Motion Blur', '3D Layer', 'New Mask', 'Bring Layer to Front', 'Send Layer to Back', 'Solo', 'Lock', 'Hide Other Video', 'Add Marker', 'Remove All', 'Copy with Property Links', 'Layer Settings...'];
const TIME = ['Enable Time Remapping', 'Freeze Frame', 'Time-Reverse Layer', 'Time Stretch...', 'Trim Comp to Work Area'];
const LOOK = ['Gaussian Blur', 'Glow', 'Drop Shadow', 'Fill', 'Transform'].map(E);
const LISTS = HERE ? HERE.LISTS : {
  none: ['Solid...', 'Null Object', 'Adjustment Layer', 'Shape Layer', 'Text', 'Camera...', 'Light...', 'New Composition...', 'Import File...', 'New Folder', 'Paste', 'Select All', 'Unlock All Layers', 'Composition Settings...', 'Trim Comp to Work Area', 'Crop Comp to Region of Interest',
    'Add to Render Queue', 'Add to Adobe Media Encoder Queue...', 'Show Grid', 'Show Guides', 'Show Rulers', 'Save', 'Save As...', 'Increment and Save', 'Collect Files...', 'Reduce Project', 'Remove Unused Footage', 'Consolidate All Footage', 'Project Settings...', 'Scripts'],
  layer: LAYER.concat(TIME, ['Auto-trace...', 'Create Shapes from Vector Layer', 'Track Motion', 'Track Camera', 'Stabilize Motion', 'Scene Edit Detection...', 'Frame Mix', 'Auto-Orient...', 'Guide Layer', 'Open Layer', 'Open Layer Source', 'Reveal Layer Source in Project'], LOOK,
    ['Lumetri Color', 'Curves', 'Hue/Saturation', 'Tint', 'Motion Tile', 'Turbulent Displace', 'Corner Pin', 'Linear Wipe', 'Echo', 'Posterize Time'].map(E)),
  layers: ['Sequence Layers...'].concat(LAYER, TIME, ['Guide Layer', 'Auto-Orient...', 'Frame Mix', 'Copy', 'Cut', 'Deselect All'], LOOK, ['Lumetri Color', 'Curves', 'Tint', 'Motion Tile', 'Linear Wipe'].map(E)),
  text: ['Create Shapes from Text', 'Create Masks from Text', 'Convert To Editable Text'].concat(LAYER, ['Time-Reverse Layer', 'Convert Expression to Keyframes'], LOOK,
    ['Stroke', 'Gradient Ramp', '4-Color Gradient', 'Bevel Alpha', 'CC Light Sweep', 'Turbulent Displace', 'Wave Warp', 'Roughen Edges', 'Directional Blur', 'Linear Wipe', 'Echo', 'Tint'].map(E)),
  shapes: ['Group Shapes', 'Create Nulls From Paths'].concat(LAYER, ['Enable Time Remapping', 'Freeze Frame', 'Time-Reverse Layer', 'Auto-Orient...', 'Sequence Layers...', 'Copy'], LOOK,
    ['Gradient Ramp', '4-Color Gradient', 'Stroke', 'Roughen Edges', 'Turbulent Displace', 'Wave Warp', 'Bevel Alpha', 'Radial Wipe', 'Linear Wipe', 'CC RepeTile', 'Motion Tile', 'Echo'].map(E)),
  audio: ['Split Layer', 'Convert Audio to Keyframes', 'Add Marker', E('Stereo Mixer'), 'Duplicate', 'Time Stretch...', E('Bass & Treble'), 'Sequence Layers...', 'Enable Time Remapping', 'Time-Reverse Layer', E('Reverb'), E('Delay'), E('High-Low Pass'), E('Parametric EQ'), E('Backwards'),
    E('Flange & Chorus'), E('Modulator'), E('Tone'), 'Pre-compose...', 'Solo', 'Lock', 'Copy', 'Cut', 'Remove All', 'Trim Comp to Work Area', 'Layer Settings...', 'Open Layer', 'Open Layer Source', 'Reveal Layer Source in Project', 'Add to Adobe Media Encoder Queue...'],
  keys: ['Easy Ease', 'Easy Ease In', 'Easy Ease Out', 'Toggle Hold Keyframe', 'Time-Reverse Keyframes', 'Keyframe Velocity...', 'Keyframe Interpolation...', 'Rove Across Time', 'Convert Expression to Keyframes', 'Add Expression', 'Copy Expression Only', 'Copy with Property Links', 'Separate Dimensions',
    'Reveal Properties with Keyframes', 'Save Animation Preset...', 'Copy', 'Cut', 'Paste', 'Duplicate', 'Select All', 'Deselect All', 'Add Marker', 'Motion Blur', 'Frame Mix', 'Auto-Orient...', 'Trim Comp to Work Area', 'Pre-compose...', 'Null Object']
};
const CASES = HERE ? HERE.CASES : [['none', 'Nothing selected', 'cursor'], ['layer', 'One layer', 'square'], ['layers', 'Several layers', 'layers'], ['text', 'Text', 'type'], ['shapes', 'Shapes', 'shapes'], ['audio', 'Sound', 'lu-audio-waveform'], ['keys', 'Keyframes', 'ease']];
/** Several shapes hold what several layers hold (quickPie.SETS says the same eight for both). */
const fold = (k) => (k === 'shapesMany' ? 'layers' : k);
const bare = (n) => n.replace(/(\.\.\.|…)$/, '');
/** The ref of a name in a list. cat: what this After Effects says it has; what it lacks is not offered - but for the everyday commands, that
    the wheel offers always (quickPie.catalog: an After Effects in another language may know none of the names). */
let library = null;
function one(x, cat) {
  if (HERE) return x;
  if (!library) library = new Set(require('./quickPictures').COMMANDS.map((c) => c[0]));
  if (x.slice(0, 2) !== 'e:') return cat && library.has(x) && !cat.has.has(bare(x)) ? null : `ae:${x}`;
  const n = x.slice(2), m = [].concat(require('./quickPictures').MATCH[n] || []), id = cat ? m.find((y) => cat.fx.has(y)) : m[0];
  return id ? `fx:${id}|${n}` : null;
}
let known = null;
function catOf(app) {
  if (HERE) return null;
  try { const d = require('./quickSearch').catalogOf(app).data; if (!d) return null;
    if (!known || known.d !== d) known = { d, has: new Set((d.commands || []).map(bare)), fx: new Set((d.effects || []).map((e) => e.m)) };
    return known;
  } catch (_) { return null; }
}
/** Every tool offered for this selection, MOE Quick's own eight first. */
function listOf(kind, own, cat) { return [...new Set((own || []).concat((LISTS[kind] || LISTS.none).map((x) => one(x, cat))).filter(Boolean))]; }
/** Only sound is selected: layers that have audio and no picture (AVLayer.hasAudio / hasVideo). */
const isSound = (ctx) => { const l = (ctx && ctx.layers) || []; return !!l.length && l.every((x) => x.sound === true); };
const sound = () => LISTS.audio.slice(0, 8).map((x) => one(x));
/** The person's own eight for this selection, or null. */
function ownOf(kind, pie) { const l = ((pie || {}).byKind || {})[fold(kind)]; return Array.isArray(l) && l.some((r) => typeof r === 'string' && r) ? Array.from({ length: 8 }, (_, i) => (typeof l[i] === 'string' && l[i]) || null) : null; }

/* ---------- the page (quickSettings.js, Slices) ---------- */
let kase = null, slot = 0, find = '', moved = false;
/** Where the page opens: on what is selected, or on the slice that was asked for. */
function start(kind, i) { kase = kind ? fold(kind) : null; slot = i > 0 && i < 8 ? i : 0; find = ''; }
/** Any effect, preset or command by name: the wheel's own search. */
function found(app, q) {
  const C = require('./quickSearch').catalogOf(app); if (!C.ready()) C.get().then(() => app.render()).catch(() => { /* the commands are here all the same */ });
  return [...new Set(HOME().pickItems(app, q, null).map((x) => x.ref))].filter((r) => r && A.resolve(r));
}
function page(app, pie, setPie) {
  const P = Q(), all = P.modeOf(pie) === 'mine', k = kase || fold(P.kindHere(app, app.state.get().ctx)), mine = pie.byKind || {};
  const own = P.slotsForKind(k, { qmode: 'ae' }), eight = P.slotsHere(app, k, pie), name = (CASES.find(([id]) => id === k) || CASES[0])[1];
  // an edit of MOE's own set starts the person's eight for this selection
  const set = (l) => setPie(app, all ? { mine: l } : { qmode: 'ae', byKind: Object.assign({}, mine, { [k]: l && l.join() !== own.join() ? l : null }) });
  const put = (r) => { const l = eight.slice(), at = l.indexOf(r); if (at === slot) return; if (at >= 0) l[at] = l[slot]; l[slot] = r; find = ''; set(l); };
  const q = find.trim(), hits = q ? found(app, q) : listOf(k, own, catOf(app)).filter((r) => !eight.includes(r)), now = eight[slot] && A.resolve(eight[slot]);
  const cell = (r) => { const a = A.resolve(r), i = eight.indexOf(r); return a && h('button', { class: 'qc-t', 'data-key': `qc-t-${r}`, title: a.kbd ? `${a.label} · ${a.kbd}` : a.label, onclick: () => put(r) }, i >= 0 ? h('i', {}, String(i + 1)) : null, icon(a.icon || 'bolt', 'sm'), h('span', {}, a.label)); };
  const input = h('input', { type: 'text', class: 'qc-q', 'data-fk': 'qc-q', 'data-key': 'qc-q', placeholder: 'Find any other tool', 'aria-label': 'Find any other tool', spellcheck: 'false', value: find });
  input.addEventListener('input', () => { find = input.value; app.render(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && q && hits[0]) { e.preventDefault(); put(hits[0]); } if (e.key === 'Escape' && find) { e.stopPropagation(); find = ''; app.render(); } });
  const was = document.activeElement; // the page is drawn again on every key: the typing stays where it was
  if (was && was.getAttribute && was.getAttribute('data-key') === 'qc-q') { const at = was.selectionStart; setTimeout(() => { if (!input.isConnected || document.activeElement === input) return; focusOwn(input, { preventScroll: true }); try { input.setSelectionRange(at, at); } catch (_) { /* gone */ } }, 0); }
  // a slice dragged on another changes places with it
  const drag = (e, from) => {
    moved = false; if (e.button) return;
    const el = e.currentTarget, kids = [...el.parentNode.children], paint = (n) => kids.forEach((x, i) => x.classList.toggle('drop', i === n));
    const over = (m) => kids.findIndex((x) => { const b = x.getBoundingClientRect(); return x !== el && m.clientX >= b.left && m.clientX <= b.right && m.clientY >= b.top - 14 && m.clientY <= b.bottom + 14; });
    require('./scrub').track(e, { el, both: true, v0: -1, back: null, per: 0, factor: () => 1, value: (_, m) => over(m), live: (n) => { moved = true; paint(n); }, click() {},
      commit: (n) => { paint(-1); if (n < 0) return; const l = eight.slice(); [l[from], l[n]] = [l[n], l[from]]; slot = n; set(l); } });
  };
  return [
    all ? null : h('div', { class: 'qc-k', role: 'radiogroup', 'aria-label': 'When this is selected' }, CASES.map(([id, t, ic]) => h('button', { role: 'radio', 'aria-checked': String(id === k), 'aria-label': t, title: ownOf(id, pie) ? `${t}: your own eight` : t, 'data-key': `qc-k-${id}`, onclick: () => { kase = id; slot = 0; find = ''; app.render(); } }, icon(ic, 'sm'), ownOf(id, pie) ? h('u', {}) : null))),
    h('div', { class: 'qc-h' }, h('b', {}, all ? 'Every selection' : name), h('span', { role: 'status' }, `${slot + 1} · ${now ? now.label : 'empty'}`),
      all ? h('button', { 'data-key': 'qc-each', title: 'The wheel changes with what is selected. Your eight are kept', onclick: () => { slot = 0; setPie(app, { qmode: 'ae' }); } }, 'Fit each one')
        : ownOf(k, pie) ? h('button', { 'data-key': 'qc-reset', title: `Back to MOE Quick’s eight for this selection: ${name}`, onclick: () => set(null) }, 'Reset') : null),
    h('div', { class: 'qc-8' }, eight.map((r, i) => { const a = r && A.resolve(r); return h('button', { class: `${a ? '' : 'none'} ${slot === i ? 'at' : ''}`, 'data-key': `qc-8-${i}`, title: a ? `${i + 1} · ${a.label}. Pick a tool below to replace it, or drag it to another place` : `Slice ${i + 1} is empty. Pick a tool below`, 'aria-label': `Slice ${i + 1}, ${a ? a.label : 'empty'}`, 'aria-pressed': String(slot === i),
      onpointerdown: (e) => drag(e, i), onclick: () => { if (moved) { moved = false; return; } slot = i; app.render(); } }, icon(a ? a.icon || 'bolt' : 'plus', 'sm'), h('i', {}, String(i + 1))); })),
    input,
    h('div', { class: 'qc-g', 'data-key': `qc-g-${k}-${q ? 'q' : ''}` }, hits.map(cell), !hits.length ? h('p', { class: 'qs-p' }, `Nothing is called “${q}”`) : null)
  ];
}
module.exports = { CASES, LISTS, listOf, isSound, sound, one, fold, ownOf, start, page };
