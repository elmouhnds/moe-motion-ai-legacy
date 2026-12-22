'use strict';
/**
 * v1.16 Text tools 2 (docs/features/TEXT_TOOLS.md) — the owner chose all nine proposals and asked for one more creative,
 * professional tool with a new technique (MOE picked Text Lens). Each is ONE plan (one Ctrl+Z) with an exact Restore;
 * the maths is features/text/textPlans2.js (the expressions are its SRC).
 *
 *   text.rotator     Word Rotator — the word on show cycles, sliding / fading in and out (Source Text + animator expressions)
 *   text.captionBox  Caption Box — a box under the text that follows its size live (parent.sourceRectAtTime)
 *   text.karaoke     Karaoke Words — the words light up in turn (linear keys on the range)
 *   text.gradient    Gradient Text — colour B ramps over colour A across the letters, still or flowing
 *   text.outlineDraw Outline Draw — the letters are drawn as a line (Create Shapes from Text + Trim Paths), then fill in
 *   text.fitFrame    Fit to Frame — the text takes the frame's width (or fits a box), centred if you like
 *   text.echo        Echo Stack — copies under the text, each later and fainter: every animation echoes
 *   text.lineBars    Line Bars — a bar behind each line, wiping in line after line (measured by After Effects)
 *   text.caseClean   Case & Clean — UPPER / lower / Title / Sentence / tidy spaces / direction
 *   text.lens        Text Lens — a lens passes over the letters and swells them (an Expression Selector + one slider)
 */
const P2 = require('./textPlans2');
const SPL = require('./split');
const { plan } = require('../../core/host/plan');
const { hasArabic } = require('../brand/brands');

const textOf = (l) => (typeof l.text === 'string' ? l.text : (l.text && l.text.text) || '');
function textLayers(ctx) {
  const all = (ctx.layers || []).filter((l) => l.type === 'text');
  return { usable: all.filter((l) => !l.locked), locked: all.filter((l) => l.locked) };
}
const noText = (t) => ({ ok: false, error: t.locked.length ? 'Selected text layers are locked' : 'Select text layers' });
const colorParam = (label, def) => ({ type: 'string', label, default: def, maxLength: 7 });
const badColor = (...cs) => cs.some((c) => !P2.hex(c));
const ANIM = (id, name) => ({ layerId: id, matchNames: ['ADBE Text Properties', 'ADBE Text Animators', `name:${name}`] });
const baseTool = (o) => Object.assign({ version: '1.0.0', category: 'text', group: 'Text', requires: { comp: true, minLayers: 1 }, compatibility: { minAE: '25.0' } }, o);
const removeAnimators = (names) => async ({ data, host }) => host.call('text.removeAnimator', { compId: data.compId, items: data.layers.flatMap((id) => names.map((name) => ({ layerId: id, name }))) });
const animOk = (items, keysWanted) => {
  const checks = items.map((L) => ({ ok: !!L && !L.skipped && (keysWanted === undefined || L.keys === keysWanted), label: `${(L && L.name) || 'layer'} › ${(L && L.animator) || ''}`, detail: L ? (L.skipped || `${L.animator}${L.keys ? ` · ${L.keys} keys` : ''}${L.hiddenSkipped && L.hiddenSkipped.length ? ` · hidden by After Effects: ${L.hiddenSkipped.join(', ')}` : ''}`) : 'not written' }));
  return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
};
const exprOk = (set) => (set && set.targets ? set.targets.map((t) => ({ ok: !t.reverted && !t.after.expressionError, label: `${t.layerName} › ${t.name || 'expression'}`, detail: t.after.expressionError || 'expression active' })) : []);

