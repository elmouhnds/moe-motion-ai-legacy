'use strict';
/** node build.js <folder> <tree>: before.html (1.52.0, this tree) and after.html (<tree>: plugin/quick 1.54.0 merged in, settings.patch applied). */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), [,, OUT, TREE] = process.argv;
/* a frame in the page: says when it is open or closed and what was chosen; a press beside the wheel closes it, as the helper does in Windows */
const FRAME = `<style>html,body,.app-quick{background:transparent!important}</style><script>(function(){var was='',q=new URLSearchParams(location.hash.slice(1)),set=q.get('tab'),done=false,off=0,gone=false;
var ON='.pie-disc,.pie-centre,.pie-x,.pie-set,.pie-res,.qk-done,.qs,.pro-pick';
/* the wheel that waits is painted and out of sight */
function up(){return !(window.__app&&__app.quickParked)&&!!document.querySelector('.pie-ov:not(.gone) .pie-disc,.qk-done,.qs,.pro-pick')}
function away(){if(gone)return;if(document.querySelector('.pie-ov:not(.gone) .pie-disc')){gone=true;__req('/app/ui/pie.js').close()}}
addEventListener('pointerdown',function(e){if(!e.target.closest(ON)&&!e.target.closest('.pie button'))away()});
addEventListener('message',function(e){if(e.data&&e.data.away)away()});
addEventListener('click',function(e){if(e.target.closest('[data-key=qs-x]'))gone=true},true);
setInterval(function(){if(!window.__app)return;if(__app.quickKey){var P=(__app.services.settings.get().ui.pie||{}).globalKey;if(P&&P!=='off')__app.quickKey.combo=P}else __app.quickKey={combo:'alt+q',on:true};if(!done&&up()){done=true;if(set){__app.quickKey={combo:'alt+q',on:true};__req('/app/ui/quickSettings.js').open(__app,set)}}
/* Windows closes the window; in a page it would come back by itself */
if(!done)return;off=up()?0:off+1;if(off>2)gone=true;var o=up()&&!gone;document.body.style.visibility=o?'':'hidden';var m={open:o,ui:__app.services.settings.get().ui},s=JSON.stringify(m);if(s!==was){was=s;parent.postMessage(m,'*')}},120)})();</script></body>`;
function page(tree, name) {
  const TMP = execFileSync(process.execPath, ['-e', `const t=require(${JSON.stringify(path.resolve(tree, 'tools/audit-premiere.js'))}).TMP;process.stdout.write(t)`], { encoding: 'utf8' }).trim().split('\n').pop();
  let s = fs.readFileSync(path.join(TMP, 'quick.html'), 'utf8').split('9.9.9').join(require(path.resolve(tree, 'package.json')).version); if (s.split('</body>').length !== 2) throw Error('body');
  fs.writeFileSync(path.join(OUT, name), s.replace('</body>', () => FRAME)); fs.rmSync(TMP, { recursive: true, force: true });
}
page(path.join(__dirname, '../..'), 'before.html'); page(TREE, 'after.html');
