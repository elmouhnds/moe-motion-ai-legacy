'use strict';
/**
 * The maths of the sixteen Pro commands (docs/features/QUICK_PRO.md). Pure: no Premiere here, so every number is tested.
 * Keys are [frame from the clip's start, value]. A scale value is a factor of the clip's own scale; a move is a part of the frame (1 = the
 * whole frame). Every move ends on exactly 1 or 0, so a clip always comes back to where it was.
 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));

/** From the playhead on it is closer: the frame before still has the old size, so nothing glides. */
const punch = (at, by = 1.12) => [[0, 1]].concat(at > 1 ? [[at - 1, 1]] : [], [[at, by]]);
/** Slower the longer the clip is; every second clip goes the other way. */
function push(len, fps, i = 0) { const by = 1 + Math.min(0.12, 0.03 + 0.01 * (len / fps)); return i % 2 ? [[0, by], [len - 1, 1]] : [[0, 1], [len - 1, by]]; }

/** How long a cut's move may be on one side: a quarter of a second, and never more than half of the clip. */
const side = (len, fps) => Math.min(Math.max(3, Math.round(fps * 0.25)), Math.floor((len - 1) / 2));
function zoom(lenA, lenB, fps) {
  const a = side(lenA, fps), b = side(lenB, fps); if (a < 2 || b < 2) return null;
  const A = steps(a, (k, i) => [lenA - 1 - a + i, k * k]), B = steps(b, (k, i) => [i, (1 - k) * (1 - k)]), of = (l, f) => l.map(([t, k]) => [t, f(k)]);
  return { a: { scale: of(A, (k) => 1 + 0.35 * k), blur: of(A, (k) => 30 * k) }, b: { scale: of(B, (k) => 1 + 0.35 * k), blur: of(B, (k) => 30 * k) } };
}
/** The slide is always smaller than what the enlargement hides, so no edge is seen. */
function whip(lenA, lenB, fps) {
  const a = side(lenA, fps), b = side(lenB, fps); if (a < 2 || b < 2) return null;
  const A = steps(a, (k, i) => [lenA - 1 - a + i, k]), B = steps(b, (k, i) => [i, 1 - k]), of = (l, f) => l.map(([t, k]) => [t, f(k)]);
  const part = (l, way) => ({ scale: of(l, (k) => 1 + 0.3 * k), x: of(l, (k) => way * 0.145 * k * k), blur: of(l, (k) => 60 * k * k) });
  return { a: part(A, -1), b: part(B, 1) };
}
function shake(len, at, fps) {
  const n = Math.min(Math.round(fps * 0.5), len - 1 - at); if (n < 4) return null;
  const l = steps(n, (k, i) => { const s = 0.05 * (1 - k) * (1 - k), m = s * 0.48; return [at + i, 1 + s, m * Math.cos(i * 2.4), m * Math.sin(i * 3.7 + 1)]; });
  const first = at > 0 ? [[at - 1, 1, 0, 0]] : []; const all = first.concat(l);
  return { scale: all.map((x) => [x[0], x[1]]), move: all.map((x) => [x[0], [x[2], x[3]]]) };
}
/** One pulse for each marker inside the clip; lighter where the markers are close. marks: frames from the clip's start. */
function beat(len, marks, fps) {
  const m = [...new Set(marks.filter((x) => x >= 0 && x < len - 2))].sort((a, b) => a - b), out = []; let free = 0, n = 0;
  m.forEach((x, i) => {
    const gap = (i + 1 < m.length ? m[i + 1] : len) - x, d = Math.min(Math.round(fps * 0.3), gap - 3, len - 1 - x); if (d < 2) return;
    const from = Math.max(free, x - 2); if (from < x) out.push([from, 1]);
    out.push([x, 1 + (gap < fps * 0.4 ? 0.04 : 0.08)], [x + d, 1]); free = x + d; n++;
  });
  return { keys: tidy(out), n };
}
/** One value per frame, in order: the last one said wins. */
function tidy(l) { const m = new Map(); l.forEach(([f, v]) => m.set(f, v)); return [...m].sort((a, b) => a[0] - b[0]); }

