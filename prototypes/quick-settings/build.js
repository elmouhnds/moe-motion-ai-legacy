'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const walk=(d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap((x)=>x.isDirectory()?walk(path.join(d,x.name)):[path.join(d,x.name)]);
const rel=(f)=>'/'+path.relative(ROOT,f).split(path.sep).join('/');
const js=[...walk(ROOT+'/extension').filter((f)=>f.endsWith('.js')&&!/CSInterface\.js$/.test(f)),...['dev/platform-mem.js','dev/demo-ai.js','dev/preview-fixture.js','dev/preview-fixture-layout.js','dev/preview-fixture-studio.js','tests/mock/ae-mock.js','tests/mock/ae-expr.js'].map((f)=>path.join(ROOT,f))];
const jsx=walk(ROOT+'/extension/host').filter((f)=>f.endsWith('.jsx')),json=walk(ROOT+'/extension').filter((f)=>f.endsWith('.json'));
const PATCH5=require('./patch.js');
const S=(s)=>JSON.stringify(s).replace(/<\//g,'<\\/').split('\u2028').join('\\u2028').split('\u2029').join('\\u2029');
const src=(f)=>{let s=fs.readFileSync(f,'utf8');if(/ae-mock\.js$/.test(f)){const a="effects: Object.keys(EFFECTS).map(";if(!s.includes(a))throw Error('mock');s=s.replace(a,"effects: (fixture && fixture.realEffects) ? fixture.realEffects.map((e) => { if (!EFFECTS[e.matchName]) EFFECTS[e.matchName] = []; return e; }) : Object.keys(EFFECTS).map(");}s=PATCH5(f,s);return s;};
const wrap=(k,s)=>`${S(k)}: function (module, exports, require) {\n${s}\n}`;
const mods=js.map((f)=>wrap(rel(f),src(f))).concat(wrap('/extension/app/ui/quickSettings.js',fs.readFileSync(__dirname+'/quickSettings.js','utf8'))).join(',\n');
const jf=jsx.map((f)=>`${S(rel(f))}: function () { var r = (\n${fs.readFileSync(f,'utf8').replace(/\s+$/,'').replace(/;$/,'')}\n);${/lib\/json\.jsx$/.test(f)?' window.MOE.json.parse = function (t) { return JSON.parse(String(t)); };':''} return r; }`).join(',\n');
const texts=[...jsx,...json].map((f)=>`${S(rel(f))}: ${S(fs.readFileSync(f,'utf8'))}`).join(',\n');
const css=fs.readFileSync(ROOT+'/extension/css/tokens.css','utf8').replace(/url\("\.\.\/assets\/fonts\/([a-z0-9-]+\.woff2)"\)/g,(m,f)=>`url("data:font/woff2;base64,${fs.readFileSync(ROOT+'/extension/assets/fonts/'+f).toString('base64')}")`)+'\n'+fs.readFileSync(ROOT+'/extension/css/app.css','utf8')+'\n'+fs.readFileSync(ROOT+'/extension/css/styles.css','utf8');
const old=fs.readFileSync(__dirname+'/build-panel.js','utf8');
// the CommonJS loader and the two evalScript shapes are the ones the earlier preview used
const pick=(a,b)=>{const i=old.indexOf(a),j=old.indexOf(b,i);if(i<0||j<0)throw Error(a);return eval('`'+old.slice(i,j)+'`');};
const loader=pick("  /* ---------- CommonJS without eval","  var opts = {");
const re=pick("    var STR = '","    var cs = {");
const FX=JSON.stringify(require('./effects.js').effects),PR=JSON.stringify(require('./effects.js').presets);
const html=`<!doctype html><html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MOE Quick</title><style>
${css}
html,body{height:100%;margin:0;background:#0b0b0b!important;overflow:hidden}#app{height:100%;position:relative;z-index:1}
body.quick,html.quick,.app-quick,body.quick #app{background:transparent!important}html.quick{background:#1d1d1d!important}
.ae{position:fixed;inset:0;display:none;flex-direction:column;background:#1d1d1d;color:#8f8f8f;font:11px/1 "Segoe UI",system-ui,sans-serif}.ae.on{display:flex}
.ae .v{flex:1 1 52%;display:grid;place-items:center;background:#262626;border-bottom:3px solid #161616}.ae .v i{display:block;width:78%;aspect-ratio:16/9;background:linear-gradient(120deg,#33255f,#7d3f6e 60%,#d47a53)}
.ae .t{flex:1 1 48%;overflow:hidden;background:#232323}.ae .r{display:grid;grid-template-columns:34% 1fr;height:25px;border-bottom:1px solid #191919}.ae .r span{padding:7px 10px;color:#a9a9a9;white-space:nowrap;overflow:hidden}.ae .r b{align-self:center;height:16px;border-radius:2px}.ae .r.s{background:#323232}.ae .r.s span{color:#e4e4e4}
.ae .v{flex:1 1 64%;overflow:hidden}.ae .t{flex:0 0 106px}.ae .r{height:26px;cursor:pointer;grid-template-columns:22% 1fr}.ae .r b{position:relative;display:flex;align-items:center;overflow:hidden;height:18px}.ae .r em{font:500 11px/1 "Segoe UI",system-ui,sans-serif;color:#fff;padding:0 14px;white-space:nowrap}.ae .r b>i{position:absolute;bottom:3px;left:3px;width:6px;height:6px;background:#fff9;transform:rotate(45deg)}.ae .r b>i+i{left:auto;right:3px}
.cp{position:relative;width:min(94%,900px);aspect-ratio:16/9;max-height:96%;background:linear-gradient(120deg,#2b1f52,#6d3560 60%,#c46a49);overflow:hidden}
.vi{position:absolute;cursor:pointer}.vi.v0{left:5%;top:9%;font:800 clamp(20px,5vw,46px)/1 "MOE Display",sans-serif;color:var(--f,#fff);white-space:nowrap}
.vi.v1,.vi.v2,.vi.v3{left:5%;width:15%;height:15%;border-radius:12px;background:var(--f,#fff)}.vi.v1{top:32%}.vi.v2{top:53%}.vi.v3{top:74%}
.vi.v1:not(.mv),.vi.v2:not(.mv),.vi.v3:not(.mv){animation:mvl 2.6s linear infinite alternate}.vi.mv{animation:mvl 2.6s linear infinite alternate}
@keyframes mvl{0%,8%{left:5%}92%,100%{left:80%}}
.vi.s{outline:2px solid #9fd0ff;outline-offset:5px}
#cur{position:fixed;z-index:99;left:0;top:0;width:20px;height:26px;display:none;pointer-events:none}#cur.on{display:block}#cur::before{content:"";position:absolute;inset:0;background:#fff;clip-path:polygon(0 0,0 78%,22% 60%,38% 96%,56% 88%,41% 53%,70% 52%)}#cur.dn::after{content:"";position:absolute;left:-11px;top:-11px;width:20px;height:20px;border:2px solid #fff;border-radius:50%}
/* number in the search */
.qz-am{display:inline-flex;align-items:center;gap:6px;margin-left:8px;color:var(--text);font:700 15px/1 var(--display)}.qz-am i{width:14px;height:14px;border-radius:4px}
/* pull */
.qz-grip{stroke:var(--text-2);stroke-width:3;stroke-linecap:round;fill:none}.qz-lv{fill:var(--accent);stroke:var(--accent);stroke-width:14;stroke-linejoin:round}.qz-lv:not([d]){display:none}
.qz-pulling .pie-seg,.qz-pulling .pie-seg.on{fill:var(--bg-elev);stroke:var(--bg-elev)}.qz-pulling .pie-slot:not(.qz-me)>*{opacity:.35}.qz-pulling .qz-grip{display:none}.qz-pulling .pie-q-i,.qz-pulling .pie-q,.qz-pulling .pie-c-k{visibility:hidden}
.pie-say.qz-val{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:3px}.pie-say.qz-val b{font:800 30px/1 var(--display)!important}.pie-say.qz-val span{font-size:11px}
/* next */
body.quick .qz-next:not(.searching):not(.aiming) .pie-centre>*:not(.qz-nx){display:none}.pie:not(.qz-next) .qz-nx,.qz-next.aiming .qz-nx,.qz-next.searching .qz-nx{display:none}
.qz-nx{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:6px;border:0;border-radius:50%;background:none;color:var(--text);cursor:pointer}.qz-nx small{font-size:11px;color:var(--text-2)}.qz-nx b{font:700 13.5px/1.15 var(--display);text-align:center}
.qz-nx kbd,.qz-fix .pie-say kbd{padding:2px 7px;border:0;border-radius:6px;background:var(--accent);color:var(--accent-ink);font:600 10.5px/1.3 var(--font);white-space:nowrap}
.qz-fix .pie-say b{font-size:12.5px!important}.qz-fix .pie-say{gap:4px}
.qz-again{position:fixed;left:50%;top:50%;z-index:5;transform:translate(-50%,-50%)}
/* together */
body.quick .pie-res-item.qz-chain{grid-template-rows:auto auto;min-height:62px;margin-bottom:4px}.qz-chain .pn{white-space:normal!important}.qz-keep{grid-column:2/4;justify-self:start;display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:0 9px;border:1px solid currentColor;border-radius:7px;background:none;color:inherit;font:600 11px/1 var(--font);cursor:pointer}
body.quick .pie-res-item[aria-selected="true"] .qz-keep{color:var(--accent-ink)}
.qz-steps{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;align-items:center;gap:12px;min-height:64px;padding:9px 24px 9px 18px;border:1px solid var(--line-strong);border-radius:32px;background:var(--bg-raised);color:var(--text);font:700 14px/1.2 var(--display);white-space:nowrap;z-index:4}.qz-steps.on{display:flex}.qz-steps i{width:10px;height:10px;border-radius:50%;background:var(--bg-active);margin-right:-4px}.qz-steps i.y{background:var(--ok)}
/* one shape */
.qz-g{position:fixed;z-index:1;box-sizing:border-box;background:var(--bg-raised);border:1px solid var(--line-strong);pointer-events:none}.qz-mo .pie-disc{opacity:0!important}.qz-mo.searching .pie-centre,.qz-mo.searching .pie-res{background:none!important;border-color:transparent!important}body.quick .pie-ov{z-index:2}
.qz-g.spin::after{content:"";position:absolute;inset:16px;border-radius:50%;border:3px solid var(--line-strong);border-top-color:var(--accent);animation:qzs .7s linear infinite}@keyframes qzs{to{transform:rotate(1turn)}}

.qz-keep .svg-i{color:inherit!important;width:12px;height:12px}
/* the gear on the wheel, across from the cancel */
body.quick .pie-set{position:absolute;left:-162px;top:-158px;display:grid;place-items:center;width:28px;height:28px;padding:0;border:1px solid var(--line-strong);border-radius:50%;background:var(--bg-raised);color:var(--text-2);cursor:pointer}
.pie-set:hover{color:var(--text);border-color:var(--accent)}.pie-set:focus-visible{outline:2px solid var(--accent);outline-offset:1px}.pie.searching .pie-set{display:none}
.pie-ov,.qs.peek:not(.page){opacity:var(--qs-a,.86)}.qs{transition:opacity 180ms}
.qs-b>*{flex:none}.qs.page .qs-tabs{justify-content:flex-start}
/* the card */
.qs{box-sizing:border-box;display:flex;flex-direction:column;color:var(--text);font:400 12px/1.4 var(--font)}
.qs:not(.page){position:fixed;z-index:40;left:50%;top:50%;width:314px;height:328px;margin:-164px 0 0 -157px;border:1px solid var(--line-strong);border-radius:24px;background:var(--bg-raised);overflow:hidden}
.qs button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}.qs button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
.qs-h{flex:none;display:flex;align-items:center;gap:4px;padding:10px 10px 6px}
.qs-ib{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%}.qs button.qs-ib{color:var(--text-2)}.qs-ib:hover{background:var(--bg-hover)}
.qs-tabs{flex:1;display:flex;justify-content:center;gap:2px}.qs .qs-tabs button{height:28px;padding:0 10px;border-radius:14px;color:var(--text-2);font-weight:600}.qs .qs-tabs button:hover{color:var(--text)}.qs .qs-tabs [aria-selected=true]{background:var(--bg-active);color:var(--text)}
.qs-b{flex:1;min-height:0;display:flex;flex-direction:column;gap:7px;padding:2px 16px 12px;overflow-y:auto;overflow-x:hidden}
.qs.page{max-width:420px;margin:0 auto;width:100%}.qs.page .qs-b{gap:16px;overflow:visible}
.qs-looks{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;margin:0 -8px}.qs .qh-look{padding:6px 2px;border-radius:12px;color:var(--text-2);font-size:10.5px}.qs .qh-look[aria-checked=true]{background:var(--bg-active);color:var(--text);box-shadow:inset 0 0 0 1.5px var(--accent)}
.qs-row{display:flex;align-items:center;gap:10px;min-height:28px}.qs-n{flex:none;width:44px;color:var(--text-2)}.qs-v{margin-left:auto;font-weight:600}
.qs-dots{display:flex;gap:2px}.qs-dots button{display:grid;place-items:center;width:24px;height:24px;border-radius:50%}.qs-dots i{display:block;width:16px;height:16px;border-radius:50%;box-shadow:0 0 0 1px var(--line-strong)}.qs-th i{width:20px;height:20px}.qs-dots button.qs-th{width:28px;height:28px}
.qs-dots [aria-checked=true] i{box-shadow:0 0 0 2px var(--bg-raised),0 0 0 4px var(--text)}
.qs .ky{margin:0}
.qs .qs-sw{display:flex;align-items:center;justify-content:space-between;min-height:28px;text-align:left}.qs-sw small{display:block;color:var(--text-3);font-size:11px}
.qs-sw i{position:relative;flex:none;width:34px;height:20px;border-radius:10px;background:var(--bg-active);box-shadow:inset 0 0 0 1px var(--line-strong)}.qs-sw i::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:var(--text-2)}.qs-sw[aria-checked=true] i{background:var(--accent);box-shadow:none}.qs-sw[aria-checked=true] i::after{left:17px;background:var(--accent-ink)}
.qs-key{display:flex;align-items:center;justify-content:center;gap:6px;min-height:52px;border-radius:14px;background:var(--bg-sunken)}.qs-key kbd{padding:5px 11px;border:1px solid var(--line-strong);border-bottom-width:3px;border-radius:8px;background:var(--bg-raised);color:var(--text);font:700 13px/1.2 var(--display)}
.qs-on{margin-left:8px;color:var(--ok);font-weight:600}.qs-off{padding:0 16px;color:var(--text-2);text-align:center}
.qs-chips{display:grid;grid-template-columns:1fr 1fr;gap:6px}.qs .qs-chips button{min-height:30px;border-radius:10px;box-shadow:inset 0 0 0 1px var(--line-strong);color:var(--text-2)}.qs .qs-chips [aria-checked=true]{box-shadow:inset 0 0 0 1.5px var(--accent);color:var(--text);font-weight:600}
.qs-seg{flex:1;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:2px;padding:3px;border-radius:11px;background:var(--bg-sunken)}.qs-b>.qs-seg{flex:none}.qs .qs-seg button{min-height:26px;padding:0 6px;border-radius:8px;color:var(--text-2);font-weight:600}.qs .qs-seg [aria-checked=true]{background:var(--bg-active);color:var(--text)}
.qs-eight{display:grid;grid-template-columns:1fr 1fr;gap:4px}.qs-eight>*{display:grid;grid-template-columns:14px 16px minmax(0,1fr);align-items:center;gap:7px;min-height:40px;padding:3px 8px;border-radius:10px;background:var(--bg-sunken);text-align:left;font-size:11.5px;line-height:1.2}.qs .qs-eight>*{background:var(--bg-sunken);padding:3px 8px}.qs-eight i{font-style:normal;color:var(--text-3);font-size:10.5px}.qs-eight span{overflow-wrap:anywhere}.qs-eight .svg-i{color:var(--accent)}.qs .qs-eight button:hover{background:var(--bg-hover)}
.qs-p{margin:0;color:var(--text-3);font-size:11px;text-align:center}
.qs-pick-h{display:flex;align-items:center;gap:6px;margin:-4px 0 -6px -8px}
.qs-ver{display:flex;align-items:center;gap:14px}.qs-ver .qk-wheel{position:relative;width:52px;height:52px;flex:none}.qs-ver b{display:block;font:800 17px/1.2 var(--display)}.qs-ver div span{color:var(--text-2)}
.qs-ver .pie-disc{stroke-width:4}.qs-ver .pie-ticks{display:none}
.qs .qs-upd{display:flex;align-items:center;justify-content:center;gap:8px;min-height:34px;border-radius:12px;background:var(--accent);color:var(--accent-ink);font-weight:600}.qs-upd .svg-i{color:inherit}
.qs-list{display:flex;flex-direction:column}.qs .qs-list button{display:flex;align-items:center;gap:10px;min-height:36px;text-align:left}.qs .qs-list button:hover{color:var(--accent)}.qs-list .svg-i{color:var(--text-2)}.qs-list ul{margin:0 0 8px;padding:0 0 0 40px;color:var(--text-2);font-size:11.5px}
/* the page without other plugins */
.qh5-key{display:flex;align-items:center;gap:8px;width:100%;min-height:52px;padding:0 14px;border:0;border-radius:14px;background:var(--bg-sunken);color:var(--text);font:inherit;cursor:pointer}.qh5-key:hover{background:var(--bg-hover)}.qh5-key span:last-child{margin-left:auto;color:var(--text-2);font-weight:600}
</style></head><body><div class="ae" id="ae"><div class="v"><div class="cp" id="vw"></div></div><div class="t" id="tl"></div></div><div id="app"></div><div id="cur"></div>
<script>window.__OPTS={/*OPTS*/};window.__Q={on:window.__OPTS.v!=="before"};</script><script>
${fs.readFileSync(__dirname+"/proto.js","utf8")}
</script><script>
window.__MODS={
${mods}
};
window.__JSX={
${jf}
};
window.__TEXT={
${texts}
};
window.__PREVIEW_IMG={};
</script><script>(function(){
${loader}
var opts={plug:'win',scene:'keys',sub:''};for(var k in window.__OPTS)opts[k]=window.__OPTS[k];
var say=function(m){try{window.parent.postMessage(Object.assign({moe:1},m),'*')}catch(e){}};window.__MOE_PREVIEW=true;
window.addEventListener('error',function(e){say({t:'err',msg:String(e.message)});});
function FIX(){var f=require('/dev/preview-fixture-layout.js'),L=f.comp.layers,h=L.filter(function(x){return x.name==='Headline'})[0];h.name='Title';var l=[h].concat(L.slice(0,3));l.forEach(function(x,i){x.selected=i===1});return {comp:Object.assign({},f.comp,{layers:l})}}
var mock=require('/tests/mock/ae-mock.js'),QP=require('/extension/app/ui/quickPie.js');
var fixture=Object.assign({},FIX(),{realEffects:${FX},presetFiles:${PR},menuCommands:QP.COMMANDS.map(function(c){return c[0]})});
var byText=new Map();for(var p in window.__JSX)byText.set(window.__TEXT[p],window.__JSX[p]);
mock.installAE(window,fixture,{readFile:fetchText,evalCode:function(t){var f=byText.get(t);if(!f)throw new Error('Unknown host file');return f();}});
${re}
var catDelay=12;
var cs={evalScript:function(script,cb){var slow=/catalog\\.presets/.test(script)?catDelay:12;setTimeout(function(){var r,m;try{if((m=DISPATCH.exec(script)))r=typeof window.MOE_dispatch==='function'?window.MOE_dispatch(JSON.parse(m[1]),JSON.parse(m[2])):'MOE_NOT_LOADED';else if((m=LOADHOST.exec(script))){try{window.$.global.MOE_ROOT=JSON.parse(m[1]);r=String(window.$.evalFile(new window.File(JSON.parse(m[2]))));}catch(e){r='MOE_HOST_INIT_ERROR '+e.message;}}else r='EvalScript error.';}catch(e){r='EvalScript error.';}cb(r===undefined?'undefined':String(r));},slow);},
closeExtension:function(){setTimeout(function(){if(!HOLD&&!app0.quickSheet)open()},450)}};
var beside=opts.beside||[];cs.getExtensions=function(ids){return (ids||[]).filter(function(x){return beside.indexOf(x.split('.')[3])>=0}).map(function(x){return {id:x}})};cs.getExtensionID=function(){return 'tv.madtomato.moe.quick'+(opts.plug==='home'?'.panel':'.window')};
var platform=require('/dev/platform-mem.js').createMemPlatform({});
var home=opts.plug==='home',app0;
function type(t){var i=document.querySelector('.pie-q');if(!i)return;var n=0;(function step(){if(!document.body.contains(i))return;i.value=t.slice(0,++n);i.dispatchEvent(new Event('input',{bubbles:true}));if(n<t.length)setTimeout(step,70);})();}
function key(k){var i=document.querySelector('.pie-q');if(i)i.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true}));}
function click(q){var e=document.querySelector(q);if(e)e.click();}
function seed(names){var QS=require('/extension/app/ui/quickSearch.js'),u={},t=Date.now();QS.aeItems(app0).forEach(function(x){var i=names.indexOf(x.name);if(i>=0)u[x.id]={n:3,at:t-i*6e4}});app0.services.store.set('quick-used',u);}
var PIE0;
function setPie(p){var c=app0.services.settings;c.update({ui:{pie:Object.assign({},c.get().ui.pie,p)}});}
var RUN=0,HOLD=false,MINE={qmode:'mine',mine:['fx:PV Gaussian Blur|Gaussian Blur','ae:Pre-compose...','ae:Duplicate','fx:PV Glow|Glow','ae:Null Object','fx:PV Drop Shadow|Drop Shadow','ae:Split Layer','ae:Fit to Comp']};
function open(){HOLD=false;var pie=require('/extension/app/ui/pie.js');if(pie.isOpen()){HOLD=true;pie.close();HOLD=false}app0.quickPicked=null;app0.state.set({toast:null});app0.showQuick();}
var steps=document.createElement('div');steps.className='qz-steps';document.body.appendChild(steps);
window.addEventListener('qz-step',function(e){var d=e.detail;steps.className='qz-steps'+(d[0]<d[1]?' on':'');steps.textContent='';for(var i=0;i<d[1];i++){var x=document.createElement('i');if(i<=d[0])x.className='y';steps.appendChild(x)}steps.appendChild(document.createTextNode(d[2]));});
function at(ms,f){var r=RUN;setTimeout(function(){if(r===RUN)f()},ms)}
var cur=document.getElementById('cur');
function pt(t,x,y){var e=document.elementFromPoint(x,y)||document.body;e.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:y,bubbles:true,cancelable:true,button:0,buttons:t==='pointerup'?0:1}));if(t==='pointerup')e.dispatchEvent(new MouseEvent('click',{clientX:x,clientY:y,bubbles:true,cancelable:true}));}
/* a sample hand: moves from a to b (from the middle of the wheel), pressed or not */
function hand(a,b,ms,o){o=o||{};var X=innerWidth/2,Y=innerHeight/2,t0=performance.now(),r=RUN;cur.className='on'+(o.press?' dn':'');if(o.press)pt('pointerdown',X+a[0],Y+a[1]);(function f(){if(r!==RUN)return;var k=Math.min(1,(performance.now()-t0)/ms),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,x=X+a[0]+(b[0]-a[0])*e,y=Y+a[1]+(b[1]-a[1])*e;cur.style.transform='translate('+x+'px,'+y+'px)';pt('pointermove',x,y);if(k<1)requestAnimationFrame(f);else{if(o.press)pt('pointerup',x,y);if(o.end)o.end()}}());}
function shortcut(){var pie=require('/extension/app/ui/pie.js');if(QZ.Z.again&&pie.isOpen()&&QZ.hist.length){var l=QZ.hist[QZ.hist.length-1];HOLD=true;pie.close();HOLD=false;QZ.run(l.name,l.v,{title:QZ.label(l.name,l.v)+' again'});return}open()}
window.addEventListener('keydown',function(e){if(e.code==='Space'&&e.ctrlKey&&e.shiftKey){e.preventDefault();e.stopImmediatePropagation();shortcut()}},true);
function tap(q,then){var e=document.querySelector(q);if(!e)return;var r=e.getBoundingClientRect(),X=innerWidth/2,Y=innerHeight/2,to=[r.left+r.width/2-X,r.top+r.height/2-Y];hand(LAST,to,520,{end:function(){LAST=to;cur.className='on dn';at(110,function(){cur.className='on';e.click();if(then)at(650,then)})}})}
var LAST=[0,40];
function bye(){at(500,function(){cur.className=''})}
var ACT={
 gear:function(){setPie({qmode:'ae'});open();LAST=[0,40];at(900,function(){if(window.__Q.on)tap('.pie-set',bye)})},
 sheet:function(){setPie({qmode:'ae'});open();LAST=[0,40];if(!window.__Q.on)return;at(500,function(){app0.quickSheet=true;HOLD=true;require('/extension/app/ui/pie.js').close();HOLD=false;var T=require('/extension/app/ui/quickSettings.js');T.open(app0,opts.sub||'look');if((opts.sub||'look')==='look')at(900,function(){tap('[data-key="qs-l-light"]',function(){tap('[data-key="qs-a-mint"]',function(){tap('[data-key="qs-back"]',bye)})})})})},
 home:function(){}
};
function start(){RUN++;cur.className='';ACT[opts.id]()}
window.addEventListener('message',function(e){var d=e.data||{};if(d.moeDo==='shortcut')shortcut();if(d.moeDo==='again'){opts.sub=d.sub||'';RUN++;var pie=require('/extension/app/ui/pie.js');HOLD=true;if(pie.isOpen())pie.close();app0.state.set({toast:null});QZ.clear();QZ.select([1]).then(function(){HOLD=false;start()})}});
document.getElementById('ae').addEventListener('pointerdown',function(e){var v=e.target.closest('[data-i]');if(v&&!require('/extension/app/ui/pie.js').isOpen())QZ.select([Number(v.dataset.i)]).then(open)});
require('/extension/app/main.js').start({cs:cs,root:'/extension',platform:platform,mode:home?'panel':'quick',panel:home?'quick':undefined,ui:{layout:'control',theme:opts.theme||'black',accent:'moe',splash:false,banners:false,motion:'calm',motionV:2,seenVersion:'9.9.9'}}).then(function(app){
 window.__app=window.__APP=app0=app;var c=app.services.settings;if(window.__Q.on)require('/extension/app/ui/quickSettings.js').wear(app);
 if(opts.pie)setPie(opts.pie);PIE0=Object.assign({},c.get().ui.pie);
 if(home){var fin=function(){app.render();say({t:'ready'});var last=JSON.stringify(c.get().ui.pie);setInterval(function(){var n=c.get().ui.pie,t=JSON.stringify(n);if(t!==last){last=t;say({t:'pie',pie:n});}},250);};
  app.reconnect().then(function(){return require('/extension/app/ui/quickSearch.js').catalogOf(app).get()}).then(function(){if(opts.go)app.go(opts.go);fin()},fin);return;}
 document.getElementById('ae').classList.add('on');
 QZ.init(app);
 app.reconnect().then(function(){return require('/extension/app/ui/quickSearch.js').catalogOf(app).get()}).then(function(){setTimeout(function(){say({t:'ready'});start()},60)});
});
}());</script></body></html>`;
fs.writeFileSync(__dirname+'/quick.html',html);console.log((html.length/1e6).toFixed(2)+' MB');
