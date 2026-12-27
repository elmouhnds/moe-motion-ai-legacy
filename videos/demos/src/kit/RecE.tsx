import React from 'react';
import {AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from './Glass';
import {Grain} from './Grain';
import {Mark} from './Logo';
import {Slabs} from './Slabs';
import {Cursor} from './Cursor';
import {ACCENTS, Accent, AccentName, FONT, INK} from './theme';
import {EXPO_OUT, mix, ramp} from './ease';
import {loadMoeFonts} from './fonts';
import {useFitSize} from './fit';

loadMoeFonts();

/** A recording of the real panel (capture/recorder.js): its size in CSS px, the hero rect (the panel's own preview),
 *  the pointer's path per frame [x, y, press, visible] and the captions (marks). */
export type RecData = {id: string; frames: number; w: number; h: number; hero: {x: number; y: number; w: number; h: number};
  track: number[][]; marks: {f: number; label: string; hint: string; mod: string | null}[];
  /** MOE Quick's window: cut to what its page draws, per frame where it changed — [frame, [[x, y, w, h, rTop, rBottom]…]]. */
  shapes?: [number, number[][], number?][]};
export type RecEProps = {accent?: AccentName; rec: RecData; kicker: string; title: [string, string]; sub: string; marquee: string;
  end: [string, string]; endSub: string; plugin?: string;
  /** Draw a sample comp behind the window (See-through): a stand-in for what is open in After Effects, and labelled so. */
  under?: boolean};

/** The window's outline at frame f (capture/recorder.js shapes): the parts as one path, scaled by k, moved by the crop. */
const shapeAt = (rec: RecData, f: number, k: number, c: {x: number; y: number}) => {
  const log = rec.shapes || [];
  let parts: number[][] = [];
  for (const [f0, p] of log) { if (f0 <= f) parts = p; else break; }
  if (!parts.length) return 'path("M0 0 Z")';
  const d = parts.map(([x0, y0, w0, h0, rt0, rb0]) => {
    const x = (x0 - c.x) * k, y = (y0 - c.y) * k, w = w0 * k, h = h0 * k, m = Math.min(w, h) / 2;
    const t = Math.min(rt0 * k, m), b = Math.min(rb0 * k, m);
    return `M${x + t} ${y}H${x + w - t}A${t} ${t} 0 0 1 ${x + w} ${y + t}V${y + h - b}A${b} ${b} 0 0 1 ${x + w - b} ${y + h}H${x + b}A${b} ${b} 0 0 1 ${x} ${y + h - b}V${y + t}A${t} ${t} 0 0 1 ${x + t} ${y}Z`;
  }).join('');
  return `path("${d}")`;
};

/** How solid the window is at frame f: the page's own number for the Windows helper (255 = solid). */
const alphaAt = (rec: RecData, f: number) => { let a = 255; for (const [f0, , x] of rec.shapes || []) { if (f0 <= f) a = x || 255; else break; } return a / 255; };

/** The recorded panel drawn at a scale, cropped to a rect (CSS px of the recording). Clip frame = recording frame. */
const Rec: React.FC<{rec: RecData; k: number; crop?: {x: number; y: number; w: number; h: number}}> = ({rec, k, crop}) => {
  const c = crop || {x: 0, y: 0, w: rec.w, h: rec.h};
  const f = useCurrentFrame();
  return (
    <div style={{position: 'relative', width: c.w * k, height: c.h * k, overflow: 'hidden', clipPath: rec.shapes ? shapeAt(rec, f, k, c) : undefined, opacity: rec.shapes ? alphaAt(rec, f) : 1}}>
      <OffthreadVideo src={staticFile(`rec/${rec.id}.mp4`)} muted style={{position: 'absolute', left: -c.x * k, top: -c.y * k, width: rec.w * k, height: rec.h * k}} />
    </div>
  );
};

/** A sample comp, behind MOE Quick's window. */
const Under: React.FC<{f: number; w: number; h: number}> = ({f, w, h}) => (
  <div style={{position: 'absolute', left: -w * 0.05, top: -h * 0.05, width: w * 1.1, height: h * 1.1, borderRadius: 18, overflow: 'hidden', background: 'linear-gradient(135deg, #ff7a3d, #ff3d77 45%, #5a35ff)'}}>
    {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{position: 'absolute', left: `${-20 + i * 22 + 4 * Math.sin(f / 26 + i)}%`, top: '-20%', width: '9%', height: '140%', rotate: '24deg', background: i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(20,10,60,0.55)'}} />)}
    <div style={{position: 'absolute', right: 14, bottom: 8, fontSize: 15, color: '#fff', opacity: 0.85}}>sample comp</div>
  </div>
);

/**
 * Style E for a tool whose panel has its own live preview: the panel is RECORDED (never redrawn) and plays here.
 *   scene 1  the panel's own preview, big, slides in from the right; the tool's name rises out of masks
 *   scene 2  the recorded panel on a glass card, the pointer's recorded path and clicks, a caption per click
 *   scene 3  the preview again with the end lines and the lockup
 */
export const RecE: React.FC<RecEProps> = ({accent = 'purple', rec, kicker, title, sub, marquee, end, endSub, plugin = 'MOE Animate', under}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A: Accent = ACCENTS[accent];
  // MOE Quick's window has no frame: it is cut to its own drawing, so it sits on the stage with only a shadow
  const Frame: React.FC<{accent: Accent; radius: number; lit?: number; style: React.CSSProperties; children: React.ReactNode}> = rec.shapes
    ? ({style, children}) => <div style={{...style, overflow: 'visible', filter: `drop-shadow(0 22px 40px rgba(0,0,0,0.65)) drop-shadow(0 0 26px ${A.glow})`}}>{children}</div>
    : Glass;
  const tall = height > width * 1.3;
  const M = tall ? 80 : 64;
  const T1 = 60, T2 = rec.frames - 74, S3 = T2 + 18;
  const scene = f < T1 + 18 ? 1 : f < T2 + 18 ? 2 : 3;
  const titleSize = useFitSize(title, tall ? 150 : 112, width - 2 * M - 10, -4 / 150);
  const endSize = useFitSize(end, tall ? 110 : 96, width - 2 * M - 10, -3.5 / 110);
  const mask = (t0: number) => ({translate: `${(1 - ramp(f, t0, t0 + 24, EXPO_OUT)) * 110}% 0`});

  // hero: the panel's own preview
  const SW = width - 2 * M, hk = Math.min(SW / rec.hero.w, (tall ? 760 : 470) / rec.hero.h);
  const HW = rec.hero.w * hk, HH = rec.hero.h * hk, HX = (width - HW) / 2, HY = tall ? 250 : 124;
  const sx = (t: number) => mix(ramp(t, 4, 40, EXPO_OUT), width * 0.95, 0);
  const hero = (
    <Frame accent={A} radius={26} style={{width: HW, height: HH, overflow: 'hidden'}}>
      {under ? <Under f={f} w={HW} h={HH} /> : null}
      <Rec rec={rec} k={hk} crop={rec.hero} />
    </Frame>
  );

  // the panel card: a window on the recorded panel; a tall panel pans with the pointer (a camera that follows the hand)
  const k = tall ? Math.min((width - 2 * M) / rec.w, 2.6) : Math.min(560 / rec.w, 2.2);
  const CW = rec.w * k, FullH = rec.h * k, CH = Math.min(FullH, tall ? 1160 : 860);
  const CX = tall ? (width - CW) / 2 : M, CY = tall ? 230 : Math.max(110, (height - CH) / 2 + 24);
  let fy = 0, fn = 0;
  for (let j = f - 20; j <= f + 20; j++) {const t = rec.track[Math.max(0, Math.min(rec.track.length - 1, j))]; if (t && t[3]) {fy += t[1]; fn++;}}
  const focusY = fn ? fy / fn : rec.hero.y + rec.hero.h / 2;
  const camY = FullH > CH ? Math.max(0, Math.min(FullH - CH, focusY * k - CH * 0.45)) : 0;
  const cardIn = ramp(f, T1 + 14, T1 + 44, EXPO_OUT);
  const tr = rec.track[Math.min(f, rec.track.length - 1)] || [0, 0, 0, 0];
  let lastClick = -1;
  for (let i = 1; i <= Math.min(f, rec.track.length - 1); i++) if (rec.track[i][2] >= 1 && rec.track[i - 1][2] < 1) lastClick = i;
  const ring = lastClick >= 0 ? ramp(f, lastClick, lastClick + 20) : 1;
  const markI = rec.marks.reduce((n, m, i) => (f >= m.f - 2 ? i : n), -1);
  const mk = markI >= 0 ? rec.marks[markI] : null;
  const keyDown = mk && mk.mod && lastClick >= mk.f - 2 ? Math.min(ramp(f, lastClick - 4, lastClick - 1), 1 - ramp(f, lastClick + 6, lastClick + 10)) : 0;
  const keyO = mk && mk.mod ? Math.min(ramp(f, mk.f - 2, mk.f + 4), 1 - ramp(f, mk.f + 26, mk.f + 32)) : 0;
  const textX = tall ? M : CX + CW + 44, textW = tall ? width - 2 * M : width - M - textX;
  // picture-in-picture: when the camera has panned away from the panel's own preview, the preview floats beside the
  // card, so the result of every click stays in sight (same recording, same frame — only cropped)
  const winTop = camY / k, winBot = (camY + CH) / k;
  const heroVis = Math.max(0, Math.min(winBot, rec.hero.y + rec.hero.h) - Math.max(winTop, rec.hero.y)) / rec.hero.h;
  const pipO = Math.max(0, Math.min(1, (0.55 - heroVis) / 0.25)) * cardIn;
  const pk = tall ? Math.min((CW * 0.56) / rec.hero.w, k) : Math.min(textW / rec.hero.w, k), PW = rec.hero.w * pk, PH = rec.hero.h * pk;
  const PX = tall ? CX + CW - PW + 24 : textX, PY = tall ? CY - 44 : CY;
  const textY = tall ? CY + CH + 60 : CY + 20 + Math.min(1, pipO * 2.5) * (PH + 36); // the caption makes room first, then the PiP fades in

  const mqX = -((f * 4.2) % 2600);
  return (
    <AbsoluteFill style={{background: '#06050A', overflow: 'hidden', fontFamily: FONT}}>
      <div style={{position: 'absolute', right: -width * 0.3, top: -height * 0.2, width: width * 1.2, height: width, background: `radial-gradient(closest-side, ${A.glow}, rgba(0,0,0,0))`, opacity: 0.45}} />
      <div style={{position: 'absolute', top: tall ? height * 0.42 : height * 0.36, left: mqX, whiteSpace: 'nowrap', fontWeight: 800, fontSize: tall ? 380 : 330, lineHeight: 1,
        color: 'transparent', WebkitTextStroke: `1.5px ${A.main}44`, opacity: scene === 2 ? 0.28 : 0.9} as React.CSSProperties}>{marquee.repeat(4)}</div>
      <div style={{position: 'absolute', top: tall ? M + 10 : 40, right: M, display: 'flex', alignItems: 'center', gap: 12}}>
        <span style={{fontSize: 22, color: INK.faint}}>{kicker} ·</span><span style={{fontSize: 22, fontWeight: 600, color: INK.text}}>{plugin}</span><Mark size={26} color={A.main} glow={A.glow} />
      </div>

      {scene === 1 ? (
        <>
          <div style={{position: 'absolute', left: HX, top: HY, translate: `${sx(f)}px 0`}}>{hero}</div>
          <div style={{position: 'absolute', left: M, bottom: tall ? 300 : M + 30, maxWidth: width - 2 * M}}>
            {title.map((l, i) => (
              <div key={l} style={{overflow: 'hidden'}}><div style={{...mask(26 + i * 5), fontSize: titleSize, fontWeight: 800, color: i ? A.soft : INK.text, letterSpacing: -4 * titleSize / 150, lineHeight: 1.02,
                textShadow: i ? `0 0 40px ${A.glow}` : undefined}}>{l}</div></div>
            ))}
            <div style={{overflow: 'hidden', marginTop: 14}}><div style={{...mask(38), fontSize: tall ? 38 : 29, color: INK.dim}}>{sub}</div></div>
          </div>
        </>
      ) : null}

      {scene === 2 ? (
        <>
          <div style={{position: 'absolute', left: CX, top: CY, translate: `${(1 - cardIn) * (width - CX)}px 0`}}>
            <Frame accent={A} radius={22} lit={0.45 + 0.55 * (1 - ring)} style={{width: CW, height: CH, overflow: 'hidden'}}>
              {under ? <Under f={f} w={CW} h={CH} /> : null}
              <div style={{translate: `0 ${-camY}px`}}><Rec rec={rec} k={k} /></div>
            </Frame>
            {lastClick >= 0 ? <div style={{position: 'absolute', left: rec.track[lastClick][0] * k, top: rec.track[lastClick][1] * k - camY, width: 64, height: 64, translate: '-50% -50%', borderRadius: 99,
              border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`, scale: String(0.4 + 1.4 * ring), opacity: 1 - ring}} /> : null}
            {tr[3] ? <div style={{position: 'absolute', left: tr[0] * k, top: tr[1] * k - camY}}><Cursor size={tall ? 56 : 44} press={tr[2]} /></div> : null}
            {mk && mk.mod ? <div style={{position: 'absolute', left: tr[0] * k + (tall ? 58 : 46), top: tr[1] * k - camY + (tall ? 50 : 40), opacity: keyO, translate: `0 ${keyDown * 4}px`,
              padding: tall ? '12px 22px' : '9px 17px', borderRadius: 12, fontSize: tall ? 30 : 23, fontWeight: 700, color: keyDown > 0.5 ? '#fff' : INK.text,
              background: keyDown > 0.5 ? `linear-gradient(160deg, ${A.soft}, ${A.main})` : 'rgba(22,18,36,0.92)', border: `1.5px solid ${keyDown > 0.5 ? '#fff' : 'rgba(255,255,255,0.35)'}`,
              boxShadow: `0 ${8 - keyDown * 5}px 0 rgba(0,0,0,0.55), 0 0 ${keyDown * 40}px ${A.glow}`}}>{mk.mod}</div> : null}
          </div>
          {pipO > 0.001 ? <div style={{position: 'absolute', left: PX, top: PY, opacity: pipO, translate: `0 ${(1 - pipO) * 30}px`, scale: String(0.94 + 0.06 * pipO),
            filter: 'drop-shadow(0 24px 40px rgba(0,0,0,0.7))'}}>
            <Frame accent={A} radius={18} lit={0.9} style={{width: PW, height: PH, overflow: 'hidden'}}><Rec rec={rec} k={pk} crop={rec.hero} /></Frame>
          </div> : null}
          <div style={{position: 'absolute', left: textX, top: textY, width: textW, textAlign: tall ? 'center' : 'left'}}>
            {rec.marks.map((m, i) => {
              const q = i === markI ? ramp(f, m.f - 4, m.f + 8, EXPO_OUT) : 0;
              return q > 0 ? <div key={i} style={{position: 'absolute', width: '100%', opacity: q, translate: `${(1 - q) * 60}px 0`}}>
                <div style={{fontSize: tall ? 22 : 18, letterSpacing: 3, color: INK.faint, marginBottom: 10}}>{String(i + 1).padStart(2, '0')} / {String(rec.marks.length).padStart(2, '0')}</div>
                <div style={{fontSize: tall ? 56 : 42, fontWeight: 700, color: A.soft, textShadow: `0 0 26px ${A.glow}`, lineHeight: 1.05}}>{m.label}</div>
                <div style={{fontSize: tall ? 30 : 24, color: INK.dim, marginTop: 12, lineHeight: 1.3}}>{m.hint}</div>
              </div> : null;
            })}
          </div>
        </>
      ) : null}

      {scene === 3 ? (
        <>
          <div style={{position: 'absolute', left: HX, top: HY, translate: `${(1 - ramp(f, S3 - 4, S3 + 22, EXPO_OUT)) * 260}px 0`}}>{hero}</div>
          <div style={{position: 'absolute', left: M, top: HY + HH + (tall ? 110 : 52), maxWidth: width - 2 * M}}>
            {end.map((l, i) => (
              <div key={l} style={{overflow: 'hidden'}}><div style={{...mask(S3 + 4 + i * 5), fontSize: endSize, fontWeight: 800, color: i ? A.soft : INK.text, letterSpacing: -3.5 * endSize / 110, lineHeight: 1.04,
                textShadow: i ? `0 0 40px ${A.glow}` : undefined}}>{l}</div></div>
            ))}
            <div style={{overflow: 'hidden', marginTop: 16}}><div style={{...mask(S3 + 16), fontSize: tall ? 34 : 26, color: INK.dim}}>{endSub}</div></div>
          </div>
          <div style={{position: 'absolute', left: M, bottom: M, display: 'flex', alignItems: 'center', gap: 16, opacity: ramp(f, S3 + 22, S3 + 40)}}>
            <Mark size={tall ? 64 : 52} color={A.main} glow={A.glow} />
            <span style={{fontSize: tall ? 46 : 38, fontWeight: 650, color: INK.text}}>{plugin}</span>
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
export const recFrames = (rec: RecData) => rec.frames;