/** Speech over the music, [from, to] in frames of the music clip. Short pauses stay low. */
function duck(len, spans, fps, low = Math.pow(10, -12 / 20)) {
  const r = Math.max(2, Math.round(fps * 0.25)), l = [];
  spans.map(([a, b]) => [Math.max(0, a), Math.min(len - 1, b)]).filter(([a, b]) => b > a).sort((x, y) => x[0] - y[0]).forEach(([a, b]) => { const z = l[l.length - 1]; if (z && a - z[1] < fps * 0.7) z[1] = Math.max(z[1], b); else l.push([a, b]); });
  const k = [];
  l.forEach(([a, b]) => { if (a > 0) k.push([Math.max(0, a - r), a < r ? 1 - (1 - low) * (1 - a / r) : 1]); k.push([a, low], [b, low]); if (b < len - 1) k.push([Math.min(len - 1, b + r), 1]); });
  return { keys: tidy(k), n: l.length };
}
function fade(len, fps) { const n = Math.min(Math.round(fps * 0.5), Math.floor(len / 4)); return n < 1 ? null : [[0, 0], [n, 1], [len - 1 - n, 1], [len - 1, 0]]; }
/** Two frames at a cut in the sound. */
const join = (len, head, tail, n = 2) => (len < n * 2 + 2 ? null : (head ? [[0, 0], [n, 1]] : [[0, 1]]).concat(tail ? [[len - 1 - n, 1], [len - 1, 0]] : []));

/** What nothing covers, from the start to the last clip. spans: [start, end]. */
function gaps(spans) {
  const out = []; let at = 0;
  spans.slice().sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a > at) out.push([at, a]); at = Math.max(at, b); });
  return out;
}
/** How far something at `t` goes to the left when those gaps are closed; what is inside a gap goes to its start. */
const closes = (list, t) => list.reduce((s, [a, b]) => s + (t >= b ? b - a : t > a ? t - a : 0), 0);

/** Clips one after the other, each ending on the last marker it can reach. Never longer than it is. */
function onBeat(clips, marks) {
  let p = clips[0].start; const m = marks.slice().sort((a, b) => a - b);
  return clips.map((c) => {
    const len = c.end - c.start, can = m.filter((x) => x > p && x <= p + len), end = can.length ? can[can.length - 1] : p + len, r = { start: p, end, hit: can.length > 0, after: !m.some((x) => x > p) };
    p = end; return r;
  });
}
/** The cut nearest the playhead among clips that touch. l: [{ track, start, end }] */
function nearest(l, playhead) {
  let best = null; const by = new Map(); l.forEach((c) => by.set(`${c.track}:${c.start}`, c));
  l.forEach((a) => { const b = by.get(`${a.track}:${a.end}`); if (!b || b === a) return; const d = Math.abs(a.end - playhead); if (!best || d < best.d || (d === best.d && a.track > best.a.track)) best = { a, b, d }; });
  return best;
}

/** Where 2, 3 or 4 pictures go, in pixels of the sequence. */
function cells(n, W, H) {
  const g = Math.round(Math.min(W, H) * 0.008), wide = W >= H, c = n === 4 ? 2 : wide ? n : 1, r = Math.ceil(n / c), w = (W - g * (c - 1)) / c, h = (H - g * (r - 1)) / r;
  return Array.from({ length: n }, (_, i) => ({ x: (i % c) * (w + g), y: Math.floor(i / c) * (h + g), w, h }));
}
/** A picture of w x h that fills a cell: its scale in %, where its middle goes (part of the frame) and what is cropped away on each side in %. */
function fit(w, h, cell, W, H) {
  const s = Math.max(cell.w / w, cell.h / h);
  return { scale: s * 100, pos: [(cell.x + cell.w / 2) / W, (cell.y + cell.h / 2) / H], cropX: Math.max(0, (1 - cell.w / (w * s)) * 50), cropY: Math.max(0, (1 - cell.h / (h * s)) * 50) };
}
/** Bottom right; where the clip is already small in a corner, the next corner. */
function pip(w, h, W, H, now) {
  const s = (W * (W >= H ? 0.28 : 0.42)) / w, m = Math.min(W, H) * 0.05, x = (m + w * s / 2) / W, y = (m + h * s / 2) / H, C = [[1 - x, 1 - y], [x, 1 - y], [x, y], [1 - x, y]];
  const at = now && Math.abs(now.scale / 100 - s) < s * 0.02 ? C.findIndex((c) => Math.hypot(c[0] - now.pos[0], c[1] - now.pos[1]) < 0.02) : -1;
  return { scale: s * 100, pos: C[(at + 1) % 4], again: at >= 0 };
}
/** The scale in % that covers the frame, a little over. */
const cover = (w, h, W, H) => Math.max(W / w, H / h) * 105;

