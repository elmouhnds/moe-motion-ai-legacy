'use strict';
/** node build.js : wheel.html (the shipped wheel on a sample Premiere) and index.html (the page). Both are generated. */
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), A = '/extension/app/ui/';
const rd = (f) => fs.readFileSync(f, 'utf8'), S = (s) => JSON.stringify(s).replace(/<\//g, '<\\/');
const mods = {}, HOST = { actions: 'actions', scope: 'scope', quickPie: 'quickPie', quickSearch: 'quickSearch' };
mods[`${A}host.js`] = rd(`${__dirname}/host.js`); mods['/stage.js'] = rd(`${__dirname}/stage.js`); mods['/main.js'] = rd(`${__dirname}/main.js`);
Object.keys(HOST).forEach((k) => { mods[`${A}${k}.js`] = `module.exports = require('./host').${k};`; });
function add(abs) {
  if (mods[abs] && !add.seen.has(abs)) { add.seen.add(abs); } else if (mods[abs]) return; else {
    let s = rd(ROOT + abs);
    if (/quickLooks\.js$/.test(abs)) { const a = 'const demoOf = (a) => {'; if (s.split(a).length !== 2) throw Error('demoOf'); s = s.replace(a, `${a} const pr = require('./host').picture(String((a || {}).id || '')); if (pr) return pr; if (/^fx:/.test((a || {}).id || '')) { const n0 = a.id.slice(3), p0 = PICS.of('fx:' + n0 + '|' + n0); return p0 && p0.play; }`); }
    if (/\.json$/.test(abs)) s = 'module.exports = ' + s;
    mods[abs] = s; add.seen.add(abs);
  }
  for (const m of mods[abs].matchAll(/require\('([./][^']+)'\)/g)) {
    let p = m[1][0] === '/' ? m[1] : path.posix.join(path.posix.dirname(abs), m[1]); if (!/\.js(on)?$/.test(p)) p += '.js';
    if (/ccControls|palette|shapeWin/.test(p)) continue;
    if (!mods[p] && !fs.existsSync(ROOT + p)) { if (fs.existsSync(ROOT + p.replace(/\.js$/, '/index.js'))) p = p.replace(/\.js$/, '/index.js'); else continue; }
    add(p);
  }
}
add.seen = new Set(); add('/main.js');
const css = rd(`${ROOT}/extension/css/tokens.css`).replace(/url\("\.\.\/assets\/fonts\/([a-z0-9-]+\.woff2)"\)/g, (m, f) => `url("data:font/woff2;base64,${fs.readFileSync(`${ROOT}/extension/assets/fonts/${f}`).toString('base64')}")`) + rd(`${ROOT}/extension/css/app.css`);
const wheel = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>MOE Quick for Premiere Pro (sample)</title><style>${css}
${rd(`${__dirname}/stage.css`)}</style></head><body><div class="pr"><div class="mon"><div id="vw"></div></div><div id="tl"></div></div><div id="done"></div><script>
var M={${Object.keys(mods).map((k) => `${S(k)}:function(module,exports,require){${mods[k].replace(/<\/script/g, '<\\/script')}\n}`).join(',\n')}},C={};
function R(b){return function(i){var p=i[0]==='/'?i:b+'/'+i,o=[];p.split('/').forEach(function(s){if(s==='..')o.pop();else if(s&&s!=='.')o.push(s)});p='/'+o.join('/');var f=[p,p+'.js',p+'/index.js'].filter(function(x){return M[x]})[0];if(!f)throw Error('no module '+p);if(!C[f]){C[f]={exports:{}};M[f](C[f],C[f].exports,R(f.slice(0,f.lastIndexOf('/'))))}return C[f].exports}}
R('')('/main.js');</script></body></html>`;
fs.writeFileSync(`${__dirname}/wheel.html`, wheel);
const b64 = (f) => fs.readFileSync(`${ROOT}/extension/assets/fonts/${f}`).toString('base64');
fs.writeFileSync(`${__dirname}/index.html`, rd(`${__dirname}/page.html`).replace('/*LOOKS*/', () => JSON.stringify([['screen', 'شاشة'], ['fan', 'مروحة'], ['light', 'ضوء'], ['playhead', 'مؤشر'], ['halo', 'هالة']])).replace('/*AR*/', () => b64('alexandria-arabic-wght-normal.woff2')).replace('/*LA*/', () => b64('alexandria-latin-wght-normal.woff2')));
console.log(Object.keys(mods).length, 'modules', (wheel.length / 1e6).toFixed(2), 'MB');
