'use strict';
/**
 * v1.14 Title (docs/features/TEXT_TITLES.md): a text title's whole life — In · Hold · Out — as named Text Animators
 * with real keyframes, from features/text/titles.js (pure, the previews draw the same plan). One plan = one Ctrl+Z.
 */
const TL = require('./titles');
const { hasArabic } = require('../brand/brands');
const { plan } = require('../../core/host/plan');

function textLayers(ctx) {
  const all = (ctx.layers || []).filter((l) => l.type === 'text');
  return { usable: all.filter((l) => !l.locked), locked: all.filter((l) => l.locked) };
}
const textOf = (l) => (typeof l.text === 'string' ? l.text : (l.text && l.text.text) || '');
const snap = (t, fd) => Math.round(t / fd) * fd;

/** The accent: the colour you chose, else the active client's accent, else the presets' own orange. */
function accentOf(args, services) {
  if (args.accentColor && TL.hexRgb(args.accentColor) && String(args.accentColor).toUpperCase() !== TL.ACCENT) return args.accentColor;
  try {
    const brand = services && services.store && services.brands ? require('../brand/kit').activeBrand(services.store, services.brands) : null;
    const r = brand ? require('../brand/applyAll').brandRoles(brand) : null;
    if (r && r.accent && r.accent.hex) return r.accent.hex;
  } catch (e) { /* no client */ }
  return TL.ACCENT;
}

