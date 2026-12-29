'use strict';
const S = require('../compositing/shared'); // v0.58: MOE Blur (effects.ensure / restore)
const { plan: PLAN1 } = require('../../core/host/plan'); // v0.94 one Ctrl+Z per run
/**
 * Quick Bar actions (RKBar-style one-click helpers). Each is a normal registered tool
 * (validated, permission-checked, verified by read-back, restorable), so the Quick Bar,
 * the command palette, recipes and the Copilot all use the same code.
 */
const { EASES } = require('../zoom/math');
// v0.47 (REAL_PREVIEWS.md): the keys Quick Animate and Trim Paths write come from one pure plan — the tile previews draw the same keys
const PLAN = require('./animatePlan');
const FG = require('../../core/framegrid'); // v0.61: keys on the comp's frame grid

const ADDR = (id, mn) => ({ layerId: id, matchNames: ['ADBE Transform Group', mn] });
const visual = (ctx) => (ctx.layers || []).filter((l) => !['camera', 'light'].includes(l.type));
const EASE_OPTIONS = [...Object.entries(EASES).map(([value, e]) => ({ value, label: e.label })), { value: 'linear', label: 'Linear' }];
const easePair = PLAN.easePair;
const keyRestore = (items) => items.map((it) => ({ address: it.address, times: it.written.map((w) => w.t), restore: it.replaced }));

/* ---------------- project ---------------- */

