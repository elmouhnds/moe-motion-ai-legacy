'use strict';
/** node wheels.js <folder> : before.html (the wheel as it ships) and after.html (the same files with the proposal patched in), on the stand-in for Premiere. */
const fs = require('fs'), path = require('path'), { TMP } = require('../../tools/audit-premiere.js'), OUT = process.argv[2];
let s = fs.readFileSync(path.join(TMP, 'quick.html'), 'utf8');
const put = (t, a, b) => { const n = t.split(a).length - 1; if (n !== 1) throw Error(`${n} x ${a.slice(0, 60)}`); return t.replace(a, () => b); };
/* a preview is opened again when it has gone; a run says so to the page around it */
const again = `<script>(function(){var gone=0;setInterval(function(){var on=document.querySelector('.pie-ov:not(.gone),.qk-done,.qs,.pro-pick');gone=on?0:gone+1;if(gone>5&&window.__app){window.__k0&&(window.__k=window.__k0);location.reload()}},150)})();</script></body>`;
s = put(s, '</body>', again); s = s.replace('<body class="quick">', '<body class="quick" style="background:transparent">');
fs.writeFileSync(path.join(OUT, 'before.html'), s);
const NEW = `
const wv=(d,f,c)=>{for(let i=0;i<19;i++){const x=8+i*4.2,h=Math.max(1.5,(12+20*Math.abs(Math.sin(i*1.7)))*f(i/18));d.box(x,28-h/2,2.4,h,1.2,typeof c==='function'?c(i/18):c)}};
const NEW=[
['ends','Endings','spark',(d,t)=>{const k=G(t,.15,.7);wv(d,(x)=>x<.55?1:Math.max(.05,1-k*(x-.55)*2.1),(x)=>x<.55?d.G:d.A);d.line([[48,6],[48,50]],d.T,1.8);}],
['fit','Fit to Picture','resize',(d,t)=>{const k=G(t,.2,.7);d.box(8,8,60,12,4,d.G);const w=76-16*k;d.box(8,30,w,16,4,d.A);d.line([[68,4],[68,54]],d.T,1.8);}],
['lcut','L-Cut','moveLR',(d,t)=>{const k=G(t,.25,.6);d.box(8,12,36,13,4,d.A);d.box(48,12,36,13,4,d.G);d.box(8,36,36+16*k,13,4,d.A);d.box(48+16*k,36,36-16*k,13,4,d.G);d.line([[46,4],[46,56]],d.T,1.6);}],
['kease','Smooth Keys','ease',(d,t)=>{const k=G(t,.2,.7),p=[];for(let i=0;i<=20;i++){const u=i/20,e=u*u*(3-2*u);p.push([12+68*u,48-38*(u+(e-u)*k*1.6)]);}d.line(p,d.A,2.6);K(d,12,48);K(d,80,10);}],
['klin','Linear Keys','resize',(d,t)=>{const k=G(t,.2,.7),p=[];for(let i=0;i<=20;i++){const u=i/20,e=u*u*(3-2*u);p.push([12+68*u,48-38*(e+(u-e)*k)]);}d.line(p,d.A,2.6);K(d,12,48);K(d,80,10);}],
['khold','Hold Keys','clock',(d,t)=>{const k=G(t,.2,.7);d.line([[12,48],[46,48-19*(1-k)],[46,29],[80,29-19*(1-k)],[80,10]],d.A,2.6);K(d,12,48);K(d,46,29);K(d,80,10);}],
['kback','Reverse Keys','refresh',(d,t)=>{const k=G(t,.2,.75);d.line([[12,30],[80,30]],d.G,1.6);[12,30,80].forEach((x)=>K(d,x+(92-2*x)*k,30));d.star(46,12,7,0,d.A);}],
['kfill','Stretch Keys','moveLR',(d,t)=>{const k=G(t,.2,.7);d.box(8,22,76,16,4,d.G);[0,.4,1].forEach((x)=>K(d,12+x*(28+40*k),30));}],
['kloop','Loop Keys','refresh',(d,t)=>{const k=G(t,.2,.7);d.line([[8,30],[84,30]],d.G,1.6);[0,1,2].forEach((r)=>{if(r&&k<r/2.2)return;[0,12].forEach((x)=>K(d,14+r*24+x,30));});}],
['kover','Overshoot','spark',(d,t)=>{const k=G(t,.2,.7),p=[];for(let i=0;i<=24;i++){const u=i/24,e=1-Math.exp(-6*u)*Math.cos(9*u);p.push([12+68*u,48-32*(u+(e-u)*k)]);}d.line(p,d.A,2.6);K(d,12,48);K(d,80,16);}],
['kdel','Remove Keys','trash',(d,t)=>{const k=G(t,.25,.6);d.line([[12,30],[80,30]],k>.9?d.A:d.G,2);if(k<1)[14,38,56,78].forEach((x)=>d.dia(x,30,d.T,6*(1-k)));}],
['e-real','Real Ending','check',(d,t)=>{const k=G(t,.2,.65);wv(d,(x)=>x>.84?1-(x-.84)*5.5:1,(x)=>x<.5?d.G:d.A);d.box(40+18*(1-k),2,2+30*(1-k),52,0,d.B||'rgba(20,20,26,.92)');d.line([[41,4],[41,52]],d.T,1.8);}],
['e-ring','Hit and Ring','target',(d,t)=>{wv(d,(x)=>x<.45?.7:Math.exp(-(x-.45)*4)*1.25*G(t,.1,.5),(x)=>x<.45?d.G:d.A);d.dia(43,28,d.T,7);}],
['e-echo','Echo Out','repeat',(d,t)=>{for(let i=0;i<5;i++){const h=40*Math.pow(.62,i)*G(t,.08+i*.14,.2+i*.14);d.box(12+i*15,28-h/2,8,h,3,i?d.A:d.G);}}],
['e-tape','Tape Stop','clock',(d,t)=>{const a=18*t*(1-t/2);[26,66].forEach((x)=>{d.dot(x,28,14,d.G);for(let i=0;i<3;i++)d.line([[x,28],[x+12*Math.cos(a+i*2.09),28+12*Math.sin(a+i*2.09)]],d.A,2.4);});d.line([[26,43],[66,43]],d.T,2);}],
['e-under','Under Water','grade',(d,t)=>{const k=G(t,.1,.8),p=[];for(let i=0;i<=40;i++){const x=i/40;p.push([8+76*x,28+(12*Math.sin(x*14)+7*Math.sin(x*60)*(1-Math.min(1,x*1.4*k+k*.4)))*(1-.7*x*k)]);}d.line(p,d.A,2.2);}],
['e-hold','Held Chord','layers',(d,t)=>{const k=G(t,.15,.7);wv(d,(x)=>x<.4?.9:0,d.G);[14,24,34].forEach((y,i)=>d.box(40,y,Math.max(3,(44-i*6)*k),6,3,d.A));}],
['e-soft','Soft Fade','ease',(d,t)=>{const k=G(t,.1,.7);wv(d,(x)=>1-k*Math.pow(Math.max(0,(x-.35)/.65),1.4),d.A);}],
['e-beat','Stop on Beat','x',(d,t)=>{const k=t>.5;wv(d,(x)=>k&&x>.6?0:1,d.A);d.line([[55,4],[55,52]],d.T,2);}]
];
const WHAT={ends:['audio','Eight ways to finish the music where the playhead is'],fit:['audio','Shorter or longer, to the end of the picture, on the beat'],lcut:['seq','This clip\\u2019s sound goes on under the next picture'],
kease:['video','Slows in and out of every keyframe'],klin:['video','The same speed all the way'],khold:['video','Jumps from one to the next'],kback:['video','The animation the other way round'],kfill:['video','The last keyframe goes to the clip\\u2019s end'],kloop:['video','The same keyframes again until the end'],kover:['video','Goes a little too far, then settles'],kdel:['video','No animation: the look at the playhead stays'],
'e-real':['audio','The song\\u2019s own ending, joined on the beat'],'e-ring':['audio','The last hit rings in a hall'],'e-echo':['audio','The last beat goes away in time'],'e-tape':['audio','Slows to a stop'],'e-under':['audio','Goes dull and away'],'e-hold':['audio','The last chord is held'],'e-soft':['audio','A fade that starts on the beat'],'e-beat':['audio','Clean silence on a beat']};
Object.assign(ABOUT,WHAT); NEW.forEach((x)=>BY.set('pro:'+x[0],x));
`;
let a = s;
a = put(a, "const { BY, all, slots, picture } = P.wheel(PR);", `const { BY, all, slots, picture } = P.wheel(PR);${NEW}`);
a = put(a, "run: (app) => R.run(app, r, x[1]) };", "run: (app) => (r === 'pro:ends' ? (window.__k = 'ends', setTimeout(() => app.showQuick({ still: true }), 0), null) : R.run(app, r, x[1])) };");
a = put(a, "const SETS = {", `const SETS = {
  picture: ['ae:Add Edit','pro:push','ae:Speed/Duration...','val:opacity','ae:Ripple Delete','pro:fill','pro:punch','val:scale'],
  cut: ['ae:Cross Dissolve','pro:zoom','pro:whip','tr:Dip to White|Dip to White','tr:Dip to Black|Dip to Black','pro:lcut','pro:jcut','ae:Constant Power'],
  keys: ['pro:kease','pro:kover','pro:kfill','pro:kloop','pro:kdel','pro:kback','pro:khold','pro:klin'],
  sound: ['ae:Add Edit','pro:ends','pro:fit','val:volume','ae:Ripple Delete','pro:fade','pro:duck','ae:Audio Gain...'],
  ends: ['pro:e-real','pro:e-ring','pro:e-echo','pro:e-tape','pro:e-beat','pro:e-under','pro:e-hold','pro:e-soft'],`);
