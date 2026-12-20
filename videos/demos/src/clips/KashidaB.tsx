import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from '../kit/Glass';
import {Grain} from '../kit/Grain';
import {Mark} from '../kit/Logo';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp, window4} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import {MODES, S2_IN, S2_OUT, S3, stretchAt, modeIndex, KWord} from './kashida/shared';

loadMoeFonts();

/** Style B — "Glass & Dial": a 3D glass slab over a reflective floor, a radial dial shot at an angle with the active
 *  item lit, then the real panel as a floating product shot with a rack focus. Accent: electric blue. */
const Sky: React.FC<{A: (typeof ACCENTS)[AccentName]; horizon: number; on: number}> = ({A, horizon, on}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: 'linear-gradient(180deg, #050816 0%, #060A1A 50%, #020309 100%)', opacity: on}}>
      <div style={{position: 'absolute', left: '50%', top: -height * 0.25, width: width * 1.6, height: height * 0.9, translate: '-50% 0',
        background: `radial-gradient(closest-side, ${A.main}55, #5B3DFF22 55%, rgba(0,0,0,0))`, filter: 'blur(20px)'}} />
      <div style={{position: 'absolute', left: '50%', top: horizon, width: width * 1.3, height: height * 0.32, translate: '-50% -50%',
        background: `radial-gradient(closest-side, ${A.main}40, rgba(0,0,0,0))`}} />
      {/* the floor: a perspective grid that drifts towards the camera */}
      <div style={{position: 'absolute', left: 0, top: horizon, width, height: height - horizon, perspective: 700, overflow: 'hidden',
        WebkitMaskImage: 'linear-gradient(transparent 0%, #000 30%, #000 70%, transparent 100%)'}}>
        <div style={{position: 'absolute', left: -width, top: 0, width: width * 3, height: height * 2, transformOrigin: '50% 0%', rotate: 'x 78deg',
          backgroundImage: `linear-gradient(${A.main}33 1px, transparent 1px), linear-gradient(90deg, ${A.main}33 1px, transparent 1px)`,
          backgroundSize: '90px 90px', backgroundPosition: `0 ${(f * 1.2) % 90}px`}} />
      </div>
      <div style={{position: 'absolute', left: 0, top: horizon - 1, width, height: 2, background: `linear-gradient(90deg, transparent, ${A.soft}aa, transparent)`, boxShadow: `0 0 30px ${A.main}`}} />
    </AbsoluteFill>
  );
};

const Dial: React.FC<{A: (typeof ACCENTS)[AccentName]; size: number; rot: number; active: number; lit: number}> = ({A, size, rot, active, lit}) => {
  const R = 360, r = 222, gap = 5, c = 400;
  const pt = (a: number, rad: number) => [c + rad * Math.cos((a * Math.PI) / 180), c + rad * Math.sin((a * Math.PI) / 180)];
  const seg = (a0: number, a1: number) => {
    const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R), [x2, y2] = pt(a1, r), [x3, y3] = pt(a0, r);
    return `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} L${x2} ${y2} A${r} ${r} 0 0 0 ${x3} ${y3} Z`;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 800 800" style={{overflow: 'visible'}}>
      <defs>
        <linearGradient id="bLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={A.soft} /><stop offset="1" stopColor={A.main} /></linearGradient>
        <filter id="bGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18" /></filter>
      </defs>
      <circle cx={c} cy={c} r={R + 26} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="1.5" />
      <g transform={`rotate(${rot} ${c} ${c})`}>
        {MODES.map((m, i) => {
          const a = i * 90, on = i === active;
          return (
            <g key={m.id}>
              {on ? <path d={seg(a - 45 + gap, a + 45 - gap)} fill={A.main} opacity={0.75 * lit} filter="url(#bGlow)" /> : null}
              <path d={seg(a - 45 + gap, a + 45 - gap)} fill={on ? 'url(#bLit)' : 'rgba(255,255,255,0.045)'} fillOpacity={on ? lit : 1}
                stroke={on ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.20)'} strokeWidth="1.5" />
              <text x={pt(a, (R + r) / 2)[0]} y={pt(a, (R + r) / 2)[1]} transform={`rotate(${a - 90 + (Math.sin(((a + rot) * Math.PI) / 180) < -0.05 ? 180 : 0)} ${pt(a, (R + r) / 2)[0]} ${pt(a, (R + r) / 2)[1]})`}
                textAnchor="middle" dominantBaseline="middle" fontFamily="MOE Display" fontWeight={on ? 650 : 450} fontSize="40"
                fill={on ? '#05081A' : 'rgba(255,255,255,0.55)'}>{m.label}</text>
            </g>
          );
        })}
        {Array.from({length: 48}).map((_, i) => {const [x0, y0] = pt(i * 7.5, R + 14), [x1, y1] = pt(i * 7.5, R + (i % 4 ? 20 : 30)); return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke="rgba(255,255,255,0.25)" strokeWidth="2" />;})}
      </g>
      <circle cx={c} cy={c} r={r - 26} fill="rgba(8,12,30,0.85)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" />
      <circle cx={c} cy={c} r={r - 60} fill="none" stroke={A.main} strokeOpacity="0.45" strokeWidth="2" />
    </svg>
  );
};

