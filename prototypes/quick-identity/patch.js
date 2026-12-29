'use strict';
/** The changes to the present files. window.__Q: { style, out, more } - each proposal can be off (before) or on (after). */
const mk = (s, list) => { for (const [a, b] of list) { const c = s.split(a).length - 1; if (c !== 1) throw Error('patch ' + c + ': ' + a.slice(0, 90)); s = s.split(a).join(b); } return s; };
/** quickPictures.js on the one set of samples. */
const restyle = (s) => {
  const i = s.indexOf('const DRAW = {'), j = s.indexOf('function img(d, name) {'); if (i < 0 || j < i) throw Error('DRAW');
  s = s.slice(0, i) + "const DRAW = require('./identity').DRAW;\n" + s.slice(j);
  s = mk(s, [["function img(d, name) {", "function img(d, name) {\n  if (!d.scene && (name === 'photo' || name === 'dull')) name = 'full';"],
    ["const loop = (t) => 0.5 - 0.5 * Math.cos(t * TAU);", "const loop = (t) => go(t);"]]);
  const outline = (k, w, c) => `d.line(part([[46, 12], [55, 21], [64, 30], [55, 39], [46, 48], [37, 39], [28, 30], [37, 21], [46, 12]], ${k}), ${c}, ${w});`;
  s = mk(s, [["d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.75 * k})`, 1.2);", outline('k', 1.6, "'#ffffff'")],
    ["d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.8 * k})`, 1.5); d.line([[4, 41.6], [24, 21.6], [40, 37.6], [54, 27.6], [88, 45.6]], `rgba(20,10,40,${0.7 * k})`, 1.5);", outline('k', 2.2, "'#160c30'")],
    ["(d, t) => { show(d, 'photo', 0.55); const P = Array", "(d, t) => { const q0 = go(t, 0.12, 0.6); show(d, 'full', 0.55); " + outline('Math.max(0.01, q0)', 2.6, 'd.Y') + " return; const P = Array"],
    ["i % 2 ? '#ffd28a' : d.A", "i % 2 ? d.Y : d.A"], ["k ? '#d2463c' : d.G", "k ? '#ffffff' : d.G"]]);
  return s.split("'#141225'").join('d.B').split("d.B = d.B || d.B;").join('');
};
const DEMO = `/** v-next: every picture through the one frame (identity.js). */
const styled = new Map();
const demoOf = (a) => {
  if (!window.__Q.style) return demoWas(a);
  const id = String((a || {}).id || ''); if (styled.has(id)) return styled.get(id);
  const I = require('./identity'), L = require('./picturesNew'), M = require('./more')(L, I), k = id.slice(0, 3), r = id.slice(3); let play = null, scene = false;
  if (k === 'ae:') { const n = r.replace(/…$/, '...'), c = L.command(n), x = M.CMDN.find((z) => z[0] === n); play = Object.prototype.hasOwnProperty.call(DEMO, n) ? DEMO[n] : x ? x[2] : c ? c[5] : null; scene = false; }
  if (k === 'fx:') { const cut = r.lastIndexOf('|'), m = r.slice(0, cut), n = r.slice(cut + 1), x = M.FXN.find((z) => z[0] === n); play = L.known(m, n) ? L.effect(m, n)[1] : x ? x[2] : window.__Q.out ? I.outTool(n) : L.effect(m, n)[1]; const cat = Object.keys(L.EFFECTS).find((c) => L.EFFECTS[c][n]) || (x && x[1]); scene = cat === 'Color Correction'; }
  if (k === 'pr:') { const n = r.split('/').pop().replace(/\\.ffx$/i, ''); play = window.__Q.out && /User Presets/.test(r) ? I.outPreset(n) : L.preset(r)[3]; }
  if (k === 'ex:') play = I.outTool(r);
  const f = play && I.frame(play, scene); styled.set(id, f); return f;
};
`;
module.exports = (f, s) => {
  if (/app\/ui\/quickLooks\.js$/.test(f)) return mk(s, [['const demoOf = (a) =>', 'const demoWas = (a) =>'], ['const LOOP = 1700;', DEMO + 'const LOOP = window.__Q.style ? 2100 : 1700;']]);
  if (/quickapply\/catalog\.js$/.test(f)) return mk(s, [['const MENU = [', 'const MENU = [\n  ' + require('./more')(require('../../extension/app/ui/quickPictures'), require('./identity')).CMDN.map((c) => JSON.stringify(c[0]) + ',').join(' ')]]);
  return s;
};
module.exports.restyle = restyle;
