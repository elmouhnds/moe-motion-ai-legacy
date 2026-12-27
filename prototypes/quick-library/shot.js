// node shot.js : pictures of the wheel in every state, and the errors
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const OUT=process.argv[2]||'/tmp';
const src=fs.readFileSync(path.join(__dirname,'quick.html'),'utf8'),W=require('./wheels.js');
(async()=>{const b=await chromium.launch();
await Promise.all(W.shots.map(async([n,q,mine,theme,aim])=>{const p=await b.newPage({viewport:{width:640,height:560}});p.on('pageerror',e=>console.log(n,'ERR',e.message));
 const f=path.join(OUT,'_'+n+'.html');fs.writeFileSync(f,src.replace('{/*OPTS*/}',()=>JSON.stringify({plug:'win',scene:'layers',theme:theme||'black',q,mine})));
 await p.goto('file://'+f);await p.waitForSelector('.pie-slot',{timeout:9000}).catch(()=>console.log(n,'no wheel'));await p.waitForTimeout(aim||1700);await p.screenshot({path:path.join(OUT,n+'.png')});
 console.log(n,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('.pie-l')].map(e=>e.textContent+(e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1?' CUT':'')))));}));await b.close()})();
