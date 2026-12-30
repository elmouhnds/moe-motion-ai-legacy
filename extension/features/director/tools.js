'use strict';
/**
 * The Director's two tools (v1.47, docs/features/DIRECTOR.md).
 *
 *   director.look    reads the comp and takes pictures of it with After Effects' own Render Queue. With `fixes` it tries them on a
 *                    temporary copy and takes pictures of that. The user's comp is not touched; every temporary comp is removed.
 *   director.apply   writes the approved fixes on the comp in ONE plan (one Ctrl+Z), measured again by After Effects; Restore puts it back.
 *
 * Both run the same steps (plan.js), so what was seen is what is done. What Claude says never reaches After Effects as it is: a fix is
 * cleaned against what this comp can do (model.cleanFix) here again, whoever sent it.
 */
const { plan } = require('../../core/host/plan');
const M = require('./model'), W = require('./plan');
const CLIP = { fps: 12, side: 640, max: 12 }, SIDE = 1280;
const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };
const list = (json) => { try { const v = JSON.parse(json || '[]'); return Array.isArray(v) ? v : null; } catch (e) { return null; } };

/** What a fix refers to: the same layers, words and timing. A comp changed since he looked is looked at again, never written on blindly. */
function sigOf(raw) {
  // a value that moves with the playhead (keys, an expression) is left to its keys: scrubbing is not a change
  const live = {}; raw.snaps.items.forEach((i) => { (live[i.address.layerId] = live[i.address.layerId] || []).push(i.matchName); });
  const still = (L) => Object.keys(L.transform || {}).filter((k) => !(live[L.id] || []).some((m) => m.toLowerCase().includes(k.toLowerCase().slice(0, 5)))).map((k) => [k, L.transform[k]]);
  let x = 5381; const s = JSON.stringify([raw.desc.compId, raw.desc.width, raw.desc.height, raw.desc.duration, raw.desc.layers.map((L) => [L.id, L.parentId, L.enabled, L.locked, L.text, L.inPoint, L.outPoint, L.startTime, still(L)]), raw.snaps.items.map((i) => [i.address.layerId, i.matchName, i.expression, i.snapshot.map((k) => [k.t, k.v])]), raw.read.layers.map((l) => [l.layerId, l.text, l.opacity])]);
  for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) >>> 0; return x.toString(36);
}
async function read(host, compId) {
  const desc = await host.call('layers.describe', { compId }); if (!desc.layers.length) fail('DIRECTOR_EMPTY', 'This comp has no layers');
  const more = await host.call('director.read', { compId }), snaps = await host.call('keys.snapshot', { compId, layerIds: desc.layers.map((L) => L.id), group: 'transform' }), fills = {};
  const shapes = desc.layers.filter((L) => L.type === 'shape' && L.enabled).slice(0, 40).map((L) => L.id);
  if (shapes.length) {
    const tg = await host.call('props.colorTargets', { compId, layers: shapes, mode: 'fill' }), one = tg.layers.filter((L) => L.addresses.length === 1).map((L) => ({ id: L.layerId, address: L.addresses[0] }));
    if (one.length) { const v = await host.call('props.values', { compId, items: one.map((o) => ({ address: o.address })) }); one.forEach((o, i) => { const q = v.items[i]; if (q && Array.isArray(q.value)) fills[o.id] = [{ address: o.address, keyed: q.numKeys > 0, rgb: q.value.slice(0, 3) }]; }); }
  }
  const raw = { desc, read: more, snaps, fills }, model = M.build(raw), P = plan(host, 'MOE: Director (temporary)');
  if (model.els.length) {
    const refs = W.queueCheck(P, compId, { check: model.els.map((e) => ({ t: e.rest, ids: e.draws })) }); await P.commit(); M.measured(model, W.boxesOf(refs));
  } else model.note = 'empty';
  model.sig = sigOf(raw); return model;
}
/** Frames of a comp (or of the copy a plan just made), then every temporary comp goes, whatever happened (a plan: Stop never skips it). */
async function shoot(host, compId, P, frames, name, temp) {
  let made = [];
  try {
    await P.commit(); made = [frames.at('compId').value()].concat(temp ? [temp.at('compId').value()] : []).filter(Boolean);
    const r = await host.call('director.render', { compId: made[0], name, previousId: compId }, { timeoutMs: 600000 });
    if (!r.files.length) fail('DIRECTOR_NO_FRAMES', 'After Effects rendered no pictures'); return { files: r.files, fps: frames.value().fps, w: frames.value().width, h: frames.value().height, format: r.format };
  } catch (e) {
    if (!made.length) made = [frames, temp].map((r) => (r ? r.at('compId').value() : null)).filter(Boolean); throw e;
  } finally { if (made.length) { const D = plan(host, 'MOE: Director (temporary)'), k = D.add('comps.removeMoe', { ids: made, onlyNamed: 'MOE Director ' }); await D.commit(); const r = k.value(); if (r.kept.length) throw new Error(`A temporary comp stayed in the project: ${r.kept.map((k) => k.name).join(', ')}`); } }
}
/** Texts whose words or lines change are measured by After Effects on a copy that goes in the same call. */
async function sizesOf(host, model, fixes) {
  const words = M.wording(model, fixes), k = Object.keys(words); if (!k.length) return {}; const c = model.comp, P = plan(host, 'MOE: Director (temporary)'), copy = P.add('director.copy', { compId: c.id }), id = (x) => copy.at('map', String(x)), e = (el) => M.get(model, el);
  P.add('text.setContent', { compId: copy.at('compId'), items: k.map((el) => ({ layerId: id(e(el).textId), text: words[el] })) });
  const refs = k.map((el) => P.add('layers.bounds', { compId: copy.at('compId'), any: true, layerIds: [id(e(el).textId)], times: [e(el).rest] })); P.add('comps.removeMoe', { ids: [copy.at('compId')], onlyNamed: 'MOE Director ' }); await P.commit();
  const out = {}; k.forEach((el, i) => { const l = refs[i].value().layers[0]; if (l && l.boxes[0]) out[el] = l.boxes[0]; }); return out;
}
const cleanSizes = (s, model) => { const o = {}; Object.keys(s || {}).forEach((k) => { const b = s[k]; if (M.get(model, k) && Array.isArray(b) && b.length === 4 && b.every((v) => typeof v === 'number' && Number.isFinite(v)) && b[2] > b[0] && b[3] > b[1]) o[k] = b; }); return o; };

