'use strict';
/**
 * MOE Quick for Premiere Pro (proposal): what the wheel asks its host for, written for Premiere. The wheel itself (pie.js, quickLooks.js,
 * quickRank.js, scrub.js) is the shipped code, unchanged. build.js puts these in place of ./actions, ./scope, ./quickPie and ./quickSearch.
 *
 * how: 'api'  Adobe's documented UXP API for Premiere does it (class and method named here)
 *      'key'  no API for it: Premiere's own command, asked for with the person's own shortcut
 * Shortcuts are Premiere's Windows defaults, to be read from the person's own file in the real plugin.
 */
const RK = require('./quickRank'), AM = require('../../features/quickapply/amounts'), ST = require('/stage.js');
// [name, label, shortcut, icon, needs, how, asks for more, family]
const COMMANDS = [
  ['Add Edit', 'Cut Here', 'Ctrl+K', 'scissors', 'seq', 'key', 'time'],
  ['Ripple Delete', 'Ripple Delete', 'Shift+Delete', 'trash', 'clip', 'api', 'time'],           // SequenceEditor.createRemoveItemsAction
  ['Clear', 'Delete, Keep Gap', 'Delete', 'x', 'clip', 'api', 'time'],                          // SequenceEditor.createRemoveItemsAction
  ['Enable', 'Enable / Disable', 'Shift+E', 'eye', 'clip', 'api', 'place'],                     // TrackItem.createSetDisabledAction
  ['Speed/Duration...', 'Speed', 'Ctrl+R', 'clock', 'clip', 'key', 'time'],
  ['Nest...', 'Nest', '', 'layers', 'clip', 'key', 'place'],
  ['Cross Dissolve', 'Cross Dissolve', 'Ctrl+D', 'grade', 'video', 'api', 'make'],              // TransitionFactory + createAddVideoTransitionAction
  ['Constant Power', 'Audio Crossfade', 'Ctrl+Shift+D', 'ease', 'audio', 'key', 'make'],
  ['Audio Gain...', 'Audio Gain', 'G', 'sliders', 'audio', 'key', 'place'],
  ['Unlink', 'Link / Unlink', 'Ctrl+L', 'link', 'clip', 'key', 'place'],
  ['Group', 'Group', 'Ctrl+G', 'clone', 'clip', 'key', 'place'],
  ['Paste Attributes...', 'Paste Attributes', 'Ctrl+Alt+V', 'presets', 'clip', 'key', 'make'],
  ['Match Frame', 'Match Frame', 'F', 'target', 'seq', 'key', 'place'],
  ['Mark Clip', 'Mark Clip', 'X', 'resize', 'seq', 'key', 'time'],
  ['Add Marker', 'Add Marker', 'M', 'bolt', 'seq', 'api', 'make'],                              // Markers.createAddMarkerAction
  ['Select All', 'Select All', 'Ctrl+A', 'cursor', 'seq', 'key', 'place'],
  ['Render In to Out', 'Render In to Out', 'Enter', 'play', 'seq', 'key', 'time'],
  ['Export Frame...', 'Export Frame', 'Ctrl+Shift+E', 'camera', 'seq', 'key', 'make'],
  ['Export Media...', 'Export', 'Ctrl+M', 'download', 'seq', 'key', 'make'],
  ['New Sequence...', 'New Sequence', 'Ctrl+N', 'plus', 'any', 'key', 'make'],
  ['Import...', 'Import', 'Ctrl+I', 'folder', 'any', 'key', 'make']
];
const BY = new Map(COMMANDS.map((c) => [c[0], c]));
/* the values a clip has by itself: its Motion, Opacity and Volume parameters (ComponentParam.createSetValueAction) */
const VAL = {
  scale: { name: 'Scale', icon: 'resize', unit: '%', min: 0, max: 10000, from: 100, top: 200 },
  opacity: { name: 'Opacity', icon: 'eye', unit: '%', min: 0, max: 100, from: 100, top: 100 },
  rotation: { name: 'Rotation', icon: 'refresh', unit: '°', min: -36000, max: 36000, from: 0, low: 0, top: 180 },
  volume: { name: 'Volume', icon: 'sliders', unit: ' dB', min: -60, max: 15, from: 0, low: -40, top: 15 }
};
const FX = { 'Gaussian Blur': ['Blurriness', '', 20, 100], Mosaic: ['Blocks', '', 10, 100], 'Directional Blur': ['Blur Length', '', 30, 100], 'Drop Shadow': ['Distance', '', 10, 100], Sharpen: ['Sharpen Amount', '', 30, 100], Noise: ['Amount of Noise', '%', 10, 100], Tint: ['Amount to Tint', '%', 100, 100] };
const EFFECTS = [['Gaussian Blur', 'Blur & Sharpen'], ['Directional Blur', 'Blur & Sharpen'], ['Camera Blur', 'Blur & Sharpen'], ['Sharpen', 'Blur & Sharpen'], ['Unsharp Mask', 'Blur & Sharpen'],
  ['Lumetri Color', 'Color Correction'], ['Brightness & Contrast', 'Color Correction'], ['Tint', 'Color Correction'], ['Black & White', 'Image Control'], ['Leave Color', 'Color Correction'],
  ['Transform', 'Distort'], ['Warp Stabilizer', 'Distort'], ['Turbulent Displace', 'Distort'], ['Corner Pin', 'Distort'], ['Mirror', 'Distort'], ['Wave Warp', 'Distort'], ['Magnify', 'Distort'], ['Crop', 'Transform'], ['Horizontal Flip', 'Transform'], ['Edge Feather', 'Transform'],
  ['Drop Shadow', 'Perspective'], ['Mosaic', 'Stylize'], ['Find Edges', 'Stylize'], ['Posterize', 'Stylize'], ['Strobe Light', 'Stylize'], ['Roughen Edges', 'Stylize'], ['Noise', 'Noise & Grain'], ['Lens Flare', 'Generate'], ['Ultra Key', 'Keying'], ['Luma Key', 'Keying'], ['Echo', 'Time'], ['Posterize Time', 'Time']];
