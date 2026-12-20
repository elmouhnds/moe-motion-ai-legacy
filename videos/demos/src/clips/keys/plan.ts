// The tools' own maths (extension/features/motion/keyPlan.js) — the same functions the panel runs before it writes.
import KP0 from '../../../../../extension/features/motion/keyPlan.js';
import SCENE from '../../../capture/keys-scene.json';
import layout from '../../../public/panel/keys/layout.json';
import {TRow} from '../../kit/Timeline';
import {PanelShots} from '../../kit/ClipE';
import {mix} from '../../kit/ease';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const KP: any = KP0; // plain JS: results are checked at run time (a refused plan throws)

export const FPS_AE = SCENE.fps; // the preview comp (HERO_Title_v03) runs at 25 fps
export const FD = 1 / FPS_AE;

/** The real panel's key row (capture/keys.js): the idle shot, the lit shots, the toasts and the buttons' boxes. */
const toastW: Record<string, number> = {};
for (const [k, v] of Object.entries(layout.toasts)) if (k.endsWith(':size')) toastW['toast-' + k.replace(':size', '')] = (v as {w: number}).w;
export const PANEL: PanelShots = {dir: 'panel/keys', w: layout.grid.w, h: layout.grid.h, buttons: layout.buttons, idle: 'grid', toastW};

