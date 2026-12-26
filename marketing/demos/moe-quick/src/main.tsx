import React from 'react';
import {AbsoluteFill,Composition,Img,registerRoot,staticFile,useCurrentFrame} from 'remotion';
import {C,Ctx,Cursor,E,FONT,Key,Lines,Mark,UI,useFonts,back,clamp,inn,io,out,fit} from './kit';
import {Hook} from './hook';
import {Art,Curve,EaseArt,Win} from './ae';
import pullV from '../public/w/pull.json';
const pad=(n:number)=>String(n).padStart(3,'0'),fr=(a:number,n:number)=>pad(Math.max(0,Math.min(n,Math.floor(a))));
const SRC=(n:string)=>staticFile(`w/${n}.png`);
/** The wheel is one picture of the real window, 330 x 344 with its middle at 165,172. */
const Wheel:React.FC<{n:string;cx:number;cy:number;w:number;s?:number;op?:number;rot?:number}>=({n,cx,cy,w,s=1,op=1,rot=0})=>op<=0.01||s<=0.01?null:<Img src={SRC(n)} style={{position:'absolute',left:cx-w/2,top:cy-w*172/330,width:w,height:w*344/330,scale:String(s),opacity:op,rotate:`${rot}deg`,filter:'drop-shadow(0 40px 60px rgba(0,0,0,.55))'}}/>;
const LOOKS=[['screen','Live screen'],['fan','Fan'],['light','Lamp'],['playhead','Timeline'],['halo','Halo']];
const TYPE=(f:number,a:number,step=6)=>clamp(Math.floor((f-a)/step)+1,0,7);
const Film:React.FC=()=>{const f=useCurrentFrame(),{V,ar}=React.useContext(Ctx);const ready=useFonts();if(!ready)return null;const W=V?1080:1920,H=V?1920:1080;
 /* ---- where things stand ---- */
 const hx=V?70:110,hy=V?190:0;
 const wc=V?{x:540,y:1180,w:930}:{x:1330,y:548,w:860};
 const win=V?{x:-60,y:560,w:1200,h:1160,cw:1080}:{x:760,y:96,w:1300,h:1100,cw:1140};
 const head=(lines:string[],at:number[],end:number,color?:string[],size=fit(lines,V?940:610,V?(ar&&lines.length>1?132:170):168))=><div style={{position:'absolute',left:V||!ar?hx:undefined,right:V||!ar?undefined:W-win.x+50,top:V?hy:0,height:V?undefined:H,display:'flex',alignItems:'center',...(V?{left:0,right:0,justifyContent:'center'}:{})}}><Lines lines={lines} at={at} end={end} size={size} color={color} align={V?'center':'start'}/></div>;
 const el:React.ReactNode[]=[];
 /* ---- 2 · one shortcut (240-360) ---- */
 if(f>=236&&f<372){const K=V?{w:270,h:200,fs:58,g:26}:{w:330,h:230,fs:72,g:34},ks=[['Ctrl',K.w],['Shift',K.w],['Space',K.w*1.5]] as [string,number][];const tot=ks.reduce((a,k)=>a+k[1],0)+K.g*2;let x=W/2-tot/2;const y=H/2-K.h/2;
  ks.forEach(([t,w],i)=>{const a=240+i*8,hit=[252,264,276][i],d=E(f,hit,hit+4,0,1)*E(f,300,306,1,0);el.push(<div key={t} style={{position:'absolute',left:x,top:y+E(f,a,a+18,H*0.35,0)+E(f,299,316,0,H*0.62,inn),opacity:E(f,a,a+4,0,1)}}><Key t={t} w={w} h={K.h} down={d} fs={K.fs}/></div>);x+=w+K.g});
  }
 /* ---- 3 / 4 · the After Effects window ---- */
 const winIn=E(f,338,372,1,0),winOut=E(f,948,968,0,1,inn);
 if(f>=338&&f<970){const ease=f>=664;const flip=E(f,656,664,0,1,inn)-E(f,664,684,0,1);
  const blur=E(f,481,497,0,1,back)*46-E(f,528,540,0,1,io)*46,glow=E(f,601,622,0,1,back);
  const inf=f<756?0:f<846?Number(String(pullV[clamp(Math.round(pullD(f)),0,60)]).replace(/\D/g,''))/100||pullD(f)/6*0.38:pullV[47]?parseInt(pullV[47] as string)/100:0.8;
  const loop=f<846?((f-664)%72)/60:((f-850)%50)/42,p=clamp(loop);
  const kick=1+0.02*(E(f,480,484,0,1)*E(f,484,504,1,0))+0.02*(E(f,600,604,0,1)*E(f,604,624,1,0));
  const lit=f<664?Math.max(0,1-(E(f,378,388,0,1)*E(f,478,484,1,0)+E(f,542,550,0,1)*E(f,598,604,1,0))*0.5):1-0.55*(E(f,684,696,0,1)*E(f,846,856,1,0));
  el.push(<div key="win" style={{position:'absolute',left:win.x,top:win.y+winIn*H*0.9+winOut*H,scale:String(kick*(1-Math.abs(flip)*0.04)),filter:`brightness(${lit*(1-Math.abs(flip))})`,transformOrigin:'50% 40%'}}>
   <Win w={win.w} h={win.h} cw={win.cw} mode={ease?'ease':'layers'} sel fx={!ease&&((f>=482&&f<528)||f>=602)?(f>=602?'Glow':'Gaussian Blur'):undefined} eased={f>=846} ph={ease?p:0.12+((f-338)%600)/900} art={ease?<EaseArt w={win.cw} p={p} inf={inf}/>:<Art w={win.cw} blur={Math.max(0,blur)} glow={glow} t={f}/>}/></div>);
  if(ease&&f>=690&&f<962){const cw=V?460:560,ch=V?250:380;el.push(<div key="curve" style={{position:'absolute',left:V?W/2-cw/2:hx-20,top:V?(f<856?400:1330):H/2+40,opacity:E(f,694,706,0,1)*(V?E(f,850,856,1,0):1)*E(f,944,956,1,0),translate:`0 ${E(f,694,714,50,0)}px`}}><Curve w={cw} h={ch} inf={inf} p={p}/></div>)}
 }
 /* ---- 5 · it knows what you picked: the thing in the hand ---- */
 const sel=f>=960&&f<1204?Math.min(3,Math.floor((f-960)/60)):-1;
 if(sel>=0){const a=960+sel*60,s=E(f,a,a+12,0.7,1,back)*E(f,a+54,a+60,1,sel===3?0.5:0.8,inn),o=E(f,a,a+4,0,1)*E(f,a+55,a+60,1,0),z=V?0.62:1;
  el.push(<div key="pick" style={{position:'absolute',left:(V?W/2:430)-260,top:(V?618:790)-170,width:520,height:340,scale:String(s*z),opacity:o}}><Pick k={sel} f={f-a}/></div>)}
 /* ---- 6 · five looks ---- */
 if(f>=1200&&f<1356){const i=Math.min(4,Math.floor((f-1200)/30)),a=1200+i*30,t=f-a,nm=LOOKS[i][1];
  const words=V?[nm]:nm.split(' '),fs=fit(words,V?900:780,V?250:400,900),cx=V?W/2:560,cy=V?1120:H/2,w=V?960:900;
  el.push(<div key="nm" style={{position:'absolute',...(V?{left:0,right:0,top:210,height:330,display:'flex',justifyContent:'center',alignItems:'center'}:{left:1060,top:0,bottom:0,display:'flex',alignItems:'center'}),opacity:E(f,1344,1354,1,0)}}><div style={{fontFamily:FONT,fontWeight:900,fontSize:fs,letterSpacing:'-0.05em',lineHeight:0.95,color:i%2?C.amber:C.violet,whiteSpace:'nowrap',translate:V?`0 ${E(t,0,16,60,0)}px`:`${E(t,0,18,120,0)}px 0`}}>{words.map(x=><div key={x}>{x}</div>)}</div></div>);
  el.push(<Wheel key="lk" n={`look-${LOOKS[i][0]}-${fr(t*1.72+4,53)}`} cx={cx} cy={cy} w={w} s={E(t,0,10,0.93,1)*E(f,1346,1356,1,0.6,inn)} op={E(f,1346,1356,1,0,inn)}/>)}
 if(f>=1350&&f<1446){const P=V?[[285,760],[795,760],[540,1110],[285,1460],[795,1460]]:[[240,680],[600,680],[960,680],[1320,680],[1680,680]],w=V?428:372,LP=V?(ar?['خمسة أشكال.','اختار شكلك.']:['Five looks.','Pick yours.']):(ar?['خمسة أشكال. اختار شكلك.']:['Five looks. Pick yours.']);
  LOOKS.forEach(([id],i)=>{const a=1352+i*4;el.push(<Wheel key={id} n={`look-${id}-${fr(12+(f-1352)*0.42+i*5,53)}`} cx={P[i][0]} cy={P[i][1]+E(f,a,a+22,160,0)} w={w} s={E(f,a,a+18,0.7,1,back)*E(f,1430,1442,1,0.9,inn)} op={E(f,a,a+5,0,1)}/>)});
  el.push(<AbsoluteFill key="pk" style={{alignItems:'center',paddingTop:V?200:170}}><Lines lines={LP} at={[1356,1364]} end={1428} size={fit(LP,V?940:1500,V?140:136)} align="center" color={V?[C.text,C.amber]:[C.text]}/></AbsoluteFill>)}
 /* ---- the wheel, one continuous hand ---- */
 const wh=(n:string,a:number,b:number,o:Partial<{cx:number;cy:number;w:number}>={},pop=true,swap=false,stay=false)=>{if(f<a||f>=b)return;const s=(swap?E(f,a,a+12,0.955,1,back):pop?E(f,a,a+12,0.72,1,back):1)*(stay?1:E(f,b-6,b,1,0.86,inn)),op=(pop&&!swap?E(f,a,a+3,0,1):1)*(stay?1:E(f,b-6,b,1,0));el.push(<Wheel key={'w'+a} n={n} cx={o.cx??wc.x} cy={o.cy??wc.y} w={o.w??wc.w} s={s} op={op}/>)};
 const mv=E(f,342,374,0,1,io),c0={cx:W/2+(wc.x-W/2)*mv,cy:(V?1000:H/2)+(wc.y-(V?1000:H/2))*mv,w:(V?980:940)+(wc.w-(V?980:940))*mv};
 if(f>=300&&f<322)el.push(<div key="ring" style={{position:'absolute',left:W/2-450,top:(V?1000:H/2)-450,width:900,height:900,borderRadius:'50%',border:`${E(f,300,322,40,0)}px solid ${C.violet}`,scale:String(E(f,300,322,0.8,1.75)),boxSizing:'border-box'}}/>);
 if(f>=300&&f<390)wh('rest-layers',300,396,c0);
 if(f>=390&&f<482)wh(`type-blur-${Math.max(1,TYPE(f,390))}`,390,484,{},false);
 if(f>=546&&f<603)wh(f<556?'rest-layers':`type-${ar?'ar':'glow'}-${Math.max(1,TYPE(f,556))}`,546,603);
 const pill=V?{cx:540,cy:1290,w:1000}:{cx:1330,cy:842,w:880};
 wh('done-blur',483,528,pill);wh('done-glow',603,660,pill);
 const L=(d:number,r:number,b=wc)=>({x:b.x+Math.sin(d*Math.PI/180)*r*b.w/330,y:b.y-Math.cos(d*Math.PI/180)*r*b.w/330});
 if(f>=684&&f<852){const d=pullD(f);wh(f<708?'rest-keys':f<756?`ease-${fr((f-708)/2,44)}`:`pull-${fr(d,60)}`,684,852)}
 if(sel>=0){const [k,deg]=[['text',0],['shape',270],['keys',0],['layers',90]][sel] as [string,number],a=960+sel*60,t=f-a;wh(t<20||f>=1194?`rest-${k}`:k==='keys'?`ease-${fr((t-20)/1.6+6,44)}`:`aim-${k}-${fr((t-20)/1.8,23)}`,a,a+60,{},true,sel>0,sel<3)}
 /* ---- words ---- */
 const S1=V?(ar?['اختصار واحد.']:['One shortcut.']):(ar?['اختصار','واحد.']:['One','shortcut.']);
 el.push(<div key="h1" style={{position:'absolute',...(V?{top:290,left:0,right:0,justifyContent:'center'}:{top:0,bottom:0,alignItems:'center',...(ar?{right:W-462}:{left:80})}),display:'flex'}}><Lines lines={S1} at={V?[304]:[304,310]} end={V?350:356} size={fit(S1,V?860:365,V?150:120)} align={V?'center':'start'} color={V?[C.text]:[C.text,C.amber]}/></div>);
 el.push(<React.Fragment key="h2">
  {head(ar?['اكتبها.']:['Type it.'],[380],470)}
  {head(ar?['خلصت.']:['Done.'],[482],530,[C.amber])}
  {head(ar?['وبالعربي','كمان.']:V?['Name. Number.','Enter.']:['Name.','Number.','Enter.'],ar?[548,560]:V?[556,600]:[556,580,600],652,ar||V?[C.text,C.amber]:[C.text,C.text,C.amber])}
 </React.Fragment>);
 const hh=(lines:string[],at:number[],end:number,color:string[])=><div key={lines[0]} style={{position:'absolute',top:V?170:150,...(V?{left:0,right:0,display:'flex',justifyContent:'center'}:ar?{right:W-win.x+50}:{left:hx})}}><Lines lines={lines} at={at} end={end} size={V?fit(lines,940,ar?108:122):fit(lines,610,150)} color={color} align={V?'center':'start'}/></div>;
 el.push(hh(ar?['أو اسحب بس.']:V?['Or just pull.']:['Or just','pull.'],V||ar?[670]:[670,678],846,V||ar?[C.text]:[C.text,C.amber]));
 el.push(hh(ar?['من غير','Graph Editor.']:['No Graph','Editor.'],[858,866],944,[C.text,C.amber]));
 el.push(hh(ar?['فاهم إنت','مختار إيه.']:V?['It knows what','you picked.']:['It knows','what you','picked.'],[962,972,982],1190,V||ar?[C.text,C.amber]:[C.text,C.text,C.amber]));
 /* ---- the hand ---- */
 if(f>=684&&f<852){const p0=V?{x:900,y:1700}:{x:1800,y:980},a=L(13,128),u=E(f,686,708,0,1,io),d=pullD(f);const x=p0.x+(a.x-p0.x)*u+Math.sin(u*Math.PI)*70,y=p0.y+(a.y-p0.y)*u-d*wc.w/330;el.push(<Cursor key="cur" x={x} y={y} s={1.35} press={E(f,752,756,0,1)*E(f,846,850,1,0)} op={E(f,684,690,0,1)*E(f,848,852,1,0)}/>)}
 if(sel>=0){const degs=[13,283,13,76],a=960+sel*60,t=f-a,p=L(degs[sel],128),q=L(0,0);const u=E(t,6,20,0,1,io);el.push(<Cursor key="cur2" x={q.x+(p.x-q.x)*u} y={q.y+(p.y-q.y)*u} s={1.35} op={E(t,2,6,0,1)*E(t,53,58,1,0)}/>)}
 if(f>=1200&&f<1350){const t=(f-1200)%30,b={x:V?W/2:560,y:V?1120:H/2,w:V?960:900},i=clamp((t*1.72+4)/53),e=1-Math.pow(1-i,2),p=L(-60+e*200+13,126,b);el.push(<Cursor key="cur3" x={p.x} y={p.y} s={1.35}/>)}
 /* one Ctrl Z */
 if(f>=516&&f<546){const z=V?1:1;el.push(<div key="z" style={{position:'absolute',left:pill.cx-190*z,top:(V?1470:930)-0,display:'flex',gap:16,opacity:E(f,516,519,0,1)*E(f,538,545,1,0),translate:`0 ${E(f,516,526,40,0)}px`}}><Key t="Ctrl" w={180} h={120} fs={42} down={E(f,524,527,0,1)*E(f,534,538,1,0)}/><Key t="Z" w={130} h={120} fs={42} down={E(f,527,529,0,1)*E(f,534,538,1,0)}/></div>)}
 return <AbsoluteFill style={{background:C.ink,overflow:'hidden'}}>{el}<Hook/>{f>=1436&&<End/>}</AbsoluteFill>};
