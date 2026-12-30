'use strict';
/**
 * The sixteen Pro commands of MOE Quick in After Effects (v1.43, docs/features/QUICK_PRO.md - the owner approved all sixteen on
 * 2026-12-30). Each one reads the comp first (pro.read), decides in plan.js, writes in ONE host call (one Ctrl+Z) and reads back
 * what After Effects holds afterwards. What it cannot use is left out and named; with nothing left it says why and changes nothing.
 */
const M = require('./plan');
const { plan } = require('../../core/host/plan');

const TF = (id, mn) => ({ layerId: id, matchNames: ['ADBE Transform Group', mn] });
const POS = 'ADBE Position', SCALE = 'ADBE Scale', OP = 'ADBE Opacity', REMAP = 'ADBE Time Remapping';
const fail = (message, code = 'REFUSED') => { throw Object.assign(new Error(message), { code }); };
const near = (a, b, tol = 0.01) => [].concat(a).every((x, i) => Math.abs(x - [].concat(b)[i]) <= tol);
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const sec = (t) => `${Math.round(t * 100) / 100} s`;
const check = (ok, label, detail) => ({ ok: !!ok, label, detail: detail || '' });
const ids = (l) => l.map((x) => x.id);
const byIndex = (l) => l.slice().sort((a, b) => a.index - b.index);
const PIC = (l) => l.hasVideo && !/^(null|camera|light)$/.test(l.type);
const prop = (l, mn) => (l.props || []).find((p) => p.matchName === mn && (p.address.matchNames || [])[0] === 'ADBE Transform Group');
const busy = (l, mn) => { const p = prop(l, mn); return !!p && (p.numKeys > 0 || !!p.expr); };
const layersOf = (ctx) => (ctx.layers || []).filter((l) => !l.locked);

/** Keeps the layers a reason does not stop; the others are named with it. */
function sort(layers, why) { const left = [], use = []; layers.forEach((l) => { const w = why(l); if (w) left.push(`${l.name} (${w})`); else use.push(l); }); return { use, left }; }
const leftOut = (left) => (left.length ? ` · left out: ${left.slice(0, 3).join(', ')}${left.length > 3 ? ` and ${left.length - 3} more` : ''}` : '');
/** Fills the frame: the layer's own picture, scaled, reaches every edge. */
function fills(l, c) {
  if (l.adjustment || l.kind === undefined) return l.adjustment;
  const w = l.w * l.par * Math.abs(l.scale[0]) / 100, h = l.h * Math.abs(l.scale[1]) / 100;
  return !l.threeD && !l.parent && Math.abs(l.rotation) < 0.01 && w >= c.width - 2 && h >= c.height - 2;
}
/** Runs the plan; a stop halfway says how to take back what was done. */
async function commit(P) {
  try { return await P.commit(); } catch (e) { if (e.step > 0) e.message += ' - press Ctrl+Z once to take back what was done'; throw e; }
}
const read = (host, ctx, layerIds, props) => host.call('pro.read', { compId: ctx.comp.id, layerIds, props });