type Snap = {t: number}[];
const snap = (times: number[]): Snap => times.map((t) => ({t}));
const fmtF = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)} f`;
const split = (ref: string) => {const [layer, prop] = ref.split('/'); return {layer, prop};};

/** Keys to Playhead: every property's first key goes to the playhead (1.2 s); the spacing stays. */
export const toPlayhead = (() => {
  const sc = SCENE.toPlayhead;
  const rows = Object.entries(sc.props).map(([ref, times]) => {
    const r = KP.toPlayhead(snap(times as number[]), null, sc.time, FD);
    if (!r.ok) throw new Error(`toPlayhead ${ref}: ${r.error}`);
    return {ref, before: times as number[], after: r.snapshot.map((k: {t: number}) => k.t), frames: Math.round(r.shift / FD)};
  });
  return {
    time: sc.time,
    rows: (p: number): TRow[] => rows.map((r) => ({...split(r.ref), keys: r.before.map((t, i) => ({t: mix(p, t, r.after[i]), from: t, sel: true})),
      chip: {text: fmtF(r.frames), o: Math.max(0, (p - 0.55) / 0.45)}})),
  };
})();

/** Space Keys Evenly: Title › Position's five keys; the first and last stay, the three between land at equal steps. */
export const spaceEvenly = (() => {
  const sc = SCENE.spaceEvenly;
  const [ref, times] = Object.entries(sc.props)[0] as [string, number[]];
  const r = KP.spaceEvenly(snap(times), null, FD);
  if (!r.ok) throw new Error('spaceEvenly: ' + r.error);
  const after: number[] = r.snapshot.map((k: {t: number}) => k.t);
  // the unselected properties, as the preview comp holds them (dev/preview-fixture.js), drawn dim: they do not move
  const still: [string, number[]][] = [['Title/Scale', [0, 0.6]], ['Subtitle/Opacity', [0.2, 0.8]]];
  return {
    step: r.step as number, after,
    rows: (p: number): TRow[] => [
      {...split(ref), keys: times.map((t, i) => ({t: mix(p, t, after[i]), from: t, sel: true})), gaps: 1},
      ...still.map(([s, ts]) => ({...split(s), keys: ts.map((t) => ({t, sel: false}))})),
    ],
  };
})();

/** Offset Keys: click +1 f, Shift +10 f, Alt −1 f — three runs, each from where the last one left the keys. */
export const offset = (() => {
  const sc = SCENE.offset;
  const moves = [1, 10, -1];
  const refs = Object.keys(sc.props);
  const states: number[][][] = [refs.map((r) => (sc.props as Record<string, number[]>)[r])];
  for (const m of moves) states.push(states[states.length - 1].map((times, j) => {
    const r = KP.offset(snap(times), null, m, FD);
    if (!r.ok) throw new Error(`offset ${refs[j]} ${m}: ${r.error}`);
    return r.snapshot.map((k: {t: number}) => k.t);
  }));
  return {
    moves, states,
    rows: (p: number[]): TRow[] => refs.map((ref, j) => {
      let s = 0; while (s < p.length - 1 && p[s] >= 1) s++; // the step in progress (or the last one)
      const a = states[s][j], b = states[s + 1][j], q = p[s];
      const done = p.filter((x) => x > 0).length;
      return {...split(ref), keys: a.map((t, i) => ({t: mix(q, t, b[i]), from: t, sel: true})),
        chip: done ? {text: fmtF(moves[done - 1]), o: Math.max(0, Math.min(1, (p[done - 1] - 0.3) / 0.4))} : undefined};
    }),
  };
})();

/** Random Timing: each selected layer starts a random number of frames later (Range 12 f, Seed 1); the earliest stays. */
export const random = (() => {
  const sc = SCENE.random;
  const shot = layout.layers.random;
  const pick = ['Title', 'Subtitle', 'Logo', 'Light Sweep']; // the preview comp's selected layers (BG is not selected)
  const layers = shot.before.filter((l) => pick.includes(l.name));
  const moves = KP.randomOffsets(layers.map((l) => ({id: l.id, name: l.name, startTime: l.startTime})), sc.range, sc.seed, FD);
  // the mock's own run (capture/keys.js) must give the same start times as the maths — the clip refuses to build otherwise
  for (const m of moves) {
    const got = shot.after.find((l) => l.id === m.layerId);
    if (!got || Math.abs(got.startTime - m.startTime) > 1e-6) throw new Error(`random: ${m.name} ${m.startTime} ≠ panel ${got && got.startTime}`);
  }
  // each layer's own keys (layer time), as the preview comp holds them: they travel with the layer
  const own: Record<string, number[]> = {Title: [0, 0.6, 1.2], Subtitle: [0.2, 0.8], Logo: [], 'Light Sweep': []};
  return {
    moves, range: sc.range, seed: sc.seed,
    rows: (p: number): TRow[] => moves.map((m: {name: string; from: number; startTime: number; frames: number}) => {
      const st = mix(p, m.from, m.startTime);
      return {layer: m.name, prop: own[m.name].length ? `${own[m.name].length} keys` : 'no keys', bar: {start: st, from: m.from},
        keys: own[m.name].map((t) => ({t: st + t, from: m.from + t, sel: false})),
        chip: {text: m.frames ? fmtF(m.frames) : 'stays', o: Math.max(0, (p - 0.55) / 0.45)}};
    }),
  };
})();

/* ---- Batch 3: Stagger · Reverse · Mirror · Clone — the clip shows what the tool wrote on the MOCK host (capture/keys.js
 *      reads every layer's start time and Transform keys back after the real click), never a guess. ---- */
type KeyShot = {t: number; v: number | number[]; s: boolean};
type LayerShot = {id: number; name: string; startTime: number; keys?: Record<string, KeyShot[]>};
const shots = layout.layers as unknown as Record<string, {before: LayerShot[]; after: LayerShot[]}>;
const same = (a: KeyShot['v'], b: KeyShot['v']) => JSON.stringify(a) === JSON.stringify(b);
const PROPS: [string, string][] = [['Title', 'Position'], ['Title', 'Scale'], ['Subtitle', 'Opacity']];
const keysOf = (ls: LayerShot[], layer: string, prop: string) => (ls.find((l) => l.name === layer)?.keys || {})[prop] || [];

/** Stagger: each selected layer starts N frames after the one above (default 2 f, top → bottom). */
export const stagger = (() => {
  const s = shots.stagger;
  const pick = ['Title', 'Subtitle', 'Logo', 'Light Sweep'];
  const own: Record<string, number[]> = {Title: [0, 0.6, 1.2], Subtitle: [0.2, 0.8], Logo: [], 'Light Sweep': []};
  const moves = pick.map((name) => {
    const a = s.before.find((l) => l.name === name)!, b = s.after.find((l) => l.name === name)!;
    return {name, from: a.startTime, to: b.startTime, frames: Math.round((b.startTime - a.startTime) / FD)};
  });
  const step = moves[1].frames;
  return {
    step,
    rows: (p: number): TRow[] => moves.map((m) => {
      const st = mix(p, m.from, m.to);
      return {layer: m.name, prop: own[m.name].length ? `${own[m.name].length} keys` : 'no keys', bar: {start: st, from: m.from},
        keys: own[m.name].map((t) => ({t: st + t, from: m.from + t, sel: false})),
        chip: {text: m.frames ? fmtF(m.frames) : 'first', o: Math.max(0, (p - 0.55) / 0.45)}};
    }),
  };
})();

/** Reverse: the keys play backwards — times mirrored inside their span, values swapped (labels follow the values). */
export const reverse = (() => {
  const s = shots.reverse;
  const rows = PROPS.map(([layer, prop]) => {
    const a = keysOf(s.before, layer, prop), b = keysOf(s.after, layer, prop);
    if (a.length !== b.length || !a.length) throw new Error(`reverse ${layer}/${prop}: ${a.length} → ${b.length} keys`);
    // where did each original key go? the key that now holds its value
    const to = a.map((k) => b.find((x) => same(x.v, k.v))!.t);
    return {layer, prop, a, to};
  });
  return {
    rows: (p: number): TRow[] => rows.map((r) => ({layer: r.layer, prop: r.prop,
      keys: r.a.map((k, i) => ({t: mix(p, k.t, r.to[i]), from: k.t, sel: r.prop === 'Position', label: String(i + 1)}))})),
  };
})();

/** Mirror / Clone: the selected keys pasted at the playhead — mirrored (back to the start) or as they are. */
const pasted = (id: 'mirror' | 'clone') => {
  const s = shots[id];
  const a = keysOf(s.before, 'Title', 'Position'), b = keysOf(s.after, 'Title', 'Position');
  const added = b.filter((k) => !a.some((x) => Math.abs(x.t - k.t) < 1e-6));
  if (added.length !== a.length) throw new Error(`${id}: ${added.length} keys pasted`);
  const label = (k: KeyShot) => String(a.findIndex((x) => same(x.v, k.v)) + 1) + '′';
  return {
    time: (SCENE as Record<string, {time?: number}>)[id].time || 0, added: added.map((k) => k.t),
    rows: (p: number): TRow[] => [
      {layer: 'Title', prop: 'Position', keys: [
        ...a.map((k, i) => ({t: k.t, sel: b.find((x) => Math.abs(x.t - k.t) < 1e-6)!.s, label: String(i + 1)})),
        ...added.map((k, j) => ({t: k.t, sel: k.s, label: label(k), o: Math.max(0, Math.min(1, p * added.length - j * 0.6))})),
      ]},
      ...PROPS.slice(1).map(([layer, prop]) => ({layer, prop, keys: keysOf(s.before, layer, prop).map((k) => ({t: k.t, sel: false}))})),
    ],
  };
};
export const mirror = pasted('mirror');
export const clone = pasted('clone');

/* ---- Batch 4: Retime · Copy / Paste Motion (read back from the mock, like batch 3) ---- */

/** Retime (75 %): every selected property's keys stretch around its first key — faster, ease kept, on frames. */
export const retime = (() => {
  const s = shots.retime;
  const rows = PROPS.map(([layer, prop]) => {
    const a = keysOf(s.before, layer, prop), b = keysOf(s.after, layer, prop);
    if (a.length !== b.length || !a.length) throw new Error(`retime ${layer}/${prop}: ${a.length} → ${b.length}`);
    return {layer, prop, a: a.map((k) => k.t), b: b.map((k) => k.t)};
  });
  const pct = Math.round(((rows[0].b[rows[0].b.length - 1] - rows[0].b[0]) / (rows[0].a[rows[0].a.length - 1] - rows[0].a[0])) * 100);
  return {
    pct,
    rows: (p: number): TRow[] => rows.map((r) => ({layer: r.layer, prop: r.prop, keys: r.a.map((t, i) => ({t: mix(p, t, r.b[i]), from: t, sel: true})),
      chip: {text: `${Math.round(((r.b[r.b.length - 1] - r.b[0]) / (r.a[r.a.length - 1] - r.a[0])) * 100)} %`, o: Math.max(0, (p - 0.55) / 0.45)}})),
  };
})();

/** Copy Motion on Logo, then Paste Motion on Subtitle + Light Sweep at the playhead (Position pasted as a move). */
export const copyPaste = (() => {
  const c = shots.copy, s = shots.paste;
  const src: [string, string][] = [['Logo', 'Position'], ['Logo', 'Scale']];
  const dst = ['Subtitle', 'Light Sweep'];
  const srcRows = src.map(([layer, prop]) => ({layer, prop, keys: keysOf(c.after, layer, prop)}));
  const dstRows = dst.map((layer) => {
    const pos = keysOf(s.after, layer, 'Position');
    if (pos.length !== srcRows[0].keys.length) throw new Error(`paste ${layer}: ${pos.length} Position keys`);
    const st = s.before.find((l) => l.name === layer)!;
    return {layer, keys: pos, scale: keysOf(s.after, layer, 'Scale').length, start: st};
  });
  const time = (SCENE as Record<string, {time?: number}>).paste.time || 0;
  // the move each target got: its own Position, offset like the source's (read back, not computed)
  const dy = (k: KeyShot[]) => Math.round((k[k.length - 1].v as number[])[1] - (k[0].v as number[])[1]);
  return {
    time, move: dy(srcRows[0].keys), moves: dstRows.map((r) => dy(r.keys)),
    rows: (p: number[]): TRow[] => [
      ...srcRows.map((r) => ({layer: r.layer, prop: r.prop, keys: r.keys.map((k) => ({t: k.t, sel: true})),
        chip: r.prop === 'Position' ? {text: 'copied', o: Math.max(0, Math.min(1, (p[0] - 0.4) / 0.4)) * (1 - Math.max(0, Math.min(1, (p[1] - 0.2) / 0.3)))} : undefined})),
      ...dstRows.map((r, j) => ({layer: r.layer, prop: p[1] > 0.3 ? `Position · Scale` : 'no keys yet',
        keys: r.keys.map((k, i) => ({t: k.t, sel: false, o: Math.max(0, Math.min(1, p[1] * 3 - i * 0.5 - j * 0.4))})),
        chip: {text: `${dy(r.keys) > 0 ? '+' : '−'}${Math.abs(dy(r.keys))} px`, o: Math.max(0, (p[1] - 0.6) / 0.4)}})),
    ],
  };
})();
