'use strict';
/* Every version is a tag, and one can be built again (docs/VERSIONS.md); a trial of one plugin leaves the others' alone. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { versionsOf, titleOf, together } = require('../tools/versions');
const { carried } = require('../tools/trial');

test('a version is the last commit that changed what is installed, not a later note or marketing file', () => {
  const c = (hash, version, ships) => ({ hash, date: '2026-01-01', version, ships });
  assert.deepEqual(versionsOf([c('a', null, true), c('b', '1.0.0', true), c('c', null, true), c('d', null, false), c('e', '1.1.0', false), c('f', null, false)]).map((v) => [v.version, v.hash]), [['1.0.0', 'c'], ['1.1.0', 'e']]);
});

test('the versions of another branch are listed too, in order, and an existing tag is kept as it is', () => {
  const v = (version, hash) => ({ version, hash, date: 'd' });
  assert.deepEqual(together([v('1.9.0', 'a'), v('1.10.0', 'b')], [v('1.10.0', 'tagged'), v('1.9.1', 'quick')]).map((x) => [x.version, x.hash]), [['1.9.0', 'a'], ['1.9.1', 'quick'], ['1.10.0', 'tagged']]);
});

test('each version says what it brought, from the changelog', () => {
  const log = fs.readFileSync(path.join(__dirname, '../CHANGELOG.md'), 'utf8');
  assert.equal(titleOf(log, '1.8.0'), 'Entry designed as modules; the riyal and dirham as true signs');
  const all = [...log.matchAll(/^## \[([\d.]+)\]/gm)].map((m) => m[1]);
  assert.deepEqual(all.filter((x) => !titleOf(log, x)), []);
});

test('a trial of MOE Quick keeps the trial MOE Motion and MOE Animate have, and drops its own old files', () => {
  const tree = ['MOE-Animate-Setup-1.27.2.exe', 'MOE-Animate-latest.json', 'MOE-Motion-AI-Setup-1.27.2.exe', 'MOE-Quick-Setup-1.27.2.exe', 'MOE-Quick-latest.json', 'latest.json'].map((f, i) => `100644 blob ${'abcdef'[i]}1\t${f}`).join('\n');
  assert.deepEqual(carried(tree, ['quick']).map((x) => x[2]), ['MOE-Animate-Setup-1.27.2.exe', 'MOE-Animate-latest.json', 'MOE-Motion-AI-Setup-1.27.2.exe', 'latest.json']);
  assert.deepEqual(carried(tree, ['quick'])[0], ['100644', 'a1', 'MOE-Animate-Setup-1.27.2.exe']);
  assert.deepEqual(carried(tree, ['full', 'animate', 'quick']), []);
});