/** One command. need: how many layers. run({ args, ctx, host }) → { checks, on, summary, left, … } */
function pro(id, name, icon, about, need, run, o = {}) {
  return {
    id: `pro.${id}`, version: '1.0.0', category: 'tools', group: 'Pro', name, description: about, keywords: ['pro', 'smart'].concat(o.words || []), icon,
    params: o.params || {}, requires: Object.assign({ comp: true }, need ? { minLayers: need } : {}),
    permissions: o.permissions || ['modify.layers', 'modify.keyframes'], recovery: o.permissions && o.permissions[0] === 'read' ? 'none' : 'undo', ai: null,
    uses: { hostOps: ['pro.read', 'tx.run'].concat(o.ops || []), network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply', hidden: true },
    prepare(args, ctx) {
      const no = o.ready ? o.ready(ctx) : need && layersOf(ctx).length < need ? `Select ${need > 1 ? `${need} or more layers` : 'a layer'}` : '';
      return no ? { ok: false, error: no } : { ok: true, preview: { summary: name, items: [] } };
    },
    execute: ({ args, ctx, host }) => run({ args, ctx, host }),
    verify({ result }) { return { ok: result.checks.length > 0 && result.checks.every((c) => c.ok), checks: result.checks }; },
    summarize: (r) => `${r.summary}${leftOut(r.left || [])}`
  };
}

/* ---------- 1 ---------- */
const silky = pro('silky', 'Silky Keys', 'ease', 'Smooths a whole move: soft out of the first key, soft into the last, and no stop at the keys between. Motion Blur only on what moves.', 0, async ({ ctx, host }) => {
  const picked = (ctx.properties || []).filter((p) => p.address && (p.selectedKeys || []).length > 1);
  const list = picked.length ? [...new Set(picked.map((p) => p.address.layerId))] : ids(layersOf(ctx));
  const got = await read(host, ctx, list, 'keys'), left = [], jobs = [], blur = new Set();
  const same = (a, b) => a.layerId === b.layerId && JSON.stringify(a.indices) === JSON.stringify(b.indices);
  got.layers.forEach((l) => l.props.forEach((p) => {
    const mine = picked.length ? picked.find((x) => same(x.address, p.address)) : null;
    if (picked.length && !mine) return;
    if (!p.keyable || p.numKeys < 2) return;
    const use = mine ? mine.selectedKeys.map((k) => (typeof k === 'object' ? k.index : k)).sort((a, b) => a - b) : p.keys.map((_, i) => i + 1);
    const keys = M.silky(p.keys, use, p.type);
    if (!keys.length) return;
    jobs.push({ layer: l, p, keys });
    if (M.moves(p)) blur.add(l.id);
  }));
  if (!jobs.length) fail('Select two or more keyframes, or a layer that has them', 'NOTHING');
  const P = plan(host, 'MOE: Silky Keys');
  P.add('keyframes.setEase', { compId: ctx.comp.id, label: 'MOE: Silky Keys', targets: jobs.map((j) => ({ address: j.p.address, keys: j.keys })) });
  if (blur.size) P.add('pro.set', { compId: ctx.comp.id, layers: [...blur].map((layerId) => ({ layerId, motionBlur: true })), comp: { motionBlur: true } });
  await commit(P);
  const now = await read(host, ctx, list, 'keys');
  const checks = jobs.map((j) => {
    const p = now.layers.find((l) => l.id === j.layer.id).props.find((x) => same(x.address, j.p.address));
    const ok = j.keys.every((k) => { const a = p.keys[k.index - 1]; return (!k.easeIn || a.it === 'HOLD' || near(a.ei.map((e) => e.speed), k.easeIn.map((e) => e.speed), 0.5)) && (!k.easeOut || a.ot === 'HOLD' || near(a.eo.map((e) => e.speed), k.easeOut.map((e) => e.speed), 0.5)); });
    return check(ok && p.keys.every((k, i) => Math.abs(k.t - j.p.keys[i].t) < 0.0005), `${j.layer.name} · ${p.name}`, `${j.keys.length} keys, none moved`);
  });
  [...blur].forEach((id) => { const l = now.layers.find((x) => x.id === id); checks.push(check(l.motionBlur, `${l.name} · Motion Blur`, 'on')); });
  const n = jobs.reduce((s, j) => s + j.keys.length, 0);
  return { checks, left, on: `on ${many(n, 'key')}`, summary: `Silky Keys on ${many(n, 'key')}${blur.size ? ` · Motion Blur on ${many(blur.size, 'layer')}` : ''}` };
}, { ops: ['keyframes.setEase', 'pro.set'], words: ['ease', 'smooth', 'keyframes', 'motion blur'],
  ready: (ctx) => ((ctx.properties || []).some((p) => (p.selectedKeys || []).length > 1) || layersOf(ctx).length ? '' : 'Select keyframes, or a layer that has them') });

/* ---------- 2 ---------- */
const push = pro('push', 'Slow Zoom', 'resize', 'A soft push-in over the Work Area: your camera if there is one, else a Null that holds the scene. The Life number adds light hand movement.', 0, async ({ ctx, host }) => {
  const r = await read(host, ctx, undefined, 'keys'), c = r.comp;
  if (r.layers.some((l) => l.name === M.PUSH)) fail(`"${M.PUSH}" is here already: its Scale keys and its Life number are yours to change`);
  const cam = r.layers.find((l) => l.type === 'camera' && l.enabled && l.in <= c.workStart + c.fd && l.out >= c.workStart), deep = r.layers.some((l) => l.threeD && l.enabled && PIC(l));
  const camera = cam && deep ? cam : null;
  if (camera && camera.zoomBusy) fail(`"${camera.name}" already has keys or an expression on Zoom`);
  if (camera && camera.locked) fail(`"${camera.name}" is locked`, 'LOCKED');
  const roots = r.layers.filter((l) => !l.parent && !/^(camera|light|audio)$/.test(l.type) && (l.hasVideo || l.type === 'null') && !(camera && l.threeD));
  const { use, left } = sort(roots, (l) => (l.locked ? 'locked' : ''));
  if (!use.length && !camera) fail(left.length ? 'Every layer is locked' : 'Nothing to move in this comp', 'NOTHING');
  const by = M.pushBy(c.workDuration), t0 = c.workStart, t1 = M.onFrame(c.workStart + c.workDuration - c.fd, c.fd), cen = [c.width / 2, c.height / 2], soft = { easeOut: { speed: 0, influence: 30 }, easeIn: { speed: 0, influence: 45 } };
  if (t1 - t0 < 5 * c.fd) fail('The Work Area is too short for a move');
  const P = plan(host, 'MOE: Slow Zoom'), nul = P.add('layers.createNull', { compId: c.id, name: M.PUSH, anchor: cen, position: cen, label: 14 }), id = nul.at('layerId');
  P.add('effects.ensure', { compId: c.id, layers: [{ layer: { layerId: id }, items: [{ key: M.LIFE, matchName: 'ADBE Slider Control', params: [{ id: 'Slider', value: 0, names: ['Slider'] }] }] }] });
  // the null stands with its anchor on its place, so a layer that joins it keeps its own numbers
  if (use.length) P.add('layers.setParent', { compId: c.id, items: use.map((l) => ({ layerId: l.id, parentId: id })) });
  const keys = [], exprs = [], ctl = `thisComp.layer("${M.PUSH}")`;
  if (use.length) {
    keys.push({ address: TF(id, SCALE), keys: [Object.assign({ t: t0, v: [100, 100] }, soft), Object.assign({ t: t1, v: [100 * by, 100 * by] }, soft)] });
    exprs.push({ address: TF(id, POS), expression: M.lifeCode('thisLayer', 'move') }, { address: TF(id, SCALE), expression: M.lifeCode('thisLayer', 'scale') });
  }
  const Z = camera && { layerId: camera.id, matchNames: ['ADBE Camera Options Group', 'ADBE Camera Zoom'] };
  if (camera) {
    keys.push({ address: Z, keys: [Object.assign({ t: t0, v: camera.zoom }, soft), Object.assign({ t: t1, v: camera.zoom * by }, soft)] });
    if (!(prop(camera, POS) || {}).expr && !(prop(camera, 'ADBE Anchor Point') || {}).expr && !camera.separated) {
      exprs.push({ address: Z, expression: M.lifeCode(ctl, 'zoom') }, { address: TF(camera.id, POS), expression: M.lifeCode(ctl, 'camera') });
      if (camera.twoNode) exprs.push({ address: TF(camera.id, 'ADBE Anchor Point'), expression: M.lifeCode(ctl, 'camera') });
    }
  }
  P.add('keys.write', { compId: c.id, items: keys });
  P.add('expressions.set', { compId: c.id, targets: exprs });
  await commit(P);
  const v = await host.call('props.values', { compId: c.id, items: keys.reduce((a, k) => a.concat([{ address: k.address, time: t0 }, { address: k.address, time: t1 }]), []) });
  const two = (i, want) => near([].concat(v.items[i].value).slice(0, 2), want, 0.05);
  const checks = keys.map((k, i) => check(two(2 * i, k.keys[0].v) && two(2 * i + 1, k.keys[1].v), k.address === Z ? `${camera.name} · Zoom` : `${M.PUSH} · Scale`, `100 → ${Math.round(by * 1000) / 10}%`));
  (P.results[P.results.length - 1].targets || []).forEach((t) => checks.push(check(!(t.after || {}).expressionError && !t.skipped, `${t.layerName} · ${t.name}`, 'Life is at 0')));
  return { checks, left, on: camera ? `with "${camera.name}"` : `on ${many(use.length, 'layer')}`, summary: `Slow Zoom to ${Math.round(by * 100)}% over ${sec(t1 - t0)}${camera ? ` with "${camera.name}"` : ''} · Life is on "${M.PUSH}"` };
}, { ops: ['layers.createNull', 'effects.ensure', 'layers.setParent', 'keys.write', 'expressions.set', 'props.values'], permissions: ['modify.layers', 'modify.keyframes', 'modify.effects', 'modify.expressions'], words: ['camera', 'push in', 'ken burns', 'handheld', 'life'] });

/* ---------- 3 ---------- */
const timeable = (l) => (l.remap ? 'already time remapped' : l.stretch !== 100 ? 'it has a Time Stretch' : l.still || !/^(footage|comp)$/.test(l.kind || '') ? 'no footage to slow down' : !l.canRemap ? 'After Effects cannot remap it' : '');
const remapKeys = (keys) => keys.map((k) => ({ t: k.t, v: k.v, it: k.in === undefined ? 'LINEAR' : 'BEZIER', ot: k.out === undefined ? 'LINEAR' : 'BEZIER', ei: [{ speed: k.in || 0, influence: 100 / 3 }], eo: [{ speed: k.out || 0, influence: 100 / 3 }] }));
const ramp = pro('ramp', 'Speed Ramp', 'clock', 'Fast, slow at the playhead, fast again - the same length. How slow depends on the frame rate of the footage; Frame Blending only when it needs it.', 1, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx))), c = r.comp, jobs = [];
  const { use, left } = sort(r.layers, (l) => {
    const no = timeable(l); if (no) return no;
    if (!(c.time > l.in && c.time < l.out)) return 'the playhead is not over it';
    const k = M.ramp({ t0: l.in, t1: l.out, s0: l.in - l.start, s1: l.out - l.start, t: c.time, fps: l.fps || 0, compFps: c.fps, fd: c.fd });
    if (!k) return 'too short around the playhead';
    jobs.push({ l, k }); return '';
  });
  if (!use.length) fail(`Speed Ramp needs a clip under the playhead${leftOut(left)}`);
  const P = plan(host, 'MOE: Speed Ramp');
  jobs.forEach((j) => P.add('pro.remap', { compId: c.id, layerId: j.l.id, keys: remapKeys(j.k.keys), blend: j.k.blend }));
  await commit(P);
  const v = await host.call('props.values', { compId: c.id, items: jobs.map((j) => ({ address: { layerId: j.l.id, matchNames: [REMAP] }, time: c.time })) });
  const checks = jobs.reduce((a, j, i) => {
    const w = P.results[i];
    return a.concat(check(w.keys.length === 4 && w.keys.every((k, n) => near([k.t, k.v], [j.k.keys[n].t, j.k.keys[n].v], 0.001)) && near([w.in, w.out], [j.l.in, j.l.out], 0.001), `${j.l.name} · length`, 'the same start and end'),
      check(near(v.items[i].value, c.time - j.l.start, 0.002), `${j.l.name} · playhead`, 'the same picture under the playhead'), check(!j.k.blend || w.blend, `${j.l.name} · Frame Blending`, j.k.blend ? 'on, the footage has too few frames' : 'not needed'));
  }, []);
  const slow = Math.round(jobs[0].k.slow * 100);
  return { checks, left, on: `on ${many(use.length, 'layer')}`, summary: `Speed Ramp down to ${slow}% at the playhead${jobs.some((j) => j.k.blend) ? ' · Frame Blending on' : ''}` };
}, { ops: ['pro.remap', 'props.values'], words: ['time remap', 'slow motion', 'speed'] });

