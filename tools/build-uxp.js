'use strict';
/**
 * Build the UXP test (docs/features/UXP_TEST.md) → dist/uxp/MOE-UXP-Test/{manifest.json,index.html,main.js}
 *   node tools/build-uxp.js
 * One file, no eval: every module main.js reaches and every host .jsx is wrapped in a function here. UXP forbids code
 * made from strings, and three plans build their reference with new Function(SRC): the same text is written in its place.
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');
const { NAMES } = require('../uxp/src/host');

const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'dist/uxp/MOE-UXP-Test');
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

/** new Function(`...`)() → (function () { ... })(), with the text the module really makes. */
function inlineFunctions(file, src) {
  const made = [], req = Module.createRequire(file), m = { exports: {} };
  const Rec = function (body) { made.push(body); return new Function(body); };
  new Function('module', 'exports', 'require', 'Function', src)(m, m.exports, req, Rec);
  let i = 0;
  const out = src.replace(/new Function\(`[^`]*`\)/g, () => `(function () {\n${made[i++]}\n})`);
  if (i !== made.length || /new Function\(/.test(out)) throw new Error(`${rel(file)}: a new Function this build cannot write out`);
  return out;
}

function bundle() {
  const mods = new Map();
  (function add(file) {
    if (mods.has(file)) return;
    mods.set(file, null);
    let src = fs.readFileSync(file, 'utf8');
    if (file.endsWith('.json')) { mods.set(file, `module.exports = ${src};`); return; }
    if (/new Function\(/.test(src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))) src = inlineFunctions(file, src);
    const req = Module.createRequire(file);
    src = src.replace(/\brequire\((['"])(\.[^'"]+)\1\)/g, (_, q, id) => { const f = req.resolve(id); add(f); return `require(${JSON.stringify(rel(f))})`; });
    mods.set(file, src);
  }(path.join(ROOT, 'uxp/src/main.js')));
  const index = fs.readFileSync(path.join(ROOT, 'extension/host/index.jsx'), 'utf8');
  const order = [...index.slice(index.indexOf('var files'), index.indexOf('];')).matchAll(/'([^']+\.jsx)'/g)].map((m) => m[1]);
  const host = order.map((f) => `${JSON.stringify(f)}: function (${NAMES.join(', ')}) {\n${fs.readFileSync(path.join(ROOT, 'extension/host', f), 'utf8')}\n}`);
  const version = require('../package.json').version;
  return `/* MOE UXP Test ${version}: built by tools/build-uxp.js, not edited by hand */
(function (outer) {
var MODS = {
${[...mods].map(([f, s]) => `${JSON.stringify(rel(f))}: function (module, exports, require) {\n${s}\n}`).join(',\n')}
};
var HOST = {
${host.join(',\n')}
};
var cache = {};
function load(id) {
  if (!MODS[id]) throw new Error('Not in this build: ' + id);
  if (!cache[id]) { cache[id] = { exports: {} }; MODS[id](cache[id], cache[id].exports, load); }
  return cache[id].exports;
}
load('uxp/src/main.js').start({ ae: outer('aftereffects'), files: HOST, version: ${JSON.stringify(version)}, document: document, navigator: navigator });
}(require));
`;
}

function build(out = OUT) {
  fs.mkdirSync(out, { recursive: true });
  for (const f of ['manifest.json', 'index.html']) fs.copyFileSync(path.join(ROOT, 'uxp', f), path.join(out, f));
  fs.writeFileSync(path.join(out, 'main.js'), bundle());
  return out;
}

if (require.main === module) { const o = build(); console.log(`${rel(o)}: ${Math.round(fs.statSync(path.join(o, 'main.js')).size / 1024)} KB`); }
module.exports = { bundle, build };