const FIX = { type: 'text', label: 'Fixes', hidden: true, maxLength: 20000, description: 'JSON list of edits, checked against the comp before anything is written' };
const look = {
  id: 'director.look', version: '1.0.0', category: 'tools', group: 'Director', name: 'Director',
  description: 'Look at the open comp like an art director: eight pictures of it, the three problems that cost it the most, each fix tried on a temporary copy. Nothing changes before you approve.',
  keywords: ['director', 'review', 'critique', 'feedback', 'look', 'advert', 'ad'], icon: 'eye',
  params: { mode: { type: 'enum', label: 'What', default: 'read', hidden: true, options: ['read', 'look', 'try', 'clip'].map((v) => ({ value: v, label: v })) }, fixes: FIX, sig: { type: 'string', label: 'Seen', hidden: true, maxLength: 40 } },
  requires: { comp: true }, permissions: ['modify.layers'], recovery: 'undo', ai: { callable: false },
  uses: { hostOps: ['layers.describe', 'director.read', 'keys.snapshot', 'props.colorTargets', 'props.values', 'layers.bounds', 'director.copy', 'director.frames', 'director.render', 'comps.removeMoe', 'tx.run'], network: false },
  compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Look', lockedOk: true },
  prepare(args, ctx) {
    if (!list(args.fixes)) return { ok: false, error: 'The edits cannot be read' };
    return { ok: true, preview: { summary: args.mode === 'read' ? `Read ${ctx.comp.name}` : `Take pictures of ${ctx.comp.name}${args.mode === 'try' ? ' with the edits, on a temporary copy' : ''}`, items: ['Your comp is not changed', 'Temporary comps are removed'] } };
  },
  async execute({ args, ctx, host }) {
    const id = ctx.comp.id, base = await read(host, id), out = { mode: args.mode, base, next: null, pictures: null, times: [], left: [], sizes: {}, fixes: [] };
    if (args.sig && args.sig !== base.sig) fail('DIRECTOR_CHANGED', 'The comp changed since the Director looked at it');
    if (args.mode !== 'read') {
      const fixes = list(args.fixes).slice(0, 60).map((f) => M.cleanFix(f, base)).filter(Boolean), P = plan(host, 'MOE: Director (temporary)'); let src = id, copy = null, S = null, checks = [];
      if (fixes.length) {
        out.sizes = await sizesOf(host, base, fixes); out.next = M.edit(base, fixes, out.sizes); S = W.steps(base, out.next); out.left = S.left; out.fixes = fixes;
        copy = P.add('director.copy', { compId: id }); src = copy.at('compId'); const to = (x) => copy.at('map', String(x)); W.queue(P, base.comp, src, S, to); checks = args.mode === 'clip' ? [] : W.queueCheck(P, src, S, true, to);
      }
      out.times = M.shots(base.comp);
      const frames = P.add('director.frames', args.mode === 'clip' ? { compId: src, maxSide: CLIP.side, clip: { from: 0, to: Math.min(CLIP.max, base.comp.dur), fps: CLIP.fps } } : { compId: src, maxSide: SIDE, times: out.times });
      out.pictures = await shoot(host, id, P, frames, `${args.mode === 'clip' ? 'clip-' : ''}${fixes.length ? 'next' : 'now'}`, copy);
      if (checks.length) { const map = copy.value().map, back = {}; Object.keys(map).forEach((k) => { back[map[k]] = Number(k); }); out.boxes = W.boxesOf(checks, (x) => back[x]); S.check.forEach((q) => { const b = q.ids.reduce((a, l) => { const z = out.boxes[l]; return z ? (a ? [Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.max(a[2], z[2]), Math.max(a[3], z[3])] : z) : a; }, null); if (b) M.put(M.get(out.next, q.el), b); }); }
    }
    const after = await host.call('layers.describe', { compId: id }); out.layers = [base.order.length, after.layers.length]; return out;
  },
  verify({ result: r }) {
    const same = r.layers[0] === r.layers[1], want = r.mode === 'clip' ? 1 : r.times.length, got = r.pictures ? r.pictures.files.length : 0, checks = [{ ok: same, label: 'Your comp', detail: `${r.layers[1]} layers, as before` }, { ok: true, label: 'Read', detail: `${r.base.els.length} element(s)` }];
    if (r.mode !== 'read') checks.push({ ok: got >= want, label: 'Pictures', detail: `${got} (${r.pictures.w} × ${r.pictures.h})` }); return { ok: checks.every((c) => c.ok), checks };
  },
  summarize(r) { return r.mode === 'read' ? `${r.base.comp.name}: ${r.base.els.length} element(s) read` : `${r.base.comp.name}: ${r.pictures.files.length} pictures${r.next ? ' with the edits, on a copy' : ''}`; }
};