/* ---------- 4 ---------- */
const quoted = (code, names) => names.find((n) => code.indexOf(`"${n}"`) >= 0 || code.indexOf(`'${n}'`) >= 0);
const tight = pro('tight', 'Tight Pre-comp', 'precomp', 'A pre-comp exactly as big and as long as its content, measured over the whole move. Nothing shifts on screen.', 1, async ({ ctx, host }) => {
  const r = await read(host, ctx, undefined, 'keys'), c = r.comp, mine = new Set(ids(layersOf(ctx))), use = r.layers.filter((l) => mine.has(l.id)), rest = r.layers.filter((l) => !mine.has(l.id));
  const name = (x) => `"${x.name}"`;
  use.forEach((l) => {
    if (l.threeD || /^(camera|light)$/.test(l.type)) fail(`${name(l)} is 3D: its place depends on the camera outside`, 'THREE_D');
    if (l.adjustment) fail(`${name(l)} is an adjustment layer: inside a pre-comp it would stop changing what is below`);
    if (l.parent && !mine.has(l.parent)) fail(`${name(l)} has a parent that is not selected. Select both`);
    if (l.matte && !mine.has(l.matte)) fail(`${name(l)} uses a matte that is not selected. Select both`);
  });
  const out = rest.find((l) => mine.has(l.parent)); if (out) fail(`${name(out)} is a child of a selected layer. Select it too`);
  const cut = rest.find((l) => mine.has(l.matte)); if (cut) fail(`${name(cut)} uses a selected layer as its matte. Select it too`);
  const inside = use.map((l) => l.name), outside = rest.map((l) => l.name).filter((n) => !inside.includes(n));
  rest.forEach((l) => l.props.forEach((p) => { const n = p.expr && quoted(p.expr, inside); if (n) fail(`An expression on ${name(l)} reads "${n}". Select it too`); }));
  use.forEach((l) => l.props.forEach((p) => { const n = p.expr && quoted(p.expr, outside); if (n) fail(`An expression on ${name(l)} reads "${n}", which is not selected`); }));
  const seen = use.filter((l) => PIC(l) && l.enabled); if (!seen.length) fail('Nothing to see in what is selected', 'NOTHING');
  const all = use.filter((l) => PIC(l) || l.hasAudio), start = Math.max(0, M.onFrame(Math.min(...all.map((l) => l.in)), c.fd)), end = Math.min(c.duration, Math.ceil(Math.max(...all.map((l) => l.out)) / c.fd - 1e-6) * c.fd);
  if (end - start < c.fd) fail('It is outside the comp’s time', 'NOTHING');
  const exprs = use.reduce((a, l) => a.concat(l.props.filter((p) => p.expr).map((p) => ({ l, p }))), []), code = exprs.map((x) => x.p.expr).join('\n');
  const keepFrame = /\b(toComp|fromComp|toWorld|fromWorld|thisComp\s*\.\s*(width|height))\b/.test(code), keepOrigin = exprs.some((x) => !x.l.parent && /^ADBE Position/.test(x.p.matchName)), keepTime = /\b(time|wiggle|loopOut|loopIn|inPoint|outPoint|startTime|posterizeTime|marker)\b/.test(code);
  const still = (l) => { let q = l; while (q) { if (q.props.some((p) => (p.numKeys > 1 || p.expr) && !/^ADBE Opacity$/.test(p.matchName))) return false; const up = q.parent; q = r.layers.find((x) => x.id === up); } return true; };
  const box = await host.call('pro.union', { compId: c.id, layers: seen.map((l) => ({ layerId: l.id, times: still(l) ? [Math.min(Math.max(l.in, 0), end - c.fd)] : M.times(Math.max(start, l.in), Math.min(end, l.out), c.fd) })) }, { timeoutMs: 300000 });
  const boxes = box.layers.map((x) => x.box).filter(Boolean); if (!boxes.length) fail('Nothing to see in what is selected', 'NOTHING');
  const pad = seen.some((l) => l.effects || l.styles) ? 100 : seen.some((l) => l.motionBlur) ? 40 : 8;
  let b = M.tightBox(boxes, c.width, c.height, pad); if (!b) fail('It is never inside the frame', 'NOTHING');
  if (keepFrame) b = [0, 0, c.width, c.height]; else if (keepOrigin) b = [0, 0, b[0] + b[2], b[1] + b[3]];
  const label = use.length === 1 ? `${use[0].name} Comp` : `${byIndex(use)[0].name} + ${use.length - 1}`, P = plan(host, 'MOE: Tight Pre-comp');
  const pc = P.add('layers.precompose', { compId: c.id, layerIds: ids(use), name: label, moveAll: true });
  P.add('pro.tighten', { compId: c.id, innerId: pc.at('compId'), holderId: pc.at('layerId'), box: b, start, duration: end - start, keepTime });
  await commit(P);
  const w = P.results[1], shown = w.holder, checks = [
    check(near(w.size, [b[2], b[3]]) , 'Size', `${w.size[0]} × ${w.size[1]}, from ${c.width} × ${c.height}`), check(near([shown.in, shown.out], [start, end], 0.001), 'Time', `${sec(end - start)}`),
    check(near([shown.position[0] - shown.anchor[0], shown.position[1] - shown.anchor[1]], [b[0], b[1]], 0.01), 'Place', 'where it was')];
  const inner = await host.call('pro.read', { compId: w.compId, any: true });
  const root = inner.layers.find((l) => !l.parent && !l.separated && use.some((u) => u.id === l.id || u.name === l.name)), was = root && use.find((u) => u.name === root.name);
  if (root && was && !busy(was, POS)) checks.push(check(near([root.position[0] + b[0], root.position[1] + b[1]], was.position.slice(0, 2), 0.01), `${root.name} · on screen`, 'where it was'));
  const blend = use.some((l) => !l.normal) ? ' · blending modes now work inside it' : '';
  return { checks, on: `on ${many(use.length, 'layer')}`, summary: `"${w.name}": ${w.size[0]} × ${w.size[1]}, ${sec(end - start)}${keepFrame ? ' (kept the frame: an expression needs it)' : ''}${blend}` };
}, { ops: ['pro.union', 'layers.precompose', 'pro.tighten'], words: ['precomp', 'precompose', 'crop comp', 'trim'] });

