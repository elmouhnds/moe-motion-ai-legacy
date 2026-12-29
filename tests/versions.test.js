'use strict';
/* Every version is listed with its commit, and one can be built again (docs/VERSIONS.md); a trial of one plugin leaves the others' alone. */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { versionsOf, titleOf, together, listed } = require('../tools/versions');
const { carried, named, ALL } = require('../tools/trial');

test('a version is the last commit that changed what is installed, not a later note or marketing file', () => {
  const c = (hash, version, ships) => ({ hash, date: '2026-01-01', version, ships });
  assert.deepEqual(versionsOf([c('a', null, true), c('b', '1.0.0', true), c('c', null, true), c('d', null, false), c('e', '1.1.0', false), c('f', null, false)]).map((v) => [v.version, v.hash]), [['1.0.0', 'c'], ['1.1.0', 'e']]);
});

test('the versions of another branch are listed too, in order, and a listed one never moves', () => {
  const v = (version, hash) => ({ version, hash, date: 'd' });
  assert.deepEqual(together([v('1.9.0', 'a'), v('1.10.0', 'b')], [v('1.10.0', 'listed'), v('1.9.1', 'quick')]).map((x) => [x.version, x.hash]), [['1.9.0', 'a'], ['1.9.1', 'quick'], ['1.10.0', 'listed']]);
});

test('the list on GitHub is read back whole, newest first, every version with its commit', () => {
  const md = fs.readFileSync(path.join(__dirname, '../docs/VERSIONS.md'), 'utf8'), all = listed(md);
  assert.equal(all.length, md.split('\n').filter((l) => /^\| \[\d/.test(l)).length);
  assert.ok(all.length >= 176); assert.equal(new Set(all.map((v) => v.version)).size, all.length);
  assert.deepEqual(together(all, []).reverse(), all);
  assert.equal(all.find((v) => v.version === '1.27.2').hash, 'd8b2f38' + all.find((v) => v.version === '1.27.2').hash.slice(7));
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
  // v1.35: MOE Quick for Premiere is made in Quick's own chat; a trial of Entry must not take it off the owner's computer
  const more = `${tree}\n100644 blob ab1\tMOE-Quick-Premiere-Setup-1.34.0.exe\n100644 blob ab2\tMOE-Quick-Premiere-latest.json`;
  assert.deepEqual(carried(more, ['full', 'animate', 'quick']).map((x) => x[2]), ['MOE-Quick-Premiere-Setup-1.34.0.exe', 'MOE-Quick-Premiere-latest.json']);
});

test('1.33 MOE Quick for Premiere has a trial channel of its own: named alone or beside others, and no other trial takes it away', () => {
  assert.deepEqual(named('quickpr'), ['quickpr']); assert.deepEqual(named('quick,quickpr'), ['quick', 'quickpr']); assert.throws(() => named('nope'));
  assert.ok(!named('full').includes('quickpr')); assert.ok(!require('../tools/stage-update').PRODUCTS.some((p) => p.id === 'quickpr'), 'it is not published to customers');
  const at = (f) => `100644 blob ${'a'.repeat(40)}\t${f}`, tree = ['MOE-Quick-Setup-1.32.0.exe', 'MOE-Quick-latest.json', 'MOE-Quick-Premiere-Setup-1.33.0.exe', 'MOE-Quick-Premiere-latest.json', 'latest.json'].map(at).join('\n');
  const kept = (ids) => carried(tree, ids).map((x) => x[2]);
  assert.deepEqual(kept(['quick']), ['MOE-Quick-Premiere-Setup-1.33.0.exe', 'MOE-Quick-Premiere-latest.json', 'latest.json']);
  assert.deepEqual(kept(['quickpr']), ['MOE-Quick-Setup-1.32.0.exe', 'MOE-Quick-latest.json', 'latest.json']);
  const { P } = require('../tools/build-premiere'), U = require('../extension/core/updater'); assert.ok(ALL.some((p) => p.feed === P.feed && p.product === P.bundle)); assert.equal(U.SUITE[P.bundle], undefined, 'the After Effects plugins never look for it');
});
