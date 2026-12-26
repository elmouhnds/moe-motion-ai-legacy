import React from 'react';
import {AbsoluteFill,useCurrentFrame} from 'remotion';
import {B,C,Ctx,Cursor,E,Lines,UI,inn,io,out,clamp,fit} from './kit';
/* After Effects' menus, by their own names. The first three open by hand; the rest is the wall. */
const EFF=['Effect Controls   F3','Gaussian Blur','Remove All','-','3D Channel ▸','Audio ▸','Blur & Sharpen ▸','Channel ▸','Color Correction ▸','Distort ▸','Expression Controls ▸','Generate ▸','Keying ▸','Matte ▸','Noise & Grain ▸','Perspective ▸','Simulation ▸','Stylize ▸','Text ▸','Time ▸','Transition ▸','Utility ▸'];
EFF[1]='Last Effect';
const BLUR='Bilateral Blur|Camera Lens Blur|CC Cross Blur|CC Radial Blur|CC Radial Fast Blur|CC Vector Blur|Channel Blur|Compound Blur|Directional Blur|Fast Box Blur|Gaussian Blur|Radial Blur|Sharpen|Smart Blur|Unsharp Mask'.split('|');
const W:Record<string,string[]>={
 a:'Bezier Warp|Bulge|CC Bend It|CC Lens|CC Page Turn|CC Smear|Corner Pin|Displacement Map|Liquify|Magnify|Mesh Warp|Mirror|Offset|Optics Compensation|Polar Coordinates|Ripple|Transform|Turbulent Displace|Twirl|Wave Warp'.split('|'),
 b:'Auto Color|Black & White|Brightness & Contrast|Change to Color|Channel Mixer|Color Balance|Colorama|Curves|Exposure|Hue/Saturation|Leave Color|Levels|Lumetri Color|Photo Filter|Selective Color|Tint|Tritone|Vibrance'.split('|'),
 c:'Save Animation Preset…|Apply Animation Preset…|-|Set Position Keyframe|Toggle Hold Keyframe|Keyframe Interpolation…|Keyframe Velocity…|Keyframe Assistant ▸|-|Animate Text ▸|Add Text Selector ▸|-|Add Expression|Track Camera|Track Motion|Track Mask'.split('|'),
 d:'Convert Audio to Keyframes|Convert Expression to Keyframes|Easy Ease   F9|Easy Ease In   Shift+F9|Easy Ease Out   Ctrl+Shift+F9|Exponential Scale|RPF Camera Import|Sequence Layers…|Time-Reverse Keyframes'.split('|'),
 e:'New ▸|Layer Settings…|-|Open Layer|Mask ▸|Mask and Shape Path ▸|Quality ▸|Switches ▸|Transform ▸|Time ▸|Frame Blending ▸|3D Layer|Guide Layer|Blending Mode ▸|Layer Styles ▸|-|Create ▸|Auto-trace…|Pre-compose…'.split('|'),
 f:'Text|Solid…|Light…|Camera…|Null Object|Shape Layer|Adjustment Layer|Content-Aware Fill Layer…'.split('|'),
 g:'Undo|Redo|History ▸|-|Cut|Copy|Paste|Clear|-|Duplicate|Split Layer|Lift Work Area|Extract Work Area|-|Select All|Deselect All|-|Label ▸|Purge ▸|Templates ▸|Preferences ▸'.split('|'),
 h:'4-Color Gradient|Audio Spectrum|Beam|Cell Pattern|Checkerboard|Circle|Ellipse|Eyedropper Fill|Fill|Fractal|Gradient Ramp|Grid|Lens Flare|Paint Bucket|Radio Waves|Scribble|Stroke|Vegas|Write-on'.split('|'),
 i:'Brush Strokes|Cartoon|CC Glass|CC Plastic|Color Emboss|Emboss|Find Edges|Glow|Mosaic|Motion Tile|Posterize|Roughen Edges|Scatter|Strobe Light|Texturize|Threshold'.split('|')};