/* ---------- 5 ---------- */
const dup = pro('dup', 'True Duplicate', 'copy', 'A copy that is really separate: the comp and every pre-comp inside it. The original is not touched.', 0, async ({ ctx, host }) => {
  const sel = layersOf(ctx), got = sel.length ? (await read(host, ctx, ids(sel))).layers : [], { use, left } = sort(got, (l) => (l.kind === 'comp' ? '' : 'not a pre-comp'));
  if (sel.length && !use.length) fail('Select pre-comps, or nothing for the whole comp');
  const before = await host.call('pro.sources', { ids: use.length ? use.map((l) => l.sourceId) : [ctx.comp.id] });
  const r = await host.call('pro.duplicate', { compId: ctx.comp.id, layerIds: ids(use) }, { timeoutMs: 300000 });
  const inside = await host.call('pro.sources', { ids: r.created }), after = await host.call('pro.sources', { ids: use.length ? use.map((l) => l.sourceId) : [ctx.comp.id] });
  const checks = [check(inside.ids.every((x) => r.created.includes(x)), 'Copies', `${many(r.created.length, 'comp')}, none shared with the original`), check(JSON.stringify(before.ids) === JSON.stringify(after.ids), 'Original', 'not touched')]
    .concat(r.layers.map((l) => check(r.created.includes(l.sourceId) && l.fromSource !== l.sourceId, l.name, 'has its own comp')));
  return { checks, left, on: use.length ? `on ${many(use.length, 'layer')}` : 'on this comp', summary: `True Duplicate: ${many(r.created.length, 'separate comp')}${use.length ? '' : ` · now open: "${r.name}"`}` };
}, { ops: ['pro.duplicate', 'pro.sources'], permissions: ['modify.layers'], words: ['deep duplicate', 'copy comp', 'independent'] });

/* ---------- 6 ---------- */
async function matteType(host, ctx, l) {
  if (!/^(footage|comp)$/.test(l.kind || '') || l.masks || l.threeD) return ['alpha', 'its shape'];
  if (l.alpha === true && l.kind === 'footage' && l.still) return ['alpha', 'it has transparency'];
  const t = Math.min(Math.max(ctx.comp.time, l.in), l.out - ctx.comp.frameDuration), s = await host.call('pixels.sample', { compId: ctx.comp.id, layer: { layerId: l.id }, cols: 8, rows: 8, times: [t], postEffect: true });
  const cells = s.samples[0].cells;
  if (cells.some((c) => c[3] < 0.5)) return ['alpha', 'it has transparency'];
  const grey = cells.every((c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 0.08), y = cells.map((c) => (c[0] + c[1] + c[2]) / 3);
  return grey && Math.max(...y) - Math.min(...y) > 0.15 ? ['luma', 'it is black and white'] : ['alpha', 'its shape'];
}
const matte = pro('matte', 'Auto Matte', 'eye', 'The top layer becomes the matte of the others: Alpha when it has transparency, Luma when it is black and white.', 2, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx))), list = byIndex(r.layers), top = list[0];
  if (!PIC(top) || top.adjustment) fail(`"${top.name}" is on top and has no picture to be a matte`);
  const { use, left } = sort(list.slice(1), (l) => (!PIC(l) ? 'no picture' : l.matte ? 'it has its own matte' : top.matte === l.id ? 'it is the top layer’s matte' : ''));
  if (!use.length) fail(`Nothing to give the matte to${leftOut(left)}`);
  const [type, why] = await matteType(host, ctx, top), P = plan(host, 'MOE: Auto Matte');
  P.add('layers.setMatte', { compId: ctx.comp.id, items: use.map((l) => ({ layerId: l.id, matteId: top.id, type })) });
  P.add('pro.set', { compId: ctx.comp.id, layers: [{ layerId: top.id, enabled: false }] });
  await commit(P);
  const now = await read(host, ctx, ids(list));
  const checks = now.layers.map((l) => (l.id === top.id ? check(!l.enabled, `${l.name} · eye`, 'off') : use.some((u) => u.id === l.id) ? check(l.matte === top.id, l.name, `${type === 'luma' ? 'Luma' : 'Alpha'} matte: ${top.name}`) : null)).filter(Boolean);
  return { checks, left, on: `on ${many(use.length, 'layer')}`, summary: `"${top.name}" is the ${type === 'luma' ? 'Luma' : 'Alpha'} matte (${why})` };
}, { ops: ['pixels.sample', 'layers.setMatte', 'pro.set'], permissions: ['modify.layers'], words: ['track matte', 'alpha', 'luma', 'mask'] });

/* ---------- 7 ---------- */
const seq = pro('seq', 'Smart Sequence', 'stagger', 'One after the other, top to bottom, with a soft cross-fade that fits the shortest one.', 2, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx)), 'keys'), c = r.comp, { use, left } = sort(byIndex(r.layers), (l) => (l.type === 'camera' || l.type === 'light' ? 'not a picture' : ''));
  if (use.length < 2) fail('Select 2 or more layers', 'TOO_FEW');
  const S = M.sequence(use.map((l) => ({ in: l.in, out: l.out, fade: PIC(l) && !busy(l, OP) })), c.fd), P = plan(host, 'MOE: Smart Sequence');
  P.add('layers.setStartTimes', { compId: c.id, layers: use.map((l, i) => ({ layerId: l.id, startTime: l.start + S.items[i].move })) });
  const fades = use.map((l, i) => S.items[i].fade && { address: TF(l.id, OP), keys: [{ t: S.items[i].fade[0], v: l.opacity }, { t: S.items[i].fade[1], v: 0 }] }).filter(Boolean);
  if (fades.length) P.add('keys.write', { compId: c.id, items: fades });
  await commit(P);
  const now = await read(host, ctx, ids(use)), checks = use.map((l, i) => { const n = now.layers.find((x) => x.id === l.id); return check(near([n.in, n.out], [S.items[i].in, S.items[i].out], 0.001), l.name, `${sec(n.in)} → ${sec(n.out)}`); });
  if (fades.length) checks.push(check(P.results[1].items.every((x) => x.written.length === 2), 'Opacity', `${many(fades.length, 'cross-fade')} of ${sec(S.over)}`));
  const last = S.items[S.items.length - 1].out, own = use.slice(0, -1).filter((l) => PIC(l) && busy(l, OP)).length;
  return { checks, left, on: `on ${many(use.length, 'layer')}`, summary: `${many(use.length, 'layer')} in a row, ${sec(S.over)} overlap${own ? ` · your own Opacity left on ${own}` : ''}${last > c.duration + c.fd / 2 ? ` · it ends ${sec(last - c.duration)} after the comp: Fit Time` : ''}` };
}, { ops: ['layers.setStartTimes', 'keys.write'], words: ['sequence layers', 'slideshow', 'cross fade', 'stagger'] });