a = put(a, "function kindOf(ctx) {", "function kindOf(ctx) {\n  if (window.__k === undefined) window.__k = window.__k0 = new URLSearchParams(location.hash.slice(1)).get('k') || ''; if (window.__k) return window.__k;");
a = put(a, "const CONTEXT_LABEL = { clip:", "const CONTEXT_LABEL = { picture: 'Picture only', cut: 'On a cut', keys: 'On a keyframe', sound: 'Music', ends: 'Endings', clip:");
a = put(a, "const ctxLine = nk ?", "const ctxLine = ({ picture: 'Picture only', cut: 'On a cut', keys: 'On a keyframe', sound: 'Music', ends: 'Endings' })[window.__k] || (nk ?"); a = put(a, ": 'No selection';\n  const keysOf", ": 'No selection');\n  const keysOf");
a = put(a, "async run(id) { if (", "async run(id) { if (/^(fit|lcut|k[a-z]+|e-[a-z]+)$/.test(id)) return { done: 1, skipped: 0, undo: 1, note: 'sample' }; if (");
a = put(a, "if (!app.services.link.linked) return { ok: false, hint: 'needs 25.6' };", ''); // the sample link joins a moment after the first drawing
fs.writeFileSync(path.join(OUT, 'after.html'), a); console.log('before, after', (s.length / 1e6).toFixed(2), 'MB each');
