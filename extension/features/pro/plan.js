'use strict';
/**
 * The Pro commands of MOE Quick in After Effects (v1.43, docs/features/QUICK_PRO.md): every decision they make, as plain maths.
 * Nothing here calls After Effects; tests/pro.ae.test.js runs it with the host's answers. Keys are the snapshots of U.snapKeys:
 * { t, v, ei: [{speed, influence}], eo, it, ot, inTan, outTan }.
 */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const arr = (v) => (Array.isArray(v) ? v : [v]);
const len = (v) => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
const sub = (a, b) => a.map((x, i) => x - b[i]);
const r3 = (x) => Math.round(x * 1000) / 1000;
const onFrame = (t, fd) => Math.round(t / fd) * fd;
const TIMED = /^(OneD|TwoD|ThreeD|TwoD_SPATIAL|ThreeD_SPATIAL)$/;
const E = (speed, influence) => ({ speed, influence: clamp(influence, 0.1, 100) });

/* ---------- a move's own path ---------- */
const lerp = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
/** de Casteljau: [left four points, right four points] at u. */
function cut(P, u) {
  const a = lerp(P[0], P[1], u), b = lerp(P[1], P[2], u), c = lerp(P[2], P[3], u), d = lerp(a, b, u), e = lerp(b, c, u), f = lerp(d, e, u);
  return [[P[0], a, d, f], [f, e, c, P[3]]];
}
const pathOf = (a, b) => { const z = a.v.map(() => 0); return [a.v, a.v.map((x, i) => x + ((a.outTan || z)[i] || 0)), b.v.map((x, i) => x + ((b.inTan || z)[i] || 0)), b.v]; };
/** Lengths along the path at 0, 1/N ... 1. */
function lengths(P, N = 200) {
  const out = [0]; let last = P[0];
  for (let i = 1; i <= N; i++) { const p = cut(P, i / N)[0][3]; out.push(out[i - 1] + len(sub(p, last))); last = p; }
  return out;
}
const lengthOf = (a, b) => { const l = lengths(pathOf(a, b)); return l[l.length - 1]; };

/* ---------- 1 Silky Keys ---------- */
/**
 * keys: the snapshot, use: the 1-based indices to smooth (in order). The first one goes out softly, the last one lands softly, and
 * the ones between keep the speed of the move (the harmonic mean of the two sides, so a value never runs past a key); where the
 * move turns back it rests. Returns keyframes.setEase's keys; colours and paths get only their two ends.
 */
function silky(keys, use, type) {
  const spatial = /SPATIAL/.test(type), flow = TIMED.test(type), dims = keys[0].eo.length;
  const all = (e) => Array.from({ length: dims }, () => e);
  const side = (a, b) => { // speed of the segment, per dimension
    const dt = b.t - a.t, d = sub(arr(b.v), arr(a.v));
    return spatial ? [lengthOf(a, b) / dt] : d.map((x) => x / dt);
  };
  return use.map((ix, n) => {
    const k = keys[ix - 1], prev = n ? keys[use[n - 1] - 1] : null, next = n < use.length - 1 ? keys[use[n + 1] - 1] : null;
    if (!prev) return { index: ix, easeIn: null, easeOut: all(E(0, 60)) };
    if (!next) return { index: ix, easeIn: all(E(0, 75)), easeOut: null };
    if (!flow) return null;
    const a = side(prev, k), b = side(k, next);
    let turn = false;
    if (spatial) { const u = sub(k.v, prev.v), w = sub(next.v, k.v), m = len(u) * len(w); turn = m > 0 && u.reduce((s, x, i) => s + x * w[i], 0) / m < -0.17; }
    const e = all(0).map((_, i) => [a[i], b[i]]).map(([x, y]) => (turn || !(x * y > 0) ? E(0, 45) : E(2 * x * y / (x + y), 33.333)));
    return { index: ix, easeIn: e, easeOut: e };
  }).filter(Boolean);
}
const MOVES = /^ADBE (Position|Position_\d|Scale|Rotate [XYZ]|Orientation|Anchor Point)$/;
const moves = (p) => MOVES.test(p.matchName) && p.keys.some((k, i) => i && len(sub(arr(k.v), arr(p.keys[i - 1].v))) > 0.001);

