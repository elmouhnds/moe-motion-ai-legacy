// The Loop clip's data: the keys and the expressions the real panel wrote on the MOCK host (capture/loop.js), and a
// schematic of After Effects' documented loopOut() after the last key (cycle · pingpong · offset). The graph is a
// drawing of that behaviour, never an After Effects render.
import layout from '../../../public/panel/loop/layout.json';
import {PanelShots} from '../../kit/ClipE';

type K = {t: number; v: number[]};
type Run = {before: Record<string, {expr: string; keys: K[]}>; after: Record<string, {expr: string; keys: K[]}>};
const runs = layout.runs as unknown as Record<string, Run>;
export type Mode = 'cycle' | 'pingpong' | 'offset';
export const MODES: Mode[] = ['cycle', 'pingpong', 'offset'];

const toastW: Record<string, number> = {};
for (const [k, v] of Object.entries(layout.toasts)) if (k.endsWith(':size')) toastW['toast-' + k.replace(':size', '')] = (v as {w: number}).w;
export const PANEL: PanelShots = {dir: 'panel/loop', w: layout.grid.w, h: layout.grid.h, buttons: layout.buttons, idle: 'grid', toastW};

const REF = 'Title/Position';
/** Each mode's expression as the panel wrote it (the MOE tag line dropped) — the clip refuses to build without it. */
export const EXPR: Record<Mode, string> = Object.fromEntries(MODES.map((m) => {
  const e = (runs[m].after[REF] || {expr: ''}).expr;
  if (!e.includes(`loopOut("${m}")`)) throw new Error(`loop ${m}: the panel wrote ${JSON.stringify(e)}`);
  return [m, e.split('\n').filter((l) => !l.startsWith('//')).join(' ')];
})) as Record<Mode, string>;

/** Title › Position's keys (time, Y) — read back, unchanged by the loop. */
export const KEYS = runs.cycle.after[REF].keys.map((k) => ({t: k.t, v: k.v[1]}));

/** The keyed value at time t (linear keys, as the preview comp holds them). */
const keyed = (t: number) => {
  if (t <= KEYS[0].t) return KEYS[0].v;
  for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i].t) {const a = KEYS[i - 1], b = KEYS[i]; return a.v + ((t - a.t) / (b.t - a.t)) * (b.v - a.v);}
  return KEYS[KEYS.length - 1].v;
};
/** loopOut(mode) after the last key — After Effects' documented behaviour; before it, the keys themselves. */
export const valueAt = (t: number, mode: Mode | null): number => {
  const t0 = KEYS[0].t, t1 = KEYS[KEYS.length - 1].t, D = t1 - t0;
  if (t <= t1 || !mode) return keyed(Math.min(t, t1));
  const u = (t - t0) / D, n = Math.floor(u), fr = u - n;
  if (mode === 'cycle') return keyed(t0 + fr * D);
  if (mode === 'pingpong') return keyed(n % 2 ? t1 - fr * D : t0 + fr * D);
  return keyed(t0 + fr * D) + n * (KEYS[KEYS.length - 1].v - KEYS[0].v); // offset: each cycle adds the whole move
};
