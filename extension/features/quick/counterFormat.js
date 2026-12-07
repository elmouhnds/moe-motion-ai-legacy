'use strict';
/**
 * Number Counter format (v1.6, docs/features/COUNTER.md — the owner: "compare with that counter, make ours better in our
 * style, and add symbols like the new riyal sign and the dirham, besides the dollar").
 *
 * ONE source of truth, two places: SRC is plain ES3 code. The panel runs it (format(), the composer's live number) and
 * the Source Text expression carries the SAME text (expression()), so what the preview shows is what After Effects
 * writes — tests compare the two on many values.
 *
 *   style    number 1,234.5 · compact 1.2K (K M B T) · mmss 2:05 · hms 1:02:05
 *   group    comma 1,000 · dot 1.000 · space 1 000 · none 1000        mark   dot 0.5 · comma 0,5
 *   sign     minus (−5 / 5) · both (−5 / +5)                           pad    zeros to at least N integer digits
 *   digits   latin 0–9 · arabic ٠–٩ (Arabic-Indic, with the Arabic separators ٬ ٫)
 *   currency none · usd $ · sar ⃁ (Saudi riyal sign, U+20C1, Unicode 17) · sarText ر.س · aed ⃃ (UAE dirham sign,
 *            U+20C3, Unicode 18) · aedText د.إ · eur € · gbp £ · percent %
 *   at       auto (signs before, Arabic abbreviations and % after) · before · after
 * The new riyal and dirham signs need a font that has them — the tool's card says so (a missing glyph is a box in AE).
 */

// ONE function, written once: the panel calls it, and its own source text (Function.prototype.toString) is what the
// Source Text expression carries — no eval, no second copy. Keep it ES3 and ASCII only (it runs in After Effects'
// expression engine): var, plain loops, no closures over this module, non-ASCII only as \u escapes.
/* eslint-disable no-var, prefer-template, one-var */
function moeCountFmt(v, o) {
  var neg = v < 0, a = Math.abs(v), s, i, u, t, h, m, sec, ss, r, c, zero, sg;
  function grp(x) { var g = o.group, out = '', n = 0, k; if (!g) return x; for (k = x.length - 1; k >= 0; k--) { out = x.charAt(k) + out; n++; if (n % 3 === 0 && k > 0) out = g + out; } return out; }
  function fix(x, d) { var f = x.toFixed(d).split('.'); while (f[0].length < o.pad) f[0] = '0' + f[0]; return grp(f[0]) + (f.length > 1 ? o.mark + f[1] : ''); }
  function two(x) { return x < 10 ? '0' + x : String(x); }
  if (o.style === 'compact') { u = ['', 'K', 'M', 'B', 'T']; i = 0; while (a >= 999.5 && i < 4) { a = a / 1000; i++; } s = fix(a, o.dec) + u[i]; }
  else if (o.style === 'mmss' || o.style === 'hms') {
    t = o.dec > 0 ? a : Math.floor(a + 1e-9); h = Math.floor(t / 3600); m = Math.floor((t - h * 3600) / 60); sec = t - h * 3600 - m * 60;
    ss = sec.toFixed(o.dec); if (Number(ss) < 10) ss = '0' + ss; ss = ss.replace('.', o.mark);
    s = o.style === 'hms' ? h + ':' + two(m) + ':' + ss : (h * 60 + m) + ':' + ss;
  } else s = fix(a, o.dec);
  if (o.arabic) { r = ''; for (i = 0; i < s.length; i++) { c = s.charCodeAt(i); r += c >= 48 && c <= 57 ? String.fromCharCode(1632 + c - 48) : s.charAt(i); } s = r; }
  zero = Number(a.toFixed(o.dec)) === 0; sg = neg && !zero ? '-' : (o.plus && v > 0 && !zero ? '+' : '');
  if (o.sym) s = o.symAt === 'after' ? s + o.gap + o.sym : o.sym + o.gap + s;
  return sg + o.prefix + s + o.suffix;
}
/* eslint-enable no-var, prefer-template, one-var */
const SRC = moeCountFmt.toString();

const STYLES = ['number', 'compact', 'mmss', 'hms'];
const GROUPS = { comma: ',', dot: '.', space: ' ', none: '' };
const MARKS = { dot: '.', comma: ',' };
/** Symbols: [id, the text, where it goes when "auto", a space between, label, needs a new font]. */
const CURRENCIES = [
  ['none', '', 'before', false, 'None', false],
  ['usd', '$', 'before', false, 'Dollar', false],
  ['sar', '⃁', 'before', true, 'Riyal sign', true],
  ['sarText', 'ر.س', 'after', true, 'Riyal (ر.س)', false],
  ['aed', '⃃', 'before', true, 'Dirham sign', true],
  ['aedText', 'د.إ', 'after', true, 'Dirham (د.إ)', false],
  ['eur', '€', 'before', false, 'Euro', false],
  ['gbp', '£', 'before', false, 'Pound', false],
  ['percent', '%', 'after', false, 'Percent', false]
];
const currency = (id) => CURRENCIES.find((c) => c[0] === id) || CURRENCIES[0];

/** The counter's args (Quick Counter's own, old ones included) → the options SRC reads. */
function optionsOf(a) {
  const c = currency(a.currency);
  const group = a.separator === false ? 'none' : (a.group || 'comma');
  let mark = MARKS[a.mark] || '.';
  // a decimal mark that is also the grouping mark would make 1.000 unreadable: the other one wins
  if (mark === GROUPS[group]) mark = mark === '.' ? ',' : '.';
  // Arabic-Indic digits take the Arabic separators (٬ thousands, ٫ decimal) — never a Latin comma among them
  const arabic = a.digits === 'arabic';
  let g = GROUPS[group] === undefined ? ',' : GROUPS[group];
  if (arabic) { if (g === ',' || g === '.') g = '\u066C'; mark = '\u066B'; }
  return {
    style: STYLES.includes(a.style) ? a.style : 'number', dec: Math.max(0, Math.min(6, a.decimals | 0)),
    group: g, mark, pad: Math.max(0, Math.min(12, a.pad | 0)),
    plus: a.sign === 'both', arabic,
    sym: c[1], symAt: a.currencyAt === 'before' || a.currencyAt === 'after' ? a.currencyAt : c[2], gap: c[1] && c[3] ? ' ' : '',
    prefix: String(a.prefix || ''), suffix: String(a.suffix || '')
  };
}

/** The text the counter shows for value v (the panel's preview — the same code the expression runs). */
const format = (v, a) => moeCountFmt(Number(v) || 0, optionsOf(a || {}));

/** A string literal with every non-ASCII character escaped (\uXXXX). */
const lit = (s) => `"${String(s).replace(/[\\"]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`)}"`;
/** The Source Text expression (ASCII only): SRC + this counter's options + the MOE Counter slider. */
function expression(a) {
  const o = optionsOf(a || {});
  const fields = Object.keys(o).map((k) => `${k}: ${typeof o[k] === 'string' ? lit(o[k]) : JSON.stringify(o[k])}`);
  return ['// MOE Counter', SRC, `var o = { ${fields.join(', ')} };`, 'moeCountFmt(effect("MOE Counter")(1).value, o);'].join('\n');
}

module.exports = { SRC, format, expression, optionsOf, CURRENCIES, STYLES, GROUPS, MARKS, currency };
