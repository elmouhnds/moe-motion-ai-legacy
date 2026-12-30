'use strict';
/**
 * v1.24 Tool Check (docs/features/TOOL_CHECK.md): the check of the 41 tools (21 made since v1.14, 3 in v1.27, Entry in v1.35, Wiggle in v1.41, 13 Pro commands in v1.43, the Director's two in v1.47), and since v1.38 the nine rows of the pages' bar. Here "After Effects" is
 * tests/mock, so this proves the CHECK: every tool passes when it does its job, and EVERY check fails when its tool
 * does something else (a fault for each of the 41, three for the bar). Mock results, not After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const TC = require('../extension/features/selftest/toolChecks');
const SC = require('../extension/app/ui/scope');

const TOOLS41 = TC.CHECKS.filter((c) => !c.bar), BARS = TC.CHECKS.filter((c) => c.bar), ALL = TC.CHECKS.length;
async function setup(o = {}) {
  const s = await createTestServices(studioComp([{ name: 'My Logo', transform: TA({ pos: [400, 300] }) }], { comp: { name: 'My Comp' } }));
  Object.assign(s.env.undo, { menu: true, deep: true }, o);
  return s;
}

test('all 41 tools and the 9 bars pass, each with one Ctrl+Z, in comps that are removed; the user\'s comp is open again', async () => {
  const { services, env } = await setup();
  const mine = env.project.activeItem, seen = [];
  const r = await TC.runToolChecks(services, { onProgress: (i, n, c) => seen.push(`${i}/${n} ${c.tool}`) });
  assert.deepEqual(r.rows.filter((x) => x.status !== 'pass').map((x) => `${x.id}: ${x.detail}`), []);
  assert.equal(ALL, 50); assert.equal(r.rows.length, ALL);
  assert.deepEqual(r.totals, { pass: ALL, fail: 0, unread: 0, undoUnmeasured: 0 });
  assert.ok(r.rows.filter((x) => x.id !== 'director.look').every((x) => x.undo.presses === 1 && x.undo.back && x.what && x.detail));
  assert.equal(seen.length, ALL); assert.equal(new Set(r.rows.map((x) => x.id)).size, ALL, 'a row of its own for each');
  assert.equal(env.undo.mismatch || 0, 0, 'no undo group inside another');
  assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp'], 'nothing left in the project');
  assert.equal(env.project.activeItem, mine);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(r)));
});

/* A fault per tool: other settings than the check asked for, another tool, or a layer nudged after the run. */
const BIG = { prop: 'scale', value: 150 };
const FAULTS = {
  'text.title': { exit: 1.4 }, 'text.splitLayers': { by: 'letters' }, 'text.kashida': { amount: 1 }, 'text.onPath': { kind: 'line', bend: 90 },
  'text.highlight': { word: 1 }, 'text.rotator': { hold: 2 }, 'text.captionBox': { pad: 40 }, 'text.karaoke': { mode: 'one' },
  'text.gradient': { from: '#FF5A3C', to: '#8052FF' }, 'text.outlineDraw': { duration: 2.6 }, 'text.fitFrame': { width: 70 }, 'text.echo': { delay: 0.4 },
  'text.lineBars': { pad: 30 }, 'text.caseClean': { mode: 'title' }, 'text.lens': { scale: 100, lift: 0 }, 'quick.releaseNull': 'nudge', 'quick.followPosition': { amount: 50 },
  'motion.keysToPlayhead': ['motion.offsetKeys', { frames: 3 }], 'motion.spaceKeys': ['motion.offsetKeys', { frames: 3 }], 'motion.offsetKeys': { frames: 4 }, 'motion.randomTiming': { range: 60 },
  'quick.applyEffect': { amount: 60 }, 'quick.setValue': { value: 140 }, 'quick.easeKeys': { influence: 60 }, 'quick.animate': { easeOut: 40 }, 'expressions.quick': { angle: -60 },
  // v1.43 the Pro commands
  'pro.silky': ['quick.easeKeys', { sides: 'both', influence: 60 }], 'pro.push': ['quick.setValue', BIG], 'pro.ramp': ['pro.freeze', {}], 'pro.tight': ['pro.dup', {}], 'pro.dup': ['pro.tight', {}], 'pro.matte': ['pro.seq', {}], 'pro.seq': ['pro.matte', {}],
  'pro.freeze': ['pro.silky', {}], 'pro.loop': ['pro.silky', {}], 'pro.depth': ['pro.push', {}], 'pro.cover': ['quick.setValue', BIG], 'pro.colour': ['quick.setValue', BIG], 'pro.time': ['quick.setValue', BIG],
  'director.look': { fixes: '[{"el":"e1","x":60}]' }, 'director.apply': { fixes: '[{"el":"e1","x":60}]' }
};

