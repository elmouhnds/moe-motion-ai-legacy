'use strict';
/**
 * Matte FX (v0.96, docs/features/MATTE_FX.md): organic reveals made the professional way — an alpha matte from a
 * Fractal Noise gradient map read by Gradient Wipe, with an optional glowing edge. The plan is `fxPlan.build`; this
 * tool only turns it into ONE host call (one Ctrl+Z): three MOE pre-comps per layer (Map, Matte, Edge), the matte
 * layer on the target as its Alpha Track Matte, and — with an edge — a linked copy of the target, filled and glowing,
 * whose Luma Track Matte is the edge band. Everything MOE makes is named "MOE FX N …".
 *
 * Reads first (changes nothing): each layer's own box (sourceRectAtTime), 3D switch and current track matte. A layer
 * that already has a track matte or is 3D is skipped and named. The read-back: the track matte is the MOE matte, the
 * Gradient Wipe's Completion is the plan's at the first and last key, every effect parameter was found by its name.
 */
const F = require('./fxPlan');
const G = require('./grammar');
/** The spec a set of args builds (a curated preset, or the grammar's composition). */
/** Locked axes of the Shuffle (session memory, not a setting). */
const LOCKS = {};
const specOf = (a) => (a.preset === 'compose' ? G.compose(a) : F.PRESETS[a.preset]) || null;
const FG = require('../../core/framegrid');
const { plan: PLAN1 } = require('../../core/host/plan');

const EASES = Object.entries(require('../zoom/math').EASES).map(([value, x]) => ({ value, label: x.label })).concat([{ value: 'linear', label: 'Linear' }]);
const PREFIX = 'MOE FX';
const FXA = (id, fx, param) => ({ layerId: id, matchNames: ['ADBE Effect Parade', `name:${fx}`, `name:${param}`] });
const TR = (id, mn) => ({ layerId: id, matchNames: ['ADBE Transform Group', mn] });
const v = (id, value) => ({ id, value, names: [id] });
// v0.99.1 (Tile Test, After Effects 26.5: "Value 16 out of range 0 to 1"): Gradient Wipe's Transition Completion and
// Transition Softness are fractions 0–1 to a script, though Effect Controls shows them as %. The plan stays in % (the
// previews read it); only what is written to After Effects is divided — here and nowhere else.
const WIPE_UNIT = 100;
const frac = (keys) => keys.map((k) => Object.assign({}, k, { v: k.v / WIPE_UNIT }));

/**
 * v0.98: the controller's sliders — only the look-and-feel values this style uses (Controls on demand). Each links to
 * the effect parameter it drives; `expr` with $ = the control (e.g. Boil scales the keyed Evolution).
 */
function controlsFor(p) {
  const c = [
    // v0.99.7: the conversion happens HERE, where the value is written - CLAUDE.md: "Convert only where it is
    // written". It used to be done inside the expression (`$ / 100`), and measured in After Effects 26.5.3 that
    // arithmetic on a cross-comp control reference does not give what it reads: the control held 100, the
    // expression was exactly
    //   comp("...").layer("MOE FX 1 Controls").effect("Softness")("Slider").value / 100
    // and Transition Softness came out 0.01 instead of 1.0 - a hundredth of what the look asked for, at every
    // setting (100 -> 1 %, 50 -> 0.5 %, 20 -> 0.2 %). Every Matte FX and Reveal Composer edge was hard because of
    // it. Warp, from the SAME control null, was always right because it is assigned straight across with no
    // arithmetic. So the control now carries Gradient Wipe's own 0-1 unit and the link is a straight assignment.
    { key: 'Softness', value: p.soft, targets: [{ zone: 'A', layer: 'wipe', fx: `${PREFIX} Wipe`, param: 'Transition Softness' }] },
    { key: 'Noise', value: p.noise.mix, targets: [{ zone: 'M', layer: 'noise', param: 'ADBE Opacity' }] }
  ];
  if (!p.noise.stretch) c.push({ key: 'Noise Size', value: p.noise.scale, targets: [{ zone: 'M', layer: 'noise', fx: `${PREFIX} Noise`, param: 'Scale' }] });
  c.push({ key: 'Boil %', value: 100, targets: [{ zone: 'M', layer: 'noise', fx: `${PREFIX} Noise`, param: 'Evolution', expr: 'value * $ / 100' }] });
  if (p.displace) c.push({ key: 'Warp', value: p.displace.amount, targets: [{ zone: 'A', layer: 'wipe', fx: `${PREFIX} Liquid`, param: 'Amount' }] });
  if (p.edge) {
    c.push({ key: 'Edge Colour', color: true, value: p.edge.color, targets: [{ zone: 'main', layer: 'dup', fx: `${PREFIX} Edge Colour`, param: 'Color' }] });
    c.push({ key: 'Glow', value: p.edge.glow, targets: [{ zone: 'main', layer: 'dup', fx: `${PREFIX} Edge Glow`, param: 'Glow Radius' }] });
  }
  return c;
}

