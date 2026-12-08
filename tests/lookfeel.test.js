'use strict';
/* v0.68 (docs/features/LOOK_AND_FEEL.md): Background Composer, frosted Glass, no banners in MOE. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const BC = require('../extension/app/ui/studio/bgComposer');
const S = require('../extension/app/ui/studio/sections');
const css = (f) => fs.readFileSync(path.join(__dirname, '../extension/css', f), 'utf8');

test('Background Composer: a plain palette swaps only the colours (your style and motion stay); a designed look takes all of it', () => {
  const sec = S.byId('backgrounds');
  assert.equal(sec.composer, 'background');
  const cur = { palette: 'tomato', style: 'mesh', motion: 'orbit', colorMotion: 'cycle', grain: 6, loop: 10 };
  const plain = sec.tiles.find((t) => !BC.fullLook(t));
  const look = sec.tiles.find((t) => BC.fullLook(t));
  assert.ok(plain && look, 'the library has both kinds');
  const a = BC.nextArgs(cur, plain);
  assert.equal(a.palette, plain.args.palette);
  assert.deepEqual([a.style, a.motion, a.colorMotion, a.grain, a.loop], ['mesh', 'orbit', 'cycle', 6, 10]);
  const b = BC.nextArgs(cur, look);
  for (const [k, v] of Object.entries(look.args)) assert.deepEqual(b[k], v, k);
  assert.ok(BC.fullLook({ user: true, tags: [] }), 'your own presets are complete looks');
  // the composer shows Style / Motion / Colours itself: Fine-tune lists only the rest, without the second preview
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/studio/bgComposer.js'), 'utf8');
  assert.match(src, /hide: \['palette', 'style', 'motion', 'colorMotion'\], noBody: true/);
  // palettes: still cards — only the stage animates
  // v0.73: each palette is a STILL frame of the real background (paletteCard, still: true) — only the stage animates
  assert.match(src, /require\('\.\.\/paletteCard'\)/);
  assert.match(require('fs').readFileSync(require('path').join(__dirname, '../extension/app/ui/paletteCard.js'), 'utf8'), /\{ still: !moves\(a\) \}/, 'a still look draws once; a moving one plays under the mouse');
  // the stage's canvas is replaced when the look changes (a reused canvas kept drawing the old look)
  assert.match(src, /'data-key': `bgc-canvas\|\$\{\[a\.palette/);
});

test('MOE (Classic) has no banners; composer pages explain themselves with their stage', () => {
  const chrome = require('../extension/app/ui/chrome');
  const mk = (layout) => ({ services: { settings: { get: () => ({ ui: { layout, banners: true } }) }, store: { get: (k, d) => d, set() {} }, registry: { list: () => [] } }, state: { get: () => ({}), set() {} } });
  assert.equal(chrome.banner(mk('moe'), 'expressions'), null);
  assert.equal(chrome.banner(mk('bento'), 'backgrounds'), null);
});

test('Glass is back to its v0.67 look (the v0.68 frost was removed at the owner\'s request); nothing newer than Chromium 99', () => {
  const st = css('styles.css');
  assert.ok(!/gl-drift|--g-frost|--g-blur/.test(st), 'no frost layer in Glass');
  // CEP 12 runs Chromium 99: color-mix(), :has(), container queries and nesting do not exist there
  for (const f of ['app.css', 'styles.css', 'tokens.css']) {
    const c = css(f);
    assert.ok(!/color-mix\(|:has\(|@container|\bcqw\b/.test(c), `${f} uses CSS that Chromium 99 lacks`);
  }
});

test('Glass uses MOE\'s sidebar (every shortcut on the left, no icon row on top); NOW actions and the narrow Anchor header have room', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/layouts.js'), 'utf8');
  assert.match(src, /if \(layout === 'glass'(?: \|\| layout === 'control')?\) \{\s*parts\.top = parts\.top\.slice\(1\);[^\n]*\n\s*parts\.side = moeRail\(app, s(?:, \{ iconsOnly: layout === 'control' \})?\);/);
  const L = require('../extension/app/ui/layoutGlass');
  const gsrc = fs.readFileSync(path.join(__dirname, '../extension/app/ui/layoutGlass.js'), 'utf8');
  assert.match(gsrc, /top: \[require\('\.\/quickbar'\)\.strip\(app\), AE\.searchBox\(app, s\)\]/, 'the strip Glass builds is the first top item — the one the sidebar replaces');
  assert.ok(L);
  assert.match(css('styles.css'), /\.gl-now-acts \{ margin-top: 12px; \}/);
  assert.match(css('app.css'), /\.kit-anchor\.mini \.kit-cap-row \{ flex-wrap: wrap;/);
});

test('v1.9.2 Backgrounds as an Instrument (Control): the angle on the stage, the motions beside it, the style painted, only the dials the look uses', async () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><body></body></html>');
  global.window = dom.window; global.document = dom.window.document; global.Node = dom.window.Node;
  const noop = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : noop), apply: () => noop, set: () => true });
  dom.window.HTMLCanvasElement.prototype.getContext = () => noop;
  const { createTestServices } = require('./helpers/harness');
  const { createState } = require('../extension/app/ui/state');
  const { services } = await createTestServices(require('../dev/preview-fixture.js'));
  const ctx = await services.executor.readContext();
  const BC = require('../extension/app/ui/studio/bgComposer');
  const sec = require('../extension/app/ui/studio/sections').byId('backgrounds');
  const app = { services, env: { mode: 'panel' }, state: createState({ ctx, studio: {}, args: {}, running: null, view: 'backgrounds' }), toast: () => {}, go: () => {}, render: () => {}, scheduleRender: () => {} };
  const keys = (el) => [...el.querySelectorAll('[data-key]')].map((x) => x.getAttribute('data-key'));
  app.state.set({ args: { 'design.background': Object.assign({}, sec.tiles[0].args, { style: 'linear', motion: 'drift', colorMotion: 'none', angle: 135 }) } });
  let el = BC.render(app, sec);
  let k = keys(el);
  for (const want of ['bgx-stage', 'bgx-angle', 'bgx-top', 'ccx-strip-bgx-motion', 'ccx-bgx-motion-orbit', 'bgx-styles', 'ccx-bgc-style-mesh', 'ccx-bgx-colour-cycle', 'bgx-deck', 'ccx-k-bgx-loop', 'ccx-k-bgx-amount', 'ccx-k-bgx-angle', 'ccx-k-bgx-spread', 'ccx-k-bgx-grain', 'bgx-from-0', 'bgx-to-2']) assert.ok(k.includes(want), want);
  assert.ok(!k.includes('ccx-k-bgx-colourAmount'), 'no Colour change dial while the colours stand still');
  assert.ok(el.querySelector('[data-key="bgx-frame"] [data-key="bgx-angle"]'), 'the angle is on the stage');
  assert.ok(el.querySelector('[data-key="bgx-top"] [data-key="ccx-strip-bgx-motion"]'), 'the motions stand beside the stage');
  assert.equal(el.querySelector('[data-key="bgx-to-2"]').getAttribute('aria-checked'), 'true');
  // the angle the dial reads is the angle the tool draws (gradientPoints: start → end along cos / sin in screen space)
  assert.equal(BC.angleOf(0, 0, -1, 1), 135); assert.equal(BC.angleOf(0, 0, 1, 0), 0); assert.equal(BC.angleOf(0, 0, 0, -1), 270);
  // a flat colour: no angle, no motion, one colour
  app.state.set({ args: { 'design.background': Object.assign({}, sec.tiles[0].args, { style: 'solid' }) } });
  el = BC.render(app, sec); k = keys(el);
  for (const gone of ['bgx-angle', 'ccx-k-bgx-angle', 'ccx-k-bgx-spread', 'ccx-k-bgx-loop', 'bgx-pick-to']) assert.ok(!k.includes(gone), `flat: no ${gone}`);
  assert.ok(el.querySelector('[data-key="ccx-bgx-motion-drift"]').disabled, 'a flat colour has nothing to move');
  // the other styles keep their composer (Glass changes only with pictures the owner approved)
  services.settings.update({ ui: { layout: 'glass' } });
  el = BC.render(Object.assign({}, app, { env: { mode: 'full' } }), sec);
  assert.ok(!el.querySelector('[data-key="bgx-stage"]'), 'Glass: the v0.68 composer');
  services.settings.update({ ui: { layout: 'control' } });
});