const reveal = {
  id: 'quick.reveal', version: '1.0.0', category: 'tools', group: 'Quick · Project', name: 'Reveal in Project / Folder',
  description: 'Reveal the selected layer’s source (or this comp) in the Project panel, open its folder on disk, or open a pre-comp.',
  keywords: ['reveal', 'project', 'folder', 'explorer', 'finder', 'source', 'open precomp'], icon: 'folder',
  params: { mode: { type: 'enum', label: 'Reveal', default: 'project', options: [{ value: 'project', label: 'In Project' }, { value: 'folder', label: 'Folder' }, { value: 'open', label: 'Open pre-comp' }] } },
  requires: { comp: true }, permissions: ['read'], recovery: 'none', ai: { callable: true, hint: 'Reveal source in project, open containing folder, or open a pre-comp.' },
  uses: { hostOps: ['project.reveal'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Reveal' },
  prepare(args, ctx) {
    const L = (ctx.layers || [])[0] || null;
    if (args.mode === 'open' && !L) return { ok: false, error: 'Select a pre-comp layer' };
    return { ok: true, layer: L, preview: { summary: args.mode === 'folder' ? `Open the folder of ${L ? L.name : 'the project'}` : args.mode === 'open' ? `Open ${L.name}` : `Reveal ${L ? L.name : ctx.comp.name} in the Project panel`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) { return host.call('project.reveal', { compId: ctx.comp.id, layerId: prepared.layer ? prepared.layer.id : null, mode: args.mode }); },
  verify({ result }) { return { ok: true, checks: [{ ok: true, label: 'Reveal', detail: result.folder || result.opened || result.item }] }; },
  summarize(result) { return result.folder ? `Opened ${result.folder}` : result.opened ? `Opened ${result.opened}` : `Revealed ${result.item}`; }
};

const purge = {
  id: 'quick.purge', version: '1.0.0', category: 'tools', group: 'Quick · Project', name: 'Purge Cache',
  description: 'Free memory: purge the image cache (keeps Undo), or everything including the Undo history.',
  keywords: ['purge', 'cache', 'memory', 'ram', 'clean'], icon: 'purge',
  params: { target: { type: 'enum', label: 'Purge', default: 'image', options: [{ value: 'image', label: 'Image cache' }, { value: 'all', label: 'All (incl. Undo)' }] } },
  requires: {}, permissions: ['read'], destructive: true, recovery: 'none', ai: null,
  uses: { hostOps: ['app.purge'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Purge' },
  prepare(args) { return { ok: true, preview: { summary: args.target === 'all' ? 'Purge all caches — Undo history is cleared' : 'Purge image cache (Undo kept)', items: [] } }; },
  async execute({ args, host }) { return host.call('app.purge', { target: args.target }); },
  verify({ result }) { return { ok: true, checks: [{ ok: true, label: 'Purge', detail: `${result.purged} cache purged` }] }; },
  summarize(result) { return `Purged ${result.purged} cache`; }
};

const duplicate = {
  id: 'quick.duplicateComp', version: '1.0.0', category: 'tools', group: 'Quick · Project', name: 'Duplicate Comp (deep)',
  description: 'Duplicate the active comp and every pre-comp inside it, so the copy is fully independent.',
  keywords: ['duplicate', 'comp', 'deep', 'independent', 'copy', 'version'], icon: 'copy',
  params: { suffix: { type: 'string', label: 'Suffix', default: ' v2', maxLength: 40 } },
  requires: { comp: true }, permissions: ['modify.layers'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Make an independent copy of the comp including nested pre-comps.' },
  uses: { hostOps: ['comps.deepDuplicate', 'comps.remove'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Duplicate' },
  prepare(args, ctx) { return { ok: true, preview: { summary: `Duplicate ${ctx.comp.name} and its pre-comps`, items: [] } }; },
  async execute({ args, ctx, host }) { return host.call('comps.deepDuplicate', { compId: ctx.comp.id, suffix: args.suffix || ' copy' }); },
  verify({ result }) { return { ok: result.created.length >= 1, checks: [{ ok: true, label: result.name, detail: `${result.created.length} comp(s) created` }] }; },
  checkpoint({ result }) { return { created: result.created }; },
  async restore({ data, host }) { return host.call('comps.remove', { ids: data.created }); },
  summarize(result) { return `${result.name} (${result.created.length} comp(s))`; }
};

/* ---------------- layer ---------------- */

const flip = {
  id: 'quick.flip', version: '1.0.0', category: 'tools', group: 'Quick · Layer', name: 'Flip',
  description: 'Flip selected layers horizontally or vertically (negates Scale on every keyframe, around the anchor point).',
  keywords: ['flip', 'mirror', 'horizontal', 'vertical'], icon: 'flipH',
  params: { axis: { type: 'enum', label: 'Axis', default: 'h', options: [{ value: 'h', label: 'Horizontal' }, { value: 'v', label: 'Vertical' }] } },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.keyframes', 'modify.layers'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Mirror selected layers horizontally or vertically.' },
  uses: { hostOps: ['layers.flip'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Flip' },
  prepare(args, ctx) { const l = visual(ctx); return l.length ? { ok: true, layers: l, preview: { summary: `Flip ${args.axis === 'v' ? 'vertical' : 'horizontal'} · ${l.length} layer(s)`, items: [] } } : { ok: false, error: 'Select layers' }; },
  async execute({ args, ctx, prepared, host }) { return host.call('layers.flip', { compId: ctx.comp.id, layerIds: prepared.layers.map((l) => l.id), axis: args.axis }); },
  verify({ result }) { const c = result.layers.map((l) => ({ ok: !l.skipped, label: l.name, detail: l.skipped ? `skipped: ${l.skipped.toLowerCase()}` : `scale ${l.scale.map((v) => Math.round(v)).join(', ')}` })); return { ok: c.some((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx, args }) { return { compId: ctx.comp.id, layerIds: result.layers.filter((l) => !l.skipped).map((l) => l.layerId), axis: result.axis || (args && args.axis) }; },
  async restore({ data, host }) { return host.call('layers.flip', { compId: data.compId, layerIds: data.layerIds, axis: data.axis }); },
  summarize(result) { return `Flipped ${result.layers.filter((l) => !l.skipped).length} layer(s)`; }
};
// The checkpoint needs the axis; keep it on the result.
const flipExec = flip.execute;
flip.execute = async (o) => Object.assign(await flipExec(o), { axis: o.args.axis });

// v1.17 Smart Null (docs/features/SMART_NULL.md — the owner): the plan is features/quick/nullPlan.js (pure, tested);
// this tool measures, reads, then writes ONE host call (one Ctrl+Z).
const NP = require('./nullPlan');
const POS = ['ADBE Transform Group', 'ADBE Position'];
const parentNull = {
  id: 'quick.parentToNull', version: '2.0.0', category: 'tools', group: 'Quick · Layer', name: 'Parent to Null',
  description: 'A controller null for the selection: only the top of each hierarchy goes under it, it joins the parent the layers share, 3D when they are, and nothing moves.',
  keywords: ['parent', 'null', 'controller', 'group', 'rig', 'smart null'], icon: 'parentNull',
  params: {
    name: { type: 'string', label: 'Name', default: 'Control', maxLength: 60 },
    at: { type: 'enum', label: 'Place', default: 'centre', options: NP.AT },
    keepLinks: { type: 'boolean', label: 'Keep links', default: false, hint: 'Leave out layers whose own parent the null would replace' }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.layers'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Group selected layers under a new controller null (keeps hierarchies).' },
  uses: { hostOps: ['layers.bounds', 'props.values', 'layers.parentToNull', 'layers.unparentFromNull'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Parent' },
  prepare(args, ctx) {
    const s = NP.structure(ctx, { keepLinks: args.keepLinks });
    if (!s.roots.length) return { ok: false, error: (ctx.layers || []).length ? 'Every selected layer would keep a link it has — turn off Keep links' : 'Select layers' };
    const items = [];
    if (s.parentName) items.push(`the null goes under ${s.parentName}, which they share`);
    if (s.kept.length) items.push(`keeps ${s.kept.slice(0, 3).map((k) => `${k.name} → ${k.under}`).join(', ')}${s.kept.length > 3 ? ` +${s.kept.length - 3}` : ''}`);
    if (s.left.length) items.push(`leaves out ${s.left.map((k) => k.name).join(', ')} (Keep links)`);
    if (s.threeD) items.push('3D null (a 3D layer is in it)');
    return { ok: true, layers: s.roots, structure: s, preview: { summary: `Null "${args.name || 'Control'}" for ${s.roots.length} layer(s)`, items } };
  },
  explain(args, ctx, p) { return p && p.structure ? { warnings: NP.warnings(p.structure, []) } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const s = prepared.structure;
    const ids = s.roots.map((r) => r.id);
    const vis = s.roots.filter((r) => !['camera', 'light'].includes(r.type)).map((r) => r.id);
    const read = await host.call('props.values', { compId: ctx.comp.id, withExpression: true, items: ids.map((id) => ({ address: { layerId: id, matchNames: POS } })) });
    const positions = new Map(), exprs = [];
    read.items.forEach((it, i) => {
      positions.set(ids[i], it.value);
      if (it.expression) exprs.push({ name: s.roots[i].name, code: it.expression });
    });
    const boxes = new Map();
    if (args.at !== 'comp' && vis.length) {
      const b = await host.call('layers.bounds', { compId: ctx.comp.id, layerIds: vis, times: [ctx.comp.time] });
      (b.layers || []).forEach((x) => boxes.set(x.layerId, (x.boxes || [])[0] || null));
    }
    const pl = NP.place(s, { boxes, positions, comp: ctx.comp }, args.at);
    const name = NP.uniqueName(args.name, (ctx.compLayers || []).map((l) => l.name));
    const r = await host.call('layers.parentToNull', { compId: ctx.comp.id, layerIds: ids, name, position: pl.position, threeD: s.threeD, parentId: s.parentId, space: pl.space, aboveId: NP.above(s, ctx) });
    return Object.assign(r, { how: pl.how, kept: s.kept, relinked: s.relinked, left: s.left, parentName: s.parentName, warnings: NP.warnings(Object.assign({}, s, { relinked: [] }), exprs) });
  },
  verify({ result, prepared }) {
    const s = prepared.structure;
    const checks = [
      { ok: result.allUnder, label: result.name, detail: `${result.layers.length} layer(s) under it (read back)` },
      { ok: (result.parentId == null ? null : result.parentId) === (s.parentId == null ? null : s.parentId), label: 'Shared parent', detail: s.parentName ? `under ${s.parentName}` : 'none (comp)' },
      { ok: result.threeD === s.threeD, label: '3D', detail: result.threeD ? 'yes' : 'no' }
    ];
    return { ok: checks.every((c) => c.ok), checks };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, nullId: result.nullId, layers: result.layers }; },
  async restore({ data, host }) { return host.call('layers.unparentFromNull', data); },
  summarize(result) {
    const extra = [result.parentName ? `under ${result.parentName}` : '', result.kept.length ? `kept ${result.kept.length} link(s)` : '', result.how].filter(Boolean).join(' · ');
    return `${result.name} controls ${result.layers.length} layer(s)${extra ? ` — ${extra}` : ''}${result.warnings.length ? ` · ${result.warnings.join(' · ')}` : ''}`;
  }
};

// v1.18 Release Null (docs/features/SMART_NULL.md): the opposite of Parent to Null — read, plan (nullPlan.releasePlan),
// then one write call (one Ctrl+Z). Ctrl+Z is its way back: re-making a deleted null exactly is not something to fake.
const releaseNull = {
  id: 'quick.releaseNull', version: '1.0.0', category: 'tools', group: 'Quick · Layer', name: 'Release Null',
  description: 'Undo a controller: its children go back to the parent above it without moving, and the null is removed when nothing else uses it.',
  keywords: ['release', 'unparent', 'remove null', 'ungroup', 'dissolve', 'null'], icon: 'unlink',
  params: { evenIfAnimated: { type: 'boolean', label: 'Release anyway', default: false, hint: 'Also when the null is animated — its children stop following that motion' } },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.layers'], recovery: 'undo', ai: { callable: true, hint: 'Remove a controller null and keep its children where they are.' },
  uses: { hostOps: ['layers.nullUsage', 'layers.releaseNull'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Release' },
  prepare(args, ctx) {
    const r = NP.releaseStructure(ctx);
    if (!r.released.length) return { ok: false, error: 'Select a null (or any layer) that has children' };
    const items = r.moves.slice(0, 4).map((m) => `${m.name} → ${m.to || 'the comp'}`);
    if (r.moves.length > 4) items.push(`+${r.moves.length - 4} more`);
    return { ok: true, structure: r, preview: { summary: `Release ${r.released.map((l) => l.name).join(', ')} (${r.moves.length} child layer${r.moves.length === 1 ? '' : 's'})`, items } };
  },
  async execute({ args, ctx, prepared, host }) {
    const u = await host.call('layers.nullUsage', { compId: ctx.comp.id, layerIds: prepared.structure.released.map((l) => l.id) });
    const p = NP.releasePlan(u.layers, { evenIfAnimated: args.evenIfAnimated });
    if (!p.ok) throw Object.assign(new Error(p.error), { code: 'REFUSED' });
    const r = await host.call('layers.releaseNull', { compId: ctx.comp.id, moves: p.moves.map((m) => ({ layerId: m.layerId, parentId: m.parentId })), remove: p.remove });
    return Object.assign(r, { plan: p });
  },
  verify({ result }) {
    const want = new Map(result.plan.moves.map((m) => [m.layerId, m.parentId == null ? null : m.parentId]));
    const checks = result.layers.map((l) => ({ ok: l.after === want.get(l.layerId), label: l.name, detail: 'parent read back' }));
    checks.push({ ok: result.removed.length === result.plan.remove.length, label: 'Removed', detail: result.removed.join(', ') || 'none' });
    return { ok: checks.every((c) => c.ok), checks };
  },
  summarize(result) {
    const kept = result.plan.kept.map((k) => `kept ${k.name}: ${k.why}`);
    return [`Released ${result.layers.length} layer(s)`, result.removed.length ? `removed ${result.removed.join(', ')}` : '', ...kept].filter(Boolean).join(' · ');
  }
};

// v1.18 Follow Position Only (docs/features/SMART_NULL.md): a // MOE Follow Position expression + one MOE Follow slider
// per follower, one plan (one Ctrl+Z); the expression IS followPlan.SRC (tested against followPlan.at).
const FP = require('./followPlan');
const followPosition = {
  id: 'quick.followPosition', version: '1.0.0', category: 'tools', group: 'Quick · Layer', name: 'Follow Position',
  description: 'The other selected layers follow the first one\'s move — not its scale or rotation. Live, with a lag and an amount you can key to let go.',
  keywords: ['follow', 'position only', 'parent position', 'stick', 'attach', 'track', 'lag', 'null'], icon: 'followPos',
  params: {
    amount: { type: 'number', label: 'Amount', min: 0, max: 100, step: 1, default: 100, unit: '%', description: 'The MOE Follow slider — key it to 0 to let go' },
    lag: { type: 'integer', label: 'Lag', min: 0, max: 60, default: 0, unit: 'frames' },
    axes: { type: 'enum', label: 'Axes', default: 'all', options: FP.AXES }
  },
  requires: { comp: true, minLayers: 2 }, permissions: ['modify.effects', 'modify.expressions'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Make layers follow the first selected layer\'s position only.' },
  uses: { hostOps: ['props.values', 'effects.ensure', 'expressions.set'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Follow' },
  prepare(args, ctx) {
    const s = FP.structure(ctx);
    if (s.error) return { ok: false, error: s.error };
    const items = [`leader: ${s.leader.name} (the first selected)`];
    if (args.lag) items.push(`${args.lag} frame${args.lag === 1 ? '' : 's'} behind`);
    if (s.skipped.length) items.push(`leaves out ${s.skipped.map((l) => l.name).join(', ')} (already parented to it)`);
    return { ok: true, layers: s.followers, structure: s, preview: { summary: `${s.followers.map((l) => l.name).join(', ')} follow${s.followers.length === 1 ? 's' : ''} ${s.leader.name}'s position`, items } };
  },
  async execute({ args, ctx, prepared, host }) {
    const s = prepared.structure;
    const POSA = (id) => ({ layerId: id, matchNames: ['ADBE Transform Group', 'ADBE Position'] });
    const read = await host.call('props.values', { compId: ctx.comp.id, withExpression: true, items: [s.leader].concat(s.followers).map((l) => ({ address: POSA(l.id) })) });
    const [lead, ...mine] = read.items;
    const names = new Set(s.followers.map((l) => l.name));
    if (FP.isMine(lead.expression) && names.has(FP.leaderOf(lead.expression))) throw Object.assign(new Error(`${s.leader.name} already follows ${FP.leaderOf(lead.expression)} — they would follow each other`), { code: 'REFUSED' });
    const theirs = s.followers.filter((l, i) => mine[i].expression && !FP.isMine(mine[i].expression));
    const sepd = s.followers.filter((l, i) => mine[i].separated);
    // v1.22: a follower that cannot follow is left out and named; the others follow
    const noFx = s.followers.filter((l) => l.type === 'camera' || l.type === 'light');
    const use = s.followers.filter((l) => !theirs.includes(l) && !sepd.includes(l) && !noFx.includes(l));
    const left = s.followers.filter((l) => !use.includes(l)).map((l) => `${l.name} (${theirs.includes(l) ? 'your own expression, kept' : sepd.includes(l) ? 'Position is separated into X / Y' : `a ${l.type} cannot hold the MOE Follow slider`})`);
    if (!use.length && noFx.length === s.followers.length) throw Object.assign(new Error(`Nothing can follow: ${left.join(', ')}`), { code: 'REFUSED' });
    if (!use.length && theirs.length) throw Object.assign(new Error(`${theirs.map((l) => l.name).join(', ')}: Position has your own expression — MOE does not replace it`), { code: 'REFUSED' });
    if (!use.length) throw Object.assign(new Error(`${sepd.map((l) => l.name).join(', ')}: Position is separated into X / Y — join the dimensions first`), { code: 'REFUSED' });
    const fd = ctx.comp.frameDuration || 1 / (ctx.comp.frameRate || 25);
    const o = { leader: s.leader.name, t0: FG.snap(ctx.comp.time, fd), lag: args.lag * fd, axes: args.axes, point: s.point };
    const P = PLAN1(host, 'MOE: Follow Position');
    const fxRef = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Follow Position', layers: use.map((l) => ({ layer: { layerId: l.id }, items: [{ key: FP.SLIDER, matchName: 'ADBE Slider Control', before: [], params: [{ id: 'Slider', value: args.amount, names: ['Slider'] }] }] })) });
    const setRef = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Follow Position', revertOnError: true, targets: use.map((l) => ({ address: POSA(l.id), expression: FP.SRC(o), enabled: true })) });
    await P.commit();
    return { fx: fxRef.value(), set: setRef.value(), leader: s.leader.name, o, left };
  },
  verify({ result }) { const c = result.set.targets.map((t) => ({ ok: !t.skipped && !t.reverted && !(t.after && t.after.expressionError), label: `${t.layerName || 'Layer'} › Position`, detail: t.skipped || (t.after && t.after.expressionError) || `follows ${result.leader}` })); for (const x of result.left || []) c.push({ ok: true, label: 'Left alone', detail: x }); return { ok: c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { const S = require('../compositing/shared'); return { compId: ctx.comp.id, fx: S.effectsCheckpoint(result.fx, ctx), expressions: result.set.targets.filter((t) => !t.skipped).map((t) => ({ address: t.address, expression: t.before.expression, enabled: t.before.expressionEnabled })) }; },
  async restore({ data, host }) {
    const P = PLAN1(host, 'MOE: Restore Follow');
    P.add('expressions.set', { compId: data.compId, label: 'MOE: Restore', revertOnError: false, targets: data.expressions });
    P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `${result.set.targets.length} layer(s) follow ${result.leader}'s position${result.o.lag ? ` · lag ${Math.round(result.o.lag * 1000) / 1000}s` : ''} · MOE Follow slider = amount${(result.left || []).length ? ` · left alone: ${result.left.join(', ')}` : ''}`; }
};

const precompose = {
  id: 'quick.precompose', version: '1.0.0', category: 'tools', group: 'Quick · Layer', name: 'Pre-compose',
  description: 'Pre-compose the selected layers (moving all attributes) under a name you choose.',
  keywords: ['precompose', 'pre-compose', 'nest', 'group'], icon: 'precomp',
  params: { name: { type: 'string', label: 'Name', default: 'Pre-comp', maxLength: 120 }, moveAll: { type: 'boolean', label: 'Move all attributes', default: true } },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.layers'], recovery: 'undo', ai: { callable: true, hint: 'Pre-compose selected layers.' },
  uses: { hostOps: ['layers.precompose'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Pre-compose' },
  prepare(args, ctx) { return (ctx.layers || []).length ? { ok: true, preview: { summary: `Pre-compose ${ctx.layers.length} layer(s) → "${args.name}"`, items: ['Undo with Edit › Undo'] } } : { ok: false, error: 'Select layers' }; },
  async execute({ args, ctx, host }) { return host.call('layers.precompose', { compId: ctx.comp.id, layerIds: ctx.layers.map((l) => l.id), name: args.name, moveAll: args.moveAll }); },
  verify({ result, ctx }) { const ok = result.numLayers === ctx.layers.length; return { ok, checks: [{ ok, label: result.name, detail: `${result.numLayers} layer(s) inside · ${result.size.join('×')}` }] }; },
  summarize(result) { return `Pre-composed into ${result.name}`; }
};

const separate = {
  id: 'quick.separateXY', version: '1.0.0', category: 'tools', group: 'Quick · Layer', name: 'Separate X/Y',
  description: 'Separate Position into X and Y keeping each keyframe’s easing (influence kept, speed split by direction).',
  keywords: ['separate', 'dimensions', 'x', 'y', 'position', 'easing'], icon: 'separate',
  params: {}, requires: { comp: true, minLayers: 1 }, permissions: ['modify.keyframes'], recovery: 'undo', ai: { callable: true, hint: 'Separate position dimensions keeping easing.' },
  uses: { hostOps: ['position.separate'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Separate' },
  prepare(args, ctx) { const l = visual(ctx); return l.length ? { ok: true, layers: l, preview: { summary: `Separate X/Y on ${l.length} layer(s)`, items: ['Undo with Edit › Undo'] } } : { ok: false, error: 'Select layers' }; },
  async execute({ ctx, prepared, host }) { return host.call('position.separate', { compId: ctx.comp.id, layerIds: prepared.layers.map((l) => l.id) }); },
  verify({ result }) { const c = result.layers.map((l) => ({ ok: !l.skipped || l.skipped === 'ALREADY', label: l.name, detail: l.skipped ? l.skipped.toLowerCase() : `${l.keys} key(s), easing kept` })); return { ok: c.every((x) => x.ok), checks: c }; },
  summarize(result) { return `Separated ${result.layers.filter((l) => !l.skipped).length} layer(s)`; }
};

/* ---------------- properties & keys ---------------- */

const selectSame = {
  id: 'quick.selectSame', version: '1.0.0', category: 'tools', group: 'Quick · Keys', name: 'Same Property on Other Layers',
  description: 'Select the same property (e.g. Position, a Slider, Trim End) on the other selected layers — or on every layer in the comp.',
  keywords: ['select', 'same', 'matching', 'property', 'properties'], icon: 'selectSame',
  params: { scope: { type: 'enum', label: 'On', default: 'selected', options: [{ value: 'selected', label: 'Selected layers' }, { value: 'all', label: 'All layers' }] } },
  requires: { comp: true, minLayers: 1 }, permissions: ['read'], recovery: 'none', ai: null,
  uses: { hostOps: ['props.select'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Select' },
  prepare(args, ctx) {
    const props = ctx.properties || [];
    if (!props.length) return { ok: false, error: 'Select a property first (e.g. Position)' };
    const paths = [...new Map(props.map((p) => [p.address.matchNames.join('>'), p.address.matchNames])).values()];
    const targets = args.scope === 'all' ? (ctx.compLayers || []) : ctx.layers;
    return { ok: true, paths, targets, preview: { summary: `${props.map((p) => p.name).slice(0, 3).join(', ')} on ${targets.length} layer(s)`, items: [] } };
  },
  async execute({ ctx, prepared, host }) {
    const items = prepared.targets.flatMap((l) => prepared.paths.map((m) => ({ layerId: l.id, matchNames: m })));
    return host.call('props.select', { compId: ctx.comp.id, items });
  },
  verify({ result }) { return { ok: result.selected > 0, checks: [{ ok: result.selected > 0, label: 'Selection', detail: `${result.selected} propert(ies) selected${result.missing ? ` · ${result.missing} layer(s) don’t have it` : ''}` }] }; },
  summarize(result) { return `${result.selected} propert(ies) selected`; }
};

function keyTargets(ctx, needSelected) {
  return (ctx.properties || []).filter((p) => p.numKeys > 0).map((p) => ({ address: p.address, keys: p.selectedKeys.length ? p.selectedKeys : (needSelected ? [] : null), name: p.name })).filter((t) => !needSelected || t.keys.length);
}

const reverseKeys = {
  id: 'quick.reverseKeys', version: '1.0.0', category: 'tools', group: 'Quick · Keys', name: 'Reverse Keyframes',
  description: 'Reverse the selected keyframes in time (eases and interpolation swapped so the motion plays backwards). No keys selected = all keys of the selected properties.',
  keywords: ['reverse', 'keyframes', 'time reverse', 'backwards'], icon: 'reverse',
  params: {}, requires: { comp: true }, permissions: ['modify.keyframes'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Reverse selected keyframes.' },
  uses: { hostOps: ['keys.reverse', 'keys.rebuild'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Reverse' },
  prepare(args, ctx) { const t = keyTargets(ctx, false); return t.length ? { ok: true, targets: t, preview: { summary: `Reverse keys on ${t.length} propert(ies)`, items: t.map((x) => x.name) } } : { ok: false, error: 'Select keyframed properties or keys' }; },
  async execute({ ctx, prepared, host }) { return host.call('keys.reverse', { compId: ctx.comp.id, items: prepared.targets.map((t) => ({ address: t.address, keys: t.keys })) }); },
  verify({ result }) { const c = result.items.map((i) => ({ ok: !i.skipped, label: i.layerName ? `${i.layerName} › ${i.name}` : 'Property', detail: i.skipped ? i.skipped.toLowerCase() : `${i.reversed} key(s) reversed in ${i.span[0].toFixed(2)}–${i.span[1].toFixed(2)}s` })); return { ok: c.some((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.filter((i) => !i.skipped).map((i) => ({ address: i.address, snapshot: i.snapshot })) }; },
  async restore({ data, host }) { return host.call('keys.rebuild', data); },
  summarize(result) { return `Reversed ${result.items.filter((i) => !i.skipped).length} propert(ies)`; }
};

const mirrorKeys = {
  id: 'quick.mirrorKeys', version: '1.0.0', category: 'tools', group: 'Quick · Keys', name: 'Clone & Mirror Keys',
  description: 'Paste the selected keyframes at the playhead — mirrored (plays back to the start: in → out) or cloned as is.',
  keywords: ['clone', 'mirror', 'copy keys', 'ping pong', 'out animation'], icon: 'mirror',
  params: { mode: { type: 'enum', label: 'Mode', default: 'mirror', options: [{ value: 'mirror', label: 'Mirror' }, { value: 'clone', label: 'Clone' }] } },
  requires: { comp: true }, permissions: ['modify.keyframes'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Create the out animation by mirroring selected in-keys at the playhead.' },
  uses: { hostOps: ['keys.mirror', 'keys.rebuild'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Paste' },
  prepare(args, ctx) { const t = keyTargets(ctx, true); return t.length ? { ok: true, targets: t, preview: { summary: `${args.mode === 'clone' ? 'Clone' : 'Mirror'} ${t.reduce((n, x) => n + x.keys.length, 0)} key(s) at ${ctx.comp.time.toFixed(2)}s`, items: [] } } : { ok: false, error: 'Select keyframes to copy' }; },
  async execute({ args, ctx, prepared, host }) { return host.call('keys.mirror', { compId: ctx.comp.id, at: ctx.comp.time, mode: args.mode, items: prepared.targets.map((t) => ({ address: t.address, keys: t.keys })) }); },
  verify({ result }) { const c = result.items.map((i) => ({ ok: !i.skipped, label: i.layerName ? `${i.layerName} › ${i.name}` : 'Property', detail: i.skipped ? i.skipped.toLowerCase() : `${i.written.length} key(s) pasted${i.replaced ? ` (${i.replaced} replaced)` : ''}` })); return { ok: c.some((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.filter((i) => !i.skipped).map((i) => ({ address: i.address, snapshot: i.snapshot })) }; },
  async restore({ data, host }) { return host.call('keys.rebuild', data); },
  summarize(result) { return `${result.items.reduce((n, i) => n + (i.written ? i.written.length : 0), 0)} key(s) pasted`; }
};

/* ---------------- animate (one-click moves) ---------------- */

const KINDS = [
  { value: 'moveRL', label: 'Right → Left' }, { value: 'moveLR', label: 'Left → Right' }, { value: 'moveTB', label: 'Top → Bottom' }, { value: 'moveBT', label: 'Bottom → Top' },
  { value: 'fade', label: 'Fade' }, { value: 'scale', label: 'Scale' }, { value: 'spin', label: 'Spin' }
];

/** Offscreen offset so the layer box fully leaves the frame (animatePlan.offsetFor — the same maths as the Entry composer's stage). */
const offscreen = (kind, dir, box, W, H, margin = 20) => PLAN.offsetFor(kind, dir, 0, box, W, H, margin);

const animate = {
  id: 'quick.animate', version: '1.0.0', category: 'tools', group: 'Quick · Animate', name: 'Quick Animate',
  description: 'One-click animation at the playhead: slide in/out (right→left, left→right, top→bottom, bottom→top, off-screen or by distance), fade, scale up/down, spin — with easing and optional overshoot. Keeps the current pose as the rest state.',
  keywords: ['animate', 'slide', 'move', 'in', 'out', 'fade', 'scale up', 'scale down', 'pop', 'spin', 'enter', 'exit'], icon: 'moveRL',
  params: {
    kind: { type: 'enum', label: 'Motion', tileFixed: true, default: 'moveRL', options: KINDS },
    dir: { type: 'enum', label: 'Direction', tileFixed: true, default: 'in', options: [{ value: 'in', label: 'In' }, { value: 'out', label: 'Out' }] },
    duration: { type: 'number', label: 'Duration', min: 0.05, max: 10, step: 0.05, default: 0.6, unit: 's' },
    ease: { type: 'enum', label: 'Ease', default: 'snappy', options: EASE_OPTIONS.concat([{ value: 'custom', label: 'Your own' }]) },
    // v1.35 (ENTRY_COMPOSER.md, the owner): your own feel — the influences of the first and the last key, as the graph writes them
    easeOut: { type: 'number', label: 'Ease out', min: 1, max: 100, step: 1, default: 33, unit: '%', advanced: true, description: 'Influence leaving the first key', showIf: (a) => a.ease === 'custom' },
    easeIn: { type: 'number', label: 'Ease in', min: 1, max: 100, step: 1, default: 33, unit: '%', advanced: true, description: 'Influence arriving at the last key', showIf: (a) => a.ease === 'custom' },
    distance: { type: 'number', label: 'Distance', min: 0, max: 10000, step: 10, default: 0, unit: 'px', description: '0 = fully off-screen', showIf: (a) => /^move/.test(a.kind) },
    overshoot: { type: 'boolean', label: 'Overshoot', default: false, showIf: (a) => a.dir === 'in' && a.kind !== 'fade' },
    // v0.48 (COMBINED_MOVES.md): one move, several properties on the same timing
    fade: { type: 'boolean', label: 'Also fade', default: false, description: 'Opacity in / out on the same timing', showIf: (a) => a.kind !== 'fade' },
    away: { type: 'number', label: 'From / to', min: 0, max: 400, step: 5, default: 0, unit: '%', description: 'The scale at the far end, in % of the layer\'s own: 0 = from / to nothing, 130 = zoom from bigger', showIf: (a) => a.kind === 'scale' },
    angle: { type: 'number', label: 'Angle', min: 5, max: 1080, step: 5, default: 180, unit: '°', showIf: (a) => a.kind === 'spin' },
    // v0.58 (APPLE_MOTION.md): comes in sharp from a blur — a `MOE Blur` (Gaussian Blur) keyed on the same timing
    blur: { type: 'number', label: 'Blur', min: 0, max: 200, step: 1, default: 0, unit: 'px', description: '0 = none. The layer comes in sharp from this blur (or leaves into it), on the same timing — a MOE Blur effect, removed by Restore' },
    stagger: { type: 'number', label: 'Stagger', min: 0, max: 2, step: 0.01, default: 0, unit: 's', advanced: true, description: 'Delay between layers' },
    // v0.60 (SAAS_INTERACTION.md): UI Reveal — the order comes from where each layer really is on screen (measured by AE)
    order: { type: 'enum', label: 'Order', default: 'selection', advanced: true, options: [{ value: 'selection', label: 'Selection order' }, { value: 'screen', label: 'Screen ↘ (rows, left → right)' }, { value: 'screenRtl', label: 'Screen ↙ (rows, right → left)' }, { value: 'center', label: 'From the centre out' },
      // v1.3 (ENTRY_COMPOSER.md): appended — the stored value is the menu's word, never its index
      { value: 'reverse', label: 'Reverse selection' }, { value: 'edges', label: 'From the edges in' }, { value: 'random', label: 'Random' }], description: 'Who moves first when Stagger is on. Screen orders read the boxes After Effects measures at the playhead, so a UI builds the way it is read', showIf: (a) => a.stagger > 0 },
    // v1.3: the cascade's shape, a start offset, and the random order's seed (animatePlan.rankOf / startOffsets)
    spread: { type: 'enum', label: 'Cascade', default: 'even', advanced: true, options: [{ value: 'even', label: 'Even gaps' }, { value: 'speedUp', label: 'Speeds up' }, { value: 'slowDown', label: 'Slows down' }], description: 'The whole cascade lasts Stagger × (layers − 1); this shapes the gaps between the starts', showIf: (a) => a.stagger > 0 },
    delay: { type: 'number', label: 'Delay', min: 0, max: 30, step: 0.05, default: 0, unit: 's', advanced: true, description: 'Starts this long after the playhead (an exit after a hold)' },
    // v1.35: Update replaces a move where it started, wherever the playhead is now (no default: the playhead)
    at: { type: 'number', label: 'Starts at', min: 0, max: 100000, step: 0.001, unit: 's', hidden: true, description: 'Comp time the move starts at; empty = the playhead' },
    seed: { type: 'number', label: 'Shuffle', min: 1, max: 999, step: 1, default: 1, advanced: true, description: 'Which random order', showIf: (a) => a.stagger > 0 && a.order === 'random' }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.keyframes', 'modify.effects'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Quick in/out animation at the playhead: slide from a side, fade, scale up/down, spin; blur (px) adds an Apple-style blur in / out.' },
  uses: { hostOps: ['layers.describe', 'layers.bounds', 'props.values', 'keys.write', 'keys.remove', 'effects.ensure', 'effects.restore'], network: false }, compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Animate' },
  prepare(args, ctx) {
    const l = visual(ctx).filter((x) => !x.locked);
    if (!l.length) return { ok: false, error: 'Select unlocked layers' };
    const k = KINDS.find((x) => x.value === args.kind);
    return { ok: true, layers: l, preview: { summary: `${k.label} ${args.dir} · ${args.duration}s · ${l.length} layer(s)`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const comp = ctx.comp;
    const W = comp.width, H = comp.height;
    const at = args.at === undefined ? comp.time : args.at;
    const desc = await host.call('layers.describe', { compId: comp.id });
    const ids = prepared.layers.map((l) => l.id);
    const isMove = /^move/.test(args.kind);
    const byScreen = args.stagger > 0 && PLAN.BOXED.includes(args.order) && ids.length > 1;
    const boxes = (isMove && !args.distance) || byScreen ? await host.call('layers.bounds', { compId: comp.id, layerIds: ids, times: [at] }) : null;
    // v0.60 / v1.3: the rank of each layer in the cascade and when it starts — animatePlan, the same maths as the preview
    const rank = PLAN.rankOf(ids.length, args.stagger > 0 ? args.order : 'selection', byScreen ? ids.map((id) => { const b = boxes.layers.find((x) => x.layerId === id); return b && b.boxes[0] ? b.boxes[0] : [0, 0, 0, 0]; }) : null, args.seed);
    const starts = PLAN.startOffsets(rank, { stagger: args.stagger, spread: args.spread, delay: args.delay });
    const e = easePair(args.ease, args);
    const items = [];
    const skipped = [];
    // v0.61 (ENGINE2.md): every value the run needs is read in ONE host call (each at its own layer's start time),
    // instead of one call per layer and property — 60 layers went from 120 reads to 1.
    const fd = comp.frameDuration || 1 / 25;
    const jobs = [], reads = [];
    const need = (address, time) => { reads.push({ address, time }); return reads.length - 1; };
    // v1.22 (EDGE_CASES.md): a layer under a null is a daily case. The way in is measured in the comp; its Position is
    // in the parent's space — so the way is turned and scaled back through every parent (their values at its start).
    const above = (D) => { const up = []; for (let p = D && D.parentId; p && up.length < 50;) { const q = desc.layers.find((x) => x.id === p); if (!q) break; up.push(q); p = q.parentId; } return up; };
    for (let i = 0; i < prepared.layers.length; i++) {
      const L = prepared.layers[i];
      const D = desc.layers.find((x) => x.id === L.id);
      const t0 = FG.snap(at + starts[i], fd);
      const job = { L, D, t0 };
      if (isMove) {
        const up = above(D), deep = up.find((q) => q.threeD);
        if (deep) { skipped.push(`${L.name} (its parent ${deep.name} is 3D)`); continue; }
        job.up = up.map((q) => ({ name: q.name, rot: need(ADDR(q.id, 'ADBE Rotate Z'), t0), scale: need(ADDR(q.id, 'ADBE Scale'), t0) }));
        if (D.posExpr) { skipped.push(`${L.name} (Position has an expression)`); continue; }
        const box = boxes ? boxes.layers.find((b) => b.layerId === L.id).boxes[0] : null;
        if (!args.distance && !box) { skipped.push(`${L.name} (no visible bounds)`); continue; }
        job.box = box;
        job.separated = !D.transform || !D.transform.position;
        job.pos = job.separated ? [need(ADDR(L.id, 'ADBE Position_0'), t0), need(ADDR(L.id, 'ADBE Position_1'), t0)] : [need(ADDR(L.id, 'ADBE Position'), t0)];
      } else if (args.kind === 'scale' || args.kind === 'spin') {
        job.mn = args.kind === 'scale' ? 'ADBE Scale' : 'ADBE Rotate Z';
        job.own = need(ADDR(L.id, job.mn), t0);
      }
      if (args.kind === 'fade' || args.fade) job.op = need(ADDR(L.id, 'ADBE Opacity'), t0);
      jobs.push(job);
    }
    const vals = reads.length ? (await host.call('props.values', { compId: comp.id, items: reads })).items.map((r) => r.value) : [];
    for (const { L, t0, box, separated, pos, mn, own, op, up } of jobs) {
      const t1 = t0 + args.duration;
      const k = (a, b, mid) => PLAN.keysFor(e, t0, t1 - t0, a, b, mid);
      if (isMove) {
        const flatUp = up.find((q) => !vals[q.scale] || !vals[q.scale][0] || !vals[q.scale][1]);
        if (flatUp) { skipped.push(`${L.name} (its parent ${flatUp.name} has a scale of 0 there)`); continue; }
        const off = PLAN.throughParents(PLAN.offsetFor(args.kind, args.dir, args.distance, box, W, H), up.map((q) => ({ rotation: vals[q.rot] || 0, scale: vals[q.scale] })));
        const p = separated ? [vals[pos[0]], vals[pos[1]]] : vals[pos[0]];
        const away = [p[0] + off[0], p[1] + off[1]].concat(p.length > 2 ? [p[2]] : []);
        const over = args.overshoot && args.dir === 'in' ? [p[0] - off[0] * 0.04, p[1] - off[1] * 0.04].concat(p.length > 2 ? [p[2]] : []) : undefined;
        const [a, b] = args.dir === 'in' ? [away, p] : [p, away];
        if (separated) {
          items.push({ address: ADDR(L.id, 'ADBE Position_0'), keys: k(a[0], b[0], over && over[0]), still: p[0] });
          items.push({ address: ADDR(L.id, 'ADBE Position_1'), keys: k(a[1], b[1], over && over[1]), still: p[1] });
        } else items.push({ address: ADDR(L.id, 'ADBE Position'), keys: k(a, b, over), spatialLinear: true, still: p });
      } else if (args.kind === 'fade') {
        const o = vals[op];
        const rest = args.dir === 'in' && o === 0 ? 100 : o;
        items.push({ address: ADDR(L.id, 'ADBE Opacity'), keys: args.dir === 'in' ? k(0, rest) : k(rest, 0), still: o });
      } else if (mn) {
        // the plan's keys from the layer's own rest value, at the playhead (same keys as the tile preview)
        const v = vals[own];
        const pl = PLAN.animate(args, args.kind === 'scale' ? { scale: v } : { rotation: v });
        items.push({ address: ADDR(L.id, mn), keys: pl.keys.map((x) => Object.assign({}, x, { t: x.t + t0 })), still: v });
      }
      // v0.48: Also fade — Opacity on the same timing as the move
      if (args.fade && args.kind !== 'fade') {
        const f = PLAN.fade(args, { opacity: vals[op] });
        items.push({ address: ADDR(L.id, 'ADBE Opacity'), keys: f.keys.map((x) => Object.assign({}, x, { t: x.t + t0 })), still: vals[op] });
      }
    }
    if (!items.length) throw new Error(`Nothing to animate: ${skipped.join(', ')}`);
    // v0.58: Blur — one MOE Blur per animated layer (reused if it is there), keyed on the move's timing
    // v0.94 (docs/features/ONE_UNDO.md): the blur effects and every key in ONE host call — one Ctrl+Z
    const P = PLAN1(host, 'MOE: Quick Animate');
    let fxRef = null;
    const bl = PLAN.blur(args);
    if (bl) {
      const animated = [...new Set(items.map((it) => it.address.layerId))];
      fxRef = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Blur', layers: animated.map((id) => ({ layer: { layerId: id }, items: [{ key: 'MOE Blur', matchName: 'ADBE Gaussian Blur 2', before: [], params: [{ id: 'Repeat Edge Pixels', value: 1, names: ['Repeat Edge Pixels'] }] }] })) });
      animated.forEach((id) => {
        const i = prepared.layers.findIndex((l) => l.id === id), t0 = FG.snap(at + starts[i], comp.frameDuration || 1 / 25);
        items.push({ address: { layerId: id, matchNames: ['ADBE Effect Parade', 'name:MOE Blur', 'name:Blurriness'] }, keys: bl.keys.map((x) => Object.assign({}, x, { t: x.t + t0 })) });
      });
    }
    const keysRef = P.add('keys.write', { compId: comp.id, label: 'MOE: Quick Animate', items });
    await P.commit();
    const keys = keysRef.value(), fx = fxRef ? fxRef.value() : null;
    return { keys, skipped, fx, at, still: items.map((it) => it.still), order: args.stagger > 0 && args.order && args.order !== 'selection' ? prepared.layers.map((l, i) => ({ name: l.name, rank: rank[i] })).sort((a, b) => a.rank - b.rank).map((x) => x.name) : null };
  },
  verify({ result }) {
    const c = result.keys.items.map((it) => ({ ok: it.written.length >= 2, label: `${it.layerName} › ${it.name}`, detail: `${it.written.length} keys ${it.written[0].t.toFixed(2)}–${it.written[it.written.length - 1].t.toFixed(2)}s` }));
    for (const s of result.skipped) c.push({ ok: true, label: 'Skipped', detail: s });
    if (result.order) c.push({ ok: true, label: 'Screen order', detail: result.order.join(' → ') });
    return { ok: c.every((x) => x.ok), checks: c };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: keyRestore(result.keys.items).map((it, i) => (result.still && result.still[i] !== undefined ? Object.assign(it, { still: result.still[i] }) : it)), fx: result.fx ? S.effectsCheckpoint(result.fx, ctx) : null }; },
  async restore({ data, host }) {
    const P = PLAN1(host, 'MOE: Restore');
    const r = P.add('keys.remove', { compId: data.compId, items: data.items });
    // a MOE Blur this run added goes away; one that was there keeps its values
    if (data.fx) P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit();
    return r.value();
  },
  summarize(result) { return `Animated ${result.keys.items.length} propert(ies)${result.fx ? ' · blur' : ''}`; }
};

/* ---------------- trim paths ---------------- */

const trim = {
  id: 'quick.trimPaths', version: '1.0.0', category: 'tools', group: 'Quick · Animate', name: 'Trim Paths',
  description: 'Add Trim Paths to selected shape layers and keyframe it: Draw on, Erase, Travel, Draw + erase, From the centre, To the centre, Ping-pong or a Loop that runs round the path — from either end, path by path (one by one) or all together, staggered across layers.',
  keywords: ['trim paths', 'draw on', 'write on', 'stroke', 'line', 'erase', 'travel', 'centre', 'center', 'ping pong', 'loop', 'offset', 'one by one', 'individually', 'reverse'], icon: 'trim',
  params: {
    mode: { type: 'enum', label: 'Mode', default: 'draw', options: [{ value: 'draw', label: 'Draw on' }, { value: 'erase', label: 'Erase' }, { value: 'travel', label: 'Travel' }, { value: 'drawErase', label: 'Draw + erase' }, { value: 'center', label: 'From the centre' }, { value: 'toCenter', label: 'To the centre' }, { value: 'pingPong', label: 'Ping-pong' }, { value: 'loop', label: 'Loop' }] },
    duration: { type: 'number', label: 'Duration', min: 0.05, max: 20, step: 0.05, default: 1, unit: 's' },
    lag: { type: 'number', label: 'Tail lag', min: 0, max: 100, step: 1, default: 35, unit: '%', showIf: (a) => a.mode === 'travel' },
    hold: { type: 'number', label: 'Hold', min: 0, max: 20, step: 0.05, default: 0.5, unit: 's', showIf: (a) => a.mode === 'drawErase' || a.mode === 'pingPong' },
    length: { type: 'number', label: 'Length', min: 1, max: 99, step: 1, default: 25, unit: '%', showIf: (a) => a.mode === 'loop', description: 'How much of the path the travelling segment covers' },
    turns: { type: 'number', label: 'Turns', min: 1, max: 50, step: 1, default: 1, showIf: (a) => a.mode === 'loop', description: 'Whole turns round the path in Duration each — a whole number so it loops exactly' },
    reverse: { type: 'boolean', label: 'From the other end', default: false },
    oneByOne: { type: 'boolean', label: 'One path at a time', default: false, description: 'Trim Multiple Shapes: Individually — each path of the layer draws after the one before, inside the same Duration' },
    stagger: { type: 'number', label: 'Stagger', min: 0, max: 5, step: 0.01, default: 0, unit: 's', description: 'Each selected layer starts this much after the one before' },
    ease: { type: 'enum', label: 'Ease', default: 'smooth', options: EASE_OPTIONS }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.layers', 'modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Draw-on / erase / travelling stroke with Trim Paths on selected shape layers.' },
  uses: { hostOps: ['shapes.trim', 'keys.write', 'shapes.untrim', 'keys.remove'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Trim' },
  prepare(args, ctx) { const l = (ctx.layers || []).filter((x) => x.type === 'shape'); return l.length ? { ok: true, layers: l, preview: { summary: `${args.mode} · ${args.duration}s · ${l.length} shape layer(s)`, items: [] } } : { ok: false, error: 'Select shape layers' }; },
  async execute({ args, ctx, prepared, host }) {
    const t0 = ctx.comp.time;
    // v0.94 (docs/features/ONE_UNDO.md): every layer's Trim Paths and keys in ONE host call — one Ctrl+Z
    const P = PLAN1(host, 'MOE: Trim Paths');
    const refs = [];
    // the plan's keys (relative times) at the playhead — the same keys the tile preview draws
    const pl = PLAN.trim(args);
    prepared.layers.forEach((L, i) => {
      // v1.13: one path at a time (Trim Multiple Shapes: Individually), and a stagger across the selected layers
      const tr = P.add('shapes.trim', Object.assign({ compId: ctx.comp.id, layerId: L.id }, args.oneByOne ? { individually: true } : {}));
      const at = (keys) => keys.map((x) => Object.assign({}, x, { t: x.t + t0 + i * (args.stagger || 0) }));
      const items = [];
      if (pl.end) items.push({ address: tr.at('end'), keys: at(pl.end) });
      if (pl.start) items.push({ address: tr.at('start'), keys: at(pl.start) });
      if (pl.offset) items.push({ address: tr.at('offset'), keys: at(pl.offset) });
      refs.push({ tr, n: items.map((x) => x.keys.length), keys: P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Trim Paths', items }) });
    });
    await P.commit();
    return { oneByOne: !!args.oneByOne, layers: refs.map((r) => ({ trim: r.tr.value(), keys: r.keys.value(), n: r.n })) };
  },
  verify({ result }) { const c = result.layers.map((l) => ({ ok: l.keys.items.every((i, k) => i.written.length === (l.n ? l.n[k] : 2)) && (!result.oneByOne || l.trim.individually === 2), label: `${l.trim.name} › MOE Trim`, detail: `${l.trim.created ? 'added' : 'reused'} · ${l.keys.items.map((i) => i.name).join(' + ')} keyed` })); return { ok: c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layers: result.layers.map((l) => ({ layerId: l.trim.layerId, created: l.trim.created, items: keyRestore(l.keys.items) })) }; },
  async restore({ data, host }) {
    const P = PLAN1(host, 'MOE: Restore');
    for (const l of data.layers) {
      if (l.created) P.add('shapes.untrim', { compId: data.compId, layerId: l.layerId });
      else P.add('keys.remove', { compId: data.compId, items: l.items });
    }
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `Trim Paths on ${result.layers.length} layer(s)`; }
};

/* ---------------- text: typewriter & counter ---------------- */

const TW = require('./typewriterPlan');
const typewriter = {
  id: 'quick.typewriter', version: '2.0.0', category: 'tools', group: 'Quick · Text', name: 'Typewriter',
  // v1.14 (TEXT_TITLES.md, the owner's preset 05): Source Text typed letter by letter with a cursor; Arabic stays joined
  description: 'Type the text letter by letter from the playhead, with a cursor that blinks while it waits — and, if you like, delete it again after a hold. The count is one MOE Typewriter slider you can re-key. Arabic types letter by letter and stays joined.',
  keywords: ['typewriter', 'typing', 'type on', 'write on', 'reveal', 'cursor', 'blink', 'backspace', 'delete', 'terminal', 'كتابة', 'آلة كاتبة', 'مؤشر'], icon: 'typewriter',
  params: {
    duration: { type: 'number', label: 'Typing', min: 0.1, max: 30, step: 0.1, default: 1.5, unit: 's', description: 'How long it takes to type the whole text' },
    cursor: { type: 'enum', label: 'Cursor', default: 'bar', options: [{ value: 'bar', label: '|' }, { value: 'underscore', label: '_' }, { value: 'block', label: '\u258D' }, { value: 'arrow', label: '>' }, { value: 'none', label: 'None' }] },
    blink: { type: 'number', label: 'Blink', min: 0, max: 6, step: 0.5, default: 2, unit: '/s', description: 'Blinks per second while it waits (0 = solid)' },
    keep: { type: 'boolean', label: 'Keep cursor', default: true, description: 'The cursor stays and blinks after the text is typed' },
    rhythm: { type: 'number', label: 'Rhythm', min: 0, max: 100, step: 1, default: 40, unit: '%', description: '0 = even · higher = a person\'s typing: short pauses after spaces, longer after . , ! ? — the same in every render' },
    exit: { type: 'enum', label: 'Then', default: 'none', options: [{ value: 'none', label: 'Stay' }, { value: 'backspace', label: 'Delete' }] },
    hold: { type: 'number', label: 'Hold', min: 0, max: 30, step: 0.1, default: 1, unit: 's', description: 'How long it stays before it is deleted' },
    exitDuration: { type: 'number', label: 'Delete', min: 0.1, max: 10, step: 0.1, default: 0.8, unit: 's' },
    ease: { type: 'enum', label: 'Pace', default: 'linear', options: [{ value: 'linear', label: 'Even' }, { value: 'smooth', label: 'Ease' }] },
    unit: { type: 'enum', label: 'By', default: 'auto', hidden: true, options: [{ value: 'auto', label: 'Auto' }, { value: '1', label: 'Letters' }, { value: '3', label: 'Words' }], description: 'v1 only: kept so saved buttons still validate' }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.effects', 'modify.expressions', 'modify.keyframes'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Typewriter on selected text layers: duration, cursor bar/underscore/block/arrow/none, blink per second, exit none/backspace with hold.' },
  uses: { hostOps: ['effects.ensure', 'keys.write', 'expressions.set', 'text.removeAnimator'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Type' },
  prepare(args, ctx) {
    const l = (ctx.layers || []).filter((x) => x.type === 'text' && !x.locked);
    if (!l.length) return { ok: false, error: (ctx.layers || []).some((x) => x.type === 'text') ? 'Selected text layers are locked' : 'Select text layers' };
    const start = ctx.comp.time;
    const T = TW.timing(args);
    return { ok: true, layers: l, start, preview: { summary: `Typewriter ${args.duration}s${args.exit === 'backspace' ? ` · hold ${args.hold}s · delete ${args.exitDuration}s` : ''} on ${l.length} text layer(s)`, items: [`MOE Typewriter slider 0 → 100 %${T.t3 ? ' → 0 %' : ''} from ${start.toFixed(2)} s`, 'Source Text: typed by an expression (a text with several styles shows the first one)'] } };
  },
  async execute({ args, ctx, prepared, host }) {
    // one plan = one Ctrl+Z (ONE_UNDO.md): the v1 animator goes, the slider, its keys, the Source Text expression
    const P = PLAN1(host, 'MOE: Typewriter');
    P.add('text.removeAnimator', { compId: ctx.comp.id, items: prepared.layers.map((l) => ({ layerId: l.id, name: 'MOE Typewriter' })) });
    const fxRef = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Typewriter', layers: prepared.layers.map((l) => ({ layer: { layerId: l.id }, items: [{ key: 'MOE Typewriter', matchName: 'ADBE Slider Control', before: [], params: [] }] })) });
    const keys = TW.keys(args).map((k) => Object.assign({}, k, { t: k.t + prepared.start }));
    const keysRef = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Typewriter', items: prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ['ADBE Effect Parade', 'name:MOE Typewriter', 'name:Slider'] }, keys })) });
    const setRef = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Typewriter', revertOnError: true, targets: prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ['ADBE Text Properties', 'ADBE Text Document'] }, expression: TW.expression(args, prepared.start), enabled: true })) });
    await P.commit();
    return { fx: fxRef.value(), keys: keysRef.value(), set: setRef.value(), want: keys.length };
  },
  verify({ result }) {
    const c = result.set.targets.map((t) => ({ ok: !t.reverted && !t.after.expressionError, label: `${t.layerName} › Source Text`, detail: t.after.expressionError || 'typewriter expression active' }));
    const k = (result.keys.items || []).map((it) => ({ ok: (it.written || []).length === result.want, label: `${it.layerName || 'layer'} › MOE Typewriter`, detail: `${(it.written || []).length} keys, wanted ${result.want}` }));
    const all = c.concat(k);
    return { ok: all.length > 0 && all.every((x) => x.ok), checks: all };
  },
  checkpoint({ result, ctx }) { const S = require('../compositing/shared'); return { compId: ctx.comp.id, fx: S.effectsCheckpoint(result.fx, ctx), expressions: result.set.targets.map((t) => ({ address: t.address, expression: t.before.expression, enabled: t.before.expressionEnabled })) }; },
  async restore({ data, host }) {
    const P = PLAN1(host, 'MOE: Restore Typewriter');
    P.add('expressions.set', { compId: data.compId, label: 'MOE: Restore', revertOnError: false, targets: data.expressions });
    P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `Typewriter on ${result.set.targets.length} layer(s)`; }
};

/** v1.6: the Source Text expression comes from counterFormat (the same code the panel previews with). */
const CF = require('./counterFormat');
const counterExpression = (args) => CF.expression(args);

const counter = {
  id: 'quick.counter', version: '1.0.0', category: 'tools', group: 'Quick · Text', name: 'Number Counter',
  description: 'Turn a text layer into an animated number counter (from → to): number, short (1.2K), minutes or hours; grouping 1,000 / 1.000 / 1 000; decimals; zeros; + sign; Arabic-Indic digits; a symbol — $, the new riyal or dirham sign, ر.س, د.إ, €, £, %; settle. The value lives on a MOE Counter slider you can re-key.',
  keywords: ['counter', 'number', 'count up', 'counting', 'stats', 'percentage', 'money', 'currency', 'riyal', 'dirham', 'dollar', 'SAR', 'AED', 'عداد', 'ريال', 'درهم', 'أرقام'], icon: 'counter',
  params: {
    from: { type: 'number', label: 'From', min: -1e9, max: 1e9, default: 0 }, to: { type: 'number', label: 'To', min: -1e9, max: 1e9, default: 100 },
    duration: { type: 'number', label: 'Duration', min: 0.05, max: 60, step: 0.05, default: 2, unit: 's' },
    decimals: { type: 'integer', label: 'Decimals', min: 0, max: 6, default: 0 },
    prefix: { type: 'string', label: 'Prefix', default: '', maxLength: 12 }, suffix: { type: 'string', label: 'Suffix', default: '', maxLength: 12 },
    separator: { type: 'boolean', label: 'Thousands ,', default: true, hidden: true }, ease: { type: 'enum', label: 'Ease', default: 'smooth', options: EASE_OPTIONS },
    // v1.6 (docs/features/COUNTER.md): appended — the format engine is features/quick/counterFormat.js
    style: { type: 'enum', label: 'Style', default: 'number', options: [{ value: 'number', label: '1,234' }, { value: 'compact', label: '1.2K' }, { value: 'mmss', label: 'm:ss' }, { value: 'hms', label: 'h:mm:ss' }] },
    group: { type: 'enum', label: 'Grouping', default: 'comma', options: [{ value: 'comma', label: '1,000' }, { value: 'dot', label: '1.000' }, { value: 'space', label: '1 000' }, { value: 'none', label: '1000' }] },
    mark: { type: 'enum', label: 'Decimal mark', default: 'dot', options: [{ value: 'dot', label: '0.5' }, { value: 'comma', label: '0,5' }] },
    sign: { type: 'enum', label: 'Sign', default: 'minus', options: [{ value: 'minus', label: '−5 · 5' }, { value: 'both', label: '−5 · +5' }] },
    pad: { type: 'integer', label: 'Zeros', min: 0, max: 12, default: 0, description: 'At least this many digits before the mark (007)' },
    digits: { type: 'enum', label: 'Digits', default: 'latin', options: [{ value: 'latin', label: '123' }, { value: 'arabic', label: '\u0661\u0662\u0663' }] },
    currency: { type: 'enum', label: 'Symbol', default: 'none', options: CF.CURRENCIES.map(([value, , , , label]) => ({ value, label })) },
    currencyAt: { type: 'enum', label: 'Symbol at', default: 'auto', options: [{ value: 'auto', label: 'Auto' }, { value: 'before', label: 'Before' }, { value: 'after', label: 'After' }] },
    settle: { type: 'boolean', label: 'Settle', default: false, description: 'Goes a little past the end number and settles back (on the same timing)' },
    // v1.21 MOE Sign (docs/features/SIGN_FONT.md): the riyal / dirham sign in its own font, the digits in the layer's
    signFont: { type: 'enum', label: 'Sign font', default: 'moe', options: [{ value: 'moe', label: 'MOE Sign' }, { value: 'layer', label: "The layer's font" }], description: "MOE Sign: the sign always shows, whatever font the client uses; the digits keep the layer's font" },
    signWeight: { type: 'enum', label: 'Sign weight', default: 'bold', options: CF.SIGN_WEIGHTS, description: 'Change it later in Effect Controls › MOE Sign' }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.effects', 'modify.expressions', 'modify.keyframes'], recovery: 'undo+checkpoint', ai: { callable: true, hint: 'Animated number counter on a text layer.' },
  uses: { hostOps: ['fonts.check', 'effects.ensure', 'keys.write', 'expressions.set'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Count' },
  prepare(args, ctx) { const l = (ctx.layers || []).filter((x) => x.type === 'text'); return l.length ? { ok: true, layers: l, preview: { summary: `${CF.format(args.from, args)} → ${CF.format(args.to, args)} in ${args.duration}s`, items: l.map((x) => x.name) } } : { ok: false, error: 'Select text layers' }; },
  // v1.6: the card says before Apply when the symbol needs a new font (a missing glyph is a box in After Effects)
  explain(args) {
    const c = CF.currency(args.currency);
    if (!c[5]) return { warnings: [] };
    if (CF.usesSignFont(args)) {
      const w = (CF.SIGN_WEIGHTS.find((x) => x.value === args.signWeight) || CF.SIGN_WEIGHTS[3]).label;
      return { writes: ['MOE Counter (slider, keyed)', 'MOE Sign (menu: the sign\'s weight)', 'Source Text expression // MOE Counter'],
        warnings: [`The ${c[4].toLowerCase()} sign uses MOE Sign ${w} (installed with MOE); the digits keep the layer's font. Change the sign's weight in Effect Controls › MOE Sign. Needs After Effects 25.0 or later`] };
    }
    return { warnings: [`The new ${c[4].toLowerCase()} (Unicode ${args.currency === 'sar' ? '17' : '18'}) needs a font that has it — otherwise After Effects draws an empty space or a box. Choose Sign font › MOE Sign to keep the client's font on the digits`] };
  },
  async execute({ args, ctx, prepared, host }) {
    // v0.99.5 (manual test, After Effects 26.5.3 - docs/features/ONE_UNDO.md): these three writes used to be three
    // host calls, so After Effects closed three undo groups and the Counter took THREE Ctrl+Z. One undo put the
    // text back but left a stray "MOE Counter" slider on the layer. One plan = one host call = one Ctrl+Z.
    const e = easePair(args.ease);
    // v1.21 MOE Sign: read first (changes nothing), refuse before writing — never an empty space where the sign should be
    const sign = CF.usesSignFont(args);
    if (sign) {
      const fc = await host.call('fonts.check', { names: CF.SIGN_FONTS });
      if (!fc.perChar) throw Object.assign(new Error(`The sign in its own font needs After Effects 25.0 or later (this is ${fc.aeVersion}) — choose Sign font › The layer's font`), { code: 'AE_VERSION' });
      const want = CF.SIGN_FONTS[CF.signIndex(args.signWeight) - 1];
      if (fc.fontsApi && !fc.found[want]) throw Object.assign(new Error(`${want.replace('MOESign-', 'MOE Sign ')} is not installed on this computer — run the MOE installer again (it installs the MOE Sign fonts), restart After Effects, then Count again`), { code: 'FONT_MISSING' });
    }
    const items = [{ key: 'MOE Counter', matchName: 'ADBE Slider Control', before: [], params: [] }];
    if (sign) items.push({ key: 'MOE Sign', matchName: 'ADBE Dropdown Control', before: [], menu: CF.SIGN_WEIGHTS.map((w) => w.label), params: [{ id: 'MOE Sign', value: CF.signIndex(args.signWeight), names: ['Menu'], suffix: 1, nth: { type: 'OneD', n: 1 } }] });
    const P = PLAN1(host, 'MOE: Counter');
    const fxRef = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Counter', layers: prepared.layers.map((l) => ({ layer: { layerId: l.id }, items })) });
    const keysRef = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Counter', items: prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ['ADBE Effect Parade', 'name:MOE Counter', 'name:Slider'] }, keys: PLAN.keysFor(e, ctx.comp.time, args.duration, args.from, args.to, args.settle && args.to !== args.from ? args.to + (args.to - args.from) * 0.04 : undefined) })) });
    const setRef = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Counter', revertOnError: true, targets: prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ['ADBE Text Properties', 'ADBE Text Document'] }, expression: counterExpression(args), enabled: true })) });
    await P.commit();
    return { fx: fxRef.value(), keys: keysRef.value(), set: setRef.value() };
  },
  verify({ result }) { const c = result.set.targets.map((t) => ({ ok: !t.reverted && !t.after.expressionError, label: `${t.layerName} › Source Text`, detail: t.after.expressionError || 'counter expression active' })); return { ok: c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { const S = require('../compositing/shared'); return { compId: ctx.comp.id, fx: S.effectsCheckpoint(result.fx, ctx), expressions: result.set.targets.map((t) => ({ address: t.address, expression: t.before.expression, enabled: t.before.expressionEnabled })) }; },
  async restore({ data, host }) {
    // Restore is one plan too, so undoing the restore is also one Ctrl+Z.
    const P = PLAN1(host, 'MOE: Restore Counter');
    P.add('expressions.set', { compId: data.compId, label: 'MOE: Restore', revertOnError: false, targets: data.expressions });
    P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `Counter on ${result.set.targets.length} layer(s)`; }
};

/* ---------- v0.59 Shake (docs/features/STYLES_SHAKES.md): an impact as real keys, from the pure plan ---------- */
const SH = require('./shakePlan');
const shake = {
  id: 'quick.shake', version: '1.0.0', category: 'tools', group: 'Quick · Animate', name: 'Shake',
  description: 'An impact at the playhead as real keyframes (not an expression): Bump, Zoom Punch, Whip, Slam or Jitter — a damped shake that settles back to the layer\'s own values, so it sits on top of its animation and stays editable.',
  keywords: ['shake', 'impact', 'hit', 'bump', 'punch', 'whip', 'slam', 'jitter', 'rattle', 'camera shake', 'هزة', 'اهتزاز'], icon: 'zoom',
  params: {
    type: { type: 'enum', label: 'Shake', tileFixed: true, default: 'bump', options: Object.keys(SH.TYPES).map((k) => ({ value: k, label: SH.TYPES[k].label })) },
    intensity: { type: 'number', label: 'Intensity', min: 0, max: 300, step: 1, default: 40, description: 'The first hit: pixels for a move (Bump, Whip, Slam, Jitter), percent for Zoom Punch' },
    rotation: { type: 'number', label: 'Rotation', min: 0, max: 90, step: 0.5, default: 0, unit: '°' },
    frequency: { type: 'number', label: 'Frequency', min: 1, max: 40, step: 0.5, default: 7, unit: 'Hz' },
    settle: { type: 'number', label: 'Settle', min: 0.1, max: 4, step: 0.05, default: 0.6, unit: 's', description: 'How long until it is still again' },
    stagger: { type: 'number', label: 'Stagger', min: 0, max: 2, step: 0.01, default: 0, unit: 's', advanced: true }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'An impact shake at the playhead as keyframes: type bump / zoomPunch / whip / slam / jitter, intensity, rotation, frequency, settle.' },
  uses: { hostOps: ['layers.describe', 'props.values', 'keys.write', 'keys.remove'], network: false }, compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Shake' },
  prepare(args, ctx) {
    const l = visual(ctx).filter((x) => !x.locked);
    if (!l.length) return { ok: false, error: 'Select unlocked layers' };
    const p = SH.plan(args.type, args);
    return { ok: true, layers: l, plan: p, preview: { summary: `${SH.TYPES[args.type].label} · ${p.end.toFixed(2)} s · ${l.length} layer(s)`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const comp = ctx.comp, p = prepared.plan;
    const desc = await host.call('layers.describe', { compId: comp.id });
    const items = [], skipped = [];
    // the offsets are added to the layer's OWN value at each key time, so a shake sits on top of its animation
    // v0.61 (ENGINE2.md): the key times are snapped to the comp's frames FIRST, then every own value is read at the
    // snapped time in ONE host call — the value under each key is exactly the layer's value on that frame
    const fd = comp.frameDuration || 1 / 25;
    const jobs = [];
    for (let i = 0; i < prepared.layers.length; i++) {
      const L = prepared.layers[i], D = desc.layers.find((x) => x.id === L.id);
      const t0 = comp.time + i * (args.stagger || 0);
      // queued now, read for ALL layers in one host call below
      const keyed = async (address, list, add) => { jobs.push({ address, add, grid: FG.snapKeys(list.map((k) => ({ t: t0 + k.t, v: k.v })), fd).keys }); };
      if (p.position) {
        if (D.posExpr) skipped.push(`${L.name} (Position has an expression)`);
        else if (!D.transform || !D.transform.position) {
          await keyed(ADDR(L.id, 'ADBE Position_0'), p.position.map((k) => ({ t: k.t, v: k.v[0] })), (v, d) => v + d);
          await keyed(ADDR(L.id, 'ADBE Position_1'), p.position.map((k) => ({ t: k.t, v: k.v[1] })), (v, d) => v + d);
        } else await keyed(ADDR(L.id, 'ADBE Position'), p.position, (v, d) => [v[0] + d[0], v[1] + d[1]].concat(v.length > 2 ? [v[2]] : []));
      }
      if (p.scale) await keyed(ADDR(L.id, 'ADBE Scale'), p.scale, (v, d) => v.map((x, j) => (j < 2 ? x + d : x)));
      if (p.rotation) await keyed(ADDR(L.id, 'ADBE Rotate Z'), p.rotation, (v, d) => v + d);
    }
    if (jobs.length) {
      const reads = []; jobs.forEach((jb) => jb.grid.forEach((k) => reads.push({ address: jb.address, time: k.t })));
      const own = (await host.call('props.values', { compId: comp.id, items: reads })).items;
      let q = 0;
      jobs.forEach((jb) => items.push({ address: jb.address, keys: jb.grid.map((k) => Object.assign({ t: k.t, v: jb.add(own[q++].value, k.v) }, SH.EASE)) }));
    }
    if (!items.length) throw new Error(`Nothing to shake: ${skipped.join(', ')}`);
    const keys = await host.call('keys.write', { compId: comp.id, label: 'MOE: Shake', items });
    return { asked: items.map((it) => it.keys.length), keys, skipped, type: args.type };
  },
  verify({ result, prepared }) {
    // v0.61: compare with the keys asked for after the frame grid (a fast shake can have two peaks inside one frame)
    const asked = result.asked || result.keys.items.map(() => (prepared.plan.position || prepared.plan.scale || prepared.plan.rotation).length);
    const c = result.keys.items.map((it, j) => ({ ok: it.written.length === asked[j], label: `${it.layerName} › ${it.name}`, detail: `${it.written.length} keys, settles at ${it.written[it.written.length - 1].t.toFixed(2)} s` }));
    for (const s of result.skipped) c.push({ ok: true, label: 'Skipped', detail: s });
    return { ok: c.every((x) => x.ok), checks: c };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: keyRestore(result.keys.items) }; },
  async restore({ data, host }) { return host.call('keys.remove', data); },
  summarize(result) { return `${SH.TYPES[result.type].label} on ${new Set(result.keys.items.map((i) => i.layerName)).size} layer(s)`; }
};

module.exports = { reveal, purge, duplicate, flip, parentNull, releaseNull, followPosition, precompose, separate, selectSame, reverseKeys, mirrorKeys, animate, trim, typewriter, counter, counterExpression, offscreen, shake };
