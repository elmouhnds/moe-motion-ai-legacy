import React from 'react';
import {AbsoluteFill,Composition,Img,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {C,Ctx,Cursor,E,FONT,Key,Lines,Mark,UI,useFonts,back,clamp,inn,io,fit} from './kit';
import {Art,bez} from './ae';
/* "Blink": the tool wipes its own price off, then the price comes back. 120 BPM, one beat = 30 frames. */
export const NAME='MOE Blink';
const INK='#17110a';
const pad=(n:number)=>String(n).padStart(3,'0'),fr=(a:number,n:number)=>pad(Math.max(0,Math.min(n,Math.floor(a))));
const SRC=(n:string)=>staticFile(`w/${n}.png`);
const Wheel:React.FC<{n:string;cx:number;cy:number;w:number;s?:number;op?:number}>=({n,cx,cy,w,s=1,op=1})=>op<=0.01||s<=0.01?null:<Img src={SRC(n)} style={{position:'absolute',left:cx-w/2,top:cy-w*172/330,width:w,height:w*344/330,scale:String(s),opacity:op,filter:'drop-shadow(0 40px 60px rgba(0,0,0,.55))'}}/>;
const LOOKS=[['screen','Live screen'],['fan','Fan'],['light','Lamp'],['playhead','Timeline'],['halo','Halo']];
const BLINKS=[112,210,372,540,720,840,960,1080,1230,1350,1500];
/** Two lids: shut on the frame b, open again a sixth of a second later. The last one is slower: it is the line it says. */
const Lids:React.FC<{W:number;H:number}>=({W,H})=>{const f=useCurrentFrame();const b=BLINKS.find(x=>f>=x-(x===1500?9:5)&&f<=x+11);if(b===undefined)return null;const pre=b===1500?9:5;
 const h=f<=b?E(f,b-pre,b,1,0,inn):E(f,b+1,b+11,0,1);const k=h*H*1.5,m=H/2+(1-h)*H*0.05;
 return <svg width={W} height={H} style={{position:'absolute',inset:0}}><path fillRule="evenodd" fill="#050407" d={`M0 0H${W}V${H}H0ZM${-W*0.25} ${m}Q${W/2} ${m-k} ${W*1.25} ${m}Q${W/2} ${m+k*0.92} ${-W*0.25} ${m}Z`}/></svg>};
/** The price: a tag on a string. sel = After Effects' own handles on its four layers. */
const Tag:React.FC<{w:number;blur?:number;sel?:number;string?:number}>=({w,blur=0,sel=0,string=0})=>{const S=(x:number,y:number)=><rect key={x+'.'+y} x={x-8} y={y-8} width={16} height={16} fill="#fff" stroke={C.ae} strokeWidth={4}/>;
 const box=(x:number,y:number,a:number,b:number)=><g key={x+'b'+y}><rect x={x} y={y} width={a} height={b} fill="none" stroke={C.ae} strokeWidth={4}/>{[[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>S(x+a*i,y+b*j))}</g>;
 return <svg width={w} height={w*0.62} viewBox="0 0 1000 620" style={{overflow:'visible',display:'block'}}>
  {string>0&&<path d={`M118 310C40 200 -20 60 -40 ${-string}`} stroke="#fff" strokeWidth={9} fill="none" strokeLinecap="round"/>}
  <g style={{filter:blur>0.2?`blur(${blur}px)`:undefined}}>
   <path fillRule="evenodd" fill={C.amber} d="M190 30H940Q985 30 985 75V545Q985 590 940 590H190Q165 590 148 571L22 338Q6 310 22 282L148 49Q165 30 190 30ZM118 268A42 42 0 1 0 118.1 268Z"/>
   {[0,1,2].map(i=><text key={i} x={352+i*230} y={438} textAnchor="middle" fontFamily="Alex" fontWeight={900} fontSize={360} fill={INK}>$</text>)}
  </g>
  {sel>0&&<g opacity={sel}>{box(10,22,980,576)}{[0,1,2].map(i=>box(242+i*230,120,220,392))}</g>}
 </svg>};
const pullD=(f:number)=>f<414?0:Math.max(0,E(f,414,452,0,57,io)-E(f,452,470,0,10,io));
const Pick:React.FC<{k:number;f:number}>=({k,f})=>{const S=(x:number,y:number)=><rect key={x+'-'+y} x={x-9} y={y-9} width={18} height={18} fill="#fff" stroke={C.ae} strokeWidth={4}/>;
 const box=(x:number,y:number,w:number,h:number)=><g><rect x={x} y={y} width={w} height={h} fill="none" stroke={C.ae} strokeWidth={4}/>{[0,0.5,1].flatMap(a=>[0,0.5,1].filter(b=>a!==0.5||b!==0.5).map(b=>S(x+w*a,y+h*b)))}</g>;
 return <svg width={520} height={340} viewBox="0 0 520 340" style={{overflow:'visible'}}>
  {k===0&&<g><text x={260} y={238} textAnchor="middle" fontFamily="Alex" fontWeight={900} fontSize={210} letterSpacing="-10" fill="#fff">Title</text>{box(18,54,484,222)}</g>}
  {k===1&&<g><path d={Array.from({length:10},(_,i)=>{const r=i%2?72:160,a=i*Math.PI/5-Math.PI/2+f*0.006;return `${i?'L':'M'}${260+Math.cos(a)*r} ${178+Math.sin(a)*r}`}).join('')+'Z'} fill={C.amber}/>{box(100,16,320,300)}</g>}
  {k===2&&<g><path d="M60 170H460" stroke="#4a4754" strokeWidth={10}/>{[100,420].map(x=><rect key={x} x={x-52} y={118} width={104} height={104} transform={`rotate(45 ${x} 170)`} fill={C.violet} stroke="#fff" strokeWidth={8}/>)}</g>}
  {k===3&&[C.amber,C.violet,C.coral,'#5a9fd6'].map((c,i)=><rect key={c} x={20+i*34} y={18+i*80} width={440-i*34} height={62} rx={10} fill={c} stroke="#fff" strokeWidth={5}/>)}
 </svg>};
const Film:React.FC=()=>{const f=useCurrentFrame(),{V,ar}=React.useContext(Ctx);const ready=useFonts();if(!ready)return null;const W=V?1080:1920,H=V?1920:1080;
 const wc=V?{x:540,y:1190,w:930}:{x:1340,y:548,w:880},pill=V?{cx:540,cy:1480,w:960}:{cx:1340,cy:880,w:840};
 const el:React.ReactNode[]=[];const TW=V?800:980;
 /** Words: a column at the left (16:9), a band at the top (9:16). */
 const words=(k:string,lines:string[],at:number[],end:number,color?:string[],o:{cap?:number;y?:number;mid?:boolean}={})=>{const mid=o.mid!==false;const size=fit(lines,V?950:700,o.cap??(V?(lines.length>1?(ar?142:150):184):(lines.length>2?150:176)));
  return <div key={k} style={{position:'absolute',display:'flex',...(V?{left:0,right:0,top:o.y??210,height:360,justifyContent:'center',alignItems:'center'}:{top:mid?0:120,height:mid?H:undefined,alignItems:'center',...(ar?{right:W-810}:{left:110})})}}><Lines lines={lines} at={at} end={end} size={size} color={color} align={V?'center':'start'}/></div>};
 const wh=(n:string,a:number,b:number,o:Partial<{cx:number;cy:number;w:number}>={},pop=true)=>{if(f<a||f>=b)return;const s=pop?E(f,a,a+12,0.74,1,back):1,op=pop?E(f,a,a+3,0,1):1,q=E(f,b-5,b,1,0);el.push(<Wheel key={'w'+a} n={n} cx={o.cx??wc.x} cy={o.cy??wc.y} w={o.w??wc.w} s={s*(0.9+0.1*q)} op={op*q}/>)};
 const L=(d:number,r:number,b=wc)=>({x:b.x+Math.sin(d*Math.PI/180)*r*b.w/330,y:b.y-Math.cos(d*Math.PI/180)*r*b.w/330});
 let bg:string=C.ink;
 /* 1 · everything has a price (0-112) */
 if(f<112){bg=C.violet;const d=E(f,2,16,1,0,(t)=>1-Math.pow(1-t,3)),sw=Math.sin((f-14)*0.13)*17*Math.exp(-Math.max(0,f-14)*0.028)*(f>14?1:0);const tw=V?940:900,x=V?14:1300-tw*0.45,y=(V?1190:560)-tw*0.31;
  el.push(<div key="tag" style={{position:'absolute',left:x,top:y-d*H*1.1,rotate:`${V?-3+sw*0.35:-6+sw*0.6}deg`,transformOrigin:`-4% ${V?-150:-130}%`,filter:'drop-shadow(0 50px 50px rgba(20,0,60,.45))'}}><Tag w={tw} string={1500}/></div>,
   words('w1',ar?['كل حاجة','ليها سعر.']:['Everything','has a price.'],[14,24],140,['#fff',C.amber]))}
 /* 2 · unless you know the shortcut (112-210) */
 if(f>=112&&f<210){const K=V?{w:270,h:200,fs:58,g:26}:{w:330,h:230,fs:72,g:34},ks=[['Ctrl',K.w],['Shift',K.w],['Space',K.w*1.5]] as [string,number][];let x=W/2-(ks.reduce((a,k)=>a+k[1],0)+K.g*2)/2;const y=V?1010:610;const T=ar?(V?['إلا لو عارف','الاختصار.']:['إلا لو عارف الاختصار.']):(V?['Unless you know','the shortcut.']:['Unless you know the shortcut.']);
  el.push(<div key="w2" style={{position:'absolute',left:0,right:0,top:V?500:230,display:'flex',justifyContent:'center'}}><Lines lines={T} at={[114,122]} end={240} size={fit(T,V?950:1560,V?142:150)} align="center" color={V?[C.text,C.amber]:[C.text]}/></div>);
  ks.forEach(([t,w],i)=>{const a=120+i*6,hit=[174,186,198][i];el.push(<div key={t} style={{position:'absolute',left:x,top:y+E(f,a,a+18,H*0.35,0),opacity:E(f,a,a+4,0,1)}}><Key t={t} w={w} h={K.h} down={E(f,hit,hit+4,0,1)} fs={K.fs}/></div>);x+=w+K.g})}
 /* 3 · lose the price (210-372): it is what is selected */
 if(f>=210&&f<372){const bl=E(f,301,316,0,1,back)*52,lit=1-0.62*(E(f,214,224,0,1)*E(f,298,303,1,0)),k=1+0.03*(E(f,300,304,0,1)*E(f,304,322,1,0));
  el.push(<div key="tag" style={{position:'absolute',left:wc.x-TW*0.5,top:wc.y-TW*0.31-(V?40:30),rotate:'-6deg',scale:String(k),filter:`brightness(${lit})`}}><Tag w={TW} blur={bl} sel={E(f,212,216,0,1)*E(f,318,330,1,0)}/></div>);
  if(f<234)el.push(<div key="ring" style={{position:'absolute',left:wc.x-450,top:wc.y-450,width:900,height:900,borderRadius:'50%',border:`${E(f,212,234,36,0)}px solid ${C.violet}`,scale:String(E(f,212,234,0.8,1.6)),boxSizing:'border-box'}}/>);
  wh(f<258?'rest-layers':`type-blur-${Math.max(1,clamp(Math.floor((f-258)/5)+1,0,7))}`,212,303);wh('done-blur',303,371,pill);
  el.push(words('w3',ar?['امسح','السعر.']:['Lose','the price.'],[216,224],290),words('w4',ar?['سعر','إيه؟']:['What','price?'],[303,309],371,[C.amber,C.amber]))}
 /* 4 · show it out (372-540) */
 if(f>=372&&f<540){const w=V?460:560,x0=V?270:390,y0=V?700:800,go=f<474?0:bez(0.8)(clamp((f-474)/44)),P=(u:number)=>[x0+u*(V?1250:1980),y0-Math.sin(u*Math.PI*0.9)*(V?150:380)] as const,[x,y]=P(go),e=bez(Math.max(0.02,pullD(f)/57*0.95));
  const path=E(f,474,480,0,1)*E(f,522,534,1,0);
  el.push(<svg key="path" width={W} height={H} style={{position:'absolute',inset:0,overflow:'visible',opacity:Math.max(path,0)}}>{Array.from({length:23},(_,i)=>P(bez(0.8)(i/22))).map(([a,b],i)=><circle key={i} cx={a} cy={b} r={7} fill="#fff" opacity={0.8}/>)}</svg>,
   ...[0.07,0.045,0.02].map((d,i)=>{const u=f<474?0:bez(0.8)(clamp((f-474)/44-d)),[a,b]=P(u);return go>0.01&&go<1?<div key={'g'+i} style={{position:'absolute',left:a-w/2,top:b-w*0.31,opacity:0.12+0.08*i,rotate:`${-6+u*26}deg`}}><Tag w={w}/></div>:null}),
   <div key="tag" style={{position:'absolute',left:x-w/2,top:y-w*0.31,rotate:`${-6+go*26}deg`}}><Tag w={w} sel={E(f,376,382,0,1)*E(f,470,476,1,0)}/></div>);
  wh(f<394?'rest-keys':f<414?`ease-${fr((f-394)*0.9,44)}`:`pull-${fr(pullD(f),60)}`,374,480,V?{cy:1300,w:900}:{});
  const b=V?{x:540,y:1300,w:900}:wc,a=L(13,128,b),u=E(f,378,396,0,1,io),p0=V?{x:900,y:1800}:{x:1800,y:980};
  if(f<484)el.push(<Cursor key="cur" x={p0.x+(a.x-p0.x)*u+Math.sin(u*Math.PI)*70} y={p0.y+(a.y-p0.y)*u-pullD(f)*b.w/330} s={1.35} press={E(f,410,414,0,1)*E(f,472,476,1,0)} op={E(f,378,384,0,1)*E(f,476,482,1,0)}/>);
  el.push(words('w5',ar?['خرّجه','بالراحة.']:['Show it out.','Smoothly.'],[378,386],478,[C.text,C.amber],{mid:false,y:70}),words('w6',ar?['مع السلامة.']:['Bye.'],[490],534,[C.amber],V?{y:900,cap:200}:{cap:220}))}
 /* 5 · effects, presets, menus (540-720) */
 if(f>=540&&f<720){const k=Math.min(2,Math.floor((f-540)/60)),a=540+k*60,[n,len]=([['fx',4],['pre',5],['cmd',5]] as [string,number][])[k],T=ar?['إفكتاتك.','بريستاتك.','وقوايمك.']:['Your effects.','Your presets.','Your menus.'];
  wh(`type-${n}-${clamp(Math.floor((f-a-4)/5)+1,1,len)}`,540,719,V?{w:960,cy:k?1330:1190}:{w:880,cy:k?740:590},true);
  const size=fit(T,V?900:720,V?120:128);el.push(<div key="w7" style={{position:'absolute',...(V?{left:0,right:0,top:210,alignItems:'center'}:{top:0,bottom:0,justifyContent:'center',...(ar?{right:W-830}:{left:110}),alignItems:'flex-start',direction:ar?'rtl':'ltr'}),display:'flex',flexDirection:'column',gap:10}}>{T.map((t,i)=><div key={t} style={{height:size*1.25,display:'flex',alignItems:'center'}}><Lines lines={[t]} at={[546+i*60]} end={760} size={size} color={[i===k?C.amber:'#8d8a94']}/></div>)}</div>)}
 /* 6 · it reads Arabic (720-840) */
 const card=V?{x:40,y:760,w:1000}:{x:880,y:250,w:980};
 if(f>=720&&f<840){const glow=E(f,787,808,0,1,back),lit=1-0.62*E(f,784,790,1,0);
  el.push(<div key="art" style={{position:'absolute',left:card.x,top:card.y,borderRadius:22,overflow:'hidden',filter:`brightness(${lit})`,scale:String(1+0.025*(E(f,786,790,0,1)*E(f,790,808,1,0)))}}><Art w={card.w} blur={0} glow={glow} t={f}/></div>);
  wh(`type-ar-${f<744?clamp(Math.floor((f-736)/2)+1,1,4):clamp(Math.floor((f-750)/6)+5,4,7)}`,724,788,V?{cy:1130}:{cx:1370,cy:600});wh('done-glow',788,839,V?pill:{cx:1370,cy:850,w:840});
  el.push(words('w8',ar?['وبيفهم','عربي.']:['It even','reads Arabic.'],[724,732],860,[C.text,C.amber]))}
 /* 7 · Ctrl Enter: one adjustment layer over everything (840-960) */
 if(f>=840&&f<960){const hit=896,n=E(f,hit+2,hit+16,0,1,back),x=V?60:900,w=V?960:940,y=V?1000:470,rh=V?92:88;
  const rows:[string,string][]=[['PLAY',C.amber],['Sun',C.violet],['Block',C.coral],['Wave','#5a9fd6']];
  const row=(t:string,c:string,i:number,on:number)=><div key={t} style={{position:'absolute',left:x,top:y+i*rh,width:w,height:rh-12,borderRadius:12,background:'#1b1a20',display:'flex',alignItems:'center',gap:22,padding:'0 24px',boxSizing:'border-box',opacity:on,fontFamily:UI,fontWeight:600,fontSize:30,color:'#fff'}}><span style={{width:250,whiteSpace:'nowrap'}}>{t}</span><span style={{flex:1,height:30,borderRadius:6,background:c}}/></div>;
  el.push(<div key="rows" style={{position:'absolute',inset:0,opacity:0.25+0.75*E(f,hit,hit+8,0,1)}}>{rows.map(([t,c],i)=>row(t,c,i,1))}<div style={{position:'absolute',inset:0,translate:`0 ${-120*(1-n)}px`,opacity:clamp(n)}}>{row('Adjustment','#f6f3ee',-1,1)}</div></div>);
  wh(`type-fx-${clamp(Math.floor((f-846)/5)+1,1,4)}`,844,hit+1,V?{cy:1160}:{cy:600});wh('done-fx',hit+2,959,V?{cx:540,cy:1540,w:960}:{cx:1370,cy:930,w:840});
  if(f<930)el.push(<div key="ce" style={{position:'absolute',left:V?290:110,top:V?1690:760,display:'flex',gap:20,opacity:E(f,874,878,0,1)*E(f,916,926,1,0),translate:`0 ${E(f,874,886,40,0)}px`}}><Key t="Ctrl" w={210} h={140} fs={48} down={E(f,888,891,0,1)*E(f,904,908,1,0)}/><Key t="Enter" w={270} h={140} fs={48} down={E(f,893,896,0,1)*E(f,904,908,1,0)}/></div>);
  el.push(words('w9',ar?['مرة واحدة','على الكل.']:['Once,','over everything.'],[846,856],980,[C.text,C.amber],V?{y:190}:{}))}
 /* 8 · it knows what you picked (960-1080), one beat each */
 if(f>=960&&f<1080){const k=Math.min(3,Math.floor((f-960)/30)),a=960+k*30,t=f-a,[n]=[['text'],['shape'],['keys'],['layers']][k],deg=[13,283,13,76][k];
  wh(t<8?`rest-${n}`:n==='keys'?`ease-${fr((t-8)*1.1+6,44)}`:`aim-${n}-${fr((t-8)*0.95,23)}`,960,1079,V?{cy:1290,w:900}:{});
  el.push(<div key="pick" style={{position:'absolute',left:(V?W/2:430)-260,top:(V?690:830)-170,width:520,height:340,scale:String(E(t,0,9,0.75,1,back)*(V?0.7:0.92))}}><Pick k={k} f={t}/></div>);
  const b=V?{x:540,y:1290,w:900}:wc,p=L(deg,128,b),u=E(t,1,10,0,1,io);el.push(<Cursor key="cur2" x={b.x+(p.x-b.x)*u} y={b.y+(p.y-b.y)*u} s={1.35}/>,
   words('w10',ar?['فاهم إنت','مختار إيه.']:['It knows what','you picked.'],[964,972],1100,[C.text,C.amber],V?{y:110}:{mid:false}))}
 /* 9 · five faces (1080-1230) */
 if(f>=1080&&f<1230){const i=Math.min(4,Math.floor((f-1080)/30)),a=1080+i*30,t=f-a,nm=LOOKS[i][1],ws=V?[nm]:nm.split(' '),fs=fit(ws,V?900:780,V?230:380,900),cx=V?W/2:560,cy=V?1180:H/2,w=V?960:900;bg=[C.violet,C.coral,'#1c1238','#0f2a5c',C.ink][i];
  el.push(<div key="nm" style={{position:'absolute',...(V?{left:0,right:0,top:290,height:300,display:'flex',justifyContent:'center',alignItems:'center'}:{left:1060,top:0,bottom:0,display:'flex',alignItems:'center'})}}><div style={{fontFamily:FONT,fontWeight:900,fontSize:fs,letterSpacing:'-0.05em',lineHeight:0.95,color:i===4||i===2?C.amber:'#fff',whiteSpace:'nowrap',translate:V?`0 ${E(t,0,16,60,0)}px`:`${E(t,0,18,120,0)}px 0`}}>{ws.map(x=><div key={x}>{x}</div>)}</div></div>,
   <div key="n5" style={{position:'absolute',...(V?{left:0,right:0,top:210,textAlign:'center'}:{left:1070,top:120}),fontFamily:FONT,fontWeight:700,fontSize:V?48:44,color:'#fff',opacity:0.85,direction:'ltr'}}>{i+1} / 5</div>,
   <Wheel key="lk" n={`look-${LOOKS[i][0]}-${fr(t*1.72+4,53)}`} cx={cx} cy={cy} w={w} s={E(t,0,10,0.93,1)}/>);
  const e=1-Math.pow(1-clamp((t*1.72+4)/53),2),p=L(-60+e*200+13,126,{x:cx,y:cy,w});el.push(<Cursor key="cur3" x={p.x} y={p.y} s={1.35}/>)}
 /* 10 · free. for now. (1230-1350) */
 if(f>=1230&&f<1350){bg=C.amber;const t=ar?'مجاني.':'FREE.';el.push(<AbsoluteFill key="fr" style={{justifyContent:'center',alignItems:'center'}}><div style={{fontFamily:FONT,fontWeight:900,fontSize:fit([t],V?920:(ar?1150:1500),900,900),letterSpacing:ar?0:'-0.06em',lineHeight:ar?1.3:1,marginTop:ar?(V?-240:-230):(V?-120:-90),color:INK,direction:ar?'rtl':'ltr',scale:String(E(f,1232,1246,1.5,1)*(1+(f-1246)*0.0007)),whiteSpace:'nowrap'}}>{t}</div>
   <div style={{position:'absolute',bottom:V?460:84}}><Lines lines={[ar?'لحد دلوقتي.':'For now.']} at={[1290]} end={1400} size={V?130:124} color={[C.violet]} align="center"/></div></AbsoluteFill>)}
 /* 11 · the price is coming back (1350-1500): a step on every beat */
 if(f>=1350&&f<1500){bg=C.violet;const st=[1360,1390,1420,1450].reduce((a,x)=>a+E(f,x,x+9,0,1,back),0)/4,w=V?1180:1300,sh=Math.sin(f*0.9)*(st>0.1?1.2:0);
  el.push(<div key="tag" style={{position:'absolute',...(V?{left:W/2-w*0.42,top:H+80-st*1010}:{left:W+80-st*1010,top:H/2-w*0.31}),rotate:`${(V?-9:-7)+sh}deg`,filter:'drop-shadow(0 50px 50px rgba(20,0,60,.45))'}}><Tag w={w}/></div>,
   words('w11',ar?['السعر','راجع.']:V?['The price is','coming back.']:['The price','is coming','back.'],V||ar?[1354,1362]:[1354,1360,1366],1420,['#fff',V||ar?C.amber:'#fff',C.amber]),
   words('w12',ar?['رمشة','وتفوتك.']:V?['Blink and','you’ll miss it.']:['Blink and','you’ll','miss it.'],V||ar?[1436,1444]:[1436,1441,1446],1560,['#fff',V||ar?C.amber:'#fff',C.amber]))}
 if(f>=1500)el.push(<End key="end"/>);
 return <AbsoluteFill style={{background:bg,overflow:'hidden'}}>{el}<Lids W={W} H={H}/></AbsoluteFill>};
const End:React.FC=()=>{const f=useCurrentFrame(),{V,ar}=React.useContext(Ctx),W=V?1080:1920,H=V?1920:1080,btn=E(f,1552,1572,0,1,back);
 return <AbsoluteFill>
  <div style={{position:'absolute',left:V?W/2-620:1110,top:V?1230:H/2-580,width:V?1240:1160,translate:`${V?0:E(f,1502,1546,180,0)}px ${V?E(f,1502,1546,180,0):0}px`}}><Img src={SRC(`look-screen-${fr(10+(f-1510)*0.16,53)}`)} style={{width:'100%'}}/></div>
  <div style={{position:'absolute',...(V?{left:0,right:0,top:250,alignItems:'center'}:{left:ar?undefined:130,right:ar?W-1080:undefined,top:0,bottom:0,justifyContent:'center',alignItems:'flex-start',direction:ar?'rtl':'ltr'}),display:'flex',flexDirection:'column',gap:V?38:34}}>
   <div style={{display:'flex',alignItems:'center',gap:32,direction:'ltr'}}><div style={{scale:`1 ${E(f,1508,1524,0,1,back)*(f>=1680&&f<1692?Math.abs(Math.cos((f-1680)/12*Math.PI)):1)}`}}><Mark s={V?140:134}/></div><Lines lines={[NAME]} at={[1512]} end={9999} size={V?146:142}/></div>
   <Lines lines={ar?['After Effects','في غمضة عين.']:['After Effects,','in a blink.']} at={[1526,1534]} end={9999} size={V?(ar?82:80):(ar?78:76)} weight={600} align={V?'center':'start'} color={['#c9c5d2','#c9c5d2']}/>
   <div style={{marginTop:10,background:C.amber,color:INK,borderRadius:200,padding:V?'30px 66px':'28px 62px',fontFamily:FONT,fontWeight:800,fontSize:V?64:60,scale:String(btn*(1+0.025*Math.max(0,Math.sin((f-1572)/30*Math.PI/2))*(f>1572?1:0))),opacity:E(f,1552,1556,0,1),direction:ar?'rtl':'ltr',whiteSpace:'nowrap'}}>{ar?'حمّله مجانًا':'Get it free'}</div>
   <div style={{fontFamily:FONT,fontWeight:700,fontSize:V?48:44,color:C.amber,opacity:E(f,1566,1582,0,1),translate:`0 ${E(f,1566,1586,24,0)}px`,direction:ar?'rtl':'ltr'}}>{ar?'لفترة محدودة':'For a limited time'}</div>
   <div style={{fontFamily:FONT,fontWeight:700,fontSize:V?58:52,color:C.text,opacity:E(f,1578,1594,0,1),translate:`0 ${E(f,1578,1598,24,0)}px`,direction:'ltr'}}>moemotion.com</div>
   <div style={{fontFamily:FONT,fontWeight:400,fontSize:V?36:32,color:'#a5a1b0',opacity:E(f,1590,1606,0,1),direction:ar?'rtl':'ltr'}}>{ar?'After Effects 2025 والأحدث · Windows':'After Effects 2025 and later · Windows'}</div>
  </div></AbsoluteFill>};
const Root:React.FC=()=><>{[['EN',false],['AR',true]].flatMap(([l,ar])=>[['16x9',false],['9x16',true]].map(([n,V])=>{const v=V as boolean;return <Composition key={`${l}${n}`} id={`B-${l}-${n}`} component={()=><Ctx.Provider value={{V:v,ar:ar as boolean}}><Film/></Ctx.Provider>} durationInFrames={1800} fps={60} width={v?1080:1920} height={v?1920:1080}/>}))}</>;
registerRoot(Root);
