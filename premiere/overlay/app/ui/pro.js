'use strict';
/**
 * The Pro wheel of MOE Quick for Premiere Pro (v1.40, docs/features/QUICK_PRO.md - the owner approved the sixteen and choosing eight of them).
 * A slice is `pro:<id>`; what it does is premiere/uxp/pro.js, over the link. Here: the pictures, when it is possible, the eight, and the page that picks them.
 */
const R = require('../../core/pr/run'), W = require('./host');
const P = require('./proPick'), { L, G, K } = P.pens;
/** [id, name, icon, picture on the Light's pen] */
const PR = [
  ['punch', 'Punch In', 'scissors', (d, t) => { const k = G(t, 0.35, 0.55); d.box(8, 38, 36, 14, 4, d.G); d.box(48, 38 - 5 * k, 36, 14 + 6 * k, 4, k ? d.A : d.G); d.star(66, 18, 8 + 6 * k, 0, d.A); d.star(26, 18, 8, 0, d.G); d.line([[46, 8 + 10 * G(t, 0.1, 0.35)], [46, 54]], d.T, 2); }],
  ['push', 'Slow Push', 'resize', (d, t) => { const k = G(t, 0.05, 0.85); d.star(46, 24, 11 + 11 * k, 0, d.A); d.line([[12, 54], [80, 54]], d.G, 1.6); d.line([[12, 54], [12 + 68 * k, 54]], d.A, 1.6); K(d, 12, 54); K(d, 80, 54); }],
  ['zoom', 'Zoom Cut', 'grade', (d, t) => { const a = G(t, 0.15, 0.45), b = G(t, 0.45, 0.8); if (t < 0.45) d.star(46, 28, 12 + 26 * a, 0, d.A); else { d.star(46, 28, 38 - 18 * b, 1.6, d.A); } if (t > 0.3 && t < 0.62) for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; d.line([[46 + 24 * Math.cos(q), 28 + 24 * Math.sin(q)], [46 + 36 * Math.cos(q), 28 + 36 * Math.sin(q)]], d.T, 1.8); } }],
  ['jcut', 'J-Cut', 'moveLR', (d, t) => { const k = G(t, 0.25, 0.6); d.box(8, 12, 36, 13, 4, d.G); d.box(48, 12, 36, 13, 4, d.A); d.box(8, 36, 36 - 16 * k, 13, 4, d.G); d.box(48 - 16 * k, 36, 36 + 16 * k, 13, 4, d.A); d.line([[46, 4], [46, 56]], d.T, 1.6); }],
  ['duck', 'Duck Music', 'sliders', (d, t) => { const k = G(t, 0.2, 0.6); d.box(30, 8, 32, 12, 4, d.A); for (let i = 0; i < 19; i++) { const x = 8 + i * 4.2, inn = x > 28 && x < 63, h = (10 + 12 * Math.abs(Math.sin(i * 1.7))) * (inn ? 1 - 0.7 * k : 1); d.box(x, 44 - h / 2, 2.4, h, 1.2, d.G); } d.line([[8, 32], [24, 32], [30, 32 + 14 * k], [62, 32 + 14 * k], [68, 32], [84, 32]], d.T, 2); }],
  ['fade', 'Fade In & Out', 'ease', (d, t) => { const k = G(t, 0.15, 0.6), y = 14 + 30 * (1 - k); d.box(8, 48, 76, 6, 3, d.G); d.line([[8, 44], [8 + 20 * k, 44 - 30 * k], [84 - 20 * k, 44 - 30 * k], [84, 44]], d.A, 2); K(d, 8 + 20 * k, y); K(d, 84 - 20 * k, y); K(d, 8, 44); K(d, 84, 44); }],
  ['fill', 'Vertical Fill', 'layers', (d, t) => { const k = G(t, 0.25, 0.65); if (k) { d.c.save(); d.c.globalAlpha = 0.45 * k; d.box(46 - 16 * k, 28 - 27 * k, 32 * k, 54 * k, 5, d.A); d.c.restore(); } d.rect(30, 1, 32, 54, d.G); d.box(30, 19, 32, 18, 3, d.A); }],
  ['beat', 'Beat Hit', 'target', (d, t) => { const p = [0.2, 0.48, 0.76]; let k = 0; p.forEach((q) => { if (t >= q) k = Math.max(k, Math.exp(-(t - q) * 14)); }); d.star(46, 24, 14 + 10 * k, 0, d.A); d.line([[10, 54], [82, 54]], d.G, 1.6); p.forEach((q) => (t >= q ? K(d, 10 + 72 * q, 54) : d.dia(10 + 72 * q, 54, d.G, 6))); }],
  ['beatcut', 'Cut to Beat', 'pulse', (d, t) => { const k = G(t, 0.2, 0.6), a = [8, 26, 58, 84], b = [8, 33, 58, 84]; [0, 1, 2].forEach((i) => { const x = L(a[i], b[i], k) + (i === 1 ? 0 : 0), e = L([22, 64, 80][i], b[i + 1], k); d.box(x, 32, e - x - 2, 15, 4, [d.A, d.G, d.A][i]); }); [33, 58, 84].forEach((x) => K(d, x, 18)); }],
  ['gaps', 'Close Gaps', 'alignLeft', (d, t) => { const k = G(t, 0.25, 0.65); [[8, 20, 8], [38, 18, 30], [68, 16, 50]].forEach(([x, w, e]) => d.box(L(x, e, k), 22, w, 16, 4, d.A)); if (k < 0.9) [[33], [62]].forEach(([x]) => d.arrow(x, 30, -0.4, d.T)); }],
  ['click', 'Clean Joins', 'spark', (d, t) => { const k = G(t, 0.3, 0.65); for (let i = 0; i < 19; i++) { const x = 8 + i * 4.2, q = Math.min(1, Math.abs(x - 45) / 14), h = (12 + 18 * Math.abs(Math.sin(i * 1.7))) * (1 - k * (1 - q)); d.box(x, 30 - h / 2, 2.4, h, 1.2, x < 45 ? d.A : d.G); } d.line([[45, 8], [45, 52]], d.T, 1.8); }],
  ['whip', 'Whip Cut', 'moveLR', (d, t) => { const k = G(t, 0.2, 0.7), v = Math.sin(Math.PI * k); [[46 - 70 * k, d.G], [116 - 70 * k, d.A]].forEach(([x, f]) => { for (let i = 4; i > 0; i--) { d.c.save(); d.c.globalAlpha = 0.16; d.star(x + i * 7 * v, 28, 14, 0, f); d.c.restore(); } d.star(x, 28, 14, 0, f); }); }],
  ['split', 'Split Screen', 'cells', (d, t) => { const k = G(t, 0.25, 0.65); d.box(18, 8, 56 - 29 * k, 44, 5, d.A); if (k) d.box(74 - 27 * k, 8, 27 * k, 44, 5, d.G); d.line([[46, 6], [46, 6 + 48 * k]], d.T, 1.8); }],
  ['pip', 'PiP Corner', 'precomp', (d, t) => { const k = G(t, 0.2, 0.6); d.rect(14, 6, 64, 46, d.G); d.box(14 + 36 * k, 6 + 26 * k, 64 - 40 * k, 46 - 30 * k, 5, d.A); }],
  ['shake', 'Impact Shake', 'target', (d, t) => { const q = Math.max(0, t - 0.25), a = t < 0.25 ? 0 : 9 * Math.exp(-q * 6); d.star(46 + a * Math.sin(q * 60), 28 + a * 0.7 * Math.cos(q * 47), 16, 0, d.A); d.line([[10, 54], [82, 54]], d.G, 1.6); K(d, 28, 54); }],
  ['check', 'Final Check', 'check', (d, t) => { const x = 8 + 76 * G(t, 0.05, 0.8); d.box(8, 32, 28, 15, 4, d.A); d.box(38, 32, 3, 15, 1, d.A); d.box(50, 32, 34, 15, 4, d.A); d.line([[x, 24], [x, 54]], d.G, 1.8); if (x > 39) K(d, 39, 16); if (x > 46) K(d, 46, 16); }]
];
/* v1.45 by what is there (docs/features/QUICK_SMART.md): in their own wheels and in the search, not among the sixteen */
const wv=(d,f,c)=>{for(let i=0;i<19;i++){const x=8+i*4.2,h=Math.max(1.5,(12+20*Math.abs(Math.sin(i*1.7)))*f(i/18));d.box(x,28-h/2,2.4,h,1.2,typeof c==='function'?c(i/18):c)}};
const MORE = [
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
/** id: [what it needs, what it does, words it is found by] */
const ABOUT = {
  punch: ['video', '12% closer from the playhead on. Several clips: every second one', 'jump cut enlarge قرب تقريب زوم'],
  push: ['video', 'A slow move closer over the whole clip, gentler on a long one', 'ken burns زوم بطيء تقريب'],
  zoom: ['seq', 'A fast push and a blur through the nearest cut', 'transition punch انتقال زوم'],
  jcut: ['seq', 'The next clip’s sound comes in early, the picture stays', 'audio lead split edit صوت'],
  duck: ['audio', 'Select the music: 12 dB lower wherever other sound lies over it', 'music voice sidechain موسيقى صوت توطيه'],
  fade: ['clip', 'Picture and sound come in and go out', 'ظهور اختفاء فيد'],
  fill: ['video', 'A blurred copy of the clip fills the frame behind it', 'reels shorts background blur ريلز طولي خلفيه'],
  beat: ['video', 'A small pulse on every marker', 'markers music pulse ايقاع بيت ماركر'],
  beatcut: ['video', 'The selected clips end on the markers', 'markers music edit ايقاع بيت'],
  gaps: ['seq', 'Closes what is empty on every track', 'space ripple فراغات مسافات'],
  click: ['seq', 'Two quiet frames at every cut in the sound', 'audio pop click crossfade صوت طقطقه'],
  whip: ['seq', 'A fast slide and a blur through the nearest cut', 'pan transition swipe انتقال سحبه'],
  split: ['two', '2, 3 or 4 clips above each other, side by side', 'grid collage تقسيم شاشه'],
  pip: ['video', 'Small in a corner with a shadow. Again: the next corner', 'picture in picture ركن صغير'],
  shake: ['video', 'A hit at the playhead that dies away', 'camera impact هزه رجه'],
  check: ['seq', 'Marks black gaps, very short clips and clips that are off', 'export review مراجعه فحص'],
  ends: ['audio', 'Eight ways to finish the music where the playhead is', 'finish music outro نهايات نهايه موسيقى'],
  fit: ['audio', 'Shorter or longer, to the end of the picture, on the beat', 'length retime remix music موسيقى طول الصوره'],
  lcut: ['seq', 'This clip’s sound goes on under the next picture', 'audio lag split edit صوت'],
  kease: ['video', 'Slows in and out of every keyframe', 'easy ease نعومه كيفريم'],
  klin: ['video', 'The same speed all the way', 'constant كيفريم'],
  khold: ['video', 'Jumps from one to the next', 'step freeze كيفريم ثبات'],
  kback: ['video', 'The animation the other way round', 'backwards كيفريم عكس'],
  kfill: ['video', 'The last keyframe goes to the clip’s end', 'extend slower كيفريم مد'],
  kloop: ['video', 'The same keyframes again until the end', 'cycle repeat كيفريم تكرار'],
  kover: ['video', 'Goes a little too far, then settles', 'bounce elastic كيفريم ارتداد'],
  kdel: ['video', 'No animation: the look at the playhead stays', 'clear static كيفريم مسح'],
  'e-real': ['audio', 'The song’s own ending, joined on the beat', 'music outro نهايه'],
  'e-ring': ['audio', 'The last hit rings in a hall', 'reverb tail نهايه صدى'],
  'e-echo': ['audio', 'The last beat goes away in time', 'delay نهايه صدى'],
  'e-tape': ['audio', 'Slows to a stop', 'slow down نهايه'],
  'e-under': ['audio', 'Goes dull and away', 'low pass muffle نهايه'],
  'e-hold': ['audio', 'The last chord is held', 'sustain freeze نهايه'],
  'e-soft': ['audio', 'A fade that starts on the beat', 'fade out نهايه'],
  'e-beat': ['audio', 'Clean silence on a beat', 'cut silence نهايه']
};
const { BY, all, slots, picture } = P.wheel(PR), REST = new Map(MORE.map((x) => [`pro:${x[0]}`, x])), pic = (id) => picture(id) || (REST.get(id) || [])[3] || null;

function ready(app, need) {
  const ctx = app.state.get().ctx, l = (ctx && ctx.layers) || [], v = l.filter((x) => x.type !== 'audio').length;
  if (ctx && ctx.project === false) return { ok: false, hint: 'open a project' };
  if (ctx && !ctx.comp) return { ok: false, hint: 'open a sequence' };
  if (!app.services.link.linked) return { ok: false, hint: 'needs 25.6' };
  if (!ctx || need === 'seq') return { ok: true };
  if (need === 'clip' && !l.length) return { ok: false, hint: 'select a clip' };
  if (need === 'audio' && l.length === v) return { ok: false, hint: 'select the music' };
  if (need === 'video' && !v) return { ok: false, hint: 'select a video clip' };
  if (need === 'two' && (v < 2 || v > 4)) return { ok: false, hint: 'select 2 to 4 clips' };
  return { ok: true };
}
function resolve(r) {
  const x = BY.get(r) || REST.get(r); if (!x) return null; const a = ABOUT[x[0]];
  return { id: r, ref: r, label: x[1], icon: x[2], fam: 'make', where: 'Pro', kbd: null, hint: a[1], ready: (app) => ready(app, a[0]), run: (app) => (x[0] === 'ends' ? app.openEnds() : R.run(app, r, x[1])) };
}
const items = () => PR.concat(MORE.filter((x) => x[0] !== 'ends')).map((x) => ({ ref: `pro:${x[0]}`, name: x[1], kind: 'ae-pro', icon: x[2], tag: 'Pro', desc: `${ABOUT[x[0]][1]} ${ABOUT[x[0]][2]} pro` }));

const pick = (app, one) => P.pick(app, { list: PR, about: ABOUT, slots }, one);
module.exports = { MORE, slots, pick, all, picture: pic, resolve, items, ABOUT };
