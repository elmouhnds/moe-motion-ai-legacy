'use strict';
/**
 * Quick Apply tools (v1.0, docs/features/QUICK_APPLY.md): what the pie's centre runs when the user picks an After
 * Effects item. Registered tools like every other capability (validate → context → prepare → host → verify).
 *   quick.applyEffect  an effect from app.effects on the selected layers, or (target 'adjustment') on a new adjustment
 *                      layer above them — the same two choices as Effect › and Layer › New › Adjustment Layer
 *   quick.applyPreset  an .ffx animation preset on the selected layers (After Effects applies presets to the selection)
 *   quick.runCommand   an After Effects menu command, found again by its name
 * v1.27 a number with it (docs/features/QUICK_NUMBERS.md; which number: amounts.js):
 *   quick.applyEffect  also takes its main number (or colour)
 *   quick.setValue     Opacity, Scale or Rotation of the selected layers
 *   quick.easeKeys     Easy Ease on the selected keyframes with your own influence
 */
const AM = require('./amounts');
const smartEase = require('../motion/smartEase');
const visual = (ctx) => (ctx.layers || []).filter((l) => !/^(camera|light)$/.test(l.type));

/* ---------- the main number of an effect ---------- */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1);
/** Read back equal? A number to a hundredth, a colour to half a step of 255. */
const same = (a, b) => (Array.isArray(b) ? b.every((v, i) => Math.abs(v - a[i]) < 0.002) : Math.abs(a - b) < 0.01);
const said = (v) => (Array.isArray(v) ? `#${v.slice(0, 3).map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}` : String(Math.round(v * 100) / 100));
/** null = none asked; { error } = this effect cannot take it; else { spec, value, shown }. */
function mainOf(args) {
  const n = args.amount !== undefined, c = !!args.colour;
  if (!n && !c) return null;
  const name = args.effectName || args.matchName, spec = AM.effect(args.matchName);
  if (!spec || !!spec.colour !== c) return { error: `MOE Quick has no ${c ? 'colour' : 'number'} for ${name}` };
  if (c) return /^#[0-9a-f]{6}$/i.test(args.colour) ? { spec, value: rgb(args.colour), shown: args.colour } : { error: 'A colour is # and six digits' };
  if (args.amount < spec.min || args.amount > spec.max) return { error: `${spec.label} goes from ${spec.min} to ${spec.max}` };
  return { spec, value: args.amount, shown: AM.show(spec, args.amount) };
}

