'use strict';
/**
 * The Director (v1.47, docs/features/DIRECTOR.md) - pure: the comp as elements, and what may be changed in them.
 *
 *   build(raw)                 one read of the comp -> { comp, els, note }; an element is a top layer with what hangs on it
 *   shots(comp)                the eight moments the pictures are taken at
 *   cleanFix(f, model)         one edit from outside -> only what this comp can really do, inside its limits (null = nothing)
 *   edit(model, fixes, sizes)  the elements after the fixes, in order (the same maths the host then writes)
 *   gauge(model)               what a ruler and a clock can say, no taste
 *   tell(model)                the comp as data for Claude: places in % of the frame, never a file path
 *   diff(a, b)                 what really changed, from the data
 */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = (v) => Math.round(v * 10) / 10, clone = (o) => JSON.parse(JSON.stringify(o));
const LIMITS = { els: 40, fixes: 12, margin: 0.028 };
const FROM = ['fade', 'up', 'down', 'left', 'right', 'pop'], EASE = ['linear', 'smooth', 'gentle', 'snap'], SHADE = ['top', 'bottom', 'left', 'right', 'all', 'off'];
const POSES = ['ADBE Position', 'ADBE Position_0', 'ADBE Position_1', 'ADBE Scale', 'ADBE Opacity', 'ADBE Rotate Z'];
const union = (a, b) => (!a ? b : !b ? a : [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
const same = (a, b) => (Array.isArray(a) ? a.every((x, i) => Math.abs(x - b[i]) < 0.01) : Math.abs(a - b) < 0.01);
const first = (v) => (Array.isArray(v) ? v[0] : v);
const hexOf = (c) => `#${c.map((v) => clamp(Math.round(v * 255), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* ---------- how a layer comes in ---------- */
/** The first unbroken move of a property: the keys from the first one until the value rests (or a long wait). */
function run(keys) {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t - keys[i].t <= 2 && keys[i + 1].t - keys[0].t <= 3 && !same(keys[i].v, keys[i + 1].v)) i++;
  return i ? { from: keys[0].t, to: keys[i].t, n: i + 1 } : null;
}
/** { at, end, kind, runs } - kind: cut (it is simply there), fade, up, down, left, right, pop, move, inside (text animator, effect). */
function entrance(L, props, other) {
  const seen = Math.max(0, L.inPoint), runs = {};
  props.forEach((p) => { const r = p.keys.length > 1 ? run(p.keys) : null; if (r) runs[p.matchName] = r; });
  const op = props.find((p) => p.matchName === 'ADBE Opacity'), hidden = op && op.keys.length && first(op.keys[0].v) <= 1 ? op.keys[0].t : null, from = hidden === null ? seen : Math.max(seen, hidden);
  Object.keys(runs).forEach((m) => { if (runs[m].from > from + 0.5) delete runs[m]; });
  const names = Object.keys(runs);
  if (!names.length) {
    if (other && other.from <= seen + 1) return { at: Math.max(seen, other.from), end: Math.max(seen, other.from) + clamp(other.to - other.from, 0, 1.5), kind: 'inside', runs };
    return { at: hidden === null ? seen : hidden, end: hidden === null ? seen : hidden, kind: 'cut', runs };
  }
  const at = Math.max(seen, Math.min(...names.map((m) => runs[m].from))), end = Math.max(...names.map((m) => runs[m].to)), P = (m) => props.find((p) => p.matchName === m);
  const go = (m) => { const p = P(m); return [p.keys[0].v, p.keys[runs[m].n - 1].v]; };
  let kind = 'move';
  if (runs['ADBE Position'] || runs['ADBE Position_0'] || runs['ADBE Position_1']) {
    const d = runs['ADBE Position'] ? go('ADBE Position') : null, x = d ? d[1][0] - d[0][0] : runs['ADBE Position_0'] ? go('ADBE Position_0')[1] - go('ADBE Position_0')[0] : 0, y = d ? d[1][1] - d[0][1] : runs['ADBE Position_1'] ? go('ADBE Position_1')[1] - go('ADBE Position_1')[0] : 0;
    kind = Math.abs(y) >= Math.abs(x) ? (y < 0 ? 'up' : 'down') : (x < 0 ? 'left' : 'right');
  } else if (runs['ADBE Scale']) kind = 'pop'; else if (runs['ADBE Opacity']) kind = 'fade';
  return { at, end, kind, runs };
}

/* ---------- the comp as elements ---------- */
/**
 * raw: { desc: layers.describe, read: director.read, snaps: keys.snapshot (transform), fills: { layerId: [address] } }.
 * Boxes come later (rest times are known only now): build() leaves `box` null, measured() puts them in.
 */
function build(raw) {
  const d = raw.desc, W = d.width, H = d.height, fd = d.frameDuration, dur = d.duration, kids = {}, more = {}, props = {}, exprs = {};
  raw.read.layers.forEach((x) => { more[x.layerId] = x; });
  raw.snaps.items.forEach((s) => { const id = s.address.layerId; (props[id] = props[id] || []).push({ matchName: s.matchName, address: s.address, keys: s.snapshot, value: s.value, spatial: s.isSpatial }); if (s.expression) (exprs[id] = exprs[id] || []).push(s.matchName); });
  d.layers.forEach((L) => { if (L.parentId) (kids[L.parentId] = kids[L.parentId] || []).push(L); });
  const under = (L, deep = 0) => (deep > 12 ? [] : (kids[L.id] || []).flatMap((k) => [k].concat(under(k, deep + 1))));
  const draws = (L) => L.enabled && L.hasVideo && !L.guide && !['camera', 'light', 'null', 'adjustment', 'audio'].includes(L.type), byId = {}; d.layers.forEach((L) => { byId[L.id] = L; });
  const mattes = {}; raw.read.layers.forEach((x) => { if (x.matteId) mattes[x.matteId] = (mattes[x.matteId] || 0) + 1; });
  const els = []; let skipped = 0;
  d.layers.filter((L) => !L.parentId && !mattes[L.id]).forEach((L) => {
    const tree = [L].concat(under(L)), seen = tree.filter(draws); if (!seen.length || L.inPoint >= dur || L.outPoint <= 0) return;
    if (els.length >= LIMITS.els) { skipped++; return; }
    const matte = tree.map((q) => (more[q.id] || {}).matteId).filter(Boolean), out = matte.filter((m) => byId[m] && !byId[m].parentId), group = tree.concat(out.map((m) => byId[m])), P = (props[L.id] || []).filter((p) => POSES.includes(p.matchName)), ex = exprs[L.id] || [], X = more[L.id] || {};
    const lead = seen.length === 1 ? seen[0] : L, E = entrance(lead, (props[lead.id] || []).filter((p) => POSES.includes(p.matchName)), (more[lead.id] || {}).other), texts = seen.filter((q) => q.type === 'text' && String(q.text || '').trim());
    const t = texts.length === 1 ? texts[0] : null, T = t ? (more[t.id] || {}).text : null, stop = Math.min(dur, L.outPoint);
    const last = Math.max(-1, ...group.map((q) => Math.max(...(props[q.id] || []).flatMap((p) => p.keys.map((k) => k.t)), (more[q.id] || {}).other ? more[q.id].other.to : -1, -1))), later = last > E.end + fd, finite = group.some((q) => (more[q.id] || {}).finite), locked = group.some((q) => q.locked), shared = out.some((m) => mattes[m] > 1);
    const no = locked ? 'مقفول' : L.threeD ? 'ثلاثي الأبعاد' : shared ? 'يشترك في قناع مع لاير آخر' : '', moved = ex.some((m) => /Position|Scale|Anchor/.test(m)) || L.posExpr || L.scaleExpr;
    const fill = raw.fills && raw.fills[lead.id] && raw.fills[lead.id].length === 1 && !raw.fills[lead.id][0].keyed ? raw.fills[lead.id][0] : null;
    const sc = (props[lead.id] || []).find((p) => p.matchName === 'ADBE Scale' && p.keys.length), restScale = sc ? sc.keys[E.runs['ADBE Scale'] ? E.runs['ADBE Scale'].n - 1 : 0].v[1] : lead.transform && lead.transform.scale ? lead.transform.scale[1] : 100;
    els.push({
      el: `e${els.length + 1}`, layerId: L.id, leadId: lead.id, name: String(L.name).slice(0, 60), index: L.index, kind: t && seen.length === 1 ? 'text' : seen.length > 1 ? 'group' : lead.precomp ? 'precomp' : lead.type,
      ids: tree.map((q) => q.id), box: null, draws: seen.map((q) => q.id), textId: t ? t.id : null, text: T ? T.text : '', still: !!(T && T.still && !T.boxText && T.text.length <= 200), size: T && t === lead ? r1(T.size * Math.abs(restScale) / 100) : 0,
      color: T && T.fill ? hexOf(T.fill) : fill && fill.rgb ? hexOf(fill.rgb) : '', fill: fill ? fill.address : null,
      m: { at: r1(E.at * 100) / 100, dur: Math.max(0, E.end - E.at), from: E.kind, ease: '' }, runs: E.runs, out: stop, rest: 0, lines: T ? String(T.text).split(/\r\n|\r|\n/).filter((x) => x.trim()).length : 0,
      times: group.map((q) => ({ layerId: q.id, start: q.startTime, inPoint: q.inPoint, outPoint: q.outPoint })), also: out, props: P, pos: L.transform ? L.transform.position : null, scale: L.transform ? L.transform.scale : null, opacity: X.opacity === undefined || X.opacity === null ? 100 : X.opacity,
      can: { place: !no && !moved, time: !locked && (finite || later ? (E.kind === 'cut' ? 'in' : E.kind !== 'inside' && lead === L ? 'keys' : '') : 'whole'), entrance: !no && !moved && lead === L && !!(L.transform && L.transform.position) && !ex.length && E.kind !== 'inside' && !P.some((p) => /_[01]$/.test(p.matchName)), color: !locked && !!(T ? T.still : fill), text: !locked && !!(T && T.still && !T.boxText && T.text.length <= 200) },
      why: no || (moved ? 'يتحرك بإكسبريشن' : '')
    });
  });
  els.forEach((e) => { e.rest = restOf(e, fd, dur); });
  return { comp: { id: d.compId, name: d.name, w: W, h: H, dur, fd }, bg: raw.read.bg, first: d.layers.length ? d.layers[0].id : null, order: d.layers.map((L) => L.id), els, skipped, shade: '' };
}
/** The moment an element stands still after coming in: that is where it is measured. */
function restOf(e, fd, dur) { const k = Math.round(Math.min(Math.max(e.m.at + e.m.dur + fd, 0), e.out - fd, dur - fd) / fd); return Math.max(0, k) * fd; }
/** Boxes from layers.bounds, { layerId: [l, t, r, b] }. What is not on the frame at all leaves the list. */
function measured(model, boxes) {
  const { w, h } = model.comp;
  model.els.forEach((e) => { const b = e.draws.reduce((a, id) => { const q = boxes[id]; return q && q[2] - q[0] > 0.5 && q[3] - q[1] > 0.5 ? union(a, q) : a; }, null); if (b) put(e, b); });
  model.els = model.els.filter((e) => e.box && e.box[2] > 0 && e.box[3] > 0 && e.box[0] < w && e.box[1] < h);
  model.els.forEach((e) => { const b = e.box, ix = Math.min(b[2], w) - Math.max(b[0], 0), iy = Math.min(b[3], h) - Math.max(b[1], 0); e.bg = ix * iy / (w * h) >= 0.8 && e.kind !== 'text'; if (e.bg) { e.can = { place: false, time: false, entrance: false, color: false, text: false }; e.why = 'خلفية'; } });
  const own = model.els.filter((e) => !e.bg); model.note = !own.length && model.els.some((e) => e.kind === 'precomp') ? 'inside' : !own.length ? 'empty' : '';
  return model;
}
function put(e, b) { e.box = b.slice(); e.w = b[2] - b[0]; e.h = b[3] - b[1]; e.x = (b[0] + b[2]) / 2; e.y = (b[1] + b[3]) / 2; }

/** Eight moments, on frames: the opening closely, then the rest. */
function shots(c) {
  const d = c.dur, L = d <= 12 ? [0.15, 0.4, 0.8, 1.3, d * 0.4, d * 0.58, d * 0.8, d] : [0.4, 1.2, d * 0.14, d * 0.3, d * 0.46, d * 0.62, d * 0.8, d], out = [];
  L.map((t) => clamp(Math.round(t / c.fd), 0, Math.max(0, Math.round(d / c.fd) - 1))).sort((a, b) => a - b).forEach((f) => { if (!out.includes(f)) out.push(f); });
  return out.map((f) => f * c.fd);
}

/* ---------- allowed edits ---------- */
const num = (v, a, b) => (typeof v === 'number' && Number.isFinite(v) ? clamp(v, a, b) : null), get = (m, id) => m.els.find((e) => e.el === id);
/** What this element cannot take is dropped here, so nothing impossible is ever promised or sent to After Effects. */
function cleanFix(f, m) {
  if (!f || typeof f !== 'object') return null;
  if (f.el === 'bg') { const s = SHADE.includes(f.shade) ? f.shade : null; return s && m.els.some((e) => e.bg) ? { el: 'bg', shade: s } : null; }
  const e = get(m, String(f.el)); if (!e || e.bg) return null; const c = e.can, o = { el: e.el }, set = (k, v) => { if (v !== null && v !== undefined) o[k] = v; };
  if (c.place) { set('x', num(f.x, 2, 98)); set('y', num(f.y, 2, 98)); set('right', num(f.right, 50, 98)); set('left', num(f.left, 2, 50)); set('scale', num(f.scale, 0.35, 3)); if (f.front === true) o.front = true; }
  if (c.text) { set('lines', num(f.lines, 1, 3)); if (o.lines) o.lines = Math.round(o.lines); if (typeof f.text === 'string') { const s = f.text.replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90); if (s && s !== e.text.replace(/\s+/g, ' ').trim()) o.text = s; } }
  if (c.color && typeof f.color === 'string') { const q = f.color === 'light' ? '#FFFFFF' : f.color === 'dark' ? '#14121C' : /^#[0-9a-f]{6}$/i.test(f.color) ? f.color.toUpperCase() : null; if (q && q !== e.color) o.color = q; }
  if (f.show === false && !c.text && c.place) o.show = false;
  if (c.time) set('at', num(f.at, 0, Math.max(0, m.comp.dur - 0.6)));
  if (c.entrance) { set('dur', num(f.dur, 0.1, 2.5)); if (FROM.includes(f.from)) o.from = f.from; if (EASE.includes(f.ease)) o.ease = f.ease; }
  return Object.keys(o).length > 1 ? o : null;
}
/** n lines of nearly equal length, cut only between words. */
function wrap(text, n) {
  const w = text.replace(/\s+/g, ' ').trim().split(' '), k = clamp(n || 1, 1, w.length), L = (a, b) => w.slice(a, b).join(' ').length; let best = null;
  const go = (i, left, cut, mx) => { if (best && mx >= best.mx) return; if (left === 1) { const x = Math.max(mx, L(i, w.length)); if (!best || x < best.mx) best = { mx: x, cut }; return; } for (let j = i + 1; j <= w.length - left + 1; j++) go(j, left - 1, cut.concat(j), Math.max(mx, L(i, j))); };
  go(0, k, [], 0); return [0].concat(best.cut).map((a, i, A) => w.slice(a, A[i + 1]).join(' ')).join('\r');
}
/** The new wording of every text the fixes touch: { el: text }. Its size is then measured by After Effects. */
function wording(m, fixes) { const o = {}, plain = {}, n = {}; fixes.forEach((f) => { const e = get(m, f.el); if (!e || (!f.text && !f.lines)) return; plain[f.el] = f.text || plain[f.el] || e.text; n[f.el] = f.lines || n[f.el] || (f.text ? 1 : e.lines); o[f.el] = wrap(plain[f.el], n[f.el]); }); Object.keys(o).forEach((k) => { if (o[k] === get(m, k).text) delete o[k]; }); return o; }
/** sizes: { el: [l, t, r, b] } measured by After Effects for a text whose words changed, at its first place and size. */
function edit(model, fixes, sizes) {
  const m = clone(model), c = m.comp, words = wording(model, fixes);
  Object.keys(words).forEach((k) => { const e = get(m, k); e.text = words[k]; e.lines = words[k].split('\r').length; if (sizes && sizes[k]) put(e, sizes[k]); });
  m.els.forEach((e) => { e.x0 = e.x; e.y0 = e.y; e.w0 = e.w; e.k = 1; }); const touched = new Set();
  const size = (e, s) => { e.w *= s; e.h *= s; e.k *= s; e.size = r1(e.size * s); };
  fixes.forEach((f) => {
    if (f.el === 'bg') { m.shade = f.shade === 'off' ? '' : f.shade; return; } const e = get(m, f.el); if (!e) return;
    if (f.scale) { size(e, clamp(f.scale, 0.35, Math.min(3, c.h * 1.05 / e.h, c.w * 1.05 / e.w))); touched.add(e); } if (f.lines || f.text) touched.add(e);
    if (f.x !== undefined) e.x = f.x / 100 * c.w; if (f.y !== undefined) e.y = f.y / 100 * c.h; if (f.right !== undefined) e.x = f.right / 100 * c.w - e.w / 2; if (f.left !== undefined) e.x = f.left / 100 * c.w + e.w / 2; if (['x', 'y', 'right', 'left'].some((k) => f[k] !== undefined)) touched.add(e);
    if (f.color) e.color = f.color; if (f.show === false) e.off = true; if (f.front) e.front = true;
    if (f.at !== undefined) e.m.at = Math.round(f.at / c.fd) * c.fd; if (f.dur !== undefined) { e.m.dur = Math.max(c.fd * 2, Math.round(f.dur / c.fd) * c.fd); e.restyle = true; } if (f.from) { e.m.from = f.from; if (e.m.dur < 0.1) e.m.dur = Math.round(0.6 / c.fd) * c.fd; e.restyle = 'new'; } if (f.ease) { e.m.ease = f.ease; e.restyle = e.restyle || true; }
  });
  // what a careful hand does last: nothing of what was moved is cut by the frame, and edges that nearly meet do meet
  const p = 0.04 * Math.min(c.w, c.h), T = m.els.filter((e) => e.kind === 'text' && !e.off), head = T.slice().sort((a, b) => b.size - a.size)[0];
  touched.forEach((e) => { if (!e.can.place) return; if (e.kind === 'text' && e.w > c.w - 2 * p) size(e, (c.w - 2 * p) / e.w); if (e.w < c.w - 2 * p) e.x = clamp(e.x, p + e.w / 2, c.w - p - e.w / 2); if (e.h < c.h - 2 * p) e.y = clamp(e.y, p + e.h / 2, c.h - p - e.h / 2); });
  if (head) touched.forEach((e) => { if (e === head || e.kind !== 'text') return; [1, -1].some((s) => { const gap = head.x + s * head.w / 2 - (e.x + s * e.w / 2); if (Math.abs(gap) >= 0.022 * c.w) return false; e.x += gap; return true; }); });
  m.els.forEach((e) => { const from = get(model, e.el), dur0 = from.m.dur, cut = from.m.from === 'cut' && e.restyle !== 'new'; if (cut) { e.m.dur = dur0; e.restyle = false; } e.box = [e.x - e.w / 2, e.y - e.h / 2, e.x + e.w / 2, e.y + e.h / 2]; e.rest = restOf(e, c.fd, c.dur); });
  return m;
}

/* ---------- measuring ---------- */
const inter = (a, b) => { const x = Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]), y = Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]); return x > 0 && y > 0 ? x * y / Math.min(a.w * a.h, b.w * b.h) : 0; };
const short = (e) => (e.text ? e.text.replace(/\s+/g, ' ').slice(0, 26) : e.name.slice(0, 26));
/** contrast: { el: ratio } read from the pictures, when there are any. [{ el, t, text, en }] */
function gauge(m, contrast) {
  const c = m.comp, out = [], add = (e, t, text, en) => out.push({ el: e ? e.el : '', t: r1(t), text, en }), pt = (c.w > c.h ? 844 : 390) / c.w, L = m.els.filter((e) => !e.bg && !e.off), T = L.filter((e) => e.kind === 'text'), pad = LIMITS.margin * Math.min(c.w, c.h), Q = (e) => `«${short(e)}»`, E = (e) => `${e.el} (${short(e)})`;
  T.forEach((e) => {
    const px = r1(e.size * pt); if (e.size && px < 8.5) add(e, e.rest, `${Q(e)} صغير: ${px}px على الجوال`, `${E(e)} is ${px}px on a phone`);
    if (e.box[0] < pad || e.box[1] < pad || e.box[2] > c.w - pad || e.box[3] > c.h - pad) add(e, e.rest, `${Q(e)} ملاصق لحافة الكادر أو خارجها`, `${E(e)} touches or leaves the frame edge`);
    const need = r1(e.text.split(/\s+/).filter(Boolean).length / 2.8), has = r1(e.out - e.m.at - e.m.dur * 0.5); if (has < need) add(e, e.m.at, `${Q(e)} يحتاج ${need} ث للقراءة، ويظهر ${has} ث`, `${E(e)} needs ${need}s to read, has ${has}s`);
    if (contrast && contrast[e.el]) { const q = contrast[e.el], want = e.size * pt >= 18 ? 3 : 4.5; if (q < want) add(e, e.rest, `تباين ${Q(e)} ضعيف: ${q} من ${want}`, `${E(e)} contrast ${q}, needs ${want}`); }
  });
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) { const a = T[i], b = T[j], q = inter(a, b); if (q > 0.06 && a.m.at < b.out && b.m.at < a.out) add(b, Math.max(a.rest, b.rest), `${Q(a)} فوق ${Q(b)}`, `${E(a)} overlaps ${E(b)} by ${Math.round(q * 100)}%`); }
  const group = L.map((e) => L.filter((x) => Math.abs(x.m.at - e.m.at) < 0.08).length), n = Math.max(0, ...group); if (n >= 5) add(null, L[group.indexOf(n)].m.at, `${n} عناصر تدخل في اللحظة نفسها`, `${n} elements enter at the same instant`);
  if (L.length && c.dur > 2 && !L.some((e) => e.m.at + e.m.dur * 0.5 <= 1)) add(null, 0.5, 'أول ثانية خالية إلا من الخلفية', 'nothing but the background in the first second');
  return out;
}
const pc = (v, a) => r1(v / a * 100);
function tell(m) {
  const c = m.comp; return { canvas: `${c.w}x${c.h}`, seconds: r1(c.dur), shade: m.shade || 'none', background: m.els.filter((e) => e.bg).map((e) => e.name), elements: m.els.filter((e) => !e.bg && !e.off).map((e) => {
    const c1 = e.can, can = [c1.place ? 'place' : '', c1.time ? 'at' : '', c1.entrance ? 'entrance' : '', c1.color ? 'color' : '', c1.text ? 'text' : ''].filter(Boolean);
    return { el: e.el, layer: e.name, type: e.kind, text: e.text ? e.text.replace(/\s+/g, ' ') : undefined, x: pc(e.x, c.w), y: pc(e.y, c.h), w: pc(e.w, c.w), h: pc(e.h, c.h), size: e.size ? Math.round(e.size) : undefined, lines: e.lines || undefined, color: e.color || undefined, enters: r1(e.m.at * 10) / 10, dur: r1(e.m.dur * 10) / 10, from: e.m.from, leaves: e.out < c.dur - c.fd ? r1(e.out) : undefined, can: can.length ? can : 'nothing' };
  }) };
}
/** What changed, from the data and never from what the Director said he did. */
function diff(a, b) {
  const out = [], n = (v) => String(Math.round(v * 100) / 100), P = Math.round; if ((a.shade || '') !== (b.shade || '')) out.push({ el: 'bg', name: 'الخلفية', what: b.shade ? 'ظل خلف النص' : 'بلا ظل' });
  b.els.forEach((e) => {
    const o = get(a, e.el), add = (what, x, y) => out.push({ el: e.el, name: short(o), what, x, y }); if (!o) return; if (e.off && !o.off) { add('مخفي'); return; }
    if (o.text !== e.text) { if (o.text.replace(/\s+/g, ' ') !== e.text.replace(/\s+/g, ' ')) add('النص', o.text, e.text); if (o.lines !== e.lines) add('السطور', o.lines, e.lines); }
    const k = e.w && o.text === e.text ? e.w / o.w : e.k || 1; if (Math.abs(k - 1) > 0.02) { if (o.size) add('الحجم', P(o.size), P(e.size)); else add('الحجم', '100%', `${P(k * 100)}%`); }
    if (Math.hypot(o.x - e.x, o.y - e.y) > 0.012 * a.comp.w) add('المكان'); if (o.color !== e.color) add('اللون', o.color || '؟', e.color); if (e.front && !o.front) add('إلى الأمام');
    if (Math.abs(o.m.at - e.m.at) > 0.02) add('يدخل عند', n(o.m.at), `${n(e.m.at)} ث`); if (Math.abs(o.m.dur - e.m.dur) > 0.04) add('مدة الدخول', n(o.m.dur), `${n(e.m.dur)} ث`); if (e.restyle && (o.m.from !== e.m.from || e.m.ease)) add('شكل الحركة');
  }); return out;
}
module.exports = { build, measured, shots, cleanFix, edit, wording, wrap, gauge, tell, diff, get, short, entrance, restOf, put, clamp, r1, clone, hexOf, rgbOf, LIMITS, FROM, EASE, SHADE };