/** 0 → 47 of the wheel's own pixels: a hand that pulls, passes the number and comes back to it. */
const pullD=(f:number)=>f<756?0:Math.max(0,E(f,756,806,0,57,io)-E(f,806,832,0,10,io));
/* What is selected, big: text, a shape, two keyframes, four layers */
const Pick:React.FC<{k:number;f:number}>=({k,f})=>{const S=(x:number,y:number)=><rect key={x+'-'+y} x={x-9} y={y-9} width={18} height={18} fill="#fff" stroke={C.ae} strokeWidth={4}/>;
 const box=(x:number,y:number,w:number,h:number)=><g><rect x={x} y={y} width={w} height={h} fill="none" stroke={C.ae} strokeWidth={4}/>{[0,0.5,1].flatMap(a=>[0,0.5,1].filter(b=>a!==0.5||b!==0.5).map(b=>S(x+w*a,y+h*b)))}</g>;
 return <svg width={520} height={340} viewBox="0 0 520 340" style={{overflow:'visible'}}>
  {k===0&&<g><text x={260} y={238} textAnchor="middle" fontFamily="Alex" fontWeight={900} fontSize={210} letterSpacing="-10" fill="#fff">Title</text>{box(18,54,484,222)}</g>}
  {k===1&&<g><path d={Array.from({length:10},(_,i)=>{const r=i%2?72:160,a=i*Math.PI/5-Math.PI/2+f*0.004;return `${i?'L':'M'}${260+Math.cos(a)*r} ${178+Math.sin(a)*r}`}).join('')+'Z'} fill={C.amber}/>{box(100,16,320,300)}</g>}
  {k===2&&<g><path d="M60 170H460" stroke="#4a4754" strokeWidth={10}/>{[100,420].map(x=><rect key={x} x={x-52} y={118} width={104} height={104} transform={`rotate(45 ${x} 170)`} fill={C.violet} stroke="#fff" strokeWidth={8}/>)}</g>}
  {k===3&&[C.amber,C.violet,C.coral,'#5a9fd6'].map((c,i)=><g key={c}><rect x={20+i*34} y={18+i*80} width={440-i*34} height={62} rx={10} fill={c}/><rect x={20+i*34} y={18+i*80} width={440-i*34} height={62} rx={10} fill="none" stroke="#fff" strokeWidth={5} opacity={E(f,4+i*4,8+i*4,0,1)}/></g>)}
 </svg>};
