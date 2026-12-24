'use strict';
/**
 * v1.15 Text on Path (docs/features/TEXT_TOOLS.md) — the shapes a text can follow, and how it travels along them.
 *
 * After Effects' own Path Options do the work: the text layer gets one mask `MOE Path`, Text › Path Options › Path
 * points at it, and the text is laid on it by After Effects (glyph by glyph, with its own kerning and joins — Arabic
 * stays joined). This module is the maths both the tool and the preview use:
 *   shape(kind, rect, o)   → { vertices, inTangents, outTangents, closed } in the layer's own space, sized from the
 *                            text's measured box (sourceRectAtTime, read by After Effects) and sat on its baseline
 *   length(shape)          → the path's length (sampled, the same for a shape MOE draws and a mask the user drew)
 *   pointAt(shape, d)      → where a distance along it lands, and the tangent there (the preview lays glyphs on it)
 *   margins(o)             → where the centred text starts on the path, and the First Margin keys of a travel
 *
 * The paragraph is centred, for every language: After Effects then sits the text in the middle of the path, and the First
 * Margin moves it along by exactly its value (read in After Effects 26.5.4x3). "Left" is not safe there: a paragraph reads
 * right-to-left unless a script gave it a direction, even in English, so its END sat at the margin and the letters ran off
 * before the path's start.
 */

const KINDS = [
  { value: 'arc', label: 'Arc' }, { value: 'wave', label: 'Wave' }, { value: 'circle', label: 'Circle' },
  { value: 'scurve', label: 'S-curve' }, { value: 'line', label: 'Slope' }, { value: 'mask', label: 'My mask' }
];
const r3 = (x) => Math.round(x * 1000) / 1000;
const K = 0.5522847498;

/* one cubic segment of a circle of radius r around (cx, cy), from angle a0 to a1 (radians, ≤ 90°) */
function arcSeg(cx, cy, r, a0, a1) {
  const h = (4 / 3) * Math.tan((a1 - a0) / 4) * r;
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  return { p0, p1, out0: [-h * Math.sin(a0), h * Math.cos(a0)], in1: [h * Math.sin(a1), -h * Math.cos(a1)] };
}

/** Build a shape from cubic pieces [{ p0, p1, out0, in1 }] (each p1 is the next p0). */
function fromSegs(segs, closed) {
  const vertices = [], inTangents = [], outTangents = [];
  segs.forEach((s, i) => {
    if (i === 0) { vertices.push(s.p0); inTangents.push([0, 0]); }
    outTangents[outTangents.length] = s.out0;
    if (!(closed && i === segs.length - 1)) { vertices.push(s.p1); inTangents.push(s.in1); }
    else inTangents[0] = s.in1;
  });
  while (outTangents.length < vertices.length) outTangents.push([0, 0]);
  const q = (a) => a.map((p) => [r3(p[0]), r3(p[1])]);
  return { vertices: q(vertices), inTangents: q(inTangents), outTangents: q(outTangents), closed: !!closed };
}

/**
 * rect: the text's box in its layer ({ left, top, width, height }); o.bend 0…100; o.cycles (wave).
 * The path runs through the text's middle on its baseline (y = 0 for point text), a little longer than the text.
 */
function shape(kind, rect, o = {}) {
  const w = Math.max(20, Number(rect.width) || 200), h = Math.max(10, Number(rect.height) || 60);
  const cx = (Number(rect.left) || 0) + w / 2, y0 = 0;
  const bend = Math.max(0, Math.min(100, o.bend === undefined ? 50 : Number(o.bend))) / 100;
  if (kind === 'circle') {
    // the text wraps round: the circumference is the text's length plus a little air; it starts at the top
    const r = (w * 1.18) / (2 * Math.PI), cy = y0 + r;
    const segs = [];
    for (let i = 0; i < 4; i++) { const a0 = -Math.PI / 2 + (i * Math.PI) / 2; segs.push(arcSeg(cx, cy, r, a0, a0 + Math.PI / 2)); }
    return fromSegs(segs, true);
  }
  if (kind === 'arc') {
    // a rainbow: the bend is how much of a circle it is (30°…270°); the arc is 1.3 × the text
    const th = (30 + bend * 240) * Math.PI / 180, L = w * 1.3, r = L / th, cy = y0 + r;
    const n = Math.max(1, Math.ceil(th / (Math.PI / 2))), a0 = -Math.PI / 2 - th / 2, segs = [];
    for (let i = 0; i < n; i++) segs.push(arcSeg(cx, cy, r, a0 + (i * th) / n, a0 + ((i + 1) * th) / n));
    return fromSegs(segs, false);
  }
  if (kind === 'wave' || kind === 'scurve') {
    // a sine: two waves (or one S), the bend sets the height; each half-wave is one cubic
    const cycles = kind === 'scurve' ? 1 : Math.max(1, Math.min(4, Math.round(o.cycles || 2)));
    const L = w * 1.35, amp = h * (kind === 'scurve' ? 1.2 : 0.7) * (0.25 + bend * 1.5), x0 = cx - L / 2;
    const halves = cycles * 2, hw = L / halves, segs = [];
    for (let i = 0; i < halves; i++) {
      const xa = x0 + i * hw, xb = xa + hw, ya = y0, yb = y0, peak = (i % 2 ? 1 : -1) * amp;
      // a half sine with zero-crossings at the ends: handles at 1/3 of the half, pulled to 4/3 of the peak
      segs.push({ p0: [xa, ya], p1: [xb, yb], out0: [hw * 0.3642, peak * 4 / 3], in1: [-hw * 0.3642, peak * 4 / 3] });
    }
    return fromSegs(segs, false);
  }
  // 'line': a straight slope through the text's middle, bend = its angle (−30° … 30°)
  const ang = (bend - 0.5) * (Math.PI / 3), L = w * 1.3, dx = Math.cos(ang) * L / 2, dy = -Math.sin(ang) * L / 2;
  return fromSegs([{ p0: [cx - dx, y0 - dy], p1: [cx + dx, y0 + dy], out0: [0, 0], in1: [0, 0] }], false);
}