test('every check fails when its tool does something else, and says what is wrong', async () => {
  assert.deepEqual(Object.keys(FAULTS).sort(), TOOLS41.map((c) => c.tool).sort(), 'a fault for each of the 41');
  const { services, env } = await setup();
  const real = services.executor.run;
  services.executor.run = async (id, args, o) => {
    const f = FAULTS[id];
    if (Array.isArray(f)) return real(f[0], Object.assign({}, args, f[1]), o);
    if (f !== 'nudge') return real(id, Object.assign({}, args, f), o);
    const r = await real(id, args, o), L = env.project.activeItem._layers.find((l) => l.name === 'ST Card 1');
    const p = L.property('ADBE Transform Group').property('ADBE Position');
    p.setValue([p.value[0] + 5, p.value[1]]);
    return r;
  };
  let r;
  try { r = await TC.runToolChecks(services, { checks: TOOLS41 }); } finally { services.executor.run = real; }
  assert.deepEqual(r.rows.filter((x) => x.status !== 'fail').map((x) => x.id), [], 'every fault is caught');
  assert.ok(r.rows.every((x) => x.detail && !/^the check stopped/.test(x.detail)), r.rows.map((x) => `${x.id}: ${x.detail}`).join('\n'));
  assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp']);
});

test('the bar rows fail when Remove leaves something, when Update follows the playhead, when the bar looks wrong or cannot undo', async () => {
  const run = async (break_) => {
    const { services, env } = await setup(), mend = break_(services, env);
    let r; try { r = await TC.runToolChecks(services, { checks: BARS }); } finally { mend(); }
    assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp']);
    return r.rows;
  };
  const ex = (name, f) => (s) => { const real = s.executor[name]; s.executor[name] = f(real); return () => { s.executor[name] = real; }; };
  const lazy = await run(ex('restore', () => async () => ({ ok: true })));
  assert.deepEqual(lazy.filter((x) => x.status !== 'fail' || !/did not bring back/.test(x.detail)).map((x) => `${x.id}: ${x.detail}`), []);
  const late = await run(ex('run', (real) => (id, a, o) => real(id, a, Object.assign({}, o, { at: undefined }))));
  assert.deepEqual(late.filter((x) => x.status === 'fail').map((x) => x.id), ['bar:text.title', 'bar:quick.typewriter', 'bar:quick.counter', 'bar:design.template'], 'the tools with a beginning');
  assert.match(late[0].detail, /Update starts it at 1\.00 s instead of 0\.60 s/);
  const host = (f) => (s) => { const real = s.host.call; s.host.call = async (op, a, o) => f(op, await real.call(s.host, op, a, o)); return () => { s.host.call = real; }; };
  const blind = await run(host((op, r) => (op === 'rigs.present' ? { there: r.there.map(() => false) } : r)));
  assert.ok(blind.every((x) => x.status === 'fail' && /the bar finds 0 of/.test(x.detail)));
  const always = await run(host((op, r) => (op === 'rigs.present' ? { there: r.there.map(() => true) } : r)));
  assert.ok(always.every((x) => x.status === 'fail' && /after Ctrl\+Z the bar still finds/.test(x.detail)), 'what Ctrl+Z took away may not be called Applied');
});

