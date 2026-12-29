'use strict';
/**
 * v1.41 (docs/features/WIGGLE_FIELD.md - the owner approved it on a live preview): the maths of the Motion tab's Wiggle.
 *
 * Limits   After Effects' own wiggle(freq, 1, 3, roughness) gives the noise. Its three layers of noise can add up to more
 *          than 1, so the sum is divided by what they can reach (1 + m + m^2) and held to -1..1: a layer never leaves the
 *          limits you drew. `limit` is the reference, LIM the same line inside the expression.
 * A part   "from / to" keeps the movement inside a part of the comp, with a soft FADE at each end that is really cut.
 * of the   A start at 0 or an end at the comp's end is not faded. `envelope` is the reference, `windowed` the expression.
 * time
 * Pure: no host, no DOM. Tests run the expressions and compare them with these functions.
 */
const OCT = 3, FADE = 0.35;
const reach = (m) => 1 + m + m * m;
/** Raw noise (what wiggle added for an amount of 1) -> -1..1. */
const limit = (raw, m) => Math.max(-1, Math.min(1, raw / reach(m)));
/** Two limited amounts -> the offset in the comp: wide and tall in px, turned by `angle` (clockwise, y points down). */
function offset(a, b, z) {
  const r = (z.angle || 0) * Math.PI / 180, x = a * z.wide, y = b * z.tall;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
}
const smooth = (u) => { const q = Math.max(0, Math.min(1, u)); return q * q * (3 - 2 * q); };
/** How much of the movement there is at time t (0..1). */
function envelope(t, from, to, dur) {
  const f = Math.max(0.01, Math.min(FADE, (to - from) / 2));
  return (from <= 0 ? 1 : smooth((t - from) / f)) * (to >= dur ? 1 : smooth((to - t) / f));
}
/** The window a comp can hold: { from, to, cut }. An end past the comp (or none) is the comp's end. */
function windowOf(from, to, dur) {
  const b = to === null || to === undefined || to >= dur - 1e-6 ? dur : to;
  const a = from > 0 && from < b - 0.05 ? from : 0;
  return { from: a, to: b, cut: a > 0 || b < dur };
}

/* ---------- the same, as expressions. n(name) = a number or its slider ---------- */
const NOISE = (n, amount) => `var m = ${n('mult')}, L = 1 + m + m * m, w = wiggle(${n('freq')}, ${amount}, ${OCT}, m);\n`;
const LIM = (i) => `Math.max(-1, Math.min(1, (w${i} - value${i}) / L))`;
const CODE = {
  zone: (n) => `${NOISE(n, 1)}var x = ${LIM('[0]')} * ${n('wide')}, y = ${LIM('[1]')} * ${n('tall')}, r = degreesToRadians(${n('angle')});\nvar d = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];\nvalue.length > 2 ? add(value, [d[0], d[1], 0]) : add(value, d);`,
  turn: (n) => `${NOISE(n, 1)}value + ${LIM('')} * ${n('amp')};`,
  size: (n) => `${NOISE(n, 1)}var d = ${LIM('[0]')} * ${n('amp')};\nvalue.length > 2 ? add(value, [d, d, d]) : add(value, [d, d]);`
};
/** A preset's code ({ head, last } from onTop.split) that only moves between From and To. */
function windowed(parts, n) {
  return [
    ...(parts.head ? [parts.head] : []), `var moeWay = (${parts.last});`,
    `var moeA = ${n('from')}, moeB = ${n('to')}, moeF = Math.max(0.01, Math.min(${FADE}, (moeB - moeA) / 2));`,
    'var moeU = Math.max(0, Math.min(1, (time - moeA) / moeF)), moeV = Math.max(0, Math.min(1, (moeB - time) / moeF));',
    'var moeK = (moeA <= 0 ? 1 : moeU * moeU * (3 - 2 * moeU)) * (moeB >= thisComp.duration - 0.001 ? 1 : moeV * moeV * (3 - 2 * moeV));',
    'value.length ? add(value, mul(sub(moeWay, value), moeK)) : value + (moeWay - value) * moeK;'
  ].join('\n');
}

module.exports = { CODE, windowed, envelope, windowOf, offset, limit, reach, smooth, OCT, FADE };
