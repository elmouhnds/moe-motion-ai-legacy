import React from 'react';
import {Glass} from './Glass';
import {Accent, FONT, INK} from './theme';

/** A key on a row: where it is now (t), where it came from (from: drawn as a ghost while it travels), selected or not. */
export type TKey = {t: number; from?: number; sel?: boolean; label?: string; o?: number};
/** One timeline row: a property's keys, or a layer's bar (start) with its keys. chip: a note at the row's end. */
export type TRow = {layer: string; prop?: string; keys: TKey[]; bar?: {start: number; from?: number}; chip?: {text: string; o: number}; gaps?: number};

/**
 * A schematic of After Effects' timeline, drawn for the clip (never presented as a capture): a frame ruler, rows of
 * keys and layer bars, the playhead. Key times come from the tool's own maths (extension/features/motion/keyPlan.js);
 * this only draws them.
 */
export const KeyTimeline: React.FC<{
  A: Accent; w: number; tall: boolean; t0: number; t1: number; fps: number; rows: TRow[];
  playhead?: {t: number; glow: number} | null; ghost?: number; title?: string;
}> = ({A, w, tall, t0, t1, fps, rows, playhead, ghost = 1, title}) => {
  const k = tall ? 1.22 : 1;
  const pad = 22 * k, labelW = (tall ? 232 : 196), rulerH = 50 * k, rowH = (tall ? 92 : 70);
  const laneW = w - pad * 2 - labelW - 12;
  const x = (t: number) => labelW + ((t - t0) / (t1 - t0)) * laneW;
  const pxf = laneW / ((t1 - t0) * fps);
  const h = pad * 2 + rulerH + rows.length * rowH;
  const ticks: React.ReactNode[] = [];
  for (let fr = Math.ceil(t0 * fps); fr <= Math.floor(t1 * fps); fr++) {
    const half = (fr / fps) * 2, major = Math.abs(half - Math.round(half)) < 1e-6, five = fr % 5 === 0;
    if (!major && !five && pxf < 9) continue;
    const xx = x(fr / fps);
    ticks.push(<div key={fr} style={{position: 'absolute', left: xx, bottom: 0, width: 1.5, height: major ? 16 * k : five ? 10 * k : 6 * k, background: major ? INK.dim : INK.faint, opacity: major ? 0.9 : 0.6}} />);
  }
  // seconds labels every 0.5 s (at 25 fps a half second falls between frames: the label is placed on the time itself)
  for (let hs = Math.ceil(t0 * 2); hs <= Math.floor(t1 * 2); hs++) {
    const t = hs / 2, xx = x(t);
    const nearHead = playhead && Math.abs(xx - x(playhead.t)) < 46 * k, nearEnd = xx > labelW + laneW - 24 * k;
    if (nearHead || nearEnd) continue;
    ticks.push(<div key={'s' + hs} style={{position: 'absolute', left: xx, top: 4 * k, translate: '-50% 0', fontSize: 15 * k, color: INK.faint, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{t} s</div>);
    if (Math.abs(t * fps - Math.round(t * fps)) > 1e-6) ticks.push(<div key={'m' + hs} style={{position: 'absolute', left: xx, bottom: 0, width: 1.5, height: 16 * k, background: INK.dim, opacity: 0.9}} />);
  }
  const grid: React.ReactNode[] = [];
  for (let fr = Math.ceil(t0 * fps); fr <= Math.floor(t1 * fps); fr++) {
    if (fr % 5) continue;
    const hf = (fr / fps) * 2;
    grid.push(<div key={fr} style={{position: 'absolute', left: x(fr / fps), top: 0, bottom: 0, width: 1, background: Math.abs(hf - Math.round(hf)) < 1e-6 ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.035)'}} />);
  }
  const d = (tall ? 24 : 19);
  const Diamond: React.FC<{cx: number; sel?: boolean; ghost?: boolean; o?: number}> = ({cx, sel, ghost: g, o = 1}) => (
    <div style={{position: 'absolute', left: cx, top: rowH / 2, width: d, height: d, translate: '-50% -50%', rotate: '45deg', borderRadius: 3, opacity: o,
      background: g ? 'transparent' : sel ? `linear-gradient(135deg, #fff, ${A.soft})` : '#3a3550',
      border: g ? `1.5px dashed ${A.soft}` : sel ? '1px solid rgba(255,255,255,0.9)' : `1px solid ${INK.faint}`,
      boxShadow: g ? undefined : sel ? `0 0 14px ${A.glow}, 0 0 34px ${A.glow}` : undefined}} />
  );
  return (
    <Glass accent={A} radius={24 * k} style={{width: w, height: h, overflow: 'hidden', fontFamily: FONT}}>
      <div style={{position: 'absolute', left: pad, top: pad, right: pad, bottom: pad}}>
        {/* ruler */}
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: rulerH, borderBottom: '1px solid rgba(255,255,255,0.08)'}}>
          <div style={{position: 'absolute', left: 4, top: 6 * k, fontSize: 15 * k, letterSpacing: 2, color: INK.faint}}>{title || `${fps} fps`}</div>
          {ticks}
        </div>
        {/* lanes */}
        <div style={{position: 'absolute', left: 0, right: 0, top: rulerH, bottom: 0}}>
          <div style={{position: 'absolute', inset: 0}}>{grid}</div>
          {rows.map((r, i) => {
            const barX = r.bar ? x(r.bar.start) : 0, barFrom = r.bar && r.bar.from !== undefined ? x(r.bar.from) : barX;
            const moved = Math.abs(barX - barFrom) > 0.5;
            const ks = r.keys.map((kk) => kk.t).slice().sort((a, b) => a - b);
            return (
              <div key={i} style={{position: 'absolute', left: 0, right: 0, top: i * rowH, height: rowH, borderBottom: i < rows.length - 1 ? '1px solid rgba(255,255,255,0.05)' : undefined}}>
                <div style={{position: 'absolute', left: 4, top: 0, height: rowH, display: 'flex', flexDirection: 'column', justifyContent: 'center', lineHeight: 1.15}}>
                  <div style={{fontSize: 21 * k, fontWeight: 600, color: INK.text}}>{r.layer}</div>
                  {r.prop ? <div style={{fontSize: 16 * k, color: INK.dim}}>{r.prop}</div> : null}
                </div>
                {r.bar ? <>
                  {moved ? <div style={{position: 'absolute', left: barFrom, width: barX - barFrom, top: rowH * 0.22, height: rowH * 0.56, borderRadius: 8,
                    background: `linear-gradient(90deg, transparent, ${A.main}33)`, opacity: ghost}} /> : null}
                  <div style={{position: 'absolute', left: barX, right: -4, top: rowH * 0.22, height: rowH * 0.56, borderRadius: 8,
                    background: `linear-gradient(90deg, ${A.main}66, ${A.deep}aa 40%, ${A.deep}55)`, border: `1px solid ${A.main}88`, boxShadow: `inset 0 1px 0 rgba(255,255,255,0.14)`}} />
                  <div style={{position: 'absolute', left: barX, top: rowH * 0.22, height: rowH * 0.56, width: 3, borderRadius: 2, background: A.soft, boxShadow: `0 0 16px ${A.glow}`}} />
                </> : null}
                {r.keys.map((kk, j) => {
                  const cx = x(kk.t), fx = kk.from !== undefined ? x(kk.from) : cx, travel = Math.abs(cx - fx) > 0.5;
                  return <React.Fragment key={j}>
                    {travel ? <div style={{position: 'absolute', left: Math.min(cx, fx), width: Math.abs(cx - fx), top: rowH / 2 - 1.5, height: 3, borderRadius: 2, opacity: ghost * 0.9,
                      background: cx > fx ? `linear-gradient(90deg, transparent, ${A.main})` : `linear-gradient(270deg, transparent, ${A.main})`}} /> : null}
                    {travel ? <Diamond cx={fx} ghost o={ghost * 0.7} /> : null}
                    <Diamond cx={cx} sel={kk.sel} o={kk.o} />
                    {kk.label ? <div style={{position: 'absolute', left: cx, top: rowH / 2 + d * 0.95, translate: '-50% 0', fontSize: 14 * k, fontWeight: 700, color: kk.sel ? A.soft : INK.faint,
                      opacity: kk.o ?? 1, fontVariantNumeric: 'tabular-nums'}}>{kk.label}</div> : null}
                  </React.Fragment>;
                })}
                {r.gaps && ks.length > 1 ? ks.slice(1).map((t, j) => (
                  <div key={'g' + j} style={{position: 'absolute', left: (x(ks[j]) + x(t)) / 2, top: rowH * 0.06, translate: '-50% 0', fontSize: 15 * k, color: A.soft, opacity: r.gaps,
                    fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{Math.round((t - ks[j]) * fps)}f</div>
                )) : null}
                {r.chip ? <div style={{position: 'absolute', right: 6, top: rowH / 2, translate: `${(1 - r.chip.o) * 30}px -50%`, opacity: r.chip.o, padding: `${5 * k}px ${12 * k}px`, borderRadius: 99,
                  fontSize: 17 * k, fontWeight: 600, color: '#fff', background: `${A.main}cc`, boxShadow: `0 0 22px ${A.glow}`, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{r.chip.text}</div> : null}
              </div>
            );
          })}
        </div>
        {/* playhead */}
        {playhead ? <>
          <div style={{position: 'absolute', left: x(playhead.t), top: rulerH - 6, bottom: -pad, width: 2, translate: '-50% 0', background: A.main,
            boxShadow: `0 0 ${10 + 26 * playhead.glow}px ${A.glow}`}} />
          <div style={{position: 'absolute', left: x(playhead.t), top: rulerH - 34 * k, translate: '-50% 0', padding: `${3 * k}px ${9 * k}px`, borderRadius: 7, background: A.main,
            fontSize: 15 * k, fontWeight: 600, color: '#fff', fontVariantNumeric: 'tabular-nums', boxShadow: `0 0 ${12 + 30 * playhead.glow}px ${A.glow}`}}>{playhead.t.toFixed(2)} s</div>
        </> : null}
      </div>
    </Glass>
  );
};
export const timelineHeight = (rows: number, tall: boolean) => { const k = tall ? 1.22 : 1; return 22 * k * 2 + 50 * k + rows * (tall ? 92 : 70); };
