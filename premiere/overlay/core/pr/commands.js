'use strict';
/**
 * What MOE Quick does in Premiere Pro (docs/features/QUICK_PREMIERE.md), pure data and rules.
 *
 *   COMMANDS [Premiere's name, slice name, Windows default shortcut, icon, needs, family, api, words]
 *     api   the op of the link (premiere/uxp/ops.js) that does it through Adobe's documented UXP API and reads it back; '' = Adobe
 *           gives no API for it, so Premiere's own shortcut is pressed (core/pr/keys.js)
 *     Shortcuts are Adobe's published Windows defaults. A person who changed one writes theirs in the wheel’s settings (`keysOf`).
 *   VALUES   the numbers every clip has by itself (Motion, Opacity, Volume)
 *   EFFECTS / TRANSITIONS   everyday ones by their English names, offered before the link has read Premiere's own list
 */
const COMMANDS = [
  ['Add Edit', 'Cut Here', 'Ctrl+K', 'scissors', 'seq', 'time', '', 'cut razor split'],
  ['Add Edit to All Tracks', 'Cut All Tracks', 'Ctrl+Shift+K', 'scissors', 'seq', 'time', '', 'cut razor split'],
  ['Ripple Delete', 'Ripple Delete', 'Shift+Delete', 'trash', 'clip', 'time', 'remove', 'remove close gap'],
  ['Clear', 'Delete, Keep Gap', 'Delete', 'x', 'clip', 'time', 'clear', 'remove lift'],
  ['Enable', 'Enable / Disable', 'Shift+E', 'eye', 'clip', 'place', 'enable', 'disable hide mute'],
  ['Speed/Duration...', 'Speed', 'Ctrl+R', 'clock', 'clip', 'time', '', 'slow fast reverse'],
  ['Nest...', 'Nest', '', 'layers', 'clip', 'place', '', 'nested sequence'],
  ['Cross Dissolve', 'Cross Dissolve', 'Ctrl+D', 'grade', 'video', 'make', 'dissolve', 'default video transition'],
  ['Constant Power', 'Audio Crossfade', 'Ctrl+Shift+D', 'ease', 'audio', 'make', '', 'default audio transition fade'],
  ['Audio Gain...', 'Audio Gain', 'G', 'sliders', 'audio', 'place', '', 'volume loud'],
  ['Unlink', 'Link / Unlink', 'Ctrl+L', 'link', 'clip', 'place', '', 'link audio video separate'],
  ['Group', 'Group', 'Ctrl+G', 'clone', 'clip', 'place', '', ''],
  ['Ungroup', 'Ungroup', 'Ctrl+Shift+G', 'clone', 'clip', 'place', '', ''],
  ['Paste Attributes...', 'Paste Attributes', 'Ctrl+Alt+V', 'presets', 'clip', 'make', '', 'copy effects'],
  ['Copy', 'Copy', 'Ctrl+C', 'copy', 'clip', 'place', '', ''],
  ['Paste', 'Paste', 'Ctrl+V', 'copy', 'seq', 'place', '', ''],
  ['Paste Insert', 'Paste Insert', 'Ctrl+Shift+V', 'copy', 'seq', 'place', '', ''],
  ['Match Frame', 'Match Frame', 'F', 'target', 'seq', 'place', '', 'source'],
  ['Mark Clip', 'Mark Clip', 'X', 'resize', 'seq', 'time', '', 'in out'],
  ['Mark In', 'Mark In', 'I', 'chevronLeft', 'seq', 'time', '', ''],
  ['Mark Out', 'Mark Out', 'O', 'chevronRight', 'seq', 'time', '', ''],
  ['Lift', 'Lift', ';', 'trash', 'seq', 'time', '', 'in out'],
  ['Extract', 'Extract', "'", 'trash', 'seq', 'time', '', 'in out'],
  ['Add Marker', 'Add Marker', 'M', 'bolt', 'seq', 'make', 'marker', 'note'],
  ['Select All', 'Select All', 'Ctrl+A', 'cursor', 'seq', 'place', '', ''],
  ['Snap', 'Snap', 'S', 'target', 'seq', 'place', '', 'magnet'],
  ['Render In to Out', 'Render In to Out', 'Enter', 'play', 'seq', 'time', '', 'preview'],
  ['Export Frame...', 'Export Frame', 'Ctrl+Shift+E', 'camera', 'seq', 'make', '', 'still image picture'],
  ['Export Media...', 'Export', 'Ctrl+M', 'download', 'seq', 'make', '', 'render media'],
  ['New Sequence...', 'New Sequence', 'Ctrl+N', 'plus', 'any', 'make', '', ''],
  ['Import...', 'Import', 'Ctrl+I', 'folder', 'any', 'make', '', 'files'],
  ['Save', 'Save', 'Ctrl+S', 'check', 'any', 'place', '', '']
];
const BY = new Map(COMMANDS.map((c) => [c[0], c]));
const base = (n) => String(n || '').replace(/(\.\.\.|…)$/, '');
const commandOf = (n) => BY.get(n) || COMMANDS.find((c) => base(c[0]) === base(n)) || null;

