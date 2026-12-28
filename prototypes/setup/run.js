const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright');
const REPO='/home/user/moe-motion-ai-legacy',L='/tmp/claude-0/s/950949881498/scratchpad/lock';
const V={plain:REPO+'/dist/stage-animate/extension',locked:L+'/out-lock'};
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const page0=v=>`<!doctype html><meta charset=utf-8><link rel=stylesheet href="/ext-${v}/css/tokens.css"><link rel=stylesheet href="/ext-${v}/css/app.css"><link rel=stylesheet href="/ext-${v}/css/styles.css"><body style="margin:0;height:100vh"><div id=app style="height:100%"></div><script src="/dev/cjs-loader.js"></script><script>
var _r=window.require;var mock=_r('/tests/mock/ae-mock.js');var fx=_r('/dev/preview-fixture-studio.js');var mem=_r('/dev/platform-mem.js');
mock.installAE(window,typeof fx==='function'?fx():(fx.fixture||fx),{readFile:function(f){return window.__fetchText(f)},evalCode:function(c){return (0,eval)(c)}});
window.require=function(id){return id.charAt(0)==='/'?_r(id):(function(){throw new Error('no '+id)}())};
var cs={evalScript:function(s,cb){setTimeout(function(){var r;try{r=(0,eval)(s)}catch(e){r='EvalScript error.'}cb(r===undefined?'undefined':String(r))},1)}};
var t0=performance.now();var M=_r('/ext-${v}/app/main.js');window.__load=performance.now()-t0;
M.start({cs:cs,root:'/ext-${v}',platform:mem.createMemPlatform({}),mode:'panel',panel:'animate'}).then(function(a){window.__a=a||window.__app;window.__ready=performance.now()-t0}).catch(function(e){window.__err=String(e.stack)});
</script>`;
const srv=http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split('?')[0]);const m=u.match(/^\/ext-(plain|locked)(\/.*)$/);if(u==='/plain'||u==='/locked'){s.setHeader('content-type','text/html');return s.end(page0(u.slice(1)))}
const f=m?V[m[1]]+m[2]:REPO+u;if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){s.writeHead(404);return s.end()}s.setHeader('content-type',T[path.extname(f)]||'text/plain');fs.createReadStream(f).pipe(s)}).listen(5290);
(async()=>{const b=await chromium.launch();const res={};
await Promise.all(Object.keys(V).map(async v=>{const p=await b.newPage({viewport:{width:360,height:760}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/404/.test(m.text())&&errs.push(m.text().slice(0,200)));
await p.goto('http://localhost:5290/'+v);await p.waitForFunction('window.__ready||window.__err',null,{timeout:40000});await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const a=window.__a||window.__app;const o={err:window.__err,load:Math.round(window.__load),ready:Math.round(window.__ready)};if(!a||!a.services)return Object.assign(o,{noapp:Object.keys(a||{})});const sv=a.services;o.tools=sv.registry.list?sv.registry.list().map(t=>t.id):[];o.runs={};
const c=window.app.project.activeItem;const def=t=>{const d={};for(const k in (t.params||{})){const p=t.params[k];if(p&&p.default!==undefined)d[k]=p.default}return d};
for(const id of o.tools){const t=sv.registry.get(id);try{for(let i=1;i<=c.numLayers;i++)c.layer(i).selected=i<=2;const x=await Promise.race([sv.executor.run(id,def(t),{}),new Promise(r=>setTimeout(()=>r({status:'timeout'}),1500))]);o.runs[id]=(x&&x.status)+'|'+String((x&&(x.summary||(x.error&&x.error.message)))||'').slice(0,90)}catch(e){o.runs[id]='threw '+String(e.message).slice(0,90)}}
return o});r.errs=errs;res[v]=r;await p.screenshot({path:L+'/shot-'+v+'.png'});}));
await b.close();srv.close();const A=res.plain,B=res.locked;for(const v in res)console.log(v,'load',res[v].load,'ready',res[v].ready,'tools',(res[v].tools||[]).length,'err',res[v].err,res[v].noapp||'',res[v].errs.slice(0,3));
if(A.runs){const ids=Object.keys(A.runs);const st={};ids.forEach(i=>{const s=A.runs[i].split('|')[0].slice(0,12);st[s]=(st[s]||0)+1});console.log('statuses',st);const diff=ids.filter(i=>A.runs[i]!==B.runs[i]);console.log('same',ids.length-diff.length,'different',diff.length);diff.slice(0,8).forEach(i=>console.log(i,'\n  P',A.runs[i],'\n  L',B.runs[i]))}})().catch(e=>{console.error(e);process.exit(1)});