const TRANS = ['Cross Dissolve', 'Film Dissolve', 'Dip to Black', 'Dip to White', 'Additive Dissolve', 'Push', 'Slide', 'Wipe', 'Cross Zoom', 'Iris Round'];
const AR = { 'قص': 'cut', 'قطع': 'cut', 'سرعه': 'speed', 'انتقال': 'dissolve', 'ترانزيشن': 'dissolve', 'ديزولف': 'dissolve', 'صوت': 'audio', 'نيست': 'nest', 'امسح': 'delete', 'حذف': 'delete', 'ماركر': 'marker', 'تثبيت': 'stabilizer', 'فريم': 'frame', 'فك': 'unlink', 'الوان': 'lumetri', 'كروما': 'ultra' };

/* Eight directions per selection (N, NE, E ...): the same rule as After Effects' wheel - what is done all day is up, across and down. */
const SETS = {
  clip: ['ae:Add Edit', 'ae:Cross Dissolve', 'ae:Speed/Duration...', 'val:opacity', 'ae:Ripple Delete', 'ae:Enable', 'ae:Nest...', 'val:scale'],
  clips: ['ae:Cross Dissolve', 'ae:Nest...', 'ae:Speed/Duration...', 'val:opacity', 'ae:Ripple Delete', 'ae:Enable', 'ae:Group', 'val:scale'],
  audio: ['ae:Add Edit', 'ae:Constant Power', 'ae:Audio Gain...', 'val:volume', 'ae:Ripple Delete', 'ae:Enable', 'ae:Unlink', 'ae:Speed/Duration...'],
  none: ['ae:Add Edit', 'ae:Add Marker', 'ae:Export Media...', 'ae:Export Frame...', 'ae:Render In to Out', 'ae:Mark Clip', 'ae:Match Frame', 'ae:Import...']
};
const MINE = ['fx:Lumetri Color', 'fx:Gaussian Blur', 'ae:Add Edit', 'tr:Dip to Black', 'ae:Ripple Delete', 'fx:Warp Stabilizer', 'fx:Transform', 'fx:Mosaic'];
const LABEL = { clip: 'One clip', clips: 'Several clips', audio: 'Audio', none: 'Nothing selected' };

const sp = (o) => Object.assign({ min: 0, max: 100, per: 1, whole: false, unit: '' }, o, { low: o.low === undefined ? o.min || 0 : o.low });
const specVal = (k) => sp(Object.assign({ prop: k, label: VAL[k].name }, VAL[k]));
const specFx = (n) => (FX[n] ? sp({ fx: n, matchName: n, label: FX[n][0], unit: FX[n][1], max: n === 'Gaussian Blur' ? 3000 : 1000, from: FX[n][2], top: FX[n][3] }) : null);
AM.of = (x) => { const r = x && (x.ref || x.id); return !r ? null : r.indexOf('val:') === 0 ? specVal(r.slice(4)) : r.indexOf('fx:') === 0 ? specFx(r.slice(3)) : null; };