/* ---------------- Word Rotator ---------------- */
const rotator = baseTool({
  id: 'text.rotator', name: 'Word Rotator',
  description: 'The word on show cycles through a list — "We make [videos · apps · brands]" — each one sliding (or fading) in and out on a steady beat. Type the words, or put one word per line in the text layer. It loops for as long as the layer lasts.',
  keywords: ['rotator', 'rotating words', 'word swap', 'cycle', 'carousel', 'kinetic', 'كلمات متبدلة', 'تبديل', 'دوار'],
  icon: 'refresh',
  params: {
    words: { type: 'string', label: 'Words', default: '', maxLength: 300, description: 'Comma-separated; empty = one word per line of the text layer' },
    hold: { type: 'number', label: 'Hold', min: 0.1, max: 10, step: 0.05, default: 1.2, unit: 's' },
    trans: { type: 'number', label: 'Change', min: 0.05, max: 3, step: 0.05, default: 0.5, unit: 's', description: 'How long a word takes to leave and the next to arrive' },
    style: { type: 'enum', label: 'Move', default: 'slide', options: [{ value: 'slide', label: 'Slide up' }, { value: 'fade', label: 'Fade' }, { value: 'blur', label: 'Blur' }] },
    distance: { type: 'number', label: 'Distance', min: 0, max: 400, step: 1, default: 60, unit: 'px' }
  },
  permissions: ['modify.layers', 'modify.expressions'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Cycle words on a text layer: words "a, b, c", hold s, change s, style slide/fade/blur.' },
  uses: { hostOps: ['text.applyAnimator', 'expressions.set', 'text.removeAnimator'], network: false },
  ui: { primaryLabel: 'Rotate' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    const layers = t.usable.map((l) => ({ id: l.id, name: l.name, words: P2.rotator.words(textOf(l), args.words) }));
    const few = layers.find((l) => l.words.length < 2);
    if (few) return { ok: false, error: `${few.name}: give at least two words (comma-separated, or one per line in the text)` };
    return { ok: true, layers, start: ctx.comp.time, preview: { summary: `Word Rotator on ${layers.length} text layer(s) · ${args.hold + args.trans}s per word`, items: [...layers.map((l) => `${l.name}: ${l.words.join(' → ')}`), 'Source Text: an expression (the first style of the text is used)'] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: ['MOE Rotator (text animator)', 'Source Text // MOE Rotator'] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Word Rotator');
    const props = [{ matchName: 'ADBE Text Position 3D', value: [0, args.style === 'slide' ? args.distance : 0, 0] }, { matchName: 'ADBE Text Opacity', value: 0 }].concat(args.style === 'blur' ? [{ matchName: 'ADBE Text Blur', value: [24, 24] }] : []);
    const refs = [], targets = [];
    for (const l of prepared.layers) {
      const o = P2.rotator.opts(args, l.words, prepared.start);
      refs.push(P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Word Rotator', name: 'MOE Rotator', spec: { selector: { start: 0, end: 100, offset: 0, advanced: { units: 1, basedOn: 1, mode: 1, amount: 100, shape: 1, smoothness: 100 } }, props, keys: null }, layers: [{ layerId: l.id, startTime: 0 }] }));
      targets.push({ address: { layerId: l.id, matchNames: ['ADBE Text Properties', 'ADBE Text Document'] }, expression: P2.rotator.sourceExpr(o), enabled: true });
      targets.push({ address: { layerId: l.id, matchNames: ANIM(l.id, 'MOE Rotator').matchNames.concat(['ADBE Text Selectors', 'ADBE Text Selector', 'ADBE Text Range Advanced', 'ADBE Text Selector Max Amount']) }, expression: P2.rotator.amountExpr(o), enabled: true });
      if (args.style === 'slide') targets.push({ address: { layerId: l.id, matchNames: ANIM(l.id, 'MOE Rotator').matchNames.concat(['ADBE Text Animator Properties', 'ADBE Text Position 3D']) }, expression: P2.rotator.positionExpr(o), enabled: true });
    }
    const set = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Word Rotator', revertOnError: true, targets });
    await P.commit();
    return { items: refs.map((r) => (r.value() || { layers: [] }).layers[0]), set: set.value() };
  },
  verify({ result }) { const a = animOk(result.items); const e = exprOk(result.set); const all = a.checks.concat(e); return { ok: all.length > 0 && all.every((c) => c.ok), checks: all }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layers: result.items.filter(Boolean).map((L) => L.layerId), expressions: result.set.targets.filter((t) => /Document/.test(JSON.stringify(t.address))).map((t) => ({ address: t.address, expression: t.before.expression, enabled: t.before.expressionEnabled })) }; },
  async restore({ data, host }) {
    const P = plan(host, 'MOE: Restore Word Rotator');
    P.add('expressions.set', { compId: data.compId, label: 'MOE: Restore', revertOnError: false, targets: data.expressions });
    P.add('text.removeAnimator', { compId: data.compId, items: data.layers.map((id) => ({ layerId: id, name: 'MOE Rotator' })) });
    await P.commit(); return { ok: true };
  },
  summarize(result) { return `Word Rotator on ${result.items.length} layer(s)`; }
});

/* ---------------- Caption Box ---------------- */
const captionBox = baseTool({
  id: 'text.captionBox', name: 'Caption Box',
  description: 'A rounded box under the text that grows and shrinks with it — live, as you type or as the words animate (it reads the text\'s own size). Pops in at the playhead if you like.',
  keywords: ['caption', 'box', 'background', 'pill', 'label', 'subtitle', 'lower third', 'خلفية', 'كابشن', 'بوكس'],
  icon: 'square',
  params: {
    color: colorParam('Colour', '#FF5A3C'), pad: { type: 'number', label: 'Padding', min: 0, max: 200, step: 1, default: 24, unit: 'px' },
    round: { type: 'number', label: 'Round', min: 0, max: 200, step: 1, default: 40, unit: 'px' },
    opacity: { type: 'number', label: 'Opacity', min: 5, max: 100, step: 1, default: 100, unit: '%' },
    pop: { type: 'boolean', label: 'Pop in', default: true }, duration: { type: 'number', label: 'Pop', min: 0.05, max: 3, step: 0.05, default: 0.4, unit: 's' }
  },
  permissions: ['modify.layers', 'modify.expressions', 'modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'A box behind text that follows its size: color, pad, round, opacity, pop.' },
  uses: { hostOps: ['text.boxLayer', 'expressions.set', 'keys.write', 'layers.remove'], network: false },
  ui: { primaryLabel: 'Add box' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (badColor(args.color)) return { ok: false, error: 'Colour: #RRGGBB' };
    return { ok: true, layers: t.usable, start: ctx.comp.time, preview: { summary: `A box under ${t.usable.length} text layer(s)`, items: ['A shape layer "MOE Box · <layer>" parented to the text, its size read live from the text'] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: ['MOE Box · <layer> (shape layer, // MOE Box)'] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Caption Box');
    const c = P2.hex(args.color);
    const refs = prepared.layers.map((l) => ({ l, ref: P.add('text.boxLayer', { compId: ctx.comp.id, textId: l.id, name: `MOE Box · ${l.name}`, rects: [{ name: 'Box', size: [100, 50], center: [0, 0], anchor: [0, 0], position: [0, 0], roundness: args.round }], color: c, opacity: args.opacity }) }));
    const targets = [];
    refs.forEach(({ ref }) => {
      const g = ['ADBE Root Vectors Group', 'name:Box'];
      targets.push({ address: { layerId: ref.at('layerId'), matchNames: g.concat(['ADBE Vectors Group', 'ADBE Vector Shape - Rect', 'ADBE Vector Rect Size']) }, expression: P2.box.sizeExpr(args.pad), enabled: true });
      targets.push({ address: { layerId: ref.at('layerId'), matchNames: g.concat(['ADBE Vector Transform Group', 'ADBE Vector Position']) }, expression: P2.box.centerExpr(), enabled: true });
    });
    const set = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Caption Box', revertOnError: true, targets });
    let keys = null;
    if (args.pop) {
      const e = { easeIn: { speed: 0, influence: 70 }, easeOut: { speed: 0, influence: 70 } };
      keys = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Caption Box', items: refs.map(({ ref }) => ({ address: { layerId: ref.at('layerId'), matchNames: ['ADBE Root Vectors Group', 'name:Box', 'ADBE Vector Transform Group', 'ADBE Vector Scale'] }, keys: [Object.assign({ t: prepared.start, v: [0, 0] }, e), Object.assign({ t: prepared.start + args.duration, v: [100, 100] }, e)] })) });
    }
    await P.commit();
    return { boxes: refs.map(({ ref }) => ref.value()), set: set.value(), keys: keys ? keys.value() : null };
  },
  verify({ result }) { const c = result.boxes.map((b) => ({ ok: !!(b && b.layerId), label: b ? b.name : 'box', detail: b ? `parented to the text · ${b.groups.length} box` : 'not made' })).concat(exprOk(result.set)); return { ok: c.length > 0 && c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layerIds: result.boxes.filter(Boolean).map((b) => b.layerId) }; },
  async restore({ data, host }) { return host.call('layers.remove', { compId: data.compId, layerIds: data.layerIds, onlyNamed: 'MOE Box' }); },
  summarize(result) { return `Caption box on ${result.boxes.length} layer(s)`; }
});

/* ---------------- Karaoke ---------------- */
const karaoke = baseTool({
  id: 'text.karaoke', name: 'Karaoke Words',
  description: 'The words light up one after another at an even pace — all lit so far, or only the current one — like captions that follow speech. By words, so Arabic works.',
  keywords: ['karaoke', 'captions', 'subtitles', 'word by word', 'highlight', 'reels', 'كاريوكي', 'كابشنز', 'ترجمة'],
  icon: 'wholeWord',
  params: {
    mode: { type: 'enum', label: 'Light', default: 'fill', options: [{ value: 'fill', label: 'Every word so far' }, { value: 'one', label: 'Only the current word' }] },
    color: colorParam('Colour', '#FFB547'), duration: { type: 'number', label: 'Duration', min: 0.2, max: 60, step: 0.1, default: 3, unit: 's' }
  },
  permissions: ['modify.layers'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Karaoke-style word-by-word colour: mode fill/one, color, duration.' },
  uses: { hostOps: ['text.applyAnimator', 'text.removeAnimator'], network: false },
  ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (badColor(args.color)) return { ok: false, error: 'Colour: #RRGGBB' };
    const layers = t.usable.map((l) => ({ id: l.id, name: l.name, n: SPL.pieces(textOf(l), 'words').length }));
    return { ok: true, layers, start: ctx.comp.time, preview: { summary: `Karaoke on ${layers.length} text layer(s) · ${args.duration}s`, items: layers.map((l) => `${l.name}: ${l.n} words, about ${(args.duration / Math.max(1, l.n)).toFixed(2)} s each`) } };
  },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Karaoke');
    const refs = prepared.layers.map((l) => {
      const k = P2.karaoke(args, l.n);
      return P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Karaoke', name: 'MOE Karaoke', spec: { selector: Object.assign(k.selector, { advanced: { units: 1, basedOn: 3, mode: 1, amount: 100, shape: 1, smoothness: 0 } }), props: [{ matchName: 'ADBE Text Fill Color', value: P2.hex(args.color) }], keys: k.keys }, layers: [{ layerId: l.id, startTime: prepared.start }] });
    });
    await P.commit();
    return { items: refs.map((r) => (r.value() || { layers: [] }).layers[0]) };
  },
  verify({ result }) { return animOk(result.items, 2); },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layers: result.items.filter((L) => L && !L.skipped).map((L) => L.layerId) }; },
  restore: removeAnimators(['MOE Karaoke']),
  summarize(result) { return `Karaoke on ${result.items.length} layer(s)`; }
});

/* ---------------- Gradient Text ---------------- */
const gradient = baseTool({
  id: 'text.gradient', name: 'Gradient Text',
  description: 'The letters run from one colour to another — your brand\'s pair — across the text, still or slowly flowing. Two named text animators, so it stays editable and the letters stay joined in Arabic.',
  keywords: ['gradient', 'colour', 'color', 'two colours', 'duotone', 'flow', 'تدرج', 'ألوان'],
  icon: 'palette',
  params: { from: colorParam('From', '#8052FF'), to: colorParam('To', '#FF5A3C'), motion: { type: 'enum', label: 'Motion', default: 'still', options: [{ value: 'still', label: 'Still' }, { value: 'flow', label: 'Flow (loop)' }] }, duration: { type: 'number', label: 'Loop', min: 0.4, max: 30, step: 0.1, default: 4, unit: 's' } },
  permissions: ['modify.layers', 'modify.expressions'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Two-colour gradient across the letters: from, to (#RRGGBB), motion still/flow.' },
  uses: { hostOps: ['text.applyAnimator', 'expressions.set', 'text.removeAnimator'], network: false },
  ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (badColor(args.from, args.to)) return { ok: false, error: 'Colours: #RRGGBB' };
    return { ok: true, layers: t.usable, start: ctx.comp.time, preview: { summary: `${args.from} → ${args.to} on ${t.usable.length} text layer(s)${args.motion === 'flow' ? ' · flowing' : ''}`, items: ['Animators MOE Gradient A (base colour) and MOE Gradient B (the ramp)'] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const g = P2.gradient(args);
    const P = plan(host, 'MOE: Gradient Text');
    const refs = [];
    for (const l of prepared.layers) {
      refs.push(P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Gradient Text', name: 'MOE Gradient A', spec: g.base, layers: [{ layerId: l.id, startTime: prepared.start }] }));
      refs.push(P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Gradient Text', name: 'MOE Gradient B', spec: g.ramp, layers: [{ layerId: l.id, startTime: prepared.start }] }));
    }
    let set = null;
    if (g.loop) set = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Gradient Text', revertOnError: true, targets: prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ANIM(l.id, 'MOE Gradient B').matchNames.concat(['ADBE Text Selectors', 'ADBE Text Selector', 'ADBE Text Percent Offset']) }, expression: g.loop, enabled: true })) });
    await P.commit();
    return { items: refs.map((r) => (r.value() || { layers: [] }).layers[0]), set: set ? set.value() : null };
  },
  verify({ result }) { const a = animOk(result.items); const all = a.checks.concat(exprOk(result.set)); return { ok: all.length > 0 && all.every((c) => c.ok), checks: all }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layers: [...new Set(result.items.filter((L) => L && !L.skipped).map((L) => L.layerId))] }; },
  restore: removeAnimators(['MOE Gradient A', 'MOE Gradient B']),
  summarize(result) { return `Gradient on ${new Set(result.items.map((L) => L && L.layerId)).size} layer(s)`; }
});

/* ---------------- Outline Draw ---------------- */
const outlineDraw = baseTool({
  id: 'text.outlineDraw', name: 'Outline Draw',
  description: 'The letters are drawn as a line, then the text fills in — After Effects\' own Create Shapes from Text, one Trim Paths and a stroke over every letter. Arabic stays joined (the shapes are the real glyphs).',
  keywords: ['outline', 'draw', 'write on', 'stroke', 'trim paths', 'handwriting', 'logo reveal', 'رسم', 'خط', 'تحديد'],
  icon: 'spline',
  params: { color: colorParam('Line', '#FFFFFF'), width: { type: 'number', label: 'Width', min: 0.5, max: 20, step: 0.5, default: 2, unit: 'px' }, duration: { type: 'number', label: 'Draw', min: 0.2, max: 10, step: 0.1, default: 1.6, unit: 's' }, fill: { type: 'number', label: 'Fill in', min: 0, max: 5, step: 0.05, default: 0.5, unit: 's', description: 'How long the text takes to fill in after the line (0 = stays a line)' } },
  permissions: ['modify.layers', 'modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Draw text as an outline then fill it in: color, width, duration, fill.' },
  uses: { hostOps: ['text.outlineDraw', 'text.outlineRemove', 'keys.write'], network: false },
  ui: { primaryLabel: 'Draw' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (t.usable.length > 4) return { ok: false, error: 'Outline at most 4 text layers at a time' };
    if (badColor(args.color)) return { ok: false, error: 'Line colour: #RRGGBB' };
    return { ok: true, layers: t.usable, start: ctx.comp.time, preview: { summary: `Draw ${t.usable.length} text layer(s) in ${args.duration}s${args.fill ? `, fill in ${args.fill}s` : ''}`, items: ['After Effects: Create Shapes from Text → "MOE Outline · <layer>"', 'One Trim Paths (MOE Draw) + one stroke over all the letters; the text\'s Opacity is keyed to fill in'] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Outline Draw');
    const e = { easeIn: { speed: 0, influence: 50 }, easeOut: { speed: 0, influence: 50 } };
    const t0 = prepared.start, t1 = t0 + args.duration;
    const refs = prepared.layers.map((l) => ({ l, ref: P.add('text.outlineDraw', { compId: ctx.comp.id, layerId: l.id, strokeColor: P2.hex(args.color), strokeWidth: args.width }) }));
    const items = [];
    refs.forEach(({ l, ref }) => {
      items.push({ address: { layerId: ref.at('layerId'), matchNames: ['ADBE Root Vectors Group', 'name:MOE Draw', 'ADBE Vector Trim End'] }, keys: [Object.assign({ t: t0, v: 0 }, e), Object.assign({ t: t1, v: 100 }, e)] });
      items.push({ address: { layerId: l.id, matchNames: ['ADBE Transform Group', 'ADBE Opacity'] }, keys: args.fill > 0 ? [Object.assign({ t: t0, v: 0 }, e), Object.assign({ t: t1, v: 0 }, e), Object.assign({ t: t1 + args.fill, v: 100 }, e)] : [Object.assign({ t: t0, v: 0 }, e)] });
    });
    const keys = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Outline Draw', items });
    await P.commit();
    return { outlines: refs.map(({ ref }) => ref.value()), keys: keys.value() };
  },
  verify({ result }) { const c = result.outlines.map((o) => ({ ok: !!(o && o.layerId), label: o ? o.name : 'outline', detail: o ? `${o.fillsOff} letter fill(s) off · MOE Draw + MOE Stroke on all the letters` : 'not made' })).concat((result.keys.items || []).map((it) => ({ ok: (it.written || []).length >= 1, label: `${it.layerName} › ${it.name}`, detail: `${(it.written || []).length} keys` }))); return { ok: c.length > 0 && c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.outlines.filter(Boolean).map((o) => ({ outlineId: o.layerId, textId: o.textId, textEnabled: o.textEnabledBefore, opacityBefore: o.opacityBefore })) }; },
  async restore({ data, host }) { const P = plan(host, 'MOE: Restore Outline'); data.items.forEach((it) => P.add('text.outlineRemove', Object.assign({ compId: data.compId }, it))); await P.commit(); return { ok: true }; },
  summarize(result) { return `Outline draw on ${result.outlines.length} layer(s)`; }
});

/* ---------------- Fit to Frame ---------------- */
const fitFrame = baseTool({
  id: 'text.fitFrame', name: 'Fit to Frame',
  description: 'The text takes exactly the width of the frame you choose (90 % = a safe margin), or fits inside it whole — measured by After Effects — and can be centred in the comp.',
  keywords: ['fit', 'scale to fit', 'full width', 'safe area', 'centre', 'resize text', 'ملء', 'عرض', 'تحجيم'],
  icon: 'fitFrame',
  params: { width: { type: 'number', label: 'Of the frame', min: 10, max: 100, step: 1, default: 90, unit: '%' }, mode: { type: 'enum', label: 'Fit', default: 'width', options: [{ value: 'width', label: 'Width' }, { value: 'box', label: 'Inside the frame' }] }, center: { type: 'boolean', label: 'Centre it', default: true } },
  permissions: ['modify.layers'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Scale text layers to a percentage of the comp width (or to fit inside), optionally centred.' },
  uses: { hostOps: ['text.pathInfo', 'props.values', 'props.setValues'], network: false },
  ui: { primaryLabel: 'Fit' },
  prepare(args, ctx) { const t = textLayers(ctx); if (!t.usable.length) return noText(t); return { ok: true, layers: t.usable, preview: { summary: `${t.usable.length} text layer(s) to ${args.width}% of the frame${args.center ? ', centred' : ''}`, items: ['Measured by After Effects (sourceRectAtTime), Scale set to fit'] } }; },
  async execute({ args, ctx, prepared, host }) {
    const TG = (id, mn) => ({ layerId: id, matchNames: ['ADBE Transform Group', mn] });
    const reads = [];
    for (const l of prepared.layers) reads.push(await host.call('text.pathInfo', { compId: ctx.comp.id, layerId: l.id }));
    const vals = await host.call('props.values', { compId: ctx.comp.id, items: prepared.layers.flatMap((l) => ['ADBE Scale', 'ADBE Position', 'ADBE Anchor Point'].map((mn) => ({ address: TG(l.id, mn) }))) });
    const items = [], before = [];
    prepared.layers.forEach((l, i) => {
      const v = vals.items.slice(i * 3, i * 3 + 3);
      const keyed = v.filter((x, k) => x.numKeys > 0 && (k === 0 || args.center)).length;
      if (keyed) throw Object.assign(new Error(`${l.name}: its ${v[0].numKeys ? 'Scale' : 'Position / Anchor'} has keyframes — Fit to Frame sets them`), { code: 'KEYED' });
      const f = P2.fit(reads[i].rect, ctx.comp, args);
      items.push({ address: TG(l.id, 'ADBE Scale'), value: v[0].value.length > 2 ? [f.scale[0], f.scale[1], v[0].value[2]] : f.scale }); before.push({ address: TG(l.id, 'ADBE Scale'), value: v[0].value });
      if (f.anchor) {
        items.push({ address: TG(l.id, 'ADBE Anchor Point'), value: v[2].value.length > 2 ? [f.anchor[0], f.anchor[1], v[2].value[2]] : f.anchor }, { address: TG(l.id, 'ADBE Position'), value: v[1].value.length > 2 ? [f.position[0], f.position[1], v[1].value[2]] : f.position });
        before.push({ address: TG(l.id, 'ADBE Anchor Point'), value: v[2].value }, { address: TG(l.id, 'ADBE Position'), value: v[1].value });
      }
    });
    const r = await host.call('props.setValues', { compId: ctx.comp.id, label: 'MOE: Fit to Frame', items });
    return { set: r, items, before };
  },
  verify({ result }) { return { ok: true, checks: result.items.filter((i) => /Scale/.test(i.address.matchNames[1])).map((i) => ({ ok: true, label: `layer ${i.address.layerId}`, detail: `Scale ${i.value[0]}%` })) }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, before: result.before }; },
  async restore({ data, host }) { return host.call('props.setValues', { compId: data.compId, label: 'MOE: Restore Fit', items: data.before }); },
  summarize(result) { return `Fitted ${result.items.filter((i) => /Scale/.test(i.address.matchNames[1])).length} layer(s)`; }
});

/* ---------------- Echo Stack ---------------- */
const echo = baseTool({
  id: 'text.echo', name: 'Echo Stack',
  description: 'Copies of the text sit under it, each a little later and fainter (and offset if you like) — whatever the text does, its echoes do after it. The copies are named MOE Echo n and go in one Restore.',
  keywords: ['echo', 'stack', 'repeat', 'trail', 'kinetic', 'duplicate', 'صدى', 'تكرار'],
  icon: 'layers',
  params: { count: { type: 'integer', label: 'Copies', min: 1, max: 12, default: 4 }, delay: { type: 'number', label: 'Delay', min: 0, max: 2, step: 0.01, default: 0.08, unit: 's' }, fade: { type: 'number', label: 'Keep', min: 5, max: 100, step: 1, default: 60, unit: '%', description: 'Each copy keeps this much of the one before\'s opacity' }, dx: { type: 'number', label: 'Offset X', min: -200, max: 200, step: 1, default: 0, unit: 'px' }, dy: { type: 'number', label: 'Offset Y', min: -200, max: 200, step: 1, default: 6, unit: 'px' }, color: colorParam('Colour', '#8052FF') },
  permissions: ['modify.layers'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Echo copies of a text layer: count, delay s, fade %, offset, color.' },
  uses: { hostOps: ['text.echo', 'text.applyAnimator', 'layers.remove'], network: false },
  ui: { primaryLabel: 'Echo' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (t.usable.length > 4) return { ok: false, error: 'Echo at most 4 text layers at a time' };
    if (badColor(args.color)) return { ok: false, error: 'Colour: #RRGGBB' };
    return { ok: true, layers: t.usable, preview: { summary: `${args.count} echoes of ${t.usable.length} text layer(s), ${args.delay}s apart`, items: ['Copies MOE Echo n · <layer>, each started later (its animation echoes)'] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const e = P2.echo(args);
    const P = plan(host, 'MOE: Echo Stack');
    const refs = prepared.layers.map((l) => P.add('text.echo', { compId: ctx.comp.id, layerId: l.id, count: e.count, delay: e.delay, fade: e.fade, offset: e.offset }));
    const tint = { selector: { start: 0, end: 100, offset: 0, advanced: { units: 1, basedOn: 1, mode: 1, amount: 100, shape: 1, smoothness: 100 } }, props: [{ matchName: 'ADBE Text Fill Color', value: P2.hex(args.color) }], keys: null };
    refs.forEach((ref) => { for (let i = 0; i < e.count; i++) P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Echo Stack', name: 'MOE Echo Colour', spec: tint, layers: [{ layerId: ref.at('copies', i, 'layerId'), startTime: 0 }] }); });
    await P.commit();
    return { echoes: refs.map((r) => r.value()) };
  },
  verify({ result }) { const c = result.echoes.map((x) => ({ ok: !!(x && x.copies && x.copies.length), label: 'Echo Stack', detail: x ? `${x.copies.length} copies${x.skippedOffset ? ' · offset skipped (Position has keys)' : ''}` : 'not made' })); return { ok: c.length > 0 && c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layerIds: result.echoes.filter(Boolean).flatMap((x) => x.copies.map((c) => c.layerId)) }; },
  async restore({ data, host }) { return host.call('layers.remove', { compId: data.compId, layerIds: data.layerIds, onlyNamed: 'MOE Echo' }); },
  summarize(result) { return `${result.echoes.reduce((a, x) => a + ((x && x.copies) || []).length, 0)} echoes`; }
});

/* ---------------- Line Bars ---------------- */
const lineBars = baseTool({
  id: 'text.lineBars', name: 'Line Bars',
  description: 'A coloured bar behind each line of the text, each the size of its own line (After Effects measures them), wiping in one line after another — news and social style. Arabic bars grow from the right.',
  keywords: ['line bars', 'highlight lines', 'news', 'social', 'background bars', 'marker', 'خطوط', 'شريط', 'أخبار'],
  icon: 'lineBars',
  params: { color: colorParam('Colour', '#FF5A3C'), pad: { type: 'number', label: 'Padding', min: 0, max: 100, step: 1, default: 14, unit: 'px' }, round: { type: 'number', label: 'Round', min: 0, max: 100, step: 1, default: 6, unit: 'px' }, duration: { type: 'number', label: 'Wipe', min: 0.05, max: 3, step: 0.05, default: 0.45, unit: 's' }, stagger: { type: 'number', label: 'Between lines', min: 0, max: 2, step: 0.01, default: 0.12, unit: 's' } },
  permissions: ['modify.layers', 'modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Coloured bars behind each line of text wiping in: color, pad, round, duration, stagger.' },
  uses: { hostOps: ['text.lineRects', 'text.boxLayer', 'keys.write', 'layers.remove'], network: false },
  ui: { primaryLabel: 'Add bars' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (badColor(args.color)) return { ok: false, error: 'Colour: #RRGGBB' };
    return { ok: true, layers: t.usable, start: ctx.comp.time, preview: { summary: `Bars behind the lines of ${t.usable.length} text layer(s)`, items: ['Each line measured by After Effects → one bar in "MOE Bars · <layer>"'] } };
  },
  async execute({ args, ctx, prepared, host }) {
    const measured = [];
    for (const l of prepared.layers) measured.push(Object.assign({ l }, await host.call('text.lineRects', { compId: ctx.comp.id, layerId: l.id })));
    // v1.22: an empty text has no line to put a bar behind — left out by name
    const blank = measured.filter((m) => !P2.bars(m.lines, { pad: args.pad, round: args.round, rtl: m.rtl, duration: args.duration, stagger: args.stagger }).rects.length);
    if (blank.length === measured.length) throw Object.assign(new Error(`${blank.map((m) => m.l.name).join(', ')}: the text is empty`), { code: 'EMPTY_TEXT' });
    blank.forEach((m) => measured.splice(measured.indexOf(m), 1));
    const P = plan(host, 'MOE: Line Bars');
    const made = [], keyItems = [];
    for (const m of measured) {
      const b = P2.bars(m.lines, { pad: args.pad, round: args.round, rtl: m.rtl, duration: args.duration, stagger: args.stagger });
      const ref = P.add('text.boxLayer', { compId: ctx.comp.id, textId: m.l.id, name: `MOE Bars · ${m.l.name}`, rects: b.rects, color: P2.hex(args.color) });
      made.push(ref);
      b.rects.forEach((r, i) => keyItems.push({ address: { layerId: ref.at('layerId'), matchNames: ['ADBE Root Vectors Group', `name:${r.name}`, 'ADBE Vector Transform Group', 'ADBE Vector Scale'] }, keys: b.keys[i].map((k) => Object.assign({}, k, { t: k.t + prepared.start })) }));
    }
    const keys = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Line Bars', items: keyItems });
    await P.commit();
    return { bars: made.map((r) => r.value()), keys: keys.value(), lines: measured.map((m) => m.lines.length) };
  },
  verify({ result }) { const c = result.bars.map((b, i) => ({ ok: !!(b && b.groups.length === result.lines[i]), label: b ? b.name : 'bars', detail: b ? `${b.groups.length} bar(s) for ${result.lines[i]} line(s)` : 'not made' })); return { ok: c.length > 0 && c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layerIds: result.bars.filter(Boolean).map((b) => b.layerId) }; },
  async restore({ data, host }) { return host.call('layers.remove', { compId: data.compId, layerIds: data.layerIds, onlyNamed: 'MOE Bars' }); },
  summarize(result) { return `Line bars on ${result.bars.length} layer(s)`; }
});

/* ---------------- Case & Clean ---------------- */
const caseClean = baseTool({
  id: 'text.caseClean', name: 'Case & Clean',
  description: 'Quick fixes for the words themselves on every selected text layer: UPPER, lower, Title Case, Sentence case, tidy the spaces and empty lines, or set the paragraph right-to-left / left-to-right.',
  keywords: ['case', 'uppercase', 'lowercase', 'title case', 'clean', 'spaces', 'direction', 'rtl', 'حروف كبيرة', 'اتجاه', 'تنظيف'],
  icon: 'type',
  params: { mode: { type: 'enum', label: 'Make it', default: 'upper', options: P2.CASES } },
  permissions: ['modify.layers'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Change the case of text layers or tidy spaces or set direction: mode upper/lower/title/sentence/clean/rtl/ltr.' },
  uses: { hostOps: ['text.setContent'], network: false },
  ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    const dir = args.mode === 'rtl' || args.mode === 'ltr';
    const layers = t.usable.map((l) => ({ id: l.id, name: l.name, before: textOf(l), after: dir ? null : P2.caseClean(textOf(l), args.mode) }));
    const same = !dir && layers.every((l) => l.after === l.before);
    if (same) return { ok: false, error: 'Nothing to change — the text already reads that way' };
    return { ok: true, layers, dir, preview: { summary: `${(P2.CASES.find((c) => c.value === args.mode) || {}).label} on ${layers.length} text layer(s)`, items: layers.map((l) => `${l.name}: ${dir ? args.mode.toUpperCase() : `“${String(l.after).slice(0, 40)}”`}`) } };
  },
  async execute({ args, ctx, prepared, host }) {
    const r = await host.call('text.setContent', { compId: ctx.comp.id, label: 'MOE: Case & Clean', items: prepared.layers.map((l) => (prepared.dir ? { layerId: l.id, rtl: args.mode === 'rtl' } : { layerId: l.id, text: l.after })) });
    return r;
  },
  verify({ prepared, result }) { const c = result.items.map((it, i) => ({ ok: prepared.dir || it.after.text === prepared.layers[i].after, label: it.name, detail: prepared.dir ? 'direction set' : `reads “${it.after.text.slice(0, 40)}”` })); return { ok: c.every((x) => x.ok), checks: c }; },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.map((it) => ({ layerId: it.layerId, text: it.before.text, rtl: it.before.rtl === null ? undefined : it.before.rtl })) }; },
  async restore({ data, host }) { return host.call('text.setContent', { compId: data.compId, label: 'MOE: Restore Text', items: data.items }); },
  summarize(result) { return `Changed ${result.items.length} text layer(s)`; }
});

/* ---------------- Text Lens (the creative one) ---------------- */
const lens = baseTool({
  id: 'text.lens', name: 'Text Lens',
  description: 'A lens passes over the text and the letters swell and lift as it crosses them — like a magnifier over a dock — then settle. One Expression Selector reads one slider (MOE Lens: where the lens is), so you can re-key it, slow it or park it on a word. Arabic swells by words, so letters stay joined.',
  keywords: ['lens', 'magnify', 'dock', 'swell', 'bulge', 'wave', 'fisheye', 'expression selector', 'عدسة', 'تكبير', 'موجة'],
  icon: 'search',
  params: {
    scale: { type: 'number', label: 'Swell', min: 100, max: 300, step: 1, default: 160, unit: '%' },
    lift: { type: 'number', label: 'Lift', min: 0, max: 200, step: 1, default: 20, unit: 'px' },
    width: { type: 'number', label: 'Lens width', min: 5, max: 80, step: 1, default: 22, unit: '%', description: 'How much of the text the lens covers' },
    color: colorParam('Tint', '#FFFFFF'),
    motion: { type: 'enum', label: 'Motion', default: 'sweep', options: [{ value: 'sweep', label: 'Sweep once' }, { value: 'pingpong', label: 'Back & forth (loop)' }, { value: 'still', label: 'Parked (middle)' }] },
    duration: { type: 'number', label: 'Duration', min: 0.2, max: 20, step: 0.1, default: 2, unit: 's' }
  },
  permissions: ['modify.layers', 'modify.effects', 'modify.expressions', 'modify.keyframes'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'A magnifying lens sweeps across text letters: scale %, lift px, width %, motion sweep/pingpong/still.' },
  uses: { hostOps: ['text.applyAnimator', 'effects.ensure', 'keys.write', 'expressions.set', 'text.removeAnimator', 'effects.restore'], network: false },
  ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (badColor(args.color)) return { ok: false, error: 'Tint: #RRGGBB' };
    const ar = t.usable.some((l) => hasArabic(textOf(l)));
    return { ok: true, layers: t.usable.map((l) => ({ id: l.id, name: l.name, arabic: hasArabic(textOf(l)) })), start: ctx.comp.time, preview: { summary: `Text Lens on ${t.usable.length} text layer(s) · ${args.motion}`, items: ['Animator MOE Lens (Expression Selector) + slider MOE Lens (where the lens is, 0–100 %)', ...(ar ? ['Arabic text: the lens swells words, so letters stay joined'] : [])] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: ['MOE Lens (animator, Expression Selector // MOE Lens)', 'MOE Lens (slider, keyed)'] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Text Lens');
    // the swollen letters make room for each other: Tracking grows with the swell (the same Amount), so they never collide
    const props = [{ matchName: 'ADBE Text Scale 3D', value: [args.scale, args.scale, 100] }, { matchName: 'ADBE Text Position 3D', value: [0, -args.lift, 0] }, { matchName: 'ADBE Text Tracking Amount', value: P2.lens.tracking(args.scale) }].concat(String(args.color).toUpperCase() !== '#FFFFFF' ? [{ matchName: 'ADBE Text Fill Color', value: P2.hex(args.color) }] : []);
    const anims = prepared.layers.map((l) => P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Text Lens', name: 'MOE Lens', spec: { selectorType: 'expression', selector: { basedOn: l.arabic ? 3 : 1 }, props, keys: null }, layers: [{ layerId: l.id, startTime: 0 }] }));
    const fx = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Text Lens', layers: prepared.layers.map((l) => ({ layer: { layerId: l.id }, items: [{ key: 'MOE Lens', matchName: 'ADBE Slider Control', before: [], params: [] }] })) });
    const slider = (l) => ({ layerId: l.id, matchNames: ['ADBE Effect Parade', 'name:MOE Lens', 'name:Slider'] });
    const keys = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Text Lens', items: prepared.layers.map((l) => ({ address: slider(l), keys: P2.lens.keys(args).map((k) => Object.assign({}, k, { t: k.t + prepared.start })) })) });
    const targets = prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ANIM(l.id, 'MOE Lens').matchNames.concat(['ADBE Text Selectors', 'ADBE Text Expressible Selector', 'ADBE Text Expressible Amount']) }, expression: P2.lens.amountExpr(args.width), enabled: true }));
    const loop = P2.lens.sliderExpr(args);
    if (loop) prepared.layers.forEach((l) => targets.push({ address: slider(l), expression: loop, enabled: true }));
    const set = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Text Lens', revertOnError: true, targets });
    await P.commit();
    return { items: anims.map((r) => (r.value() || { layers: [] }).layers[0]), fx: fx.value(), keys: keys.value(), set: set.value() };
  },
  verify({ result }) { const a = animOk(result.items); const all = a.checks.concat(exprOk(result.set)); return { ok: all.length > 0 && all.every((c) => c.ok), checks: all }; },
  checkpoint({ result, ctx }) { const S = require('../compositing/shared'); return { compId: ctx.comp.id, layers: result.items.filter((L) => L && !L.skipped).map((L) => L.layerId), fx: S.effectsCheckpoint(result.fx, ctx) }; },
  async restore({ data, host }) {
    const P = plan(host, 'MOE: Restore Text Lens');
    P.add('text.removeAnimator', { compId: data.compId, items: data.layers.map((id) => ({ layerId: id, name: 'MOE Lens' })) });
    P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit(); return { ok: true };
  },
  summarize(result) { return `Text Lens on ${result.items.length} layer(s)`; }
});

module.exports = { rotator, captionBox, karaoke, gradient, outlineDraw, fitFrame, echo, lineBars, caseClean, lens };
