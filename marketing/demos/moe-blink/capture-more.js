const {chromium}=require('playwright'),fs=require('fs');const src=fs.readFileSync(__dirname+'/../moe-quick/capture.js','utf8');
// the same harness, more searches: a preset, a menu command, an effect on a new adjustment layer
const head=src.slice(0,src.indexOf('const T={')).replace("const only=process.argv.slice(2);","const only=[];").replace("const {chromium}=require('playwright'),fs=require('fs');","");
// effects.js is beside capture.js
const PR=require('../moe-quick/effects.js').presets;
const body=`
const T={ async more(){const p=await mk();const run=async(n,q,k)=>{await p.mouse.move(165,172);await p.open('layers');await p.clock.runFor(250);let i=0;for(const c of q){await p.keyboard.type(c);await p.clock.runFor(60);await p.waitForTimeout(20);await p.shot('type-'+n+'-'+(++i))}
  console.log(n,await p.evaluate(()=>[...document.querySelectorAll('[role=option]')].slice(0,6).map(x=>x.textContent).join(' | ')));
  if(k){await p.keyboard.press(k);for(let j=0;j<8;j++){await p.clock.runFor(80);await p.waitForTimeout(60)}await p.shot('done-'+n);console.log(n,'done',await p.evaluate(()=>(document.querySelector('.qk-done')||{}).textContent));await p.clock.runFor(4000)}};
 for(const [n,q,k] of ${JSON.stringify([['fx','shad','Control+Enter'],['pre','typewriter','Enter'],['cmd','pre-comp',null]])})await run(n,q,k)}};
await T.more();await b.close()})();`;
const CMD=require('../../../extension/app/ui/quickPie.js').COMMANDS.map(c=>c[0]);
const inj="s=s.split('fixture.presetFiles').join('window.__PR').split('fixture.menuCommands').join('window.__CMD').split('(fixture && window.__').join('(window.__');";
let hd=head.replace("'./effects.js'","'../moe-quick/effects.js'").replace("await r.fulfill({response:q,body:s})",inj+"await r.fulfill({response:q,body:s})").replace("await p.addInitScript(f=>{window.__FX=f},FX);","await p.addInitScript(f=>{window.__FX=f[0];window.__PR=f[1];window.__CMD=f[2]},[FX,"+JSON.stringify(PR)+","+JSON.stringify(CMD)+"]);");
eval(hd+body);