test('the first report from After Effects: the reader is tried on a plain text first, and a blind one judges nobody', async () => {
  const { services, env } = await setup(), checks = TC.CHECKS.filter((c) => ['text.gradient', 'text.caseClean'].includes(c.tool));
  const good = await TC.runToolChecks(services, { checks });
  assert.equal(good.reader.via, 'comp');
  assert.deepEqual(good.reader.tries.map((t) => [t.via, t.ok]), [['comp', true], ['layer', false]], 'the text layer itself reads as empty');
  const real = services.host.call.bind(services.host);
  services.host.call = async (op, a) => { const r = await real(op, a); if (op === 'selftest.readText') r.samples.forEach((s) => { s.cells = s.cells.map(() => [0, 0, 0, 0]); }); return r; };
  let r;
  try { r = await TC.runToolChecks(services, { checks }); } finally { services.host.call = real; }
  assert.equal(r.reader.via, null);
  assert.deepEqual(r.rows.map((x) => [x.id, x.status]), [['text.gradient', 'unread'], ['text.caseClean', 'pass']]);
  assert.deepEqual([r.totals.pass, r.totals.fail, r.totals.unread], [1, 0, 1]);
  assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp'], 'the probe comp and its null are gone');
  assert.equal(env.project.activeItem.name, 'My Comp');
  // the email says it: neither a pass nor a failure
  const R = require('../extension/core/report');
  const text = R.asText(R.build({ id: 'MOE-ABC234', subject: { kind: 'check', check: r }, names: [], version: services.version, product: 'MOE', ae: '26', system: 'W' }));
  assert.match(text, /1 passed, 0 failed, 1 not read/);
  assert.match(text, /NOT READ {2}text\.gradient[\s\S]*Passed: text\.caseClean\nColours read through: nothing worked/);
});

test('Text on Path in the wrong place: the check finds where the letters are, and which option moves them', async () => {
  const { services } = await setup(), P = require('./mock/text-pixels'), real = P.glyphsAt;
  // letters hanging under the path unless Reverse Path is on
  P.glyphsAt = (L, t) => { const po = L.property('ADBE Text Properties').property('ADBE Text Path Options'), g = real(L, t); if (po.property('ADBE Text Path')._value && !po.property('ADBE Text Reverse Path')._value) g.forEach((c) => { c.at = [c.at[0] - Math.sin(c.ang) * c.h, c.at[1] + Math.cos(c.ang) * c.h]; }); return g; };
  let r;
  try { r = await TC.runToolChecks(services, { checks: TC.CHECKS.filter((c) => c.tool === 'text.onPath') }); } finally { P.glyphsAt = real; }
  const x = r.rows[0], f = x.numbers.found, n = (s) => s.split(' ').filter((v) => Number(v) > 10).length;
  assert.equal(x.status, 'fail');
  assert.deepEqual([n(f.above), n(f.below), n(f.reverse.above)], [0, 5, 5]);
  assert.equal(f.at.length, 4); assert.equal(f.ae.path, 1); assert.deepEqual(f.ae.mask.a, f.wanted.a);
  assert.ok(JSON.stringify(x.numbers).length < 1500, `${JSON.stringify(x.numbers).length} characters: the report cuts at 1500`);
});