const applyEffect = {
  id: 'quick.applyEffect', version: '1.1.0', category: 'compositing', group: 'Quick Apply', name: 'Apply Effect',
  description: 'Add an After Effects effect to the selected layers, or on a new adjustment layer above them.',
  keywords: ['effect', 'fx', 'apply', 'adjustment', 'console', 'search'], icon: 'wand',
  params: {
    matchName: { type: 'string', label: 'Effect', default: '', maxLength: 120, required: true },
    effectName: { type: 'string', label: 'Name', default: '', maxLength: 120 },
    target: { type: 'enum', label: 'On', default: 'layers', options: [{ value: 'layers', label: 'Selected layers' }, { value: 'adjustment', label: 'New adjustment layer' }] },
    amount: { type: 'number', label: 'Amount', description: 'The effect’s main number (Blurriness, Glow Radius…); empty = After Effects’ own' },
    colour: { type: 'string', label: 'Colour', description: 'For Fill: #rrggbb; empty = After Effects’ own', maxLength: 7 }
  },
  requires: { comp: true }, permissions: ['modify.effects', 'modify.layers'], recovery: 'undo', ai: null,
  uses: { hostOps: ['quick.applyEffect'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    if (!args.matchName) return { ok: false, error: 'Pick an effect' };
    const main = mainOf(args);
    if (main && main.error) return { ok: false, error: main.error };
    const l = visual(ctx), what = `${args.effectName || args.matchName}${main ? ` ${main.shown}` : ''}`;
    if (args.target === 'layers' && !l.length) return { ok: false, error: 'Select a layer — or Ctrl+Enter for a new adjustment layer' };
    return { ok: true, layers: l, main, preview: { summary: args.target === 'adjustment' ? `${what} on a new adjustment layer` : `${what} on ${l.length} layer(s)`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) { return host.call('quick.applyEffect', { compId: ctx.comp.id, layerIds: prepared.layers.map((x) => x.id), matchName: args.matchName, target: args.target, main: prepared.main ? { params: prepared.main.spec.params, value: prepared.main.value, shown: prepared.main.shown } : null }); },
  verify({ prepared, result }) {
    const m = prepared.main, set = (a) => !m || (a.set || []).length === m.spec.params.length && a.set.every((v) => same(v.value, m.value));
    const c = result.added.map((a) => ({ ok: a.count >= 1 && set(a), label: a.name, detail: `${a.effect} added (${a.count} effect${a.count === 1 ? '' : 's'} on the layer)${m ? ` · ${(a.set || []).map((v) => `${v.name} ${said(v.value)}`).join(', ')}` : ''}` }));
    result.skipped.forEach((s) => c.push({ ok: false, label: 'Skipped', detail: s }));
    return { ok: result.added.length > 0 && result.added.every(set), checks: c };
  },
  summarize(r) { const e = `${r.effect}${r.shown ? ` ${r.shown}` : ''}`; return r.target === 'adjustment' ? `${e} on a new adjustment layer` : `${e} on ${r.added.length} layer(s)${r.skipped.length ? ` · ${r.skipped.length} skipped` : ''}`; }
};

const applyPreset = {
  id: 'quick.applyPreset', version: '1.0.0', category: 'compositing', group: 'Quick Apply', name: 'Apply Animation Preset',
  description: 'Apply an After Effects animation preset (.ffx) to the selected layers.',
  keywords: ['preset', 'ffx', 'animation preset', 'apply', 'console', 'search'], icon: 'bolt',
  params: {
    path: { type: 'string', label: 'Preset', default: '', maxLength: 1000, required: true },
    presetName: { type: 'string', label: 'Name', default: '', maxLength: 200 }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.effects', 'modify.layers', 'modify.keyframes'], recovery: 'undo', ai: null,
  uses: { hostOps: ['quick.applyPreset'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply' },
  prepare(args, ctx) {
    if (!args.path) return { ok: false, error: 'Pick a preset' };
    return { ok: true, layers: ctx.layers, preview: { summary: `${args.presetName || 'Preset'} on ${ctx.layers.length} layer(s)`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) { return host.call('quick.applyPreset', { compId: ctx.comp.id, layerIds: prepared.layers.map((x) => x.id), path: args.path }); },
  verify({ result }) { return { ok: true, checks: [{ ok: true, label: result.preset, detail: `applied to ${result.layers.length} selected layer(s) by After Effects` }] }; },
  summarize(r) { return `${r.preset} on ${r.layers.length} layer(s)`; }
};

const runCommand = {
  id: 'quick.runCommand', version: '1.0.0', category: 'tools', group: 'Quick Apply', name: 'Run Menu Command',
  description: 'Run an After Effects menu command by its name.',
  keywords: ['menu', 'command', 'run', 'console', 'search'], icon: 'menu',
  params: { command: { type: 'string', label: 'Command', default: '', maxLength: 120, required: true } },
  // v1.49 it asks nothing about the comp, so nothing is read before it: one script instead of two
  requires: {}, contextFree: true, permissions: ['modify.layers'], recovery: 'undo', ai: null,
  uses: { hostOps: ['quick.runCommand'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Run' },
  prepare(args) { return args.command ? { ok: true, preview: { summary: `Run ${args.command}`, items: [] } } : { ok: false, error: 'Pick a command' }; },
  async execute({ args, host }) {
    const r = await host.call('quick.runCommand', { name: args.command });
    // v1.28.3 (the owner's recording): Camera Settings closed with its X still said Done
    if (/^(Camera|Light|Solid)(\.\.\.|\u2026)$/.test(args.command) && r.made === 0 || (/^New Composition(\.\.\.|\u2026)$/.test(args.command) && r.items === 0)) throw Object.assign(new Error('Its window was closed, so nothing was added'), { code: 'CANCELLED' });
    return r;
  },
  verify({ result }) { return { ok: !!result.ran, checks: [{ ok: true, label: result.ran, detail: 'run by After Effects' }] }; },
  summarize(r) { return r.ran; }
};

const setValue = {
  id: 'quick.setValue', version: '1.0.0', category: 'tools', group: 'Quick Apply', name: 'Set Opacity / Scale / Rotation',
  description: 'Give the selected layers one opacity, scale or rotation; an animated one gets a keyframe at the playhead.',
  keywords: ['opacity', 'scale', 'rotation', 'rotate', 'value', 'number', 'console'], icon: 'sliders',
  params: {
    prop: { type: 'enum', label: 'What', default: 'opacity', options: Object.keys(AM.VALUES).map((k) => ({ value: k, label: AM.VALUES[k].name })) },
    value: { type: 'number', label: 'Value', default: 100, min: -36000, max: 36000 }
  },
  requires: { comp: true, minLayers: 1 }, permissions: ['modify.layers', 'modify.keyframes'], recovery: 'undo', ai: null,
  uses: { hostOps: ['quick.setValue'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply', hidden: true, byNumber: true },
  prepare(args, ctx) {
    const s = AM.VALUES[args.prop], l = visual(ctx);
    if (args.value < s.min || args.value > s.max) return { ok: false, error: `${s.name} goes from ${s.min} to ${s.max}` };
    if (!l.length) return { ok: false, error: 'Select a layer' };
    return { ok: true, layers: l, spec: s, preview: { summary: `${s.name} ${AM.show(s, args.value)} on ${l.length} layer(s)`, items: [] } };
  },
  async execute({ args, ctx, prepared, host }) {
    return host.call('quick.setValue', { compId: ctx.comp.id, layerIds: prepared.layers.map((x) => x.id), matchName: prepared.spec.matchName, name: prepared.spec.name, value: args.value, shown: AM.show(prepared.spec, args.value) });
  },
  verify({ args, result }) {
    // a layer that is mirrored (a negative scale) stays mirrored
    const good = (v) => [].concat(v.after).every((x, i) => (args.prop === 'scale' && args.value > 0 ? same(Math.abs(x), args.value) && x * [].concat(v.before)[i] >= 0 : same(x, args.value)));
    const c = result.set.map((v) => ({ ok: good(v), label: v.name, detail: `${[].concat(v.before).map(said).join(', ')} → ${[].concat(v.after).map(said).join(', ')}${v.key ? ' (a keyframe at the playhead)' : ''}` }));
    result.skipped.forEach((s) => c.push({ ok: false, label: 'Skipped', detail: s }));
    return { ok: result.set.length > 0 && result.set.every(good), checks: c };
  },
  summarize(r) {
    const k = r.set.filter((v) => v.key).length;
    return `${r.name} ${r.shown} on ${r.set.length} layer(s)${k ? ` · ${k} with a keyframe at the playhead` : ''}${r.skipped.length ? ` · left out: ${r.skipped.join(', ')}` : ''}`;
  }
};

/* The engine is Smart Ease's own: the same targets, the same read-back, the same Restore. */
const easeKeys = {
  id: 'quick.easeKeys', version: '1.0.0', category: 'motion', group: 'Quick Apply', name: 'Easy Ease by Amount',
  description: 'After Effects’ Easy Ease on the selected keyframes, with the influence you choose.',
  keywords: ['easy ease', 'influence', 'keyframes', 'number'], icon: 'ease',
  params: {
    sides: { type: 'enum', label: 'Sides', default: 'both', options: [{ value: 'both', label: 'In + Out' }, { value: 'in', label: 'In' }, { value: 'out', label: 'Out' }] },
    influence: { type: 'number', label: 'Influence', default: 33.33, min: 0.1, max: 100, step: 0.1, unit: '%' }
  },
  requires: smartEase.requires, permissions: ['modify.keyframes'], recovery: 'undo+checkpoint', ai: null,
  uses: { hostOps: ['keyframes.applyEase', 'keyframes.restoreEase'], network: false }, compatibility: { minAE: '25.0' }, ui: { primaryLabel: 'Apply', hidden: true, byNumber: true },
  prepare: (args, ctx) => smartEase.prepare({ influenceIn: args.influence, influenceOut: args.influence, sides: args.sides, scope: 'selected' }, ctx),
  async execute({ args, prepared: p, host }) { return host.call('keyframes.applyEase', { compId: p.compId, label: `MOE: Easy Ease ${args.influence}%`, targets: p.targets, easeIn: p.easeIn, easeOut: p.easeOut }); },
  verify: smartEase.verify, checkpoint: smartEase.checkpoint, restore: smartEase.restore, summarize: smartEase.summarize
};

module.exports = { applyEffect, applyPreset, runCommand, setValue, easeKeys };