const End:React.FC=()=>{const f=useCurrentFrame(),{V,ar}=React.useContext(Ctx),W=V?1080:1920,H=V?1920:1080;const R=Math.hypot(W,H)/2+60;
 const a=E(f,1436,1452,0,R,io),b=E(f,1552,1574,0,R,io);
 const free=ar?'مجاني.':'FREE.';
 const s=E(f,1446,1464,1.7,1),btn=E(f,1602,1622,0,1,back);
 return <AbsoluteFill>
  <AbsoluteFill style={{background:C.amber,clipPath:`circle(${a}px at 50% 50%)`,justifyContent:'center',alignItems:'center'}}>
   <div style={{fontFamily:FONT,fontWeight:900,fontSize:fit([free],V?900:(ar?1250:1560),900,900),letterSpacing:ar?0:'-0.06em',lineHeight:ar?1.3:1,marginTop:ar?(V?-160:-150):0,color:'#17110a',direction:ar?'rtl':'ltr',scale:String(s*(1+(f-1464)*0.0006)),opacity:E(f,1445,1450,0,1),whiteSpace:'nowrap'}}>{free}</div>
   <div style={{position:'absolute',bottom:V?430:96}}><Lines lines={[ar?'MOE Quick مجاني دلوقتي':'MOE Quick is free right now']} at={[1472]} end={1700} size={V?(ar?66:62):(ar?66:64)} weight={700} color={['#17110a']} align="center"/></div>
  </AbsoluteFill>
  {f>=1552&&<AbsoluteFill style={{background:C.ink,clipPath:`circle(${b}px at 50% 50%)`}}>
   <div style={{position:'absolute',left:V?W/2-600:1130,top:V?1180:H/2-560,width:V?1200:1120,opacity:0.9,translate:`${V?0:E(f,1556,1600,160,0)}px ${V?E(f,1556,1600,160,0):0}px`,rotate:`${E(f,1556,1800,V?0:0,0)}deg`}}><Img src={SRC(`look-screen-${fr(10+(f-1560)*0.18,53)}`)} style={{width:'100%'}}/></div>
   <div style={{position:'absolute',...(V?{left:0,right:0,top:330,alignItems:'center'}:{left:ar?undefined:130,right:ar?W-1090:undefined,top:0,bottom:0,justifyContent:'center',alignItems:'flex-start',direction:ar?'rtl':'ltr'}),display:'flex',flexDirection:'column',gap:V?40:36}}>
    <div style={{display:'flex',alignItems:'center',gap:V?34:34,direction:'ltr'}}><div style={{scale:String(E(f,1566,1586,0,1,back)),rotate:`${E(f,1566,1590,-40,0)}deg`}}><Mark s={V?130:130}/></div><Lines lines={['MOE Quick']} at={[1570]} end={9999} size={V?138:138}/></div>
    <Lines lines={ar?['After Effects','تحت إيدك.']:['After Effects,','under your hand.']} at={[1582,1590]} end={9999} size={V?(ar?76:72):(ar?72:70)} weight={600} align={V?'center':'start'} color={['#c9c5d2','#c9c5d2']}/>
    <div style={{marginTop:14,background:C.amber,color:'#17110a',borderRadius:200,padding:V?'30px 66px':'28px 62px',fontFamily:FONT,fontWeight:800,fontSize:V?62:58,scale:String(btn*(1+0.025*Math.max(0,Math.sin((f-1622)/30*Math.PI/2))*(f>1622?1:0))),opacity:E(f,1602,1606,0,1),direction:ar?'rtl':'ltr',whiteSpace:'nowrap'}}>{ar?'حمّله مجانًا':'Download free'}</div>
    <div style={{fontFamily:FONT,fontWeight:700,fontSize:V?56:50,color:C.text,opacity:E(f,1622,1640,0,1),translate:`0 ${E(f,1622,1644,24,0)}px`,direction:'ltr'}}>moemotion.com</div>
    <div style={{fontFamily:FONT,fontWeight:400,fontSize:V?36:32,color:'#a5a1b0',opacity:E(f,1636,1654,0,1),direction:ar?'rtl':'ltr'}}>{ar?'After Effects 2025 والأحدث · Windows':'After Effects 2025 and later · Windows'}</div>
   </div></AbsoluteFill>}
 </AbsoluteFill>};
const Root:React.FC=()=><>{[['EN',false],['AR',true]].flatMap(([l,ar])=>[['16x9',false],['9x16',true]].map(([n,V])=>{const v=V as boolean;return <Composition key={`${l}${n}`} id={`${l}-${n}`} component={()=><Ctx.Provider value={{V:v,ar:ar as boolean}}><Film/></Ctx.Provider>} durationInFrames={1800} fps={60} width={v?1080:1920} height={v?1920:1080}/>}))}</>;
registerRoot(Root);
