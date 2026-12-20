import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Glass} from './Glass';
import {Grain} from './Grain';
import {Mark} from './Logo';
import {Slabs} from './Slabs';
import {Cursor} from './Cursor';
import {ACCENTS, Accent, AccentName, FONT, INK} from './theme';
import {EXPO_IN_OUT, EXPO_OUT, mix, ramp} from './ease';
import {loadMoeFonts} from './fonts';

loadMoeFonts();

/**
 * Style E ("Sweep RTL", the owner's choice) as a template for one tool:
 *   scene 1  the stage slides in from the right with a trail; the tool's name rises out of masks
 *   scene 2  the stage stays; the REAL panel (a capture) slides in, the cursor rests on the tool's button (the panel's
 *            own hover) and clicks (a modifier key when the tool has one), its own result toast slides in, the stage changes
 *   scene 3  the stage's result; two end lines and the lockup
 * Slabs wipe right → left between scenes; a giant outline marquee runs behind.
 */
export type Box = {x: number; y: number; w: number; h: number};
export type PanelShots = {dir: string; w: number; h: number; buttons: Record<string, Box>; idle: string; toastW: Record<string, number>};
/** lit: the panel's capture with this button under the pointer (hover); toast: the panel's own answer to the run. */
/** One click on the panel. `double`: a double-click (two presses, two rings). `toast`: the panel's answer, if the click runs a tool. */
export type Step = {at: number; button: string; mod?: 'Shift' | 'Alt'; double?: boolean; caption: string; hint: string; lit: string; toast?: string};
export type StageArgs = {f: number; p: number[]; w: number; tall: boolean; A: Accent; scene: number};
export type ClipEProps = {
  accent?: AccentName; kicker: string; title: [string, string]; sub: string; marquee: string;
  panel: PanelShots; steps: Step[]; stage: (o: StageArgs) => React.ReactNode; stageH: (tall: boolean) => number;
  end: [string, string]; endSub: string; plugin?: string;
};

export const T1 = 60;
export const clipTimes = (steps: Step[]) => {const T2 = steps[steps.length - 1].at + 64; return {T1, T2, S3: T2 + 18, frames: T2 + 18 + 56};};
/** A step's progress on the stage: it starts two frames after the click. */
export const stepP = (f: number, at: number) => ramp(f, at + 2, at + 24, EXPO_IN_OUT);