/* ---------- 2 Slow Zoom ---------- */
/** How much closer, by the time it has: 6 % on a short one, never more than 14 %. */
const pushBy = (seconds) => r3(1 + clamp(0.012 * seconds, 0.06, 0.14));
const LIFE = 'MOE Life', PUSH = 'MOE Slow Zoom';
/** Light hand movement; the enlargement hides the edges at any Life. ctl: how the slider is reached. */
const lifeCode = (ctl, part) => {
  const head = `// MOE Slow Zoom\nvar L = ${ctl}.effect("${LIFE}")(1) / 100, W = thisComp.width * 0.01 * L, H = thisComp.height * 0.01 * L;\n`;
  const x = 'W * (Math.sin(time * 1.9) + 0.5 * Math.sin(time * 4.3 + 1))', y = 'H * (Math.sin(time * 1.4 + 2) + 0.5 * Math.sin(time * 3.7))';
  if (part === 'move') return `${head}add(value, [${x}, ${y}]);`;
  if (part === 'camera') return `${head}add(value, [-(${x}), -(${y}), 0]);`;
  return part === 'zoom' ? `${head}value * (1 + 0.031 * L);` : `${head}[value[0] * (1 + 0.031 * L), value[1] * (1 + 0.031 * L)];`;
};

/* ---------- 3 Speed Ramp ---------- */
/**
 * Fast, slow at the playhead, fast - the same length, the same first, last and playhead frame. fps: the footage's own frame rate, 0 for
 * a comp (After Effects makes every frame of it). The slow part goes down to what the footage has frames for, never under a quarter;
 * when it has none to spare it goes to a half, and Frame Blending makes the missing ones.
 */
function ramp({ t0, t1, s0, s1, t, fps, compFps, fd }) {
  const near = Math.min(t - t0, t1 - t), w = onFrame(clamp(near * 0.45, 2 * fd, 0.6), fd);
  if (near < 6 * fd) return null;
  const enough = fps ? compFps / fps : 0.25, slow = r3(clamp(enough, 0.25, 0.5));
  const st = s0 + (t - t0), a = st - slow * w, b = st + slow * w, va = (a - s0) / (t - w - t0), vb = (s1 - b) / (t1 - t - w);
  // the speed falls in a straight line from 2·average − slow to slow: it never jumps and never runs backwards
  return { slow, blend: !!fps && slow * fps < compFps - 0.01, wide: w,
    keys: [{ t: t0, v: s0, out: 2 * va - slow }, { t: t - w, v: a, in: slow, out: slow }, { t: t + w, v: b, in: slow, out: slow }, { t: t1, v: s1, in: 2 * vb - slow }] };
}

