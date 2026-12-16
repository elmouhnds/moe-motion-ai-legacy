'use strict';
/**
 * Smart Null (v1.17, docs/features/SMART_NULL.md — the owner: "a null button that is smart and can be trusted even in
 * the hardest parenting cases"). Pure: the tool, its card and the tests all read this.
 *
 * Hard cases it answers (each tested in tests/smartnull.test.js):
 *   1. A hierarchy in the selection (Arm → Hand, both selected): only the ROOTS — layers with no selected ancestor — go
 *      under the null, so the Arm → Hand link stays.
 *   2. Layers that share a parent (all inside "Character"): the null goes under the deepest parent they share, so the
 *      group still follows it.
 *   3. Layers with different parents: those links would be replaced by the null. The card says which before Apply;
 *      `keepLinks` leaves those layers out instead.
 *   4. 3D: the null is 3D when a root is 3D, and its point is the roots' own anchor points (Position IS the anchor in
 *      the parent's space), set in that parent's space — never a 2D guess of a 3D place.
 *   5. A Position expression that does not build on `value` is evaluated in the null's space after parenting — the card
 *      names those layers (MOE never edits a user's expression).
 *   6. Order: the null goes right above the topmost root — and above that root's track matte when the matte is the
 *      layer just above it, so a matte pair is never split.
 *   7. Its name never repeats a layer name in the comp ("Control", "Control 2", …).
 *   Locked layers never reach it (core/lockpolicy.js skips them and the card says so).
 */

const AT = [
  { value: 'centre', label: 'Centre of the selection' },
  { value: 'first', label: 'Centre of the first selected' },
  { value: 'bottom', label: 'Bottom centre' },
  { value: 'comp', label: 'Comp centre' }
];

/** parent id of a comp layer by id, from the context's compLayers (+ the selected layers, which carry it too) */
function graphOf(ctx) {
  const g = new Map();
  for (const l of ctx.compLayers || []) g.set(l.id, { id: l.id, name: l.name, index: l.index, parentId: l.parentId == null ? null : l.parentId });
  for (const l of ctx.layers || []) {
    const was = g.get(l.id) || {};
    g.set(l.id, Object.assign({}, was, { id: l.id, name: l.name, index: l.index, parentId: l.parentId == null ? (was.parentId == null ? null : was.parentId) : l.parentId }));
  }
  return g;
}

/** ancestors of a layer, nearest first (stops on a cycle or an unknown id) */
function chain(g, id) {
  const out = [], seen = new Set([id]);
  let p = (g.get(id) || {}).parentId;
  while (p != null && !seen.has(p)) { out.push(p); seen.add(p); p = (g.get(p) || {}).parentId; }
  return out;
}

/** The deepest layer every chain holds (null = the comp itself). */
function sharedParent(chains) {
  if (!chains.length) return null;
  const [first, ...rest] = chains;
  for (const p of first) if (rest.every((c) => c.includes(p))) return p;
  return null;
}

/** A unique name among the comp's layers. */
function uniqueName(base, names) {
  const b = String(base || 'Control').trim() || 'Control';
  const have = new Set(names || []);
  if (!have.has(b)) return b;
  for (let n = 2; n < 1000; n++) if (!have.has(`${b} ${n}`)) return `${b} ${n}`;
  return `${b} ${Date.now() % 1000}`;
}

/** does an expression build on the property's own value? (then parenting's compensation reaches it) */
const usesValue = (code) => /(^|[^\w.])value\b/.test(String(code || '').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, ''));

/**
 * Who goes under the null, under which parent, and what the card must say — from the context alone (no host call).
 * @param {object} ctx  context: layers (selected, with parentId, threeD, type), compLayers (with parentId)
 * @param {object} o    { keepLinks }
 */
function structure(ctx, o = {}) {
  const sel = (ctx.layers || []).filter((l) => !l.locked);
  const ids = new Set(sel.map((l) => l.id));
  const g = graphOf(ctx);
  const name = (id) => (g.get(id) || {}).name || `Layer ${id}`;
  // 1. roots: no selected ancestor (a child of a selected layer keeps following it)
  const roots = [], kept = [];
  for (const l of sel) {
    const c = chain(g, l.id);
    const up = c.find((p) => ids.has(p));
    if (up != null) kept.push({ id: l.id, name: l.name, under: name(up) }); else roots.push(Object.assign({}, l, { chain: c }));
  }
  // 2. the deepest parent every root shares
  let parentId = sharedParent(roots.map((r) => r.chain));
  // 3. roots whose own parent is below the shared one would lose that link
  let relinked = roots.filter((r) => r.chain.length && r.chain[0] !== parentId).map((r) => ({ id: r.id, name: r.name, from: name(r.chain[0]) }));
  let left = [];
  let use = roots;
  if (o.keepLinks && relinked.length) {
    const lose = new Set(relinked.map((x) => x.id));
    left = relinked; use = roots.filter((r) => !lose.has(r.id)); relinked = [];
    parentId = sharedParent(use.map((r) => r.chain));
  }
  const threeD = use.some((r) => r.threeD);
  const top = use.slice().sort((a, b) => a.index - b.index)[0] || null;
  return { roots: use, kept, relinked, left, parentId, parentName: parentId == null ? null : name(parentId), threeD, top };
}

