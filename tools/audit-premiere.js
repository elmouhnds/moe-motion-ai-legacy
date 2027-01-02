'use strict';
/**
 * MOE Quick for Premiere Pro, looked at: the plugin as tools/build-premiere.js stages it, started by its own main.js in Chromium, on the strict
 * stand-in for Premiere's API (tests/mock/ppro-mock.js) - never a Premiere Pro result.   node tools/audit-premiere.js [folder for pictures]
 * It fails on an error in the page, a cut name, a text under 10 px, a picture that does not play, or a run that did not reach the stand-in.
 */
const fs = require('fs'), os = require('os'), path = require('path'), { chromium } = require('playwright');
const { stageAt } = require('./build-premiere'), ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || null;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'moe-pra-')), EXT = stageAt(TMP, '9.9.9');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const mods = {}; walk(EXT).filter((f) => /\.js$/.test(f) && !/CSInterface/.test(f)).forEach((f) => { mods['/' + path.relative(EXT, f)] = fs.readFileSync(f, 'utf8'); });
mods['/mock.js'] = fs.readFileSync(path.join(ROOT, 'tests/mock/ppro-mock.js'), 'utf8'); ['ops', 'pro', 'plan', 'smart'].forEach((f) => { mods[`/${f}.js`] = fs.readFileSync(path.join(ROOT, `premiere/uxp/${f}.js`), 'utf8'); });
mods['/song.js'] = fs.readFileSync(path.join(ROOT, 'prototypes/quick-smart/song.js'), 'utf8');
/* the link without sockets: the same ops, on the stand-in in this page */
mods['/core/pr/link.js'] = mods['/core/pr/link.js'].replace(/module\.exports = \{[^}]*\};\s*$/, `const M = window.__M, ops = require('/ops.js').createOps(M.api);
module.exports = { cleanSel, OPS, createLink: ({ onChange, onSel }) => { const L = { linked: false, version: '26.0.0', sel: null, role: 'hub', join: async () => { if (window.__link && !L.linked) { L.linked = true; L.sel = cleanSel(await ops.run('read')); onSel(L.sel); onChange(L); } return L; }, call: (op, a) => ops.run(op, a), stop() {} }; return L; } };`);
const pageOf = (mode) => `<!doctype html><html lang="en" class="${mode === 'quick' ? 'quick' : ''}"><head><meta charset="utf-8"><style>${['tokens', 'app', 'styles', 'pr'].map((c) => fs.readFileSync(path.join(EXT, `css/${c}.css`), 'utf8').replace(/url\("\.\.\/assets\/fonts\/([a-z0-9-]+\.woff2)"\)/g, (m, f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(EXT, 'assets/fonts', f)).toString('base64')}")`)).join('\n')}</style></head>
<body class="${mode === 'quick' ? 'quick' : ''}"><div id="app" style="height:100%"></div><script>
var process={platform:'win32',env:{},version:'v17',pid:1},Buffer={from:function(x){return x}},global=window;
var NODE={path:{join:function(){return [].join.call(arguments,'/')},resolve:function(){return [].join.call(arguments,'/')},basename:function(p){return String(p).split('/').pop()},dirname:function(p){return p}},crypto:{randomBytes:function(n){return {toString:function(){return 'ab'.repeat(n)}}},createHash:function(){return {update:function(){return this},digest:function(){return ''}}}},os:{tmpdir:function(){return '/t'},release:function(){return '10'}},fs:{},http:{},https:{},child_process:{}};
var FILES={},CSEvent=function(t){this.type=t},M={${Object.keys(mods).map((k) => `${JSON.stringify(k)}:function(module,exports,require){${mods[k].replace(/<\/script/g, '<\\/script')}\n}`).join(',\n')}},Cc={};
function R(b){return function(i){if(NODE[i])return NODE[i];var p=i[0]==='/'?i:b+'/'+i,o=[];p.split('/').forEach(function(s){if(s==='..')o.pop();else if(s&&s!=='.')o.push(s)});p='/'+o.join('/');var f=[p,p+'.js',p+'/index.js'].filter(function(x){return M[x]})[0];if(!f)throw Error('no module '+p);if(!Cc[f]){Cc[f]={exports:{}};M[f](Cc[f],Cc[f].exports,R(f.slice(0,f.lastIndexOf('/'))))}return Cc[f].exports}}
var q=new URLSearchParams(location.hash.slice(1));window.__link=q.get('link')!=='0';if(q.get('nobody'))window.__bus=function(t){if(t==='close')window.__shut=(window.__shut||0)+1};var v=Number(q.get('v')||0),a=Number(q.get('a')||0);
window.__M=R('')('/mock.js').createPpro({video:Array.from({length:v},function(_,i){return {start:i*4,end:i*4+4}}),audio:Array.from({length:a},function(){return a===1&&!v||q.get('music')?{start:0,end:60,path:'C:/Song.mp3'}:{}}),playhead:Number(q.get('at')||1),selected:q.get('sel')===null?null:q.get('sel').split(',').filter(Boolean).map(Number)});
if(q.get('keys'))window.__M.state.clips[0].comps[1].params.slice(1,2).forEach(function(p){p.keyed=true;p.keys=[{t:0,v:100,m:0},{t:1,v:150,m:0}]});window.__M.long=function(p){return (FILES[p].length-58)/8/48000};
var fsm={dataDir:'d',mtime:function(p){return (FILES[p]||'').length},join:function(){return [].join.call(arguments,'/')},exists:function(p){return p in FILES},readText:function(p){return FILES[p]},writeText:function(p,s){FILES[p]=s},writeTextAtomic:function(p,s){FILES[p]=s},appendText:function(p,s){FILES[p]=(FILES[p]||'')+s},remove:function(p){delete FILES[p]},readBytes:function(){return new Uint8Array(8)},writeBytes:function(p,b){FILES[p]=b}};
FILES['d/settings.json']=JSON.stringify({schemaVersion:1,data:{ui:JSON.parse(q.get('ui')||'{}')}});
var ctx=R('')('/core/pr/link.js').cleanSel({project:true,sequence:true,video:v,audio:a});FILES['d/quick-ctx.json']=JSON.stringify({schemaVersion:1,data:{at:Date.now(),id:'1',ctx:ctx}});
if(q.get('back')){delete FILES['d/quick-ctx.json'];document.hasFocus=function(){return false};if(q.get('back')==='1')setTimeout(function(){FILES['d/quick-back.json']=JSON.stringify({schemaVersion:1,data:{at:Date.now()}})},200)}
var bus={},cs={getHostEnvironment:function(){return {appVersion:q.get('ver')||'26.0.0'}},evalScript:function(s,f){setTimeout(function(){f('')},1)},getExtensionID:function(){return 'x'},addEventListener:function(t,f){(bus[t]=bus[t]||[]).push(f)},dispatchEvent:function(e){if(window.__bus){window.__bus(e.type,String(e.data===undefined?'':e.data));return}(bus[e.type]||[]).forEach(function(f){f(e)})},closeExtension:function(){window.__closed=true;if(window.__bus)window.__bus('close','')},requestOpenExtension:function(){},getExtensions:function(){return []}};
window.__in=function(t,d,ctx){if(ctx)FILES['d/quick-ctx.json']=ctx;var e=new CSEvent(t);e.data=d;(bus[t]||[]).forEach(function(f){f(e)})};if(window.__ctx)FILES['d/quick-ctx.json']=window.__ctx;
if(!window.__bus&&${JSON.stringify(mode)}==='quick')cs.addEventListener('tv.madtomato.moe.quickpr.window',function(e){window.__say=(window.__say||[]).concat(e.data);var K=/^send /.test(e.data);setTimeout(function(){var x=new CSEvent('tv.madtomato.moe.quickpr.'+(K?'window.sent':'heard'));x.data=K?'sent':'';cs.dispatchEvent(x)},5)});
R('')('/app/main.js').start({cs:cs,root:'/x',mode:${JSON.stringify(mode === 'quick' ? 'quick' : 'panel')},panel:'quick',platform:{fs:fsm,http:{get:function(){return Promise.reject(Error('off'))}},system:null,info:{platform:'win32'}}}).then(function(x){x.decode=function(){return Promise.resolve({sr:48000,ch:R('')('/song.js').song(48000).ch})};window.__app=x});window.__req=R('');
</script></body></html>`;
fs.writeFileSync(path.join(TMP, 'quick.html'), pageOf('quick')); fs.writeFileSync(path.join(TMP, 'home.html'), pageOf('home'));

/** The staged pages and the plugin's folder, for tools/win-check. */
module.exports = { TMP, EXT };
if (require.main !== module) return;

const CHECK = () => { const o = []; for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()); if (!own || s.display === 'none' || s.clipPath === 'inset(50%)' || !e.getClientRects().length) continue;
  const t = e.textContent.trim().slice(0, 34); if (parseFloat(s.fontSize) < 10) o.push(`${s.fontSize}: ${t}`); if (e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible') o.push(`cut: ${t}`); if (e.classList.contains('pie-l') && e.scrollHeight > e.clientHeight + 1) o.push(`cut: ${t}`); } return o; };
(async () => {
  const b = await chromium.launch(), bad = []; let seen = 0;
  const go = async (file, hash, w, h, name, fn, scale = 1) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : scale }), p = await c.newPage(); p.on('pageerror', (e) => bad.push(`${name}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') bad.push(`${name}: ${m.text()}`); });
    await p.goto(`file://${TMP}/${file}.html#${hash}`); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(300);
    const look = async (n, shot = true) => { seen++; (await p.evaluate(CHECK)).forEach((x) => bad.push(`${name} ${n}: ${x}`)); if (OUT && shot) await p.screenshot({ path: path.join(OUT, `${name}-${n}.png`) }); };
    await fn(p, look); await c.close();
  };
  const at = (i, r = 100) => { const a = (i * 45 - 90) * Math.PI / 180; return [165 + r * Math.cos(a), 172 + r * Math.sin(a)]; };
  const ui = (o) => encodeURIComponent(JSON.stringify({ pie: Object.assign({ look: 'screen', qmode: 'ae' }, o) }));
  const over = async (p) => { for (let i = 0; i < 80; i++) { await p.waitForTimeout(100); if (await p.evaluate(() => !window.__app.services.executor.running && !document.querySelector('.pie-ov:not(.gone)'))) break; } await p.waitForTimeout(400); }; // a song takes the time it takes
  const middle = async (p) => { for (let i = 0; i < 4; i++) { await p.mouse.move(165 + i % 2, 172); await p.waitForTimeout(150); } };
  const labels = (p) => p.$$eval('.pie-ov:not(.gone) .pie-l', (l) => l.map((x) => x.textContent.trim()));
  const jobs = [];
  for (const [k, sel] of [['clip', 'v=1&a=1'], ['clips', 'v=3&a=3'], ['audio', 'a=1'], ['none', '']]) jobs.push(() => go('quick', `${sel}&ui=${ui({})}`, 330, 344, `wheel-${k}`, async (p, look) => {
    await look('open'); await p.mouse.move(165, 172);
    for (let i = 0; i < 8; i++) { await p.mouse.move(...at(i), { steps: 3 }); await p.waitForTimeout(k === 'clip' && i === 0 ? 900 : 120); if (!(await p.$('.pie-centre canvas, .pie canvas'))) bad.push(`wheel-${k}: slice ${i + 1} has no picture`); await look(`s${i + 1}`, i === 0 || i === 1); }
  }));
  for (const l of ['fan', 'light', 'playhead', 'halo']) jobs.push(() => go('quick', `v=1&a=1&ui=${ui({ look: l })}`, 330, 344, `look-${l}`, async (p, look) => { await p.mouse.move(165, 172); await p.mouse.move(...at(1), { steps: 3 }); await p.waitForTimeout(500); await look('on'); }));
  // v1.33 the owner's second picture: closed, and opened again from the Window menu - and a Windows helper that does not start says so
  jobs.push(() => go('quick', `v=1&nobody=1&ui=${ui({})}`, 330, 344, 'opened-by-hand', async (p, look) => {
    const wheel = () => p.evaluate(() => !!document.querySelector('.pie-ov:not(.gone) .pie-disc')); await p.waitForTimeout(700); if (!await wheel()) bad.push('opened by hand: no wheel');
    await p.keyboard.press('Escape'); await p.waitForTimeout(1300); if (!await p.evaluate(() => window.__shut)) bad.push('opened by hand: it was not closed'); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(300); if (!await wheel()) bad.push('opened again by hand: an empty window'); await look('again');
    await p.keyboard.press('1'); await p.waitForTimeout(9600); const t = await p.evaluate(() => document.body.innerText); if (!/helper that presses keys did not start/.test(t)) bad.push(`no helper: ${t.slice(0, 200)}`); await look('no-helper');
  }));
  // v1.45 (the pointer goes to the middle first: headless Chromium says one move at 0,0 as a page opens) the wheel by what is there: it turns by itself as it opens, every slice has its picture, and one of each really runs
  for (const [k, hash, first, n, want] of [['cut', 'v=2&a=2&at=4&sel=', 'Cross Dissolve', 0, 'at this cut'], ['cut-lcut', 'v=2&a=2&at=4&sel=', 'Cross Dissolve', 6, ''], ['keys', 'v=1&a=1&keys=1&at=0', 'Smooth Keys', 1, 'settles'], ['picture', 'v=1', 'Cut Here', 1, 'on 1 clip'], ['sound', 'a=1&at=30', 'Cut Here', 5, 'sound of 1'], ['sound-fit', 'v=10&a=1&music=1&sel=11', 'Cut Here', 2, 'beats taken out']])
    jobs.push(() => go('quick', `${hash}&ui=${ui({})}`, 330, 344, `smart-${k}`, async (p, look) => {
      await middle(p); if ((await labels(p))[0] !== first) bad.push(`smart-${k}: ${await labels(p)}`); await look('open'); if (k.includes('-')) { await p.keyboard.press(String(n + 1)); await over(p); await look('done'); if ((await p.evaluate(() => window.__M.undo.length)) < (k === 'cut-lcut' ? 0 : 1)) bad.push(`smart-${k}: not run`); return; }
      await p.mouse.move(165, 172); for (let i = 0; i < 8; i++) { await p.mouse.move(...at(i), { steps: 3 }); await p.waitForTimeout(260); if (!(await p.$('.pie-centre canvas, .pie canvas'))) bad.push(`smart-${k}: slice ${i + 1} has no picture`); if (await p.$('.pie.no')) bad.push(`smart-${k}: slice ${i + 1} is refused`); await look(`s${i + 1}`, i % 3 === 0); }
      await p.keyboard.press(String(n + 1)); await p.waitForTimeout(700); await look('done'); const r = await p.evaluate(() => ({ u: window.__M.undo, t: document.body.innerText })); if (!r.u.length || !r.t.includes(want)) bad.push(`smart-${k}: ${JSON.stringify(r).slice(0, 300)}`);
    }));
  // v1.52 the eight of each state: the page opens on it, one is changed, and the wheel has it
  for (const [k, hash] of [['none', 'v=1&a=1&sel='], ['clip', 'v=1&a=1'], ['clips', 'v=2&a=2'], ['picture', 'v=1'], ['sound', 'a=1&at=30'], ['cut', 'v=2&a=2&at=4&sel='], ['keys', 'v=1&a=1&keys=1&at=0']]) jobs.push(() => go('quick', `${hash}&ui=${ui({})}`, 330, 344, `eight-${k}`, async (p, look) => {
    await middle(p); await p.evaluate(() => window.__app && document.querySelector('.pie-set').click()); await p.waitForTimeout(300); await p.click('[data-key=qs-tab-slices]'); await p.waitForTimeout(250);
    if (await p.getAttribute(`[data-key=qc-k-${k}]`, 'aria-checked') !== 'true') bad.push(`eight-${k}: it opened on another state`); await look('page'); if ((await p.$$eval('.qc-t', (l) => l.filter((x) => !x.querySelector('svg') || !x.querySelector('svg').innerHTML).map((x) => x.textContent))).length) bad.push(`eight-${k}: a tool with no icon`);
    await p.click('[data-key=qc-8-2]'); const want = await p.$eval('.qc-t span', (e) => e.textContent); await p.click('.qc-t'); await p.waitForTimeout(150); await look('changed'); await p.click('[data-key=qs-back]'); await p.waitForTimeout(600); if ((await labels(p))[2] !== want) bad.push(`eight-${k}: ${want} is not on the wheel (${await labels(p)})`); await look('wheel');
  }));
  // v1.56 a right click on a slice: its tools, one is picked, the wheel has it; Esc changes nothing; the Pro side too; every state's tab shows its whole name
  for (const theme of ['black', 'light', 'midnight']) jobs.push(() => go('quick', `v=1&a=1&ui=${encodeURIComponent(JSON.stringify({ pie: { look: 'screen', qmode: 'ae' }, quick: { theme } }))}`, 330, 344, `right-${theme}`, async (p, look) => {
    const say = (x) => bad.push(`right-${theme}: ${x}`), right = async (i) => { await p.mouse.click(...at(i), { button: 'right' }); await p.waitForTimeout(600); }, now = async () => (await p.$$eval('.pie-ov:not(.gone) .pie-l', (l) => l.map((x) => x.textContent))).join();
    await middle(p); const was = await now(); await right(2); await look('tools'); await p.keyboard.press('Escape'); await p.waitForTimeout(600); if (await now() !== was) say(`Esc left ${await now()}`);
    await right(4); const want = await p.$eval('.qc-t span', (e) => e.textContent); await p.click('.qc-t'); await p.waitForTimeout(600); if ((await now()).split(',')[4] !== want || await p.$('.qs')) say(`${want} is not on the wheel (${await now()})`); await look('wheel');
    await p.click('.pie-pro'); await p.waitForTimeout(500); await right(1); await look('pro'); const pro = await p.$eval('.pro-g button:not(.on) span', (e) => e.textContent); await p.click('.pro-g button:not(.on)'); await p.waitForTimeout(600); if ((await now()).split(',')[1] !== pro) say(`Pro: ${pro} is not on the wheel (${await now()})`);
    await p.click('.pie-pro'); await p.waitForTimeout(500); await p.click('.pie-set:not(.pie-pro)'); await p.waitForTimeout(400);
    for (const k of ['none', 'clip', 'clips', 'picture', 'sound', 'cut', 'keys']) { await p.click(`[data-key=qc-k-${k}]`); await p.waitForTimeout(80); const cut = await p.$eval('.qc-k', (s) => s.scrollWidth > s.clientWidth || [...s.children].some((b) => b.scrollWidth > b.clientWidth)); if (cut || !await p.$eval(`[data-key=qc-k-${k}] span`, (x) => x.textContent)) say(`the tab of ${k} is cut or has no name`); await look(`tab-${k}`); }
  }));
  // v1.55 the settings: nothing is saved before a click, a press says what it is, a reset can be taken back; every page fits the card in every theme
  const sheet = (t, theme, fn) => () => go('quick', `v=1&a=1&ui=${encodeURIComponent(JSON.stringify({ pie: { look: 'screen', qmode: 'ae' }, quick: { theme, glass: 20 } }))}`, 330, 344, `set-${t}-${theme}`, async (p, look) => {
    await middle(p); await p.evaluate(() => { window.__app.quickKey = { combo: 'alt+q', on: true }; window.__app.services.settings.update({ updates: { trial: true } }); document.querySelector('.pie-set').click(); }); await p.waitForTimeout(300); await p.click(`[data-key=qs-tab-${t}]`); await p.waitForTimeout(250); await look('page');
    const say = (x) => bad.push(`set-${t}-${theme}: ${x}`), saved = () => p.evaluate(() => JSON.stringify(window.__app.services.settings.get().ui)), over = await p.$eval('.qs:not(.gone) .qs-b', (b) => b.scrollHeight - b.clientHeight); if (over > 1) say(`${over} px do not fit`); if (fn) await fn(p, look, say, saved);
  });
  for (const t of ['black', 'light', 'midnight']) {
    jobs.push(sheet('slices', t), sheet('look', t, async (p, look, say, saved) => {
      const was = await saved(), th = () => p.evaluate(() => document.documentElement.getAttribute('data-theme')); for (const l of ['fan', 'light', 'playhead', 'halo']) { await p.hover(`[data-key=qs-l-${l}]`); await p.waitForTimeout(120); if (!await p.$(`.ps-w.look-${l}`)) say(`${l} was not tried on`); await look(l); }
      const other = t === 'dark' ? 'light' : 'dark'; await p.hover(`[data-key=qs-t-${other}]`); await p.waitForTimeout(80); if (await th() !== other) say('the theme was not tried on'); await p.hover('.qs-h'); await p.waitForTimeout(80); if (await saved() !== was || await th() !== t) say('trying on left something');
      await p.hover(`[data-key=qs-t-${other}]`); await p.keyboard.press('Escape'); await p.waitForTimeout(120); if (await saved() !== was || await th() !== t) say('Esc while trying on left something');
    }), sheet('open', t, async (p, look, say) => {
      const b = await (await p.$('.ps-try')).boundingBox(), on = () => p.$$eval('.ps-try span.on b', (l) => l.map((x) => x.textContent).join()); await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.waitForTimeout(40); await p.mouse.up(); await p.waitForTimeout(80); if (await on() !== 'Tap') say(`a tap: ${await on()}`);
      await p.mouse.down(); await p.waitForTimeout(600); if (await on() !== 'Hold') say(`a hold: ${await on()}`); await p.mouse.up(); await p.waitForTimeout(80); if (await on() !== 'Hold') say('the hold was forgotten'); await look('held');
    }), sheet('about', t, async (p, look, say, saved) => {
      const was = await saved(); await p.click('[data-key=qs-i-reset]'); await p.waitForTimeout(120); if (await saved() === was) say('Reset did nothing'); await look('reset'); await p.click('[data-key=qs-i-reset]'); await p.waitForTimeout(120);
      const a = JSON.parse(was), n = JSON.parse(await saved()); if (Object.keys(a.quick).some((x) => a.quick[x] !== n.quick[x]) || n.pie.look !== a.pie.look) say('the settings did not come back');
    }));
  }
  jobs.push(() => go('quick', `a=1&at=30&ui=${ui({})}`, 330, 344, 'endings', async (p, look) => {
    await middle(p); await p.keyboard.press('2'); await p.waitForTimeout(500); if ((await labels(p)).join() !== 'Real Ending,Hit and Ring,Echo Out,Tape Stop,Stop on Beat,Under Water,Held Chord,Soft Fade') bad.push(`endings: ${await labels(p)}`); await look('open');
    await p.mouse.move(165, 172); for (let i = 0; i < 8; i++) { await p.mouse.move(...at(i), { steps: 3 }); await p.waitForTimeout(260); await look(`s${i + 1}`, i % 3 === 0); } await p.keyboard.press('1'); await over(p); await look('done');
    const r = await p.evaluate(() => ({ u: window.__M.undo.length, e: window.__M.state.clips.map((c) => c.end), t: document.body.innerText })); if (r.u !== 1 || Math.abs(r.e[1] - 30) > 0.01 || !/Real Ending/.test(r.t)) bad.push(`endings: ${JSON.stringify(r)}`);
  }));
  const typed = (n, sel, q, want) => () => go('quick', `${sel}&ui=${ui({})}`, 330, 344, `type-${n}`, async (p, look) => {
    await p.mouse.click(165, 172); await p.waitForTimeout(150); await p.keyboard.type(q); await p.waitForTimeout(700); await look('found'); await p.keyboard.press('Enter'); await p.waitForTimeout(500); await look('done');
    const r = await p.evaluate(() => ({ undo: window.__M.undo, say: window.__say || [], t: document.body.innerText })); if (!want(r)) bad.push(`type-${n}: did not run (${JSON.stringify(r).slice(0, 300)})`);
  });
  jobs.push(typed('blur', 'v=2', 'blur 40', (r) => r.undo.length === 2), typed('arabic', 'v=2', 'انتقال', (r) => r.undo.length === 1), typed('cut', 'v=1', 'قص', (r) => r.say.includes('send 2 75')), typed('volume', 'a=1', 'صوت -6', (r) => r.undo.length === 1));
  jobs.push(() => go('quick', `v=1&ui=${ui({})}`, 330, 344, 'pull', async (p, look) => { await p.mouse.move(165, 172); await p.mouse.move(...at(7), { steps: 3 }); await p.mouse.down(); await p.mouse.move(...at(7, 150), { steps: 6 }); await p.waitForTimeout(150); await look('held'); await p.mouse.up(); await p.waitForTimeout(400); await look('done'); if ((await p.evaluate(() => window.__M.undo.length)) !== 1) bad.push('pull: the number did not reach the clip'); }));
  // v1.44 Cross Dissolve pulled for its length in frames: the number under the mouse is the one Premiere is asked for
  jobs.push(() => go('quick', `v=2&ui=${ui({})}`, 330, 344, 'pull-length', async (p, look) => { await p.mouse.move(165, 172); await p.mouse.move(...at(0), { steps: 3 }); await p.waitForTimeout(150); await look('dots'); await p.mouse.down(); await p.mouse.move(...at(0, 85), { steps: 6 }); await p.waitForTimeout(150); await look('held');
    const n = parseInt(await p.innerText('.pie-say.val b'), 10); await p.mouse.up(); await p.waitForTimeout(400); await look('done'); const r = await p.evaluate(() => ({ u: window.__M.undo.length, t: window.__M.state.clips[1].trans, s: document.body.innerText })); if (!(n >= 2 && n < 25) || r.u !== 1 || !r.t[0] || Math.round(r.t[0][2] * 25) !== n || !r.s.includes(`${n} frames`)) bad.push(`pull-length: ${n} ${JSON.stringify(r).slice(0, 200)}`); }));
  // v1.40 the Pro side: the button and Tab, eight pictures, a run, and choosing eight of the sixteen
  jobs.push(() => go('quick', `v=2&a=2&ui=${ui({})}`, 330, 344, 'pro', async (p, look) => {
    const was = await labels(p); await p.click('.pie-pro'); await p.waitForTimeout(250); const now = await labels(p); if (now.join() === was.join() || !/Punch In/.test(now.join())) bad.push(`pro: the wheel did not turn (${now})`); await look('open');
    await p.mouse.move(165, 172); for (let i = 0; i < 8; i++) { await p.mouse.move(...at(i), { steps: 3 }); await p.waitForTimeout(260); if (!(await p.$('.pie-centre canvas, .pie canvas'))) bad.push(`pro: slice ${i + 1} has no picture`); await look(`slice-${i + 1}`, i % 3 === 0); }
    await p.mouse.move(165, 172); await p.keyboard.press('Tab'); await p.waitForTimeout(250); if ((await labels(p)).join() !== was.join()) bad.push('pro: Tab did not turn it back'); await p.keyboard.press('Tab'); await p.waitForTimeout(250);
    await p.keyboard.press('1'); await p.waitForTimeout(500); const r = await p.evaluate(() => ({ u: window.__M.undo, t: document.body.innerText })); if (r.u.length !== 1 || !/Punch In/.test(r.t) || !/undoes it/.test(r.t)) bad.push(`pro: not run or not said (${JSON.stringify(r)})`); await look('done');
  }));
  jobs.push(() => go('quick', `v=1&ui=${ui({})}`, 330, 344, 'pro-pick', async (p, look) => {
    await p.click('.pie-pro'); await p.waitForTimeout(200); await p.click('.pie-set:not(.pie-pro)'); await p.waitForTimeout(150); if ((await p.$$('.pro-g button')).length !== 16) bad.push('pro-pick: not sixteen'); await look('sixteen');
    if (await p.$$eval('.pro-g button', (l) => l.some((b) => [...b.querySelectorAll('span')].some((s) => s.scrollWidth > s.clientWidth + 1) || b.scrollHeight > b.clientHeight + 1))) bad.push('pro-pick: a name is cut');
    await p.click('[data-id="pro:whip"]'); if (!/Take one out first/.test(await p.innerText('.pro-h'))) bad.push('pro-pick: a ninth was taken'); await p.keyboard.press('3'); if (await p.evaluate(() => window.__M.undo.length)) bad.push('pro-pick: a number ran a slice behind it');
    await p.click('[data-id="pro:punch"]'); if (!(await p.$eval('.pro-ok', (b) => b.disabled))) bad.push('pro-pick: Done with seven'); await p.click('[data-id="pro:whip"]'); await look('chosen'); await p.click('.pro-ok'); await p.waitForTimeout(250);
    const l = await labels(p), kept = await p.evaluate(() => window.__app.services.settings.get().ui.pie.pro); if (!/Whip Cut/.test(l[0]) || kept[0] !== 'pro:whip' || kept.length !== 8) bad.push(`pro-pick: not kept (${l} / ${kept})`); await look('wheel');
    await p.click('.pie-set:not(.pie-pro)'); await p.waitForTimeout(120); await p.keyboard.press('Escape'); await p.waitForTimeout(320); if (await p.$('.pro-pick') || !(await p.$('.pie-ov:not(.gone) .pie-disc'))) bad.push('pro-pick: Esc did not go back to the wheel');
  }));
  jobs.push(typed('whip', 'v=2', 'whip', (r) => r.undo.length === 2));
  jobs.push(() => go('quick', `v=1&ui=${ui({})}`, 330, 344, 'settings', async (p, look) => { await p.click('.pie-set'); for (const t of ['look', 'open', 'slices', 'about']) { await p.click(`[data-key=qs-tab-${t}]`); await p.waitForTimeout(80); await look(t); } }));
  jobs.push(() => go('quick', `v=1&ui=${ui({})}`, 330, 344, 'keys', async (p, look) => { await p.click('.pie-set'); await p.click('[data-key=qs-tab-about]'); await p.click('[data-key=qs-i-keys]'); await p.waitForTimeout(80); await look('list'); await p.fill('.qs [data-fk="prk-Nest..."]', 'ctrl+shift+n'); await p.keyboard.press('Enter'); await p.waitForTimeout(80); if ((await p.inputValue('.qs [data-fk="prk-Nest..."]')) !== 'Ctrl+Shift+N') bad.push('keys: a shortcut was not kept'); await look('own'); }));
  for (const [n, k] of [['put back as Premiere starts', 1], ['opened by hand', 2]]) jobs.push(() => go('quick', `v=1&back=${k}`, 330, 344, n.replace(/ /g, '-'), async (p) => { await p.waitForTimeout(900); const r = await p.evaluate(() => ({ parked: !!window.__app.quickParked, wheel: !!document.querySelector('.pie-ov:not(.gone) .pie-disc') })); if (r.parked !== (k === 1) || !r.wheel) bad.push(`${n}: ${JSON.stringify(r)}`); }));
  jobs.push(() => go('home', 'v=1', 330, 344, 'unseen', async (p) => { await p.waitForTimeout(500); if ((await p.evaluate(() => document.getElementById('app').innerHTML)) !== '') bad.push('the page nobody sees draws something'); }));
  const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch((e) => bad.push(String(e.message).slice(0, 300))); };
  await Promise.all([run(), run(), run()]); await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`MOE Quick for Premiere: ${seen} pictures · ${bad.length} findings`); [...new Set(bad)].slice(0, 40).forEach((x) => console.log(` x ${x}`)); process.exitCode = bad.length ? 1 : 0;
})();
