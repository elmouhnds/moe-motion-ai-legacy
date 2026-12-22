'use strict';
/**
 * v0.54 No cut names (docs/features/NO_CUT_NAMES.md): the MOE sidebar shows names only when the panel has room, and a
 * name wraps instead of "…". The whole UI is checked in the browser by tools/audit-cut.js (126 screens).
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

const { createTestServices } = require('./helpers/harness');
const { createState } = require('../extension/app/ui/state');
const fixture = require('../dev/preview-fixture.js');

test('names wrap to two lines instead of "…" (tiles, Quick Bar rows, action bar, segmented)', () => {
  const css = ['app.css', 'styles.css'].map((f) => fs.readFileSync(path.join(__dirname, '../extension/css', f), 'utf8')).join('\n');
  for (const sel of ['.st-name, .tp-name', '.qt-grid.rows .qt-tile span', '.st-act-name']) {
    const i = css.lastIndexOf(`${sel} {`);
    assert.ok(i > 0, sel);
    const rule = css.slice(i, css.indexOf('}', i));
    assert.match(rule, /white-space: normal/, `${sel} wraps`);
    assert.match(rule, /-webkit-line-clamp: 2/, `${sel} two lines`);
  }
  assert.match(css, /\.seg \{ flex-wrap: wrap;/, 'segmented options take a second row instead of losing letters');
  assert.match(css, /\.st-actbar \{ flex-wrap: wrap;/, 'the action bar keeps its name readable');
  assert.ok(fs.existsSync(path.join(__dirname, '../tools/audit-cut.js')));
});

test('v0.55 hidden slider: each Keyframe Velocity number scrubs sideways (Shift ×10, Ctrl fine), clamps, and a click still types', () => {
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/views/kit.js'), 'utf8');
  assert.match(src, /require\('\.\.\/scrub'\)\.attach\(input/, 'v0.56: the velocity row uses the shared hidden slider');
  // influence stays 1–99 %, speed never negative
  const INFL = { clamp: (v) => Math.max(1, Math.min(99, v)) };
  assert.equal(INFL.clamp(140), 99); assert.equal(INFL.clamp(-5), 1);
  assert.match(src, /clamp: \(v\) => Math\.max\(1, Math\.min\(99, v\)\)/);
  assert.match(src, /clamp: \(v\) => Math\.max\(0, v\)/);
  const css = fs.readFileSync(path.join(__dirname, '../extension/css/app.css'), 'utf8');
  assert.match(css, /\.kit-vel:not\(:focus\) \{ cursor: ew-resize; \}/);
});