/* the cubic pieces of a shape (closing piece included when closed) */
function pieces(sh) {
  const v = sh.vertices, n = v.length, out = [];
  const last = sh.closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const j = (i + 1) % n;
    out.push([v[i], [v[i][0] + sh.outTangents[i][0], v[i][1] + sh.outTangents[i][1]], [v[j][0] + sh.inTangents[j][0], v[j][1] + sh.inTangents[j][1]], v[j]]);
  }
  return out;
}
function bez(c, t) {
  const u = 1 - t;
  return [0, 1].map((k) => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]);
}

/** Sampled points along the shape with their running distance. */
function samples(sh, per = 48) {
  const pts = [];
  let d = 0, prev = null;
  for (const c of pieces(sh)) {
    for (let i = prev ? 1 : 0; i <= per; i++) {
      const p = bez(c, i / per);
      if (prev) d += Math.hypot(p[0] - prev[0], p[1] - prev[1]);
      pts.push({ p, d });
      prev = p;
    }
  }
  return pts;
}
const length = (sh) => { const s = samples(sh); return s.length ? r3(s[s.length - 1].d) : 0; };

/** Where distance d along the path lands: { x, y, angle } (beyond the ends it carries on along the end's tangent, like After Effects). */
function pointAt(sh, d, S) {
  const s = S || samples(sh);
  if (s.length < 2) return { x: 0, y: 0, angle: 0 };
  const L = s[s.length - 1].d;
  const along = (a, b, t) => ({ x: a.p[0] + (b.p[0] - a.p[0]) * t, y: a.p[1] + (b.p[1] - a.p[1]) * t, angle: Math.atan2(b.p[1] - a.p[1], b.p[0] - a.p[0]) });
  if (d <= 0) { const a = s[0], b = s[1], seg = b.d - a.d || 1; return along(a, b, d / seg); }
  if (d >= L) { const a = s[s.length - 2], b = s[s.length - 1], seg = b.d - a.d || 1; return along(a, b, 1 + (d - L) / seg); }
  let lo = 0, hi = s.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].d < d) lo = m; else hi = m; }
  const a = s[lo], b = s[hi], seg = b.d - a.d || 1;
  return along(a, b, (d - a.d) / seg);
}

/**
 * A centred text's place on the path, and a travel's First Margin keys (times relative to the start):
 * o: { pathLength, textWidth, motion: 'none'|'travel'|'pingpong', duration }
 * → { centre, keys } — centre: the distance where the text starts when the margin is 0; keys: margins from there
 */
function margins(o) {
  const L = Math.max(1, Number(o.pathLength) || 1), W = Math.max(1, Number(o.textWidth) || 1);
  const centre = r3((L - W) / 2);
  const d = Math.max(0.1, Number(o.duration) || 3);
  const e = { easeIn: { speed: 0, influence: 50 }, easeOut: { speed: 0, influence: 50 } };
  const k = (t, v) => Object.assign({ t: r3(t), v: r3(v - centre) }, e);
  let keys = [];
  // k(time, where the text starts on the path)
  // travel: the whole text comes on at the start of the path and leaves at its end
  if (o.motion === 'travel') keys = [k(0, -W), k(d, L)];
  else if (o.motion === 'pingpong') keys = [k(0, 0), k(d / 2, Math.max(0, L - W)), k(d, 0)];
  return { centre, keys };
}

module.exports = { KINDS, shape, length, pointAt, samples, margins };
