'use strict';
/**
 * MOE Quick's own plugin for After Effects, staged as it is installed (tools/edition.js), its wheel's page in one file on the After Effects mock: for tools/win-check.
 * Never an After Effects result. Every script it would run in After Effects is said to window.__bus('host', op).
 */
const fs = require('fs'), os = require('os'), path = require('path'), E = require('../edition'), ROOT = path.resolve(__dirname, '../..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-wca-')), EXT = path.join(TMP, 'extension');
fs.cpSync(path.join(ROOT, 'extension'), EXT, { recursive: true, filter: (f) => !/assets\/(previews|icons)$/.test(f) }); E.apply(EXT, '9.9.9', E.PLUGINS.quick);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const mods = {}, host = {}; for (const f of walk(EXT)) { const r = '/' + path.relative(EXT, f); if (/^\/host\//.test(r)) host['/x' + r] = fs.readFileSync(f, 'utf8'); else if (/\.js$/.test(f) && !/CSInterface/.test(f)) mods[r] = fs.readFileSync(f, 'utf8'); else if (/\.json$/.test(f)) mods[r] = `module.exports=${fs.readFileSync(f, 'utf8')}`; }
const lucide = path.join(ROOT, 'extension/assets/icons/lucide.json'); if (fs.existsSync(lucide)) mods['/assets/icons/lucide.json'] = `module.exports=${fs.readFileSync(lucide, 'utf8')}`;
mods['/mock.js'] = fs.readFileSync(path.join(ROOT, 'tests/mock/ae-mock.js'), 'utf8'); mods['/fixture.js'] = fs.readFileSync(path.join(ROOT, 'dev/preview-fixture.js'), 'utf8');
const safe = (s) => s.replace(/<\/script/g, '<\\/script'), css = ['tokens', 'app'].map((c) => fs.readFileSync(path.join(EXT, `css/${c}.css`), 'utf8')).join('\n');
fs.writeFileSync(path.join(TMP, 'quick.html'), `<!doctype html><html lang="en" class="quick"><head><meta charset="utf-8"><style>${css}</style></head><body class="quick"><div id="app" style="height:100%"></div><script>
var process={platform:'win32',env:{},version:'v17',pid:1},Buffer={from:function(x){return x}},global=window;
var NODE={path:{join:function(){return [].join.call(arguments,'/')},resolve:function(){return [].join.call(arguments,'/')},basename:function(p){return String(p).split('/').pop()},dirname:function(p){return p}},crypto:{randomBytes:function(n){return {toString:function(){return 'ab'.repeat(n)}}},createHash:function(){return {update:function(){return this},digest:function(){return ''}}}},os:{tmpdir:function(){return '/t'},release:function(){return '10'}},fs:{},http:{},https:{},child_process:{}};
var FILES={},HOSTF=${safe(JSON.stringify(host))},CSEvent=function(t){this.type=t},M={${Object.keys(mods).map((k) => `${JSON.stringify(k)}:function(module,exports,require){${safe(mods[k])}\n}`).join(',\n')}},Cc={};
function R(b){return function(i){if(NODE[i])return NODE[i];var p=i[0]==='/'?i:b+'/'+i,o=[];p.split('/').forEach(function(s){if(s==='..')o.pop();else if(s&&s!=='.')o.push(s)});p='/'+o.join('/');var f=[p,p+'.js',p+'/index.js'].filter(function(x){return M[x]})[0];if(!f)throw Error('no module '+p);if(!Cc[f]){Cc[f]={exports:{}};M[f](Cc[f],Cc[f].exports,R(f.slice(0,f.lastIndexOf('/'))))}return Cc[f].exports}}
var q=new URLSearchParams(location.hash.slice(1));
var fsm={dataDir:'d',join:function(){return [].join.call(arguments,'/')},exists:function(p){return p in FILES},readText:function(p){return FILES[p]},writeText:function(p,s){FILES[p]=s},writeTextAtomic:function(p,s){FILES[p]=s},appendText:function(p,s){FILES[p]=(FILES[p]||'')+s},remove:function(p){delete FILES[p]}};
FILES['d/settings.json']=JSON.stringify({schemaVersion:1,data:{ui:JSON.parse(q.get('ui')||'{}')}});
R('')('/mock.js').installAE(window,R('')('/fixture.js'),{readFile:function(p){if(!(p in HOSTF))throw Error('no host file '+p);return HOSTF[p]},evalCode:function(c){return (0,eval)(c)}});
var bus={},cs={getHostEnvironment:function(){return {appVersion:q.get('ver')||'26.5.4'}},evalScript:function(s,f){var o=/MOE_dispatch\\("([^"]+)/.exec(s);if(window.__bus)window.__bus('host',o?o[1]:'load');setTimeout(function(){var r;try{r=(0,eval)(s)}catch(e){r='EvalScript error.'}f(r===undefined?'undefined':String(r))},12)},getExtensionID:function(){return 'tv.madtomato.moe.quick.window'},addEventListener:function(t,f){(bus[t]=bus[t]||[]).push(f)},dispatchEvent:function(e){if(window.__bus){window.__bus(e.type,String(e.data===undefined?'':e.data));return}(bus[e.type]||[]).forEach(function(f){f(e)})},closeExtension:function(){window.__closed=true;if(window.__bus)window.__bus('close','')},requestOpenExtension:function(id){if(window.__bus)window.__bus('openext',id)},getExtensions:function(){return []}};
window.__in=function(t,d,ctx){if(ctx)FILES['d/quick-ctx.json']=ctx;var e=new CSEvent(t);e.data=d;(bus[t]||[]).forEach(function(f){f(e)})};if(window.__claim)FILES['d/quick-listener.json']=JSON.stringify({schemaVersion:1,data:{token:'animate:old',at:Date.now()}});if(window.__ctx)FILES['d/quick-ctx.json']=window.__ctx;
R('')('/app/main.js').start({cs:cs,root:'/x',mode:'quick',platform:{fs:fsm,http:{get:function(){return Promise.reject(Error('off'))}},system:null,secrets:{status:function(){return Promise.resolve({})},getApiKey:function(){return Promise.resolve(null)}},info:{platform:'win32'}}}).then(function(x){window.__app=x});window.__req=R('');
</script></body></html>`);
module.exports = { TMP, EXT };
