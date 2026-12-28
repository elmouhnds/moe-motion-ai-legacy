const MARK='M155.45,159.3c-2.13,0-4.24-.75-5.92-2.22l-77.04-67.24L15.75,154.2c-2.61,2.96-6.84,3.88-10.44,2.26-3.6-1.62-5.72-5.39-5.24-9.31L14.07,33.59c.41-3.31,2.61-6.12,5.72-7.3,3.11-1.19,6.62-.56,9.13,1.63l41.91,36.58L125,3.05c2.3-2.6,5.88-3.66,9.22-2.7,3.34.95,5.83,3.74,6.4,7.17l23.7,141.3c.63,3.75-1.17,7.49-4.49,9.34-1.37.77-2.88,1.14-4.39,1.14ZM84.4,76.33l58.02,50.64-16.41-97.84-41.61,47.2ZM29.86,52.62l-8.37,67.84,37.44-42.47-29.07-25.37Z';
const PLUG={quick:{name:'MOE Quick',menu:'MOE Quick Home',v:'1.29.0',c:'#ffffff',on:'#0b0b0d',ar:'كل After Effects من عجلة تحت إيدك.',en:'All of After Effects from one wheel.'},
animate:{name:'MOE Animate',menu:'MOE Animate',v:'1.28.1',c:'#ffb829',on:'#0b0b0d',ar:'حركة ونصوص تفهم العربي.',en:'Motion and text, ready to use.'},
full:{name:'MOE Motion',menu:'MOE Motion AI',v:'1.28.1',c:'#8052ff',on:'#ffffff',ar:'كل أدوات MOE في لوحة واحدة.',en:'Every MOE tool in one panel.'}};
const T={ar:{go:'ثبّت',up:'حدّث',run:'لحظة واحدة',runp:'بنجهّز البلجن على جهازك.',done:'جاهزة.',open:'افتح After Effects',wait:'After Effects مفتوح',waitp:'احفظ شغلك واقفله. التسطيب يبدأ لوحده أول ما يتقفل.',waiting:'مستنيين…',find:'تلاقيها في:',ver:'الإصدار'},
en:{go:'Install',up:'Update',run:'One moment',runp:'Getting it ready on your computer.',done:'Ready.',open:'Open After Effects',wait:'After Effects is open',waitp:'Save your work and close it. The install starts by itself.',waiting:'Waiting…',find:'Find it in:',ver:'Version'}};
const cl=(x)=>Math.max(0,Math.min(1,x)), eo=(x)=>1-Math.pow(1-cl(x),4);
function boxArt(p,open){const lid=90+open*118,rise=-open*150,m=`<svg width="100%" viewBox="0 0 164.45 159.3"><path fill="${p.c}" d="${MARK}"/></svg>`,st=`<div style="top:0;bottom:0;left:18px;width:15px;background:${p.c}"></div>`;
return `<div class="art" aria-hidden="true"><div class="bx">
<div style="width:150px;height:182px;transform:rotateY(180deg) translateZ(60px);background:#0a0a0d"></div>
<div style="width:120px;height:182px;left:15px;transform:rotateY(-90deg) translateZ(75px);background:linear-gradient(#16161c,#0b0b0e)"></div>
<div class="mk" style="transform:translateY(${rise}px) rotateY(32deg);opacity:${open>0.02?1:0}">${m.replace(p.c,'#fff')}</div>
<div style="width:120px;height:182px;left:15px;transform:rotateY(90deg) translateZ(75px);background:linear-gradient(#24242c,#101015);border-left:1px solid #34343d"></div>
<div style="width:150px;height:182px;transform:translateZ(60px);background:linear-gradient(160deg,#292932,#121217 60%);border:1px solid #383842;direction:ltr;text-align:left">${st}
<svg style="position:absolute;top:16px;right:16px" width="22" viewBox="0 0 164.45 159.3"><path fill="#fff" d="${MARK}"/></svg><span style="position:absolute;left:44px;bottom:14px;font-size:13px;font-weight:500;line-height:1.3">${p.name.replace(' ','<br>')}</span></div>
<div style="width:150px;height:120px;left:0;top:0;transform-origin:50% 0;transform:translateZ(-60px) rotateX(${lid}deg);background:linear-gradient(#34343d,#1d1d24);border:1px solid #3e3e48">${open>.35?'':st}</div></div></div>`}
function curveArt(p,t,done){const X=(u)=>-10+700*u,Y=(u)=>352-300*u;const c=[.16,.0,.12,1];const B=(s,a,b)=>3*s*(1-s)*(1-s)*a+3*s*s*(1-s)*b+s*s*s;const pts=[];for(let i=0;i<=80;i++){const s=i/80;pts.push([X(B(s,.38,.2)),Y(B(s,0,1))])}const n=Math.max(1,Math.round(t*80)),cut=pts.slice(0,n+1),[kx,ky]=cut[cut.length-1];const P=(a)=>'M'+a.map(q=>q.map(z=>z.toFixed(1)).join(' ')).join('L');
const kx2=Math.max(26,Math.min(640,kx));return `<svg class="cv" viewBox="0 0 680 420" aria-hidden="true"><path d="${P(cut)}L${kx.toFixed(1)} 420L-10 420Z" fill="${p.c}" opacity=".13"/><path d="${P(pts)}" fill="none" stroke="#2c2c33" stroke-width="2"/><path d="${P(cut)}" fill="none" stroke="${p.c}" stroke-width="3"/><rect x="${kx2-9}" y="${ky-9}" width="18" height="18" fill="${p.c}" transform="rotate(45 ${kx2} ${ky})"/></svg>`}
/* state: start | wait | run | done ; t 0..1 for run ; o 0..1 the box opening in done */
function win({plugin='animate',lang='ar',design='a',state='start',t=0,o=1,update=false}){const p=PLUG[plugin],s=T[lang];const pc=Math.round(t*100);
const line=`<div class="act"><div class="line"><i style="width:${pc}%"></i><s style="inset-inline-start:${pc}%"></s></div><span class="pc" dir="ltr">${pc}%</span></div>`;
const body={start:`<h3 dir="ltr" style="text-align:inherit">${p.name}</h3><p>${p[lang]}</p><div class="act"><button class="go" data-go>${update?s.up:s.go}</button></div>`,
wait:`<h3 style="font-size:27px">${s.wait}</h3><p>${s.waitp}</p><div class="act"><span style="color:${p.c}">${s.waiting}</span></div>`,
run:`<h3>${s.run}</h3><p>${s.runp}</p>${design==='a'?line:`<div class="act"><span class="pc" dir="ltr" style="font-size:22px;width:70px">${pc}%</span></div>`}`,
done:`<h3>${s.done}</h3><p>${s.find}<br><span dir="ltr" style="color:#fff;white-space:nowrap">Window › Extensions › ${p.menu}</span></p><div class="act"><button class="go" data-ae>${s.open}</button></div>`}[state];
return `<div class="w ${design}" dir="${lang==='ar'?'rtl':'ltr'}" style="--c:${p.c};--on:${p.on}">${design==='a'?boxArt(p,state==='done'?o:0):curveArt(p,state==='run'?t:state==='done'?1:.045)}
<div class="txt">${body}</div>${state==='run'?'':`<button class="x" data-x aria-label="${lang==='ar'?'إغلاق':'Close'}">×</button>`}${state==='start'?`<div class="foot">${s.ver} <b>${p.v}</b></div>`:''}</div>`}
if(typeof module!=='undefined')module.exports={win,PLUG};