const fx = {
  id: 'reveal.fx', version: '1.0.0', category: 'motion', group: 'Quick · Animate', name: 'Matte FX',
  description: 'Organic reveals the professional way: each layer appears (or goes) through an alpha matte made of Fractal Noise over a direction ramp, read by Gradient Wipe — ink, smoke, burn, frost, liquid, grain — with an optional glowing edge (Fill + Glow on a linked copy). Native effects only, one Ctrl+Z, Restore removes everything it made.',
  keywords: ['matte fx', 'fractal noise', 'gradient wipe', 'organic reveal', 'ink', 'smoke', 'burn', 'dissolve', 'glow edge', 'alpha matte', 'transition', 'حبر', 'دخان', 'حرق', 'ريفيل', 'ماسك'],
  icon: 'layers',
  params: {
    preset: { type: 'enum', label: 'Effect', tileFixed: true, default: 'organicSweep', options: [{ value: 'compose', label: 'Compose — Shape × Material × Motion × Palette' }].concat(Object.entries(F.PRESETS).map(([value, p]) => ({ value, label: p.label }))) },
    // v0.97 (REVEAL_COMPOSER.md): the grammar — four choices, 3,888 combinations, one engine
    shape: { type: 'enum', label: 'Shape', default: 'sweep', options: Object.entries(G.SHAPES).map(([value, x]) => ({ value, label: x.label })), showIf: (a) => a.preset === 'compose' },
    material: { type: 'enum', label: 'Material', default: 'soft', options: Object.entries(G.MATERIALS).map(([value, x]) => ({ value, label: x.label })), showIf: (a) => a.preset === 'compose' },
    motion: { type: 'enum', label: 'Motion', default: 'smooth', options: Object.entries(G.MOTIONS).map(([value, x]) => ({ value, label: x.label })), showIf: (a) => a.preset === 'compose' },
    palette: { type: 'enum', label: 'Palette', default: 'material', options: Object.entries(G.PALETTES).map(([value, x]) => ({ value, label: x.label })), showIf: (a) => a.preset === 'compose' },
    intensity: { type: 'number', label: 'Intensity', min: 0, max: 100, step: 1, default: 60, description: 'Noise, warp and glow together (60 = the material as designed)', showIf: (a) => a.preset === 'compose' },
    originX: { type: 'number', label: 'Point X', min: 0, max: 100, step: 1, default: 50, unit: '%', description: 'Where it grows from, across the layer', showIf: (a) => a.preset === 'compose' && a.shape === 'point' },
    originY: { type: 'number', label: 'Point Y', min: 0, max: 100, step: 1, default: 50, unit: '%', showIf: (a) => a.preset === 'compose' && a.shape === 'point' },
    dir: { type: 'enum', label: 'Direction', default: 'in', options: [{ value: 'in', label: 'Reveal (in)' }, { value: 'out', label: 'Hide (out)' }] },
    duration: { type: 'number', label: 'Duration', min: 0.1, max: 10, step: 0.05, default: 1, unit: 's' },
    ease: { type: 'enum', label: 'Ease', default: 'smooth', options: EASES },
    angle: { type: 'number', label: 'Direction angle', min: 0, max: 359, step: 1, unit: '°', description: 'Where the reveal travels (0 = to the right, 90 = down). Empty = the effect\'s own', showIf: (a) => { const P = specOf(a); return !!P && P.ramp === 'linear'; } },
    softness: { type: 'number', label: 'Edge softness', min: 0, max: 100, step: 1, unit: '%', description: 'Empty = the effect\'s own' },
    mix: { type: 'number', label: 'Noise', min: 0, max: 100, step: 1, unit: '%', description: 'How much the Fractal Noise breaks the edge. Empty = the effect\'s own' },
    scale: { type: 'number', label: 'Noise size', min: 2, max: 2000, step: 1, description: 'Fractal Noise Scale. Empty = the effect\'s own', advanced: true },
    edge: { type: 'boolean', label: 'Glowing edge', default: true, showIf: (a) => { const P = specOf(a); return !!P && !!P.edge; } },
    edgeColor: { type: 'string', label: 'Edge colour (#hex)', maxLength: 7, pattern: '^#[0-9A-Fa-f]{6}$', showIf: (a) => { const P = specOf(a); return a.edge !== false && !!P && !!P.edge; } },
    glow: { type: 'number', label: 'Glow radius', min: 1, max: 400, step: 1, unit: 'px', advanced: true, showIf: (a) => { const P = specOf(a); return a.edge !== false && !!P && !!P.edge; } },
    seed: { type: 'number', label: 'Seed', min: 0, max: 9999, step: 1, default: 0, advanced: true },
    stagger: { type: 'number', label: 'Stagger', min: 0, max: 2, step: 0.01, default: 0, unit: 's', advanced: true, description: 'Delay between the selected layers (selection order)' }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.layers', 'modify.keyframes', 'modify.effects'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: `Organic matte reveal/hide of the selected layers from Fractal Noise + Gradient Wipe. preset: ${Object.keys(F.PRESETS).join('|')}; dir in|out; angle; softness %; mix %; edge on/off.` },
  uses: { hostOps: ['layers.rects', 'comps.create', 'comps.place', 'layers.createSolid', 'effects.ensure', 'keys.write', 'props.setValues', 'layers.setAttrs', 'layers.setParent', 'layers.move', 'layers.duplicateLinked', 'layers.setMatte', 'layers.remove', 'comps.removeMoe', 'props.values', 'tx.run'], network: false },
  compatibility: { minAE: '23.0' },
  ui: {
    primaryLabel: 'Reveal',
    // v0.97 (REVEAL_COMPOSER.md, report §8): Shuffle within the guardrails, Remix one axis, Lock the axes to keep.
    // Pure UI over the tool's own params (grammar.shuffle) — nothing is written until Apply.
    bodyKeepsThumb: true,
    renderBody(args, setArgs, { h }) {
      if (args.preset !== 'compose') return null;
      const locks = LOCKS;
      const axes = [['shape', 'Shape'], ['material', 'Material'], ['motion', 'Motion'], ['palette', 'Palette']];
      const roll = (only) => {
        const keep = only ? Object.fromEntries(axes.map(([k]) => [k, k !== only])) : locks;
        setArgs(Object.assign({}, args, G.shuffle(args, Date.now() % 2147483646 || 1, keep)));
      };
      return h('div', { class: 'compose-row', 'data-key': 'fx-compose' },
        h('div', { class: 'why' }, `${G.COUNT.toLocaleString('en')} combinations — Shuffle keeps the locked axes`),
        h('div', { class: 'actions' },
          h('button', { class: 'btn', title: 'A new combination (locked axes stay)', onclick: () => roll(null) }, 'Shuffle'),
          axes.map(([k, label]) => h('button', {
            class: 'chip-btn', 'aria-pressed': String(!!locks[k]), title: `${locks[k] ? 'Unlock' : 'Lock'} ${label} · Alt-click: remix only ${label}`,
            onclick: (e) => { if (e && e.altKey) roll(k); else { locks[k] = !locks[k]; setArgs(Object.assign({}, args)); } }
          }, label))));
    }
  },
  prepare(args, ctx) {
    const P = specOf(args);
    if (!P) return { ok: false, error: `Unknown effect ${args.preset}` };
    const l = (ctx.layers || []).filter((x) => !['camera', 'light', 'null', 'audio'].includes(x.type));
    if (!l.length) return { ok: false, error: 'Select the layers to reveal (shapes, text, footage, pre-comps)' };
    return { ok: true, layers: l, preview: { summary: `${P.label} · ${args.dir === 'out' ? 'hide' : 'reveal'} · ${args.duration || P.duration}s · ${l.length} layer(s)`, items: l.slice(0, 6).map((x) => x.name) } };
  },
  explain(args, ctx, prepared) {
    if (!prepared) return {};
    const P = specOf(args);
    const edge = args.edge !== false && P.edge;
    return {
      target: `${prepared.layers.length} selected layer(s)`,
      writes: [`per layer: pre-comps "${PREFIX} N Map" (Gradient Ramp + Fractal Noise) and "${PREFIX} N Matte" (Gradient Wipe${P.displace ? ' + Turbulent Displace' : ''}), set as the layer's Alpha Track Matte and parented to it`]
        .concat(edge ? [`a glowing edge: "${PREFIX} N Edge" (the matte against itself a moment later) as the Luma matte of a linked copy "${PREFIX} N Glow" (Fill ${P.edge.color} + Glow, Add)`] : []),
      warnings: ['A layer that already has a track matte, or is 3D, is skipped and named', 'Restore removes the layers and pre-comps; the few solid items they used stay in the project (After Effects\' own Undo removes them too)']
    };
  },
  async execute({ args, ctx, prepared, host }) {
    const comp = ctx.comp, fd = comp.frameDuration || 1 / 25;
    const info = (await host.call('layers.rects', { compId: comp.id, layerIds: prepared.layers.map((l) => l.id), time: comp.time })).layers;
    const skipped = [], use = [];
    info.forEach((L) => {
      if (L.threeD) skipped.push(`${L.name} (3D layer — not supported yet)`);
      else if (!L.rect || L.rect[2] < 1 || L.rect[3] < 1) skipped.push(`${L.name} (nothing to reveal at the playhead)`);
      else if (L.matte) skipped.push(`${L.name} (already uses the track matte "${L.matte.name}" — Restore or remove it first)`);
      else use.push(L);
    });
    if (!use.length) throw Object.assign(new Error(`Nothing to reveal: ${skipped.join(', ')}`), { code: 'NOTHING' });
    const used = new Set((ctx.compLayers || []).map((l) => l.name));
    let n = 1;
    const nextN = () => { while ([...used].some((x) => x.indexOf(`${PREFIX} ${n} `) === 0)) n++; const k = n++; return k; };
    const T = PLAN1(host, 'MOE: Matte FX');
    let shared = null;
    const jobs = use.map((L, i) => {
      const p = F.build(args, L.rect), N = nextN(), t0 = FG.snap(comp.time + i * (args.stagger || 0), fd), name = `${PREFIX} ${N}`;
      const at = (keys) => keys.map((k) => Object.assign({}, k, { t: k.t + t0 }));
      // Map: ramp under noise
      const M = T.add('comps.create', { compId: comp.id, name: `${name} Map`, width: p.size[0], height: p.size[1] });
      const ramp = T.add('layers.createSolid', { compId: M.at('compId'), name: `${PREFIX} Ramp`, color: [0, 0, 0] });
      T.add('effects.ensure', { compId: M.at('compId'), label: 'MOE: Matte FX', layers: [{ layer: { layerId: ramp.at('layerId') }, items: [{ key: `${PREFIX} Ramp`, matchName: 'ADBE Ramp', before: [], params: [v('Start of Ramp', p.ramp.start), v('Start Color', p.ramp.startColor), v('End of Ramp', p.ramp.end), v('End Color', p.ramp.endColor), v('Ramp Shape', F.RAMP_SHAPE[p.ramp.shape])] }] }] });
      const noise = T.add('layers.createSolid', { compId: M.at('compId'), name: `${PREFIX} Noise`, color: [0, 0, 0] });
      const np = [v('Contrast', p.noise.contrast), v('Complexity', p.noise.complexity), v('Random Seed', p.noise.seed), v('Offset Turbulence', p.noise.offset)];
      if (p.noise.brightness) np.push(v('Brightness', p.noise.brightness));
      if (p.noise.type) np.push(v('Noise Type', p.noise.type));
      if (p.noise.fractal) np.push(v('Fractal Type', p.noise.fractal));
      // streaks: Uniform Scaling off, then Scale Width / Height (otherwise one Scale)
      if (p.noise.stretch) np.push(v('Uniform Scaling', 0), v('Scale Width', p.noise.stretch[0]), v('Scale Height', p.noise.stretch[1]));
      else np.push(v('Scale', p.noise.scale));
      T.add('effects.ensure', { compId: M.at('compId'), label: 'MOE: Matte FX', layers: [{ layer: { layerId: noise.at('layerId') }, items: [{ key: `${PREFIX} Noise`, matchName: 'ADBE Fractal Noise', before: [], params: np }] }] });
      T.add('keys.write', { compId: M.at('compId'), label: 'MOE: Matte FX', items: [{ address: FXA(noise.at('layerId'), `${PREFIX} Noise`, 'Evolution'), keys: at(p.evolution) }] });
      T.add('props.setValues', { compId: M.at('compId'), label: 'MOE: Matte FX', items: [{ address: TR(noise.at('layerId'), 'ADBE Opacity'), value: p.noise.mix }] });
      T.add('layers.setAttrs', { compId: M.at('compId'), label: 'MOE: Matte FX', items: [{ layerId: noise.at('layerId'), blendingMode: p.noise.blend }] });
      // Matte: the Map (hidden) read by Gradient Wipe on a white solid
      const A = T.add('comps.create', { compId: comp.id, name: `${name} Matte`, width: p.size[0], height: p.size[1] });
      const mapL = T.add('comps.place', { compId: A.at('compId'), sourceId: M.at('compId'), name: `${name} Map`, startTime: 0 });
      T.add('layers.setAttrs', { compId: A.at('compId'), label: 'MOE: Matte FX', items: [{ layerId: mapL.at('layerId'), enabled: false }] });
      const wipe = T.add('layers.createSolid', { compId: A.at('compId'), name: `${PREFIX} Wipe`, color: [1, 1, 1] });
      const items = [{ key: `${PREFIX} Wipe`, matchName: 'ADBE Gradient Wipe', before: [], params: [v('Transition Softness', p.soft / WIPE_UNIT), { id: 'Gradient Layer', layerRef: mapL.at('layerId'), names: ['Gradient Layer'] }] }];
      if (p.displace) items.push({ key: `${PREFIX} Liquid`, matchName: 'ADBE Turbulent Displace', before: [], params: [v('Amount', p.displace.amount), v('Size', p.displace.size)] });
      // Stepped motion: the matte (and the Map it reads) sampled at a lower frame rate — Posterize Time
      if (p.stepped) items.push({ key: `${PREFIX} Steps`, matchName: 'ADBE Posterize Time', before: [], params: [v('Frame Rate', p.stepped)] });
      const wipeFx = T.add('effects.ensure', { compId: A.at('compId'), label: 'MOE: Matte FX', layers: [{ layer: { layerId: wipe.at('layerId') }, items }] });
      const wipeKeys = T.add('keys.write', { compId: A.at('compId'), label: 'MOE: Matte FX', items: [{ address: FXA(wipe.at('layerId'), `${PREFIX} Wipe`, 'Transition Completion'), keys: frac(at(p.completion)) }] });
      // in the user's comp: the matte on the layer, in its own space, following it
      const place = (src, nm) => {
        const r = T.add('comps.place', { compId: comp.id, sourceId: src.at('compId'), name: nm, startTime: 0, label: 14 });
        T.add('props.setValues', { compId: comp.id, label: 'MOE: Matte FX', items: [{ address: TR(r.at('layerId'), 'ADBE Anchor Point'), value: p.anchor }, { address: TR(r.at('layerId'), 'ADBE Position'), value: [0, 0] }] });
        T.add('layers.setParent', { compId: comp.id, label: 'MOE: Matte FX', items: [{ layerId: r.at('layerId'), parentId: L.layerId }] });
        return r;
      };
      const aL = place(A, `${name} Matte`);
      T.add('layers.move', { compId: comp.id, items: [{ layerId: aL.at('layerId'), before: L.layerId }] });
      T.add('layers.setAttrs', { compId: comp.id, label: 'MOE: Matte FX', items: [{ layerId: aL.at('layerId'), enabled: false }] });
      const set = T.add('layers.setMatte', { compId: comp.id, items: [{ layerId: L.layerId, matteId: aL.at('layerId'), type: 'alpha' }] });
      const job = { L, p, N, name, t0, M, A, aL, set, wipeFx, wipeKeys, wipe };
      if (p.edge) {
        const E = T.add('comps.create', { compId: comp.id, name: `${name} Edge`, width: p.size[0], height: p.size[1] });
        T.add('comps.place', { compId: E.at('compId'), sourceId: A.at('compId'), name: `${name} Matte`, startTime: 0 });
        const late = T.add('comps.place', { compId: E.at('compId'), sourceId: A.at('compId'), name: `${name} Matte (later)`, startTime: p.edge.lag });
        T.add('layers.setAttrs', { compId: E.at('compId'), label: 'MOE: Matte FX', items: [{ layerId: late.at('layerId'), blendingMode: 'difference' }] });
        const dup = T.add('layers.duplicateLinked', { compId: comp.id, sourceId: L.layerId, name: `${name} Glow`, place: 'above', label: 14, comment: `${PREFIX} edge of ${L.name}` });
        const glowFx = T.add('effects.ensure', { compId: comp.id, label: 'MOE: Matte FX', layers: [{ layer: { layerId: dup.at('layerId') }, items: [
          { key: `${PREFIX} Edge Colour`, matchName: 'ADBE Fill', before: [], params: [v('Color', p.edge.color)] },
          { key: `${PREFIX} Edge Glow`, matchName: 'ADBE Glo2', before: [], params: [v('Glow Radius', p.edge.glow), v('Glow Intensity', p.edge.intensity)] }
        ] }] });
        const eL = place(E, `${name} Edge Matte`);
        T.add('layers.move', { compId: comp.id, items: [{ layerId: eL.at('layerId'), before: dup.at('layerId') }] });
        T.add('layers.setAttrs', { compId: comp.id, label: 'MOE: Matte FX', items: [{ layerId: eL.at('layerId'), enabled: false }, { layerId: dup.at('layerId'), blendingMode: 'add' }] });
        const eSet = T.add('layers.setMatte', { compId: comp.id, items: [{ layerId: dup.at('layerId'), matteId: eL.at('layerId'), type: 'luma' }] });
        Object.assign(job, { E, dup, eL, eSet, glowFx });
      }
      // v0.98 (owner): ONE controller null with only the look-and-feel values this style uses, linked by expressions
      // (`// MOE FX`) — change the taste later without the panel and without a crowd of sliders
      // one shared controller per run: every layer of this run reads the same null (made with the first layer)
      const ctl = controlsFor(p);
      if (!shared) {
        const ctlName = `${name} Controls`;
        const ctlL = T.add('layers.createNull', { compId: comp.id, name: ctlName, position: [comp.width / 2, comp.height / 2], label: 14 });
        T.add('effects.ensure', { compId: comp.id, label: 'MOE: Matte FX Controls', layers: [{ layer: { layerId: ctlL.at('layerId') }, items: ctl.map((c) => c.color
          ? { key: c.key, matchName: 'ADBE Color Control', before: [], params: [{ id: 'Color', value: c.value, names: ['Color'] }] }
          : { key: c.key, matchName: 'ADBE Slider Control', before: [], params: [{ id: 'Slider', value: c.value, names: ['Slider'] }] }) }] });
        shared = { ctlL, ctlName };
      }
      const { ctlL, ctlName } = shared;
      // v0.99.7: `.value` is not optional. A control read without it is a PROPERTY, and After Effects coerces a
      // property to its number only when it is assigned straight across. Put it in arithmetic - `$ / 100` for the
      // softness, `value * $ / 100` for the boil - and the result is not a number, so the property fell back to 0.
      // That is why Warp (assigned straight across) read 28.0 while Softness, from the SAME control null, read 0 %
      // and every Matte FX and Reveal Composer edge came out hard. Glass has always written `.value` here.
      const ref = (key, color) => `comp(${JSON.stringify(comp.name)}).layer(${JSON.stringify(ctlName)}).effect(${JSON.stringify(key)})(${color ? '"Color"' : '"Slider"'}).value`;
      const local = (key, color) => `thisComp.layer(${JSON.stringify(ctlName)}).effect(${JSON.stringify(key)})(${color ? '"Color"' : '"Slider"'}).value`;
      const where = { M: { comp: M, layers: { noise } }, A: { comp: A, layers: { wipe } }, main: { comp: null, layers: { dup: job.dup } } };
      for (const zone of ['M', 'A', 'main']) {
        const targets = [];
        for (const c of ctl) for (const tg of c.targets.filter((x) => x.zone === zone)) {
          const lr = where[zone].layers[tg.layer];
          if (!lr) continue;
          const src = zone === 'main' ? local(c.key, c.color) : ref(c.key, c.color);
          targets.push({ address: tg.fx ? FXA(lr.at('layerId'), tg.fx, tg.param) : TR(lr.at('layerId'), tg.param), expression: `// MOE FX\n${tg.expr ? tg.expr.replace('$', src) : src}`, enabled: true });
        }
        if (targets.length) (job.exprSets = job.exprSets || []).push(T.add('expressions.set', { compId: zone === 'main' ? comp.id : where[zone].comp.at('compId'), label: 'MOE: Matte FX Controls', revertOnError: true, targets }));
      }
      Object.assign(job, { ctlL, ctl, ctlName });
      return job;
    });
    const MAXS = require('../../core/host/plan').MAX_STEPS;
    if (T.size > MAXS) throw Object.assign(new Error(`${use.length} layers are too many for one go — this effect takes up to ${Math.floor(MAXS / Math.ceil(T.size / use.length))} at a time`), { code: 'TOO_MANY' });
    try {
      await T.commit();
    } catch (e) {
      // nothing half-made stays: layers first (they use the comps), then the comps that nothing else uses
      const layerIds = [], compIds = [];
      for (const j of jobs) {
        for (const r of [j.aL, j.eL, j.dup, j.ctlL]) { const x = r && r.value(); if (x && x.layerId && !layerIds.includes(x.layerId)) layerIds.push(x.layerId); }
        for (const r of [j.E, j.A, j.M]) { const x = r && r.value(); if (x && x.compId) compIds.push(x.compId); }
      }
      if (layerIds.length) await host.call('layers.setMatte', { compId: comp.id, items: jobs.map((j) => ({ layerId: j.L.layerId })) }).catch(() => {});
      if (layerIds.length) await host.call('layers.remove', { compId: comp.id, layerIds, onlyNamed: PREFIX }).catch(() => {});
      if (compIds.length) await host.call('comps.removeMoe', { compId: comp.id, ids: compIds, onlyNamed: PREFIX }).catch(() => {});
      throw e;
    }
    // read back (changes nothing): the track mattes as After Effects holds them, Completion at the first / last key
    const now = (await host.call('layers.rects', { compId: comp.id, layerIds: jobs.map((j) => j.L.layerId) })).layers;
    // v0.99.7: and the Edge softness AS AFTER EFFECTS HOLDS IT. It was written, and the controller slider carried
    // the right number, but the effect read 0 % and every edge came out hard — nothing checked the one value the
    // look depends on. Read per Matte comp, because each one is its own composition.
    const softNow = [], softExpr = [], softCtl = [];
    for (const j of jobs) {
      let v = null;
      try {
        const r = await host.call('props.values', {
          compId: j.A.value().compId, any: true, time: 0, withExpression: true,
          items: [{ address: FXA(j.wipe.value().layerId, `${PREFIX} Wipe`, 'Transition Softness') }]
        });
        v = r.items && r.items[0] && !r.items[0].error ? Number(r.items[0].value) : null;
        if (r.items && r.items[0]) softExpr.push(String(r.items[0].expression || '').replace(/\s+/g, ' ').slice(0, 200));
        // and the control the user will actually drag, in the main comp
        const rc = await host.call('props.values', {
          compId: comp.id, time: 0,
          items: [{ address: FXA(j.ctlL.value().layerId, 'Softness', 'Slider') }]
        });
        softCtl.push(rc.items && rc.items[0] && !rc.items[0].error ? Number(rc.items[0].value) : null);
      } catch (eS) { v = null; }
      softNow.push(v);
    }
    const layers = jobs.map((j, i) => {
      const w = j.wipeKeys.value().items[0].written;
      const unmapped = [].concat(...[j.wipeFx, j.glowFx].filter(Boolean).map((r) => r.value().layers)).flatMap((x) => x.items.flatMap((it) => it.params.filter((q) => q.resolvedBy !== 'name').map((q) => `${it.key}.${q.id}`)));
      return {
        targetId: j.L.layerId, name: j.L.name, fxName: j.name, preset: j.p.label,
        matteId: j.aL.value().layerId, matteNow: now[i].matte, controlsId: j.ctlL.value().layerId, controlsName: j.ctlName, controls: j.ctl.map((c) => c.key), links: [].concat(...(j.exprSets || []).map((r) => r.value().targets)).map((t) => ({ name: t.name, ok: !t.skipped && !t.reverted && !(t.after && t.after.expressionError), why: t.skipped || (t.after && t.after.expressionError) || '' })), edgeId: j.eL ? j.eL.value().layerId : null, glowId: j.dup ? j.dup.value().layerId : null,
        edgeMatte: j.eSet ? j.eSet.value().layers[0] : null,
        comps: [j.E && j.E.value().compId, j.A.value().compId, j.M.value().compId].filter(Boolean),
        completion: { first: w[0], last: w[w.length - 1] }, plan: { first: j.p.completion[0].v / WIPE_UNIT, last: j.p.completion[j.p.completion.length - 1].v / WIPE_UNIT },
        softness: { asked: j.p.soft, now: softNow[i], expr: softExpr[i] || '', slider: softCtl[i] },
        unmapped
      };
    });
    return { preset: args.preset, label: specOf(args).label, dir: args.dir, skipped, layers };
  },
  verify({ result }) {
    const c = [];
    for (const L of result.layers) {
      // v0.99.7: the Edge softness, as After Effects holds it. Gradient Wipe takes 0–1, so the plan's per cent is
      // divided; a read-back that is not that number means the look is not the look.
      if (L.softness && L.softness.now !== null && L.softness.now !== undefined) {
        const want = L.softness.asked / WIPE_UNIT;
        const ok = Math.abs(L.softness.now - want) < 0.005;
        c.push({ ok, label: `${L.fxName} › Edge softness`, detail: ok ? `${Math.round(L.softness.now * 100)} % as asked` : `reads ${Math.round(L.softness.now * 1000) / 10} %, the plan asked for ${L.softness.asked} %` });
      }
      const wired = L.matteNow && L.matteNow.layerId === L.matteId;
      c.push({ ok: wired, label: `${L.name} › Track Matte`, detail: wired ? `${L.fxName} Matte (alpha) — read back from After Effects` : 'the track matte is not the MOE matte' });
      const keysOk = Math.abs(L.completion.first.value - L.plan.first) < 0.01 && Math.abs(L.completion.last.value - L.plan.last) < 0.01;
      c.push({ ok: keysOk, label: `${L.name} › ${L.preset}`, detail: `Gradient Wipe Completion ${Math.round(L.completion.first.value * WIPE_UNIT)} → ${Math.round(L.completion.last.value * WIPE_UNIT)} %, ${L.completion.first.t.toFixed(2)}–${L.completion.last.t.toFixed(2)} s` });
      if (L.glowId) c.push({ ok: !!L.edgeMatte && L.edgeMatte.after === L.edgeId, label: `${L.name} › Edge`, detail: L.edgeMatte && L.edgeMatte.after === L.edgeId ? `${L.fxName} Glow on the edge band (luma)` : 'edge matte not set' });
      const bad = L.links.filter((x) => !x.ok);
      c.push({ ok: !bad.length && L.links.length > 0, label: `${L.name} › ${L.controlsName}`, detail: bad.length ? `${bad.length} link(s) failed: ${bad.slice(0, 3).map((x) => `${x.name}: ${x.why}`).join('; ')}` : `${L.controls.join(' · ')} — ${L.links.length} expression link(s), no engine errors` });
      c.push({ ok: !L.unmapped.length, label: `${L.name} › effect parameters`, detail: L.unmapped.length ? `not found by name: ${L.unmapped.join(', ')}` : 'every parameter found by its English name' });
    }
    for (const s of result.skipped) c.push({ ok: true, label: 'Skipped', detail: s });
    return { ok: c.every((x) => x.ok), checks: c };
  },
  checkpoint({ result, ctx }) {
    return { compId: ctx.comp.id, layers: result.layers.map((L) => ({ targetId: L.targetId, layerIds: [L.matteId, L.edgeId, L.glowId, L.controlsId].filter(Boolean), comps: L.comps })) };
  },
  async restore({ data, host }) {
    const T = PLAN1(host, 'MOE: Restore Matte FX');
    T.add('layers.setMatte', { compId: data.compId, items: data.layers.map((L) => ({ layerId: L.targetId })) });
    T.add('layers.remove', { compId: data.compId, layerIds: [...new Set([].concat(...data.layers.map((L) => L.layerIds)))], onlyNamed: PREFIX });
    T.add('comps.removeMoe', { compId: data.compId, ids: [].concat(...data.layers.map((L) => L.comps)), onlyNamed: PREFIX });
    await T.commit();
    return { ok: true };
  },
  summarize(result) {
    const base = `${result.label || (F.PRESETS[result.preset] || {}).label} on ${result.layers.length} layer(s)`;
    // v0.99.7: say it only when it is a surprise — the edge softness After Effects really holds is not the one the
    // look asked for. Quiet when it matches; a look whose edge control is dead should never pass silently again.
    const odd = result.layers.filter((L) => L.softness && L.softness.now !== null && L.softness.now !== undefined
      && Math.abs(L.softness.now - L.softness.asked / WIPE_UNIT) >= 0.005);
    if (!odd.length) return base;
    const L = odd[0];
    return `${base} · edge softness reads ${Math.round(L.softness.now * 1000) / 10} %, the look asked for ${L.softness.asked} % · the control reads ${L.softness.slider}`;
  }
};

module.exports = { fx, PREFIX };
