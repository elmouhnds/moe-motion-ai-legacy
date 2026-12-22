'use strict';
/**
 * Tools that belong together (v0.43, docs/features/SMART_ARRANGE.md): FAMILIES are tools an artist reaches for one after
 * the other (Flip H / Flip V, Easy / Linear / Hold, Fade In / Out ...). Every button list of the UI keeps the members of a
 * family next to each other - tests/arrange.test.js checks the sidebar menus, the Kit and the Quick Bar with splits().
 * (v1.24: it was app/ui/arrange.js; its grid packing went with the Bento style.)
 */

/* Refs are written as they appear in the UI data ('quick:flipH', 'tile:animate/fadeIn'); Kit lists use bare ids. */
const FAMILIES = [
  ['Flip', ['quick:flipH', 'quick:flipV']],
  ['Align', ['quick:alignLeft', 'quick:alignH', 'quick:alignV', 'quick:compCentre']],
  ['Distribute', ['quick:distH', 'quick:distV']],
  ['Anchor', ['quick:anchorTL', 'quick:anchorC', 'quick:anchorB']],
  ['Interpolation', ['quick:k_easy', 'quick:k_linear', 'quick:k_hold']],
  ['Curves', ['quick:curveExpo', 'quick:curveBack']],
  ['Copy keys', ['quick:reverse', 'quick:mirror', 'quick:clone']],
  ['Loop', ['tile:expressions/x-loopCycle', 'tile:expressions/x-loopPingPong', 'tile:expressions/x-loopOffset', 'tile:expressions/x-loopInOut']],
  ['Fade', ['tile:animate/fadeIn', 'tile:animate/fadeOut']],
  ['Pop', ['tile:animate/popIn', 'tile:animate/popOut']],
  ['Trim', ['tile:animate/trimDraw', 'tile:animate/trimErase', 'tile:animate/trimTravel', 'tile:animate/trimBoth']],
  ['Parent', ['quick:parentNull', 'quick:k_parent']],
  ['Project', ['quick:revealProject', 'quick:openPrecomp']],
  ['Text', ['quick:typewriter', 'quick:counter']],
  // v0.53: one family per row of the Guides menu
  ['Guide Lines', ['tile:layout/g12', 'tile:layout/thirds', 'tile:layout/gpCenter', 'tile:layout/gpGolden']],
  ['Safe Areas', ['tile:layout/gpTv', 'tile:layout/safe', 'tile:layout/gpClear']],
  ['Social Safe', ['tile:layout/gpTiktok', 'tile:layout/gpReels', 'tile:layout/gpShorts', 'tile:layout/gpStories']],
  ['Zoom', ['tile:zoom/punch', 'tile:zoom/smooth']],
  ['Clean up', ['quick:k_bake', 'quick:k_trash']]
];

/** 'quick:flipH' / 'kit:flipH' / 'flipH' → one key. */
const norm = (r) => String(r).replace(/^(quick|kit):/, '');
const FAMILY_OF = new Map();
FAMILIES.forEach(([name, refs]) => refs.forEach((r, i) => FAMILY_OF.set(norm(r), { name, i })));
const familyOf = (ref) => FAMILY_OF.get(norm(ref)) || null;

/** Families whose members in `refs` are not next to each other: [{ family, refs, at }]. */
function splits(refs) {
  const bad = [];
  const seen = new Map();
  refs.forEach((r, i) => { const f = familyOf(r); if (f) { if (!seen.has(f.name)) seen.set(f.name, []); seen.get(f.name).push(i); } });
  for (const [name, at] of seen) if (at.length > 1 && at[at.length - 1] - at[0] !== at.length - 1) bad.push({ family: name, refs: at.map((i) => refs[i]), at });
  return bad;
}

module.exports = { FAMILIES, familyOf, norm, splits };
