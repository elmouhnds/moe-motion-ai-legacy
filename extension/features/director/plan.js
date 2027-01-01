'use strict';
/**
 * The Director (v1.47) - pure: from "the comp as it is" and "the comp after the fixes" to the writes After Effects gets.
 * The same steps run on the temporary copy (to see the result) and on the user's comp (Apply), so what was seen is what is done.
 *
 *   steps(base, next)      what to write, and `left`: what cannot be done, by name and reason
 *   queue(P, compId, S, id) the steps into ONE plan (core/host/plan.js); id = layer id -> its id in the copy
 *   undo(S, refs)          the data Restore needs; queueUndo(P, data) puts it all back in one plan
 */
const M = require('./model'), FG = require('../../core/framegrid'), BZ = require('../quick/wipe');
const INF = { smooth: [12, 88], gentle: [33, 33], snap: [12, 88], linear: null };
const LABEL = 'MOE: Director', SHADE = 'MOE Director Shade';
const vec = (v, f) => (Array.isArray(v) ? v.map(f) : f(v, 0));

/** One key as keys.snapshot writes it. inf = influence on that side, null = linear. */
function key(t, v, inInf, outInf, spatial) {
  const E = (x) => [{ speed: 0, influence: x === null || x === undefined ? 33.33 : x }], k = { t, v, ei: E(inInf), eo: E(outInf), it: inInf === null ? 'LINEAR' : 'BEZIER', ot: outInf === null ? 'LINEAR' : 'BEZIER' };
  if (spatial) { k.inTan = v.map(() => 0); k.outTan = v.map(() => 0); } return k;
}
/** An affine move of the frame, on a key of Position or Scale (values, handles and speeds). */
function mapped(k, mn, s, d) {
  const n = M.clone(k), ax = mn === 'ADBE Position_0' ? 0 : mn === 'ADBE Position_1' ? 1 : -1, sp = (l) => l.map((e) => ({ speed: e.speed * s, influence: e.influence }));
  if (mn === 'ADBE Position') n.v = vec(k.v, (v, i) => (i < 2 ? v * s + d[i] : v)); else if (ax >= 0) n.v = k.v * s + d[ax]; else if (mn === 'ADBE Scale') n.v = vec(k.v, (v, i) => (i < 2 ? v * s : v)); else return n;
  if (n.inTan) { n.inTan = n.inTan.map((v) => v * s); n.outTan = n.outTan.map((v) => v * s); } n.ei = sp(n.ei); n.eo = sp(n.eo); return n;
}
const mapValue = (v, mn, s, d) => mapped({ v, ei: [], eo: [] }, mn, s, d).v;

