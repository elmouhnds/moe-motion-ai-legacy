'use strict';
/**
 * v1.15 Kashida (docs/features/TEXT_TOOLS.md) — the Arabic stretch: tatweel (U+0640 ـ) drawn into the joins of the
 * words, so a word grows longer the way a calligrapher stretches it, and settles back.
 *
 * Where a kashida may go (Unicode Arabic joining): after a letter that joins to the NEXT one (dual-joining: ب ت ث ج ح
 * خ س ش ص ض ط ظ ع غ ف ق ك ل م ن ه ي ئ ى …) and before an Arabic letter that joins from the right — never after
 * ا د ذ ر ز و ة ء (they do not join forward), never between ل and an alef (the lam-alef ligature would break), and
 * after the harakat that sit on the letter, never between a letter and its marks.
 *
 * v1.19 where in the word (the owner): Right (the first join — the start of an Arabic word), Middle, Left (the last
 * join, the v1.15 'One per word'), or Every join; and which words: every word, or only the first / last one.
 *
 * The count lives on ONE slider, `MOE Kashida` (tatweels per join; a fraction spreads over the joins in order, so the
 * stretch grows one join at a time). The Source Text expression is `SRC` — the same code the panel previews with
 * (tests run both). The text is changed by an expression, not by animators, so the letters stay joined.
 */

const TATWEEL = 'ـ';

/* the reference AND the expression body (ASCII only — \u escapes inside the strings) */
const SRC = `function moeKashJoinsNext(c) {
  var k = c.charCodeAt(0);
  if (k === 0x0640) { return true; }
  if ("\\u0627\\u0623\\u0625\\u0622\\u0671\\u062F\\u0630\\u0631\\u0632\\u0648\\u0624\\u0629\\u0621\\u0698\\u0688\\u0691".indexOf(c) >= 0) { return false; }
  return (k >= 0x0626 && k <= 0x064A) || k === 0x067E || k === 0x0686 || k === 0x06A9 || k === 0x06AF || k === 0x06CC || k === 0x06A4;
}
function moeKashLetter(c) {
  var k = c.charCodeAt(0);
  if (k === 0x0621) { return false; }
  return (k >= 0x0622 && k <= 0x064A) || (k >= 0x0671 && k <= 0x06D3);
}
function moeKashMark(c) {
  var k = c.charCodeAt(0);
  return (k >= 0x064B && k <= 0x065F) || k === 0x0670;
}
function moeKashJoints(s, place, words) {
  var groups = [], cur = [], out = [], i, j, a, b, g, n;
  for (i = 0; i < s.length; i++) {
    a = s.charAt(i);
    if (moeKashMark(a)) { continue; }
    if (!moeKashLetter(a) && a !== "\\u0640") { if (cur.length) { groups.push(cur); } cur = []; continue; }
    j = i + 1;
    while (j < s.length && moeKashMark(s.charAt(j))) { j++; }
    if (j >= s.length) { break; }
    b = s.charAt(j);
    if (moeKashJoinsNext(a) && moeKashLetter(b) && !(a === "\\u0644" && "\\u0627\\u0623\\u0625\\u0622".indexOf(b) >= 0)) { cur.push(j); }
  }
  if (cur.length) { groups.push(cur); }
  if (words === "first") { groups = groups.slice(0, 1); } else if (words === "last") { groups = groups.slice(groups.length - 1); }
  for (g = 0; g < groups.length; g++) {
    n = groups[g].length;
    if (place === "all") { for (j = 0; j < n; j++) { out.push(groups[g][j]); } }
    else if (place === "start") { out.push(groups[g][0]); }
    else if (place === "middle") { out.push(groups[g][Math.floor((n - 1) / 2)]); }
    else { out.push(groups[g][n - 1]); }
  }
  return out;
}
function moeKashida(s, n, place, words) {
  var at = moeKashJoints(s, place, words), out = "", i, p = 0, each, extra, k, m, t;
  if (!at.length || !(n > 0)) { return s; }
  n = Math.min(n, 40);
  each = Math.floor(n);
  extra = Math.round((n - each) * at.length);
  for (i = 0; i < at.length; i++) {
    out += s.substring(p, at[i]);
    m = each + (i < extra ? 1 : 0);
    t = "";
    for (k = 0; k < m; k++) { t += "\\u0640"; }
    out += t;
    p = at[i];
  }
  return out + s.substring(p);
}`;

