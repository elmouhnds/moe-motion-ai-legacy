import React from 'react';
import {AbsoluteFill,Composition,Img,Sequence,continueRender,delayRender,interpolate,registerRoot,spring,staticFile,useCurrentFrame} from 'remotion';
import D from './psst.json';
import {Mark} from './kit';
type L='ar'|'en';const FPS=24;const TOTAL=D.shots.reduce((a,s)=>a+(s[1] as number),0);
const REN:Record<string,number>={s1:132,s2:132,s3:120,s4:112,s5:116,s6:120};
const h=delayRender('fonts');Promise.all([['Lal','f/lalezar.ttf'],['AlexA','f/alexandria-arabic-wght-normal.woff2'],['AlexL','f/alexandria-latin-wght-normal.woff2']].map(([n,u])=>new FontFace(n,`url(${staticFile(u)})`,{weight:'100 900'}).load().then(f=>{(document.fonts as any).add(f)}))).then(()=>continueRender(h));
const pad=(n:number,k:number)=>String(n).padStart(k,'0');const cl={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const pop=(f:number,a:number,d=13)=>f<a?0:spring({frame:f-a,fps:FPS,config:{damping:d,stiffness:210,mass:.6}});
const W=(n:string)=>staticFile(`w/${n}.png`);
const Bubble:React.FC<{t:string;x:number;y:number;tail:string;a:number;b:number;lang:L;who:string}>=({t,x,y,tail,a,b,lang,who})=>{
  const f=useCurrentFrame();if(f<a||f>b+3)return null;
  const s=pop(f,a,11)*interpolate(f,[b,b+3],[1,0],cl),cop=who==='cop',bg=cop?'#ffb829':'#fff';
  const o:{[k:string]:string}={left:'0% 60%',up:'45% 0%',down:'25% 100%',downr:'70% 100%',downl:'10% 100%'};
  const T:{[k:string]:React.CSSProperties}={left:{left:-34,top:'52%',rotate:'90deg'},up:{left:'44%',top:-44,rotate:'180deg'},down:{left:'22%',bottom:-44},downr:{right:'24%',bottom:-44},downl:{left:'10%',bottom:-44,rotate:'14deg'}};
  const sh=cop?Math.sin(f*3)*2:0;
  return <div style={{position:'absolute',left:x,top:y,translate:`calc(-50% + ${sh}px) -50%`,scale:String(s),rotate:`${(1-s)*-8-1.2}deg`,transformOrigin:o[tail]}}>
    <div style={{position:'relative',background:bg,border:'9px solid #0c0b10',borderRadius:46,padding:lang==='ar'?'20px 44px 12px':'20px 44px 14px',font:`400 ${who==='dealer'&&t.length<12?84:68}px/1.22 Lal`,color:'#0c0b10',direction:lang==='ar'?'rtl':'ltr',textAlign:'center',width:'max-content',maxWidth:who==='dealer'&&tail==='up'?860:640,textWrap:'balance' as any}}>{t}
      <svg width={64} height={52} viewBox="0 0 64 52" style={{position:'absolute',...T[tail]}}><path d="M6 0 L24 46 L52 0" fill={bg} stroke="#0c0b10" strokeWidth={9} strokeLinejoin="round"/><rect x={0} y={-6} width={64} height={7} fill={bg}/></svg></div></div>};
const Card:React.FC<{cx:number;top:number;w:number;a:number;b:number;img:(f:number)=>string;children?:React.ReactNode}>=({cx,top,w,a,b,img,children})=>{
  const f=useCurrentFrame();if(f<a||f>b+4)return null;const s=pop(f,a,15),o=interpolate(f,[b,b+4],[1,0],cl);
  return <div style={{position:'absolute',left:cx-w/2,top,width:w,height:w*1376/1320,opacity:o,scale:String(.6+.4*s-(1-o)*.12),transformOrigin:'50% 40%',filter:'drop-shadow(0 0 70px rgba(122,69,255,.6)) drop-shadow(0 20px 40px rgba(0,0,0,.6))'}}><Img src={W(img(f))} style={{width:w,position:'absolute'}}/>{children}</div>};
const Shot:React.FC<{n:string}>=({n})=>{const f=useCurrentFrame();const k=Math.min(f,REN[n]-1);
  let dy=0;if(n==='s5'&&f>24&&f<60)dy=9*Math.abs(Math.cos(f*.52))**6;
  return <Img src={staticFile(`p/${n}_${pad(k,4)}.jpg`)} style={{width:1080,height:1920,position:'absolute',top:dy,scale:'1.012'}}/>};
const Ui:React.FC<{n:string}>=({n})=>{
  const f=useCurrentFrame();
  if(n==='s2')return <Card cx={700} top={70} w={680} a={38} b={86} img={f=>`pull-${pad(Math.round(interpolate(f,[46,74],[0,46],{...cl,easing:t=>1-(1-t)**2.2})),3)}`}/>;
  if(n==='s3')return <><Card cx={600} top={180} w={860} a={14} b={64} img={f=>`type-ar-${f<26?Math.min(4,1+Math.max(0,Math.floor((f-19)/1.6))):f<34?4:f<40?5:f<46?6:7}`}/><Card cx={600} top={-120} w={860} a={76} b={118} img={()=>'done-ar'}/></>;
  if(n==='s4')return <><Card cx={690} top={50} w={660} a={12} b={58} img={f=>`type-fx-${Math.min(4,1+Math.max(0,Math.floor((f-18)/3)))}`}><div style={{position:'absolute',left:'37.8%',top:'85.2%',width:'55%',height:'7.2%',border:`6px solid #ffb829`,borderRadius:18,opacity:f>=44?1:0,scale:String(1+.25*(1-pop(f,44,12))-(f>=56&&f<59?.06:0))}}/></Card><Card cx={620} top={-130} w={860} a={68} b={110} img={()=>'done-fx'}/></>;
  return null};
const End:React.FC<{lang:L}>=({lang})=>{const f=useCurrentFrame();const E=D.end,t=(E as any)[lang],a=E.at;if(f<a)return null;const q=(d:number)=>pop(f,a+d,15);
  const ar=lang==='ar',bt=1+.035*Math.max(0,Math.sin((f-a-30)*.26))*(f>a+30?1:0);
  const row=(d:number,c:React.ReactNode)=><div style={{opacity:Math.min(1,q(d)*1.4),translate:`0 ${(1-q(d))*70}px`}}>{c}</div>;
  return <><AbsoluteFill style={{background:'linear-gradient(180deg,rgba(9,6,16,0) 48%,rgba(9,6,16,.9) 60%,#090610 71%)',opacity:interpolate(f,[a,a+8],[0,1],cl)}}/>
  <div style={{position:'absolute',left:0,right:0,top:1090,display:'grid',justifyItems:'center',rowGap:20,color:'#fff',fontFamily:'AlexL,AlexA'}}>
    {row(0,<div style={{display:'flex',alignItems:'center',gap:22,direction:'ltr'}}><Mark s={92}/><span style={{font:'800 96px/1 AlexL',letterSpacing:-3}}>MOE Psst</span></div>)}
    {row(3,<div style={{direction:ar?'rtl':'ltr',font:'600 44px/1.3 AlexL,AlexA'}}>{t.l}</div>)}
    {row(7,<div style={{marginTop:12,scale:String(bt),background:'#ffb829',color:'#0c0b10',border:'8px solid #0c0b10',outline:'5px solid #ffb829',borderRadius:60,padding:ar?'16px 66px 6px':'16px 66px 10px',font:'400 82px/1.2 Lal',direction:ar?'rtl':'ltr'}}>{t.b}</div>)}
    {row(10,<div style={{font:'700 42px/1.3 AlexL,AlexA',color:'#ff7fa8',direction:ar?'rtl':'ltr'}}>{t.t}</div>)}
    {row(13,<div style={{font:'800 50px/1.2 AlexL'}}>moemotion.com</div>)}
    {row(15,<div style={{font:'500 27px/1.3 AlexL,AlexA',opacity:.62,direction:ar?'rtl':'ltr'}}>{t.v}</div>)}
  </div></>};
const Film:React.FC<{lang:L}>=({lang})=>{let at=0;return <AbsoluteFill style={{background:'#07050c'}}>{D.shots.map(([n,d])=>{const s=at;at+=d as number;return <Sequence key={n as string} from={s} durationInFrames={d as number}><Shot n={n as string}/>{n==='s3'?<Glow/>:null}<Ui n={n as string}/>{D.lines.filter(l=>l.s===n).map(l=><Bubble key={l.a} t={(l as any)[lang]} x={l.x} y={l.y} tail={l.tail} a={l.a} b={l.b} who={l.who} lang={lang}/>)}{n==='s6'?<End lang={lang}/>:null}</Sequence>})}
  <AbsoluteFill style={{background:'radial-gradient(120% 78% at 50% 48%,transparent 55%,rgba(4,2,8,.5) 100%)'}}/></AbsoluteFill>};
const Glow:React.FC=()=>{const f=useCurrentFrame();const o=f<70?0:[1,0,0,.3,0][f-70]??1;return <div style={{position:'absolute',left:790-560,top:1450-560,width:1120,height:1120,borderRadius:'50%',background:'radial-gradient(circle,rgba(255,190,70,.5),rgba(255,140,30,.18) 40%,transparent 68%)',mixBlendMode:'screen',opacity:o*(.9+.1*Math.sin(f*.5))}}/>};
registerRoot(()=><>{(['ar','en'] as L[]).map(l=><Composition key={l} id={`P-${l.toUpperCase()}`} component={Film as any} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{lang:l}}/>)}</>);
