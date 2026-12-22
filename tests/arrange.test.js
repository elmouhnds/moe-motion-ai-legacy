'use strict';
/**
 * v0.43 - Smart Arrange (docs/features/SMART_ARRANGE.md): tools that belong together sit together. v1.24: one style, so the
 * lists are the sidebar's menus, the Motion Kit's groups and the default Quick Bar.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const AR = require('./helpers/families');
const L = require('../extension/app/ui/layouts');
const BAR = require('../extension/features/quick/bar');
const A = require('../extension/app/ui/actions');

const asRef = (i) => (i.startsWith('tile:') ? i : `quick:${i}`);

test('splits() finds a family that is not together; kit / quick / bare ids are one key', () => {
  assert.deepEqual(AR.splits(['quick:flipH', 'quick:separate', 'quick:flipV']).map((b) => b.family), ['Flip']);
  assert.deepEqual(AR.splits(['quick:separate', 'quick:flipH', 'quick:flipV']), []);
  assert.equal(AR.familyOf('kit:flipH').name, 'Flip');
});

test('every button list of the UI keeps its families together (sidebar menus, Kit, Quick Bar)', () => {
  const bad = [];
  const chk = (where, refs) => AR.splits(refs).forEach((b) => bad.push(`${where}: ${b.family} split (${b.refs.join(', ')})`));
  L.MENUS.forEach((m) => chk(`menu ${m.id}`, m.refs));
  BAR.KIT_GROUPS.forEach(([n, ids]) => chk(`Kit ${n}`, ids.map(asRef)));
  const bar = BAR.DEFAULT_BAR.map(asRef);
  chk('Quick Bar Alt+1…0', bar.slice(0, 10)); chk('Quick Bar', bar.slice(10));
  assert.deepEqual(bad, []);
});

test('opposites come as a whole: a list with Flip H has Flip V, with Distribute H has Distribute V', () => {
  const OPP = AR.FAMILIES.filter(([n]) => ['Flip', 'Distribute'].includes(n));
  const half = (where, refs) => OPP.forEach(([n, fr]) => { const has = fr.filter((r) => refs.map(AR.norm).includes(AR.norm(r))); assert.ok(has.length !== 1, `${where}: only ${has[0]} of ${n}`); });
  L.MENUS.forEach((m) => half(`menu ${m.id}`, m.refs));
  half('Quick Bar', BAR.DEFAULT_BAR.map(asRef));
  // every family member is a real action
  AR.FAMILIES.forEach(([n, refs]) => refs.forEach((r) => assert.ok(A.resolve(r), `${n}: ${r} resolves`)));
});
