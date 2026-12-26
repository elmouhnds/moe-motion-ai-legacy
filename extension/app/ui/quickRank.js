'use strict';
/**
 * Quick search ranking (v1.25, docs/features/QUICK_REACH.md), pure: how well the words match, then what you use, then
 * what everybody uses. It forgives one slip of the finger, knows the first letters of a name ("gb") and the Arabic
 * words for After Effects' everyday effects.
 */
/* what motion designers reach for daily, in that order: a small push when the words match equally well */
const COMMON_LIST = ['Gaussian Blur', 'Fast Box Blur', 'Glow', 'Drop Shadow', 'Fill', 'Tint', 'Curves', 'Levels', 'Hue/Saturation', 'Lumetri Color', 'Gradient Ramp', '4-Color Gradient', 'Transform',
  'Fractal Noise', 'Turbulent Displace', 'Linear Wipe', 'Radial Wipe', 'Stroke', 'CC Particle World', 'Camera Lens Blur', 'Directional Blur', 'Keylight (1.2)', 'Set Matte', 'Echo', 'Posterize Time', 'Mosaic', 'Noise', 'Corner Pin', 'Motion Tile',
  'Pre-compose', 'Easy Ease', 'Null Object', 'Adjustment Layer', 'Solid', 'Duplicate', 'Split Layer', 'Trim Comp to Work Area', 'Create Shapes from Text'];
const COMMON = new Map(COMMON_LIST.map((n, i) => [n, 9 - 3 * (i / COMMON_LIST.length)]));
/* Arabic words -> the English word(s) After Effects uses */
const AR = [['ضباب|بلور|ضبابيه|تمويه|تغبيش', 'blur'], ['توهج|جلو|اضاءه', 'glow'], ['ظل|شادو|ظلال', 'shadow'], ['تدرج|جريدينت|جرادينت', 'gradient'], ['ضوضاء|نويز|حبوب', 'noise'], ['تعبئه|فيل|ملء', 'fill'],
  ['منحنيات|كيرفز', 'curves'], ['مستويات|ليفلز', 'levels'], ['تشبع', 'saturation'], ['لون|الوان', 'color'], ['حد|حدود|استروك', 'stroke'], ['مسح|وايب', 'wipe'], ['موزاييك|بيكسل', 'mosaic'], ['تشويه|تموج', 'displace'],
  ['كروما|كيلايت|خضراء', 'keylight'], ['جسيمات|بارتكل', 'particle'], ['صدي|ايكو', 'echo'], ['بريكومب|بري', 'pre-compose'], ['نل|نال', 'null'], ['ادجستمنت|تعديل', 'adjustment'], ['سوليد', 'solid'], ['كاميرا', 'camera'],
  ['شكل|اشكال', 'shape'], ['نص|تكست|كتابه', 'text'], ['رندر|تصدير', 'render'], ['ايز|تنعيم', 'ease'], ['نسخ|كرر', 'duplicate'], ['قص|سبليت', 'split'], ['زجاج', 'glass'], ['زوم', 'zoom'], ['خلفيه', 'background']];
const norm = (s) => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();
const ARM = new Map(); AR.forEach(([a, e]) => a.split('|').forEach((w) => ARM.set(w, e)));

/** The typed words, Arabic ones turned into After Effects' own. An unknown Arabic word stays (and matches nothing). */
function wordsOf(q) { return norm(q).split(/\s+/).filter(Boolean).map((w) => ARM.get(w) || ARM.get(w.replace(/^ال/, '')) || w); }

/** One slip of the finger: a letter missing, added, wrong, or two swapped. */
function near(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/* an item's name cut into words, once per item: this runs over thousands of them on every key */
const CUT = new WeakMap();
function cut(it) {
  let c = CUT.get(it);
  if (!c) {
    const n = norm(it.name), parts = [];
    n.replace(/[a-z0-9\u0621-\u064a]+/g, (w, at) => { parts.push([w, at]); return w; });
    c = { n, parts, d: norm(it.desc), initials: parts.map(([p]) => p[0]).join('') };
    CUT.set(it, c);
  }
  return c;
}

/** How well an item matches: { s, hit: [[from, to] in the name] } or null. */
function match(it, words) {
  const { n, parts, d, initials } = cut(it), full = words.join(' ');
  const at = n.indexOf(full);
  if (n === full) return { s: 100, hit: [[0, n.length]] };
  if (at === 0) return { s: 82, hit: [[0, full.length]] };
  const starts = words.map((w) => parts.find(([p]) => p.startsWith(w)));
  if (starts.every(Boolean)) return { s: 78, hit: starts.map((p, i) => [p[1], p[1] + words[i].length]) };
  if (words.length === 1 && full.length >= 2 && parts.length >= 2 && initials.startsWith(full)) return { s: 72, hit: parts.slice(0, full.length).map(([, a]) => [a, a + 1]) };
  if (at > 0 && full.length > 1) return { s: 50, hit: [[at, at + full.length]] };
  if (words.every((w) => w.length > 1 && n.includes(w))) return { s: 45, hit: words.map((w) => [n.indexOf(w), n.indexOf(w) + w.length]) };
  const slip = words.map((w) => parts.find(([p]) => p.startsWith(w)) || (w.length >= 4 && parts.find(([p]) => near(w, p) || near(w, p.slice(0, w.length)) || near(w, p.slice(0, w.length + 1)))));
  if (slip.every(Boolean)) return { s: 34, hit: slip.map(([p, a]) => [a, a + p.length]) };
  if (words.every((w) => w.length > 2 && (n.includes(w) || d.includes(w)))) return { s: 16, hit: [] };
  return null;
}

/** Ranked results. used: { id: { n, at } } - what this person ran before. moe: MOE's own first among equals (the panels). */
function rank(items, q, { used = {}, moe = false, limit = 40, now = Date.now() } = {}) {
  const words = wordsOf(q);
  if (!words.length) return [];
  const out = [];
  items.forEach((x, i) => {
    const m = match(x, words);
    if (!m) return;
    const u = used[x.id], mine = u ? Math.min(20, 7 * Math.log2(1 + u.n)) + (now - u.at < 7 * 864e5 ? 4 : 0) : 0;
    const kind = x.kind === 'ae-effect' || x.kind === 'ae-command' ? 6 : x.kind === 'ae-preset' ? 0 : moe ? 12 : 3;
    out.push({ x: Object.assign({}, x, { hit: m.hit, mine: !!u }), i, s: m.s + mine + kind + (COMMON.get(x.name) || 0) - x.name.length * 0.08 });
  });
  return out.sort((a, b) => b.s - a.s || a.i - b.i).slice(0, limit).map((o) => o.x);
}

module.exports = { rank, match, near, wordsOf, COMMON };