// eslint-disable-next-line no-new-func
const REF = new Function(`${SRC}\nreturn { moeKashida: moeKashida, moeKashJoints: moeKashJoints };`)();

/* Where in each word (Arabic reads right to left: the start of a word is its right side). The values are stored in
 * presets and expressions — 'word' (the end, the v1.15 default) and 'all' keep their meaning; new ones are added. */
const PLACES = [
  { value: 'start', label: 'Right', hint: 'At the start of each word — its first join, on the right' },
  { value: 'middle', label: 'Middle', hint: 'At the middle join of each word' },
  { value: 'word', label: 'Left', hint: 'At the end of each word — its last join, on the left, like a calligrapher' },
  { value: 'all', label: 'Every join', hint: 'In every join of each word' }
];
/* Which words of the text: all of them, or only the first (rightmost) or the last (leftmost) word that can stretch. */
const WORDS = [
  { value: 'all', label: 'Every word', hint: 'Every word that can take a kashida' },
  { value: 'first', label: 'First word', hint: 'Only the first word — the rightmost in Arabic' },
  { value: 'last', label: 'Last word', hint: 'Only the last word — the leftmost in Arabic' }
];
const PLACE_IDS = PLACES.map((p) => p.value);
const WORD_IDS = WORDS.map((w) => w.value);
const placeOf = (p) => (PLACE_IDS.includes(p) ? p : 'word');
const wordsOf = (w) => (WORD_IDS.includes(w) ? w : 'all');
const STYLES = [{ value: 'stretch', label: 'Stretch' }, { value: 'pulse', label: 'Stretch & back' }, { value: 'breathe', label: 'Breathe (loop)' }];
const hasArabic = (s) => /[؀-ۿ]/.test(String(s || ''));

/** The text with n tatweels per join (the reference — the expression is the same code). */
function stretch(text, n, place = 'word', words = 'all') { return REF.moeKashida(String(text), Number(n) || 0, placeOf(place), wordsOf(words)); }
/** Where the kashidas go: the index each one is inserted before. */
function joints(text, place = 'word', words = 'all') { return REF.moeKashJoints(String(text), placeOf(place), wordsOf(words)); }

/** The MOE Kashida slider's keys (relative to the start): stretch to `amount` and stay, or go back, or loop. */
function keys(args) {
  const d = Math.max(0.05, Number(args.duration) || 1);
  const a = Math.max(0, Number(args.amount) || 0);
  const k = (t, v) => ({ t, v, easeIn: { speed: 0, influence: 60 }, easeOut: { speed: 0, influence: 60 } });
  if (args.style === 'pulse' || args.style === 'breathe') return [k(0, 0), k(d / 2, a), k(d, 0)];
  return [k(0, 0), k(d, a)];
}

/** The slider's own expression: only Breathe loops (tagged, so Trash finds it). */
const sliderExpression = (args) => (args.style === 'breathe' ? '// MOE Kashida\nloopOut("cycle");' : '');

/** The Source Text expression (ASCII only, tagged). */
function expression(args) {
  return ['// MOE Kashida', SRC, `moeKashida(text.sourceText.toString(), effect("MOE Kashida")(1).value, "${placeOf(args.place)}", "${wordsOf(args.words)}");`].join('\n');
}

module.exports = { TATWEEL, SRC, PLACES, WORDS, STYLES, hasArabic, stretch, joints, keys, expression, sliderExpression };
