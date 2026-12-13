'use strict';
/* v1.11.1 — the owner's report: with MOE panels open, text editing in After Effects broke (a selected word deselected,
   a font change refused). Background reads are now QUIET (nothing read while a Type tool is active) and ONE panel
   reads for all of them (app/ui/ctxShare.js). Mock results — the After Effects behaviour itself is still to be
   confirmed on the owner's machine. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTestServices } = require('./helpers/harness');
const fx = require('./fixtures/comps');
const share = require('../extension/app/ui/ctxShare');

/** count every read of the comp's selection while the test runs */
function spySelection(comp) {
  const proto = Object.getPrototypeOf(comp);
  const desc = (k) => Object.getOwnPropertyDescriptor(comp, k) || Object.getOwnPropertyDescriptor(proto, k);
  const hits = { selectedLayers: 0, selectedProperties: 0 };
  for (const k of Object.keys(hits)) {
    const d = desc(k);
    if (!d) continue;
    Object.defineProperty(comp, k, { configurable: true, get() { hits[k]++; return d.get ? d.get.call(comp) : d.value; } });
  }
  return hits;
}

test('Quiet read while a Type tool is active: answers { typing } and reads no layer, text or property', async () => {
  const { services, env, sandbox } = await createTestServices(fx.easeComp());
  const hits = spySelection(env.project.activeItem);
  for (const tool of ['Tool_TextH', 'Tool_TextV']) {
    env.project.toolType = sandbox.ToolType[tool];
    const ctx = await services.executor.readContext({ quiet: true });
    assert.equal(ctx.typing, true, tool);
    assert.equal(ctx.comp, null, 'not even the comp is read');
    assert.deepEqual(ctx.layers, []);
  }
  assert.deepEqual(hits, { selectedLayers: 0, selectedProperties: 0 });
  await services.executor.readContext();
  assert.ok(hits.selectedLayers > 0 && hits.selectedProperties > 0, 'the spy sees a full read');
});

test('A tool run (not quiet) still reads everything with the Type tool active; a quiet read with another tool reads as before', async () => {
  const { services, env, sandbox } = await createTestServices(fx.easeComp());
  env.project.toolType = sandbox.ToolType.Tool_TextH;
  const full = await services.executor.readContext();
  assert.ok(!full.typing);
  assert.ok(full.comp && full.layers.length > 0);
  env.project.toolType = sandbox.ToolType.Tool_Arrow;
  const quiet = await services.executor.readContext({ quiet: true });
  assert.ok(!quiet.typing);
  assert.deepEqual(quiet, full);
});

test('v1.14.1 tick(): a panel reads ONLY while it has the focus — never while After Effects has it', () => {
  const base = { now: 100000, hidden: false, pressing: false, lastInput: 0, focused: false, typingAt: 0, changedAt: 100000, ctxMs: 50 };
  // After Effects has the focus (the user may be editing any text there): no read, only what another panel read
  assert.equal(share.tick(base).act, 'pick');
  // the pointer has nothing to say any more: only the focus
  assert.equal(share.tick(Object.assign({}, base, { lastPointer: 99999 })).act, 'pick');
  // the user is in the panel: it reads
  assert.deepEqual(share.tick(Object.assign({}, base, { focused: true })), { act: 'read', wait: 2500 });
  // never while hidden, pressed or right after an input
  for (const o of [{ hidden: true }, { pressing: true }, { lastInput: 99500 }]) assert.equal(share.tick(Object.assign({}, base, o, { focused: true })).act, 'none');
  // typing a moment ago → wait longer; nothing changed for a minute → slow down; a slow host slows everything down
  assert.equal(share.tick(Object.assign({}, base, { focused: true, typingAt: 95000 })).wait, share.TYPING_WAIT);
  assert.equal(share.tick(Object.assign({}, base, { focused: true, changedAt: 100000 - share.IDLE_MS - 1 })).wait, share.IDLE_WAIT);
  assert.equal(share.tick(Object.assign({}, base, { focused: true, ctxMs: 2000 })).wait, 10000);
  assert.ok(!('leads' in share.create({ store: { get: () => null, set() {} } })), 'there is no background reader any more');
});

test('Publish and pick-up through the shared data folder (a file, never a host call)', () => {
  const docs = new Map();
  const store = { get: (k, d) => (docs.has(k) ? JSON.parse(JSON.stringify(docs.get(k))) : d), set: (k, v) => docs.set(k, JSON.parse(JSON.stringify(v))) };
  let t = 1000;
  const now = () => t;
  const a = share.create({ store }, 'animate', now), b = share.create({ store }, 'design', now);
  assert.equal(b.pick(), null);
  a.publish({ comp: { id: 7 }, layers: [{ index: 1 }] });
  t += 100;
  assert.deepEqual(b.pick(), { comp: { id: 7 }, layers: [{ index: 1 }] });
  assert.equal(b.pick(), null, 'picked once');
  assert.equal(a.pick(), null, 'a panel never picks up its own read');
  b.publish({ comp: { id: 8 } });
  t += share.FRESH_MS + 1;
  assert.equal(a.pick(), null, 'an old published context is not taken');
});
