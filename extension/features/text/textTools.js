'use strict';
/**
 * v1.15 Text tools (docs/features/TEXT_TOOLS.md) — the owner: "the Text section needs tools for text in general: split
 * text into separate words, lines or letters; the Arabic kashida stretch; text running along a wavy path, an arc or any
 * path line; and every modern, essential text tool".
 *
 *   text.splitLayers  one layer per word / line / letter, placed where it was (After Effects measures every piece)
 *   text.kashida      the Arabic stretch: tatweel drawn into the joins (features/text/kashida.js — the expression IS
 *                     the reference), on one MOE Kashida slider
 *   text.onPath       After Effects' own Path Options on a shape MOE draws (arc, wave, circle, S, slope) or the mask you
 *                     drew, optionally travelling along it (features/text/textPath.js)
 *   text.highlight    one word (or a run of words) in a colour that pops in — a named animator, by words, Arabic-safe
 * Each is ONE plan (one Ctrl+Z) and is undone exactly by its own Restore.
 */
const SPL = require('./split');
const KA = require('./kashida');
const TP = require('./textPath');
const { plan } = require('../../core/host/plan');
const { hasArabic } = require('../brand/brands');

const textOf = (l) => (typeof l.text === 'string' ? l.text : (l.text && l.text.text) || '');
function textLayers(ctx) {
  const all = (ctx.layers || []).filter((l) => l.type === 'text');
  return { usable: all.filter((l) => !l.locked), locked: all.filter((l) => l.locked) };
}
const noText = (t) => ({ ok: false, error: t.locked.length ? 'Selected text layers are locked' : 'Select text layers' });

/* ---------------- Split Text ---------------- */
const splitLayers = {
  id: 'text.splitLayers', version: '1.0.0', category: 'text', group: 'Text', name: 'Split Text',
  description: 'One text layer becomes one layer per word, line or letter, each exactly where it was (After Effects measures every piece). The original is hidden, not deleted, and the pieces are selected — ready for a stagger or a text animation. Arabic splits by words or lines, so letters stay joined.',
  keywords: ['split', 'separate', 'explode', 'words', 'lines', 'letters', 'characters', 'break apart', 'تقسيم', 'فصل', 'كلمات', 'سطور', 'حروف'],
  icon: 'split',
  params: {
    by: { type: 'enum', label: 'Into', tileFixed: false, default: 'words', options: [{ value: 'words', label: 'Words' }, { value: 'lines', label: 'Lines' }, { value: 'letters', label: 'Letters' }] },
    select: { type: 'boolean', label: 'Select the pieces', default: true }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.layers'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Split text layers into one layer per word, line or letter (Arabic: words or lines).' },
  uses: { hostOps: ['text.split', 'text.unsplit'], network: false },
  compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Split' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (t.usable.length > 12) return { ok: false, error: 'Split at most 12 text layers at a time' };
    const layers = t.usable.map((l) => Object.assign({ id: l.id, name: l.name }, SPL.plan(textOf(l), args.by)));
    const few = layers.filter((l) => l.count < 2);
    if (few.length === layers.length) return { ok: false, error: `${few[0].name} has fewer than two ${layers[0].by} to split` };
    const use = layers.filter((l) => l.count >= 2);
    const many = use.find((l) => l.count > 150);
    if (many) return { ok: false, error: `${many.name} has ${many.count} ${many.by} — split at most 150 (try Words or Lines)` };
    const notes = [];
    if (use.some((l) => l.switched)) notes.push('Arabic text: by words, so letters stay joined');
    few.forEach((l) => notes.push(`Skipped: ${l.name} (fewer than two ${l.by})`));
    t.locked.forEach((l) => notes.push(`Skipped: ${l.name} (locked)`));
    const total = use.reduce((a, l) => a + l.count, 0);
    return { ok: true, layers: use, total, preview: { summary: `${total} ${use[0].by === args.by ? args.by : 'pieces'} from ${use.length} text layer${use.length > 1 ? 's' : ''}`, items: [...use.map((l) => `${l.name} → ${l.count} ${l.by}`), 'The original is hidden (restorable), not deleted', ...notes] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: [`${SPL.PREFIX[p.layers[0].by]} n · <layer> × ${p.total}`], warnings: p.preview.items.filter((x) => /^Arabic/.test(x)) } : {}; },
  async execute({ ctx, prepared, host }) {
    const P = plan(host, 'MOE: Split Text');
    const refs = prepared.layers.map((l, i) => ({ l, ref: P.add('text.split', { compId: ctx.comp.id, layerId: l.id, by: l.by, max: 150, select: i === 0 ? 'replace' : 'add' }) }));
    await P.commit();
    return { splits: refs.map(({ l, ref }) => ({ layer: l, out: ref.value() })) };
  },
  verify({ prepared, result }) {
    const checks = result.splits.map(({ layer, out }) => {
      const n = out && out.pieces ? out.pieces.length : 0;
      const ok = n === layer.count;
      return { ok, label: layer.name, detail: ok ? `${n} ${layer.by}, placed by After Effects' own measurement · the original hidden` : `${n} pieces made, wanted ${layer.count}` };
    });
    return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, splits: result.splits.filter((s) => s.out).map(({ out }) => ({ layerIds: out.pieces.map((p) => p.layerId), sourceId: out.sourceId, sourceEnabled: out.sourceEnabled })) }; },
  async restore({ data, host }) {
    const P = plan(host, 'MOE: Restore Text');
    data.splits.forEach((s) => P.add('text.unsplit', Object.assign({ compId: data.compId }, s)));
    await P.commit();
    return { ok: true };
  },
  summarize(result) { const n = result.splits.reduce((a, s) => a + ((s.out && s.out.pieces) || []).length, 0); return `Split into ${n} layers`; }
};

