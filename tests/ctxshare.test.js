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

test('tick(): who reads, who picks up, and how long to wait', () => {
  const base = { now: 100000, hidden: false, pressing: false, lastInput: 0, lastPointer: 0, focused: false, typingAt: 0, changedAt: 100000, ctxMs: 50 };
  const lead = () => true, follow = () => false;
  // nobody at this panel: only the claim holder reads, the others pick up its result
  assert.deepEqual(share.tick(Object.assign({}, base, { leads: lead })), { act: 'read', wait: 4000 });
  assert.equal(share.tick(Object.assign({}, base, { leads: follow })).act, 'pick');
  // the user is at this panel (focus or pointer): it reads for itself without asking the claim
  let asked = 0;
  assert.equal(share.tick(Object.assign({}, base, { focused: true, leads: () => { asked++; return false; } })).act, 'read');
  assert.equal(share.tick(Object.assign({}, base, { lastPointer: 95000, leads: () => { asked++; return false; } })).act, 'read');
  assert.equal(asked, 0);
  assert.equal(share.tick(Object.assign({}, base, { focused: true, leads: lead })).wait, 2500);
  // never while hidden, pressed or right after an input
  for (const o of [{ hidden: true }, { pressing: true }, { lastInput: 99500 }]) assert.equal(share.tick(Object.assign({}, base, o, { leads: lead })).act, 'none');
  // typing a moment ago → wait longer, even at the panel
  assert.equal(share.tick(Object.assign({}, base, { focused: true, typingAt: 95000, leads: lead })).wait, share.TYPING_WAIT);
  // nothing changed for a minute and nobody here → slow down; a slow host slows everything down
  assert.equal(share.tick(Object.assign({}, base, { changedAt: 100000 - share.IDLE_MS - 1, leads: lead })).wait, share.IDLE_WAIT);
  assert.equal(share.tick(Object.assign({}, base, { ctxMs: 2000, leads: lead })).wait, 10000);
});

test('One background reader for all panels: the claim, publish and pick-up through the shared data folder', () => {
  const docs = new Map();
  const store = { get: (k, d) => (docs.has(k) ? JSON.parse(JSON.stringify(docs.get(k))) : d), set: (k, v) => docs.set(k, JSON.parse(JSON.stringify(v))) };
  let t = 1000;
  const now = () => t;
  const a = share.create({ store }, 'animate', now), b = share.create({ store }, 'design', now);
  assert.equal(a.leads(), true);
  assert.equal(b.leads(), false, 'a second panel does not read while the first holds the claim');
  assert.equal(b.pick(), null);
  a.publish({ comp: { id: 7 }, layers: [{ index: 1 }] });
  t += 100;
  assert.deepEqual(b.pick(), { comp: { id: 7 }, layers: [{ index: 1 }] });
  assert.equal(b.pick(), null, 'picked once');
  assert.equal(a.pick(), null, 'a panel never picks up its own read');
  // the reader's panel closes (no more ticks): its claim lapses and another panel takes over
  t += share.CLAIM_MS + 1;
  assert.equal(b.leads(), true);
  assert.equal(a.leads(), false);
  // an old published context is not taken
  b.publish({ comp: { id: 8 } });
  t += share.FRESH_MS + 1;
  assert.equal(a.pick(), null);
  b.release();
  assert.equal(a.leads(), true);
});
