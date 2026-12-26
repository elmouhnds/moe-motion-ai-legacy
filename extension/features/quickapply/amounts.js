'use strict';
/**
 * The one number of a thing (v1.27, docs/features/QUICK_NUMBERS.md), pure: what "blur 40", "opacity 50", "fill #ff5a3c" or a
 * pulled slice sets. One table, read by the search, the wheel and the tools - never a second list.
 *
 *   effect(matchName) -> spec | null      ease(name) -> spec | null      VALUES (opacity, scale, rotation)
 *   parse('blur 40')  -> { words, value } | { words, colour } | { words, partial } | null
 *   run(spec, v)      -> { id, args }: the registered tool that does it
 *
 * A colour copied without its # may also be a number (six digits): then parse gives both.
 *
 * spec: { label (the parameter, as After Effects names it), unit, min, max, from + top + per (a pull: where it starts, where
 * the slice is full, how much one pixel adds), params: [{ name, mn }] }.
 * Names, match names and limits are After Effects 26.5.3's own answers (MOE v2's recording). `unread: true` = the recording
 * does not hold that effect: it has no match name here, the host finds the parameter by its English name or says so and
 * takes the effect off again; the Tool Check reads all of them in After Effects.
 */
const FX = {
  'ADBE Gaussian Blur 2': { label: 'Blurriness', max: 30000, from: 20, top: 100, params: [['Blurriness', '0001']] },
  'ADBE Box Blur2': { label: 'Blur Radius', max: 1000, from: 20, top: 100, params: [['Blur Radius']], unread: true },
  'ADBE Motion Blur': { label: 'Blur Length', max: 1000, from: 30, top: 100, params: [['Blur Length']], unread: true },
  'ADBE Glo2': { label: 'Glow Radius', max: 1000, from: 10, top: 100, params: [['Glow Radius', '0003']] },
  'ADBE Drop Shadow': { label: 'Distance', max: 4000, from: 5, top: 100, params: [['Distance', '0004']] },
  'ADBE Noise': { label: 'Amount of Noise', unit: '%', max: 100, from: 10, params: [['Amount of Noise', '0001']] },
  'ADBE Tint': { label: 'Amount to Tint', unit: '%', max: 100, from: 100, params: [['Amount to Tint', '0003']] },
  'ADBE Turbulent Displace': { label: 'Amount', min: -10000, max: 10000, from: 50, low: 0, top: 200, params: [['Amount', '0002']] },
  'ADBE Echo': { label: 'Number Of Echoes', whole: true, max: 30000, from: 5, top: 30, per: 0.2, params: [['Number Of Echoes', '0002']] },
  'ADBE Posterize Time': { label: 'Frame Rate', min: 1, max: 999, from: 12, top: 30, per: 0.2, params: [['Frame Rate', '0001']] },
  'ADBE Mosaic': { label: 'Blocks', whole: true, min: 1, max: 4000, from: 10, top: 100, params: [['Horizontal Blocks'], ['Vertical Blocks']], unread: true },
  'ADBE Linear Wipe': { label: 'Transition Completion', unit: '%', max: 100, from: 50, params: [['Transition Completion', '0001']] },
  'ADBE Radial Wipe': { label: 'Transition Completion', unit: '%', max: 100, from: 50, params: [['Transition Completion', '0001']] },
  'ADBE Fill': { label: 'Color', colour: true, params: [['Color', '0002']] }
};
const VALUES = {
  opacity: { prop: 'opacity', name: 'Opacity', matchName: 'ADBE Opacity', label: 'Opacity', unit: '%', icon: 'eye', max: 100, words: ['opacity', 'شفافيه', 'اوباستي'], key: 't' },
  scale: { prop: 'scale', name: 'Scale', matchName: 'ADBE Scale', label: 'Scale', unit: '%', icon: 'resize', min: -30000, max: 30000, words: ['scale', 'size', 'حجم', 'مقاس', 'سكيل'], key: 's' },
  rotation: { prop: 'rotation', name: 'Rotation', matchName: 'ADBE Rotate Z', label: 'Rotation', unit: '°', icon: 'refresh', min: -36000, max: 36000, words: ['rotation', 'rotate', 'دوران', 'تدوير', 'روتيشن'], key: 'r' }
};
const EASE = { 'Easy Ease': 'both', 'Easy Ease In': 'in', 'Easy Ease Out': 'out' };