/* ---------------- Kashida ---------------- */
const placeName = (a) => {
  const p = (KA.PLACES.find((x) => x.value === a.place) || KA.PLACES[2]).label.toLowerCase();
  const w = (KA.WORDS.find((x) => x.value === a.words) || KA.WORDS[0]).label.toLowerCase();
  return `${p === 'every join' ? 'every join' : `${p} of the word`} · ${w}`;
};
const kashida = {
  id: 'text.kashida', version: '1.1.0', category: 'text', group: 'Text', name: 'Kashida Stretch',
  description: 'The Arabic stretch: tatweel (ـ) grows in the joins of the words — at the right (start), the middle or the left (end) of each word, or in every join; in every word, or only the first or the last one — and settles, goes back, or breathes in a loop. Letters stay joined: the text is stretched, not cut. The amount lives on one MOE Kashida slider you can re-key.',
  keywords: ['kashida', 'tatweel', 'stretch', 'elongate', 'arabic', 'extend', 'كشيدة', 'تطويل', 'مد', 'تمديد', 'استطالة', 'عربي'],
  icon: 'kashida',
  params: {
    amount: { type: 'number', label: 'Stretch', min: 0.5, max: 20, step: 0.5, default: 4, description: 'Tatweels per join at the full stretch' },
    place: { type: 'enum', label: 'Where in the word', default: 'word', options: KA.PLACES, description: 'Right = the start of an Arabic word, Left = its end' },
    words: { type: 'enum', label: 'Which words', default: 'all', options: KA.WORDS, description: 'First = the rightmost word, Last = the leftmost' },
    style: { type: 'enum', label: 'Motion', default: 'pulse', options: KA.STYLES },
    duration: { type: 'number', label: 'Duration', min: 0.1, max: 20, step: 0.05, default: 1.2, unit: 's' }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.effects', 'modify.expressions', 'modify.keyframes'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Arabic kashida (tatweel) stretch on Arabic text layers: amount, place start (right) / middle / word (left, end) / all, words all/first/last, style stretch/pulse/breathe.' },
  uses: { hostOps: ['effects.ensure', 'keys.write', 'expressions.set'], network: false },
  compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Stretch' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    const ar = t.usable.filter((l) => KA.hasArabic(textOf(l)));
    if (!ar.length) return { ok: false, error: 'Kashida is for Arabic text — select an Arabic text layer' };
    const none = ar.filter((l) => !KA.joints(textOf(l), args.place, args.words).length);
    const use = ar.filter((l) => KA.joints(textOf(l), args.place, args.words).length);
    if (!use.length) return { ok: false, error: `${none[0].name} has no join a kashida can go into` };
    return { ok: true, layers: use, start: ctx.comp.time, preview: { summary: `Kashida ×${args.amount} on ${use.length} Arabic text layer(s) · ${placeName(args)} · ${args.style}`, items: [...use.map((l) => `${l.name}: ${KA.stretch(textOf(l), Math.min(args.amount, 3), args.place, args.words)}`), ...t.usable.filter((l) => !KA.hasArabic(textOf(l))).map((l) => `Skipped: ${l.name} (not Arabic)`), ...none.map((l) => `Skipped: ${l.name} (no join for a kashida)`), 'Source Text: an expression (a text with several styles shows the first one)'] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: ['MOE Kashida (slider, keyed)', 'Source Text expression // MOE Kashida'] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Kashida');
    const fxRef = P.add('effects.ensure', { compId: ctx.comp.id, label: 'MOE: Kashida', layers: prepared.layers.map((l) => ({ layer: { layerId: l.id }, items: [{ key: 'MOE Kashida', matchName: 'ADBE Slider Control', before: [], params: [] }] })) });
    const keys = KA.keys(args).map((k) => Object.assign({}, k, { t: k.t + prepared.start }));
    const addr = (l) => ({ layerId: l.id, matchNames: ['ADBE Effect Parade', 'name:MOE Kashida', 'name:Slider'] });
    const keysRef = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Kashida', items: prepared.layers.map((l) => ({ address: addr(l), keys })) });
    const targets = prepared.layers.map((l) => ({ address: { layerId: l.id, matchNames: ['ADBE Text Properties', 'ADBE Text Document'] }, expression: KA.expression(args), enabled: true }));
    const loop = KA.sliderExpression(args);
    if (loop) prepared.layers.forEach((l) => targets.push({ address: addr(l), expression: loop, enabled: true }));
    const setRef = P.add('expressions.set', { compId: ctx.comp.id, label: 'MOE: Kashida', revertOnError: true, targets });
    await P.commit();
    return { fx: fxRef.value(), keys: keysRef.value(), set: setRef.value(), want: keys.length };
  },
  verify({ result }) {
    const c = result.set.targets.map((t) => ({ ok: !t.reverted && !t.after.expressionError, label: `${t.layerName} › ${/Document/.test(JSON.stringify(t.address)) ? 'Source Text' : 'MOE Kashida'}`, detail: t.after.expressionError || 'expression active' }));
    const k = (result.keys.items || []).map((it) => ({ ok: (it.written || []).length === result.want, label: `${it.layerName || 'layer'} › MOE Kashida`, detail: `${(it.written || []).length} keys, wanted ${result.want}` }));
    const all = c.concat(k);
    return { ok: all.length > 0 && all.every((x) => x.ok), checks: all };
  },
  checkpoint({ result, ctx }) { const S = require('../compositing/shared'); return { compId: ctx.comp.id, fx: S.effectsCheckpoint(result.fx, ctx), expressions: result.set.targets.filter((t) => /Document/.test(JSON.stringify(t.address))).map((t) => ({ address: t.address, expression: t.before.expression, enabled: t.before.expressionEnabled })) }; },
  async restore({ data, host }) {
    const P = plan(host, 'MOE: Restore Kashida');
    P.add('expressions.set', { compId: data.compId, label: 'MOE: Restore', revertOnError: false, targets: data.expressions });
    P.add('effects.restore', { compId: data.fx.compId, label: 'MOE: Restore Effects', layers: data.fx.layers });
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `Kashida on ${result.set.targets.filter((t) => /Document/.test(JSON.stringify(t.address))).length} layer(s)`; }
};

/* ---------------- Text on Path ---------------- */
const onPath = {
  id: 'text.onPath', version: '1.0.0', category: 'text', group: 'Text', name: 'Text on Path',
  description: 'The text follows a path with After Effects\' own Path Options: an arc, a wave, a circle, an S-curve or a slope MOE draws to fit your text — or a mask you drew on the text layer with the Pen tool — and it can travel along it. Arabic stays joined: After Effects lays every glyph.',
  keywords: ['path', 'text on path', 'arc', 'wave', 'circle', 'curve', 'follow path', 'along path', 'mask', 'مسار', 'قوس', 'موجة', 'دائرة', 'نص على مسار'],
  icon: 'spline',
  params: {
    kind: { type: 'enum', label: 'Path', default: 'arc', options: TP.KINDS },
    bend: { type: 'number', label: 'Bend', min: 0, max: 100, step: 1, default: 50, unit: '%', description: 'How curved (Arc, Wave, S-curve) or how steep (Slope)' },
    cycles: { type: 'integer', label: 'Waves', min: 1, max: 4, default: 2, description: 'Wave only' },
    motion: { type: 'enum', label: 'Motion', default: 'none', options: [{ value: 'none', label: 'Still' }, { value: 'travel', label: 'Travel along' }, { value: 'pingpong', label: 'Back & forth' }] },
    duration: { type: 'number', label: 'Duration', min: 0.2, max: 30, step: 0.1, default: 3, unit: 's' },
    perpendicular: { type: 'boolean', label: 'Letters stand on the path', default: true, description: 'Off: letters stay upright' }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.layers', 'modify.keyframes'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Put text on a path: kind arc/wave/circle/scurve/line/mask, bend 0–100, motion none/travel/pingpong.' },
  uses: { hostOps: ['text.pathInfo', 'text.pathApply', 'text.pathRemove', 'keys.write'], network: false },
  compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    if (t.usable.length > 8) return { ok: false, error: 'Put at most 8 text layers on a path at a time' };
    const label = (TP.KINDS.find((k) => k.value === args.kind) || {}).label || args.kind;
    return { ok: true, layers: t.usable, start: ctx.comp.time, preview: { summary: `${t.usable.length} text layer(s) on ${args.kind === 'mask' ? 'your mask' : `a${/^[AEIOU]/.test(label) ? 'n' : ''} ${label.toLowerCase()}`}${args.motion !== 'none' ? ` · ${args.motion === 'travel' ? 'travelling' : 'back & forth'} ${args.duration}s` : ''}`, items: [args.kind === 'mask' ? 'Uses the first mask on each text layer (draw it with the Pen tool)' : 'A mask "MOE Path" (mode None — nothing is cut away)', 'Path Options › Path points at it; the text is laid by After Effects', ...t.locked.map((l) => `Skipped: ${l.name} (locked)`)] } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: [args.kind === 'mask' ? 'Path Options › Path = your mask' : 'Mask "MOE Path"', ...(args.motion !== 'none' ? ['Path Options › margin keys'] : [])] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    // read first (changes nothing): each layer's measured box and its masks — then one plan writes everything
    const infos = [];
    for (const l of prepared.layers) infos.push(Object.assign({ layer: l }, await host.call('text.pathInfo', { compId: ctx.comp.id, layerId: l.id })));
    const work = [];
    for (const inf of infos) {
      if (args.motion !== 'none' && inf.keyed) throw Object.assign(new Error(`${inf.layerName}: its path margins already have keyframes — remove them first`), { code: 'KEYED' });
      let shape = null, maskIndex = 0;
      if (args.kind === 'mask') {
        const own = inf.masks.find((m) => m.name !== 'MOE Path') || inf.masks[0];
        if (!own) throw Object.assign(new Error(`${inf.layerName} has no mask — draw the path on the text layer with the Pen tool, then apply again`), { code: 'NO_MASK' });
        maskIndex = own.index; shape = null;
        inf.pathShape = own.shape;
      } else { shape = TP.shape(args.kind, inf.rect, { bend: args.bend, cycles: args.cycles }); inf.pathShape = shape; }
      const len = TP.length(inf.pathShape);
      const m = TP.margins({ pathLength: len, textWidth: inf.rect.width, motion: args.motion, duration: args.duration, rtl: inf.rtl });
      work.push({ inf, shape, maskIndex, len, m });
    }
    const P = plan(host, 'MOE: Text on Path');
    const refs = work.map((w) => P.add('text.pathApply', { compId: ctx.comp.id, layerId: w.inf.layer.id, shape: w.shape, maskIndex: w.maskIndex, rtl: w.inf.rtl, marginProp: w.m.prop, rest: w.m.rest, perpendicular: args.perpendicular }));
    let keysRef = null;
    const moving = work.filter((w) => w.m.keys.length);
    if (moving.length) keysRef = P.add('keys.write', { compId: ctx.comp.id, label: 'MOE: Text on Path', items: moving.map((w) => ({ address: { layerId: w.inf.layer.id, matchNames: ['ADBE Text Properties', 'ADBE Text Path Options', w.m.prop] }, keys: w.m.keys.map((k) => Object.assign({}, k, { t: k.t + prepared.start })) })) });
    await P.commit();
    return { items: work.map((w, i) => ({ layerId: w.inf.layer.id, name: w.inf.layerName, made: refs[i].value(), length: w.len, rest: w.m.rest, keys: w.m.keys.length, removeMask: !!w.shape })), keys: keysRef ? keysRef.value() : null };
  },
  verify({ result }) {
    const checks = result.items.map((it) => {
      const r = it.made || {};
      const ok = r.path === r.maskIndex && r.maskIndex > 0;
      return { ok, label: it.name, detail: ok ? `Path Options › Path = mask ${r.maskIndex}${it.removeMask ? ' (MOE Path)' : ''} · path ${Math.round(it.length)} px${it.keys ? ` · ${it.keys} margin keys` : ''}${r.hidden && r.hidden.length ? ` · hidden by After Effects: ${r.hidden.join(', ')}` : ''}` : `Path Options › Path reads ${r.path}, wanted ${r.maskIndex}` };
    });
    const k = result.keys ? result.keys.items.map((it) => ({ ok: (it.written || []).length > 0, label: `${it.layerName} › ${it.name}`, detail: `${(it.written || []).length} keys` })) : [];
    const all = checks.concat(k);
    return { ok: all.length > 0 && all.every((c) => c.ok), checks: all };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.filter((i) => i.made).map((i) => ({ layerId: i.layerId, removeMask: i.removeMask && i.made.made, before: i.made.before })) }; },
  async restore({ data, host }) {
    const P = plan(host, 'MOE: Restore Text Path');
    data.items.forEach((it) => P.add('text.pathRemove', Object.assign({ compId: data.compId }, it)));
    await P.commit();
    return { ok: true };
  },
  summarize(result) { return `Text on path: ${result.items.length} layer(s)`; }
};

