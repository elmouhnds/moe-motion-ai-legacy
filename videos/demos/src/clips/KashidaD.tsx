import React from 'react';
import {AbsoluteFill, Easing, Img, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from '../kit/Glass';
import {Grain} from '../kit/Grain';
import {Mark} from '../kit/Logo';
import {Chip} from '../kit/Chip';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import {MODES, S2_IN, S3, PANEL, stretchAt, modeIndex, clickTrack, KWord, Cursor} from './kashida/shared';

loadMoeFonts();

/** Style D — "Depth": one forward camera. Everything arrives out of the dark far away and leaves past the lens;
 *  depth of field blurs what is not on the focus plane; star-dust streams by faster in each push. MOE identity. */
const EXPO_IN = Easing.bezier(0.55, 0, 1, 0.45);
const PERSP = 1100;
const dof = (z: number) => Math.min(18, Math.abs(z) / 95);
const fog = (z: number) => Math.min(1, Math.max(0, (z + 3000) / 1600)) * (1 - Math.min(1, Math.max(0, (z - 200) / 350)));

/** arrive from far (a → a+dur), drift, then fly past the camera (b → b+dur2) */
const zPath = (f: number, a: number, dur: number, b: number, dur2: number) =>
  f < b ? mix(ramp(f, a, a + dur, EXPO_OUT), -2800, 0) + 70 * ramp(f, a + dur, b, (t) => t) : 70 + 1200 * ramp(f, b, b + dur2, EXPO_IN);

const At: React.FC<{x?: number; y?: number; z: number; children: React.ReactNode; blur?: boolean; o?: number}> = ({x = 0, y = 0, z, children, blur = true, o = 1}) => (
  <div style={{position: 'absolute', left: '50%', top: '50%', transform: `translate3d(${x}px, ${y}px, ${z}px) translate(-50%, -50%)`,
    filter: blur ? `blur(${dof(z)}px)` : undefined, opacity: fog(z) * o}}>{children}</div>
);

export const KashidaD: React.FC<{accent?: AccentName}> = ({accent = 'purple'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const {n, place} = stretchAt(f);

  // three groups on one camera line
  const z1 = zPath(f, 0, 44, 76, 16);          // the word + title
  const z2 = zPath(f, 88, 32, 214, 18);        // the panel + options
  const z3 = f < 222 ? -2800 : mix(ramp(f, 222, 262, EXPO_OUT), -2800, 0) + 40 * ramp(f, 262, 285, (t) => t); // the end
  const cam = 5 * f + 2600 * ramp(f, 76, 112, EXPO_IN_OUT) + 2600 * ramp(f, 212, 250, EXPO_IN_OUT);
  const yaw = Math.sin(f / 55) * 2.5, pitch = Math.cos(f / 70) * 1.2;

  // star dust
  const dust = Array.from({length: 140}).map((_, i) => {
    const x = (random(`dx${i}`) - 0.5) * 3200, y = (random(`dy${i}`) - 0.5) * 3200;
    const z = ((random(`dz${i}`) * 4400 + cam) % 4400) - 4200;
    const s = 2 + random(`ds${i}`) * 3;
    const o = Math.min(1, (z + 4200) / 1400) * Math.min(1, Math.max(0, (300 - z) / 300));
    return <div key={i} style={{position: 'absolute', left: '50%', top: '50%', width: s, height: s, borderRadius: 9,
      background: i % 3 ? '#fff' : A.soft, boxShadow: `0 0 8px ${A.glow}`, transform: `translate3d(${x}px, ${y}px, ${z}px)`, opacity: o * (i % 3 ? 0.55 : 0.9)}} />;
  });

  // panel + options
  const PW = tall ? 760 : 520, sc = PW / PANEL.w, PH = PANEL.h * sc;
  const py = tall ? 40 : 70;
  const ct = clickTrack(f, sc);
  const mi = modeIndex(f, 9);
  const chips = tall
    ? [{x: -220, y: 720, z: -200}, {x: 220, y: 720, z: -320}, {x: -220, y: 850, z: -250}, {x: 220, y: 850, z: -150}]
    : [{x: -360, y: -150, z: -260}, {x: 360, y: -60, z: -380}, {x: -360, y: 230, z: -180}, {x: 360, y: 330, z: -300}];

  const label = Math.min(ramp(f, 10, 34), 1 - ramp(f, S2_IN - 14, S2_IN));
  return (
    <AbsoluteFill style={{background: '#05040A', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: '50%', top: '46%', width: width * 1.5, height: width * 1.1, translate: '-50% -50%', background: `radial-gradient(closest-side, ${A.glow}, rgba(0,0,0,0))`, opacity: 0.35 + 0.15 * Math.sin(f / 30)}} />
      <AbsoluteFill style={{perspective: PERSP, perspectiveOrigin: '50% 46%'}}>
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${yaw}deg) rotateX(${pitch}deg)`}}>
          {dust}
          {/* S1: the word (the real kashida maths) and its title */}
          <At z={z1} y={tall ? -120 : -60}><KWord n={n} place={place} size={tall ? 132 : 126} accentSoft={A.soft} glow={A.glow} /></At>
          <At z={z1 - 160} y={tall ? 170 : 150} o={ramp(f, 30, 56)}>
            <div style={{textAlign: 'center', fontFamily: FONT, whiteSpace: 'nowrap'}}>
              <div style={{fontSize: tall ? 96 : 80, fontWeight: 700, color: INK.text, letterSpacing: -1.5}}>Kashida</div>
              <div style={{fontSize: tall ? 34 : 28, color: INK.dim, marginTop: 8}}>The Arabic stretch — letters stay joined.</div>
            </div>
          </At>
          {/* S2: the real panel (browser preview, mock host), the result word above it, the four options around it */}
          <At z={z2} y={py}>
            <Glass accent={A} radius={28} lit={1} style={{width: PW, height: PH, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(#000 80%, transparent 100%)'} as React.CSSProperties}>
              {MODES.map((m, i) => <Img key={m.id} src={staticFile(`panel/kashida/tight-${m.id}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: i === mi ? 1 : 0}} />)}
              <div style={{position: 'absolute', left: ct.x, top: ct.y, width: 60, height: 60, translate: '-50% -50%', borderRadius: 99, border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`,
                scale: String(0.4 + 1.3 * ct.ring), opacity: ct.ringOn ? 1 - ct.ring : 0}} />
              <div style={{position: 'absolute', left: ct.x, top: ct.y, opacity: Math.min(ramp(f, MODES[0].at - 30, MODES[0].at - 20), 1 - ramp(f, 210, 218))}}><Cursor size={tall ? 52 : 40} press={ct.press} /></div>
            </Glass>
          </At>
          <At z={z2 + 60} y={py - PH / 2 - (tall ? 120 : 80)}><KWord n={f >= MODES[0].at - 8 && f < S3 ? n : 0} place={place} size={tall ? 108 : 86} accentSoft={A.soft} glow={A.glow} /></At>
          {MODES.map((m, i) => {
            const lit = i === mi ? ramp(f, m.at - 9, m.at - 3) : 0;
            return <At key={m.id} x={chips[i].x} y={py + chips[i].y} z={z2 + chips[i].z + 130 * lit}><Chip accent={A} label={m.label} lit={lit} size={tall ? 34 : 25} /></At>;
          })}
          {/* S3: the end, out of the dark */}
          <At z={z3} y={tall ? -240 : -150}><KWord n={n} place={place} size={tall ? 140 : 124} accentSoft={A.soft} glow={A.glow} /></At>
          <At z={z3 - 120} y={tall ? 40 : 40} o={ramp(f, 236, 256)}>
            <div style={{fontFamily: FONT, fontSize: tall ? 84 : 66, fontWeight: 700, color: INK.text, letterSpacing: -1.5, whiteSpace: 'nowrap'}}>Letters stay joined.</div>
          </At>
          <At z={z3 - 240} y={tall ? 420 : 270} o={ramp(f, 246, 266)}>
            <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
              <Mark size={tall ? 72 : 58} color={A.main} glow={A.glow} />
              <div style={{fontFamily: FONT}}>
                <div style={{fontSize: tall ? 52 : 42, fontWeight: 650, color: INK.text, lineHeight: 1, whiteSpace: 'nowrap'}}>MOE Animate</div>
                <div style={{fontSize: tall ? 24 : 20, color: INK.faint, marginTop: 6, letterSpacing: 1}}>for After Effects</div>
              </div>
            </div>
          </At>
        </div>
      </AbsoluteFill>
      {/* the only flat element: a product label that leaves with the first push */}
      <div style={{position: 'absolute', top: tall ? 150 : 60, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, opacity: label, fontFamily: FONT}}>
        <Mark size={28} color={A.main} glow={A.glow} />
        <span style={{fontSize: 24, fontWeight: 600, color: INK.text}}>MOE Animate</span><span style={{fontSize: 24, color: INK.faint}}>· Text tools</span>
      </div>
      <Grain amount={0.18} vignette={0.6} />
    </AbsoluteFill>
  );
};