export const KashidaB: React.FC<{accent?: AccentName}> = ({accent = 'blue'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const L = tall
    ? {horizon: 1240, slab1: 820, slab2: 470, slabW: 980, slabH: 330, size: 112, modeY: 700, dialY: 1210, dial: 980, panelH: 1040, panelY: 190, textY: 1330, lockY: 1790}
    : {horizon: 690, slab1: 430, slab2: 210, slabW: 940, slabH: 300, size: 108, modeY: 380, dialY: 735, dial: 800, panelH: 880, panelY: 100, textY: 330, lockY: 860};
  const on = ramp(f, 0, 20);
  const {n, place} = stretchAt(f);

  // the slab: drifts in 3D, rises in S2, leaves in S3
  const up = ramp(f, S2_IN - 6, S2_IN + 24, EXPO_IN_OUT), gone = ramp(f, S2_OUT - 8, S2_OUT + 14, EXPO_IN_OUT);
  const slabIn = ramp(f, 4, 40);
  const slabY = mix(up, L.slab1, L.slab2), slabScale = mix(up, 1, 0.84);
  const ry = mix(up, mix(ramp(f, 0, 86, EXPO_OUT), -24, -12), 0) + Math.sin(f / 40) * 1.5;
  const rx = mix(up, 12, 6);
  const title = window4(f, 38, 60, 76, 90);

  // the dial
  const mi = modeIndex(f, 9);
  let rot = 90;
  for (let i = 1; i < MODES.length; i++) rot -= 90 * ramp(f, MODES[i].at - 14, MODES[i].at - 2, EXPO_IN_OUT);
  const dialOn = ramp(f, S2_IN + 4, S2_IN + 36, EXPO_OUT) * (1 - gone);
  const lit = ramp(f, MODES[mi].at - 4, MODES[mi].at + 4);
  const capOn = window4(f, S2_IN + 14, S2_IN + 30, S2_OUT - 10, S2_OUT);

  // S3: the real panel, rack focus, then the lockup
  const pOn = ramp(f, S3 - 6, S3 + 22, EXPO_OUT), focus = ramp(f, S3 + 2, S3 + 30, EXPO_IN_OUT);
  const pH = L.panelH, pW = pH * 0.38;
  const lock = ramp(f, S3 + 18, S3 + 40);

  const label = window4(f, 8, 30, S2_IN - 6, S2_IN + 6);
  return (
    <AbsoluteFill style={{background: '#020309', overflow: 'hidden'}}>
      <Sky A={A} horizon={L.horizon} on={on} />

      {/* product label */}
      <div style={{position: 'absolute', top: tall ? 150 : 64, left: tall ? 70 : 64, display: 'flex', alignItems: 'center', gap: 14, opacity: label, fontFamily: FONT}}>
        <Mark size={34} color={A.main} glow={A.glow} />
        <span style={{fontSize: 26, fontWeight: 600, color: INK.text}}>MOE Animate</span>
        <span style={{fontSize: 26, color: INK.faint}}>/ Kashida</span>
      </div>

      {/* ghost slabs behind (depth of field) */}
      <div style={{position: 'absolute', inset: 0, perspective: 1600, opacity: slabIn * (1 - gone) * 0.6}}>
        {[[-0.42, -0.18, 1.15], [0.38, 0.2, 0.9]].map(([dx, dy, s], i) => (
          <Glass key={i} accent={A} radius={34} lit={0.3} style={{position: 'absolute', left: width / 2 + dx * width - L.slabW * 0.35 * s, top: slabY + dy * height * 0.5 - L.slabH * 0.4 * s,
            width: L.slabW * 0.7 * s, height: L.slabH * 0.8 * s, filter: `blur(${10 + i * 4}px)`, rotate: `y ${ry * 1.4}deg`, translate: `0 0 -400px`}} />
        ))}
      </div>

      {/* the slab with the word (the real kashida maths) */}
      <div style={{position: 'absolute', left: 0, top: slabY, width: '100%', perspective: 1600, translate: '0 -50%', opacity: slabIn * (1 - gone)}}>
        <div style={{width: L.slabW, height: L.slabH, margin: '0 auto', rotate: `x ${rx}deg`, scale: String(slabScale), transformStyle: 'preserve-3d'}}>
          <Glass accent={A} radius={36} lit={0.8} style={{width: '100%', height: '100%', rotate: `y ${ry}deg`, display: 'flex', alignItems: 'center', justifyContent: 'center',
            WebkitBoxReflect: 'below 26px linear-gradient(transparent 55%, rgba(255,255,255,0.16))'} as React.CSSProperties}>
            <KWord n={n} place={place} size={L.size} accentSoft={A.soft} glow={A.glow} />
            <div style={{position: 'absolute', top: 22, right: 30, fontFamily: FONT, fontSize: 18, letterSpacing: 3, color: INK.faint}}>MOE KASHIDA · {n.toFixed(1)}</div>
          </Glass>
        </div>
      </div>

      {/* S1 title */}
      <div style={{position: 'absolute', top: L.slab1 + L.slabH * 0.5 + (tall ? 120 : 70), width: '100%', textAlign: 'center', fontFamily: FONT, opacity: title, translate: `0 ${(1 - title) * 20}px`}}>
        <div style={{fontSize: tall ? 92 : 72, fontWeight: 700, color: INK.text, letterSpacing: -1.5}}>Kashida</div>
        <div style={{fontSize: tall ? 36 : 28, color: INK.dim, marginTop: 6}}>The Arabic stretch — letters stay joined.</div>
      </div>

      {/* S2 mode caption */}
      <div style={{position: 'absolute', top: L.modeY, width: '100%', textAlign: 'center', fontFamily: FONT, opacity: capOn}}>
        {MODES.map((m, i) => {
          const o = i === mi ? ramp(f, m.at - 9, m.at) : 0;
          return <div key={m.id} style={{position: 'absolute', width: '100%', opacity: o, fontSize: tall ? 48 : 38, fontWeight: 600, color: INK.text}}>
            <span style={{color: A.soft, textShadow: `0 0 24px ${A.glow}`}}>{m.label}</span><span style={{color: INK.faint, fontWeight: 400}}> — {m.hint}</span></div>;
        })}
      </div>

      {/* S2 the dial, shot at an angle */}
      <div style={{position: 'absolute', left: (width - L.dial) / 2, top: L.dialY - L.dial / 2, width: L.dial, height: L.dial, perspective: 1400, opacity: dialOn}}>
        <div style={{width: '100%', height: '100%', rotate: `x ${mix(dialOn, 78, 60)}deg`, translate: `0 ${(1 - dialOn) * 120}px`}}>
          <Dial A={A} size={L.dial} rot={rot} active={mi} lit={lit} />
        </div>
      </div>

      {/* S3 the real panel (browser preview, mock host) as a floating product shot */}
      <div style={{position: 'absolute', left: tall ? (width - pW) / 2 : 150, top: L.panelY, width: pW, height: pH, perspective: 1600, opacity: pOn}}>
        <div style={{width: '100%', height: '100%', rotate: `y ${tall ? mix(pOn, 30, 14) : mix(pOn, 34, 20)}deg`, translate: `0 ${(1 - pOn) * 60}px`}}>
          <Glass accent={A} radius={26} lit={1} style={{width: '100%', height: '100%', overflow: 'hidden', filter: `blur(${(1 - focus) * 14}px)`,
            WebkitBoxReflect: 'below 18px linear-gradient(transparent 70%, rgba(255,255,255,0.12))'} as React.CSSProperties}>
            <Img src={staticFile('panel/kashida/full-left.png')} style={{width: '100%', height: '100%', borderRadius: 26}} />
          </Glass>
        </div>
      </div>
      <div style={{position: 'absolute', top: L.textY, left: tall ? 0 : 560, width: tall ? '100%' : 460, textAlign: tall ? 'center' : 'left', fontFamily: FONT, opacity: focus, translate: `0 ${(1 - focus) * 20}px`}}>
        <div style={{fontSize: tall ? 84 : 66, fontWeight: 700, color: INK.text, letterSpacing: -1.5, lineHeight: 1.05}}>Letters stay<br />joined.</div>
        <div style={{display: 'flex', justifyContent: tall ? 'center' : 'flex-start', marginTop: tall ? 36 : 30}}>
          <KWord n={n} place={place} size={tall ? 92 : 76} accentSoft={A.soft} glow={A.glow} />
        </div>
        <div style={{fontSize: tall ? 30 : 24, color: INK.dim, marginTop: tall ? 30 : 26}}>Stretch · Stretch & back · Breathe</div>
      </div>
      <div style={{position: 'absolute', top: L.lockY, left: tall ? 0 : 560, width: tall ? '100%' : 460, display: 'flex', justifyContent: tall ? 'center' : 'flex-start', alignItems: 'center', gap: 18, opacity: lock}}>
        <Mark size={tall ? 70 : 58} color={A.main} glow={A.glow} />
        <div style={{fontFamily: FONT}}>
          <div style={{fontSize: tall ? 50 : 42, fontWeight: 650, color: INK.text, lineHeight: 1}}>MOE Animate</div>
          <div style={{fontSize: tall ? 24 : 20, color: INK.faint, marginTop: 6, letterSpacing: 1}}>for After Effects</div>
        </div>
      </div>
      <Grain amount={0.18} />
    </AbsoluteFill>
  );
};
