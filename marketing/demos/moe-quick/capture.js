// The REAL MOE Quick window (dev server, mock host) with a held clock: every picture is the plugin's own drawing, transparent outside it.
const {chromium}=require('playwright'),fs=require('fs');const OUT=__dirname+'/public/w/';const FX=require('./effects.js').effects;const MN={'Gaussian Blur':'ADBE Gaussian Blur 2','Glow':'ADBE Glo2','Drop Shadow':'ADBE Drop Shadow','Fill':'ADBE Fill','Fast Box Blur':'ADBE Box Blur2','Directional Blur':'ADBE Motion Blur','Tint':'ADBE Tint','Turbulent Displace':'ADBE Turbulent Displace'};FX.forEach(f=>{if(MN[f.displayName])f.matchName=MN[f.displayName]});const only=process.argv.slice(2);
const L=(i,type='av')=>({id:i,index:i,name:'L'+i,type});
(async()=>{const b=await chromium.launch();
const mk=async()=>{const p=await b.newPage({viewport:{width:330,height:344},deviceScaleFactor:4});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.route('**/tests/mock/ae-mock.js*',async r=>{const q=await r.fetch();let s=await q.text();const a='effects: Object.keys(EFFECTS).map(';if(!s.includes(a))throw Error('mock');s=s.replace(a,'effects: (window.__FX||[]).length ? window.__FX : Object.keys(EFFECTS).map(');await r.fulfill({response:q,body:s})});
 await p.addInitScript(f=>{window.__FX=f},FX);await p.clock.install();
 await p.goto('http://localhost:4197/?mode=quick&alone=none&splash=0&theme=black');await p.waitForFunction(()=>window.__app&&window.__app.state.get().ctx);await p.waitForTimeout(600);
 await p.addStyleTag({content:'.dev-banner{display:none!important}.frame{inset:0!important;width:auto!important;border:0!important}html,body,.frame,.app,#app,.app-quick{background:transparent!important}.pie-close,.pie-x{opacity:1}input{caret-color:#8052ff}'});
 p.open=(kind,look='screen')=>p.evaluate(([kind,look])=>{document.documentElement.classList.add('quick');document.body.classList.add('quick');const a=window.__app,L=(i,t='av')=>({id:i,index:i,name:'L'+i,type:t});
  const C={keys:[[L(1)],[{layerId:1,selectedKeys:[1,2],name:'Position'}]],layers:[[L(1),L(2),L(3),L(4)],[]],text:[[L(1,'text')],[]],shape:[[L(1,'shape')],[]],layer:[[L(1)],[]],none:[[],[]]}[kind];
  a.services.settings.update({ui:{pie:{look,qmode:'ae'}}});a.state.set({ctx:{comp:{id:1,name:'Main',width:1920,height:1080,duration:5,fps:25,time:0},layers:C[0],properties:C[1]},toast:null});a.showQuick()},[kind,look]);
 p.shot=(n)=>p.screenshot({path:OUT+n+'.png',omitBackground:true,animations:'disabled'});
 return p};
const at=(deg,r)=>[165+Math.sin(deg*Math.PI/180)*r,172-Math.cos(deg*Math.PI/180)*r],pad=n=>String(n).padStart(3,'0');
const T={
 async rest(){const p=await mk();for(const k of ['keys','layers','text','shape','layer','none']){await p.mouse.move(165,172);await p.open(k);await p.clock.runFor(300);await p.shot('rest-'+k);}
  for(const [n,k,d] of [['text','text',0],['shape','shape',270],['layers','layers',90],['none','none',45]]){await p.mouse.move(165,172);await p.open(k);await p.clock.runFor(200);await p.mouse.move(...at(d,100));for(let i=0;i<24;i++){await p.clock.runFor(33);await p.shot(`aim-${n}-${pad(i)}`)}}},
 async ease(){const p=await mk();await p.mouse.move(165,172);await p.open('keys');await p.clock.runFor(200);await p.mouse.move(...at(0,100));for(let i=0;i<45;i++){await p.clock.runFor(33);await p.shot(`ease-${pad(i)}`)}
  await p.mouse.down();const v=[];for(let d=0;d<=60;d++){await p.mouse.move(...at(0,100+d));await p.clock.runFor(33);v.push(await p.evaluate(()=>(document.querySelector('.pie-say b')||{}).textContent));await p.shot(`pull-${pad(d)}`)}fs.writeFileSync(OUT+'pull.json',JSON.stringify(v));console.log(v.join(' '))},
 async type(){const p=await mk();for(const [n,q] of [['blur','blur 40'],['glow','glow 60'],['ar','توهج ٦٠']]){await p.mouse.move(165,172);await p.open('layers');await p.clock.runFor(200);let i=0;for(const c of q){await p.keyboard.type(c);await p.clock.runFor(60);await p.shot(`type-${n}-${++i}`)}
   await p.keyboard.press('Enter');for(let k=0;k<8;k++){await p.clock.runFor(80);await p.waitForTimeout(60)}await p.shot('done-'+n);console.log(n,await p.evaluate(()=>(document.querySelector('.qk-done')||{}).textContent));await p.clock.runFor(4000)}}
};
for(const look of ['screen','fan','light','playhead','halo'])T['look_'+look]=async()=>{const p=await mk();await p.mouse.move(165,172);await p.open('keys',look);await p.clock.runFor(200);for(let i=0;i<54;i++){const e=1-Math.pow(1-i/53,2);await p.mouse.move(...at(-60+e*200,104));await p.clock.runFor(16.7);await p.shot(`look-${look}-${pad(i)}`)}};
await Promise.all((only.length?only:Object.keys(T)).map(async k=>{const t=Date.now();try{await T[k]()}catch(e){console.log(k,'FAIL',e.message.slice(0,300))}console.log(k,Date.now()-t)}));await b.close()})();