/** The Transform keys of an element that comes in differently: [{ matchName, keys, value }], or { error }. */
function poses(e, n, c, s, d, moved) {
  const fd = c.fd, at = FG.snap(n.m.at, fd), dur = Math.max(2 * fd, FG.snap(n.m.dur, fd)), old = e.m, f = old.dur > 0 ? dur / old.dur : 1, fresh = n.restyle === 'new', out = {}, whole = moved === 'whole' ? n.m.at - old.at : 0;
  const now = (mn) => { const p = e.props.find((q) => q.matchName === mn), r = p && e.runs[mn]; return p && p.keys.length ? { keys: p.keys, n: r ? r.n : 0, rest: r ? p.keys[r.n - 1].v : p.keys[0].v } : { keys: [], n: 0, rest: mn === 'ADBE Position' ? e.pos : mn === 'ADBE Scale' ? e.scale : mn === 'ADBE Opacity' ? e.opacity : 0 }; };
  const names = new Set(Object.keys(e.runs)); if (fresh) { names.add('ADBE Opacity'); if (['up', 'down', 'left', 'right'].includes(n.m.from)) names.add('ADBE Position'); if (n.m.from === 'pop') names.add('ADBE Scale'); }
  const ease = n.m.ease || (fresh ? (n.m.from === 'pop' ? 'snap' : 'smooth') : ''), inf = ease ? INF[ease] : null, over = ease === 'snap';
  for (const mn of names) {
    const q = now(mn), later = q.keys.slice(q.n).map((k) => mapped(Object.assign({}, k, { t: k.t + whole }), mn, s, d)), rest = mapValue(q.rest, mn, s, d); let list = [];
    if (!fresh) {
      list = q.keys.slice(0, q.n).map((k) => { const x = mapped(k, mn, s, d); x.t = FG.snap(at + (k.t - old.at) * f, fd); const sp = (l) => l.map((y) => ({ speed: y.speed / f, influence: y.influence })); x.ei = sp(x.ei); x.eo = sp(x.eo); return x; });
      if (ease && list.length) { const a = list[0], b = list[list.length - 1], I = (v) => [{ speed: 0, influence: v }]; if (inf) { a.eo = I(inf[0]); a.ot = 'BEZIER'; b.ei = I(inf[1]); b.it = 'BEZIER'; } else { a.ot = 'LINEAR'; b.it = 'LINEAR'; } }
    } else {
      const two = (a, end, mid) => { const sp = mn === 'ADBE Position', o = inf ? inf[0] : null, i = inf ? inf[1] : null, K = [key(at, a, 33.33, o, sp)]; if (mid !== undefined) K.push(key(FG.snap(at + (end - at) * 0.72, fd), mid, 50, 50, sp)); K.push(key(end, rest, i, 33.33, sp)); return K; };
      if (mn === 'ADBE Opacity') list = two(0, n.m.from === 'fade' ? at + dur : FG.snap(at + Math.max(2 * fd, dur * 0.45), fd));
      else if (mn === 'ADBE Position' && ['up', 'down', 'left', 'right'].includes(n.m.from)) { const D = 0.12 * c.h, o = { up: [0, D], down: [0, -D], left: [D, 0], right: [-D, 0] }[n.m.from]; list = two(rest.map((v, i) => v + (o[i] || 0)), at + dur, over ? rest.map((v, i) => v - (o[i] || 0) * 0.05) : undefined); }
      else if (mn === 'ADBE Scale' && n.m.from === 'pop') list = two(rest.map((v, i) => (i < 2 ? v * 0.6 : v)), at + dur, over ? rest.map((v, i) => (i < 2 ? v * 1.04 : v)) : undefined);
    }
    for (let i = 1; i < list.length; i++) if (list[i].t - list[i - 1].t < fd * 0.5) return { error: 'المدة أقصر من أن تتسع لمفاتيح الحركة' };
    if (list.length && later.length && later[0].t - list[list.length - 1].t < fd * 0.5) return { error: 'سيصطدم بحركة تالية في اللاير' };
    out[mn] = { matchName: mn, keys: list.concat(later), value: rest };
  }
  return { list: Object.keys(out).map((k) => out[k]) };
}

