'use strict';
/** The changes to the present files. window.__Q: { pics, icons, more } - each proposal can be off (before) or on (after). */
const fs = require('fs'), path = require('path');
const LIB = require('./pictures.js'), LU = JSON.parse(fs.readFileSync(path.join(__dirname, '../../extension/assets/icons/lucide.json'), 'utf8')).icons;
const mk = (s, list) => { for (const [a, b] of list) { const c = s.split(a).length - 1; if (c !== 1) throw Error('patch ' + c + ': ' + a.slice(0, 90)); s = s.split(a).join(b); } return s; };
const names = new Set([].concat(LIB.COMMANDS.map((c) => c[3]), Object.values(LIB.EFFECTS).flatMap((o) => Object.values(o).map((v) => v[0])), Object.values(LIB.FAMILY).map((v) => v[0]), LIB.PRESETS.map((p) => p[2])).map(LIB.iconOf));
const NODE = (n) => (Array.isArray(n) ? n.map(([t, a]) => `<${t} ${Object.keys(a).filter((k) => k !== 'key').map((k) => `${k}="${a[k]}"`).join(' ')}/>`).join('') : String(n));
const icons = {}; names.forEach((n) => { const v = LU[n]; icons['lu-' + n] = NODE(v.n || v); });
module.exports = (f, s) => {
  if (/app\/ui\/quickLooks\.js$/.test(f)) return mk(s, [["return id.indexOf('ae:') === 0 ? DEMO[id.slice(3)] || null : null; };", "const own = id.indexOf('ae:') === 0 ? DEMO[id.slice(3)] || null : null; if (own || !window.__Q.pics) return own; const p = require('./pictures').of(id); return p && p.play; };"]]);
  if (/app\/ui\/quickPie\.js$/.test(f)) return mk(s, [
    ["return { id: r, label: it.name, icon: fx ? 'wand' : 'presets',", "const LB = require('./pictures'); return { id: r, label: window.__Q.icons ? LB.SHORT[it.name] || it.name : it.name, icon: window.__Q.icons ? LB.of(r).icon : fx ? 'wand' : 'presets',"],
    ["= c || [name, name.replace(/(\\.\\.\\.|…)$/, ''), '', 'menu', 'comp'];", "= c || (window.__Q.icons && ((k) => k && [k[0], k[1], k[2], 'lu-' + require('./pictures').iconOf(k[3]), k[4]])(require('./pictures').command(name))) || [name, name.replace(/(\\.\\.\\.|…)$/, ''), '', 'menu', 'comp'];"]]);
  if (/icons-ui\.js$/.test(f)) return mk(s, [['module.exports = {', 'module.exports = {\n' + Object.keys(icons).map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(icons[k])},`).join('\n')]]);
  return s;
};
module.exports.icons = icons;