const title = {
  id: 'text.title',
  version: '1.0.0',
  category: 'text',
  group: 'Animate',
  name: 'Text Title',
  description: 'A text title\'s whole life in one go — it comes in, holds, and leaves — as named Text Animators with real keyframes: Glide, Rise, Lead In, Zoom Words, Flip Up, Lift, Wave Rise, Pop Letters, Jitter Drop, Blur Slide, Depth Burst. One Motion Ease for the whole title, the Hold can run to the layer\'s end, and an optional accent colour sweeps across the words.',
  keywords: ['title', 'text', 'in out', 'hold', 'reveal', 'exit', 'kinetic', 'typography', 'accent', 'colour sweep', 'glide', 'rise', 'flip', 'zoom', 'pop', 'jitter', 'blur', 'عنوان', 'نص', 'دخول', 'خروج'],
  icon: 'type',
  params: {
    titleId: { type: 'enum', label: 'Title', tileFixed: true, default: 'glide', options: TL.TITLES.map((t) => ({ value: t.id, label: t.name })) },
    reveal: { type: 'number', label: 'Reveal', min: 0.1, max: 6, step: 0.05, default: 1.2, unit: 's', description: 'How long it takes to come in' },
    hold: { type: 'number', label: 'Hold', min: 0, max: 30, step: 0.05, default: 1, unit: 's', description: 'How long it stays (when the Out does not run to the layer\'s end)' },
    exit: { type: 'number', label: 'Exit', min: 0.1, max: 6, step: 0.05, default: 0.8, unit: 's', description: 'How long it takes to leave' },
    ease: { type: 'number', label: 'Motion Ease', min: 0, max: 100, step: 1, default: 55, unit: '%', description: '0 = even speed · 100 = a strong ease in and out (the whole title)' },
    out: { type: 'boolean', label: 'Out', default: true, description: 'Off: it comes in and stays' },
    until: { type: 'enum', label: 'Leaves', default: 'hold', options: [{ value: 'hold', label: 'After Hold' }, { value: 'layer', label: 'At layer end' }], description: 'At layer end: the Out finishes on the layer\'s Out point (the Hold fills the rest)' },
    distance: { type: 'number', label: 'Distance', min: 0, max: 300, step: 1, default: 100, unit: '%', description: 'Scales how far it moves', advanced: true },
    accent: { type: 'boolean', label: 'Accent sweep', default: false, description: 'A colour sweeps across the words as they come in, leaves a tint, and goes with the Out' },
    accentColor: { type: 'string', label: 'Accent', default: TL.ACCENT, maxLength: 7, description: 'Its colour (#RRGGBB) — the active client\'s accent when left as it is' },
    spread: { type: 'number', label: 'Tint', min: -100, max: 100, step: 1, default: 60, unit: '%', description: 'Where the sweep rests during the Hold: lower leaves more of the words in the accent' },
    placement: { type: 'enum', label: 'Starts', default: 'auto', advanced: true, options: [{ value: 'auto', label: 'Playhead' }, { value: 'layerStart', label: 'Layer start' }], description: 'Playhead: at the time indicator (or the layer\'s In point when that is later)' }
  },
  requires: { comp: true, minLayers: 1 },
  permissions: ['modify.layers'],
  recovery: 'undo+checkpoint',
  ai: { callable: true, hint: 'A whole text title (in, hold, out) on text layers: titleId glide / rise / lead / zoom / flip / lift / wave / pop / jitter / blurslide / burst; reveal, hold, exit seconds; ease 0–100; accent sweep optional.' },
  uses: { hostOps: ['text.applyAnimator', 'text.removeAnimator'], network: false },
  compatibility: { minAE: '25.0' },
  ui: { primaryLabel: 'Apply' },

  prepare(args, ctx, services) {
    const T = TL.byId(args.titleId);
    if (!T) return { ok: false, error: 'Choose a title' };
    const t = textLayers(ctx);
    if (!t.usable.length) return { ok: false, error: t.locked.length ? 'Selected text layers are locked' : 'Select text layers' };
    if (args.accent && !TL.hexRgb(args.accentColor || TL.ACCENT)) return { ok: false, error: 'Accent: a colour as #RRGGBB' };
    const fd = ctx.comp.frameDuration || 1 / 30;
    const accentColor = args.accent ? accentOf(args, services) : null;
    const notes = [];
    const layers = [];
    for (const l of t.usable) {
      const arabic = hasArabic(textOf(l));
      const start = snap(args.placement === 'layerStart' ? l.inPoint : Math.max(ctx.comp.time, l.inPoint), fd);
      let hold = args.hold;
      if (args.out && args.until === 'layer') hold = Math.max(0, l.outPoint - start - args.reveal - args.exit);
      const built = TL.build(T, { reveal: args.reveal, hold, exit: args.out ? args.exit : 0, ease: args.ease, distance: args.distance, accent: args.accent, accentColor, spread: args.spread, arabic, fd });
      if (built.switchedToWords && !notes.some((n) => /Arabic/.test(n))) notes.push('Arabic text: by words, so letters stay joined');
      const end = start + built.timing.end;
      if (args.out && end > l.outPoint + fd / 2) notes.push(`${l.name}: the Out ends at ${end.toFixed(2)} s, after the layer ends (${l.outPoint.toFixed(2)} s)`);
      layers.push({ layerId: l.id, name: l.name, start, built });
    }
    const b0 = layers[0].built;
    const names = b0.animators.map((a) => a.name);
    return {
      ok: true, title: T, layers, fd, names, accentColor,
      preview: {
        summary: `${T.name} on ${layers.length} text layer${layers.length > 1 ? 's' : ''} · in ${args.reveal}s${args.out ? ` · out ${args.exit}s` : ''}`,
        items: [
          `Animators: ${names.join(', ')}`,
          ...layers.map((L) => `${L.name}: ${L.start.toFixed(2)} → ${(L.start + L.built.timing.end).toFixed(2)} s`),
          ...(accentColor ? [`Accent sweep ${accentColor}`] : []),
          ...notes,
          ...t.locked.map((l) => `Skipped: ${l.name} (locked)`)
        ]
      }
    };
  },

  explain(args, ctx, p) {
    if (!p || !p.ok) return {};
    return { writes: p.names, warnings: p.preview.items.filter((x) => /after the layer ends/.test(x)) };
  },

  async execute({ ctx, prepared, host }) {
    // one plan: the title's earlier animators go first (a title that had a Drift and now has none must not keep it),
    // then one step per animator and layer — one host call, one Ctrl+Z (ONE_UNDO.md)
    const P = plan(host, `MOE: ${prepared.title.name}`);
    const stale = [];
    for (const L of prepared.layers) for (const n of TL.ALL_NAMES) if (!L.built.animators.some((a) => a.name === n)) stale.push({ layerId: L.layerId, name: n });
    if (stale.length) P.add('text.removeAnimator', { compId: ctx.comp.id, items: stale });
    const refs = [];
    for (const L of prepared.layers) {
      for (const A of L.built.animators) {
        refs.push({ L, A, ref: P.add('text.applyAnimator', { compId: ctx.comp.id, label: `MOE: ${prepared.title.name}`, name: A.name, spec: A.spec, layers: [{ layerId: L.layerId, startTime: L.start }] }) });
      }
    }
    await P.commit();
    return { items: refs.map(({ L, A, ref }) => ({ layerId: L.layerId, layer: L.name, name: A.name, want: A.spec.keys.list, start: L.start, got: (ref.value() || { layers: [] }).layers[0] })) };
  },

  verify({ prepared, result }) {
    const half = (prepared.fd || 1 / 30) / 2 + 1e-6;
    const checks = result.items.map((it) => {
      const g = it.got;
      if (!g) return { ok: false, label: `${it.layer} › ${it.name}`, detail: 'not written' };
      if (g.skipped) return { ok: false, label: `${it.layer} › ${it.name}`, detail: g.skipped };
      const off = [];
      if (g.keys !== it.want.length) off.push(`${g.keys} key(s), wanted ${it.want.length}`);
      else {
        const a = it.start + it.want[0].t, b = it.start + it.want[it.want.length - 1].t;
        // keys on the same frame merge in After Effects — the plan never puts two on one frame (tests check it)
        if (Math.abs(g.firstKey - a) > half || Math.abs(g.lastKey - b) > half) off.push(`keys at ${g.firstKey.toFixed(2)}–${g.lastKey.toFixed(2)} s, wanted ${a.toFixed(2)}–${b.toFixed(2)} s`);
        if (g.keyValues) it.want.forEach((k, i) => { if (Math.abs(Number(g.keyValues[i]) - k.v) > 1e-3) off.push(`key ${i + 1} = ${g.keyValues[i]}, wanted ${k.v}`); });
      }
      const ok = !off.length;
      return { ok, label: `${it.layer} › ${it.name}`, detail: ok ? `${g.keys} keys ${g.firstKey.toFixed(2)}–${g.lastKey.toFixed(2)} s · ${g.props} propert${g.props === 1 ? 'y' : 'ies'}${g.hiddenSkipped && g.hiddenSkipped.length ? ` (hidden by After Effects: ${g.hiddenSkipped.join(', ')})` : ''}` : off.join(' · ') };
    });
    return { ok: checks.length > 0 && checks.every((c) => c.ok), checks };
  },

  checkpoint({ result, ctx }) {
    return { compId: ctx.comp.id, items: result.items.filter((i) => i.got && !i.got.skipped).map((i) => ({ layerId: i.layerId, name: i.name })) };
  },
  async restore({ data, host }) { return host.call('text.removeAnimator', data); },
  summarize(result, v) { const n = new Set(result.items.map((i) => i.layerId)).size; return v.ok ? `Title on ${n} text layer(s)` : 'Title finished with problems'; }
};

module.exports = { title, accentOf };
