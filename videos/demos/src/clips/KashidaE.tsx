import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from '../kit/Glass';
import {Grain} from '../kit/Grain';
import {Mark} from '../kit/Logo';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import {MODES, S3, PANEL, stretchAt, modeIndex, clickTrack, KWord, Cursor} from './kashida/shared';

loadMoeFonts();

/** Style E — "Sweep RTL": everything travels right → left, the way Arabic reads. Purple slabs wipe the frame between
 *  beats, the word arrives with a motion trail, the four options are a filmstrip of the real panel that pans left, and
 *  a giant outline marquee runs behind. MOE identity. */
const T1 = 68, T2 = 208; // slab sweeps (content swaps at +18)
const Slabs: React.FC<{f: number; t0: number; W: number; A: (typeof ACCENTS)[AccentName]}> = ({f, t0, W, A}) => (
  <>
    {[A.main, '#3B2585', '#0C0916'].map((c, k) => {
      const p = ramp(f, t0 + k * 3, t0 + k * 3 + 26, EXPO_IN_OUT);
      if (p <= 0 || p >= 1) return null;
      return <div key={k} style={{position: 'absolute', top: 0, bottom: 0, left: mix(p, W, -W * 1.45), width: W * 1.45, background: c,
        boxShadow: k === 0 ? `0 0 80px ${A.glow}` : undefined}} />;
    })}
  </>
);