/** Reads only: what an editor looks for before the export. l: [{ kind, start, end, off }], frame: ticks of one frame. */
function check(l, frame) {
  const out = [], v = l.filter((c) => c.kind === 'video'), on = v.filter((c) => !c.off), end = l.reduce((m, c) => Math.max(m, c.end), 0);
  gaps(on.map((c) => [c.start, c.end]).concat([[end, end]])).forEach(([a, b]) => { if (b - a > frame / 2) out.push({ at: a, what: 'Black gap' }); });
  on.forEach((c) => { if (c.end - c.start < frame * 2.5) out.push({ at: c.start, what: 'Very short clip' }); });
  l.filter((c) => c.off).forEach((c) => { if (!out.some((o) => o.at === c.start && o.what === 'Clip is off')) out.push({ at: c.start, what: 'Clip is off' }); });
  return out.sort((a, b) => a.at - b.at);
}
/* ---------- v1.45 a clip's own keyframes: [{ t, v, m }], t in ticks of the source, m how it goes on. first, last: of the whole clip's animation. ---------- */
const mix = (a, b, k) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : typeof a === 'number' ? a + (b - a) * k : k < 1 ? a : b);
const put = (k, t) => ({ t, v: k.v, m: k.m });
const keysBack = (l, first, last) => (last > first ? l.map((k) => put(k, first + last - k.t)).sort((a, b) => a.t - b.t) : null);
/** The first stays, the last goes to `end`, the rest between them on whole frames; null when two would meet. */
function keysFill(l, first, last, end, f) {
  if (!(last > first) || !(end > first)) return null; const o = l.map((k) => put(k, k.t === last ? end : first + Math.round((k.t - first) * (end - first) / (last - first) / f) * f));
  return o.some((k, i) => i && k.t <= o[i - 1].t) ? null : o;
}
/** The same again until the end; closed: it ends as it starts, so a round needs no frame of its own. The last round stops where the clip does. */
function keysLoop(l, first, last, end, f, closed) {
  const step = last - first + (closed ? 0 : f); if (!(last > first) || last + f > end) return null;
  const o = l.map((k) => put(k, k.t)); for (let r = 1; first + r * step < end && o.length < 1500; r++) for (const k of l) { const t = k.t + r * step, z = o[o.length - 1]; if (t <= z.t + f / 2) continue; if (t > end + f / 2) { if (z.t < end - f / 2) o.push({ t: end, v: mix(z.v, k.v, (end - z.t) / (t - z.t)), m: k.m }); break; } o.push(put(k, t)); }
  return o.length > l.length ? o : null;
}
/** After every move that comes to rest: an eighth too far, a little back, and there. Only where it has the time to settle. */
function keysOver(l, end, f, fps, soft) {
  const flat = (a, b) => (Array.isArray(a) ? a.every((v, i) => Math.abs(v - b[i]) < 1e-6) : a === b), o = []; let hits = 0;
  l.forEach((k, i) => {
    const was = l[i - 1], next = l[i + 1], room = Math.floor(((next ? next.t : end) - k.t) / f) - (next ? 1 : 0), w = Math.min(Math.max(2, Math.round(fps * 0.14)), Math.floor(room / 2));
    if (!was || typeof k.v === 'boolean' || flat(was.v, k.v) || (next && !flat(next.v, k.v)) || w < 2) { o.push(put(k, k.t)); return; }
    hits++; o.push({ t: k.t, v: mix(was.v, k.v, 1.12), m: soft }, { t: k.t + w * f, v: mix(was.v, k.v, 0.965), m: soft }, { t: k.t + 2 * w * f, v: k.v, m: k.m });
  });
  return hits ? o : null;
}
module.exports = { keysBack, keysFill, keysLoop, keysOver, clamp, punch, push, zoom, whip, shake, beat, duck, fade, join, gaps, closes, onBeat, nearest, cells, fit, pip, cover, check, tidy };