/* ---------------- Highlight Word ---------------- */
const highlight = {
  id: 'text.highlight', version: '1.0.0', category: 'text', group: 'Text', name: 'Highlight Word',
  description: 'One word — or a run of words — takes a colour and pops in at the playhead, while the rest of the text stays as it is: a named animator (MOE Highlight) by words, so it works in Arabic. The colour is the active client\'s accent unless you pick one.',
  keywords: ['highlight', 'emphasis', 'colour word', 'color word', 'accent', 'keyword', 'pop', 'تمييز', 'إبراز', 'كلمة', 'لون'],
  icon: 'highlighter',
  params: {
    word: { type: 'integer', label: 'Word', min: 1, max: 200, default: 1, description: 'Which word (1 = the first; in Arabic, the first from the right)' },
    count: { type: 'integer', label: 'Words', min: 1, max: 20, default: 1 },
    color: { type: 'string', label: 'Colour', default: '#FF360F', maxLength: 7 },
    pop: { type: 'number', label: 'Pop', min: 100, max: 160, step: 1, default: 112, unit: '%', description: 'How big it grows (100 = only the colour)' },
    duration: { type: 'number', label: 'Duration', min: 0.05, max: 5, step: 0.05, default: 0.5, unit: 's' }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.layers'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Colour (and pop) one word of a text layer: word number, count, color #RRGGBB, pop %.' },
  uses: { hostOps: ['text.applyAnimator', 'text.removeAnimator'], network: false },
  compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Highlight' },
  prepare(args, ctx, services) {
    const t = textLayers(ctx);
    if (!t.usable.length) return noText(t);
    const m = /^#?([0-9a-f]{6})$/i.exec(args.color || '');
    if (!m) return { ok: false, error: 'Colour: #RRGGBB' };
    const color = require('./titleTool').accentOf({ accentColor: `#${m[1].toUpperCase()}` }, services);
    const words = (s) => SPL.pieces(s, 'words').length;
    const use = t.usable.filter((l) => words(textOf(l)) >= args.word);
    if (!use.length) return { ok: false, error: `${t.usable[0].name} has only ${words(textOf(t.usable[0]))} word(s)` };
    const n = parseInt(color.slice(1), 16);
    const rgb = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((x) => Math.round(x * 1000) / 1000);
    return { ok: true, layers: use, color, rgb, start: ctx.comp.time, preview: { summary: `Word ${args.word}${args.count > 1 ? `–${args.word + args.count - 1}` : ''} in ${color} on ${use.length} text layer(s)`, items: use.map((l) => `${l.name}: “${SPL.pieces(textOf(l), 'words').slice(args.word - 1, args.word - 1 + args.count).map((p) => p.text).join(' ')}”`) } };
  },
  explain(args, ctx, p) { return p && p.ok ? { writes: ['MOE Highlight (text animator)'] } : {}; },
  async execute({ args, ctx, prepared, host }) {
    const P = plan(host, 'MOE: Highlight');
    const spec = {
      selector: { start: 0, end: 100, offset: 0, indexStart: args.word - 1, indexEnd: args.word - 1 + args.count, advanced: { units: 2, basedOn: 3, mode: 1, amount: 0, shape: 1, smoothness: 100, easeHigh: 0, easeLow: 0, randomize: 0 } },
      props: [{ matchName: 'ADBE Text Fill Color', value: [prepared.rgb[0], prepared.rgb[1], prepared.rgb[2], 1] }].concat(args.pop > 100 ? [{ matchName: 'ADBE Text Scale 3D', value: [args.pop, args.pop, 100] }] : []),
      keys: { on: 'advanced', matchName: 'ADBE Text Selector Max Amount', list: [{ t: 0, v: 0, inInfl: 60, outInfl: 60 }, { t: args.duration, v: 100, inInfl: 70, outInfl: 60 }] }
    };
    const refs = prepared.layers.map((l) => P.add('text.applyAnimator', { compId: ctx.comp.id, label: 'MOE: Highlight', name: 'MOE Highlight', spec, layers: [{ layerId: l.id, startTime: prepared.start }] }));
    await P.commit();
    return { items: refs.map((r) => (r.value() || { layers: [] }).layers[0]).filter(Boolean), want: spec.props.length };
  },
  verify({ result }) {
    const checks = result.items.map((L) => ({ ok: !L.skipped && L.keys === 2, label: L.name, detail: L.skipped || `MOE Highlight · ${L.props} propert${L.props === 1 ? 'y' : 'ies'} · ${L.keys} keys${L.hiddenSkipped && L.hiddenSkipped.length ? ` · hidden by After Effects: ${L.hiddenSkipped.join(', ')}` : ''}` }));
    return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.filter((L) => !L.skipped).map((L) => ({ layerId: L.layerId, name: 'MOE Highlight' })) }; },
  async restore({ data, host }) { return host.call('text.removeAnimator', data); },
  summarize(result) { return `Highlighted on ${result.items.length} layer(s)`; }
};

module.exports = { splitLayers, kashida, onPath, highlight };
