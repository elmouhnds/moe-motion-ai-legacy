'use strict';
/**
 * v1.14 Typewriter (docs/features/TEXT_TITLES.md §Typewriter) — from the owner's Text Motion Preset 05.
 *
 * The preset typed the Source Text with an expression: a power-eased character count over Reveal Time, a cursor
 * ("|", "_", "*", ">") that blinks at BlinkingSpeed, a Hold, and an Exit that deletes the letters again. MOE keeps the
 * idea and makes it a tool:
 *   - the count lives on ONE slider, `MOE Typewriter` (0 → 100 %), as real keys timed from the playhead — re-key it,
 *     move it, ease it in the Graph Editor (the preset counted from the comp's 0 s);
 *   - the cursor stays solid while it types and blinks while it waits, like a real one (the preset blinked while
 *     typing and vanished at the end); it can stay after the text is typed;
 *   - Rhythm: a person's typing — a short pause after a space, a longer one after . , ! ? ، ؛ — deterministic, so a
 *     render is the same every time;
 *   - Arabic types letter by letter and stays joined: the text is cut, not faded, so After Effects shapes each new
 *     letter with its neighbour (animators by letter would break the joins — that is why the old one went by words);
 *   - a surrogate pair (emoji) is never cut in half.
 * `textAt()` is the reference; `expression()` is the same code, ASCII only, and tests run both.
 */

const CURSORS = { none: '', bar: '|', underscore: '_', block: '▍', arrow: '>' };

/* the reference AND the expression body: one source (the expression is this text, so they cannot drift apart) */
const SRC = `function moeTypeWeights(s, rhythm) {
  var w = [], i, ch, h, k = rhythm / 100;
  for (i = 0; i < s.length && i < 800; i++) {
    ch = s.charAt(i);
    h = Math.sin((i + 1) * 12.9898) * 43758.5453; h = h - Math.floor(h);
    var x = 1 + k * (h - 0.5) * 1.2;
    if (ch === " " || ch === "\\n" || ch === "\\r") { x = x + k * 0.8; }
    if (".,!?;:\\u060C\\u061B\\u061F".indexOf(ch) >= 0) { x = x + k * 2.5; }
    w.push(x);
  }
  return w;
}
function moeTypeCount(s, p, rhythm) {
  var n = s.length, target, sum = 0, i, w, acc = 0;
  if (n <= 0 || p <= 0) { return 0; }
  if (p >= 100) { return n; }
  if (rhythm <= 0 || n > 800) { return Math.floor(n * p / 100); }
  w = moeTypeWeights(s, rhythm);
  for (i = 0; i < w.length; i++) { sum += w[i]; }
  target = sum * p / 100;
  for (i = 0; i < w.length; i++) { acc += w[i]; if (acc > target) { return i; } }
  return n;
}
function moeType(s, p, t, o) {
  var n = s.length, c = moeTypeCount(s, p, o.rhythm), cur = o.cursor, on;
  if (c > 0 && c < n) { var cc = s.charCodeAt(c - 1); if (cc >= 0xD800 && cc <= 0xDBFF) { c = c + 1; } }
  var typing = (t >= o.t0 && t < o.t1) || (o.t2 > 0 && t >= o.t2 && t < o.t3);
  if (cur === "" ) { return s.substring(0, c); }
  if (o.t3 > 0 && t >= o.t3) { return ""; }
  if (c >= n && !o.keep) { return s; }
  on = typing || o.blink <= 0 || (Math.floor((t - o.t0) * o.blink * 2) % 2) === 0;
  return s.substring(0, c) + (on ? cur : " ");
}`;

// eslint-disable-next-line no-new-func
const REF = new Function(`${SRC}\nreturn { moeType: moeType, moeTypeCount: moeTypeCount };`)();

/** Times relative to the start: t1 typed, t2 delete starts, t3 empty (0 = no delete). */
function timing(o) {
  const t0 = 0, t1 = o.duration;
  const del = o.exit === 'backspace' && o.exitDuration > 0;
  const t2 = del ? t1 + o.hold : 0, t3 = del ? t2 + o.exitDuration : 0;
  return { t0, t1, t2, t3 };
}

/** Options for the expression / reference from the tool's args (times absolute, in the comp). */
function optsOf(args, start) {
  const T = timing(args);
  const at = (x) => (x ? Math.round((start + x) * 1000) / 1000 : 0);
  return { cursor: CURSORS[args.cursor] === undefined ? '|' : CURSORS[args.cursor], blink: Number(args.blink) || 0, keep: args.keep !== false, rhythm: Math.max(0, Math.min(100, Number(args.rhythm) || 0)),
    t0: Math.round(start * 1000) / 1000, t1: at(T.t1), t2: T.t2 ? at(T.t2) : 0, t3: T.t3 ? at(T.t3) : 0 };
}

/** The keys of the MOE Typewriter slider (0 → 100 %, and 100 → 0 for a delete), relative to the start. */
function keys(args) {
  const T = timing(args);
  const lin = args.ease === 'linear' || !args.ease;
  const k = (t, v) => Object.assign({ t, v }, lin ? { interp: 'linear' } : { easeIn: { speed: 0, influence: 45 }, easeOut: { speed: 0, influence: 45 } });
  const out = [k(T.t0, 0), k(T.t1, 100)];
  if (T.t3) out.push(k(T.t2, 100), k(T.t3, 0));
  return out;
}

/** What the text shows at time t (comp time), given the slider's value p (0…100). */
function textAt(text, p, t, opts) { return REF.moeType(String(text), p, t, opts); }

/** The Source Text expression (ASCII only, tagged). */
function expression(args, start) {
  const o = optsOf(args, start);
  const lit = (s) => JSON.stringify(s).replace(/[\u0080-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const fields = [`cursor: ${lit(o.cursor)}`, `blink: ${o.blink}`, `keep: ${o.keep}`, `rhythm: ${o.rhythm}`, `t0: ${o.t0}`, `t1: ${o.t1}`, `t2: ${o.t2}`, `t3: ${o.t3}`];
  return ['// MOE Typewriter', SRC, `var o = { ${fields.join(', ')} };`, 'moeType(text.sourceText.toString(), effect("MOE Typewriter")(1).value, time, o);'].join('\n');
}

module.exports = { CURSORS, SRC, timing, optsOf, keys, textAt, expression, count: (s, p, r) => REF.moeTypeCount(String(s), p, r || 0) };
