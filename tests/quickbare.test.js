'use strict';
/**
 * MOE Quick's window: what is drawn in it, by the numbers (docs/features/QUICK_LOOKS.md).
 *
 * v1.0.2 took the disc out: the window was see-through by COLOUR then, so every fade over the key colour came out as a
 * solid band, and the panel's soft disc read as a black ring over the timeline (the owner). Since the window is cut to
 * the outline of what is drawn (core/platform/shapeWin.js) a solid, round surface is safe - and v1.26 is one: the wheel is a disc
 * the window is cut to. These tests keep it solid, inside the window, and the same drawing in Quick Home.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const dom = new JSDOM('<!doctype html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.Node = dom.window.Node;

const K = require('../extension/app/ui/quickLooks');
const read = (p) => fs.readFileSync(path.join(__dirname, '..', 'extension', p), 'utf8');
const css = read('css/app.css');
const [, H, W] = read('CSXS/manifest.xml').match(/<Size><Height>(\d+)<\/Height><Width>(\d+)<\/Width><\/Size>/g).pop().match(/<Height>(\d+)<\/Height><Width>(\d+)<\/Width>/).map(Number);

test('the wheel is one solid circle inside the window, and nothing on it can fade over the key colour', () => {
  assert.ok(2 * (K.DISC + 1) <= W && 2 * (K.DISC + 1) <= H, `the disc needs ${2 * K.DISC + 2}, the window is ${W} x ${H}`);
  assert.match(css, /\.qk-wheel \.pie-disc \{ fill: var\(--bg\); stroke: var\(--line-strong\); opacity: 1; \}/);
  assert.match(css, /\.qk-wheel \.pie-slot \{[^}]*background: none; box-shadow: none/);
  assert.match(css, /body\.quick \.pie-ring \{ left: -157px; top: -157px; width: 314px; height: 314px; \}/);
  // the cut is made from the circle, not from the slices' boxes (an opened slice of the fan is wider than the disc)
  const main = read('app/main.js');
  assert.match(main, /const SHAPED = '\.pie-ring \.pie-disc, \.pie-centre, \.pie-x, \.pie-set, \.pie-res, \.qk-done, \.qs, \.pro-pick'/);
});

test('every slice keeps its icon and name on the disc, clear of the middle, in every look', () => {
  const size = css.match(/\.qk-wheel \.pie-slot \{ width: (\d+)px; height: (\d+)px/).slice(1).map(Number);
  const centre = Number(css.match(/body\.quick \.pie-centre \{[^}]*width: (\d+)px/)[1]) / 2;
  for (const [id] of K.LOOKS) {
    const L = K.create(id, { hold: true });
    for (let i = 0; i < 8; i++) {
      const [x, y] = K.polar(i * 45, L.r);
      assert.ok(Math.hypot(x, y) - size[1] / 2 >= centre - 4, `${id} ${i}: over the middle`);
      // what is written there is an icon with a name of two lines at most: 46 px high in the middle of the slice's box
      for (const dy of [-23, 23]) assert.ok(Math.hypot(x, y + dy) <= K.DISC - 2, `${id} ${i}: past the edge`);
    }
  }
});

test('the cancel stands clear of the disc and inside the window', () => {
  const [l, t] = css.match(/body\.quick \.pie-x \{ left: (\d+)px; top: -(\d+)px;/).slice(1).map(Number);
  assert.ok(l + 28 <= W / 2 && t <= H / 2);
  assert.ok(Math.hypot(l + 14, t - 14) - 14 > K.DISC, 'the cancel touches the disc');
});

test('the gear is small, beside the cancel, clear of it and of the disc', () => {
  const [x] = css.match(/body\.quick \.pie-x \{ left: (\d+)px/).slice(1).map(Number);
  const [l, t, w] = css.match(/body\.quick \.pie-set \{ position: absolute; left: (\d+)px; top: -(\d+)px; display: grid; place-items: center; width: (\d+)px/).slice(1).map(Number);
  assert.ok(w === 24 && l + w <= x && x - (l + w) <= 6 && t <= H / 2);
  assert.ok(Math.hypot(l + w / 2, t - w / 2) - w / 2 > K.DISC, 'the gear touches the disc');
});

test('v1.25 the search bar and its list fit the same window', () => {
  const bar = css.match(/body\.quick \.pie\.searching \.pie-centre \{ left: -(\d+)px; top: -(\d+)px; width: (\d+)px; height: (\d+)px/).slice(1).map(Number);
  const res = css.match(/body\.quick \.pie\.searching \.pie-res \{ left: -(\d+)px; top: -(\d+)px; width: (\d+)px; max-height: (\d+)px/).slice(1).map(Number);
  for (const [l, t, bw] of [bar, res]) { assert.ok(l * 2 <= W && (bw - l) * 2 <= W); assert.ok(t * 2 <= H); }
  assert.ok((res[3] - res[1]) * 2 <= H, 'the list ends inside the window');
  assert.ok(Math.abs((bar[1] - bar[3]) - res[1]) <= 1, 'the list starts where the bar ends');
});