/* ---------- 8 ---------- */
const compCheck = pro('check', 'Comp Check', 'check', 'Looks through the comp and everything inside it for what goes wrong in the render: missing files and fonts, expression errors, a forgotten Solo or Guide, a picture enlarged too far. It changes nothing.', 0, async ({ ctx, host }) => {
  const r = await host.call('pro.check', { compId: ctx.comp.id }, { timeoutMs: 300000 }), n = r.items.length;
  return { checks: [check(true, 'Read only', 'nothing was changed')], items: r.items, comps: r.comps, truncated: r.truncated, on: n ? '' : `All clear in ${many(r.comps, 'comp')}`, summary: `${n ? many(n, 'thing') + ' to look at' : 'All clear'} · ${many(r.comps, 'comp')}, ${many(r.layers, 'layer')}${r.truncated ? ' (a part of it: it is very large)' : ''}` };
}, { ops: ['pro.check'], permissions: ['read'], words: ['missing footage', 'missing fonts', 'errors', 'preflight'] });
const goTo = pro('goTo', 'Go to Layer', 'eye', 'Opens the comp of something Comp Check found, with its layer selected.', 0, async ({ args, host }) => {
  const r = await host.call('pro.go', { compId: args.compId, layerId: args.layerId, time: args.time });
  return { checks: [check(true, r.layer, r.comp)], on: '', summary: `"${r.layer}" in "${r.comp}"` };
}, { ops: ['pro.go'], permissions: ['read'], params: { compId: { type: 'number', label: 'Comp', default: 0 }, layerId: { type: 'number', label: 'Layer', default: 0 }, time: { type: 'number', label: 'Time', default: 0 } } });

/* ---------- 9 ---------- */
const freeze = pro('freeze', 'Freeze Hold', 'snowflake', 'Stops on this frame for a second, then goes on from the same place: footage and keyframes. The layer gets longer, so its end is not lost.', 1, async ({ args, ctx, host }) => {
  const r = await read(host, ctx, args.push ? undefined : ids(layersOf(ctx)), 'keys'), c = r.comp, t = M.onFrame(c.time, c.fd), hold = Math.max(c.fd, M.onFrame(args.hold, c.fd)), sel = new Set(ids(layersOf(ctx))), jobs = [];
  const { use, left } = sort(r.layers.filter((l) => sel.has(l.id)), (l) => {
    if (!(t > l.in + c.fd / 2 && t < l.out - c.fd / 2)) return 'the playhead is not over it';
    const keys = l.props.filter((p) => p.keyable && p.numKeys > 1 && !p.expr).map((p) => ({ p, keys: M.freezeKeys(p.keys, t, hold, p.now, p.type) })).filter((x) => x.keys);
    const film = !l.remap && !timeable(l);
    if (!keys.length && !film) return l.stretch !== 100 && !l.still && l.kind ? 'it has a Time Stretch' : 'nothing moves after the playhead';
    jobs.push({ l, keys, film }); return '';
  });
  if (!use.length) fail(`Nothing to freeze${leftOut(left)}`, 'NOTHING');
  const watch = []; // the move before and after, read by After Effects itself
  jobs.forEach((j) => j.keys.slice(0, 12).forEach((k) => { if (!M.TIMED.test(k.p.type)) return; const ks = k.p.keys, a = ks[0].t, b = ks[ks.length - 1].t; [a + (t - a) * 0.5, t + (b - t) * 0.35, b].forEach((x) => watch.push({ j, address: k.p.address, x })); }));
  const before = watch.length ? await host.call('props.values', { compId: c.id, items: watch.map((w) => ({ address: w.address, time: w.x })) }) : { items: [] };
  const later = args.push ? sort(r.layers.filter((l) => !sel.has(l.id) && l.in >= t - c.fd / 2), (l) => (l.locked ? 'locked' : '')) : { use: [], left: [] };
  const P = plan(host, 'MOE: Freeze Hold');
  const items = jobs.reduce((a, j) => a.concat(j.keys.map((k) => ({ address: k.p.address, snapshot: k.keys }))), []);
  if (items.length) P.add('keys.rebuild', { compId: c.id, items, label: 'MOE: Freeze Hold' });
  P.add('pro.set', { compId: c.id, layers: use.map((l) => ({ layerId: l.id, out: l.out + hold })).concat(later.use.map((l) => ({ layerId: l.id, start: l.start + hold }))) });
  const film = jobs.filter((j) => j.film).map((j) => { const l = j.l, s = t - l.start, K = (x, v, it, ot) => ({ t: x, v, it, ot, ei: [{ speed: 1, influence: 100 / 3 }], eo: [{ speed: 1, influence: 100 / 3 }] });
    return { l, s, ref: P.add('pro.remap', { compId: c.id, layerId: l.id, out: l.out + hold, keys: [K(l.in, l.in - l.start, 'LINEAR', 'LINEAR'), K(t, s, 'LINEAR', 'HOLD'), K(t + hold, s, 'HOLD', 'LINEAR'), K(l.out + hold, l.out - l.start, 'LINEAR', 'LINEAR')] }) }; });
  await commit(P);
  const now = await read(host, ctx, ids(use)), checks = use.map((l) => check(near(now.layers.find((x) => x.id === l.id).out, l.out + hold, 0.001), `${l.name} · length`, `+${sec(hold)}`));
  const after = watch.length ? await host.call('props.values', { compId: c.id, items: watch.map((w) => ({ address: w.address, time: w.x > t ? w.x + hold : w.x })) }) : { items: [] };
  watch.forEach((w, i) => { const a = before.items[i].value, b = after.items[i].value, size = Math.max(1, ...[].concat(a).map(Math.abs)); if (!near(a, b, size * 0.006 + 0.15)) checks.push(check(false, `${w.j.l.name} · the move`, `it changed at ${sec(w.x)}`)); });
  if (film.length) {
    const v = await host.call('props.values', { compId: c.id, items: film.reduce((a, f) => a.concat([t, t + hold / 2, t + hold].map((x) => ({ address: { layerId: f.l.id, matchNames: [REMAP] }, time: x }))), []) });
    film.forEach((f, i) => checks.push(check(near(v.items.slice(3 * i, 3 * i + 3).map((x) => x.value), [f.s, f.s, f.s], 0.002), `${f.l.name} · frame`, `stands for ${sec(hold)}`)));
  }
  const end = Math.max(...use.map((l) => l.out)) + hold, live = use.some((l) => l.props.some((p) => p.expr));
  return { checks, left: left.concat(later.left), on: `on ${many(use.length, 'layer')}`, summary: `Holds for ${sec(hold)}, then goes on${later.use.length ? ` · ${many(later.use.length, 'later layer')} moved with it` : ''}${live ? ' · expressions keep running' : ''}${end > c.duration + c.fd / 2 && Math.max(...use.map((l) => l.out)) <= c.duration + c.fd / 2 ? ` · the last ${sec(end - c.duration)} are after the comp’s end: Fit Time` : ''}` };
}, { ops: ['keys.rebuild', 'pro.set', 'pro.remap', 'props.values'], words: ['freeze frame', 'hold', 'pause', 'stop'],
  params: { hold: { type: 'number', label: 'Hold', default: 1, min: 0.04, max: 60, step: 0.1, unit: 's' }, push: { type: 'boolean', label: 'Later layers move too', default: false } } });

