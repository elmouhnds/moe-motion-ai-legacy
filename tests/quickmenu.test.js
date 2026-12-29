'use strict';
/** v1.42 one MOE Quick in Window > Extensions (docs/features/PLUGIN_SCOPE.md). The installers themselves run in tools/test-menu.sh. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const { quiet } = require('../tools/build-release'), E = require('../tools/edition');
const menus = (x) => [...x.matchAll(/<Menu>([^<]*)/g)].map((m) => m[1]), ids = (x) => [...x.matchAll(/<Extension Id="([^"]+)"/g)].map((m) => m[1]);

test('without its menu line the full panel keeps every window, and only that line is gone', () => {
  const m = read('extension/CSXS/manifest.xml'), q = quiet(m);
  assert.deepEqual(menus(m), ['MOE Motion AI', 'MOE Motion Kit', 'MOE Quick']); assert.deepEqual(menus(q), ['MOE Motion AI', 'MOE Motion Kit']);
  assert.deepEqual(ids(q), ids(m)); assert.equal(m.split('\n').length - q.split('\n').length, 1);
  assert.throws(() => quiet(q), /once/);
  assert.deepEqual(menus(E.manifest(E.PLUGINS.quick, '1.0.0')).filter((x) => x === 'MOE Quick').length, 1, 'the plugin of its own keeps its line');
});

test('only the full panel and MOE Quick touch the menu; the names survive the rewrite for each plugin', () => {
  const src = read('installer/moe-motion-ai.nsi');
  for (const id of ['animate', 'mograph', 'design', 'look']) assert.ok(!/FULL_MENU|<menu>/.test(E.nsi(src, E.PLUGINS[id])), id);
  for (const s of [src, E.nsi(src, E.PLUGINS.quick)]) {
    assert.match(s, /!define FULL {2}"tv\.madtomato\.moe\.motionai"/); assert.match(s, /!define QUICK "tv\.madtomato\.moe\.quick"/);
    const un = s.slice(s.indexOf('Section "Uninstall"')); assert.match(un, /!if "\$\{BUNDLE\}" == "\$\{QUICK\}"\s+!insertmacro FULL_MENU "manifest\.menu\.xml"/);
    assert.ok(s.indexOf('!insertmacro FULL_MENU "manifest.quiet.xml"') > s.indexOf('Call LiveFail\n    ${EndIf}\n    MessageBox'), 'after the files were read back');
  }
});
