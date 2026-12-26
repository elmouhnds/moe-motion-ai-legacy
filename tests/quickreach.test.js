'use strict';
/**
 * v1.25 MOE Quick on its own (docs/features/QUICK_REACH.md - the owner: Quick is free, the other plugins are not):
 * what it may run, the ranking of its search, the catalogue kept on the disk, what this person uses.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;

const { createTestServices } = require('./helpers/harness');
const S = require('../extension/app/ui/scope');
const QS = require('../extension/app/ui/quickSearch');
const RK = require('../extension/app/ui/quickRank');
const Q = require('../extension/app/ui/quickPie');
const A = require('../extension/app/ui/actions');
const CAT = require('../extension/features/quickapply/catalog');

/** MOE Quick's window with these MOE products on the computer: listed by After Effects, and / or as folders beside it. */
async function quick(ids = [], { folders = [], own = 'tv.madtomato.moe.quick.window', mode = 'quick' } = {}) {
  const t = await createTestServices(require('../dev/preview-fixture'));
  const app = { services: t.services, ran: [], toast() {}, state: { get: () => ({ ctx: null, hostInfo: {} }) },
    env: { mode, cs: { getExtensionID: () => own, getExtensions: (want) => want.filter((id) => ids.includes(id)).map((id) => ({ id })) } },
    runTool: (id, args) => { app.ran.push(id); return Promise.resolve({ ok: true, args }); } };
  t.services.platform.system = Object.assign({}, t.services.platform.system, { siblings: () => folders });
  t.services.reach = (id) => S.refuses(app, id);
  return Object.assign(app, { t });
}
const panel = (p) => `tv.madtomato.moe.${p}.panel`;

test('reach: Quick alone runs After Effects items only; each plugin adds its own tools; the full panel adds all', async () => {
  const alone = await quick();
  assert.deepEqual(S.reach(alone), []);
  for (const id of ['quick.applyEffect', 'quick.applyPreset', 'quick.runCommand', 'kit.trash', 'links.relink']) assert.ok(S.has(alone, id), id);
  const free = ['kit.trash', 'kit.removeRig', 'links.relink'];
  for (const p of S.PAID) for (const id of S.TOOLS[p]) if (!free.includes(id)) assert.ok(!S.has(alone, id), `${id} (${p}) runs in Quick alone`);
  const look = await quick([panel('look')]);
  assert.deepEqual(S.reach(look), ['look']);
  assert.ok(S.has(look, 'glass.thick') && !S.has(look, 'grid.build'));
  assert.equal(S.reach(await quick([panel('motionai')])), null, 'the full MOE Motion AI is here: everything');
  // on the disk before After Effects lists it; a folder with nothing installed in it does not count
  assert.deepEqual(S.reach(await quick([], { folders: [{ bundle: 'tv.madtomato.moe.design', install: { version: '1.25.0' } }, { bundle: 'tv.madtomato.moe.animate' }] })), ['design']);
});

test("reach: the full panel's own Quick window and the other plugins are not held back", async () => {
  const own = await quick([], { own: 'tv.madtomato.moe.motionai.quick' });
  assert.equal(S.pluginOf(own), 'quick');
  assert.equal(S.reach(own), null);
  assert.ok(S.has(own, 'grid.build'));
  assert.equal(S.refuses(own, 'grid.build'), '');
});

test('the one gate: the executor refuses a tool of a plugin that is not here, before it touches After Effects', async () => {
  const app = await quick();
  const before = app.t.env.undo.entries.length;
  const r = await app.services.executor.run('quick.animate', { preset: 'fadeIn' }, {});
  assert.equal(r.ok, false); assert.equal(r.code, 'NOT_HERE');
  assert.match(r.errors[0], /MOE Animate/);
  assert.equal(app.t.env.undo.entries.length, before);
  const with_ = await quick([panel('animate')]);
  const r2 = await with_.services.executor.run('quick.animate', { preset: 'fadeIn' }, {});
  assert.notEqual(r2.code, 'NOT_HERE');
});

