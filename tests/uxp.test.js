'use strict';
/**
 * The UXP test build (docs/features/UXP_TEST.md) on the mock: the built main.js runs in a context where code from strings
 * is forbidden and nothing of ExtendScript exists ($, File, Folder, CompItem...), like UXP. Not After Effects.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('vm');
const { JSDOM } = require('jsdom');
const { createHostEnv } = require('./helpers/harness');
const { studioComp } = require('./fixtures/studio');
const { TA } = require('./fixtures/layout');
const { bundle } = require('../tools/build-uxp');
const { NAMES, startHost } = require('../uxp/src/host');

const CODE = bundle();
const html = require('fs').readFileSync(require('path').join(__dirname, '../uxp/index.html'), 'utf8').replace(/<script.*<\/script>/, '');

/** After Effects' module as the public notes describe 27.1: classes by "bound" constructors, influence x 100, no File. */
function uxpModule(sandbox, o = {}) {
  const ae = {};
  for (const n of NAMES) if (!['$', 'File', 'Folder'].includes(n) && !(o.without || []).includes(n)) ae[n] = sandbox[n];
  const Real = sandbox.KeyframeEase;
  ae.KeyframeEase = function (s, i) { const k = new Real(s, Math.min(100, i)); k.influence = Math.min(100, i * (o.ease || 1)); return k; };
  return ae;
}
async function open(o = {}) {
  const layers = [{ name: 'Logo', selected: true, transform: TA({ pos: [400, 300] }), rect: { left: -50, top: -50, width: 100, height: 100 } }, { name: 'Card', selected: true, transform: TA({ pos: [900, 600] }), rect: { left: -50, top: -50, width: 100, height: 100 } }];
  const h = createHostEnv(studioComp(layers, { comp: { name: 'My Comp' } }), new Map());
  Object.assign(h.env.undo, { menu: true, deep: true });
  const dom = new JSDOM(html), document = dom.window.document, copied = [];
  const ae = uxpModule(h.sandbox, o);
  const box = { document, navigator: { clipboard: { writeText: async (t) => { copied.push(t); } } }, setTimeout, clearTimeout, console, require: (id) => { if (id !== 'aftereffects') throw new Error(`no module ${id}`); return ae; } };
  vm.runInContext(CODE, vm.createContext(box, { codeGeneration: { strings: false, wasm: false } }));
  const $ = (id) => document.getElementById(id);
  const until = async (f) => { for (let i = 0; i < 6000 && !f(); i++) await new Promise((r) => setTimeout(r, 5)); assert.ok(f(), 'it answered'); };
  await until(() => !/^Connecting/.test($('where').textContent));
  return Object.assign(h, { $, until, copied });
}

test('one tool: Smart Null runs in the built panel, one undo group, and says what it did', async () => {
  const s = await open({ ease: 100 });
  assert.match(s.$('where').textContent, /^After Effects .* on UXP$/);
  const n = s.env.undo.entries.length;
  s.$('apply').click();
  await s.until(() => !/^(Working)?$/.test(s.$('applied').textContent));
  assert.equal(s.$('applied').className, 'out good', s.$('applied').textContent);
  const L = s.env.project.activeItem._layers;
  assert.equal(L[0].name, 'Control');
  assert.ok(L.slice(1).every((x) => x.parent === L[0]));
  assert.deepEqual(s.env.undo.entries.slice(n), ['MOE: Measure (temporary)', 'MOE: Parent to Null'], 'one write; the measuring step changes nothing (ONE_UNDO.md)');
  assert.equal(s.env.undo.mismatch || 0, 0);
});

// v1.47: director.look takes its pictures through the Render Queue and files, which this trial layer does not have
for (const ease of [1, 100]) test(`the 49 rows that write pass through the UXP layer (influence x ${ease}), and the result can be copied`, async () => {
  const s = await open({ ease });
  s.$('check').click();
  await s.until(() => /passed/.test(s.$('state').textContent));
  s.$('copy').click();
  await s.until(() => s.copied.length);
  const r = JSON.parse(s.copied[0]);
  assert.deepEqual(r.rows.filter((x) => x.status !== 'pass').map((x) => `${x.id}: ${x.detail}`), []);
  assert.equal(r.totals.pass, 49);
  assert.equal(r.via, 'UXP');
  assert.deepEqual(s.env.project._items.map((i) => i.name), ['My Comp'], 'nothing left in the project');
});

test('a name After Effects does not have is reported, never guessed', async () => {
  const h = createHostEnv(studioComp([]), new Map());
  const host = startHost(uxpModule(h.sandbox, { without: ['AutoOrientType', 'PropertyValueType'] }), {}, { version: '0' });
  assert.deepEqual(host.missing.filter((x) => ['AutoOrientType', 'PropertyValueType'].includes(x)).sort(), ['AutoOrientType', 'PropertyValueType']);
});