const kind = () => { const c = ST.sel(); return !c.length ? 'none' : c.every((x) => x.audio) ? 'audio' : c.length > 1 ? 'clips' : 'clip'; };
const count = () => { const n = ST.sel().length; return n ? `on ${n} clip${n > 1 ? 's' : ''}` : ''; };
function readyOn(needs) {
  const c = ST.sel();
  if (needs === 'clip' && !c.length) return { ok: false, hint: 'select a clip' };
  if (needs === 'video' && !c.some((x) => !x.audio)) return { ok: false, hint: 'select a video clip' };
  if (needs === 'audio' && !c.some((x) => x.audio)) return { ok: false, hint: 'select an audio clip' };
  return { ok: true };
}
/** A ref -> what a slice needs. */
function resolve(r) {
  if (!r) return null;
  const k = r.slice(0, r.indexOf(':')), n = r.slice(k.length + 1), go = (app) => ST.run(app, r);
  if (k === 'ae') { const [, label, kbd, icon, needs, how, fam] = BY.get(n); return { id: r, ref: r, label, icon, kbd: kbd || null, fam, how, ready: () => readyOn(needs), run: go }; }
  const needs = k === 'val' ? (n === 'volume' ? 'audio' : 'video') : 'video';
  if (k === 'val') return { id: r, ref: r, label: VAL[n].name, icon: VAL[n].icon, kbd: null, fam: 'key', how: 'api', ready: () => readyOn(needs), run: (app) => ST.run(app, r, VAL[n].from) };
  return { id: r, ref: r, label: n, icon: k === 'fx' ? 'wand' : 'grade', kbd: null, fam: 'make', how: 'api', ready: () => readyOn(needs), run: go };
}
const actions = { resolve, CONTEXT_LABEL: LABEL, profile: kind };
const quickPie = {
  slotsFor: (app, ctx, pie) => (pie.qmode === 'mine' ? MINE : SETS[kind()]).slice(), modeHere: (app, pie) => pie.qmode || 'ae',
  picked: (app, x) => ({ name: x.label || x.name, on: count(), undo: true })
};

/* ---------- the search ---------- */
const ITEMS = [].concat(
  EFFECTS.map(([n, c]) => ({ id: `fx:${n}`, name: n, kind: 'ae-effect', icon: 'wand', tag: c, desc: c, matchName: n })),
  TRANS.map((n) => ({ id: `tr:${n}`, name: n, kind: 'ae-preset', icon: 'grade', tag: 'Transition', desc: 'Video transition' })),
  COMMANDS.filter((c) => c[0] !== 'Cross Dissolve').map((c) => ({ id: `ae:${c[0]}`, name: c[0].replace('...', ''), kind: 'ae-command', icon: c[3], tag: c[2].split('+').join(' ') || 'Command', desc: c[1], command: c[0] })),
  Object.keys(VAL).map((k) => ({ id: `val:${k}`, name: VAL[k].name, kind: 'ae-value', icon: VAL[k].icon, tag: 'Clip value', desc: '' })));
const words = (q) => String(q).split(/\s+/).map((w) => AR[w.replace(/^ال/, '').replace(/ة$/, 'ه').replace(/[أإآ]/g, 'ا')] || w).join(' ');
const used = {};
const runnable = (app, x, v) => Object.assign({}, x, { ref: x.id, run: () => { used[x.id] = { n: ((used[x.id] || {}).n || 0) + 1, at: Date.now() }; const k = x.id.slice(4); return ST.run(app, x.id, v === undefined && x.id.indexOf('val:') === 0 ? VAL[k].from : v); } });
const results = (app, q) => RK.rank(ITEMS, words(q), { used }).map((x) => runnable(app, x));
const quickSearch = {
  results, usedOf: () => used, catalogOf: () => ({ ready: () => true, get: () => Promise.resolve(), data: {} }),
  numbers(app, q) {
    const p = AM.parse(q); if (!p || p.value === undefined) return [];
    return results(app, p.words).filter((x) => AM.of(x)).map((x) => { const s = AM.of(x), v = AM.clamp(s, p.value); return Object.assign(runnable(app, x, v), { amount: v, spec: s, shown: AM.show(s, v), tag: s.label === x.name ? 'Clip value' : s.label, label: `${x.name} ${AM.show(s, v)}` }); });
  },
  lately(app) { const l = Object.keys(used).sort((a, b) => used[b].at - used[a].at).slice(0, 5).map((id) => ITEMS.find((x) => x.id === id)); return (l.length ? l : ['Lumetri Color', 'Gaussian Blur', 'Cross Dissolve', 'Warp Stabilizer', 'Nest'].map((n) => ITEMS.find((x) => x.name === n))).map((x) => runnable(app, x)); },
  runAmount: (app, s, name, v) => ST.run(app, s.prop ? `val:${s.prop}` : `fx:${s.fx}`, v)
};
const scope = { pluginOf: () => 'quick', missing: () => null, reach: () => [], quickAlone: () => false };