/* ---------- 10 ---------- */
const loop = pro('loop', 'Seamless Loop', 'refresh', 'Closes the move on its first key and repeats it for ever. The Work Area becomes one turn, without the doubled frame.', 1, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx)), 'keys'), c = r.comp, left = [], jobs = [];
  r.layers.forEach((l) => l.props.forEach((p) => {
    if (p.numKeys < 2 && !p.expr) return;
    if (p.expr) { left.push(`${l.name} · ${p.name} (its own expression)`); return; }
    if (!p.keyable || !(M.TIMED.test(p.type) || p.type === 'COLOR')) { left.push(`${l.name} · ${p.name} (a path or a text)`); return; }
    jobs.push(Object.assign({ l, p }, M.closeLoop(p, c.fd)));
  }));
  if (!jobs.length) fail(`Nothing to loop: it needs two keyframes or more${leftOut(left)}`, 'NOTHING');
  const turn = M.together(jobs.map((j) => j.frames)), first = Math.max(...jobs.map((j) => j.first)), at = first * c.fd, long = turn * c.fd, fits = at + long <= c.duration + c.fd / 2;
  const P = plan(host, 'MOE: Seamless Loop'), shut = jobs.filter((j) => j.keys);
  if (shut.length) P.add('keys.rebuild', { compId: c.id, items: shut.map((j) => ({ address: j.p.address, snapshot: j.keys })), label: 'MOE: Seamless Loop' });
  P.add('expressions.set', { compId: c.id, targets: jobs.map((j) => ({ address: j.p.address, expression: M.LOOP })) });
  const short = r.layers.filter((l) => l.still !== false && !l.srcDuration && l.out < Math.min(at + long, c.duration) - c.fd / 2);
  P.add('pro.set', { compId: c.id, layers: short.map((l) => ({ layerId: l.id, out: Math.min(at + long, c.duration) })), comp: fits ? { workStart: at, workDuration: long } : {} });
  await commit(P);
  const ex = P.results[shut.length ? 1 : 0].targets, checks = ex.map((t) => check(!(t.after || {}).expressionError && !t.skipped, `${t.layerName} · ${t.name}`, (t.after || {}).expressionError || 'repeats'));
  if (fits) {
    const v = await host.call('props.values', { compId: c.id, items: jobs.reduce((a, j) => a.concat([{ address: j.p.address, time: at }, { address: j.p.address, time: at + long }]), []) });
    jobs.forEach((j, i) => { const a = v.items[2 * i].value, b = v.items[2 * i + 1].value; checks.push(check(near(a, b, 0.05) || (M.turned(j.p) && Math.abs((a - b) % 360) < 0.05), `${j.l.name} · ${j.p.name} · the join`, 'ends where it starts')); });
    checks.push(check(near([P.results[P.results.length - 1].comp.workStart, P.results[P.results.length - 1].comp.workDuration], [at, long], 0.001), 'Work Area', 'one turn'));
  }
  return { checks, left, on: `on ${many(jobs.length, 'propert').replace(/propert$/, 'property').replace(/properts$/, 'properties')}`, summary: fits ? `Loops every ${sec(long)}${long > 20 ? ' (long: the moves have different lengths)' : ''} · the Work Area is one turn` : `Loops · all of it together only every ${sec(long)}, longer than the comp, so the Work Area was left` };
}, { ops: ['keys.rebuild', 'expressions.set', 'pro.set', 'props.values'], permissions: ['modify.keyframes', 'modify.expressions', 'modify.layers'], words: ['loop', 'cycle', 'repeat', 'gif'] });

/* ---------- 11 ---------- */
const depth = pro('depth', 'Parallax 2.5D', 'layers', 'Spreads the layers in depth and gives you a camera that moves softly. The first frame does not change and the edges never show; the depth is one number.', 2, async ({ ctx, host }) => {
  const r = await read(host, ctx, undefined, 'keys'), c = r.comp, sel = new Set(ids(layersOf(ctx))), kids = new Set(r.layers.map((l) => l.parent).filter(Boolean));
  if (r.layers.some((l) => l.type === 'camera' && l.enabled)) fail('There is a camera here already: another one would change what it sees');
  if (r.layers.some((l) => l.name === M.PARALLAX)) fail(`"${M.PARALLAX}" is here already: change its ${M.DEPTH} number`);
  const { use, left } = sort(byIndex(r.layers.filter((l) => sel.has(l.id))), (l) => (!PIC(l) || l.adjustment ? 'not a picture' : l.threeD ? 'already 3D' : l.parent || kids.has(l.id) ? 'it is parented' : l.separated ? 'its Position is separated' : (prop(l, POS) || {}).expr || (prop(l, SCALE) || {}).expr ? 'its own expression' : ''));
  if (use.length < 2) fail(`Parallax needs two layers or more${leftOut(left)}`, 'TOO_FEW');
  const D = M.depths(use.map((l) => ({ fills: fills(l, c) }))), cam = M.cameraMove(c.width, c.height), t0 = c.workStart, t1 = M.onFrame(t0 + c.workDuration - c.fd, c.fd);
  const seen = use.filter((l) => l.in <= t0 && l.out > t0), size = (box) => box.layers.map((x) => x.box), ask = { compId: c.id, layers: seen.map((l) => ({ layerId: l.id, times: [t0] })) }, before = seen.length ? size(await host.call('pro.union', ask)) : [];
  const P = plan(host, 'MOE: Parallax 2.5D'), nul = P.add('layers.createNull', { compId: c.id, name: M.PARALLAX, position: [c.width / 2, c.height / 2], label: 14 });
  P.add('effects.ensure', { compId: c.id, layers: [{ layer: { layerId: nul.at('layerId') }, items: [{ key: M.DEPTH, matchName: 'ADBE Slider Control', params: [{ id: 'Slider', value: 100, names: ['Slider'] }] }] }] });
  P.add('pro.set', { compId: c.id, layers: use.map((l) => ({ layerId: l.id, threeD: true })) });
  P.add('expressions.set', { compId: c.id, targets: use.reduce((a, l, i) => a.concat([{ address: TF(l.id, POS), expression: M.depthCode(D[i], c.width, 'position') }, { address: TF(l.id, SCALE), expression: M.depthCode(D[i], c.width, 'scale') }]), []) });
  P.add('pro.camera', Object.assign({ compId: c.id, name: `${M.PARALLAX} Camera`, t0, t1 }, cam));
  if (seen.length) P.add('pro.union', ask); // inside the same step: a measurement of its own would take the first Ctrl+Z
  await commit(P);
  const checks = P.results[3].targets.map((t) => check(!(t.after || {}).expressionError && !t.skipped, `${t.layerName} · ${t.name}`, (t.after || {}).expressionError || 'follows the depth'));
  const after = seen.length ? size(P.results[P.results.length - 1]) : [];
  seen.forEach((l, i) => checks.push(check(before[i] && after[i] && near(before[i], after[i], 1), `${l.name} · first frame`, 'where it was, as big as it was')));
  return { checks, left, on: `on ${many(use.length, 'layer')}`, summary: `${many(use.length, 'layer')} in depth, a soft camera over the Work Area · ${M.DEPTH} is on "${M.PARALLAX}"` };
}, { ops: ['pro.union', 'layers.createNull', 'effects.ensure', 'pro.set', 'expressions.set', 'pro.camera'], permissions: ['modify.layers', 'modify.keyframes', 'modify.effects', 'modify.expressions'], words: ['3d', 'camera', 'parallax', 'depth'] });