function steps(base, next) {
  const c = base.comp, fd = c.fd, S = { times: [], remap: [], poses: [], was: [], texts: [], styles: [], fills: [], front: [], off: [], shade: '', left: [], check: [], touched: [] };
  next.els.forEach((n) => {
    const e = M.get(base, n.el), left = (why) => S.left.push({ el: e.el, name: M.short(e), why }), s = n.w && n.k ? n.k : 1, d = [n.x - s * n.x0, n.y - s * n.y0], moves = Math.abs(s - 1) > 0.002 || Math.hypot(n.x - n.x0, n.y - n.y0) > 0.5; let did = false;
    if (n.off) { S.off.push(...e.ids); S.touched.push(e.el); return; }
    if (n.text !== e.text) { S.texts.push({ layerId: e.textId, text: n.text }); did = true; }
    if (moves) { [e.layerId].concat(e.also).forEach((id) => S.remap.push({ layerId: id, s, d })); did = true; }
    const shift = n.m.at - e.m.at, late = Math.abs(shift) >= fd * 0.5; let moved = '';
    if (late) {
      const lead = e.times.find((t) => t.layerId === e.layerId);
      if (n.m.at > e.out - 6 * fd) left('لا يبقى له وقت على الشاشة');
      else if (e.can.time === 'whole') { e.times.forEach((t) => { const a = FG.snap(t.inPoint + shift, fd); S.times.push({ layerId: t.layerId, start: FG.snap(t.start + shift, fd), inPoint: a, outPoint: t.outPoint - a > 4 * fd ? t.outPoint : t.outPoint + shift }); }); moved = 'whole'; }
      else if (e.can.time === 'in' && lead.start > n.m.at + fd * 0.5) left('المادة المصورة تبدأ بعد هذا الوقت');
      else { const a = e.can.time === 'in' ? n.m.at : Math.min(lead.inPoint, n.m.at); if (lead.start > a + fd * 0.5 && a < lead.inPoint) left('المادة المصورة تبدأ بعد هذا الوقت'); else { if (Math.abs(a - lead.inPoint) > fd * 0.5) S.times.push({ layerId: lead.layerId, start: lead.start, inPoint: FG.snap(a, fd), outPoint: lead.outPoint }); moved = 'keys'; } }
      if (moved) did = true; else n.m.at = e.m.at;
    }
    if ((n.restyle && e.can.entrance) || (moved === 'keys' && e.can.time === 'keys')) {
      const p = poses(e, n, c, moves ? s : 1, moves ? d : [0, 0], moved);
      if (p.error) { left(p.error); if (moved === 'keys') { S.times = S.times.filter((t) => t.layerId !== e.layerId); n.m.at = e.m.at; } n.m.dur = e.m.dur; }
      else { p.list.forEach((q) => { const o = e.props.find((x) => x.matchName === q.matchName); S.poses.push(Object.assign({ layerId: e.layerId }, q)); S.was.push({ layerId: e.layerId, matchName: q.matchName, keys: o ? o.keys : [], value: q.matchName === 'ADBE Position' ? e.pos : q.matchName === 'ADBE Scale' ? e.scale : q.matchName === 'ADBE Opacity' ? e.opacity : o ? o.value : 0 }); }); did = did || p.list.length > 0; }
    }
    if (n.color && n.color !== e.color) { const rgb = M.rgbOf(n.color); if (e.textId) S.styles.push({ layerId: e.textId, fillColor: rgb }); else S.fills.push({ address: e.fill, value: rgb.concat(1) }); did = true; }
    if (n.front) { const ids = e.ids.concat(e.also), top = base.order.find((id) => !ids.includes(id)); if (top !== undefined && base.order.indexOf(e.layerId) > base.order.indexOf(top)) { base.order.filter((id) => ids.includes(id)).forEach((id) => S.front.push({ layerId: id, before: top })); did = true; } }
    if (did) { n.rest = M.restOf(n, fd, c.dur); S.touched.push(e.el); S.check.push({ el: e.el, t: n.rest, ids: e.draws, box: [n.x - n.w / 2, n.y - n.h / 2, n.x + n.w / 2, n.y + n.h / 2] }); }
  });
  if (next.shade && next.shade !== base.shade) { const bg = base.els.filter((e) => e.bg).sort((a, b) => a.index - b.index)[0]; if (bg) S.shade = { side: next.shade, above: bg.layerId }; }
  S.size = S.times.length + S.remap.length + S.poses.length + S.texts.length + S.styles.length + S.fills.length + S.front.length + S.off.length + (S.shade ? 1 : 0);
  return S;
}