/* ---------- the pictures: only what has none in the library ---------- */
const E = (t) => t * t * (3 - 2 * t), G = (t, a, b) => E(Math.max(0, Math.min(1, (t - a) / (b - a))));
const wave = (d, x, y, w, h, c) => { for (let i = 0; i < w / 4; i++) { const a = h * (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))); d.box(x + i * 4, y - a / 2, 2.4, a, 1.2, c); } };
const PICS = {
  'ae:Add Edit': (d, t) => { const k = G(t, 0.42, 0.62); d.box(8 - 3 * k, 26, 37, 18, 4, d.A); d.box(47 + 3 * k, 26, 37, 18, 4, k ? d.T : d.A); if (k < 1) d.box(44, 26, 4, 18, 0, k > 0.2 ? 'rgba(0,0,0,0)' : d.A); const y = 8 + 40 * G(t, 0.12, 0.42); d.line([[46, 8], [46, Math.min(54, y + 6)]], d.Y, 2); },
  'ae:Ripple Delete': (d, t) => { const g = G(t, 0.15, 0.35), k = G(t, 0.42, 0.7); d.box(6, 22, 24, 18, 4, d.G); if (g < 1) d.box(32 + 13 * g, 22 + 9 * g, 26 * (1 - g), 18 * (1 - g), 4, d.A); d.box(60 - 28 * k, 22, 26, 18, 4, d.T); },
  'ae:Clear': (d, t) => { const g = G(t, 0.2, 0.45); d.box(6, 22, 24, 18, 4, d.G); if (g < 1) d.box(32 + 13 * g, 22 + 9 * g, 26 * (1 - g), 18 * (1 - g), 4, d.A); else d.rect(33, 23, 24, 16, d.G, 1); d.box(60, 22, 26, 18, 4, d.T); },
  'ae:Enable': (d, t) => { const on = t < 0.35 || t > 0.75; d.box(10, 20, 72, 20, 4, on ? d.A : d.G); d.dot(22, 30, 4, on ? d.T : d.B || '#333'); },
  'ae:Speed/Duration...': (d, t) => { const k = G(t, 0.2, 0.6); d.box(8, 36, 76, 10, 3, d.G); d.box(8, 36, 76 - 38 * k, 10, 3, d.A); [0, 1, 2].forEach((i) => d.arrow(26 + i * 18, 18, 1, (t * 5 * (1 + k)) % 3 >= i ? d.T : d.G)); },
  'ae:Nest...': (d, t) => { const k = G(t, 0.2, 0.6); [0, 1, 2].forEach((i) => d.box(10 + i * 12 * (1 - k), 8 + i * 16 * (1 - k) + 14 * k, 44 + 28 * k, 13 + 4 * k, 4, k > 0.98 ? d.O : [d.A, d.T, d.G][i])); },
  'ae:Cross Dissolve': (d, t) => { const k = G(t, 0.2, 0.75); d.c.save(); d.c.globalAlpha = 1 - k; d.box(12, 8, 68, 34, 5, d.A); d.c.globalAlpha = k; d.box(12, 8, 68, 34, 5, d.Y); d.c.restore(); d.box(12, 48, 68, 4, 2, d.G); d.box(12, 48, Math.max(4, 68 * k), 4, 2, d.T); },
  'ae:Constant Power': (d, t) => { const k = t; const L = (f, c) => d.line(Array.from({ length: 15 }, (_, i) => [8 + i * 5.4, 50 - 38 * f(i / 14)]), c, 2.4); L((x) => Math.cos(x * 1.571), d.A); L((x) => Math.sin(x * 1.571), d.Y); d.line([[8 + 76 * k, 6], [8 + 76 * k, 54]], d.T, 1.5); },
  'ae:Audio Gain...': (d, t) => wave(d, 8, 30, 76, 14 + 32 * G(t, 0.2, 0.65), d.A),
  'val:volume': (d, t) => { const y = 42 - 24 * G(t, 0.2, 0.65); wave(d, 8, 30, 76, 12 + (42 - y), d.G); d.line([[8, y], [84, y]], d.A, 2.6); d.dot(46, y, 4, d.T); },
  'ae:Unlink': (d, t) => { const k = G(t, 0.3, 0.6); d.box(12 - 4 * k, 10, 60, 14, 4, d.A); d.box(20 + 4 * k, 36, 60, 14, 4, d.O); if (k < 0.5) d.line([[46, 24], [46, 36]], d.T, 2.5); },
  'ae:Group': (d, t) => { const k = G(t, 0.3, 0.6); d.box(14, 16, 28, 12, 3, d.A); d.box(34, 34, 40, 12, 3, d.T); if (k) d.rect(46 - 40 * k, 30 - 24 * k, 80 * k, 48 * k, d.Y, 1.8); },
  'ae:Add Marker': (d, t) => { const y = 8 + 14 * G(t, 0.1, 0.4); d.box(8, 34, 76, 14, 4, d.G); d.dot(46, y, 7, d.O); d.line([[46, y], [46, t > 0.4 ? 48 : y + 8]], d.O, 2); },
  'ae:Mark Clip': (d, t) => { const k = G(t, 0.2, 0.6); d.box(22, 26, 48, 16, 4, d.A); d.line([[22 - 14 * (1 - k), 12], [22 - 14 * (1 - k), 50]], d.T, 2.5); d.line([[70 + 14 * (1 - k), 12], [70 + 14 * (1 - k), 50]], d.T, 2.5); },
  'ae:Match Frame': (d, t) => { const k = G(t, 0.2, 0.65); d.box(8, 40, 76, 10, 3, d.G); d.rect(8 + 44 * (1 - k), 8, 32, 24, d.G, 1.5); d.box(52, 8, 32, 24, 3, d.A); if (k > 0) d.box(52 - 44 * k, 8, 32, 24, 3, d.A); },
  'ae:Render In to Out': (d, t) => { const k = G(t, 0.05, 0.8); d.box(8, 30, 76, 16, 4, d.G); d.box(8, 20, 76, 4, 1, '#d9534f'); d.box(8, 20, Math.max(2, 76 * k), 4, 1, d.O); d.line([[8 + 76 * k, 12], [8 + 76 * k, 52]], d.T, 1.8); },
  'ae:Export Frame...': (d, t) => { const f = t > 0.35 && t < 0.45; d.box(14, 8, 64, 40, 5, f ? '#ffffff' : d.G); if (t > 0.45) d.box(30 + 14 * G(t, 0.45, 0.7), 18 + 14 * G(t, 0.45, 0.7), 36, 24, 3, d.A); },
  'val:opacity': (d, t) => { d.c.save(); d.c.globalAlpha = 1 - 0.75 * Math.sin(Math.PI * t); d.box(16, 8, 60, 44, 6, d.A); d.c.restore(); d.rect(16, 8, 60, 44, d.G, 1); },
  'val:scale': (d, t) => { const s = 0.5 + 0.5 * Math.sin(Math.PI * t); d.box(46 - 34 * s, 30 - 22 * s, 68 * s, 44 * s, 5, d.A); d.rect(12, 8, 68, 44, d.G, 1); }
};
PICS['ae:Cross Dissolve'].t = 1;
/** Premiere's own picture, the library's for an effect of the same name, one general picture for the rest. */
function picture(ref) {
  if (PICS[ref]) return PICS[ref];
  if (ref.indexOf('tr:') === 0) return ref === 'tr:Dip to Black' ? (d, t) => { const k = Math.sin(Math.PI * t); d.box(12, 8, 68, 44, 5, t < 0.5 ? d.A : d.Y); d.c.save(); d.c.globalAlpha = k; d.box(12, 8, 68, 44, 5, '#000'); d.c.restore(); } : PICS['ae:Cross Dissolve'];
  return null;
}
module.exports = { COMMANDS, SETS, MINE, EFFECTS, actions, quickPie, quickSearch, scope, picture };
