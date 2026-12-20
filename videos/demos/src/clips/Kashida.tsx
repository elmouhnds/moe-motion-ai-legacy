import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {Stage} from '../kit/Stage';
import {Glass} from '../kit/Glass';
import {Mark} from '../kit/Logo';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp, window4} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import layout from '../../public/panel/kashida/layout.json';
import {MODES, S2_IN, S2_OUT, S3, FRAMES, stretchAt, KWord, Cursor} from './kashida/shared';

loadMoeFonts();

export const Kashida: React.FC<{accent?: AccentName}> = ({accent = 'purple'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const L = tall
    ? {wordY1: 780, wordY2: 520, wordY3: 700, size1: 128, size2: 112, size3: 124, capY: 290, panelW: 900, panelTop: 640, headY: 1020, endY: 980, lockY: 1500}
    : {wordY1: 410, wordY2: 262, wordY3: 330, size1: 128, size2: 100, size3: 118, capY: 46, panelW: 720, panelTop: 360, headY: 610, endY: 520, lockY: 800};

  const {n, place} = stretchAt(f);
  // the word: S1 centre → S2 top → S3 centre
  const up = ramp(f, S2_IN - 6, S2_IN + 22, EXPO_IN_OUT), back = ramp(f, S2_OUT - 4, S2_OUT + 22, EXPO_IN_OUT);
  const wordY = mix(back, mix(up, L.wordY1, L.wordY2), L.wordY3);
  const wordSize = mix(back, mix(up, L.size1, L.size2), L.size3);
  const wordIn = ramp(f, 6, 34);

  // the meter under the word (the panel's own stretch bar)
  const meter = Math.min(1, n / 3);

  // S1 headline
  const h1 = window4(f, 40, 62, 78, 92);
  // S2 caption + panel
  const cap = window4(f, S2_IN + 8, S2_IN + 26, S2_OUT - 10, S2_OUT + 2);
  const pIn = ramp(f, S2_IN, S2_IN + 34, EXPO_OUT), pOut = ramp(f, S2_OUT - 12, S2_OUT + 10, EXPO_IN_OUT);
  let mi = 0;
  for (let i = 0; i < MODES.length; i++) if (f >= MODES[i].at - 8) mi = i;
  const W = L.panelW, scale = W / layout.tight.w, H = layout.tight.h * scale;
  const btn = (i: number) => {const b = (layout.buttons as Record<string, {x: number; y: number; w: number; h: number}>)[MODES[i].label]; return {x: (b.x + b.w * 0.55) * scale, y: (b.y + b.h * 0.6) * scale};};
  // the cursor glides to the next button and clicks it 8 frames before its mode starts
  let cx = btn(0).x + 140, cy = btn(0).y + 160, press = 0;
  for (let i = 0; i < MODES.length; i++) {
    const t0 = MODES[i].at - 22, t1 = MODES[i].at - 9;
    const prev = i === 0 ? {x: btn(0).x + 140, y: btn(0).y + 160} : btn(i - 1);
    if (f >= t0) {const k = ramp(f, t0, t1, EXPO_IN_OUT); cx = mix(k, prev.x, btn(i).x); cy = mix(k, prev.y, btn(i).y);}
    press = Math.max(press, window4(f, t1 - 1, t1 + 2, t1 + 4, t1 + 9));
  }
  const ringAt = MODES[mi].at - 9, ring = ramp(f, ringAt, ringAt + 20);
  const cursorOn = window4(f, MODES[0].at - 30, MODES[0].at - 20, S2_OUT - 14, S2_OUT - 4);

  // S3 end
  const endLine = ramp(f, S3 + 6, S3 + 30), lock = ramp(f, S3 + 18, S3 + 42);
  const chip = window4(f, 10, 34, S2_IN - 10, S2_IN + 4);

  return (
    <Stage accent={A} bloomY={tall ? 0.42 : 0.4}>
      {/* top chip: the plugin + page */}
      <div style={{position: 'absolute', top: tall ? 170 : 64, width: '100%', display: 'flex', justifyContent: 'center', opacity: chip, translate: `0 ${(1 - chip) * 14}px`}}>
        <Glass accent={A} radius={999} lit={0.4} style={{padding: '12px 26px', display: 'flex', alignItems: 'center', gap: 14}}>
          <Mark size={26} color={A.main} glow={A.glow} />
          <span style={{fontFamily: FONT, fontSize: 24, fontWeight: 500, color: INK.text, letterSpacing: 0.4}}>MOE Animate <span style={{color: INK.faint}}>·</span> <span style={{color: INK.dim}}>Text tools</span></span>
        </Glass>
      </div>

      {/* S2 caption: where in the word */}
      <div style={{position: 'absolute', top: L.capY, width: '100%', textAlign: 'center', opacity: cap, fontFamily: FONT}}>
        <div style={{fontSize: tall ? 26 : 20, letterSpacing: 5, color: INK.faint, fontWeight: 500}}>WHERE IN THE WORD</div>
        <div style={{position: 'relative', height: tall ? 70 : 54, marginTop: 6}}>
          {MODES.map((m, i) => {
            const on = window4(f, m.at - 9, m.at + 1, (MODES[i + 1]?.at ?? 999) - 9, (MODES[i + 1]?.at ?? 999) - 3);
            return (
              <div key={m.id} style={{position: 'absolute', width: '100%', opacity: on, translate: `0 ${(1 - on) * 16}px`, fontSize: tall ? 56 : 42, fontWeight: 600, color: INK.text}}>
                <span style={{color: A.soft, textShadow: `0 0 24px ${A.glow}`}}>{m.label}</span><span style={{color: INK.faint, fontWeight: 400}}> — {m.hint}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* the word (the real kashida maths) + its stretch meter */}
      <div style={{position: 'absolute', top: wordY, left: 0, width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', translate: '0 -50%',
        opacity: wordIn, filter: `blur(${(1 - wordIn) * 14}px)`}}>
        <KWord n={n} place={place} size={wordSize} accentSoft={A.soft} glow={A.glow} />
        <div style={{marginTop: wordSize * 0.42, width: wordSize * 2.2, height: 4, borderRadius: 4, background: 'rgba(255,255,255,0.10)', overflow: 'hidden', opacity: 1 - up * 0.7}}>
          <div style={{width: `${meter * 100}%`, height: '100%', marginLeft: 'auto', background: A.main, boxShadow: `0 0 16px ${A.glow}`}} />
        </div>
      </div>

      {/* S1 headline */}
      <div style={{position: 'absolute', top: L.headY, width: '100%', textAlign: 'center', fontFamily: FONT, opacity: h1, translate: `0 ${(1 - ramp(f, 40, 66)) * 26}px`}}>
        <div style={{fontSize: tall ? 110 : 88, fontWeight: 700, color: INK.text, letterSpacing: -2}}>Kashida</div>
        <div style={{fontSize: tall ? 40 : 32, fontWeight: 400, color: INK.dim, marginTop: 10}}>The Arabic stretch — letters stay joined.</div>
      </div>

      {/* S2: the real panel (browser preview, mock host) floating at an angle */}
      <div style={{position: 'absolute', top: L.panelTop, left: (width - W) / 2, width: W, height: H, perspective: 1800,
        opacity: pIn * (1 - pOut), filter: `blur(${pOut * 10}px)`,
        WebkitMaskImage: `linear-gradient(#000 ${tall ? 80 : 62}%, transparent ${tall ? 100 : 82}%)`}}>
        <div style={{width: '100%', height: '100%', transformStyle: 'preserve-3d',
          rotate: `x ${mix(pIn, 30, 12) + pOut * 8}deg`, translate: `0 ${(1 - pIn) * 260 + pOut * 120}px`}}>
          <Glass accent={A} radius={30} style={{width: '100%', height: '100%', overflow: 'hidden', rotate: `y ${mix(pIn, -10, 0) + Math.sin((f / 30) * 0.9) * 1.6}deg`}}>
            {MODES.map((m, i) => (
              <Img key={m.id} src={staticFile(`panel/kashida/tight-${m.id}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: i === mi ? 1 : 0, borderRadius: 30}} />
            ))}
            {/* click ring on the pressed button */}
            <div style={{position: 'absolute', left: btn(mi).x, top: btn(mi).y, width: 70 * scale / 2, height: 70 * scale / 2, translate: '-50% -50%', borderRadius: 999,
              border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`, scale: String(0.4 + ring * 1.3), opacity: (1 - ring) * (f >= ringAt ? 1 : 0)}} />
            <div style={{position: 'absolute', left: cx, top: cy, opacity: cursorOn}}><Cursor size={tall ? 54 : 42} press={press} /></div>
          </Glass>
        </div>
      </div>

      {/* S3 end: the promise + the lockup */}
      <div style={{position: 'absolute', top: L.endY, width: '100%', textAlign: 'center', fontFamily: FONT, opacity: endLine, translate: `0 ${(1 - endLine) * 24}px`}}>
        <div style={{fontSize: tall ? 84 : 66, fontWeight: 650, color: INK.text, letterSpacing: -1.5}}>Letters stay joined.</div>
        <div style={{fontSize: tall ? 36 : 28, color: INK.dim, marginTop: 14}}>Right · Middle · Left · Every join — one Ctrl+Z</div>
      </div>
      <div style={{position: 'absolute', top: L.lockY, width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 22, opacity: lock, scale: String(interpolate(lock, [0, 1], [0.94, 1]))}}>
        <Mark size={tall ? 84 : 70} color={A.main} glow={A.glow} />
        <div style={{fontFamily: FONT}}>
          <div style={{fontSize: tall ? 58 : 48, fontWeight: 650, color: INK.text, lineHeight: 1}}>MOE Animate</div>
          <div style={{fontSize: tall ? 26 : 21, color: INK.faint, marginTop: 8, letterSpacing: 1}}>for After Effects</div>
        </div>
      </div>
    </Stage>
  );
};
export const KASHIDA_FRAMES = FRAMES;