const VALUES = {
  scale: { name: 'Scale', label: 'Scale', icon: 'resize', unit: '%', min: 0, max: 10000, from: 100, top: 200, words: ['scale', 'size', 'حجم', 'مقاس', 'سكيل'] },
  opacity: { name: 'Opacity', label: 'Opacity', icon: 'eye', unit: '%', min: 0, max: 100, from: 100, top: 100, words: ['opacity', 'شفافيه', 'اوباستي'] },
  rotation: { name: 'Rotation', label: 'Rotation', icon: 'refresh', unit: '°', min: -36000, max: 36000, from: 0, low: 0, top: 180, words: ['rotation', 'rotate', 'دوران', 'تدوير', 'روتيشن'] },
  volume: { name: 'Volume', label: 'Volume', icon: 'sliders', unit: ' dB', min: -60, max: 15, from: 0, low: -40, top: 15, words: ['volume', 'صوت', 'فوليوم'] }
};
/* one number of an effect: [Premiere's parameter names, unit, where a pull starts, where a slice is full, most] */
const AMOUNTS = {
  'Gaussian Blur': [['Blurriness'], '', 20, 100, 3000], 'Directional Blur': [['Blur Length'], '', 30, 100, 1000], Mosaic: [['Horizontal Blocks', 'Vertical Blocks'], '', 10, 100, 4000],
  'Drop Shadow': [['Distance'], '', 10, 100, 4000], Sharpen: [['Sharpen Amount'], '', 30, 100, 4000], Noise: [['Amount of Noise'], '%', 10, 100, 100], Tint: [['Amount to Tint'], '%', 100, 100, 100]
};
/* v1.44 how long a transition is: a whole number of frames. A pull starts at 25 and the slice is full at 60. */
const LENGTH = { label: 'Length', unit: ' frames', whole: true, min: 2, max: 250, from: 25, top: 60 };
const EFFECTS = [['Lumetri Color', 'Color Correction'], ['Gaussian Blur', 'Blur & Sharpen'], ['Warp Stabilizer', 'Distort'], ['Transform', 'Distort'], ['Crop', 'Transform'], ['Ultra Key', 'Keying'],
  ['Directional Blur', 'Blur & Sharpen'], ['Camera Blur', 'Blur & Sharpen'], ['Sharpen', 'Blur & Sharpen'], ['Unsharp Mask', 'Blur & Sharpen'], ['Brightness & Contrast', 'Color Correction'], ['Tint', 'Color Correction'],
  ['Black & White', 'Image Control'], ['Leave Color', 'Color Correction'], ['Turbulent Displace', 'Distort'], ['Corner Pin', 'Distort'], ['Mirror', 'Distort'], ['Wave Warp', 'Distort'], ['Magnify', 'Distort'],
  ['Horizontal Flip', 'Transform'], ['Vertical Flip', 'Transform'], ['Edge Feather', 'Transform'], ['Drop Shadow', 'Perspective'], ['Mosaic', 'Stylize'], ['Find Edges', 'Stylize'], ['Posterize', 'Stylize'], ['Strobe Light', 'Stylize'],
  ['Roughen Edges', 'Stylize'], ['Noise', 'Noise & Grain'], ['Lens Flare', 'Generate'], ['Luma Key', 'Keying'], ['Echo', 'Time'], ['Posterize Time', 'Time']];
const CATEGORY = new Map(EFFECTS);
const TRANSITIONS = ['Cross Dissolve', 'Film Dissolve', 'Dip to Black', 'Dip to White', 'Additive Dissolve', 'Push', 'Slide', 'Wipe', 'Cross Zoom', 'Iris Round'];
/* Arabic words -> Premiere's own, before the shared ranking (quickRank.js) reads them */
const AR = { قص: 'cut', قطع: 'cut', سرعه: 'speed', انتقال: 'dissolve', ترانزيشن: 'dissolve', ديزولف: 'dissolve', نيست: 'nest', امسح: 'delete', حذف: 'delete', مسح: 'delete', ماركر: 'marker', علامه: 'marker', تثبيت: 'stabilizer',
  فريم: 'frame', فك: 'unlink', ربط: 'link', الوان: 'lumetri', لون: 'lumetri', كروما: 'ultra', صوت: 'audio', تصدير: 'export', استيراد: 'import', حفظ: 'save', نسخ: 'copy', لصق: 'paste', حجم: 'scale', شفافيه: 'opacity', دوران: 'rotation' };
const plain = (w) => w.replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const words = (q) => String(q || '').split(/\s+/).map((w) => { const p = plain(w); return AR[p] || AR[p.replace(/^ال/, '')] || w; }).join(' ');