test('Undo: a press After Effects ignores is "not measured", a tool that needs two presses fails', async () => {
  const pick = (id) => ({ checks: TC.CHECKS.filter((c) => c.tool === id) });
  const no = await setup({ refuse: true });
  const a = await TC.runToolChecks(no.services, pick('text.caseClean'));
  assert.equal(a.rows[0].status, 'pass', a.rows[0].detail);
  assert.equal(a.rows[0].undo.measured, false);
  assert.equal(a.totals.undoUnmeasured, 1);
  assert.deepEqual(no.env.project._items.map((i) => i.name), ['My Comp']);

  const two = await setup(), real = two.services.executor.run;
  // a value-only tool that writes in two undo groups: the layer census could not see it, the fingerprint does
  two.services.executor.run = async (id, args, o) => { const r = await real(id, args, o); const L = two.env.project.activeItem._layers[0]; await two.services.host.call('props.setValues', { compId: two.env.project.activeItem.id, label: 'MOE: Extra', items: [{ address: { layerId: L.id, matchNames: ['ADBE Transform Group', 'ADBE Opacity'] }, value: 50 }] }); return r; };
  let b;
  try { b = await TC.runToolChecks(two.services, pick('text.caseClean')); } finally { two.services.executor.run = real; }
  assert.equal(b.rows[0].status, 'fail');
  assert.match(b.rows[0].detail, /needs 2 Ctrl\+Z/);
});

test('a tool that fails says so, the others still run; Stop works between tools', async () => {
  const { services, env } = await setup();
  const real = services.executor.run;
  services.executor.run = async (id, ...a) => (id === 'text.kashida' ? { status: 'failed', errors: ['simulated'] } : real(id, ...a));
  let r;
  try { r = await TC.runToolChecks(services, { checks: TC.CHECKS.slice(1, 4) }); } finally { services.executor.run = real; }
  assert.deepEqual(r.rows.map((x) => x.status), ['pass', 'fail', 'pass']);
  assert.match(r.rows[1].detail, /did not run: simulated/);
  let n = 0;
  const s = await TC.runToolChecks(services, { shouldStop: () => n++ >= 2 });
  assert.equal(s.rows.length, 2); assert.equal(s.stopped, true);
  assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp']);
});