/* ---------- 9 Freeze Hold ---------- */
/** One dimension's timing curve cut at t: the value there and the four eases around it, so both halves run as before. */
function cutCurve(a, b, t) {
  const dt = b.t - a.t, io = clamp(a.inf / 100, 0.001, 1), ii = clamp(b.inf / 100, 0.001, 1);
  const P = [[a.t, a.v], [a.t + io * dt, a.v + a.speed * io * dt], [b.t - ii * dt, b.v - b.speed * ii * dt], [b.t, b.v]];
  let lo = 0, hi = 1; for (let i = 0; i < 60; i++) { const u = (lo + hi) / 2; if (cut(P, u)[0][3][0] < t) lo = u; else hi = u; }
  const [L, R] = cut(P, (lo + hi) / 2), ease = (p, q, span) => { const x = Math.abs(q[0] - p[0]); return E(x > 1e-6 ? (q[1] - p[1]) / (q[0] - p[0]) : 0, x / span * 100); };
  return { v: L[3][1], aOut: ease(L[0], L[1], t - a.t), sIn: ease(L[2], L[3], t - a.t), sOut: ease(R[0], R[1], b.t - t), bIn: ease(R[2], R[3], b.t - t) };
}
/** The keys with a hold of `hold` seconds at t. now: After Effects' own value there. null = nothing to change. */
function freezeKeys(keys, t, hold, now, type) {
  const eps = 1e-4, later = keys.filter((k) => k.t > t + eps).map((k) => Object.assign({}, k, { t: k.t + hold }));
  if (!later.length) return null;
  const before = keys.filter((k) => k.t <= t + eps), a = before[before.length - 1], b = keys[before.length];
  if (!a || a.ot === 'HOLD') return before.concat(later);
  if (Math.abs(a.t - t) <= eps) return before.slice(0, -1).concat(Object.assign({}, a, { ot: 'HOLD' }), Object.assign({}, a, { t: t + hold, it: 'HOLD' }), later);
  const spatial = /SPATIAL/.test(type), timed = TIMED.test(type), av = arr(a.v), bv = arr(b.v), dt = b.t - a.t;
  const L = spatial ? lengthOf(a, b) : 0;
  const cuts = a.eo.map((eo, i) => {
    const v0 = spatial || !timed ? 0 : av[i] || 0, v1 = spatial ? L : timed ? bv[i] || 0 : 1, avg = (v1 - v0) / dt;
    const o = a.ot === 'LINEAR' || (!timed && eo.speed) ? { speed: avg, inf: 100 / 3 } : { speed: eo.speed, inf: eo.influence };
    const n = b.it === 'LINEAR' || (!timed && b.ei[i].speed) ? { speed: avg, inf: 100 / 3 } : { speed: b.ei[i].speed, inf: b.ei[i].influence };
    return cutCurve({ t: a.t, v: v0, speed: o.speed, inf: o.inf }, { t: b.t, v: v1, speed: n.speed, inf: n.inf }, t);
  });
  const tan = {};
  if (spatial) { // the path is cut at the same place, so it keeps its shape
    const P = pathOf(a, b), l = lengths(P), s = cuts[0].v; let i = 1; while (i < l.length - 1 && l[i] < s) i++;
    const u = L ? (i - 1 + (l[i] > l[i - 1] ? (s - l[i - 1]) / (l[i] - l[i - 1]) : 0)) / (l.length - 1) : 0, [A, B] = cut(P, clamp(u, 0, 1)), z = av.map(() => 0);
    Object.assign(tan, { aOut: sub(A[1], A[0]), sIn: sub(A[2], A[3]), sOut: sub(B[1], B[0]), bIn: sub(B[2], B[3]), z });
  }
  const lin = a.ot === 'LINEAR' && b.it === 'LINEAR', it = lin ? 'LINEAR' : 'BEZIER', pick = (n) => cuts.map((c) => c[n]);
  const A2 = Object.assign({}, a, { ot: lin ? 'LINEAR' : a.ot === 'LINEAR' ? 'BEZIER' : a.ot, eo: pick('aOut') }), B2 = Object.assign({}, later[0], { it: lin ? 'LINEAR' : 'BEZIER', ei: pick('bIn') });
  const S = { t, v: now, ei: pick('sIn'), eo: pick('sIn').map(() => E(0, 16.7)), it, ot: 'HOLD' }, S2 = { t: t + hold, v: now, ei: pick('sOut').map(() => E(0, 16.7)), eo: pick('sOut'), it: 'HOLD', ot: it };
  if (spatial) { A2.outTan = tan.aOut; S.inTan = tan.sIn; S.outTan = tan.z; S2.inTan = tan.z; S2.outTan = tan.sOut; B2.inTan = tan.bIn; }
  return before.slice(0, -1).concat(A2, S, S2, B2, later.slice(1));
}

/* ---------- 10 Seamless Loop ---------- */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const same = (a, b) => len(sub(arr(a), arr(b))) < 0.001;
/** Turned whole circles: it looks the same, so it is closed already. */
const turned = (p) => /^ADBE Rotate [XYZ]$/.test(p.matchName) && Math.abs((p.keys[p.keys.length - 1].v - p.keys[0].v) % 360) < 0.001;
/** Closes one property's loop on its first key: the keys (null = closed already) and the length in frames. */
function closeLoop(p, fd) {
  const k = p.keys, a = k[0], z = k[k.length - 1], fr = (t) => Math.round(t / fd);
  if (same(a.v, z.v) || turned(p)) return { keys: null, first: fr(a.t), frames: fr(z.t) - fr(a.t) };
  const back = Math.max(1, fr(k[1].t) - fr(a.t)), end = Object.assign({}, a, { t: (fr(z.t) + back) * fd, it: a.ot === 'HOLD' ? 'LINEAR' : a.ot, ei: a.eo.map((e) => E(-e.speed, e.influence)), ot: a.ot, eo: a.eo });
  if (/SPATIAL/.test(p.type)) end.ei = a.eo.map((e) => E(e.speed, e.influence));
  delete end.lb;
  return { keys: k.concat(end), first: fr(a.t), frames: fr(z.t) + back - fr(a.t) };
}
const together = (list) => list.reduce((m, n) => m * n / gcd(m, n), 1);
const LOOP = '// MOE Seamless Loop\nloopOut("cycle");';