/* ---------- 12 ---------- */
const cover = pro('cover', 'Fill Frame', 'resize', 'Fills the frame without stretching. A tall picture in a wide frame keeps its shape, with a blurred copy behind it.', 1, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx)), 'keys'), c = r.comp, W = c.width, H = c.height;
  const { use, left } = sort(r.layers, (l) => (!/^(footage|comp|solid)$/.test(l.kind || '') || !PIC(l) ? 'not a picture' : l.threeD ? '3D' : l.parent ? 'it is parented' : (prop(l, SCALE) || {}).expr ? 'its own expression on Scale' : ''));
  if (!use.length) fail(`Select a picture or a clip${leftOut(left)}`);
  const P = plan(host, 'MOE: Fill Frame'), values = [], keyed = [], want = [], tall = [];
  use.forEach((l) => {
    const f = M.cover({ w: l.w * l.par, h: l.h, rot: l.rotation }, W, H), two = f.other && !l.isMatte, to = two ? f.fit : f.fill, p = prop(l, SCALE), sign = [l.scale[0] < 0 ? -1 : 1, l.scale[1] < 0 ? -1 : 1];
    const a = l.rotation * Math.PI / 180, at = (s) => { const x = (l.anchor[0] - l.w / 2) * sign[0] * s / 100, y = (l.anchor[1] - l.h / 2) * sign[1] * s / 100; return [W / 2 + x * Math.cos(a) - y * Math.sin(a), H / 2 + x * Math.sin(a) + y * Math.cos(a)]; };
    if (p && p.numKeys) { // your keys keep their proportion: the smallest fills, or the largest fits
      const size = p.keys.map((k) => Math.min(Math.abs(k.v[0]), Math.abs(k.v[1]))), base = two ? Math.max(...size) : Math.min(...size);
      if (!base) { left.push(`${l.name} (a Scale key at 0)`); return; }
      const m = to / base, e = (x) => x.map((q) => ({ speed: q.speed * m, influence: q.influence }));
      keyed.push({ address: p.address, snapshot: p.keys.map((k) => Object.assign({}, k, { v: k.v.map((x, i) => (i < 2 ? x * m : x)), ei: e(k.ei), eo: e(k.eo) })) });
    } else values.push({ address: TF(l.id, SCALE), value: [sign[0] * to, sign[1] * to] });
    if (!busy(l, POS) && !l.separated) values.push({ address: TF(l.id, POS), value: at(to) });
    want.push({ l, to });
    if (two) tall.push({ l, scale: [sign[0] * f.fill * 1.04, sign[1] * f.fill * 1.04], position: at(f.fill * 1.04) });
  });
  if (!want.length) fail(`Nothing to fill${leftOut(left)}`);
  tall.forEach((x) => {
    const d = P.add('pro.copyBehind', { compId: c.id, layerId: x.l.id, name: `MOE Fill · ${x.l.name}`, scale: x.scale, position: x.position });
    // the blur is counted in the layer's own pixels, so a small picture is not blurred away and a large one not too little
    P.add('effects.ensure', { compId: c.id, layers: [{ layer: { layerId: d.at('layerId') }, items: [{ key: 'MOE Blur', matchName: 'ADBE Gaussian Blur 2', params: [{ id: 'Blurriness', value: Math.round(Math.max(W, H) * 3 / Math.abs(x.scale[0]) * 1.2), names: ['Blurriness'] }, { id: 'Repeat Edge Pixels', value: 1, names: ['Repeat Edge Pixels'] }] }] }] });
  });
  if (keyed.length) P.add('keys.rebuild', { compId: c.id, items: keyed, label: 'MOE: Fill Frame' });
  if (values.length) P.add('props.setValues', { compId: c.id, items: values });
  await commit(P);
  const now = await read(host, ctx, ids(want.map((x) => x.l)), 'keys'), checks = want.map((x) => {
    const l = now.layers.find((q) => q.id === x.l.id), p = prop(l, SCALE), v = p && p.numKeys ? p.keys.map((k) => Math.min(Math.abs(k.v[0]), Math.abs(k.v[1]))) : [Math.abs(l.scale[0])], two = tall.some((q) => q.l.id === x.l.id);
    return check(near(two ? Math.max(...v) : Math.min(...v), x.to, 0.05), x.l.name, `${Math.round(x.to)}%`);
  });
  tall.forEach((x, i) => checks.push(check(P.results[2 * i].name.indexOf('MOE Fill') === 0, `${x.l.name} · behind it`, 'a blurred copy fills the rest')));
  const soft = want.filter((x) => x.to > 130 && x.l.kind !== 'solid').length;
  return { checks, left, on: `on ${many(want.length, 'layer')}`, summary: `Fills the frame: ${many(want.length, 'layer')}${tall.length ? ` · ${tall.length} with a blurred copy behind` : ''}${soft ? ` · ${soft} enlarged past 130%, may look soft` : ''}` };
}, { ops: ['pro.copyBehind', 'effects.ensure', 'keys.rebuild', 'props.setValues'], permissions: ['modify.layers', 'modify.keyframes', 'modify.effects'], words: ['fit to comp', 'scale to fill', 'cover', 'vertical', 'blur background'] });

/* ---------- 13 ---------- */
const LABELS = [1, 9, 11, 8, 2, 14, 5, 13];
const scenes = pro('scenes', 'Scene Split', 'scissors', 'Finds the cuts in a finished video with After Effects’ own Scene Edit Detection, and gives you one layer per shot.', 1, async ({ ctx, host }) => {
  const r = await read(host, ctx, ids(layersOf(ctx))), c = r.comp;
  if (r.layers.length > 1) fail('Select one video at a time');
  const l = r.layers[0], no = l.remap ? 'it is time remapped' : l.kind !== 'footage' || l.still || !l.hasVideo ? 'it is not a video' : l.isMatte ? 'it is a matte' : '';
  if (no) fail(`"${l.name}" cannot be split: ${no}`);
  const cuts = M.cuts((await host.call('pro.scenes', { compId: c.id, layerId: l.id }, { timeoutMs: 1800000 })).times, l.in, l.out, c.fd);
  if (!cuts.length) fail('After Effects found no cuts in this video', 'NOTHING');
  if (cuts.length > 300) fail(`${cuts.length} cuts are too many layers. Trim the video and take a part of it`, 'TOO_MANY');
  const s = await host.call('pro.split', { compId: c.id, layerId: l.id, cuts, labels: LABELS }, { timeoutMs: 300000 }), a = [l.in].concat(cuts), b = cuts.concat(l.out);
  return { checks: s.layers.map((x, i) => check(near([x.in, x.out], [a[i], b[i]], 0.001), x.name, `${sec(x.in)} → ${sec(x.out)}`)), on: 'on 1 layer', summary: `${many(s.layers.length, 'shot')}: Shot 01 to Shot ${String(s.layers.length).padStart(2, '0')}` };
}, { ops: ['pro.scenes', 'pro.split'], permissions: ['modify.layers'], words: ['scene edit detection', 'cut', 'split', 'shots'] });