test('search: nothing of a missing plugin is found, and everything found runs', async () => {
  const alone = await quick(); await QS.catalogOf(alone).get();
  const names = (app, q) => QS.results(app, q);
  for (const q of ['glass', 'fade in', 'grid', 'counter', 'wiggle']) assert.ok(names(alone, q).every((x) => /^ae-/.test(x.kind)), q);
  const look = await quick([panel('look')]); await QS.catalogOf(look).get();
  const g = names(look, 'glass');
  assert.ok(g.some((x) => x.tag === 'MOE Look'));
  assert.ok(g.every((x) => /^ae-/.test(x.kind) || S.homeOf(x.tool) === 'look'), 'only Look beside After Effects');
});

test('wheel: MOE set needs a plugin, holds only what runs here, and My pie says where a missing tool lives', async () => {
  const alone = await quick(), look = await quick([panel('look')]);
  assert.equal(Q.modeHere(alone, { qmode: 'moe' }), 'ae');
  assert.equal(Q.modeHere(look, { qmode: 'moe' }), 'moe');
  for (const kind of ['keys', 'layer', 'layers', 'text', 'shapes', 'none']) {
    const refs = Q.slotsHere(look, kind, { qmode: 'moe' }).filter(Boolean);
    for (const r of refs) assert.equal(S.missing(look, A.resolve(r)), '', `${kind}: ${r}`);
    assert.equal(new Set(refs).size, refs.length, `${kind}: no tool twice`);
    assert.equal(refs.length, 8, `${kind}: no empty slice`);
  }
  assert.equal(S.missing(alone, A.resolve('tile:animate/fadeIn')), 'MOE Animate');
  assert.equal(S.missing(alone, A.resolve('ae:Easy Ease')), '');
});

test('rank: a slip of the finger, first letters, Arabic, the everyday one first, then what you use', () => {
  const fx = ['Bilateral Blur', 'Camera Lens Blur', 'Fast Box Blur', 'Gaussian Blur', 'Glow', 'CC Glass', 'Drop Shadow'].map((n) => ({ kind: 'ae-effect', id: n, name: n, desc: 'Effect' }));
  const top = (q, o) => (RK.rank(fx, q, o)[0] || {}).name;
  assert.equal(top('blur'), 'Gaussian Blur');
  assert.equal(top('gausian'), 'Gaussian Blur');
  assert.equal(top('gb'), 'Gaussian Blur');
  assert.equal(top('توهج'), 'Glow');
  assert.equal(top('blur', { used: { 'Camera Lens Blur': { n: 6, at: Date.now() } } }), 'Camera Lens Blur');
  assert.equal(top('zzzz'), undefined);
  assert.deepEqual(RK.rank(fx, 'gb')[0].hit, [[0, 1], [9, 10]], 'the letters to show in bold');
});

test('used: a run is remembered, and the list stays short', async () => {
  const app = await quick(); await QS.catalogOf(app).get();
  const x = QS.results(app, 'glow')[0]; x.run({});
  assert.equal(QS.usedOf(app)[x.id].n, 1);
  for (let i = 0; i < QS.KEEP + 20; i++) QS.noteUse(app, `e${i}`);
  assert.equal(Object.keys(QS.usedOf(app)).length, QS.KEEP);
});

test('catalogue: ready from the disk, read again only when old, and a failed read never replaces a good one', async () => {
  let calls = 0, fail = false, clock = 1000, disk = null;
  const host = { call: async (op) => { calls++; if (fail) throw new Error('busy'); return op === 'catalog.effects' ? { effects: [{ n: 'Glow', m: 'ADBE Glo2', c: 'Stylize' }] } : op === 'catalog.presets' ? { presets: [], roots: [] } : { commands: [{ name: 'Null Object' }] }; } };
  const make = () => CAT.createCatalog(host, { saved: { read: () => disk, write: (d) => { disk = JSON.parse(JSON.stringify(d)); } }, now: () => clock });
  const one = make();
  assert.equal(one.ready(), false);
  await one.get(); assert.equal(calls, 3);
  const two = make(); // the window opens again
  assert.equal(two.ready(), true, 'there on the first letter');
  await two.get(); assert.equal(calls, 3, 'fresh: After Effects is not asked');
  clock += CAT.FRESH + 1; await two.get(); assert.equal(calls, 6, 'old: read again');
  fail = true; clock += CAT.FRESH + 1; await two.get();
  assert.equal(two.data.effects.length, 1); assert.equal(disk.effects.length, 1);
  disk = { effects: [{ n: 5 }], presets: 'x' };
  const bad = make(); assert.equal(bad.data.effects.length, 0, 'a spoiled file is not trusted');
});