const spec = (o) => Object.freeze(Object.assign({ unit: '', min: 0, max: 100, per: 1, whole: false }, o, { top: o.top || o.max || 100, low: o.low === undefined ? o.min || 0 : o.low }));
const EFFECTS = {};
Object.keys(FX).forEach((mn) => { EFFECTS[mn] = spec(Object.assign({}, FX[mn], { matchName: mn, params: FX[mn].params.map(([name, n]) => ({ name, mn: n ? `${mn}-${n}` : '' })) })); });
Object.keys(VALUES).forEach((k) => { VALUES[k] = spec(VALUES[k]); });
const EASES = {};
Object.keys(EASE).forEach((n) => { EASES[n] = spec({ sides: EASE[n], name: n, label: 'Influence', unit: '%', min: 1, max: 100, from: 33 }); });

const own = (o, k) => (Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null);
const effect = (matchName) => own(EFFECTS, matchName);
const ease = (name) => own(EASES, name);
/** The spec of a search result or of a slice's action, or null. */
function of(x) {
  if (!x) return null;
  const a = x.args || {}, mn = x.matchName || (x.tool === 'quick.applyEffect' ? a.matchName : '');
  if (mn) return effect(mn);
  const c = x.kind === 'ae-command' ? x.command : x.tool === 'quick.runCommand' ? a.command : '';
  return c ? ease(c) : null;
}

/** Inside After Effects' limits; whole where only whole numbers mean something, else two decimals. */
const clamp = (s, v) => { const n = Math.max(s.min, Math.min(s.max, v)); return s.whole ? Math.round(n) : Math.round(n * 100) / 100; };
const show = (s, v) => (s.colour ? String(v) : `${v}${s.unit}`);

/* ---------- the words typed ---------- */
const latin = (q) => String(q || '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/٪/g, '%').replace(/٫/g, '.').trim();
const long = (h) => (h.length === 3 ? h.replace(/./g, '$&$&') : h).toLowerCase();
function parse(q) {
  const t = latin(q);
  let m = /^(.*\S)\s*#([0-9a-f]*)$/i.exec(t);
  if (m) return m[2].length === 3 || m[2].length === 6 ? { words: m[1], colour: `#${long(m[2])}` } : m[2].length < 6 ? { words: m[1], partial: `#${m[2]}` } : null;
  m = /^(.*?[^\s\d.+-])\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(?:%|px|°)?$/i.exec(t);
  const bare = /^(.*\S)\s+([0-9a-f]{6})$/i.exec(t); // a colour copied without its #; six digits may also be a number
  return m || bare ? Object.assign({ words: (m || bare)[1] }, m ? { value: Number(m[2]) } : {}, bare ? { colour: `#${bare[2].toLowerCase()}` } : {}) : null;
}
const norm = (s) => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
/** Opacity, Scale or Rotation by its first letters, by its Arabic name, or by After Effects' own key for it (T, S, R). */
function valuesFor(words) {
  const w = norm(words), bare = w.replace(/^ال/, '');
  return Object.keys(VALUES).map((k) => VALUES[k]).filter((v) => w === v.key || v.words.some((x) => x === w || x === bare || (w.length > 1 && x.indexOf(w) === 0)));
}

/** The registered tool that sets it. name: the effect's own name (for the summary). */
function run(s, v, { name = '', adjustment = false } = {}) {
  if (s.sides) return { id: 'quick.easeKeys', args: { sides: s.sides, influence: v } };
  if (s.prop) return { id: 'quick.setValue', args: { prop: s.prop, value: v } };
  return { id: 'quick.applyEffect', args: Object.assign({ matchName: s.matchName, effectName: name, target: adjustment ? 'adjustment' : 'layers' }, s.colour ? { colour: v } : { amount: v }) };
}

/** A pull: the value after moving `px` outward from where it was pressed, and how full the slice is (0-1). */
const pulled = (s, raw) => Math.round(Math.max(s.low, Math.min(s.max, raw)));
const fullness = (s, v) => Math.max(0, Math.min(1, (v - s.low) / (s.top - s.low || 1)));

module.exports = { EFFECTS, VALUES, EASES, effect, ease, of, clamp, show, parse, valuesFor, run, pulled, fullness };
