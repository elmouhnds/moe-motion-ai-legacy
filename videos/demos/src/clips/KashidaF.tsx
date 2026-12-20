import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from '../kit/Glass';
import {Grain} from '../kit/Grain';
import {Mark} from '../kit/Logo';
import {Chip} from '../kit/Chip';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import {MODES, S2_IN, S3, PANEL, stretchAt, modeIndex, clickTrack, KWord, Cursor} from './kashida/shared';

loadMoeFonts();

/** Style F — "Orbit": every move turns. Scenes open and close through an iris; the four options orbit the real panel
 *  on a tilted ring and the clicked one swings to the front; the panel turns on a turntable; a bright dot circles the
 *  word; the mark spins into the lockup. MOE identity. */
const IRIS1 = 80, IRIS2 = 214;
export const KashidaF: React.FC<{accent?: AccentName}> = ({accent = 'purple'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const D = Math.hypot(width, height) / 2;
  const {n, place} = stretchAt(f);
  const cx = width / 2, cy = tall ? height * 0.46 : height * 0.47;

  // irises: S1 opens; S1 → S2 a purple ring sweeps out and S2 opens inside it; S2 closes to a dot, S3 opens
  const open1 = ramp(f, 2, 34, EXPO_OUT);
  const ringOut = ramp(f, IRIS1, IRIS1 + 20, EXPO_IN_OUT);
  const open2 = ramp(f, IRIS1 + 8, IRIS1 + 30, EXPO_OUT);
  const close2 = ramp(f, IRIS2, IRIS2 + 14, EXPO_IN_OUT);
  const open3 = ramp(f, IRIS2 + 14, IRIS2 + 36, EXPO_OUT);
  const scene = f < IRIS1 + 8 ? 1 : f < IRIS2 + 14 ? 2 : 3;
  const clip = scene === 1 ? open1 * (1 - 0) : scene === 2 ? open2 * (1 - close2) : open3;
  const clipR = scene === 1 ? open1 * D * 1.05 : scene === 2 ? (1 - close2) * open2 * D * 1.05 + 8 * close2 : open3 * D * 1.05;

  // orbit rings in the background (slow, opposite directions)
  const rings = [0.28, 0.4, 0.53, 0.68].map((r, i) => (
    <div key={i} style={{position: 'absolute', left: cx, top: cy, width: r * width * 2, height: r * width * 2, translate: '-50% -50%', borderRadius: '50%',
      border: `1.5px ${i % 2 ? 'dashed' : 'solid'} ${A.main}${i % 2 ? '30' : '22'}`, rotate: `${(i % 2 ? -1 : 1) * f * (0.15 + i * 0.05)}deg`}} />
  ));
  // a bright dot circling the word (S1 + S3)
  const orb = (r: number, ry: number, speed: number) => {
    const a = f * speed;
    return <div style={{position: 'absolute', left: cx + r * Math.cos(a), top: cy + ry * Math.sin(a) - (tall ? 140 : 70), width: 12, height: 12, borderRadius: 9, translate: '-50% -50%', background: '#fff',
      boxShadow: `0 0 14px #fff, 0 0 40px ${A.main}, 0 0 80px ${A.glow}`, opacity: Math.sin(a) > -0.2 ? 1 : 0.35}} />;
  };

  // S2: turntable + orbiting options
  const PW = tall ? 760 : 500, sc = PW / PANEL.w, PH = PANEL.h * sc;
  const ct = clickTrack(f, sc);
  const mi = modeIndex(f, 9);
  let rot = 0;
  for (let i = 1; i < MODES.length; i++) rot -= 90 * ramp(f, MODES[i].at - 21, MODES[i].at - 10, EXPO_IN_OUT);
  const R = tall ? 400 : 370, Ry = tall ? 130 : 105, ringY = tall ? cy + PH * 0.42 : cy + PH * 0.36;
  const turn = 14 * Math.sin((f - S2_IN) / 34);
  const chips = MODES.map((m, i) => {
    const a = ((90 + i * 90 + rot) * Math.PI) / 180; // 90° = the front (bottom of the ellipse)
    const front = Math.sin(a), lit = i === mi ? ramp(f, m.at - 9, m.at - 3) : 0;
    return {m, i, x: cx + R * Math.cos(a), y: ringY + Ry * front, s: 0.72 + 0.28 * (front + 1) / 2, front, lit};
  });
  const chipEl = (c: (typeof chips)[number]) => (
    <div key={c.m.id} style={{position: 'absolute', left: c.x, top: c.y, translate: '-50% -50%', scale: String(c.s), opacity: 0.45 + 0.55 * (c.front + 1) / 2, filter: `blur(${Math.max(0, -c.front) * 2.5}px)`}}>
      <Chip accent={A} label={c.m.label} lit={c.lit} size={tall ? 34 : 28} sub={c.lit > 0.5 && c.front > 0.7 ? c.m.hint : undefined} />
    </div>
  );

  // S3: the mark spins in
  const spin = ramp(f, S3 + 6, S3 + 44, EXPO_OUT);

  return (
    <AbsoluteFill style={{background: '#06050A', overflow: 'hidden'}}>
      {/* the purple ring that sweeps out at the first iris */}
      {ringOut > 0 && ringOut < 1 ? <div style={{position: 'absolute', left: cx, top: cy, width: ringOut * D * 2.3, height: ringOut * D * 2.3, translate: '-50% -50%', borderRadius: '50%',
        border: `${mix(ringOut, 120, 18)}px solid ${A.main}`, boxShadow: `0 0 80px ${A.glow}, inset 0 0 80px ${A.glow}`}} /> : null}
      {/* the iris dot between S2 and S3 */}
      {f >= IRIS2 + 8 && f < IRIS2 + 22 ? <div style={{position: 'absolute', left: cx, top: cy, width: 22, height: 22, translate: '-50% -50%', borderRadius: 99, background: A.soft, boxShadow: `0 0 40px ${A.main}`}} /> : null}

      <AbsoluteFill style={{clipPath: `circle(${clipR}px at ${cx}px ${cy}px)`, opacity: clip > 0 ? 1 : 0}}>
        <div style={{position: 'absolute', left: cx, top: cy, width: width * 1.4, height: width * 1.4, translate: '-50% -50%', background: `radial-gradient(closest-side, ${A.glow}, rgba(0,0,0,0))`, opacity: 0.42}} />
        {rings}

        {scene === 1 ? <>
          <div style={{position: 'absolute', top: cy - (tall ? 140 : 70), width: '100%', display: 'flex', justifyContent: 'center', translate: '0 -50%'}}>
            <KWord n={n} place={place} size={tall ? 132 : 124} accentSoft={A.soft} glow={A.glow} />
          </div>
          {orb(tall ? 420 : 430, tall ? 120 : 110, 0.07)}
          <div style={{position: 'absolute', top: cy + (tall ? 120 : 110), width: '100%', textAlign: 'center', fontFamily: FONT, opacity: ramp(f, 34, 56), translate: `0 ${(1 - ramp(f, 34, 58)) * 20}px`}}>
            <div style={{fontSize: tall ? 92 : 76, fontWeight: 700, color: INK.text, letterSpacing: -1.5}}>Kashida</div>
            <div style={{fontSize: tall ? 34 : 28, color: INK.dim, marginTop: 8}}>The Arabic stretch — letters stay joined.</div>
          </div>
        </> : null}

        {scene === 2 ? <>
          <div style={{position: 'absolute', top: tall ? 300 : 110, width: '100%', display: 'flex', justifyContent: 'center'}}>
            <KWord n={f >= MODES[0].at - 8 ? n : 0} place={place} size={tall ? 112 : 88} accentSoft={A.soft} glow={A.glow} />
          </div>
          {chips.filter((c) => c.front < 0).map(chipEl)}
          <div style={{position: 'absolute', left: cx - PW / 2, top: tall ? 470 : 230, width: PW, height: PH, perspective: 1500}}>
            <div style={{width: '100%', height: '100%', rotate: `y ${turn}deg`, scale: String(mix(open2, 0.85, 1))}}>
              <Glass accent={A} radius={26} lit={1} style={{width: '100%', height: '100%', overflow: 'hidden', WebkitMaskImage: 'linear-gradient(#000 76%, transparent 100%)'} as React.CSSProperties}>
                {MODES.map((m, i) => <Img key={m.id} src={staticFile(`panel/kashida/tight-${m.id}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: i === mi ? 1 : 0}} />)}
                <div style={{position: 'absolute', left: ct.x, top: ct.y, width: 60, height: 60, translate: '-50% -50%', borderRadius: 99, border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`,
                  scale: String(0.4 + 1.3 * ct.ring), opacity: ct.ringOn ? 1 - ct.ring : 0}} />
                <div style={{position: 'absolute', left: ct.x, top: ct.y, opacity: Math.min(ramp(f, MODES[0].at - 30, MODES[0].at - 20), 1 - ramp(f, IRIS2 - 4, IRIS2))}}><Cursor size={tall ? 50 : 38} press={ct.press} /></div>
              </Glass>
            </div>
          </div>
          {chips.filter((c) => c.front >= 0).map(chipEl)}
        </> : null}

        {scene === 3 ? <>
          <div style={{position: 'absolute', top: cy - (tall ? 140 : 70), width: '100%', display: 'flex', justifyContent: 'center', translate: '0 -50%'}}>
            <KWord n={n} place={place} size={tall ? 136 : 122} accentSoft={A.soft} glow={A.glow} />
          </div>
          {orb(tall ? 420 : 430, tall ? 120 : 110, 0.07)}
          <div style={{position: 'absolute', top: cy + (tall ? 90 : 70), width: '100%', textAlign: 'center', fontFamily: FONT, opacity: ramp(f, S3 + 10, S3 + 30)}}>
            <div style={{fontSize: tall ? 80 : 64, fontWeight: 700, color: INK.text, letterSpacing: -1.5}}>Letters stay joined.</div>
          </div>
          <div style={{position: 'absolute', top: tall ? cy + 420 : cy + 260, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, fontFamily: FONT}}>
            <div style={{rotate: `${(1 - spin) * -300}deg`, scale: String(mix(spin, 0.3, 1)), opacity: spin}}><Mark size={tall ? 74 : 60} color={A.main} glow={A.glow} /></div>
            <div style={{opacity: ramp(f, S3 + 24, S3 + 44), translate: `${(1 - ramp(f, S3 + 24, S3 + 46)) * -20}px 0`}}>
              <div style={{fontSize: tall ? 52 : 44, fontWeight: 650, color: INK.text, lineHeight: 1}}>MOE Animate</div>
              <div style={{fontSize: tall ? 24 : 20, color: INK.faint, marginTop: 6, letterSpacing: 1}}>for After Effects</div>
            </div>
          </div>
        </> : null}
      </AbsoluteFill>

      <div style={{position: 'absolute', top: tall ? 150 : 56, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, fontFamily: FONT, opacity: Math.min(ramp(f, 8, 30), 1 - ramp(f, IRIS1 - 6, IRIS1 + 4))}}>
        <Mark size={28} color={A.main} glow={A.glow} />
        <span style={{fontSize: 24, fontWeight: 600, color: INK.text}}>MOE Animate</span><span style={{fontSize: 24, color: INK.faint}}>· Text tools</span>
      </div>
      <Grain amount={0.18} vignette={0.55} />
    </AbsoluteFill>
  );
};
