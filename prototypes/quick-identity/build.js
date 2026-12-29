'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'../..');
const walk=(d)=>fs.readdirSync(d,{withFileTypes:true}).flatMap((x)=>x.isDirectory()?walk(path.join(d,x.name)):[path.join(d,x.name)]);
const rel=(f)=>'/'+path.relative(ROOT,f).split(path.sep).join('/');
const js=[...walk(ROOT+'/extension').filter((f)=>f.endsWith('.js')&&!/CSInterface\.js$/.test(f)),...['dev/platform-mem.js','dev/demo-ai.js','dev/preview-fixture.js','dev/preview-fixture-layout.js','dev/preview-fixture-studio.js','tests/mock/ae-mock.js','tests/mock/ae-expr.js'].map((f)=>path.join(ROOT,f))];
const jsx=walk(ROOT+'/extension/host').filter((f)=>f.endsWith('.jsx')),json=walk(ROOT+'/extension').filter((f)=>f.endsWith('.json'));
const PATCH5=require('./patch.js'),OLD=ROOT+'/prototypes/quick-settings';
const S=(s)=>JSON.stringify(s).replace(/<\//g,'<\\/').split('\u2028').join('\\u2028').split('\u2029').join('\\u2029');
const src=(f)=>{let s=fs.readFileSync(f,'utf8');if(/ae-mock\.js$/.test(f)){const a="effects: Object.keys(EFFECTS).map(";if(!s.includes(a))throw Error('mock');s=s.replace(a,"effects: (fixture && fixture.realEffects) ? fixture.realEffects.map((e) => { if (!EFFECTS[e.matchName]) EFFECTS[e.matchName] = []; return e; }) : Object.keys(EFFECTS).map(");}s=PATCH5(f,s);return s;};
const wrap=(k,s)=>`${S(k)}: function (module, exports, require) {\n${s}\n}`;
const mods=js.map((f)=>wrap(rel(f),src(f))).concat(wrap('/extension/app/ui/picturesNew.js',PATCH5.restyle(fs.readFileSync(ROOT+'/extension/app/ui/quickPictures.js','utf8'))),wrap('/extension/app/ui/identity.js',fs.readFileSync(__dirname+'/identity.js','utf8')),wrap('/extension/app/ui/more.js',fs.readFileSync(__dirname+'/more.js','utf8'))).join(',\n');
const jf=jsx.map((f)=>`${S(rel(f))}: function () { var r = (\n${fs.readFileSync(f,'utf8').replace(/\s+$/,'').replace(/;$/,'')}\n);${/lib\/json\.jsx$/.test(f)?' window.MOE.json.parse = function (t) { return JSON.parse(String(t)); };':''} return r; }`).join(',\n');
const texts=[...jsx,...json].map((f)=>`${S(rel(f))}: ${S(fs.readFileSync(f,'utf8'))}`).join(',\n');
const css=fs.readFileSync(ROOT+'/extension/css/tokens.css','utf8').replace(/url\("\.\.\/assets\/fonts\/([a-z0-9-]+\.woff2)"\)/g,(m,f)=>`url("data:font/woff2;base64,${fs.readFileSync(ROOT+'/extension/assets/fonts/'+f).toString('base64')}")`)+'\n'+fs.readFileSync(ROOT+'/extension/css/app.css','utf8')+'\n'+fs.readFileSync(ROOT+'/extension/css/styles.css','utf8');
const old=fs.readFileSync(OLD+'/build-panel.js','utf8');
// the CommonJS loader and the two evalScript shapes are the ones the earlier preview used
const pick=(a,b)=>{const i=old.indexOf(a),j=old.indexOf(b,i);if(i<0||j<0)throw Error(a);return eval('`'+old.slice(i,j)+'`');};
const loader=pick("  /* ---------- CommonJS without eval","  var opts = {");
const re=pick("    var STR = '","    var cs = {");
const MORE=require('./more')(require('../../extension/app/ui/quickPictures'),require('./identity')),NEWC=MORE.CMDN.map((c)=>c[0]);
const FX=JSON.stringify(require(OLD+'/effects.js').effects.concat(require('./wheels').OUT_FX.map((n)=>({displayName:n,matchName:'PV '+n,category:'Third Party'}))).concat(Object.entries(require('../../extension/app/ui/quickPictures').EFFECTS).flatMap(([c,o])=>Object.keys(o).filter((n)=>!require(OLD+'/effects.js').effects.some((e)=>e.displayName===n)).map((n)=>({displayName:n,matchName:'PV '+n,category:c}))),MORE.FXN.map(([n,c])=>({displayName:n,matchName:'PV '+n,category:c})))),PR=JSON.stringify(require(OLD+'/effects.js').presets.concat(require('./wheels').OUT_PR));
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

/* the lens: the picture is the whole middle; the name stays for a screen reader, the lit slice already shows it */
.pie-say.plays:has(.lens){padding:0;gap:0;background:none}.plays .pie-screen.lens{position:absolute;inset:0;width:104px;height:104px}.pie-say.plays .lens~b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.pie-say.plays .lens~span{position:absolute;left:50%;bottom:0;transform:translateX(-50%);padding:4px 10px;border-radius:99px;background:#1d1b20;font-size:10.5px;line-height:1.1;color:#fff;white-space:nowrap}
/* the wheel itself in Material: tonal surfaces, bigger corners, each icon in its family's colour, the lit slice filled with it */
.mat .pie-disc{fill:#141218;stroke:#141218}.mat .pie-seg{fill:#2b2930;stroke:#2b2930;stroke-width:30}.mat .pie-slot .svg-i{box-sizing:content-box;width:18px;height:18px;padding:5px;border-radius:9px;background:var(--md);color:var(--mc)}.mat .pie-slot{gap:4px;height:70px;margin-top:-35px}.mat .pie-l{line-height:1.15}.mat .pie-l{color:#e6e0e9}.mat .pie-slot.hot:not(.blocked) .svg-i{background:var(--ma);color:#fff;border-radius:50%}.mat .pie-slot.hot:not(.blocked) .pie-l{color:var(--mo)}
.mat .pie-seg.on.no{fill:#49454f;stroke:#49454f}
[data-theme=light] .mat .pie-disc{fill:#fffbff;stroke:#e7e0ec}[data-theme=light] .mat .pie-seg{fill:#f1ebf7;stroke:#f1ebf7}[data-theme=light] .mat .pie-slot .svg-i{background:var(--mc);color:var(--mo)}[data-theme=light] .mat .pie-l{color:#1d1b20}
.mat .m-fx{--mc:#e9ddff;--ma:#6f43e8;--mo:#22005d;--md:#421c97}.mat .pie-seg[data-m=fx],[data-theme=light] .mat .pie-seg[data-m=fx]{fill:#e9ddff;stroke:#e9ddff}
.mat .m-colour{--mc:#ffd8e6;--ma:#c2256e;--mo:#3e001f;--md:#751040}.mat .pie-seg[data-m=colour],[data-theme=light] .mat .pie-seg[data-m=colour]{fill:#ffd8e6;stroke:#ffd8e6}
.mat .m-cmd{--mc:#cfe5ff;--ma:#1b6ec2;--mo:#001d35;--md:#0b3f70}.mat .pie-seg[data-m=cmd],[data-theme=light] .mat .pie-seg[data-m=cmd]{fill:#cfe5ff;stroke:#cfe5ff}
.mat .m-pre{--mc:#ffdf9b;--ma:#b06f00;--mo:#281900;--md:#613d00}.mat .pie-seg[data-m=pre],[data-theme=light] .mat .pie-seg[data-m=pre]{fill:#ffdf9b;stroke:#ffdf9b}
.mat .m-out{--mc:#ffdbcf;--ma:#cc4a20;--mo:#3a0b00;--md:#77250d}.mat .pie-seg[data-m=out],[data-theme=light] .mat .pie-seg[data-m=out]{fill:#ffdbcf;stroke:#ffdbcf}
.mat .m-tool{--mc:#c2f0cb;--ma:#1e8e3e;--mo:#00210b;--md:#0d4f20}.mat .pie-seg[data-m=tool],[data-theme=light] .mat .pie-seg[data-m=tool]{fill:#c2f0cb;stroke:#c2f0cb}

</style></head><body><div class="ae" id="ae"><div class="v"><div class="cp" id="vw"></div></div><div class="t" id="tl"></div></div><div id="app"></div><div id="cur"></div>
<script>window.__OPTS={/*OPTS*/};window.__Q=Object.assign({},window.__OPTS.q);</script><script>
${fs.readFileSync(OLD+"/proto.js","utf8").replace("['Card 2','','#3f7f8c']","['Photo','','#3f7f8c']")}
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
function FIX(){var f=require('/dev/preview-fixture-layout.js'),L=f.comp.layers,h=L.filter(function(x){return x.name==='Headline'})[0];h.name='Title';var l=[h].concat(L.slice(0,3));l[2].name='Photo';l.forEach(function(x,i){x.selected=i===1});return {comp:Object.assign({},f.comp,{layers:l})}}
var mock=require('/tests/mock/ae-mock.js'),QP=require('/extension/app/ui/quickPie.js'),LIB=require('/extension/app/ui/quickPictures.js');
var fixture=Object.assign({},FIX(),{realEffects:${FX},presetFiles:${PR},menuCommands:QP.COMMANDS.map(function(c){return c[0]}).concat(LIB.COMMANDS.map(function(c){return c[0]}).concat(${JSON.stringify(NEWC)}))});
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
var LAST=[0,40],HERO=1;
function bye(){at(500,function(){cur.className=''})}
var MY=(opts.mine||[]).slice();
function round(i,n){if(i>=n){at(300,function(){cur.className=''});return}var a=(i*45-90)*Math.PI/180,to=[105*Math.cos(a),105*Math.sin(a)];hand(LAST,to,i?300:480,{end:function(){LAST=to;at(1750,function(){round(i+1,n)})}})}
function mine(l){MY=l.slice();setPie({qmode:'mine',mine:MY})}
function aimAt(i){var a=(i*45-90)*Math.PI/180;LAST=[0,30];hand(LAST,[105*Math.cos(a),105*Math.sin(a)],420,{end:function(){at(3600,function(){cur.className=''})}})}
function start(){RUN++;cur.className='';mine(opts.mine);open();LAST=[0,30];at(500,function(){round(0,8)})}
window.addEventListener('pointermove',function(e){if(e.isTrusted&&cur.className&&(e.movementX||e.movementY)){RUN++;cur.className=''}},true);
window.addEventListener('message',function(e){var d=e.data||{};if(d.moeDo==='shortcut')shortcut();if(d.moeDo==='again'||d.moeDo==='put'){RUN++;var pie=require('/extension/app/ui/pie.js');HOLD=true;if(app0.quickSheet)require('/extension/app/ui/quickSettings.js').back&&(app0.quickSheet=false);if(pie.isOpen())pie.close();app0.state.set({toast:null});if(d.mine)opts.mine=d.mine;if(d.layer!==undefined)HERO=d.layer;QZ.select([HERO]).then(function(){HOLD=false;if(d.moeDo==='put'){cur.className='';mine(opts.mine);open();at(250,function(){aimAt(d.at)})}else start()})}});
document.getElementById('ae').addEventListener('pointerdown',function(e){var v=e.target.closest('[data-i]');if(v&&!require('/extension/app/ui/pie.js').isOpen())QZ.select([Number(v.dataset.i)]).then(open)});
require('/extension/app/main.js').start({cs:cs,root:'/extension',platform:platform,mode:home?'panel':'quick',panel:home?'quick':undefined,ui:{layout:'control',theme:opts.theme||'black',accent:'moe',splash:false,banners:false,motion:'calm',motionV:2,seenVersion:'9.9.9'}}).then(function(app){
 window.__app=window.__APP=app0=app;var c=app.services.settings;app.quickBare=true;
 if(opts.pie)setPie(opts.pie);PIE0=Object.assign({},c.get().ui.pie);
 if(home){var fin=function(){app.render();say({t:'ready'});var last=JSON.stringify(c.get().ui.pie);setInterval(function(){var n=c.get().ui.pie,t=JSON.stringify(n);if(t!==last){last=t;say({t:'pie',pie:n});}},250);};
  app.reconnect().then(function(){return require('/extension/app/ui/quickSearch.js').catalogOf(app).get()}).then(function(){if(opts.go)app.go(opts.go);fin()},fin);return;}
 document.getElementById('ae').classList.add('on');
 QZ.init(app);
 app.reconnect().then(function(){return require('/extension/app/ui/quickSearch.js').catalogOf(app).get()}).then(function(){QZ.select([HERO]).then(function(){setTimeout(function(){say({t:'ready'});start()},60)})});
});
}());</script></body></html>`;
fs.writeFileSync(__dirname+'/quick.html',html);console.log((html.length/1e6).toFixed(2)+' MB');