/* Eight directions per selection (N, NE, E ...): what is done all day is up, across and down. */
const SETS = {
  clip: ['ae:Add Edit', 'ae:Cross Dissolve', 'ae:Speed/Duration...', 'val:opacity', 'ae:Ripple Delete', 'ae:Enable', 'ae:Nest...', 'val:scale'],
  clips: ['ae:Cross Dissolve', 'ae:Nest...', 'ae:Speed/Duration...', 'val:opacity', 'ae:Ripple Delete', 'ae:Enable', 'ae:Group', 'val:scale'],
  audio: ['ae:Add Edit', 'ae:Constant Power', 'ae:Audio Gain...', 'val:volume', 'ae:Ripple Delete', 'ae:Enable', 'ae:Unlink', 'ae:Speed/Duration...'],
  /* v1.45 by what is there (docs/features/QUICK_SMART.md): with the link only */
  picture: ['ae:Add Edit', 'pro:push', 'ae:Speed/Duration...', 'val:opacity', 'ae:Ripple Delete', 'pro:fill', 'pro:punch', 'val:scale'],
  cut: ['ae:Cross Dissolve', 'pro:zoom', 'pro:whip', 'tr:|Dip to White', 'tr:|Dip to Black', 'pro:lcut', 'pro:jcut', 'ae:Constant Power'],
  keys: ['pro:kease', 'pro:kover', 'pro:kfill', 'pro:kloop', 'pro:kdel', 'pro:kback', 'pro:khold', 'pro:klin'],
  sound: ['ae:Add Edit', 'pro:ends', 'pro:fit', 'val:volume', 'ae:Ripple Delete', 'pro:fade', 'pro:duck', 'ae:Audio Gain...'],
  ends: ['pro:e-real', 'pro:e-ring', 'pro:e-echo', 'pro:e-tape', 'pro:e-beat', 'pro:e-under', 'pro:e-hold', 'pro:e-soft'],
  none: ['ae:Add Edit', 'ae:Add Marker', 'ae:Export Media...', 'ae:Export Frame...', 'ae:Render In to Out', 'ae:Mark Clip', 'ae:Match Frame', 'ae:Import...']
};
/** What is selected, and where the playhead stands: a clip and its linked sound are one clip. */
function kindOf(ctx) {
  const l = (ctx && ctx.layers) || [], v = l.filter((x) => x.type !== 'audio').length;
  if (ctx && ctx.smart) { // sound alone, then the cut, then the keyframe, then picture alone
    if (ctx.set === 'ends') return 'ends'; if (l.length && !v) return 'sound'; if (ctx.cut) return 'cut'; if (v && ctx.keys) return 'keys'; if (v === 1 && l.length === 1) return 'picture';
  }
  return !l.length ? 'none' : !v ? 'audio' : v > 1 ? 'clips' : 'clip';
}

/* ---------- shortcuts ---------- */
const VK = { delete: 0x2E, del: 0x2E, enter: 0x0D, space: 0x20, backspace: 0x08, tab: 0x09, home: 0x24, end: 0x23, up: 0x26, down: 0x28, left: 0x25, right: 0x27, insert: 0x2D,
  ';': 0xBA, '=': 0xBB, ',': 0xBC, '-': 0xBD, '.': 0xBE, '/': 0xBF, '`': 0xC0, '[': 0xDB, '\\': 0xDC, ']': 0xDD, "'": 0xDE };
for (let i = 1; i <= 24; i++) VK[`f${i}`] = 0x6F + i;
/** "Ctrl+Shift+E" -> { mods (Alt 1, Ctrl 2, Shift 4), vk, text } or null. A key's place, not its letter: it works while the keyboard is Arabic. */
function parseKey(text) {
  const p = String(text || '').trim().split(/\s*\+\s*/); let mods = 0, key = null;
  for (const w of p) {
    const k = w.toLowerCase(), m = { ctrl: 2, control: 2, shift: 4, alt: 1 }[k];
    if (m) { if (mods & m) return null; mods |= m; continue; }
    const vk = /^[a-z0-9]$/.test(k) ? k.toUpperCase().charCodeAt(0) : Object.prototype.hasOwnProperty.call(VK, k) ? VK[k] : 0;
    if (!vk || key) return null;
    key = { vk, name: k.length === 1 ? k.toUpperCase() : k[0].toUpperCase() + k.slice(1) };
  }
  if (!key || (mods === 1 && key.vk === 0x73) || (mods === 2 && key.vk === 0x5A)) return null; // never Alt+F4, never Undo
  return { mods, vk: key.vk, text: [mods & 2 && 'Ctrl', mods & 1 && 'Alt', mods & 4 && 'Shift', key.name].filter(Boolean).join('+') };
}
/** The person's own key for a command, or Adobe's default, or ''. own: { 'Nest...': 'Ctrl+Shift+N' } */
function keyFor(name, own) {
  const c = commandOf(name), mine = own && Object.prototype.hasOwnProperty.call(own, name) ? parseKey(own[name]) : null;
  return mine ? mine.text : c ? c[2] : '';
}

module.exports = { COMMANDS, VALUES, AMOUNTS, LENGTH, EFFECTS, CATEGORY, TRANSITIONS, SETS, commandOf, base, words, kindOf, parseKey, keyFor };
