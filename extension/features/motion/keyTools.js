'use strict';
/**
 * v1.20 key timing tools (docs/features/KEY_TIMING.md — the owner chose all four from the list):
 *   motion.keysToPlayhead  the selected keys move together so the first one sits on the playhead
 *   motion.spaceKeys       the selected keys keep their first and last time; the ones between land at equal steps
 *   motion.offsetKeys      the selected keys move N frames later (Shift ×10, Alt earlier)
 *   motion.randomTiming    each selected layer starts a random number of frames later (a seed gives the same result)
 *
 * The maths is features/motion/keyPlan.js (pure, tested). The key tools read every property first (keys.snapshot,
 * which changes nothing), plan, refuse a collision before writing, then write ALL properties in ONE keys.rebuild — one
 * Ctrl+Z — and read back. A snapshot keeps value, ease, interpolation and spatial tangents: only the times change.
 * Random Timing moves layer start times (layers.setStartTimes), like Stagger: the keys travel with the layer.
 */
const KP = require('./keyPlan');

const fdOf = (ctx) => ctx.comp.frameDuration || (1 / (ctx.comp.frameRate || 25));
const near = (a, b, fd) => Math.abs(a - b) < fd * 0.51;
const label = (i) => (i.layerName ? `${i.layerName} › ${i.name}` : i.name);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The keyed properties of the selection, with the keys that move (selected ones, or all when none is selected). */
function targetsOf(ctx, min) {
  return (ctx.properties || []).filter((p) => p.numKeys >= min).map((p) => ({ address: p.address, name: p.name, keys: (p.selectedKeys || []).length ? p.selectedKeys : null, count: (p.selectedKeys || []).length || p.numKeys }));
}

/** One shape for the three key tools: read → plan → one write → read back. `plan(snapshot, keys, args, ctx, fd)`. */
function keyTool(def) {
  return Object.assign({
    version: '1.0.0', category: 'motion', group: 'Timing',
    requires: { comp: true }, permissions: ['modify.keyframes'], recovery: 'undo+checkpoint',
    uses: { hostOps: ['keys.snapshot', 'keys.rebuild'], network: false }, compatibility: { minAE: '25.0' },
    async execute({ args, ctx, prepared, host }) {
      const fd = fdOf(ctx);
      const read = await host.call('keys.snapshot', { compId: ctx.comp.id, items: prepared.targets.map((t) => ({ address: t.address })) });
      const items = read.items.map((it, n) => {
        const r = def.plan(it.snapshot, prepared.targets[n].keys, args, ctx, fd);
        return { address: it.address, name: it.name, layerName: it.layerName, before: it.snapshot, after: r.ok ? r.snapshot : null, skipped: r.ok ? '' : r.error, note: r };
      });
      const write = items.filter((i) => i.after);
      if (!write.length) return { items, fd };
      await host.call('keys.rebuild', { compId: ctx.comp.id, label: def.undoLabel, items: write.map((i) => ({ address: i.address, snapshot: i.after })) });
      const back = await host.call('keys.snapshot', { compId: ctx.comp.id, items: write.map((i) => ({ address: i.address })) });
      write.forEach((i, n) => { i.read = back.items[n].snapshot; });
      return { items, fd };
    },
    verify({ result }) {
      const checks = result.items.map((i) => {
        if (!i.after) return { ok: false, label: label(i), detail: i.skipped };
        const ok = !!i.read && i.read.length === i.after.length && i.read.every((k, n) => near(k.t, i.after[n].t, result.fd));
        return { ok, label: label(i), detail: ok ? def.detail(i, result.fd) : 'the keys read back do not match the plan' };
      });
      return { ok: checks.some((c) => c.ok), checks };
    },
    checkpoint({ result, ctx }) { return { compId: ctx.comp.id, items: result.items.filter((i) => i.after).map((i) => ({ address: i.address, snapshot: i.before })) }; },
    async restore({ data, host }) { return host.call('keys.rebuild', Object.assign({ label: 'MOE: Restore Keyframes' }, data)); },
    summarize(result) {
      const n = result.items.filter((i) => i.after).length, s = result.items.length - n;
      const why = s ? ` · ${s} skipped (${result.items.find((i) => !i.after).skipped})` : '';
      return `${def.done} on ${plural(n, 'property', 'properties')}${why}`;
    }
  }, def.tool);
}