/* ---------- 14 ---------- */
const colour = pro('colour', 'Colour Link', 'palette', 'Collects the colours of the selected shapes and solids on one Null. Change a colour there and everything that has it changes.', 1, async ({ ctx, host }) => {
  const got = await host.call('pro.colours', { compId: ctx.comp.id, layerIds: ids(layersOf(ctx)) }), use = got.items.filter((x) => !x.busy), kept = got.items.length - use.length;
  if (!use.length) fail(kept ? 'These colours have keyframes or expressions of their own' : 'Select shapes or solids', 'NOTHING');
  const G = M.groupColours(use), taken = new Set((ctx.compLayers || []).map((l) => l.name)); let name = 'MOE Colours', n = 2; while (taken.has(name)) name = `MOE Colours ${n++}`;
  const P = plan(host, 'MOE: Colour Link'), cid = ctx.comp.id, nul = P.add('layers.createNull', { compId: cid, name, position: [ctx.comp.width / 2, ctx.comp.height / 2], label: 14 });
  P.add('effects.ensure', { compId: cid, layers: [{ layer: { layerId: nul.at('layerId') }, items: G.groups.map((g, i) => ({ key: `Colour ${i + 1}`, matchName: 'ADBE Color Control', params: [{ id: 'Color', value: g.rgb.concat(1), names: ['Color'], nth: { type: 'COLOR', n: 1 } }] })) }] });
  const code = (i) => `// MOE Colour Link\nthisComp.layer("${name}").effect("Colour ${i + 1}")(1);`, targets = [], solids = [];
  G.groups.forEach((g, i) => g.items.forEach((x) => { if (x.solid) solids.push({ x, i, rgb: g.rgb }); else targets.push({ address: x.address, expression: code(i) }); }));
  if (solids.length) {
    const f = P.add('effects.ensure', { compId: cid, layers: solids.map((s) => ({ layer: { layerId: s.x.layerId }, items: [{ key: 'MOE Colour Link', matchName: 'ADBE Fill', params: [{ id: 'Color', value: s.rgb.concat(1), names: ['Color', 'Colour'], nth: { type: 'COLOR', n: 1 } }] }] })) });
    solids.forEach((s, i) => targets.push({ address: { layerId: s.x.layerId, matchNames: ['ADBE Effect Parade', 'name:MOE Colour Link', f.at(`layers.${i}.items.0.params.0.matchName`)] }, expression: code(s.i) }));
  }
  P.add('expressions.set', { compId: cid, targets });
  await commit(P);
  const set = P.results[P.results.length - 1].targets, v = await host.call('props.values', { compId: cid, items: set.map((t) => ({ address: t.address })) });
  const rgbOf = [].concat(...G.groups.map((g) => g.items.filter((x) => !x.solid).map(() => g.rgb)), solids.map((s) => s.rgb));
  const checks = set.map((t, i) => check(!(t.after || {}).expressionError && v.items[i].value && near(v.items[i].value.slice(0, 3), rgbOf[i], 0.01), `${t.layerName} · ${t.name}`, (t.after || {}).expressionError || 'linked'));
  return { checks, left: [], on: `on ${many(set.length, 'colour')}`, summary: `${many(set.length, 'colour')} linked to ${G.groups.length} on "${name}"${G.left ? ` · ${G.left} more left: six colours at most` : ''}${kept ? ` · ${kept} with keyframes left as they are` : ''}` };
}, { ops: ['pro.colours', 'layers.createNull', 'effects.ensure', 'expressions.set', 'props.values'], permissions: ['modify.layers', 'modify.effects', 'modify.expressions'], words: ['color', 'palette', 'link colours', 'global colour'] });

/* ---------- 15 ---------- */
const facts = (r) => r.layers.map((l) => { const p = prop(l, OP); return Object.assign({}, l, { fills: !!fills(l, r.comp), opacity: p && { keys: p.keys, expr: !!p.expr } }); });
const time = pro('time', 'Fit Time', 'trim', 'Ends the comp with the last thing you see. Backgrounds come along.', 0, async ({ args, ctx, host }) => {
  const r = await read(host, ctx, undefined, 'keys'), c = r.comp, f = M.fitTime(facts(r), c.duration, c.width, c.height, c.fd);
  if (!f) fail('Nothing to see that ends: only backgrounds here', 'NOTHING');
  const end = Math.max(f.end, c.fd); if (Math.abs(end - c.duration) < c.fd / 2) fail('The comp already ends with its content', 'NOTHING');
  if (c.usedIn.length && !args.anyway) fail(`This comp is inside "${c.usedIn[0]}"${c.usedIn.length > 1 ? ` and ${c.usedIn.length - 1} more` : ''}. Press it again to change it anyway`, 'ASK');
  const back = sort(f.back, (l) => (l.locked ? 'locked' : '')), whole = c.workStart < c.fd / 2 && c.workDuration > c.duration - c.fd, P = plan(host, 'MOE: Fit Time');
  const move = back.use.filter((l) => l.out > end + c.fd / 2 || l.out < end - c.fd / 2);
  P.add('pro.set', { compId: c.id, comp: Object.assign({ duration: end }, whole ? { workStart: 0, workDuration: end } : {}), layers: move.map((l) => ({ layerId: l.id, out: end })) });
  await commit(P);
  const n = await read(host, ctx, move.length ? ids(move) : [r.layers[0].id]), checks = [check(near(n.comp.duration, end, 0.001), 'Comp', `${sec(c.duration)} → ${sec(n.comp.duration)}`)];
  const short = []; move.forEach((l) => { const x = n.layers.find((q) => q.id === l.id); if (near(x.out, end, 0.001)) checks.push(check(true, l.name, 'comes along')); else if (l.srcDuration && !l.still) short.push(`${l.name} (its footage ends)`); else checks.push(check(false, l.name, `it ends at ${sec(x.out)}`)); });
  return { checks, left: back.left.concat(short), on: 'on this comp', summary: `The comp is ${sec(end)} now, to the end of "${f.by.name}"${move.length - short.length ? ` · ${many(move.length - short.length, 'background')} with it` : ''}` };
}, { ops: ['pro.set'], permissions: ['modify.layers'], words: ['trim comp', 'duration', 'comp length'], params: { anyway: { type: 'boolean', label: 'Also when it is inside another comp', default: false } } });

/* ---------- 16 ---------- */
const render = pro('render', 'Render Ready', 'play', 'The Work Area on the content, into the Render Queue with your own template and the next version number. You start the render.', 0, async ({ ctx, host }) => {
  const r = await read(host, ctx, undefined, 'keys'), c = r.comp, f = M.fitTime(facts(r), c.duration, c.width, c.height, c.fd);
  const a = f ? Math.min(f.start, c.duration - c.fd) : 0, b = f ? Math.max(a + c.fd, Math.min(f.end, c.duration)) : c.duration;
  const q = await host.call('pro.render', { compId: c.id, base: M.baseName(c.project, c.name), workStart: a, workDuration: b - a });
  return { checks: [check(near([q.start, q.duration], [a, b - a], 0.001), 'Time', `${sec(a)} → ${sec(b)}`), check(/_v\d{2,}/.test(q.name), 'File', q.name)], on: '', keep: true, summary: `In the Render Queue: ${q.name} · ${sec(b - a)}. Press Render when you are ready` };
}, { ops: ['pro.render'], permissions: ['modify.layers'], words: ['render queue', 'export', 'version'] });

module.exports = { silky, push, ramp, tight, dup, matte, seq, check: compCheck, freeze, loop, depth, cover, scenes, colour, time, render, goTo };
