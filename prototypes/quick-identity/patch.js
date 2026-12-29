'use strict';
/** The changes to the present files. window.__Q: { style, out, more } - each proposal can be off (before) or on (after). */
const mk = (s, list) => { for (const [a, b] of list) { const c = s.split(a).length - 1; if (c !== 1) throw Error('patch ' + c + ': ' + a.slice(0, 90)); s = s.split(a).join(b); } return s; };
/** quickPictures.js on the one set of samples. */
const restyle = (s) => {
  const i = s.indexOf('const DRAW = {'), j = s.indexOf('function img(d, name) {'); if (i < 0 || j < i) throw Error('DRAW');
  s = s.slice(0, i) + "const DRAW = require('./identity').DRAW;\n" + s.slice(j);
  s = mk(s, [["function img(d, name) {", "function img(d, name) {\n  if (!d.scene && (name === 'photo' || name === 'dull')) name = 'full';\n  if (d.used) d.used.add(name);"], ["const k = `${name}|${d.A}|${d.T}`;", "const k = `${name}|${d.A}|${d.H}`;"],
    ["const loop = (t) => 0.5 - 0.5 * Math.cos(t * TAU);", "const loop = (t) => go(t);"]]);
  const outline = (k, w, c) => `d.contour(${k}, ${w}, ${c});`;
  s = mk(s, [["d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.75 * k})`, 1.2);", outline('k', 1.6, "'#ffffff'")],
    ["d.line([[4, 40], [24, 20], [40, 36], [54, 26], [88, 44]], `rgba(255,255,255,${0.8 * k})`, 1.5); d.line([[4, 41.6], [24, 21.6], [40, 37.6], [54, 27.6], [88, 45.6]], `rgba(20,10,40,${0.7 * k})`, 1.5);", outline('k', 2.2, "'#160c30'")],
    ["(d, t) => { show(d, 'photo', 0.55); const P = Array", "(d, t) => { const q0 = go(t, 0.12, 0.6); show(d, 'full', 0.55); " + outline('Math.max(0.01, q0)', 2.6, 'd.Y') + " return; const P = Array"],
    ["i % 2 ? '#ffd28a' : d.A", "i % 2 ? d.Y : d.A"], ["k ? '#d2463c' : d.G", "k ? '#ffffff' : d.G"]]);
  s = mk(s, [["const w = ['M', 'O', 'E'], X = [22, 47, 70]; w.forEach(", 'const { w, X, px } = d.glyphs(); w.forEach('], ["0.06 + i * 0.13, 0.36 + i * 0.13", "0.06 + i * 0.4 / w.length, 0.34 + i * 0.4 / w.length"], ["d.txt(ch, X[i], 31, 28, i === 1 ? d.A : d.T)", 'd.txt(ch, X[i], 31, px, d.T)'],
    ["d.txt('MOE', 46, 31, 30, d.T, true)", "d.txt(d.glyphs().s, 46, 31, d.glyphs().px, d.T, true)"], ["d.txt('MOE', 46, 31, 30, d.A)", 'd.txt(d.glyphs().s, 46, 31, d.glyphs().px, d.A)']]);
  // the sample is a disc in two halves now: the keys and the picked colours follow it
  s = mk(s, [['v[0] > 95 && v[1] < 90 && v[2] < 90 ?', 'v[0] > 200 && v[1] > 120 && v[2] < 190 ?'], ['v[1] > v[0] + 40 && v[1] > v[2] + 25 ?', 'v[2] > 220 && v[0] < 190 ?'], ['if (k < 1) d.ring(25, 43, 12 - 4 * k, d.T); }],', 'if (k < 1) d.ring(56, 32, 9 - 3 * k, d.B); }],'],
    ['v[2] > v[0] + 10 ? [v[0]', 'v[0] < 160 ? [v[0]'], ["d.box(4, 4, 84, 52, 6, '#ffffff'); else show(d, 'full')", "d.flash(); else show(d, 'full')"]]);
  s = mk(s, [['if (k > 0 && k < 1) d.line([[e, 5], [e, 55]], d.T, 1.5);', '']]);
  s = s.replace(/\bframe\(d\);/g, '');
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
  const name = k === 'fx:' ? r.slice(r.lastIndexOf('|') + 1) : r.replace(/…$/, '...'), fam = k === 'fx:' && play && !scene && !L.known(r.slice(0, r.lastIndexOf('|')), name) && !M.FXN.some((z) => z[0] === name) ? 'tool' : I.famOf(id, scene), f = play && { f: play, scene, fam, fills: I.fills(k === 'ae:' ? '' : name), night: I.NIGHT.includes(name) }; styled.set(id, f); return f;
};
`;
module.exports = (f, s) => {
  if (/app\/ui\/pie\.js$/.test(f)) return mk(s, [["' still' : ''} qk-wheel look-", "' still' : ''} qk-wheel${window.__Q.wheel ? ' mat' : ''} look-"], ["fam-${K.famOf(a)}`", "fam-${K.famOf(a)} m-${((K.demoOf(a) || {}).fam) || 'cmd'}`"]]);
  if (/app\/ui\/quickLooks\.js$/.test(f)) return mk(s, [['const demoOf = (a) =>', 'const demoWas = (a) =>'], ['const LOOP = 1700;', DEMO + 'const LOOP = 1700;'],
    ["const seg = EIGHT.map((i) => S('path', { d: wedge(i * 45, 45), class: 'pie-seg' })), pl", "const mat = window.__Q.wheel, seg = EIGHT.map((i) => S('path', { d: wedge(i * 45, 45), class: 'pie-seg' })), pl"], ['keysOn(seg, i, no); const demo = no ? null : demoOf(a);', "keysOn(seg, i, no); const demo = no ? null : demoOf(a); if (mat) seg.forEach((e, k) => e.setAttribute('data-m', k === i && demo ? demo.fam : ''));"],
    ['return { el: cv, stop: m.stop,', 'return { el: cv, pen: () => (g = g || pen()), stop: m.stop,'], ['pl = player(hold);', "pl = window.__Q.style ? require('./identity').lens(player(true)) : player(hold);"], ['pl.play(demo); } };', 'pl.play(demo, window.__Q.style ? i * 45 : undefined, hold); } };']]);
  if (/quickapply\/catalog\.js$/.test(f)) return mk(s, [['const MENU = [', 'const MENU = [\n  ' + require('./more')(require('../../extension/app/ui/quickPictures'), require('./identity')).CMDN.map((c) => JSON.stringify(c[0]) + ',').join(' ')]]);
  return s;
};
module.exports.restyle = restyle;
