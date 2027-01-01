// node build.js <a checkout> <out.html>: the installed page of MOE Quick on the After Effects mock, for index.html. ring.patch on a checkout of 1.54.0 is the new one; ../quick-settings-ux/settings.patch is the first idea.
const fs = require('fs'); const [,, dir, out] = process.argv; const { TMP } = require(require('path').resolve(dir, 'tools/win-check/page-ae')); let t = fs.readFileSync(TMP + '/quick.html', 'utf8');
const swap = (a, b) => { if (t.split(a).length !== 2) throw Error(a); t = t.replace(a, () => b); };
swap('new URLSearchParams(location.hash.slice(1))', "new URLSearchParams('v=1&a=1')");
swap('<body class="quick">', `<body class="quick"><script>
(function(){var say=function(m){parent.postMessage(m,'*')};
window.__bus=function(t,d){if(!/window$/.test(t))return;say({win:String(d)});setTimeout(function(){window.__in('tv.madtomato.moe.quick.heard','ok')},6)};
var $=function(s){return document.querySelector(s)},card=function(){return $('.qs:not(.gone)')},wheel=function(){return !window.__app.quickParked&&$('.pie-ov:not(.gone) .pie-disc')};
var show=function(){var a=window.__app;a.quickParked=false;a.quickHide();a.pro=false;a.showQuick({still:true});a.quickShape();a.quickAlpha(219)};
var tab=function(t){var b=$('.qs:not(.gone) [data-key=qs-tab-'+t+']')||$('.qs:not(.gone) [data-key=qr-m-'+t+']');if(b)b.click()};
addEventListener('message',function(e){var d=e.data||{};if(!d.go||!window.__app)return;
if(d.go==='wheel'){if(card())__req('/app/ui/quickSettings.js').drop(__app);show();return}
if(card())__req('/app/ui/quickSettings.js').drop(__app);show();setTimeout(function(){$('.pie-ov:not(.gone) .pie-set:not(.pie-pro)').click();if(d.go!=='set')setTimeout(function(){tab(d.go)},320)},60)});
var k=setInterval(function(){if(window.__app&&$('.pie-ov:not(.gone) .pie-disc')){clearInterval(k);var a=window.__app;
Object.defineProperty(a,'quickKey',{get:function(){return {combo:(a.services.settings.get().ui.pie||{}).globalKey||'ctrl+shift+space',on:true}},set:function(){},configurable:true});
setTimeout(function(){show();say({ready:1})},500)}},80);
var was=null;setInterval(function(){if(!window.__app)return;var n=card()?'set':wheel()?'wheel':'none';if(n!==was){was=n;say({at:n})}},60)})();
</script>`);
fs.writeFileSync(out, t); fs.rmSync(TMP, { recursive: true, force: true }); console.log(out, t.length);
