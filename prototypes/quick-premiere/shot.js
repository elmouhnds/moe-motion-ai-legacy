const {chromium}=require('playwright'),OUT=process.argv[2];(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:760,height:560}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+__dirname+'/wheel.html');const sh=n=>p.screenshot({path:OUT+'/pr-'+n+'.png'});
const c=[380,280],pt=i=>{const a=(i*45-90)*Math.PI/180;return[c[0]+105*Math.cos(a),c[1]+105*Math.sin(a)]};
const open=async(s,o)=>{await p.evaluate(([s,o])=>window.postMessage(Object.assign({prDo:'open',sel:s},o),'*'),[s,o||{}]);await p.waitForTimeout(500)};
await open([2]);await p.mouse.move(...c);await p.mouse.move(...pt(0),{steps:4});await p.waitForTimeout(900);await sh('clip');
const cut=await p.evaluate(()=>[...document.querySelectorAll('.pie-l')].map(e=>e.textContent+(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1?' CUT':'')));console.log(cut.join(' | '));
await p.mouse.click(...pt(0));await p.waitForTimeout(400);await sh('cutdone');
await open([2],{type:'blur 40'});await p.waitForTimeout(1200);await sh('blur');await p.keyboard.press('Enter');await p.waitForTimeout(400);await sh('blurdone');
await open([2]);await p.mouse.move(...pt(7),{steps:4});await p.mouse.down();await p.mouse.move(pt(7)[0]+40,pt(7)[1]+40,{steps:6});await p.waitForTimeout(200);await sh('pull');await p.mouse.up();await p.waitForTimeout(300);
await open([4]);await p.mouse.move(...pt(2),{steps:4});await p.waitForTimeout(900);await sh('audio');console.log((await p.$$eval('.pie-l',l=>l.map(e=>e.textContent+(e.scrollWidth>e.clientWidth+1?' CUT':'')))).join(' | '));
await open([]);await p.waitForTimeout(300);await sh('none');console.log((await p.$$eval('.pie-l',l=>l.map(e=>e.textContent+(e.scrollWidth>e.clientWidth+1?' CUT':'')))).join(' | '));
await open([2],{mode:'mine',look:'halo'});await p.mouse.move(...pt(0),{steps:4});await p.waitForTimeout(900);await sh('mine');await open([2],{mode:'ae',look:'screen',type:'انتقال'});await p.waitForTimeout(1200);await sh('ar');
// every slice of every set runs without an error
let n=0;for(const s of [[2],[1,2],[4],[]])for(const m of ['ae','mine'])for(let i=1;i<9;i++){await p.evaluate(([s,m])=>window.postMessage({prDo:'open',sel:s,mode:m},'*'),[s,m]);await p.waitForTimeout(40);await p.keyboard.press(String(i));await p.waitForTimeout(30);n++;}console.log(n,'slices run');
await b.close()})()
