'use strict';
/** node build.js <folder> <tree>: before.html (the staged wheel of this tree), after.html (of <tree>: plugin/quick merged in, premiere.patch applied), and the edge at 100 %, as it is cut and as it is drawn. */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { execFileSync } = require('child_process'), [,, OUT, TREE] = process.argv;
/* a frame in the page: says when it is open or closed and what was chosen; a press beside the wheel closes it, as the helper does in Windows */
const FRAME = `<style>html,body,.app-quick{background:transparent!important}</style><script>(function(){var was='',q=new URLSearchParams(location.hash.slice(1)),set=q.get('open')==='slices',done=false,off=0,gone=false;
var ON='.pie-disc,.pie-centre,.pie-x,.pie-set,.pie-res,.qk-done,.qs,.pro-pick';
/* the wheel that waits is painted and out of sight */
function up(){return !(window.__app&&__app.quickParked)&&!!document.querySelector('.pie-ov:not(.gone) .pie-disc,.qk-done,.qs,.pro-pick')}
function away(){if(gone)return;if(document.querySelector('.pie-ov:not(.gone) .pie-disc')){gone=true;__req('/app/ui/pie.js').close()}}
addEventListener('pointerdown',function(e){if(!e.target.closest(ON)&&!e.target.closest('.pie button'))away()});
addEventListener('message',function(e){if(e.data&&e.data.away)away()});
setInterval(function(){if(!window.__app)return;if(!done&&up()){done=true;if(set)__req('/app/ui/quickSettings.js').open(__app,'slices')}
/* Windows closes the window; in a page it would come back by itself */
if(!done)return;off=up()?0:off+1;if(off>2)gone=true;var o=up()&&!gone;document.body.style.visibility=o?'':'hidden';var m={open:o,ui:__app.services.settings.get().ui},s=JSON.stringify(m);if(s!==was){was=s;parent.postMessage(m,'*')}},120)})();</script></body>`;
function page(tree, name) {
  const TMP = execFileSync(process.execPath, ['-e', `const t=require(${JSON.stringify(path.resolve(tree, 'tools/audit-premiere.js'))}).TMP;process.stdout.write(t)`], { encoding: 'utf8' }).trim().split('\n').pop();
  let s = fs.readFileSync(path.join(TMP, 'quick.html'), 'utf8'); if (s.split('</body>').length !== 2) throw Error('body');
  fs.writeFileSync(path.join(OUT, name), s.replace('</body>', () => FRAME)); fs.rmSync(TMP, { recursive: true, force: true });
}
page(path.join(__dirname, '../..'), 'before.html'); page(TREE, 'after.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 330, height: 344 } });
  await p.goto(`file://${path.resolve(OUT)}/after.html#v=1&a=1&ui=${encodeURIComponent('{"pie":{"look":"screen","qmode":"ae"}}')}`); await p.waitForSelector('.pie-disc'); await p.waitForTimeout(900);
  const shot = (await p.screenshot({ omitBackground: true })).toString('base64');
  const [cut, soft] = await p.evaluate(async (src) => {
    const im = new Image(); im.src = `data:image/png;base64,${src}`; await im.decode();
    const W = 40, Z = 8, X = 236, Y = 26, one = (hard) => {
      const a = Object.assign(document.createElement('canvas'), { width: W, height: W }), g = a.getContext('2d', { willReadFrequently: true }); g.drawImage(im, -X, -Y); const d = g.getImageData(0, 0, W, W), G = [104, 106, 112];
      for (let i = 0; i < d.data.length; i += 4) { let k = d.data[i + 3] / 255; if (hard) k = k >= 0.5 ? 1 : 0; for (let c = 0; c < 3; c++) d.data[i + c] = Math.round(d.data[i + c] * k + G[c] * (1 - k)); d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0); const z = Object.assign(document.createElement('canvas'), { width: W * Z, height: W * Z }), h = z.getContext('2d'); h.imageSmoothingEnabled = false; h.drawImage(a, 0, 0, W * Z, W * Z); return z.toDataURL('image/png').split(',')[1];
    }; return [one(true), one(false)];
  }, shot);
  fs.writeFileSync(path.join(OUT, 'edge-cut.png'), Buffer.from(cut, 'base64')); fs.writeFileSync(path.join(OUT, 'edge-soft.png'), Buffer.from(soft, 'base64')); await b.close();
})();