const V27 = ['quick.applyEffect', 'quick.setValue', 'quick.easeKeys', 'quick.animate', 'expressions.quick', 'director.look', 'director.apply'].concat(TC.CHECKS.filter((c) => /^pro\./.test(c.tool)).map(TC.idOf), BARS.map(TC.idOf)); // v1.27 MOE Quick's own, v1.35 Entry, v1.43 Pro, v1.38 the bar
test('only what has not passed is run again; a pass is kept across updates until its tool changes', async () => {
  const { services, env } = await setup(), real = services.executor.run;
  services.executor.run = async (id, ...a) => (id === 'text.onPath' ? { status: 'failed', errors: ['simulated'] } : real(id, ...a));
  let was;
  try { was = await TC.runToolChecks(services); } finally { services.executor.run = real; }
  was.moe = '1.24.3'; was.rows.forEach((r) => { delete r.moe; delete r.ae; }); // a result kept by 1.24.3, before rows said where they came from
  // what 1.24.7 changed (the text is measured where After Effects lines it up) is left again, the rest is kept
  assert.deepEqual(TC.leftOf(TC.CHECKS, was).map(TC.idOf), ['text.splitLayers', 'text.onPath', 'text.lineBars'].concat(V27));
  const same = TC.CHECKS.map((c) => Object.assign({}, c, { since: undefined }));
  const left = TC.leftOf(same, was);
  assert.deepEqual(left.map((c) => c.tool), ['text.onPath']);
  const seen = [], now = await TC.runToolChecks(services, { checks: left, onProgress: (i, n, c) => seen.push(c.tool) });
  assert.deepEqual(seen, ['text.onPath'], 'the others are not touched');
  const all = TC.mergeReport(was, now);
  assert.deepEqual(all.totals, { pass: ALL, fail: 0, unread: 0, undoUnmeasured: 0 });
  assert.deepEqual(all.rows.map((r) => r.id), TC.CHECKS.map(TC.idOf));
  assert.deepEqual([all.rows.find((r) => r.id === 'text.onPath').moe, all.rows[0].moe], [services.version, '1.24.3']);
  assert.deepEqual(TC.leftOf(same, all), []);
  // a tool changed after it passed is left again, until it passes in that version or a later one
  const changed = same.map((c) => (TC.idOf(c) === 'text.title' ? Object.assign({}, c, { since: '1.24.4' }) : c));
  assert.deepEqual(TC.leftOf(changed, all).map((c) => c.tool), ['text.title']);
  // v1.24.11: fixed after a fault in After Effects 2026, passed in 2025 only: still left in 2026, not in 2025
  const in25 = { moe: '1.24.10', rows: TC.CHECKS.map((c) => ({ id: TC.idOf(c), status: 'pass', moe: '1.24.10', ae: '25.6.6x4' })) };
  assert.deepEqual(TC.leftOf(TC.CHECKS, in25, '26.5.4x3').map(TC.idOf), ['text.splitLayers', 'text.onPath', 'text.lineBars'].concat(V27));
  assert.deepEqual(TC.leftOf(TC.CHECKS, in25, '25.6.6x4').map(TC.idOf), V27, 'the owner runs only the new ones');
  assert.deepEqual(TC.leftOf(TC.CHECKS, { rows: in25.rows.map((r) => Object.assign({}, r, { ae: '26.5.4x3', moe: '1.47.0' })) }, '26.5.4x3'), []);
  assert.equal(TC.leftOf(TC.CHECKS, null).length, ALL, 'a new computer has everything left');
  // the email says which MOE a kept pass is from
  const R = require('../extension/core/report');
  const text = R.asText(R.build({ id: 'MOE-ABC234', subject: { kind: 'check', check: all }, names: [], version: services.version, product: 'MOE', ae: '26', system: 'W' }));
  assert.match(text, /text\.title \(MOE 1\.24\.3\)/); assert.ok(!/text\.onPath \(MOE/.test(text));
  assert.deepEqual(env.project._items.map((i) => i.name), ['My Comp']);
});

test('the card\'s first button runs only the failed tool, and each row runs its own', async () => {
  const { JSDOM } = require('jsdom'), dom = new JSDOM('<!doctype html><body></body>');
  const keep = { document: global.document, window: global.window, Node: global.Node, HTMLElement: global.HTMLElement };
  Object.assign(global, { document: dom.window.document, window: dom.window, Node: dom.window.Node, HTMLElement: dom.window.HTMLElement });
  const C = require('../extension/app/ui/views/toolCheckCard'), real = TC.runToolChecks, asked = [];
  TC.runToolChecks = async (s, o) => { asked.push(o.checks.map((c) => c.tool)); return { moe: '1.24.4', ae: {}, startedAt: '2026-12-24T10:00:00Z', totals: {}, rows: o.checks.map((c) => ({ id: TC.idOf(c), status: 'pass', moe: '1.24.4' })) }; };
  try {
    let kept = { moe: '1.47.0', ae: { appVersion: '26.5' }, startedAt: '2026-12-23T10:00:00Z', totals: { pass: 23, fail: 1 }, rows: TC.CHECKS.map((c) => ({ id: TC.idOf(c), status: c.tool === 'text.onPath' ? 'fail' : 'pass', detail: 'x' })) };
    const app = { env: { mode: 'panel', panel: 'animate' }, state: { get: () => ({ hostInfo: {} }) }, copy() {}, scheduleRender() {}, refreshContext: async () => {}, services: { store: { get: () => kept, set: (k, v) => { kept = v; } }, host: {} } };
    Object.assign(C.st, { step: 'idle', report: null, rows: [] });
    const btn = (key) => C.toolCheckCard(app).querySelector(`[data-key="${key}"]`), tick = () => new Promise((r) => setTimeout(r, 5));
    assert.match(btn('tc-left').textContent, /^Check Text on Path$/);
    assert.match(btn('tc-run').textContent, /All 29/);
    btn('tc-left').click(); await tick();
    assert.deepEqual(asked, [['text.onPath']]);
    assert.equal(kept.rows.filter((r) => r.status === 'pass').length, ALL, 'the new result is kept with those before it');
    assert.equal(btn('tc-left'), null); assert.match(btn('tc-run').textContent, /Check all 29 again/);
    btn('tc-one-text.echo').click(); await tick();
    assert.deepEqual(asked[1], ['text.echo']);
  } finally { TC.runToolChecks = real; Object.assign(C.st, { step: 'idle', report: null, rows: [], list: [] }); Object.assign(global, keep); }
});

test('each plugin checks only its own tools and its own pages\' bars; the full panel has them all', () => {
  const of = (p) => TC.checksFor((id) => (SC.TOOLS[p] || []).includes(id));
  const n = Object.fromEntries(['animate', 'mograph', 'design', 'look', 'quick'].map((p) => [p, [of(p).length, of(p).filter((c) => c.bar).length]]));
  assert.deepEqual(n, { animate: [29, 4], mograph: [0, 0], design: [2, 2], look: [3, 3], quick: [0, 0] });
  assert.equal(TC.checksFor(null).length, ALL);
  assert.deepEqual(BARS.map((c) => c.tool).sort(), Object.keys(require('../extension/app/ui/pageBar').TOOLS).sort(), 'every tool with a bar is checked');
});

test('the two new reads work only on a self-test comp', async () => {
  const { services, comp } = await setup();
  for (const op of ['selftest.fingerprint', 'selftest.readText']) await assert.rejects(services.host.call(op, { compId: comp.id, layerId: comp._layers[0].id }), /self-test comp/);
});

test('the card: before, while it runs and after; a plugin without these tools has no card', () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><body></body>');
  const keep = { document: global.document, window: global.window, Node: global.Node, HTMLElement: global.HTMLElement };
  Object.assign(global, { document: dom.window.document, window: dom.window, Node: dom.window.Node, HTMLElement: dom.window.HTMLElement });
  try {
    const C = require('../extension/app/ui/views/toolCheckCard');
    let copied = '';
    const app = (env) => ({ env, state: { get: () => ({ hostInfo: {} }) }, copy: (t) => { copied = t; }, scheduleRender() {}, services: { store: { get: (k, d) => d, set() {} }, host: {} } });
    assert.equal(C.toolCheckCard(app({ mode: 'panel', panel: 'mograph' })), null);
    assert.equal(C.toolCheckCard(app({ mode: 'quick' })), null);
    const el = C.toolCheckCard(app({ mode: 'panel', panel: 'animate' }));
    assert.equal(el.querySelectorAll('.tc-row').length, 29);
    assert.match(el.textContent, /Check the 29 new tools/);
    assert.ok(!/Copy the result/.test(el.textContent), 'nothing to copy yet');
    C.st.step = 'done';
    C.st.report = { moe: '1', ae: { appVersion: '26.5' }, startedAt: '2026-12-22T10:00:00Z', totals: { pass: 1, fail: 1, undoUnmeasured: 1 }, rows: [{ id: 'text.title', status: 'pass', undo: { measured: false } }, { id: 'text.echo', status: 'fail', detail: 'copy 3 is 0 px from the text' }] };
    const done = C.toolCheckCard(app({}));
    assert.match(done.textContent, /1 passed · 1 failed/);
    assert.match(done.querySelector('.tc-row.fail').textContent, /copy 3 is 0 px from the text/);
    assert.match(done.textContent, /Undo was not measured on 1/);
    [...done.querySelectorAll('button')].find((b) => /Copy the result/.test(b.textContent)).click();
    assert.equal(JSON.parse(copied).rows.length, 2);
    Object.assign(C.st, { step: 'idle', report: null });
  } finally { Object.assign(global, keep); }
});