/* ---------- 7 Smart Sequence ---------- */
/** layers in order: { in, out, fade }. Each one starts before the one above it is gone; the overlap fits the shortest. */
function sequence(layers, fd) {
  const short = Math.min(...layers.map((l) => l.out - l.in)), over = Math.max(0, onFrame(Math.min(0.5, short * 0.25), fd));
  let at = onFrame(Math.min(...layers.map((l) => l.in)), fd);
  return { over, items: layers.map((l, i) => { const start = at, d = l.out - l.in; at = onFrame(start + d - over, fd); return { in: start, out: start + d, move: start - l.in, fade: i < layers.length - 1 && l.fade && over > 0 ? [start + d - over, start + d] : null }; }) };
}

/* ---------- 11 Parallax 2.5D ---------- */
const DEPTH = 'MOE Depth', PARALLAX = 'MOE Parallax';
/** z of the far layer in camera distances at Depth 100. The camera's zoom is a 50 mm lens (After Effects' own 36 mm film). */
const zoomOf = (w) => w * 50 / 36;
/** The camera slides M and comes in by 2·M·zoom / width: exactly enough that a layer that fills the frame never shows its edge, however far it is. */
function cameraMove(w, h) { const z = zoomOf(w), m = w * 0.02; return { zoom: z, from: [w / 2, h / 2, -z], to: [w / 2 + m, h / 2, -z + 2 * m * z / w] }; }
/** How deep each layer stands, 0 … 1, top first: by its place, and a layer that fills the frame stands well behind what is in front of it. */
function depths(layers) {
  let at = 0; const d = layers.map((l, i) => { if (i) at += l.fills ? 3 : 1; return at; });
  return d.map((x) => (at ? r3(x / at) : 0));
}
/** f: 0 the nearest … 1 the farthest. The size and the place make up for the depth, so the first frame does not change. */
function depthCode(f, w, part) {
  const head = `// MOE Parallax\nvar Z = thisComp.width * ${50 / 36}, z = thisComp.layer("${PARALLAX}").effect("${DEPTH}")(1) / 100 * Z * ${r3(f)}, k = (Z + z) / Z;\n`;
  return part === 'scale' ? `${head}[value[0] * k, value[1] * k, value[2]];` : `${head}var cx = thisComp.width / 2, cy = thisComp.height / 2;\n[cx + (value[0] - cx) * k, cy + (value[1] - cy) * k, value[2] + z];`;
}

/* ---------- 12 Fill Frame ---------- */
/** l: { w, h (as drawn, pixel aspect in), rot }. What scale (%) covers the frame, and what fits inside it. */
function cover(l, W, H) {
  const a = l.rot * Math.PI / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), up = s > c;
  const fill = Math.max((W * c + H * s) / l.w, (W * s + H * c) / l.h) * 100, fit = Math.min(W / (l.w * c + l.h * s), H / (l.w * s + l.h * c)) * 100;
  const tall = up ? l.w > l.h : l.h > l.w, square = Math.abs(l.w - l.h) < 1;
  return { fill, fit, other: !square && W !== H && tall !== H > W };
}

/* ---------- 14 Colour Link ---------- */
/** items: { rgb }. Close ones share one colour (the most used of them). At most `max` groups, the largest first. */
function groupColours(items, max = 6, tol = 0.09) {
  const g = [];
  items.forEach((it) => { const near = g.find((x) => len(sub(x.rgb, it.rgb)) <= tol); if (near) near.items.push(it); else g.push({ rgb: it.rgb, items: [it] }); });
  g.forEach((x) => { const n = new Map(); x.items.forEach((i) => { const k = i.rgb.map(r3).join(); n.set(k, [(n.get(k) || [0])[0] + 1, i.rgb]); }); x.rgb = [...n.values()].sort((a, b) => b[0] - a[0])[0][1]; });
  g.sort((a, b) => b.items.length - a.items.length);
  return { groups: g.slice(0, max), left: g.slice(max).reduce((n, x) => n + x.items.length, 0) };
}