const HIDE = { bottom: 'top', top: 'bottom', left: 'right', right: 'left' }; // a shade at the bottom hides its top
function queue(P, c, compId, S, id = (x) => x) {
  const R = {}, at = (a) => Object.assign({}, a, { layerId: id(a.layerId) }), L = (list) => list.map((x) => Object.assign({}, x, { layerId: id(x.layerId) }));
  if (S.texts.length) R.texts = P.add('text.setContent', { compId, label: LABEL, items: L(S.texts) });
  if (S.times.length) R.times = P.add('director.times', { compId, label: LABEL, items: L(S.times) });
  if (S.remap.length) R.remap = P.add('transform.remap', { compId, label: LABEL, items: L(S.remap) });
  if (S.poses.length) R.poses = P.add('director.pose', { compId, label: LABEL, items: L(S.poses) });
  if (S.styles.length) R.styles = P.add('text.setStyle', { compId, label: LABEL, items: L(S.styles) });
  if (S.fills.length) R.fills = P.add('props.setValues', { compId, label: LABEL, items: S.fills.map((f) => ({ address: at(f.address), value: f.value })) });
  if (S.off.length) R.off = P.add('layers.setAttrs', { compId, label: LABEL, items: S.off.map((x) => ({ layerId: id(x), enabled: false })) });
  if (S.front.length) R.front = P.add('layers.move', { compId, items: S.front.map((x) => ({ layerId: id(x.layerId), before: id(x.before) })) });
  if (S.shade) {
    R.shade = P.add('layers.createSolid', { compId, name: SHADE, color: [0.024, 0.031, 0.094], above: id(S.shade.above) }); const lid = R.shade.at('layerId'), side = S.shade.side;
    P.add('director.pose', { compId, items: [{ layerId: lid, matchName: 'ADBE Opacity', keys: [], value: side === 'all' ? 42 : 62 }] });
    if (side !== 'all') P.add('effects.ensure', { compId, label: LABEL, layers: [{ layer: { layerId: lid }, items: [{ key: 'MOE Wipe', matchName: 'ADBE Linear Wipe', before: [], params: [{ id: 'Transition Completion', value: 55, names: ['Transition Completion'] }, { id: 'Wipe Angle', value: BZ.FROM[HIDE[side]].angle, names: ['Wipe Angle'] }, { id: 'Feather', value: Math.round((side === 'top' || side === 'bottom' ? c.h : c.w) * 0.6), names: ['Feather'] }] }] }] });
  }
  return R;
}
/** After Effects measures what was touched, each at the moment it stands still. */
function queueCheck(P, compId, S, any, id = (x) => x) { const by = {}; S.check.forEach((q) => { (by[q.t.toFixed(4)] = by[q.t.toFixed(4)] || { t: q.t, ids: [] }).ids.push(...q.ids); }); return Object.keys(by).map((k) => P.add('layers.bounds', { compId, any: !!any, layerIds: by[k].ids.map(id), times: [by[k].t] })); }
const boxesOf = (refs, back = (x) => x) => { const o = {}; refs.forEach((r) => ((r.value() || {}).layers || []).forEach((l) => { if (l.boxes && l.boxes[0]) o[back(l.layerId)] = l.boxes[0]; })); return o; };

function undo(base, S, R) {
  const v = (r) => (r ? r.value() : null), t = v(R.times), m = v(R.remap), x = v(R.texts), y = v(R.styles), f = v(R.fills), o = v(R.off), h = v(R.shade), moved = S.front.map((q) => q.layerId);
  const back = moved.slice().sort((a, b) => base.order.indexOf(b) - base.order.indexOf(a)).map((id) => { const i = base.order.indexOf(id); return i + 1 < base.order.length ? { layerId: id, before: base.order[i + 1] } : { layerId: id, after: base.order[i - 1] }; });
  return { compId: base.comp.id, times: t ? t.layers.map((l) => l.before) : [], poses: S.was, remap: m ? m.layers.filter((l) => l.before).map((l) => ({ layerId: l.layerId, before: l.before })) : [], texts: x ? x.items.map((i) => ({ layerId: i.layerId, text: i.before.text })) : [], styles: y ? y.layers.filter((l) => l.before && l.before.fillColor).map((l) => ({ layerId: l.layerId, fillColor: l.before.fillColor })) : [], fills: f ? f.items.filter((i) => i.before !== undefined).map((i) => ({ address: i.address, value: i.before })) : [], off: o ? o.layers.map((l) => ({ layerId: l.layerId, enabled: l.before.enabled })) : [], front: back, shade: h ? h.layerId : null };
}
function queueUndo(P, d) {
  const compId = d.compId, label = 'MOE: Restore Director';
  if (d.shade) P.add('layers.remove', { compId, layerIds: [d.shade], onlyNamed: SHADE });
  if (d.front.length) P.add('layers.move', { compId, items: d.front });
  if (d.times.length) P.add('director.times', { compId, label, items: d.times });
  if (d.poses.length) P.add('director.pose', { compId, label, items: d.poses });
  if (d.remap.length) P.add('transform.restore', { compId, layers: d.remap });
  if (d.texts.length) P.add('text.setContent', { compId, label, items: d.texts });
  if (d.styles.length) P.add('text.setStyle', { compId, label, items: d.styles });
  if (d.fills.length) P.add('props.setValues', { compId, label, items: d.fills });
  if (d.off.length) P.add('layers.setAttrs', { compId, label, items: d.off });
  return P;
}
module.exports = { steps, queue, queueCheck, boxesOf, undo, queueUndo, poses, mapped, LABEL, SHADE };
