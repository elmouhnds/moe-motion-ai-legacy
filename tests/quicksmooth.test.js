'use strict';
/* v1.46 docs/features/QUICK_SMOOTH.md: nothing black between two drawings, and no fade on the shortcut's wheel. Frame by frame: tools/audit-smooth.js. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '../extension', f), 'utf8'), css = read('css/app.css');

test('the ground of the window is the theme\'s own, never the old black key', () => {
  assert.match(css, /\.app-quick, body\.quick, html\.quick \{ background: var\(--bg-raised\); \}/);
  assert.doesNotMatch(css, /background: #010203/);
});
test('what leaves stays painted and is not measured', () => {
  assert.match(read('app/main.js'), /el\.closest\('\.gone, \.hold \.pie-ring'\)/);
  assert.match(read('app/ui/proPick.js'), /box\.classList\.add\('gone'\)/);
  assert.match(css, /\.pie-ov\.gone, \.qs\.gone, \.pro-pick\.gone \{ z-index: 0 !important; pointer-events: none; \}/);
});
test('the fades: opacity and colour only, never from 0, off with Reduced motion, never on the shortcut\'s wheel', () => {
  const a = css.indexOf('/* v1.46 (docs/features/QUICK_SMOOTH.md)'), b = css.indexOf('@keyframes pie-chip', a), part = css.slice(a, b);
  assert.match(part, /prefers-reduced-motion: no-preference/);
  const rules = part.split('\n').filter((l) => /(transition|animation):/.test(l)); assert.ok(rules.length >= 5);
  rules.forEach((l) => { assert.match(l, /data-motion="reduced"/); (l.match(/transition: ([^;]+)/) || [, ''])[1].split(',').filter(Boolean).forEach((t) => assert.match(t.trim(), /^(opacity|color|background-color) /)); });
  assert.match(part, /@keyframes qk-in \{ from \{ opacity: 0\.02; \} \}/);
  // only the page's own steps ask for it
  assert.doesNotMatch(read('app/main.js'), /soft: true/);
});
test('Live screen: the light\'s three colours are those of the pictures\' family, mixed solid into the theme', () => {
  const k = read('app/ui/quickLooks.js'), at = k.slice(k.indexOf('function screenLook'), k.indexOf('const MAKE'));
  assert.doesNotMatch(at, /rgba|stop-opacity|filter/);
  assert.doesNotMatch(at, /motor\(|requestAnimationFrame/, 'nothing in it runs by itself');
});
test('the page of the eight opens once: Enter again on the gear behind it does nothing', () => {
  const P = require('../extension/app/ui/proPick'); let drew = false;
  P.pick({ quickPick() {} }, { list: [], about: {}, slots: () => { drew = true; return []; } });
  assert.equal(drew, false);
});

test('v1.54 from the wheel to its settings and back: what leaves goes before what comes, and nothing is written on a window that is not cut yet', () => {
  const css = read('css/app.css'), qs = read('app/ui/quickSettings.js'), pie = read('app/ui/pie.js');
  assert.match(css, /\.pie-ov\.soft \{ animation: qk-from 110ms 95ms ease-out backwards; \}/); assert.match(css, /\.pie-ov\.gone\.fade, [^{]*\.qs\.gone > \*[^{]*\{ opacity: 0; transition: opacity 80ms linear; \}/);
  assert.match(css, /\.qs\.wait > \* \{ opacity: 0; \}/); assert.match(qs, /p\.then\(\(\) => setTimeout\(off, 40\)\)/, 'the words come after the window heard its outline');
  assert.match(pie, /left\(\); close\(\); if \(!soft\) left\(\);/); assert.match(qs, /glide\(app\)/, 'the see-through in steps');
});
