// node build.js <a checkout of the version> <out.html>: the installed page of MOE Quick on the After Effects mock, for index.html (the glitch between the wheel and its settings, 1.53.0 and 1.54.0)
const fs = require('fs'); const [,, dir, out] = process.argv; const { TMP } = require(require('path').resolve(dir, 'tools/win-check/page-ae')); let t = fs.readFileSync(TMP + '/quick.html', 'utf8');
const swap = (a, b) => { if (t.split(a).length !== 2) throw Error(a); t = t.replace(a, () => b); };
swap('new URLSearchParams(location.hash.slice(1))', "new URLSearchParams('v=1&a=1')");
// a clock that can run slower: timers, Date and the page's own animations together
swap('<body class="quick">', `<body class="quick"><script>
(function(){var S=1,T=setTimeout,D=Date.now.bind(Date),b=D(),v=b;Date.now=function(){return Math.round(v+(D()-b)/S)};window.setTimeout=function(f,ms){return T(f,(ms||0)*S)};
window.__slow=function(n){v=Date.now();b=D();S=n};(function tick(){if(document.getAnimations)document.getAnimations().forEach(function(a){if(a.playbackRate!==1/S)a.playbackRate=1/S});requestAnimationFrame(tick)})();
var say=function(m){parent.postMessage(m,'*')};
window.__bus=function(t,d){if(!/window$/.test(t))return;say({win:String(d)});setTimeout(function(){window.__in('tv.madtomato.moe.quick.heard','ok')},6)};
var $=function(s){return document.querySelector(s)},card=function(){return $('.qs:not(.gone)')},wheel=function(){return $('.pie-ov:not(.gone) .pie-disc')};
var show=function(){var a=window.__app;a.quickParked=false;a.quickHide();a.showQuick({still:true});a.quickShape();a.quickAlpha(219)};
addEventListener('message',function(e){var d=e.data||{};if(d.slow)window.__slow(d.slow);if(!d.go||!window.__app)return;if(!card()&&(!wheel()||window.__app.quickParked))show();
if(d.go==='in'&&!card()){var p=$('.pie-ov:not(.gone) .pie-pro');if(p&&p.getAttribute('aria-pressed')==='true'){__app.pro=false;__app.showQuick({still:true})}$('.pie-ov:not(.gone) .pie-set:not(.pie-pro)').click()}
if(d.go==='out'&&card())$('.qs [data-key=qs-back]').click();if(d.go==='show')show()});
var k=setInterval(function(){if(window.__app&&wheel()){clearInterval(k);T(function(){show();say({ready:1})},500)}},80);
var was=null;setInterval(function(){var n=card()?'in':wheel()&&!window.__app.quickParked?'out':'none';if(n!==was){was=n;say({at:n})}},60)})();
</script>`);
fs.writeFileSync(out, t); fs.rmSync(TMP, { recursive: true, force: true }); console.log(out, t.length);
