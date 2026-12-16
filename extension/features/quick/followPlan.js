'use strict';
/**
 * Follow Position Only (v1.18, docs/features/SMART_NULL.md — the owner). A layer follows another layer's MOVE — not
 * its scale or rotation, the one thing a parent cannot do. Pure: `SRC` is the expression the tool writes, `at` is the
 * same maths in plain JS; tests evaluate SRC and compare it with `at` (one maths, two places).
 *
 * The follower's own Position stays its own (`value`): it is offset by how far the leader's anchor point has travelled
 * in the world since t0 (the playhead when applied), so at t0 nothing moves. With a parent, the offset is brought into
 * the parent's space (parent.fromWorld of both points). Lag delays the follow (time - lag); Amount (the "MOE Follow"
 * slider, %, keyable) lets you hand off — key it to 0 and the layer lets go.
 */

const AXES = [{ value: 'all', label: 'X and Y (and Z)' }, { value: 'x', label: 'X only' }, { value: 'y', label: 'Y only' }];
const TAG = '// MOE Follow Position';
const SLIDER = 'MOE Follow';
const mask = (axes) => (axes === 'x' ? [1, 0, 0] : axes === 'y' ? [0, 1, 0] : [1, 1, 1]);
const n6 = (v) => Math.round(Number(v) * 1e6) / 1e6;

/**
 * @param {object} o { leader (layer name), t0 (s), lag (s), axes, point: 'anchor' | 'origin' (cameras / lights) }
 */
function SRC(o) {
  const m = mask(o.axes);
  return [
    TAG,
    `var L = thisComp.layer(${JSON.stringify(String(o.leader))});`,
    `var t0 = ${n6(o.t0 || 0)}, lag = ${n6(o.lag || 0)}, ax = [${m.join(', ')}];`,
    `var amt = 1; try { amt = effect("${SLIDER}")("Slider") / 100; } catch (e) { amt = 1; }`,
    'var t1 = time - lag;',
    o.point === 'origin'
      ? 'var a0 = L.toWorld([0, 0, 0], t0), a1 = L.toWorld([0, 0, 0], t1);'
      : 'var a0 = L.toWorld(L.anchorPoint.valueAtTime(t0), t0), a1 = L.toWorld(L.anchorPoint.valueAtTime(t1), t1);',
    'var d = hasParent ? sub(parent.fromWorld(a1), parent.fromWorld(a0)) : sub(a1, a0);',
    'd = [d[0] * ax[0] * amt, d[1] * ax[1] * amt, (d.length > 2 ? d[2] : 0) * ax[2] * amt];',
    'var out = value.length > 2 ? add(value, d) : add(value, [d[0], d[1]]);',
    'out;'
  ].join('\n');
}

/**
 * The same maths in plain JS.
 * @param {object} o     as SRC
 * @param {object} env   { world(t) → leader point in world [x, y, z], fromParent(p) → p in the parent's space | null, amount % }
 * @param {number} time
 * @param {number[]} value  the follower's own Position at that time
 */
function at(o, env, time, value) {
  const m = mask(o.axes), amt = (env.amount === undefined ? 100 : env.amount) / 100;
  const a0 = env.world(o.t0 || 0), a1 = env.world(time - (o.lag || 0));
  const f = env.fromParent || ((p) => p);
  const p1 = f(a1), p0 = f(a0);
  const d = [0, 1, 2].map((i) => ((p1[i] || 0) - (p0[i] || 0)) * m[i] * amt);
  return value.map((v, i) => v + d[i]);
}

/** Is this expression one MOE Follow wrote (then re-applying replaces it)? */
const isMine = (code) => String(code || '').trim().startsWith(TAG);
/** The leader a MOE Follow expression names (for the cycle check). */
const leaderOf = (code) => { const m = /thisComp\.layer\((?:\/\*MOE-LINK:\d+\*\/)?("(?:[^"\\]|\\.)*")\)/.exec(String(code || '')); try { return m ? JSON.parse(m[1]) : null; } catch (e) { return null; } };

/**
 * Who leads, who follows, and what stops it — from the context alone.
 * The first selected layer leads (MOE's key layer); a follower already under the leader by parenting is left out.
 */
function structure(ctx) {
  const sel = (ctx.layers || []).filter((l) => !l.locked).slice().sort((a, b) => a.selectionOrder - b.selectionOrder);
  if (sel.length < 2) return { error: 'Select the layer to follow first, then the layers that follow it' };
  const leader = sel[0];
  const parentOf = new Map((ctx.compLayers || []).map((l) => [l.id, l.parentId == null ? null : l.parentId]));
  (ctx.layers || []).forEach((l) => { if (l.parentId != null) parentOf.set(l.id, l.parentId); });
  const under = (id) => { let p = parentOf.get(id), g = 0; while (p != null && g++ < 200) { if (p === leader.id) return true; p = parentOf.get(p); } return false; };
  const followers = [], skipped = [];
  for (const l of sel.slice(1)) (under(l.id) ? skipped : followers).push(l);
  const same = (ctx.compLayers || []).filter((l) => l.name === leader.name).length;
  if (same > 1) return { error: `Two layers are named "${leader.name}" — rename the one to follow first` };
  if (!followers.length) return { error: `${skipped.map((l) => l.name).join(', ')} already move${skipped.length === 1 ? 's' : ''} with ${leader.name} (parented to it)` };
  return { leader, followers, skipped, point: ['camera', 'light'].includes(leader.type) ? 'origin' : 'anchor' };
}

module.exports = { AXES, TAG, SLIDER, SRC, at, isMine, leaderOf, structure };