const keysToPlayhead = keyTool({
  undoLabel: 'MOE: Keys to Playhead', done: 'Keys moved to the playhead',
  plan: (snap, keys, args, ctx, fd) => KP.toPlayhead(snap, keys, ctx.comp.time, fd),
  detail: (i, fd) => { const f = Math.round(i.note.shift / fd); return `${i.read.length} keys · ${f > 0 ? '+' : ''}${f}f, to the playhead`; },
  tool: {
    id: 'motion.keysToPlayhead', name: 'Keys to Playhead',
    description: 'Moves the selected keys together, so the first one sits on the playhead. Their spacing, values and ease stay. No keys selected: all the keys of the selected properties.',
    keywords: ['keys to playhead', 'move keys', 'shift keys', 'start at playhead', 'snap keys to time', 'keyframes to cti', 'تحريك المفاتيح', 'للمؤشر', 'عند المؤشر'],
    icon: 'keysToPlayhead', params: {},
    ai: { callable: true, hint: 'Move the selected keys so the first selected key is at the playhead (spacing kept).' },
    ui: { primaryLabel: 'Move' },
    prepare(args, ctx) {
      const t = targetsOf(ctx, 1);
      if (!t.length) return { ok: false, error: 'Select keys, or properties with keys' };
      return { ok: true, targets: t, preview: { summary: `${plural(t.reduce((n, x) => n + x.count, 0), 'key', 'keys')} on ${plural(t.length, 'property', 'properties')} → first key at ${ctx.comp.time.toFixed(2)} s`, items: t.map((x) => `${x.name}: ${x.keys ? `${x.count} selected` : 'all keys'}`) } };
    }
  }
});

const spaceKeys = keyTool({
  undoLabel: 'MOE: Space Keys Evenly', done: 'Keys spaced evenly',
  plan: (snap, keys, args, ctx, fd) => KP.spaceEvenly(snap, keys, fd),
  detail: (i, fd) => `${i.read.length} keys · one every ${Math.round(i.note.step / fd)}f (${i.note.step.toFixed(2)} s) · first and last stay`,
  tool: {
    id: 'motion.spaceKeys', name: 'Space Keys Evenly',
    description: 'The first and the last selected key stay; the keys between them land at equal steps. Values and ease stay. Works on each property on its own; three keys or more.',
    keywords: ['space evenly', 'distribute keys', 'even spacing', 'equal timing', 'spread keys', 'توزيع المفاتيح', 'بالتساوي', 'مسافات متساوية'],
    icon: 'spaceKeys', params: {},
    ai: { callable: true, hint: 'Space the selected keys at equal time steps between the first and the last.' },
    ui: { primaryLabel: 'Space' },
    prepare(args, ctx) {
      const t = targetsOf(ctx, 3).filter((x) => x.count >= 3);
      if (!t.length) return { ok: false, error: 'Select three keys or more on a property' };
      return { ok: true, targets: t, preview: { summary: `${plural(t.length, 'property', 'properties')} · the first and last key stay, the rest at equal steps`, items: t.map((x) => `${x.name}: ${x.count} keys`) } };
    }
  }
});

const offsetKeys = keyTool({
  undoLabel: 'MOE: Offset Keys', done: 'Keys offset',
  plan: (snap, keys, args, ctx, fd) => KP.offset(snap, keys, args.frames, fd),
  detail: (i) => `${i.read.length} keys · ${i.note.frames > 0 ? '+' : ''}${i.note.frames}f`,
  tool: {
    id: 'motion.offsetKeys', name: 'Offset Keys',
    description: 'Moves the selected keys a number of frames later, or earlier with a negative number. Shift-click: 10 frames. Alt-click: 1 frame earlier. Values and ease stay. No keys selected: all the keys of the selected properties.',
    keywords: ['offset keys', 'nudge keys', 'move keys by frames', 'shift keys', 'later', 'earlier', 'زحزحة المفاتيح', 'تأخير', 'تقديم', 'فريم'],
    icon: 'offsetKeys',
    params: { frames: { type: 'integer', label: 'Frames', min: -600, max: 600, step: 1, default: 1, unit: 'f', description: 'Positive = later, negative = earlier' } },
    ai: { callable: true, hint: 'Move the selected keys a number of frames (negative = earlier).' },
    ui: { primaryLabel: 'Offset' },
    prepare(args, ctx) {
      const t = targetsOf(ctx, 1);
      if (!t.length) return { ok: false, error: 'Select keys, or properties with keys' };
      if (!args.frames) return { ok: false, error: '0 frames changes nothing' };
      return { ok: true, targets: t, preview: { summary: `${plural(t.reduce((n, x) => n + x.count, 0), 'key', 'keys')} ${args.frames > 0 ? 'later' : 'earlier'} by ${Math.abs(args.frames)}f`, items: t.map((x) => `${x.name}: ${x.keys ? `${x.count} selected` : 'all keys'}`) } };
    }
  }
});

