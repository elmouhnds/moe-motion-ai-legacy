import React from 'react';
import {Glass} from './Glass';
import {Accent, FONT, INK} from './theme';

/**
 * A value graph (After Effects' Graph Editor idea): the keys, then a looping expression after the last key, drawn up to
 * `head` (s). `prev` fades out the curve of the mode before. Values grow upward, like the Graph Editor.
 */
export const LoopGraph: React.FC<{A: Accent; w: number; tall: boolean; t1: number; keys: {t: number; v: number}[];
  at: (t: number) => number; prevAt?: (t: number) => number; prevO?: number; head: number; label: string; tag?: string; tagO?: number; lo: number; hi: number}> =
({A, w, tall, t1, keys, at, prevAt, prevO = 0, head, label, tag, tagO = 1, lo, hi}) => {
  const k = tall ? 1.25 : 1;
  const h = tall ? 340 : 290, pad = 22 * k, top = 54 * k, bot = 34 * k, left = 18 * k;
  const gw = w - pad * 2 - left, gh = h - top - bot - pad;
  const x = (t: number) => pad + left + (t / t1) * gw;
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * gh;
  const tEnd = keys[keys.length - 1].t;
  const path = (fn: (t: number) => number, a: number, b: number) => {
    const n = Math.max(2, Math.round((b - a) * 120));
    let d = '';
    for (let i = 0; i <= n; i++) {const t = a + ((b - a) * i) / n; d += `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(fn(t)).toFixed(1)}`;}
    return d;
  };
  const secs = [];
  for (let s = 0; s <= t1 + 1e-6; s += 1) secs.push(s);
  return (
    <Glass accent={A} radius={24 * k} style={{width: w, height: h, overflow: 'hidden', fontFamily: FONT}}>
      <div style={{position: 'absolute', left: pad + 4, top: pad * 0.8, fontSize: 18 * k, fontWeight: 600, color: INK.text}}>{label}</div>
      {tag ? <div style={{position: 'absolute', right: pad, top: pad * 0.6, padding: `${5 * k}px ${12 * k}px`, borderRadius: 8, fontSize: 16 * k, fontFamily: 'ui-monospace, monospace',
        color: '#fff', background: `${A.main}cc`, boxShadow: `0 0 22px ${A.glow}`, opacity: tagO, whiteSpace: 'nowrap'}}>{tag}</div> : null}
      <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
        {secs.map((s) => <g key={s}>
          <line x1={x(s)} x2={x(s)} y1={top - 6} y2={h - bot} stroke="rgba(255,255,255,0.07)" />
          <text x={x(s) + 4} y={h - bot + 20 * k} fill={INK.faint} fontSize={14 * k}>{s} s</text>
        </g>)}
        <line x1={x(tEnd)} x2={x(tEnd)} y1={top - 6} y2={h - bot} stroke={A.soft} strokeOpacity={0.35} strokeDasharray="4 5" />
        {/* the hold After Effects gives without a loop: flat after the last key */}
        <path d={path((t) => keys[keys.length - 1].v, tEnd, t1)} stroke={INK.faint} strokeOpacity={0.35 * (1 - prevO) * (head <= tEnd + 1e-6 ? 1 : 0)} strokeDasharray="6 6" strokeWidth={2} fill="none" />
        {prevAt && prevO > 0 ? <path d={path(prevAt, tEnd, t1)} stroke={A.soft} strokeOpacity={0.5 * prevO} strokeWidth={2.5 * k} fill="none" strokeDasharray="5 6" /> : null}
        <path d={path(at, 0, tEnd)} stroke="#fff" strokeWidth={3 * k} fill="none" />
        {head > tEnd ? <path d={path(at, tEnd, head)} stroke={A.main} strokeWidth={3.5 * k} fill="none" style={{filter: `drop-shadow(0 0 8px ${A.glow})`}} /> : null}
        {head > tEnd && head < t1 ? <circle cx={x(head)} cy={y(at(head))} r={7 * k} fill="#fff" style={{filter: `drop-shadow(0 0 10px ${A.glow})`}} /> : null}
        {keys.map((kk, i) => <rect key={i} x={x(kk.t) - 8 * k} y={y(kk.v) - 8 * k} width={16 * k} height={16 * k} rx={2} fill="#fff"
          transform={`rotate(45 ${x(kk.t)} ${y(kk.v)})`} style={{filter: `drop-shadow(0 0 8px ${A.glow})`}} />)}
      </svg>
    </Glass>
  );
};
export const loopGraphHeight = (tall: boolean) => (tall ? 340 : 290);