const RH=44;
const hOf=(r:string[])=>r.reduce((a,x)=>a+(x==='-'?18:RH),20);
const Menu:React.FC<{x:number;y:number;rows:string[];hot?:string;w?:number;t:number;dim?:number}>=({x,y,rows,hot,w=430,t})=>t<=0?null:<div style={{position:'absolute',left:x,top:y,width:w,height:hOf(rows)*t,overflow:'hidden',background:'#2b2b2b',border:'1.5px solid #4a4a4a',boxShadow:'0 24px 50px rgba(0,0,0,.5)',padding:'10px 0',boxSizing:'border-box'}}>{rows.map((r,i)=>{if(r==='-')return <div key={i} style={{height:1.5,margin:'8px 14px',background:'#484848'}}/>;const sub=r.endsWith(' ▸'),[n,k]=r.replace(' ▸','').split('   '),on=n===hot;return <div key={i} style={{height:RH,padding:'0 18px 0 26px',display:'flex',alignItems:'center',justifyContent:'space-between',background:on?'#3b76b8':'transparent',color:on?'#fff':'#d6d6d6',fontFamily:UI,fontSize:22,fontWeight:450,whiteSpace:'nowrap'}}><span>{n}</span><span style={{color:on?'#fff':'#8d8d8d',fontSize:sub?18:19}}>{sub?'▶':k||''}</span></div>})}</div>;
const BAR='File Edit Composition Layer Effect Animation View Window Help'.split(' ');
const barX=[26,96,170,328,412,510,650,730,850];
export const Hook:React.FC=()=>{const f=useCurrentFrame(),{V,ar}=React.useContext(Ctx);if(f>244)return null;
 const yb=74+20+RH*2+18+RH*3-4+10; // the Blur & Sharpen row
 
 // cursor in world space
 const cx=430+E(f,0,8,60,0)+E(f,16,34,0,150,io)+E(f,40,52,0,330,io)+E(f,56,74,0,-50,io),cy=E(f,0,8,100,46)+E(f,16,34,0,298,io)+E(f,56,74,0,456,io);
 const press=clamp(1-Math.abs(f-6)/5)+clamp(1-Math.abs(f-84)/5);
 // the row under the hand is the row that is lit
 const rowAt=(rows:string[],top:number)=>{let y=top+10;for(const r of rows){const n=r==='-'?17.5:RH;if(cy>=y&&cy<y+n)return r==='-'?undefined:r.replace(' ▸','').split('   ')[0];y+=n}return undefined};
 // the camera: close on the hand, then the whole wall, then nothing
 const k0=V?1.5:1.7,k1=V?1.15:1.1,k2=V?0.52:0.5;
 const s=E(f,14,44,k0,k1,io)*E(f,88,128,1,k2/k1,io)*E(f,210,238,1,0.02,inn);
 const px=(V?538:375)+E(f,14,44,0,V?290:177,io)+E(f,88,128,0,V?100:480,io),py=(V?240:265)+E(f,14,44,0,V?73:208,io)+E(f,88,128,0,V?540:320,io);
 const w=V?1080:1920,h=V?1920:1080;
 const wall:[string,number,number,number][]=[['c',-420,74,90],['d',1310,420,93],['e',-860,120,96],['f',1310,900,99],['a',1760,60,102],['b',2200,240,105],['g',-1320,40,108],['h',-420,960,111],['i',2650,80,114],['e',430,1180,117],['b',-880,1160,120],['a',900,1160,123],['c',1360,1360,126],['g',1810,1100,129],['i',-1330,1180,132],['h',2280,1200,135],['d',2660,1100,138],['f',900,-420,112],['d',-420,-440,115],['h',-900,-860,118],['i',430,-840,121],['e',1330,-560,124],['a',1800,-960,127],['b',2250,-640,130],['c',-1340,-760,133]];
 const L1=ar?['محتاج','بلور واحد.']:['You need','one blur.'],L2=ar?['كل ده؟']:['All this?'];
 const dim=E(f,112,136,0,0.74,out);
 return <AbsoluteFill style={{background:'#161616',overflow:'hidden'}}>
  <div style={{position:'absolute',left:w/2,top:h/2,scale:String(s),transformOrigin:'0 0',rotate:`${E(f,210,238,0,-14,inn)}deg`}}><div style={{position:'absolute',left:-px,top:-py}}>
   <div style={{position:'absolute',left:-2600,top:0,width:6400,height:74,background:'#232323',borderBottom:'2px solid #0f0f0f'}}/>
   {BAR.map((b,i)=><div key={b} style={{position:'absolute',left:barX[i]-14,top:14,height:46,padding:'0 14px',display:'flex',alignItems:'center',fontFamily:UI,fontSize:23,color:'#dadada',background:b==='Effect'&&f>=6?'#3b76b8':'transparent'}}>{b}</div>)}
   {wall.map(([m,x,y,a],i)=><Menu key={i} x={x} y={y} rows={W[m]} t={E(f,a,a+9,0,1)}/>)}
   <Menu x={barX[4]-14} y={74} rows={EFF} hot={f>=36?'Blur & Sharpen':f>=17?rowAt(EFF,74):undefined} t={E(f,7,17,0,1)}/>
   <Menu x={barX[4]+416} y={yb-10} rows={BLUR} hot={f>=50?rowAt(BLUR,yb-10):undefined} t={E(f,36,46,0,1)}/>
   <Cursor x={cx} y={cy} s={0.95} press={press} op={E(f,96,108,1,0)}/>
  </div></div>
  <AbsoluteFill style={{background:'#0a090d',opacity:dim*E(f,214,236,1,0)}}/>
  <div style={{position:'absolute',...(V?{left:0,right:0,top:ar?170:210,display:'flex',justifyContent:'center'}:{left:110,top:0,bottom:0,display:'flex',alignItems:'center'})}}><Lines lines={L1} at={[-14,4]} end={96} size={fit(L1,V?940:600,V?(ar?136:170):150)} align={V?'center':'start'} color={[C.text,C.amber]}/></div>
  <AbsoluteFill style={{justifyContent:'center',alignItems:'center'}}><Lines lines={L2} at={[120]} end={204} size={fit(L2,V?960:1500,V?330:360,900)} weight={900} align="center" color={[C.amber]}/></AbsoluteFill>
 </AbsoluteFill>};
