import React from 'react';
import {Accent} from './theme';

/** Frosted-glass card: dark translucent body, thin bright rim (brighter on top), soft accent shadow. */
export const Glass: React.FC<{accent: Accent; radius?: number; pad?: number; style?: React.CSSProperties; children?: React.ReactNode; lit?: number}> = ({accent, radius = 28, pad = 0, style, children, lit = 1}) => (
  <div style={{position: 'relative', borderRadius: radius, padding: pad,
    background: 'linear-gradient(160deg, rgba(255,255,255,0.09), rgba(255,255,255,0.025) 40%, rgba(255,255,255,0.04))',
    backdropFilter: 'blur(24px) saturate(140%)',
    boxShadow: `0 40px 120px rgba(0,0,0,0.65), 0 0 ${90 * lit}px ${accent.glow.replace('0.55', String(0.22 * lit))}, inset 0 1px 0 rgba(255,255,255,0.22)`,
    ...style}}>
    <div style={{position: 'absolute', inset: 0, borderRadius: radius, padding: 1.5, pointerEvents: 'none',
      background: `linear-gradient(170deg, rgba(255,255,255,0.55), rgba(255,255,255,0.08) 35%, ${accent.main}55 100%)`,
      WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor'}} />
    {children}
  </div>
);