/** The selection box (comp space) of the given layers from layers.bounds answers. */
function boxOf(boxes) {
  const b = (boxes || []).filter(Boolean);
  if (!b.length) return null;
  return b.reduce((u, x) => [Math.min(u[0], x[0]), Math.min(u[1], x[1]), Math.max(u[2], x[2]), Math.max(u[3], x[3])], [Infinity, Infinity, -Infinity, -Infinity]);
}

/**
 * Where the null goes.
 *  - 2D: a point of the measured comp boxes (`at`), placed in comp space; After Effects' parenting compensation then
 *    keeps it there inside the shared parent.
 *  - 3D: the mean of the roots' own Position values when every root sits directly in the shared parent (they are the
 *    anchor points in that space — exact, no projection), written in that space (`space: 'parent'`). Otherwise the 2D
 *    rule, said in the result.
 * @param {object} s       structure()
 * @param {object} m       { boxes: Map id → [l, t, r, b] | null, positions: Map id → [x, y, z?] | null, comp: { width, height } }
 * @param {string} at      AT value
 */
function place(s, m, at = 'centre') {
  const comp = m.comp || { width: 1920, height: 1080 };
  const centre = [comp.width / 2, comp.height / 2];
  if (at === 'comp') return { position: s.threeD ? centre.concat([0]) : centre, space: 'comp', how: 'comp centre' };
  if (s.threeD && at === 'centre') {
    const direct = s.roots.every((r) => (r.chain[0] == null ? null : r.chain[0]) === s.parentId);
    const ps = s.roots.map((r) => m.positions && m.positions.get(r.id)).filter((p) => Array.isArray(p));
    if (direct && ps.length === s.roots.length) {
      const mean = [0, 1, 2].map((d) => ps.reduce((a, p) => a + (Number(p[d]) || 0), 0) / ps.length);
      return { position: mean, space: s.parentId == null ? 'comp' : 'parent', how: 'centre of the anchor points (3D)' };
    }
  }
  const pick = at === 'first' && s.roots.length ? [s.roots.slice().sort((a, b) => a.selectionOrder - b.selectionOrder)[0]] : s.roots;
  const box = boxOf(pick.map((r) => m.boxes && m.boxes.get(r.id)));
  if (!box) return { position: s.threeD ? centre.concat([0]) : centre, space: 'comp', how: 'comp centre (nothing to measure)' };
  const x = (box[0] + box[2]) / 2, y = at === 'bottom' ? box[3] : (box[1] + box[3]) / 2;
  return { position: s.threeD ? [x, y, 0] : [x, y], space: 'comp', how: at === 'bottom' ? 'bottom centre' : at === 'first' ? 'centre of the first selected' : s.threeD ? 'centre of the measured box (approximate in 3D)' : 'centre of the selection' };
}

/** Where in the layer stack: right above the topmost root, or above its matte when the matte is just above it. */
function above(s, ctx) {
  if (!s.top) return null;
  const t = (ctx.layers || []).find((l) => l.id === s.top.id) || s.top;
  const comp = ctx.compLayers || [];
  const justAbove = comp.find((l) => l.index === t.index - 1);
  if (t.matteId != null && justAbove && justAbove.id === t.matteId) return justAbove.id;
  return t.id;
}

/** The card's warnings (before Apply). */
function warnings(s, exprs) {
  const w = [];
  if (s.relinked.length) w.push(`${s.relinked.slice(0, 3).map((r) => `${r.name} (now under ${r.from})`).join(', ')}${s.relinked.length > 3 ? ` +${s.relinked.length - 3}` : ''} will follow the null instead — right-click › Keep links leaves them out`);
  const ex = (exprs || []).filter((e) => e.code && !usesValue(e.code));
  if (ex.length) w.push(`${ex.slice(0, 3).map((e) => e.name).join(', ')}: its Position expression does not use value, so it is read in the null's space after parenting`);
  return w;
}

module.exports = { AT, graphOf, chain, sharedParent, uniqueName, usesValue, structure, boxOf, place, above, warnings };