const randomTiming = {
  id: 'motion.randomTiming', version: '1.0.0', category: 'motion', group: 'Timing', name: 'Random Timing',
  description: 'Each selected layer starts a random number of frames later, up to the Range — an organic scatter instead of an even Stagger. The earliest layer stays; the same seed always gives the same result. The keys travel with each layer.',
  keywords: ['random timing', 'random offset', 'scatter', 'organic', 'jitter time', 'random stagger', 'randomize', 'عشوائي', 'توقيت عشوائي', 'بعثرة'],
  icon: 'randomTiming',
  params: {
    range: { type: 'integer', label: 'Range', min: -300, max: 300, step: 1, default: 12, unit: 'f', description: 'Up to this many frames later (negative: earlier)' },
    seed: { type: 'integer', label: 'Seed', min: 0, max: 99999, default: 1, description: 'Another seed, another scatter' }
  },
  requires: { comp: true, minLayers: 2 }, permissions: ['modify.layers'], recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'Scatter the selected layers in time by a random number of frames (range, seed).' },
  uses: { hostOps: ['layers.setStartTimes'], network: false }, compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Scatter' },
  prepare(args, ctx) {
    const fd = fdOf(ctx);
    const use = (ctx.layers || []).filter((l) => !l.locked);
    if (use.length < 2) return { ok: false, error: 'Select 2 unlocked layers or more' };
    if (!args.range) return { ok: false, error: 'A range of 0 frames changes nothing' };
    const moves = KP.randomOffsets(use, args.range, args.seed, fd).map((m) => Object.assign(m, { layerIndex: (use.find((l) => l.id === m.layerId) || {}).index }));
    const locked = (ctx.layers || []).filter((l) => l.locked);
    return { ok: true, compId: ctx.comp.id, moves, preview: { summary: `${moves.length} layers scattered over ${Math.abs(args.range)}f · seed ${args.seed}`, items: [...moves.map((m) => `${m.name}: ${m.frames ? `${m.frames > 0 ? '+' : ''}${m.frames}f` : 'stays'}`), ...(locked.length ? [`Skipped (locked): ${locked.map((l) => l.name).join(', ')}`] : [])] } };
  },
  async execute({ prepared, host }) {
    return host.call('layers.setStartTimes', { compId: prepared.compId, label: 'MOE: Random Timing', layers: prepared.moves.map((m) => ({ layerId: m.layerId, layerIndex: m.layerIndex, startTime: m.startTime })) });
  },
  verify({ prepared, result }) {
    const checks = result.layers.map((r) => {
      const want = prepared.moves.find((m) => m.layerId === r.layerId);
      if (r.skipped) return { ok: false, label: r.name, detail: `skipped: ${r.skipped}` };
      const ok = Math.abs(r.after - want.startTime) < 1e-6;
      return { ok, label: r.name, detail: ok ? `${want.frames ? `${want.frames > 0 ? '+' : ''}${want.frames}f` : 'stays'} · starts ${r.after.toFixed(2)} s` : `expected ${want.startTime.toFixed(4)} s, got ${r.after.toFixed(4)} s` };
    });
    return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
  },
  checkpoint({ result, ctx }) { return { compId: ctx.comp.id, layers: result.layers.filter((r) => !r.skipped).map((r) => ({ layerId: r.layerId, startTime: r.before })) }; },
  async restore({ data, host }) { return host.call('layers.setStartTimes', { compId: data.compId, label: 'MOE: Restore Timing', layers: data.layers }); },
  summarize(result) { return `${result.layers.filter((l) => !l.skipped).length} layers scattered in time`; }
};

module.exports = { keysToPlayhead, spaceKeys, offsetKeys, randomTiming, targetsOf };
