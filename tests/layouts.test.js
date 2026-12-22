'use strict';
/**
 * v1.24 One style (docs/features/ONE_STYLE.md): the panel has one style, Control; every section stays reachable from it, and
 * nothing in the code or the CSS still belongs to the styles that went.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const L = require('../extension/app/ui/layouts');
const A = require('../extension/app/ui/actions');
const studio = require('../extension/app/ui/studio/sections');

const EXT = path.join(__dirname, '../extension');
const read = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const SECTIONS = [...new Set(studio.WORKSPACES.flatMap((w) => w.items))];

test('one style: Control; a saved Bento, Glass or MOE (or anything older) opens in it, and says so once', () => {
  assert.equal(L.STYLE, 'control');
  for (const old of ['bento', 'glass', 'moe', 'ae', 'studio', 'hub', 'bar', 'workspace', 'apple']) assert.ok(L.RETIRED.includes(old), old);
  for (const f of ['layoutBento.js', 'layoutGlass.js', 'layoutAE.js', 'arrange.js']) assert.ok(!fs.existsSync(path.join(EXT, 'app/ui', f)), `${f} is gone`);
  const shell = read('app/ui/shell.js');
  assert.match(shell, /RETIRED\.includes\(services\.settings\.get\(\)\.ui\.layout\)/);
  assert.match(shell, /MOE has one style now: Control/);
});

test('every section is one click away: the Libraries row (NAV) lists every page of every workspace', () => {
  for (const id of SECTIONS) { assert.ok(studio.byId(id), id); assert.ok(studio.NAV.includes(id), `${id} is in the Libraries row`); }
  assert.match(read('app/ui/layoutControl.js'), /studio\.NAV\.filter\(\(id\) => id !== 'home'\)/);
});

test('no file requires, and no CSS rule styles, a style that went', () => {
  const files = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (/\.js$/.test(f)) files.push(p); } })(path.join(EXT, 'app'));
  for (const f of files) assert.ok(!/require\('[^']*layout(AE|Bento|Glass)'\)/.test(fs.readFileSync(f, 'utf8')), path.relative(EXT, f));
  for (const f of ['css/app.css', 'css/styles.css']) assert.ok(!/\.layout-(bento|glass|moe|ae)\b/.test(read(f)), f);
});

test('v0.85: the Assistant button has its own mark and states — not the Look stage\'s icon, no motion without a reason', () => {
  const fs = require('fs'); const path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/assistant.js'), 'utf8');
  assert.ok(!/icon\('sparkles'/.test(src), 'sparkles is the Look stage');
  assert.match(src, /c\.phase === 'thinking' \? 'busy' : ''/);
  assert.match(src, /!c\.open && tips\.length \? 'hint' : ''/);
  const css = fs.readFileSync(path.join(__dirname, '../extension/css/app.css'), 'utf8');
  const base = css.match(/\.as-aura::before \{[^}]*\}/)[0];
  assert.ok(!/animation/.test(base), 'the rim is still unless there is a reason');
  assert.match(css, /\.as-fab\.hint \.as-aura::before \{ animation: as-turn [^;]* 1; \}/);
  assert.match(css, /\.as-fab\.busy \.as-aura::before \{ animation: as-turn [^;]*infinite; \}/);
  assert.match(css, /:root\[data-motion="reduced"\] \.as-fab \.as-aura::before[^{]*\{ animation: none !important; \}/);
  assert.match(css, /\.as-fab \{[^}]*width: 44px; height: 44px;/, 'the bars reserve 44 px');
  assert.ok(!/backdrop-filter/.test(css.match(/\.as-core \{[^}]*\}/)[0]));
  const styles = fs.readFileSync(path.join(__dirname, '../extension/css/styles.css'), 'utf8');
  assert.match(styles, /\.app\.layout-control \.as-fab \{/);
});

test('v0.86: the Assistant says AI on its button; its window lists what it sees and splits Do / Ask; the mode comes from the conversation', () => {
  const fs = require('fs'); const path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '../extension/app/ui/assistant.js'), 'utf8');
  assert.match(src, /h\('span', \{ class: 'as-ai' \}, 'AI'\)/);
  assert.match(src, /class: 'as-sees'/);
  assert.match(src, /'data-key': 'as-tab-do'/); assert.match(src, /'data-key': 'as-tab-ask'/);
  const W = require('../extension/app/ui/workflow');
  for (const k of Object.keys(W.PROMPTS)) { assert.ok(W.ASK[k] && W.ASK[k].length >= 2, `ASK ${k}`); assert.ok(W.HEAD[k], `HEAD ${k}`); assert.ok(W.ASK[k].every((q) => /\?$/.test(q)), `questions ${k}`); }
  const { mode } = require('../extension/app/ui/assistant');
  assert.equal(mode({ thread: [] }), '');
  assert.equal(mode({ thread: [{ role: 'user', text: 'x' }] }), '', 'nothing is claimed before an answer');
  assert.equal(mode({ thread: [{ role: 'user' }, { role: 'assistant', kind: 'local' }] }), 'offline');
  assert.equal(mode({ thread: [{ role: 'assistant', kind: 'local' }, { role: 'user' }, { role: 'assistant', text: 'a' }] }), 'claude');
});
