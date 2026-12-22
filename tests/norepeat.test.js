'use strict';
/* v0.45 No Repeats (docs/features/NO_REPEATS.md): one button per job on a screen; nothing lost on the way. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const A = require('../extension/app/ui/actions');
const L = require('../extension/app/ui/layouts');
const BAR = require('../extension/features/quick/bar');
const BZ = require('../extension/features/curves/bezier');
const studio = require('../extension/app/ui/studio/sections');


test('a Motion Control button counts as the same job only when it really is (same tool, same values)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/views/kit.js'), 'utf8');
  const q = (id) => BAR.ACTIONS.find((a) => a.id === id);
  for (const [ref, [part, key]] of Object.entries(A.IN_CONTROL)) {
    assert.ok(['rail', 'ease'].includes(part), ref);
    const a = q(ref.replace(/^quick:/, ''));
    assert.ok(a, `${ref} is a Quick action`);
    if (/^ci-/.test(key)) assert.ok(src.includes(`'data-key': '${key}'`), `${key} is on the Easy / Linear / Hold buttons`);
    if (/^chip-/.test(key)) {
      const p = BZ.PRESETS.find((x) => x.id === key.slice(5));
      assert.ok(p && src.includes(`'${p.id}'`), `${key} is a curve chip`);
      assert.equal(a.tool, 'motion.easeCurve');
      assert.deepEqual([a.args.x1, a.args.y1, a.args.x2, a.args.y2], [p.x1, p.y1, p.x2, p.y2], `${ref} = the ${p.label} chip`);
    }
    if (/^ap-/.test(key)) { assert.equal(a.tool, 'transform.anchor'); assert.equal(a.args.point, key.slice(3)); }
    if (/^al-/.test(key)) { assert.equal(a.tool, 'transform.align'); assert.equal(a.args.mode, key.slice(3)); assert.equal(a.args.to, 'selection'); }
  }
  // Centre in Comp is an Alt-click in the align row, not a button: it stays a Quick Bar button
  assert.ok(!A.IN_CONTROL['quick:compCentre']);
});


test('every library tile has its own id (it is the key the panel morphs by)', () => {
  for (const sec of studio.SECTIONS || []) {
    const ids = (sec.tiles || []).map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length, sec.id);
  }
});

test('sidebar menus: one job each, used from any page — labelled rows, families side by side, never a tab\'s name', () => {
  const AR = require('./helpers/families');
  const tabs = require('../extension/app/ui/panels').FULL.tabs.map((t) => t[1]);
  assert.deepEqual(L.MENUS.map((m) => m.id), ['Select', 'Parent & Link', 'In / Out', 'Loop', 'Guides']);
  for (const m of L.MENUS) {
    assert.ok(!tabs.includes(m.id), `${m.id}: not a tab's name (no two things share a name)`);
    assert.ok(m.title && m.icon, `${m.id}: says what it is for`);
    assert.ok(m.rows.length >= 2 && m.rows.length <= 5, `${m.id}: 2–5 labelled rows`);
    m.rows.forEach(([label, refs, short]) => { assert.ok(label && refs.length >= 2 && refs.length <= 8, `${m.id} › ${label}`); assert.equal(short.length, refs.length); });
    assert.equal(new Set(m.refs).size, m.refs.length, `${m.id}: no duplicates`);
    // every button is a real one-click action that also has its place on a page: a library tile, or the Quick page's list
    m.refs.forEach((r) => {
      assert.ok(A.resolve(r), r);
      const t = /^tile:([^/]+)\/(.+)$/.exec(r);
      assert.ok(t ? studio.byId(t[1]).tiles.some((x) => x.id === t[2]) : BAR.ACTIONS.some((a) => `quick:${a.id}` === r), `${r} has a page`);
    });
    m.open.forEach(([id]) => assert.ok(studio.byId(id), `${m.id}: opens ${id}`));
    assert.deepEqual(AR.splits(m.refs), [], `${m.id}: families side by side (Fade In next to Fade Out)`);
  }
  const io = L.MENUS.find((m) => m.id === 'In / Out');
  for (const [label, refs] of io.rows.filter(([l]) => l !== 'Draw' && l !== 'Slide')) assert.deepEqual(refs.map((r) => (/In$/.test(r) ? 'in' : 'out')), ['in', 'out'], label);
});
