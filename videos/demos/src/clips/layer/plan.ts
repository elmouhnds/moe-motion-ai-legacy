// The layer clips' data: what the real panel wrote on the MOCK host (capture/layer.js) — every layer's position, anchor,
// scale, parent and the box After Effects' sourceRectAtTime would give, before and after each run. The stage draws a
// schematic of the comp from those numbers, never an After Effects render.
import layout from '../../../public/panel/layer/layout.json';
import {PanelShots} from '../../kit/ClipE';
import {CLayer} from '../../kit/CompView';

export type L = {id: number; name: string; null: boolean; parent: string | null; selected: boolean;
  rect: {left: number; top: number; width: number; height: number}; pos: number[]; anchor: number[]; scale: number[]};
type Run = {before: L[]; after: L[]};
export const RUNS = layout.runs as unknown as Record<string, Run>;

const toastW: Record<string, number> = {};
for (const [k, v] of Object.entries(layout.toasts)) if (k.endsWith(':size')) toastW['toast-' + k.replace(':size', '')] = (v as {w: number}).w;
export const PANEL: PanelShots = {dir: 'panel/layer', w: layout.grid.w, h: layout.grid.h, buttons: layout.buttons, idle: 'grid', toastW};

const SHOWN = ['Title', 'Subtitle', 'Logo'];
const lerp = (k: number, a: number, b: number) => a + (b - a) * k;

/** A layer's comp box: its position plus (rect − anchor) × scale — how After Effects places a 2D layer with no rotation. */
export const box = (l: L) => {
  const s = (l.scale[0] ?? 100) / 100, t = (l.scale[1] ?? l.scale[0] ?? 100) / 100;
  return {x: l.pos[0] + (l.rect.left - l.anchor[0]) * s, y: l.pos[1] + (l.rect.top - l.anchor[1]) * t, w: l.rect.width * s, h: l.rect.height * t};
};
const find = (ls: L[], name: string) => {const l = ls.find((x) => x.name === name); if (!l) throw new Error(`layer clip: no ${name} in the read-back`); return l;};

/** The three shown layers between two read-backs, at progress k (the stage tweens what the panel wrote). */
export const layersAt = (run: string, k: number, o: {anchor?: boolean; hl?: string[]} = {}): CLayer[] => {
  const r = RUNS[run];
  if (!r) throw new Error(`layer clip: no run ${run}`);
  return SHOWN.map((n) => {
    const a = find(r.before, n), b = find(r.after, n), A = box(a), B = box(b);
    return {name: n, kind: n === 'Logo' ? 'logo' : 'text', x: lerp(k, A.x, B.x), y: lerp(k, A.y, B.y), w: lerp(k, A.w, B.w), h: lerp(k, A.h, B.h),
      ax: lerp(k, a.pos[0], b.pos[0]), ay: lerp(k, a.pos[1], b.pos[1]), anchorO: o.anchor && a.selected ? 1 : 0, hl: o.hl && o.hl.includes(n) ? 1 : 0};
  });
};

// checks: the clips say what the read-back shows, and refuse to build otherwise
const near = (a: number, b: number) => Math.abs(a - b) < 0.5;
{
  const t0 = box(find(RUNS.anchorBL.before, 'Title')), t1 = box(find(RUNS.anchorBL.after, 'Title'));
  if (!near(t0.x, t1.x) || !near(t0.y, t1.y)) throw new Error('anchor: the Title box moved');
  const a = find(RUNS.anchorBL.after, 'Title');
  if (!near(a.pos[0], t1.x) || !near(a.pos[1], t1.y + t1.h)) throw new Error('anchor: not at the bottom-left corner');
  const c = find(RUNS.anchorTRalt.after, 'Title'), cb = box(c);
  if (!near(c.pos[0], 1920) || !near(c.pos[1], 0) || !near(cb.x + cb.w, 1920) || !near(cb.y, 0)) throw new Error('anchor Alt: not at the comp\'s top-right');
}
/** The left edge every selected layer shares after Align left. */
export const ALIGN_X = (() => {
  const xs = SHOWN.map((n) => box(find(RUNS.alignL.after, n)).x);
  if (xs.some((x) => !near(x, xs[0]))) throw new Error('align: left edges differ ' + xs);
  return xs[0];
})();
/** The vertical gaps between the boxes (top to bottom) in a read-back. */
export const gapsOf = (ls: L[]) => {
  const bs = SHOWN.map((n) => box(find(ls, n))).sort((p, q) => p.y - q.y);
  return bs.slice(1).map((b, i) => ({a: bs[i].y + bs[i].h, b: b.y}));
};
{
  const g = gapsOf(RUNS.spaceV.after);
  if (!near(g[0].b - g[0].a, g[1].b - g[1].a)) throw new Error('space evenly: gaps differ');
}
/** The null Parent to Null made, and the layers it now holds. */
export const NULL = (() => {
  const n = RUNS.null.after.find((l) => l.null);
  if (!n) throw new Error('null: no null in the read-back');
  const kids = RUNS.null.after.filter((l) => l.parent === n.name).map((l) => l.name);
  if (SHOWN.some((s) => !kids.includes(s))) throw new Error('null: not every layer is parented');
  return {name: n.name, x: n.pos[0], y: n.pos[1], kids};
})();
