import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig, interpolate} from 'remotion';
import {Stage} from '../kit/Stage';
import {Glass} from '../kit/Glass';
import {Mark} from '../kit/Logo';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, SINE_IN_OUT, mix, ramp, window4} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import layout from '../../public/panel/kashida/layout.json';
// The tool's own maths (extension/features/text/kashida.js): the same function the After Effects expression runs.
import kashida from '../../../../extension/features/text/kashida.js';

loadMoeFonts();
const TEXT = 'حركة جميلة';
type Place = 'start' | 'middle' | 'word' | 'all';
const MODES: {id: string; label: string; place: Place; n: number; at: number; hint: string}[] = [
  {id: 'right', label: 'Right', place: 'start', n: 3, at: 100, hint: 'the first join'},
  {id: 'middle', label: 'Middle', place: 'middle', n: 3, at: 130, hint: 'the middle join'},
  {id: 'left', label: 'Left', place: 'word', n: 3, at: 160, hint: 'the last join'},
  {id: 'all', label: 'Every join', place: 'all', n: 1.5, at: 190, hint: 'all of them'},
];
const S2_IN = 86, S2_OUT = 226, S3 = 230;

/** Stretch amount + place at a frame: S1 grows Left to 5; S2 collapses and regrows for each mode; S3 breathes. */
function stretchAt(f: number): {n: number; place: Place} {
  if (f < MODES[0].at) {
    const n = 3 * ramp(f, 26, 72, EXPO_IN_OUT) * (1 - ramp(f, MODES[0].at - 8, MODES[0].at, EXPO_IN_OUT));
    return {n, place: 'word'};
  }
  if (f < S3) {
    let i = MODES.length - 1;
    while (i > 0 && f < MODES[i].at) i--;
    const m = MODES[i], next = MODES[i + 1];
    const end = next ? next.at : S3;
    const grow = ramp(f, m.at, m.at + 13, EXPO_IN_OUT), shrink = ramp(f, end - 6, end, EXPO_IN_OUT);
    return {n: m.n * grow * (1 - shrink), place: m.place};
  }
  const t = (f - S3 - 4) / 60; // Breathe (loop) — the slider's loopOut("cycle"): a slow breath
  return {n: f < S3 + 4 ? 0 : 3 * (0.5 - 0.5 * Math.cos(2 * Math.PI * Math.max(0, t))), place: 'word'};
}

const KWord: React.FC<{n: number; place: Place; size: number; accentSoft: string; glow: string}> = ({n, place, size, accentSoft, glow}) => {
  const s: string = kashida.stretch(TEXT, n, place, 'all');
  const runs = s.split(/(ـ+)/).filter(Boolean);
  return (
    <div dir="rtl" style={{fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1, color: INK.text, whiteSpace: 'nowrap', textShadow: '0 0 40px rgba(255,255,255,0.12)'}}>
      {runs.map((r, i) => (r[0] === 'ـ' ? <span key={i} style={{color: accentSoft, textShadow: `0 0 18px ${glow}, 0 0 44px ${glow}`}}>{r}</span> : <span key={i}>{r}</span>))}
    </div>
  );
};

const Cursor: React.FC<{size: number; press: number}> = ({size, press}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{scale: String(1 - 0.12 * press), filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))', transformOrigin: '3px 2px'}}>
    <path d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.6 20 L10.7 13.6 L17 13.4 Z" fill="#fff" stroke="#0b0b10" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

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
export const KASHIDA_FRAMES = 285;
void SINE_IN_OUT;
