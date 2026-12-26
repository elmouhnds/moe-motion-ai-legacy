import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C,E,FONT,UI,io} from './kit';
const LAB=['#e0b03a','#8a6bd8','#d65a4a','#5a9fd6'];
/** The artwork in the comp: four layers. blur / glow are the two effects the wheel puts on all four. */
export const Art:React.FC<{w:number;blur:number;glow:number;t:number}>=({w,blur,glow,t})=>{const k=w/1920,fl=(c:string)=>`blur(${blur*k}px) ${glow>0.01?`brightness(${1+glow*0.1}) drop-shadow(0 0 ${34*glow*k}px ${c}) drop-shadow(0 0 ${90*glow*k}px ${c})`:''}`;
 const s=(n:number)=>Math.sin(t/60*n);
 return <div style={{width:w,height:w*9/16,position:'relative',overflow:'hidden',background:'#15102b'}}><div style={{position:'absolute',left:0,top:0,width:1920,height:1080,scale:String(k),transformOrigin:'0 0'}}>
  <div style={{position:'absolute',left:1010,top:-120+s(0.9)*26,width:860,height:860,borderRadius:'50%',background:C.amber,filter:fl(C.amber)}}/>
  <div style={{position:'absolute',left:-60+s(0.7)*24,top:560,width:760,height:760,borderRadius:'50% 50% 0 0',background:C.coral,filter:fl(C.coral)}}/>
  <div style={{position:'absolute',left:620,top:520,width:520,height:520,rotate:`${18+s(0.6)*8}deg`,background:C.violet,filter:fl(C.violet)}}/>
  <div style={{position:'absolute',left:110,top:150+s(1.1)*8,fontFamily:FONT,fontWeight:900,fontSize:430,lineHeight:1,letterSpacing:'-0.05em',color:'#fff',filter:fl('#fff')}}>PLAY</div>
 </div></div>};
/** What Easy Ease does to a move: the ball on its path, with After Effects' own dots, one per frame. inf 0 = linear. */
export const bez=(x:number)=>(t:number)=>{ // cubic-bezier(x,0,1-x,1)
 if(t<=0)return 0;if(t>=1)return 1;let a=0,b=1;for(let i=0;i<30;i++){const m=(a+b)/2,q=3*(1-m)*(1-m)*m*x+3*(1-m)*m*m*(1-x)+m*m*m;if(q<t)a=m;else b=m}const m=(a+b)/2;return 3*(1-m)*m*m+m*m*m};
export const EaseArt:React.FC<{w:number;p:number;inf:number}>=({w,p,inf})=>{const k=w/1920,e=inf>0.01?bez(inf):(t:number)=>t,P=(u:number)=>[230+1460*u,760-Math.sin(u*Math.PI)*470] as const;
 const [x,y]=P(e(p));return <div style={{width:w,height:w*9/16,overflow:'hidden',background:'#15102b'}}><svg width={w} height={w*9/16} viewBox="0 0 1920 1080">
  <path d={Array.from({length:61},(_,i)=>P(i/60)).map(([a,b],i)=>`${i?'L':'M'}${a} ${b}`).join('')} fill="none" stroke="#6b5fa8" strokeWidth={3}/>
  {Array.from({length:31},(_,i)=>P(e(i/30))).map(([a,b],i)=><circle key={i} cx={a} cy={b} r={8} fill="#fff" opacity={0.85}/>)}
  {[0,1].map(u=>{const [a,b]=P(u);return <rect key={u} x={a-17} y={b-17} width={34} height={34} transform={`rotate(45 ${a} ${b})`} fill="#15102b" stroke="#fff" strokeWidth={6}/>})}
  {[0.09,0.065,0.04,0.02].map((d,i)=>{const [a,b]=P(e(Math.max(0,p-d)));return <circle key={d} cx={a} cy={b} r={92} fill={C.amber} opacity={0.08+i*0.07}/>})}
  <circle cx={x} cy={y} r={96} fill={C.amber}/></svg></div>};