const near = (a, b, tol) => a.every((v, i) => Math.abs(v - b[i]) <= tol);
const apply = {
  id: 'director.apply', version: '1.0.0', category: 'tools', group: 'Director', name: 'Director Edits',
  description: 'Write the edits you approved from the Director on the open comp in one step (one Ctrl+Z): place, size, colour, words, order, shade, and how and when layers come in.',
  keywords: ['director', 'apply', 'fix', 'edits'], icon: 'check',
  params: { fixes: Object.assign({}, FIX, { required: true }), sizes: { type: 'text', label: 'Measured texts', hidden: true, maxLength: 8000 }, sig: { type: 'string', label: 'Seen', hidden: true, maxLength: 40 } },
  requires: { comp: true }, permissions: ['modify.layers', 'modify.keyframes', 'modify.effects'], recovery: 'undo+checkpoint', ai: { callable: false },
  uses: { hostOps: ['layers.describe', 'director.read', 'keys.snapshot', 'layers.bounds', 'text.setContent', 'text.setStyle', 'director.times', 'director.pose', 'transform.remap', 'transform.restore', 'props.setValues', 'layers.setAttrs', 'layers.move', 'layers.createSolid', 'effects.ensure', 'layers.remove', 'tx.run'], network: false },
  compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply', lockedOk: true, inWindow: true },
  prepare(args, ctx) { const f = list(args.fixes); if (!f || !f.length) return { ok: false, error: 'There are no edits to apply' }; return { ok: true, preview: { summary: `${f.length} edit(s) on ${ctx.comp.name}`, items: ['One Ctrl+Z', 'Restore puts everything back'] } }; },
  async execute({ args, ctx, host }) {
    const id = ctx.comp.id, base = await read(host, id); if (args.sig && args.sig !== base.sig) fail('DIRECTOR_CHANGED', 'The comp changed since the Director looked at it');
    const fixes = list(args.fixes).slice(0, 60).map((f) => M.cleanFix(f, base)).filter(Boolean); let sizes = {}; try { sizes = cleanSizes(JSON.parse(args.sizes || '{}'), base); } catch (e) { sizes = {}; }
    if (Object.keys(M.wording(base, fixes)).some((k) => !sizes[k])) sizes = await sizesOf(host, base, fixes);
    const next = M.edit(base, fixes, sizes), S = W.steps(base, next); if (!S.size) fail('DIRECTOR_NOTHING', S.left.length ? `Nothing could be changed: ${S.left.map((l) => `${l.name} (${l.why})`).join(', ')}` : 'Nothing to change');
    const P = plan(host, W.LABEL), R = W.queue(P, base.comp, id, S), checks = W.queueCheck(P, id, S);
    try { await P.commit(); } catch (e) { try { const B = W.queueUndo(plan(host, 'MOE: Restore Director'), W.undo(base, S, R)); await B.commit(); } catch (e2) { /* the first error is the one to report */ } throw e; }
    return { left: S.left, check: S.check, boxes: W.boxesOf(checks), times: R.times ? R.times.value().layers : [], wanted: S.times, poses: R.poses ? R.poses.value().items : [], wantedPoses: S.poses, remap: R.remap ? R.remap.value().layers : [], undo: W.undo(base, S, R), changes: M.diff(base, next), next, touched: S.touched, name: ctx.comp.name };
  },
  verify({ result: r }) {
    const checks = [], tol = 4; r.check.forEach((q) => { const b = q.ids.reduce((a, l) => { const z = r.boxes[l]; return z ? (a ? [Math.min(a[0], z[0]), Math.min(a[1], z[1]), Math.max(a[2], z[2]), Math.max(a[3], z[3])] : z) : a; }, null), size = b ? Math.max(b[2] - b[0], b[3] - b[1]) * 0.01 : 0; checks.push({ ok: !!b && near(b, q.box, tol + size), label: q.el, detail: b ? `measured ${b.map(Math.round).join(', ')} · wanted ${q.box.map(Math.round).join(', ')}` : 'could not be measured' }); });
    r.times.forEach((t, i) => { const w = r.wanted[i]; checks.push({ ok: Math.abs(t.after.start - w.start) < 0.002 && Math.abs(t.after.inPoint - w.inPoint) < 0.002, label: t.name, detail: `starts at ${t.after.start.toFixed(2)} s` }); });
    r.poses.forEach((p, i) => { const w = r.wantedPoses[i]; checks.push({ ok: p.keys === w.keys.length, label: `${p.name} › ${p.matchName.replace('ADBE ', '')}`, detail: `${p.keys} key(s)` }); });
    r.remap.filter((l) => l.skipped).forEach((l) => checks.push({ ok: false, label: l.name, detail: `not moved: ${l.skipped}` }));
    if (r.left.length) checks.push({ ok: true, label: 'Left out', detail: r.left.map((l) => `${l.name}: ${l.why}`).join(' · ') });
    return { ok: checks.every((c) => c.ok), checks };
  },
  checkpoint({ result }) { return result.undo; },
  async restore({ data, host }) { const P = W.queueUndo(plan(host, 'MOE: Restore Director'), data); await P.commit(); return { ok: true }; },
  summarize(r) { return `Director: ${r.touched.length} element(s) changed on ${r.name}${r.left.length ? ` · left out: ${r.left.map((l) => l.name).join(', ')}` : ''}`; }
};
module.exports = { look, apply, read, CLIP };
