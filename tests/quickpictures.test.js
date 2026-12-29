'use strict';
/**
 * v1.29 the library of pictures (docs/features/QUICK_PICTURES.md, approved by the owner on a live preview): everything a slice
 * may hold has a picture, an icon and a whole name. Pure / mock only: nothing here says what After Effects does.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../extension/app/ui/quickPictures');
const Q = require('../extension/app/ui/quickPie');
const K = require('../extension/app/ui/quickLooks');
const CAT = require('../extension/features/quickapply/catalog');
const UI = require('../extension/app/ui/icons-ui');

test('every command the catalogue asks for is a slice with its own name, icon and picture; no name twice', () => {
  const by = new Map(Q.COMMANDS.map((c) => [c[0], c]));
  assert.equal(by.size, Q.COMMANDS.length); assert.equal(new Set(Q.COMMANDS.map((c) => c[1])).size, Q.COMMANDS.length);
  for (const n of CAT.MENU) {
    assert.ok(by.has(n), n);
    const a = Q.resolve(`ae:${n}`), dots = Q.resolve(`ae:${n.replace(/\.\.\.$/, '…')}`);
    assert.equal(typeof K.demoOf(a), 'function', n); assert.ok(K.demoOf(dots), `${n} with one dot sign`);
    assert.equal(dots.label, a.label); assert.notEqual(a.icon, 'menu');
  }
  P.COMMANDS.forEach((c) => assert.ok(UI[Q.resolve(`ae:${c[0]}`).icon], c[0]));
});

test('effects: a picture and an icon by match name in any language, by category for another maker, a general one at the end', () => {
  // what has no match name in the Scripting Guide's list is known by its English name alone (quickPicturesMore.js)
  const MORE = Object.values(require('../extension/app/ui/quickPicturesMore')(() => null).EFFECTS).flatMap((o) => Object.keys(o));
  assert.equal(P.FX.size, Object.keys(P.MATCH).length + MORE.length); for (const n of MORE) { const a = Q.resolve(`fx:any|${n}`); assert.ok(!P.MATCH[n] && UI[a.icon], n); assert.notEqual(a.icon, 'lu-undefined', n); }
  const seen = new Set();
  for (const [n, mn] of Object.entries(P.MATCH)) for (const m of [].concat(mn)) {
    assert.ok(P.FX.has(n), n); assert.ok(!seen.has(m), `${m} twice`); seen.add(m);
    const en = Q.resolve(`fx:${m}|${n}`), other = Q.resolve(`fx:${m}|Ein anderer Name`);
    assert.ok(UI[en.icon], `${n}: ${en.icon}`); assert.equal(other.icon, en.icon); assert.equal(other.label, 'Ein anderer Name');
    assert.equal(en.args.effectName, n, 'the tool gets the whole name'); assert.equal(typeof K.demoOf(en), 'function');
  }
  assert.equal(Q.resolve('fx:ADBE Easy Levels2|Levels').icon, `lu-${P.iconOf(P.EFFECTS['Color Correction'].Levels[0])}`);
  const mine = 'fx:XX Maker|Maker Thing';
  assert.equal(Q.resolve(mine).icon, `lu-${P.iconOf(P.FAMILY[''])}`);
  P.learn([{ m: 'XX Maker', c: 'Distort' }]);
  assert.equal(Q.resolve(mine).icon, `lu-${P.iconOf(P.FAMILY.Distort)}`);
});

test('presets by their folder, the person’s own ones too; a name from the object’s own keys is not a picture', () => {
  for (const f of ['C:\\AE\\Support Files\\Presets\\Text\\Animate In\\Fade.ffx', '/Users/x/Documents/Adobe/After Effects 2026/User Presets/a.ffx', 'x.ffx']) {
    const a = Q.resolve(`pr:${f}`); assert.ok(UI[a.icon], f); assert.equal(typeof K.demoOf(a), 'function', f);
  }
  assert.ok(!P.command('constructor')); assert.ok(!K.demoOf({ id: 'ae:constructor' }));
});

test('Ctrl+Z is promised only where it is known; a command that needs nothing runs with no comp', () => {
  const app = { state: { get: () => ({ ctx: { comp: {}, layers: [{ type: 'av' }], properties: [] } }) }, services: {} };
  for (const n of ['Copy', 'Save', 'Track Camera', 'Remove Unused Footage', 'New Composition...', 'Time Stretch...']) assert.equal(Q.picked(app, { label: n, command: n }).undo, false, n);
  for (const n of ['Flip Horizontal', 'Cut', 'Paste', 'Remove All', 'New Mask']) assert.equal(Q.picked(app, { label: n, command: n }).undo, true, n);
  assert.equal(Q.readyOn('any', null).ok, true); assert.equal(Q.readyOn('layer', null).ok, false);
});

test('the slice picker offers a command of the library only when this After Effects knows it', () => {
  const app = (commands) => ({ env: { cs: { getHostEnvironment: () => ({ appVersion: '26.0' }) } }, services: { quickCatalog: { data: commands && { effects: [], presets: [], commands } } } });
  const refs = (a) => Q.catalog(a).map((c) => c.ref);
  assert.ok(refs(app(['Flip Horizontal', 'Time Stretch…'])).includes('ae:Flip Horizontal')); assert.ok(refs(app(['Time Stretch…'])).includes('ae:Time Stretch...'));
  assert.ok(!refs(app(['Time Stretch…'])).includes('ae:Flip Horizontal')); assert.ok(refs(app(null)).includes('ae:Easy Ease') && !refs(app(null)).includes('ae:Paste'));
});

test('a saved catalogue that asked for fewer commands is read again at once', async () => {
  const old = { effects: [{ n: 'Glow', m: 'ADBE Glo2', c: 'Stylize' }], presets: [], commands: ['Save'], at: Date.now() };
  let calls = 0; const host = { call: async (op) => { calls++; return op === 'catalog.effects' ? { effects: old.effects } : op === 'catalog.presets' ? { presets: [] } : { commands: [{ name: 'Paste' }] }; } };
  let kept = old; const saved = { read: () => kept, write: (d) => { kept = d; } };
  const c = CAT.createCatalog(host, { saved }); assert.ok(c.ready()); assert.deepEqual((await c.get()).commands, ['Paste']); assert.equal(calls, 3);
  const again = CAT.createCatalog(host, { saved }); await again.get(); assert.equal(calls, 3, 'fresh: not asked again');
});

test('one style: a picture says when it is about colour; a preset and a tool from outside have one shape each', () => {
  const L = require('../extension/app/ui/quickLight'), of = (r) => K.demoOf(Q.resolve(r));
  assert.equal(of('fx:ADBE CurvesCustom|Curves').scene, true); assert.equal(of('fx:ADBE Gaussian Blur 2|Gaussian Blur').scene, false);
  assert.equal(of('fx:ADBE Ramp|Verlauf').fills, true, 'by its match name, in any language'); assert.equal(of('pr:/ae/Presets/Backgrounds/Silk.ffx').fills, true);
  assert.equal(of('fx:XX Saber|Saber').scene, false); assert.equal(L.two('Deep Glow'), 'DG'); assert.equal(L.two('Saber'), 'SA'); assert.equal(L.two('OpticalFlares'), 'OF'); assert.equal(L.two('توهج ناعم'), 'تن'); assert.equal(L.two('...'), '?');
  // the pen counts what is drawn: the path of a preset comes from its name, the same every time
  const path = (r) => { let out = ''; const d = { A: 'a', G: 'g', line: (p) => { out += p.flat().map((n) => n.toFixed(1)); }, dot() {}, star(x, y) { out += `|${x.toFixed(1)},${y.toFixed(1)}`; } }; of(r)(d, 0.5); return out; };
  const U = 'pr:/u/Adobe/After Effects/User Presets/';
  assert.equal(path(`${U}Smooth Pop.ffx`), path('pr:C:\\x\\User Presets\\Smooth Pop.ffx')); assert.notEqual(path(`${U}Smooth Pop.ffx`), path(`${U}Logo Bounce.ffx`));
  assert.ok(!/NaN/.test(path(`${U}.ffx`)));
});