export const ClipE: React.FC<ClipEProps> = ({accent = 'purple', kicker, title, sub, marquee, panel, steps, stage, stageH, end, endSub, plugin = 'MOE Animate'}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const A = ACCENTS[accent];
  const tall = height > width * 1.3;
  const M = tall ? 80 : 64;
  const {T2, S3} = clipTimes(steps);
  const scene = f < T1 + 18 ? 1 : f < T2 + 18 ? 2 : 3;
  const p = steps.map((s) => stepP(f, s.at));
  const mask = (t0: number) => ({translate: `${(1 - ramp(f, t0, t0 + 24, EXPO_OUT)) * 110}% 0`});

  // the stage: same place in every scene (the slabs hide the swaps); scene 1 brings it in from the right with a trail
  const SW = width - 2 * M, SY = tall ? 250 : 124, SH = stageH(tall);
  const sx = (t: number) => mix(ramp(t, 4, 40, EXPO_OUT), width * 0.95, 0);
  const trail = [3, 2, 1].map((k) => ({dx: sx(f - k * 1.6) - sx(f), o: 0.14 * (4 - k) * (1 - ramp(f, 36, 44))}));
  const stageEl = stage({f, p, w: SW, tall, A, scene});

  // the panel card (scene 2)
  const CW = tall ? 700 : 460, sc = CW / panel.w, CH = panel.h * sc;
  const CX = tall ? (width - CW) / 2 : M, CY = tall ? SY + SH + 70 : SY + SH + 56;
  const cardIn = ramp(f, T1 + 20, T1 + 50, EXPO_OUT);
  const bAt = (s: Step) => {const b = panel.buttons[s.button]; return {x: (b.x + b.w * 0.56) * sc, y: (b.y + b.h * 0.62) * sc};};
  const rest = {x: CW * 0.92, y: CH * 1.08};
  let cx = rest.x, cy = rest.y, press = 0, cur = -1;
  steps.forEach((s, i) => {
    const prev = i ? bAt(steps[i - 1]) : rest, b = bAt(s);
    if (f >= s.at - 20) {const k = ramp(f, s.at - 20, s.at - 3, EXPO_IN_OUT); cx = mix(k, prev.x, b.x); cy = mix(k, prev.y, b.y); cur = i;}
    press = Math.max(press, Math.min(ramp(f, s.at - 2, s.at + 1), 1 - ramp(f, s.at + 3, s.at + 8)));
    if (s.double) press = Math.max(press, Math.min(ramp(f, s.at + 7, s.at + 9), 1 - ramp(f, s.at + 11, s.at + 15)));
  });
  const clicked = steps.reduce((n, s, i) => (f >= s.at ? i : n), -1);
  const step = cur >= 0 ? steps[cur] : steps[0];
  // the panel lights a button under a resting pointer (its own hover style, captured): from arrival until the cursor leaves
  const hover = cur >= 0 && f >= step.at - 4 && f < T2 - 6 ? step.lit : panel.idle;
  const ring = clicked >= 0 ? ramp(f, steps[clicked].at, steps[clicked].at + 20) : 0;
  const cursorO = Math.min(ramp(f, steps[0].at - 26, steps[0].at - 20), 1 - ramp(f, T2 - 8, T2));
  const keyO = step.mod ? Math.min(ramp(f, step.at - 18, step.at - 12), 1 - ramp(f, step.at + 12, step.at + 18)) : 0;
  const keyDown = step.mod ? Math.min(ramp(f, step.at - 6, step.at - 3), 1 - ramp(f, step.at + 6, step.at + 10)) : 0;

  const mqX = -((f * 4.2) % 2600);
  // steps that share a caption (pick a mode, then run it) count as one
  const groupOf = (i: number) => steps.slice(0, i + 1).filter((s, j) => !j || s.caption !== steps[j - 1].caption).length - 1;
  const multi = groupOf(steps.length - 1) > 0;
  const textX = tall ? M : CX + CW + 40, textW = tall ? width - 2 * M : width - M - textX;
  const textY = tall ? CY + CH + 56 : CY + 6;

  return (
    <AbsoluteFill style={{background: '#06050A', overflow: 'hidden', fontFamily: FONT}}>
      <div style={{position: 'absolute', right: -width * 0.3, top: -height * 0.2, width: width * 1.2, height: width, background: `radial-gradient(closest-side, ${A.glow}, rgba(0,0,0,0))`, opacity: 0.45}} />
      <div style={{position: 'absolute', top: tall ? height * 0.42 : height * 0.36, left: mqX, whiteSpace: 'nowrap', fontWeight: 800, fontSize: tall ? 380 : 330, lineHeight: 1,
        color: 'transparent', WebkitTextStroke: `1.5px ${A.main}44`, opacity: scene === 2 ? 0.28 : 0.9} as React.CSSProperties}>{marquee.repeat(4)}</div>

      <div style={{position: 'absolute', top: tall ? M + 10 : 40, right: M, display: 'flex', alignItems: 'center', gap: 12}}>
        <span style={{fontSize: 22, color: INK.faint}}>{kicker} ·</span><span style={{fontSize: 22, fontWeight: 600, color: INK.text}}>{plugin}</span><Mark size={26} color={A.main} glow={A.glow} />
      </div>

      {/* stage */}
      <div style={{position: 'absolute', left: M, top: SY}}>
        {scene === 1 ? trail.map((t, i) => <div key={i} style={{position: 'absolute', translate: `${t.dx}px 0`, opacity: t.o, filter: 'blur(3px)'}}>{stageEl}</div>) : null}
        <div style={{translate: `${scene === 1 ? sx(f) : scene === 3 ? (1 - ramp(f, S3 - 4, S3 + 22, EXPO_OUT)) * 260 : 0}px 0`}}>{stageEl}</div>
      </div>

      {scene === 1 ? (
        <div style={{position: 'absolute', left: M, bottom: tall ? 300 : M + 40}}>
          {title.map((l, i) => (
            <div key={l} style={{overflow: 'hidden'}}><div style={{...mask(26 + i * 5), fontSize: tall ? 150 : 112, fontWeight: 800, color: i ? A.soft : INK.text, letterSpacing: -4, lineHeight: 1.02,
              textShadow: i ? `0 0 40px ${A.glow}` : undefined}}>{l}</div></div>
          ))}
          <div style={{overflow: 'hidden', marginTop: 14}}><div style={{...mask(38), fontSize: tall ? 38 : 29, color: INK.dim}}>{sub}</div></div>
        </div>
      ) : null}

      {scene === 2 ? (
        <>
          <div style={{position: 'absolute', left: CX, top: CY, width: CW, height: CH, translate: `${(1 - cardIn) * (width - CX)}px 0`}}>
            <Glass accent={A} radius={22} lit={0.4 + 0.6 * ring} style={{width: '100%', height: '100%', overflow: 'hidden'}}>
              <Img src={staticFile(`${panel.dir}/${hover}.png`)} style={{width: '100%', height: '100%'}} />
            </Glass>
            {clicked >= 0 ? <div style={{position: 'absolute', left: bAt(steps[clicked]).x, top: bAt(steps[clicked]).y, width: 64, height: 64, translate: '-50% -50%', borderRadius: 99,
              border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`, scale: String(0.4 + 1.4 * ring), opacity: 1 - ring}} /> : null}
            {clicked >= 0 && steps[clicked].double && f >= steps[clicked].at + 8 ? (() => {const r2 = ramp(f, steps[clicked].at + 8, steps[clicked].at + 28); return <div style={{position: 'absolute', left: bAt(steps[clicked]).x, top: bAt(steps[clicked]).y, width: 64, height: 64, translate: '-50% -50%', borderRadius: 99,
              border: `3px solid ${A.soft}`, boxShadow: `0 0 24px ${A.glow}`, scale: String(0.4 + 1.4 * r2), opacity: 1 - r2}} />;})() : null}
            <div style={{position: 'absolute', left: cx, top: cy, opacity: cursorO}}><Cursor size={tall ? 56 : 42} press={press} /></div>
            {step.mod ? <div style={{position: 'absolute', left: cx + (tall ? 58 : 44), top: cy + (tall ? 50 : 38), opacity: keyO * cursorO, translate: `0 ${keyDown * 4}px`,
              padding: tall ? '12px 22px' : '9px 17px', borderRadius: 12, fontSize: tall ? 30 : 23, fontWeight: 700, color: keyDown > 0.5 ? '#fff' : INK.text,
              background: keyDown > 0.5 ? `linear-gradient(160deg, ${A.soft}, ${A.main})` : 'rgba(22,18,36,0.92)', border: `1.5px solid ${keyDown > 0.5 ? '#fff' : 'rgba(255,255,255,0.35)'}`,
              boxShadow: `0 ${8 - keyDown * 5}px 0 rgba(0,0,0,0.55), 0 0 ${keyDown * 40}px ${A.glow}`}}>{step.mod}</div> : null}
          </div>
          {/* caption + the panel's own toast */}
          <div style={{position: 'absolute', left: textX, top: textY, width: textW, textAlign: tall ? 'center' : 'left'}}>
            {steps.map((s, i) => {
              // a caption shared by consecutive steps (pick a mode, then run it) stays put instead of sliding in again
              let i0 = i; while (i0 > 0 && steps[i0 - 1].caption === s.caption) i0--;
              const k = i === (cur < 0 ? 0 : cur) ? ramp(f, steps[i0].at - 18, steps[i0].at - 4, EXPO_OUT) : 0;
              return <div key={i} style={{position: 'absolute', width: '100%', opacity: k, translate: `${(1 - k) * 60}px 0`}}>
                {multi ? <div style={{fontSize: tall ? 22 : 18, letterSpacing: 3, color: INK.faint, marginBottom: 10}}>{String(groupOf(i) + 1).padStart(2, '0')} / {String(groupOf(steps.length - 1) + 1).padStart(2, '0')}</div> : null}
                <div style={{fontSize: tall ? 52 : 42, fontWeight: 700, color: A.soft, textShadow: `0 0 26px ${A.glow}`, lineHeight: 1.05}}>{s.caption}</div>
                <div style={{fontSize: tall ? 30 : 24, color: INK.dim, marginTop: 10, lineHeight: 1.3}}>{s.hint}</div>
              </div>;
            })}
            {steps.map((s, i) => {
              if (!s.toast) return null;
              const on = ramp(f, s.at + (s.double ? 14 : 8), s.at + (s.double ? 28 : 22), EXPO_OUT) * (i === clicked ? 1 : 0);
              const tw = panel.toastW[s.toast] * (tall ? 2.3 : 1.75);
              return on > 0 ? <div key={'t' + i} style={{position: 'absolute', top: tall ? 250 : 196, left: tall ? (textW - tw) / 2 : 0, opacity: on, translate: `${(1 - on) * 70}px 0`,
                filter: `drop-shadow(0 18px 40px rgba(0,0,0,0.6))`}}>
                <Img src={staticFile(`${panel.dir}/${s.toast}.png`)} style={{width: tw, borderRadius: 10}} />
              </div> : null;
            })}
          </div>
        </>
      ) : null}

      {scene === 3 ? (
        <>
          <div style={{position: 'absolute', left: M, top: SY + SH + (tall ? 110 : 52)}}>
            {end.map((l, i) => (
              <div key={l} style={{overflow: 'hidden'}}><div style={{...mask(S3 + 4 + i * 5), fontSize: tall ? 110 : 96, fontWeight: 800, color: i ? A.soft : INK.text, letterSpacing: -3.5, lineHeight: 1.04,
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
