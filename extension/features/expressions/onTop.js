'use strict';
/**
 * v1.22 "On top" (docs/features/EDGE_CASES.md): a wiggle, a float… added to the user's OWN expression instead of
 * replacing it. Pure text work:
 *   split(code)   the statements before the last one + the last one, which is the value After Effects uses
 *   wrap(…)       theirs, kept word for word, gives `moeBase`; the preset runs in its own function (its variables
 *                 never meet theirs) and only what it ADDS to the plain value is added to moeBase
 *   yours(code)   their expression back out of a wrapped one (Trash, or a second On top)
 * An expression that ends in an if / for / var has no single last value: it is refused with a reason, never guessed.
 * The first line says "Yours + MOE …", never "// MOE": everywhere else it counts as the user's expression.
 */
const MARK = '// Yours + MOE ';
const OPEN = '// yours, kept:', CLOSE = '// what MOE adds:';
const BLOCKS = /^(if|for|while|do|switch|try|function)\b/;
const NO_VALUE = /^(if|for|while|do|switch|try|function|var|let|const|return|throw)\b|^\{/;
const CONTINUES_AFTER = /[-+*/%=<>!&|^~?:,.([{]$/;
const CONTINUES_WITH = /^([-+*/%=<>&|^?:,.)\]};([]|instanceof\b|in\b)/;

/** The top-level statements of an expression, comments left out of the decision but kept in the text. */
function statements(src) {
  const out = [];
  let i = 0, depth = 0, start = 0, bare = ''; // bare = the statement without comments and string contents
  const push = (end) => { if (bare.trim()) out.push({ text: src.slice(start, end), bare: bare.trim(), start }); start = end; bare = ''; };
  const nextCode = (k) => { const m = /^(?:\s|\/\/[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/.exec(src.slice(k)); return src.slice(k + m[0].length); };
  while (i < src.length) {
    const c = src[i], two = src.substr(i, 2);
    if (two === '//') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (two === '/*') { const e = src.indexOf('*/', i + 2); if (e < 0) return null; i = e + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === '\\' ? 2 : 1;
      if (j >= src.length) return null;
      bare += '""'; i = j + 1; continue;
    }
    if ('([{'.includes(c)) depth++;
    if (')]}'.includes(c)) { depth--; if (depth < 0) return null; }
    if (depth === 0 && c === ';') { bare += c; i++; push(i); continue; }
    if (depth === 0 && c === '}' && BLOCKS.test(bare.trim())) {
      bare += c; i++;
      if (!/^(else|catch|finally|while)\b/.test(nextCode(i))) push(i);
      continue;
    }
    if (depth === 0 && c === '\n' && bare.trim() && !CONTINUES_AFTER.test(bare.trim()) && !/\belse$/.test(bare.trim()) && !CONTINUES_WITH.test(nextCode(i))) { i++; push(i); continue; }
    bare += c; i++;
  }
  if (depth !== 0) return null;
  push(src.length);
  return out;
}

const trimmed = (s) => String(s).replace(/^\s+|\s+$/g, '');
/** { head, last } or { error }. */
function split(code) {
  const src = String(code || '').replace(/\r\n?/g, '\n');
  const st = statements(src);
  if (!st || !st.length) return { error: 'it could not be read' };
  const L = st[st.length - 1];
  if (NO_VALUE.test(L.bare)) return { error: 'it ends in an if / var / loop, not in one value' };
  const semi = L.bare.endsWith(';');
  // comments inside the last statement stay out of the brackets it is put in
  let last = L.text.replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str || ' ');
  last = trimmed(last);
  if (semi) last = trimmed(last.replace(/;$/, ''));
  return { head: trimmed(src.slice(0, L.start)), last };
}

const isWrapped = (code) => String(code || '').indexOf(MARK) === 0;
/** Their expression out of a wrapped one; any other code comes back as it is. */
function yours(code) {
  const s = String(code || '');
  if (!isWrapped(s)) return s;
  const a = s.indexOf(OPEN), b = s.indexOf(CLOSE);
  if (a < 0 || b < a) return s;
  const body = s.slice(a + OPEN.length, b);
  const m = /^([\s\S]*?)\n?var moeBase = \(([\s\S]*)\);\s*$/.exec(body);
  return m ? trimmed(`${m[1]}\n${m[2]};`) : s;
}

/** Their code + the preset's own code (without its tag line) → one expression, or { error }. */
function wrap(theirs, presetCode, label) {
  const u = split(yours(theirs)), p = split(presetCode);
  if (u.error) return { error: u.error };
  if (p.error) return { error: p.error };
  return { code: [
    `${MARK}${label}`, OPEN, ...(u.head ? [u.head] : []), `var moeBase = (${u.last});`, CLOSE,
    'function moeTop() {', ...(p.head ? [p.head] : []), `return (${p.last});`, '}',
    'var moeMove = moeTop();',
    // asked of `value`, not of moeBase: a pick-whipped property (layer.transform.position) is not an Array itself
    '(value instanceof Array) ? add(moeBase, sub(moeMove, value)) : moeBase + (moeMove - value);'
  ].join('\n') };
}

/** Presets that move the property around its value, so what they add can sit on another expression. */
const ADDS = new Set(['wiggle', 'wiggleX', 'wiggleY', 'wiggleRot', 'wiggleScale', 'wiggleDetail', 'wiggleXDetail', 'wiggleYDetail', 'wiggleRotDetail', 'wiggleScaleDetail', 'wiggleAlong', 'wiggleOneWay', 'zone', 'zoneTurn', 'zoneSize', 'organic', 'loopWiggle', 'float', 'orbit', 'drift', 'scatter', 'slideIn', 'swing', 'pendulum', 'timeRotate', 'clock']);

module.exports = { split, wrap, yours, isWrapped, statements, ADDS, MARK };
