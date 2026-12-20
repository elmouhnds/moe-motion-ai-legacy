import React from 'react';
import {Glass} from './Glass';
import {Accent, FONT, INK} from './theme';

/** A layer on the schematic comp, in comp pixels: its box, its anchor point, and how it is drawn. */
export type CLayer = {name: string; x: number; y: number; w: number; h: number; ax: number; ay: number; kind?: 'text' | 'logo' | 'null'; hl?: number; o?: number; anchorO?: number};
export type CLink = {from: {x: number; y: number}; to: {x: number; y: number}; o: number};
export type CGuide = {x?: number; y?: number; o: number; label?: string};

/**
 * A schematic of the comp (1920 × 1080): layers as boxes from the boxes After Effects measures (sourceRectAtTime), each
 * placed by its own position, anchor and scale as read back from the host. Never a render of the comp.
 */
export const CompView: React.FC<{A: Accent; w: number; h: number; tall: boolean; layers: CLayer[]; links?: CLink[]; guides?: CGuide[]; label?: string; gaps?: {a: number; b: number; x: number; o: number}[]}> =
({A, w, h, tall, layers, links = [], guides = [], label, gaps = []}) => {
  const pad = tall ? 26 : 22;
  const cw = Math.min(w - 2 * pad, ((h - 2 * pad) * 16) / 9), ch = (cw * 9) / 16, k = cw / 1920;
  // the card hugs the comp (centred in the width it is given)
  const gw = cw + 2 * pad, ox = pad, oy = (h - ch) / 2;
  const fs = tall ? 1.15 : 1;
  return (
    <Glass accent={A} radius={24} style={{width: gw, height: h, marginLeft: (w - gw) / 2, overflow: 'hidden', fontFamily: FONT}}>
      <div style={{position: 'absolute', left: ox, top: oy, width: cw, height: ch, borderRadius: 6, overflow: 'hidden',
        background: 'radial-gradient(120% 90% at 50% 40%, #17131f, #0c0a12)', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)'}}>
        {/* thirds, like the comp's guides */}
        {[1, 2].map((i) => <div key={'v' + i} style={{position: 'absolute', left: (cw * i) / 3, top: 0, bottom: 0, width: 1, background: 'rgba(255,255,255,0.05)'}} />)}
        {[1, 2].map((i) => <div key={'h' + i} style={{position: 'absolute', top: (ch * i) / 3, left: 0, right: 0, height: 1, background: 'rgba(255,255,255,0.05)'}} />)}
        {guides.map((g, i) => g.x !== undefined
          ? <div key={'g' + i} style={{position: 'absolute', left: g.x * k, top: 0, bottom: 0, width: 2, translate: '-50% 0', background: A.soft, opacity: g.o, boxShadow: `0 0 14px ${A.glow}`}} />
          : <div key={'g' + i} style={{position: 'absolute', top: (g.y || 0) * k, left: 0, right: 0, height: 2, translate: '0 -50%', background: A.soft, opacity: g.o, boxShadow: `0 0 14px ${A.glow}`}} />)}
        <svg width={cw} height={ch} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
          {links.map((l, i) => <line key={i} x1={l.from.x * k} y1={l.from.y * k} x2={l.from.x * k + (l.to.x - l.from.x) * k * l.o} y2={l.from.y * k + (l.to.y - l.from.y) * k * l.o}
            stroke={A.soft} strokeWidth={2.2} strokeDasharray="6 5" opacity={Math.min(1, l.o * 2)} />)}
        </svg>
        {layers.map((L) => {
          const o = L.o ?? 1, hl = L.hl ?? 0;
          if (L.kind === 'null') {
            const s = 34 * fs;
            return <div key={L.name} style={{opacity: o}}>
              <div style={{position: 'absolute', left: L.ax * k, top: L.ay * k, width: s, height: s, translate: '-50% -50%', border: `2px solid ${A.soft}`, borderRadius: 4,
                boxShadow: `0 0 18px ${A.glow}`, background: `${A.main}22`}} />
              <div style={{position: 'absolute', left: L.ax * k, top: L.ay * k, width: s * 1.7, height: 2, translate: '-50% -50%', background: A.soft}} />
              <div style={{position: 'absolute', left: L.ax * k, top: L.ay * k, width: 2, height: s * 1.7, translate: '-50% -50%', background: A.soft}} />
              <div style={{position: 'absolute', left: L.ax * k + s * 1.0, top: L.ay * k + s * 0.35, fontSize: 15 * fs, fontWeight: 700, color: A.soft, whiteSpace: 'nowrap'}}>{L.name}</div>
            </div>;
          }
          return <div key={L.name} style={{opacity: o}}>
            <div style={{position: 'absolute', left: L.x * k, top: L.y * k, width: L.w * k, height: L.h * k, borderRadius: L.kind === 'logo' ? 99 : 6,
              background: L.kind === 'logo' ? `linear-gradient(145deg, ${A.soft}, ${A.main})` : 'rgba(255,255,255,0.07)',
              border: `1.5px solid ${hl > 0 ? A.soft : 'rgba(255,255,255,0.22)'}`, boxShadow: hl > 0 ? `0 0 ${24 * hl}px ${A.glow}` : undefined,
              display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              {L.kind === 'logo' ? null : <div style={{fontSize: Math.max(12, L.h * k * 0.42), fontWeight: 700, color: INK.text, whiteSpace: 'nowrap'}}>{L.name}</div>}
            </div>
            {L.kind === 'logo' ? <div style={{position: 'absolute', left: (L.x + L.w / 2) * k, top: (L.y + L.h) * k + 6, translate: '-50% 0', fontSize: 14 * fs, color: INK.dim}}>{L.name}</div> : null}
            {(L.anchorO ?? 1) > 0 ? <div style={{position: 'absolute', left: L.ax * k, top: L.ay * k, opacity: L.anchorO ?? 1}}>
              <div style={{position: 'absolute', width: 22 * fs, height: 22 * fs, translate: '-50% -50%', borderRadius: 99, border: `2px solid ${A.soft}`, boxShadow: `0 0 14px ${A.glow}`}} />
              <div style={{position: 'absolute', width: 34 * fs, height: 2, translate: '-50% -50%', background: A.soft}} />
              <div style={{position: 'absolute', width: 2, height: 34 * fs, translate: '-50% -50%', background: A.soft}} />
            </div> : null}
          </div>;
        })}
        {gaps.map((g, i) => <div key={'gap' + i} style={{opacity: g.o}}>
          <div style={{position: 'absolute', left: g.x * k, top: g.a * k, height: (g.b - g.a) * k, width: 2, translate: '-50% 0', background: A.main}} />
          <div style={{position: 'absolute', left: g.x * k + 8, top: ((g.a + g.b) / 2) * k, translate: '0 -50%', fontSize: 14 * fs, fontWeight: 700, color: A.soft, whiteSpace: 'nowrap'}}>{Math.round(g.b - g.a)} px</div>
        </div>)}
      </div>
      {label ? <div style={{position: 'absolute', left: ox + 10, top: oy + 8, fontSize: 14 * fs, letterSpacing: 2, color: INK.faint}}>{label}</div> : null}
    </Glass>
  );
};
