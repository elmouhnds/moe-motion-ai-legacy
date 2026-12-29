'use strict';
/** The library as one script for a page: before (as it is now) and after. window.__Q = window.__Q || { look: '' };
window.LIBN = { items, demo(id, after), player() } */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../extension/app/ui/'), rd = (f) => fs.readFileSync(f, 'utf8');
const P = require('../../extension/app/ui/quickPictures'), Q = require('../../extension/app/ui/quickPie'), { restyle } = require('./patch'), W = require('./wheels');
const L = rd(R + 'quickLooks.js'), a = L.indexOf('/* ---------- the live screen'), z = L.indexOf('function screenLook');
let looks = L.slice(a, z); const di = looks.indexOf('/** The picture of an action'), dj = looks.indexOf('const LOOP = 1700;'); looks = looks.slice(0, di) + looks.slice(dj);
looks = looks.replace('return { el: cv,', 'return { at: (f, t) => { run = f; g = g || pen(); if (g) frame(t); }, pen: () => (g = g || pen()), el: cv,');
const m = (n, s) => `${JSON.stringify(n)}: function (module, exports, require) {\n${s}\n}`;
const main = `const theme = null, W = {}; const motor = (step) => { let id = 0; const run = () => { id = step() ? requestAnimationFrame(run) : 0; }; return { go: () => { if (!id) id = requestAnimationFrame(run); }, stop: () => { cancelAnimationFrame(id); id = 0; } }; };
${looks}
const B = require('./old'), N = require('./picturesNew'), I = require('./identity'), M = require('./more')(N, I), kept = new Map();
const items = ${JSON.stringify(Q.COMMANDS.map((c) => [c[0], c[1]]))}.map((c) => ({ id: 'ae:' + c[0], n: c[1], g: 'commands' })).concat(M.CMDN.map((c) => ({ id: 'ae:' + c[0], n: c[0].replace('...', ''), g: 'commands', fresh: 1 })));
Object.keys(N.EFFECTS).forEach((k) => Object.keys(N.EFFECTS[k]).forEach((n) => items.push({ id: 'fx:PV ' + n + '|' + n, n, g: k === 'Color Correction' ? 'colour' : 'effects', c: k })));
M.FXN.forEach(([n, k]) => items.push({ id: 'fx:PV ' + n + '|' + n, n, g: k === 'Color Correction' ? 'colour' : 'effects', c: k, fresh: 1 }));
N.PRESETS.forEach((p, i) => items.push({ id: 'pk:' + i, n: p[1], g: 'presets' }));
${JSON.stringify(W.OUT_PR)}.concat(['Glitch Title', 'Elastic Scale'].map((n) => 'User Presets/' + n + '.ffx')).forEach((p) => items.push({ id: 'pr:' + p, n: p.split('/').pop().replace('.ffx', ''), g: 'out' }));
${JSON.stringify(W.OUT_FX)}.concat(['My Script', 'Render Helper']).forEach((n, i) => items.push({ id: (i < 4 ? 'fx:PV ' + n + '|' : 'ex:') + n, n, g: 'out' }));
const demo = (id, after) => { const key = after + id; if (kept.has(key)) return kept.get(key); const k = id.slice(0, 3), r = id.slice(3), X = after ? N : B; let f = null, scene = false;
  if (k === 'ae:') { const x = M.CMDN.find((z) => z[0] === r), c = X.command(r); f = DEMO[r] || (c ? c[5] : after && x ? x[2] : null); }
  if (k === 'pk:') f = X.PRESETS[r][3];
  if (k === 'pr:') f = after ? I.outPreset(r.split('/').pop().replace('.ffx', '')) : B.PRESETS[15][3];
  if (k === 'ex:') f = after ? I.outTool(r) : null;
  if (k === 'fx:') { const n = r.split('|')[1], x = M.FXN.find((z) => z[0] === n); f = N.FX.has(n) ? X.FX.get(n)[1] : x ? (after ? x[2] : B.FAMILY[x[1]] ? B.FAMILY[x[1]][1] : B.FAMILY[''][1]) : after ? I.outTool(n) : B.FAMILY[''][1]; scene = N.FX.has(n) ? !!N.EFFECTS['Color Correction'][n] : !!x && x[1] === 'Color Correction'; }
  const o = !f ? null : after ? { f, scene, fam: k === 'fx:' && !N.FX.has(r.split('|')[1]) && !M.FXN.some((z) => z[0] === r.split('|')[1]) ? 'tool' : I.famOf(id, scene), fills: I.fills(k === 'fx:' ? r.split('|')[1] : k === 'pk:' ? N.PRESETS[r][1] : ''), night: I.NIGHT.includes(k === 'fx:' ? r.split('|')[1] : r) } : (d, t) => { d.B = '#141225'; f(d, t); }; kept.set(key, o); return o; };
window.LIBN = { items, demo, player, lens: () => I.lens(player(true)), own: M.own, kin: M.kin };`;
const code = `(function () { var M = {\n${[m('./old', rd(R + 'quickPictures.js')), m('./picturesNew', restyle(rd(R + 'quickPictures.js'))), m('./identity', rd(path.join(__dirname, 'identity.js'))), m('./more', rd(path.join(__dirname, 'more.js'))), m('./quickPictures', 'module.exports = { of: function () { return null; } };'), m('./host', 'module.exports = { picture: function () {} };'), m('../../core/pr/x', ''), m('main', main)].join(',\n')}\n}, C = {}; function R(n) { if (!C[n]) { C[n] = { exports: {} }; if (!M[n]) throw Error(n); M[n](C[n], C[n].exports, R); } return C[n].exports; } R('main'); }());`;
module.exports = code;
if (require.main === module) { const f = (n) => fs.readFileSync(path.join(__dirname, '../../extension/assets/fonts', n)).toString('base64'); const css = rd(path.join(__dirname, '../../extension/css/tokens.css')).match(/@font-face\s*{[^}]*MOE Display[^}]*}/g).slice(0, 2).join('\n').replace(/url\("\.\.\/assets\/fonts\/([^"]+)"\)/g, (_, n) => `url("data:font/woff2;base64,${f(n)}")`);
  fs.writeFileSync(path.join(__dirname, 'lib.html'), `<!doctype html><meta charset="utf-8"><style>${css} .pie-screen{--accent:#7c4dff;--text:#f4f4f6;--pie-dim:#6a6a72;--ok:#46c08a;--warn:#f0b94a}</style><body><b style="font-family:'MOE Display'">.</b><script>\n${code.replace(/<\/script/g, '<\\/script')}\n</script>`); }