export const KashidaE: React.FC<{accent?: AccentName}> = ({accent = 'purple'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const M = tall ? 80 : 64;
  const {n, place} = stretchAt(f);
  const scene = f < T1 + 18 ? 1 : f < T2 + 18 ? 2 : 3;

  // S1: the word slides in from the right with a trail; the title rises out of masks, right → left
  const wx = (t: number) => mix(ramp(t, 4, 40, EXPO_OUT), width * 0.9, 0);
  const trail = [3, 2, 1].map((k) => ({dx: wx(f - k * 1.6) - wx(f), o: 0.16 * (4 - k) * (1 - ramp(f, 36, 44))}));
  const mask = (t0: number) => ({translate: `${(1 - ramp(f, t0, t0 + 24, EXPO_OUT)) * 110}% 0`});

  // S2: the filmstrip — card i sits at (i − pos)·pitch; pos moves one card before each option is clicked
  const CW = tall ? 820 : 540, sc = CW / PANEL.w, CH = PANEL.h * sc, pitch = CW + (tall ? 90 : 70);
  let pos = 0;
  for (let i = 1; i < MODES.length; i++) pos += ramp(f, MODES[i].at - 28, MODES[i].at - 13, EXPO_IN_OUT);
  const ct = clickTrack(f, sc, 12);
  const mi = modeIndex(f, 9);
  const stripY = tall ? 640 : 330;

  // marquee
  const mq = `KASHIDA · كشيدة · KASHIDA · كشيدة · KASHIDA · كشيدة · `;
  const mqX = -((f * 4.2) % 2400);

  return (
    <AbsoluteFill style={{background: '#06050A', overflow: 'hidden'}}>
      <div style={{position: 'absolute', right: -width * 0.3, top: -height * 0.2, width: width * 1.2, height: width * 1.0, background: `radial-gradient(closest-side, ${A.glow}, rgba(0,0,0,0))`, opacity: 0.45}} />
      <div style={{position: 'absolute', top: tall ? height * 0.36 : height * 0.33, left: mqX, whiteSpace: 'nowrap', fontFamily: FONT, fontWeight: 800, fontSize: tall ? 380 : 330, lineHeight: 1,
        color: 'transparent', WebkitTextStroke: `1.5px ${A.main}44`, opacity: scene === 2 ? 0.5 : 1} as React.CSSProperties}>{mq}{mq}</div>

      {/* corner label */}
      <div style={{position: 'absolute', top: M, right: M, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT}}>
        <span style={{fontSize: 22, color: INK.faint}}>Text tools ·</span><span style={{fontSize: 22, fontWeight: 600, color: INK.text}}>MOE Animate</span><Mark size={26} color={A.main} glow={A.glow} />
      </div>

      {scene === 1 ? (
        <>
          <div style={{position: 'absolute', top: tall ? 620 : 300, width: '100%', display: 'flex', justifyContent: 'center'}}>
            {trail.map((t, i) => <div key={i} style={{position: 'absolute', translate: `${t.dx}px 0`, opacity: t.o, filter: 'blur(3px)'}}><KWord n={n} place={place} size={tall ? 132 : 126} accentSoft={A.soft} glow={A.glow} /></div>)}
            <div style={{translate: `${wx(f)}px 0`}}><KWord n={n} place={place} size={tall ? 132 : 126} accentSoft={A.soft} glow={A.glow} /></div>
          </div>
          <div style={{position: 'absolute', left: M, bottom: tall ? 520 : M + 70, fontFamily: FONT}}>
            <div style={{overflow: 'hidden'}}><div style={{...mask(30), fontSize: tall ? 150 : 128, fontWeight: 800, color: INK.text, letterSpacing: -4, lineHeight: 1}}>Kashida</div></div>
            <div style={{overflow: 'hidden', marginTop: 10}}><div style={{...mask(38), fontSize: tall ? 38 : 30, color: INK.dim}}>The Arabic stretch — letters stay joined.</div></div>
          </div>
        </>
      ) : null}

      {scene === 2 ? (
        <>
          <div style={{position: 'absolute', top: tall ? 250 : 120, width: '100%', display: 'flex', justifyContent: 'center'}}>
            <KWord n={f >= MODES[0].at - 8 ? n : 0} place={place} size={tall ? 116 : 92} accentSoft={A.soft} glow={A.glow} />
          </div>
          <div style={{position: 'absolute', top: tall ? 430 : 240, width: '100%', height: 50, fontFamily: FONT}}>
            {MODES.map((m, i) => {
              const k = i === mi ? ramp(f, m.at - 12, m.at) : 0;
              return <div key={m.id} style={{position: 'absolute', width: '100%', textAlign: 'center', opacity: k, translate: `${(1 - k) * 60}px 0`, fontSize: tall ? 40 : 30, color: INK.text, fontWeight: 600}}>
                <span style={{color: A.soft, textShadow: `0 0 24px ${A.glow}`}}>{m.label}</span><span style={{color: INK.faint, fontWeight: 400}}> — {m.hint}</span></div>;
            })}
          </div>
          {MODES.map((m, i) => {
            const d = i - pos, cxp = width / 2 + d * pitch, act = Math.max(0, 1 - Math.abs(d));
            return (
              <div key={m.id} style={{position: 'absolute', left: cxp - CW / 2, top: stripY, width: CW, height: CH, scale: String(0.84 + 0.16 * act), opacity: 0.35 + 0.65 * act,
                filter: `blur(${(1 - act) * 3}px)`, WebkitMaskImage: 'linear-gradient(#000 78%, transparent 100%)'} as React.CSSProperties}>
                <Glass accent={A} radius={26} lit={act} style={{width: '100%', height: '100%', overflow: 'hidden'}}>
                  {/* a card shows its option only once the cursor has clicked it */}
                  <Img src={staticFile(`panel/kashida/tight-${MODES[i <= mi ? i : mi].id}.png`)} style={{width: '100%', height: '100%'}} />
                  {i === mi ? <>
                    <div style={{position: 'absolute', left: ct.x, top: ct.y, width: 60, height: 60, translate: '-50% -50%', borderRadius: 99, border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`,
                      scale: String(0.4 + 1.3 * ct.ring), opacity: ct.ringOn ? 1 - ct.ring : 0}} />
                    <div style={{position: 'absolute', left: ct.x, top: ct.y, opacity: Math.min(ramp(f, m.at - 14, m.at - 11), 1 - ramp(f, m.at + 6, m.at + 10))}}><Cursor size={tall ? 52 : 40} press={ct.press} /></div>
                  </> : null}
                </Glass>
                <div style={{position: 'absolute', bottom: -6, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 18, letterSpacing: 3, color: INK.faint}}>{String(i + 1).padStart(2, '0')} / 04</div>
              </div>
            );
          })}
        </>
      ) : null}

      {scene === 3 ? (
        <>
          <div style={{position: 'absolute', top: tall ? 420 : 170, width: '100%', display: 'flex', justifyContent: 'center'}}>
            <div style={{translate: `${(1 - ramp(f, S3 - 4, S3 + 22, EXPO_OUT)) * 300}px 0`}}><KWord n={n} place={place} size={tall ? 136 : 118} accentSoft={A.soft} glow={A.glow} /></div>
          </div>
          <div style={{position: 'absolute', left: M, top: tall ? 820 : 430, fontFamily: FONT}}>
            {['Letters stay', 'joined.'].map((l, i) => (
              <div key={l} style={{overflow: 'hidden'}}><div style={{...mask(S3 + 4 + i * 5), fontSize: tall ? 140 : 112, fontWeight: 800, color: i ? A.soft : INK.text, letterSpacing: -4, lineHeight: 1.02,
                textShadow: i ? `0 0 40px ${A.glow}` : undefined}}>{l}</div></div>
            ))}
            <div style={{overflow: 'hidden', marginTop: 18}}><div style={{...mask(S3 + 16), fontSize: tall ? 34 : 26, color: INK.dim}}>Right · Middle · Left · Every join — one Ctrl+Z</div></div>
          </div>
          <div style={{position: 'absolute', left: M, bottom: M, display: 'flex', alignItems: 'center', gap: 16, opacity: ramp(f, S3 + 22, S3 + 40), fontFamily: FONT}}>
            <Mark size={tall ? 64 : 52} color={A.main} glow={A.glow} />
            <span style={{fontSize: tall ? 46 : 38, fontWeight: 650, color: INK.text}}>MOE Animate</span>
            <span style={{fontSize: tall ? 24 : 19, color: INK.faint, marginLeft: 6}}>for After Effects</span>
          </div>
        </>
      ) : null}

      <Slabs f={f} t0={-12} W={width} A={A} />
      <Slabs f={f} t0={T1} W={width} A={A} />
      <Slabs f={f} t0={T2} W={width} A={A} />
      <Grain amount={0.18} vignette={0.5} />
    </AbsoluteFill>
  );
};