/* ---------- 15 Fit Time ---------- */
/** The last moment a layer shows: its end, or where its own Opacity reaches 0 for good. */
function lastSeen(l) {
  const k = (l.opacity && !l.opacity.expr && l.opacity.keys) || [], z = k[k.length - 1];
  if (!z || z.v > 0.01 || z.t >= l.out) return l.out;
  let i = k.length - 1; while (i > 0 && k[i - 1].v <= 0.01) i--;
  return clamp(k[i].t, l.in, l.out);
}
const BACK = /^(solid|adjustment|null|camera|light)$/;
/** layers as pro.read gives them → { start, end, back: [layers that run along], by: the layer that ends last } or null with nothing to see. */
function fitTime(layers, dur, W, H, fd) {
  const see = layers.filter((l) => l.enabled && l.hasVideo && !l.guide && l.type !== 'null' && l.type !== 'camera' && l.type !== 'light');
  const runs = (l) => l.out >= dur - fd / 2 && (BACK.test(l.type) || l.fills), some = see.filter((l) => !runs(l));
  const seen = some.length ? some : see.filter((l) => !BACK.test(l.type) && l.fps && !l.still);
  if (!seen.length) return null;
  const by = seen.reduce((a, b) => (lastSeen(b) > lastSeen(a) ? b : a));
  return { start: Math.max(0, onFrame(Math.min(...seen.map((l) => l.in)), fd)), end: Math.ceil(lastSeen(by) / fd - 1e-6) * fd, by,
    back: layers.filter((l) => seen.indexOf(l) < 0 && l.out >= dur - fd / 2 && (BACK.test(l.type) || l.fills)) };
}

/* ---------- 16 Render Ready ---------- */
const safe = (s) => String(s).replace(/\.aepx?$/i, '').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().replace(/\s+/g, '_').replace(/[. ]+$/, '') || 'Comp';
const baseName = (project, comp) => { const p = project ? safe(project) : '', c = safe(comp); return !p || p.toLowerCase() === c.toLowerCase() ? c : `${p}_${c}`; };

/* ---------- 13 Scene Split ---------- */
/** The cuts After Effects found, on frames, inside the layer, never two within three frames. */
function cuts(times, a, b, fd) {
  const out = [];
  times.map((t) => onFrame(t, fd)).sort((x, y) => x - y).forEach((t) => { if (t - (out.length ? out[out.length - 1] : a) >= 3 * fd - 1e-6 && b - t >= 3 * fd - 1e-6) out.push(t); });
  return out;
}

/* ---------- 4 Tight Pre-comp ---------- */
/** The frame-wide union of what was measured, with room for what effects add, on even pixels, inside the frame. null = nothing on screen. */
function tightBox(boxes, W, H, pad) {
  const l = Math.min(...boxes.map((b) => b[0])) - pad, t = Math.min(...boxes.map((b) => b[1])) - pad, r = Math.max(...boxes.map((b) => b[2])) + pad, b = Math.max(...boxes.map((x) => x[3])) + pad;
  const lo = (x) => Math.floor(r3(x) / 2) * 2, hi = (x) => Math.ceil(r3(x) / 2) * 2, x0 = clamp(lo(l), 0, W), y0 = clamp(lo(t), 0, H), x1 = clamp(hi(r), 0, W), y1 = clamp(hi(b), 0, H);
  return x1 - x0 < 4 || y1 - y0 < 4 ? null : [x0, y0, x1 - x0, y1 - y0];
}
/** Every frame up to `max` of them, else evenly spread with both ends in. */
function times(a, b, fd, max = 150) {
  const n = Math.max(1, Math.round((b - a) / fd)), m = Math.min(n, max);
  return Array.from({ length: m }, (_, i) => a + Math.round(i * (n - 1) / Math.max(1, m - 1)) * fd);
}

module.exports = { silky, moves, pushBy, lifeCode, LIFE, PUSH, ramp, cutCurve, freezeKeys, closeLoop, together, turned, LOOP, sequence, DEPTH, PARALLAX, zoomOf, cameraMove, depths, depthCode,
  cover, groupColours, lastSeen, fitTime, baseName, cuts, tightBox, times, onFrame, len, TIMED };
