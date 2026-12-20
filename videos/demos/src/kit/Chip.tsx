import React from 'react';
import {Accent, FONT, INK} from './theme';
/** A glass pill that lights up (0 → 1) in the accent: the option shown in a clip. */
export const Chip: React.FC<{accent: Accent; label: string; lit: number; size?: number; sub?: string}> = ({accent, label, lit, size = 30, sub}) => (
  <div style={{position: 'relative', padding: `${size * 0.5}px ${size * 1.05}px`, borderRadius: 999, whiteSpace: 'nowrap', fontFamily: FONT,
    background: `linear-gradient(160deg, rgba(255,255,255,${0.08 * (1 - lit)}), rgba(255,255,255,${0.02 * (1 - lit)})), linear-gradient(160deg, ${accent.soft}, ${accent.main})`,
    backgroundBlendMode: 'normal', boxShadow: `0 0 ${60 * lit}px ${accent.glow}, inset 0 1px 0 rgba(255,255,255,${0.2 + 0.3 * lit}), 0 20px 50px rgba(0,0,0,0.5)`,
    border: `1.5px solid rgba(255,255,255,${0.18 + 0.5 * lit})`, backdropFilter: 'blur(18px)'}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: 999, background: 'rgba(14,11,24,0.82)', opacity: 1 - lit}} />
    <span style={{position: 'relative', fontSize: size, fontWeight: 600, color: lit > 0.5 ? '#fff' : INK.dim}}>{label}</span>
    {sub ? <span style={{position: 'relative', fontSize: size * 0.62, color: lit > 0.5 ? 'rgba(255,255,255,0.8)' : INK.faint, marginLeft: size * 0.4}}>{sub}</span> : null}
  </div>
);
