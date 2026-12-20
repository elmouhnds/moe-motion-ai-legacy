import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from '../kit/Glass';
import {Grain} from '../kit/Grain';
import {Mark} from '../kit/Logo';
import {ACCENTS, AccentName, FONT, INK} from '../kit/theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp, window4} from '../kit/ease';
import {loadMoeFonts} from '../kit/fonts';
import layout from '../../public/panel/kashida/layout.json';
import {MODES, S2_IN, S2_OUT, S3, FRAMES, BREATHE_PERIOD, ALL_JOINS, stretchAt, modeIndex, joints, breathe, KWord, Cursor} from './kashida/shared';

loadMoeFonts();

/** Style C — "Editorial stat": a black grid page with crop marks and live labels, big numbers that are the tool's own
 *  (the joins `kashida.joints()` finds, lit per mode), the real panel flat beside them, and the Breathe curve with a
 *  bright dot riding it. Accent: acid green. */
const tc = (f: number) => {const s = Math.floor(f / 30), fr = f % 30; return `00:00:${String(s).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;};
const MONO: React.CSSProperties = {fontFamily: FONT, fontSize: 17, letterSpacing: 3, fontWeight: 500, color: INK.faint, fontVariantNumeric: 'tabular-nums'};

export const KashidaC: React.FC<{accent?: AccentName}> = ({accent = 'green'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const M = tall ? 64 : 48;
  const L = tall
    ? {w1: 560, w2: 400, s1: 124, s2: 108, t1: 760, t2: 560, tile1: 112, tile2: 100, titleY: 1000, colY: 720, panelX: 180, panelY: 1010, panelW: 720, curveY: 640, curveH: 380, endY: 1150, lockY: 1640}
    : {w1: 270, w2: 196, s1: 120, s2: 98, t1: 430, t2: 330, tile1: 100, tile2: 86, titleY: 620, colY: 440, panelX: 600, panelY: 430, panelW: 432, curveY: 320, curveH: 260, endY: 650, lockY: 925};
  const on = ramp(f, 0, 16);
  const {n, place} = stretchAt(f);
  const mi = modeIndex(f, 8);
  const up = ramp(f, S2_IN - 6, S2_IN + 22, EXPO_IN_OUT);
  const wordY = mix(up, L.w1, L.w2), wordSize = mix(up, L.s1, L.s2);
  const wordIn = ramp(f, 6, 30);

  // tiles: every join the text has; lit = the joins the current place uses (the tool's own joints())
  const inS2 = f >= MODES[0].at - 8 && f < S3;
  const litSet = joints(f < MODES[0].at - 8 ? 'word' : f < S3 ? MODES[mi].place : 'word');
  const maxN = f < MODES[0].at - 8 ? 3 : f < S3 ? MODES[mi].n : 3;
  const litK = Math.min(1, n / maxN);
  const tilesGone = ramp(f, S2_OUT - 10, S2_OUT + 6, EXPO_IN_OUT);
  const tile = mix(up, L.tile1, L.tile2), gap = tile * 0.14;
  const tilesW = ALL_JOINS.length * tile + (ALL_JOINS.length - 1) * gap;
  const tilesY = mix(up, L.t1, L.t2);
  const found = Math.round(ALL_JOINS.length * ramp(f, 30, 58, EXPO_OUT));

  // S1 title, S2 column, S3 curve + end
  const title = window4(f, 40, 60, S2_IN - 10, S2_IN + 2);
  const col = window4(f, S2_IN + 10, S2_IN + 28, S2_OUT - 10, S2_OUT + 2);
  const pIn = ramp(f, S2_IN + 4, S2_IN + 30, EXPO_OUT), pOut = ramp(f, S2_OUT - 12, S2_OUT + 4, EXPO_IN_OUT);
  const curveOn = ramp(f, S3 - 4, S3 + 20), draw = ramp(f, S3, S3 + 34, EXPO_IN_OUT);
  const end = ramp(f, S3 + 12, S3 + 34), lock = ramp(f, S3 + 22, S3 + 44);

  // panel + cursor (as style A)
  const W = L.panelW, sc = W / layout.tight.w, H = layout.tight.h * sc;
  const btn = (i: number) => {const b = (layout.buttons as Record<string, {x: number; y: number; w: number; h: number}>)[MODES[i].label]; return {x: (b.x + b.w * 0.55) * sc, y: (b.y + b.h * 0.6) * sc};};
  let cx = btn(0).x + 120, cy = btn(0).y + 140, press = 0;
  for (let i = 0; i < MODES.length; i++) {
    const t0 = MODES[i].at - 22, t1 = MODES[i].at - 9;
    const prev = i === 0 ? {x: btn(0).x + 120, y: btn(0).y + 140} : btn(i - 1);
    if (f >= t0) {const k = ramp(f, t0, t1, EXPO_IN_OUT); cx = mix(k, prev.x, btn(i).x); cy = mix(k, prev.y, btn(i).y);}
    press = Math.max(press, window4(f, t1 - 1, t1 + 2, t1 + 4, t1 + 9));
  }
  const ringAt = MODES[mi].at - 9, ring = ramp(f, ringAt, ringAt + 20);

  // the Breathe curve: the same function the word breathes with, over 1.5 cycles
  const cw = width - 2 * M - 40, ch = L.curveH, span = BREATHE_PERIOD * 1.5;
  const px = (k: number) => 20 + (k / span) * cw, py = (v: number) => ch - 30 - (v / 3) * (ch - 70);
  let d = '';
  for (let k = 0; k <= span; k += 1) d += `${k ? 'L' : 'M'}${px(k).toFixed(1)} ${py(breathe(S3 + 4 + k)).toFixed(1)}`;
  const dotK = Math.max(0, Math.min(span, f - S3 - 4)), dotV = breathe(S3 + 4 + dotK);

  const big = (txt: string, size: number, color = A.main) => <span style={{fontSize: size, fontWeight: 700, color, letterSpacing: -size * 0.04, lineHeight: 0.9, textShadow: `0 0 40px ${A.glow}`, fontVariantNumeric: 'tabular-nums'}}>{txt}</span>;
  const lit = MODES[mi] ? joints(MODES[mi].place).length : 0;

  return (
    <AbsoluteFill style={{background: '#040404', overflow: 'hidden'}}>
      {/* page: grid, crop marks, live labels */}
      <AbsoluteFill style={{opacity: on, backgroundImage: 'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)', backgroundSize: '60px 60px', backgroundPosition: 'center'}} />
      <div style={{position: 'absolute', left: '50%', top: wordY, width: width * 1.1, height: width * 0.6, translate: '-50% -50%', background: `radial-gradient(closest-side, ${A.main}22, transparent)`, opacity: on}} />
      {[[M - 20, M - 20, 1, 1], [width - M + 20, M - 20, -1, 1], [M - 20, height - M + 20, 1, -1], [width - M + 20, height - M + 20, -1, -1]].map(([x, y, sx, sy], i) => (
        <div key={i} style={{position: 'absolute', left: x, top: y, width: 22, height: 22, opacity: on, borderLeft: sx > 0 ? '1.5px solid rgba(255,255,255,0.4)' : undefined, borderRight: sx < 0 ? '1.5px solid rgba(255,255,255,0.4)' : undefined,
          borderTop: sy > 0 ? '1.5px solid rgba(255,255,255,0.4)' : undefined, borderBottom: sy < 0 ? '1.5px solid rgba(255,255,255,0.4)' : undefined, translate: `${sx > 0 ? 0 : -22}px ${sy > 0 ? 0 : -22}px`}} />
      ))}
      <div style={{...MONO, position: 'absolute', left: M + 10, top: M + 8, opacity: on}}>MOE ANIMATE — TEXT TOOLS</div>
      <div style={{...MONO, position: 'absolute', right: M + 10, top: M + 8, opacity: on}}><span style={{color: A.main}}>01</span> / KASHIDA</div>
      <div style={{...MONO, position: 'absolute', left: M + 10, bottom: M + 8, opacity: on}}>{tc(f)}</div>
      <div style={{...MONO, position: 'absolute', right: M + 10, bottom: M + 8, opacity: on}}>MOE KASHIDA <span style={{color: INK.text}}>{n.toFixed(2)}</span></div>

      {/* the word */}
      <div style={{position: 'absolute', top: wordY, width: '100%', display: 'flex', justifyContent: 'center', translate: '0 -50%', opacity: wordIn, filter: `blur(${(1 - wordIn) * 12}px)`}}>
        <KWord n={n} place={place} size={wordSize} accentSoft={A.main} glow={A.glow} />
      </div>

      {/* the joins, as tiles (right to left, like the word) */}
      <div dir="rtl" style={{position: 'absolute', top: tilesY, left: (width - tilesW) / 2, width: tilesW, display: 'flex', gap, opacity: 1 - tilesGone}}>
        {ALL_JOINS.map((j, i) => {
          const app = ramp(f, 30 + i * 4, 44 + i * 4);
          const isLit = litSet.includes(j.at) ? litK : 0;
          return (
            <div key={j.at} style={{width: tile, height: tile, borderRadius: tile * 0.16, position: 'relative', opacity: app, scale: String(0.85 + 0.15 * app),
              background: isLit > 0 ? `rgba(182,255,59,${0.08 + 0.85 * isLit})` : 'rgba(255,255,255,0.035)', border: `1.5px solid ${isLit > 0.3 ? A.soft : 'rgba(255,255,255,0.16)'}`,
              boxShadow: isLit > 0 ? `0 0 ${36 * isLit}px ${A.glow}` : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <span style={{fontFamily: FONT, fontSize: tile * 0.34, fontWeight: 600, color: isLit > 0.5 ? '#0A1200' : INK.dim}}>{j.pair}</span>
              <span style={{position: 'absolute', top: tile * 0.08, left: tile * 0.1, fontFamily: FONT, fontSize: tile * 0.13, color: isLit > 0.5 ? '#0A1200' : INK.faint, letterSpacing: 1}} dir="ltr">{String(i + 1).padStart(2, '0')}</span>
            </div>
          );
        })}
      </div>

      {/* S1: title left, the count right */}
      <div style={{position: 'absolute', top: L.titleY, left: M + 22, opacity: title, translate: `0 ${(1 - title) * 22}px`, fontFamily: FONT}}>
        <div style={{fontSize: tall ? 104 : 86, fontWeight: 700, color: INK.text, letterSpacing: -2, lineHeight: 1}}>Kashida</div>
        <div style={{fontSize: tall ? 34 : 27, color: INK.dim, marginTop: 14, lineHeight: 1.35}}>The Arabic stretch —<br />letters stay joined.</div>
      </div>
      <div style={{position: 'absolute', top: tall ? L.titleY + 240 : L.titleY - 24, right: M + 22, textAlign: 'right', opacity: title, fontFamily: FONT}}>
        {big(String(found), tall ? 230 : 190)}
        <div style={{...MONO, fontSize: tall ? 22 : 18, marginTop: 10}}>JOINS CAN STRETCH</div>
      </div>

      {/* S2: where in the word + the count lit, beside the real panel */}
      <div style={{position: 'absolute', top: L.colY, left: M + 22, opacity: col, fontFamily: FONT}}>
        <div style={MONO}>WHERE IN THE WORD</div>
        <div style={{position: 'relative', height: tall ? 92 : 78, marginTop: 10}}>
          {MODES.map((m, i) => <div key={m.id} style={{position: 'absolute', whiteSpace: 'nowrap', opacity: i === mi && inS2 ? ramp(f, m.at - 9, m.at) : 0, fontSize: tall ? 80 : 62, fontWeight: 700, color: INK.text, letterSpacing: -1.5}}>{m.label}</div>)}
        </div>
        <div style={{fontSize: tall ? 30 : 24, color: INK.dim, marginTop: 4}}>{MODES[mi].hint} of each word</div>
        <div style={{marginTop: tall ? 40 : 34, display: tall ? 'none' : 'block'}}>
          {big(String(lit), 170)}{big(` / ${ALL_JOINS.length}`, 80, INK.faint)}
          <div style={{...MONO, marginTop: 12}}>JOINS STRETCHED</div>
        </div>
      </div>
      {tall ? (
        <div style={{position: 'absolute', top: L.colY + 30, right: M + 22, textAlign: 'right', opacity: col}}>
          {big(String(lit), 170)}{big(` / ${ALL_JOINS.length}`, 80, INK.faint)}
          <div style={{...MONO, marginTop: 12}}>JOINS STRETCHED</div>
        </div>
      ) : null}
      <div style={{position: 'absolute', left: L.panelX, top: L.panelY, width: W, height: H, opacity: pIn * (1 - pOut), translate: `${(1 - pIn) * 40}px 0`,
        WebkitMaskImage: tall ? 'linear-gradient(#000 78%, transparent 100%)' : 'linear-gradient(#000 80%, transparent 100%)'}}>
        <Glass accent={A} radius={20} lit={0.5} style={{width: '100%', height: '100%', overflow: 'hidden'}}>
          {MODES.map((m, i) => <Img key={m.id} src={staticFile(`panel/kashida/tight-${m.id}.png`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: i === mi ? 1 : 0, borderRadius: 20}} />)}
          <div style={{position: 'absolute', left: btn(mi).x, top: btn(mi).y, width: 34 * sc, height: 34 * sc, translate: '-50% -50%', borderRadius: 999,
            border: `3px solid ${A.main}`, boxShadow: `0 0 24px ${A.glow}`, scale: String(0.4 + ring * 1.3), opacity: (1 - ring) * (f >= ringAt ? 1 : 0)}} />
          <div style={{position: 'absolute', left: cx, top: cy, opacity: window4(f, MODES[0].at - 30, MODES[0].at - 20, S2_OUT - 14, S2_OUT - 4)}}><Cursor size={tall ? 52 : 38} press={press} /></div>
        </Glass>
        <div style={{...MONO, position: 'absolute', top: -30, left: 4}}>THE PANEL · MOE ANIMATE</div>
      </div>

      {/* S3: the Breathe curve, the same function the word breathes with */}
      <div style={{position: 'absolute', left: M + 20, top: L.curveY, width: cw + 40, height: ch, opacity: curveOn}}>
        <div style={{...MONO, position: 'absolute', top: 0, left: 20}}>MOE KASHIDA · BREATHE (LOOP)</div>
        <svg width={cw + 40} height={ch} style={{overflow: 'visible'}}>
          <line x1={20} x2={cw + 20} y1={py(0)} y2={py(0)} stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <line x1={20} x2={cw + 20} y1={py(3)} y2={py(3)} stroke="rgba(255,255,255,0.10)" strokeWidth="1.5" strokeDasharray="4 8" />
          <path d={d} fill="none" stroke={A.main} strokeWidth="10" opacity="0.25" style={{filter: 'blur(8px)'}} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
          <path d={d} fill="none" stroke={A.main} strokeWidth="3.5" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
          <circle cx={px(dotK)} cy={py(dotV)} r={22} fill={A.main} opacity={0.25 * draw} style={{filter: 'blur(6px)'}} />
          <circle cx={px(dotK)} cy={py(dotV)} r={9} fill="#fff" opacity={draw} />
        </svg>
      </div>
      <div style={{position: 'absolute', top: L.endY, left: M + 22, opacity: end, translate: `0 ${(1 - end) * 22}px`, fontFamily: FONT, display: 'flex', alignItems: 'baseline', gap: 26, flexWrap: 'wrap'}}>
        {big('0', tall ? 260 : 210)}
        <span style={{fontSize: tall ? 76 : 60, fontWeight: 700, color: INK.text, letterSpacing: -1.5, lineHeight: 1}}>broken<br />letters.</span>
      </div>
      <div style={{position: 'absolute', top: L.lockY, left: M + 22, right: M + 22, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: lock, fontFamily: FONT}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <Mark size={tall ? 60 : 48} color={A.main} glow={A.glow} />
          <span style={{fontSize: tall ? 46 : 38, fontWeight: 650, color: INK.text}}>MOE Animate</span>
        </div>
        <span style={{...MONO, fontSize: tall ? 22 : 18}}>FOR AFTER EFFECTS</span>
      </div>
      <Grain amount={0.16} vignette={0.45} />
    </AbsoluteFill>
  );
};
export const KASHIDA_C_FRAMES = FRAMES;