export const Win:React.FC<{w:number;h:number;mode:'layers'|'ease';art:React.ReactNode;cw:number;sel:boolean;fx?:string;eased?:boolean;ph:number}>=({w,h,mode,art,cw,sel,fx,eased,ph})=>{
 const tab=(t:string)=><div style={{height:46,background:'#262628',display:'flex',alignItems:'center',padding:'0 20px',fontFamily:UI,fontSize:19,color:'#bdbdbd',gap:14}}><span style={{width:12,height:12,background:C.ae,borderRadius:2}}/>{t}</div>;
 const top=cw*9/16+46+72,rows=mode==='layers'?['PLAY','Sun','Block','Wave']:['Ball','Position'],RH=52,L=Math.min(430,w*0.32);
 return <div style={{width:w,height:h,background:'#101011',borderRadius:16,overflow:'hidden',border:'1.5px solid #333338',boxShadow:'0 60px 140px rgba(0,0,0,.7)'}}>
  <div style={{height:top,background:'#1b1b1d'}}>{tab('Composition  Promo')}<div style={{display:'grid',placeItems:'center',height:top-46}}>{art}</div></div>
  <div style={{height:4}}/>
  <div style={{height:h-top,background:'#1f1f21'}}>{tab('Promo')}
   <div style={{position:'relative'}}>
    {rows.map((r,i)=><div key={r} style={{height:RH,display:'flex',borderBottom:'1.5px solid #161617',background:sel&&(mode==='layers'||i===1)?'#3a3a3f':'transparent'}}>
     <div style={{width:L,flex:'none',display:'flex',alignItems:'center',gap:14,padding:'0 20px',fontFamily:UI,fontSize:21,color:'#dadada',whiteSpace:'nowrap'}}><span style={{width:18,height:18,borderRadius:3,background:mode==='layers'?LAB[i]:i?'transparent':LAB[0]}}/>{r}{fx&&mode==='layers'?<span style={{fontSize:17,color:'#b79bff',fontWeight:600}}>fx {fx}</span>:null}</div>
     <div style={{flex:1,position:'relative'}}>{mode==='layers'||!i?<div style={{position:'absolute',left:`${mode==='layers'?i*5:0}%`,right:0,top:7,bottom:7,background:mode==='layers'?LAB[i]:LAB[0],opacity:sel||mode==='ease'?0.85:0.55,borderRadius:4}}/>:[14,86].map(x=><svg key={x} width={30} height={30} viewBox="-12 -12 24 24" style={{position:'absolute',left:`calc(${x}% - 15px)`,top:11}}>{eased?<path d="M-9 -10H9L3 0L9 10H-9L-3 0Z" fill="#cbb6ff"/>:<path d="M0 -10L10 0L0 10L-10 0Z" fill="#cbb6ff"/>}</svg>)}</div></div>)}
    <div style={{position:'absolute',left:L+(w-L)*(mode==='ease'?0.14+0.72*ph:ph),top:-8,width:3,height:rows.length*RH+60,background:C.ae}}><div style={{position:'absolute',left:-9,top:-4,width:21,height:16,background:C.ae,borderRadius:'3px 3px 9px 9px'}}/></div>
   </div></div></div>};
/** The curve the number makes: the same maths as the dots. */
export const Curve:React.FC<{w:number;h:number;inf:number;p:number}>=({w,h,inf,p})=>{const e=inf>0.01?bez(inf):(t:number)=>t,X=(t:number)=>30+t*(w-60),Y=(v:number)=>h-30-v*(h-60),pts=Array.from({length:81},(_,i)=>i/80);
 const hx=X(Math.max(0.0,inf)),gx=X(1-inf);return <svg width={w} height={h} style={{overflow:'visible'}}>
  {[0,0.25,0.5,0.75,1].map(v=><g key={v}><path d={`M${X(0)} ${Y(v)}H${X(1)}`} stroke="#2b2833" strokeWidth={2}/><path d={`M${X(v)} ${Y(0)}V${Y(1)}`} stroke="#2b2833" strokeWidth={2}/></g>)}
  <path d={`M${X(0)} ${Y(0)}H${hx}M${X(1)} ${Y(1)}H${gx}`} stroke={C.amber} strokeWidth={4}/>
  <path d={pts.map((t,i)=>`${i?'L':'M'}${X(t)} ${Y(e(t))}`).join('')} stroke={C.violet} strokeWidth={10} strokeLinecap="round" fill="none"/>
  {[[X(0),Y(0)],[X(1),Y(1)]].map(([a,b],i)=><rect key={i} x={a-12} y={b-12} width={24} height={24} transform={`rotate(45 ${a} ${b})`} fill="#fff"/>)}
  <circle cx={hx} cy={Y(0)} r={11} fill={C.amber}/><circle cx={gx} cy={Y(1)} r={11} fill={C.amber}/>
  <circle cx={X(p)} cy={Y(e(p))} r={17} fill="#fff"/></svg>};
