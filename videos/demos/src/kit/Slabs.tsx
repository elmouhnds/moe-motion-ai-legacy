import React from 'react';
import {Accent} from './theme';
import {EXPO_IN_OUT, mix, ramp} from './ease';
/** Style E's scene change: three slabs (accent, deep, ink) sweep the frame right → left; the content swaps at t0 + 18. */
export const Slabs: React.FC<{f: number; t0: number; W: number; A: Accent}> = ({f, t0, W, A}) => (
  <>
    {[A.main, '#3B2585', '#0C0916'].map((c, k) => {
      const p = ramp(f, t0 + k * 3, t0 + k * 3 + 26, EXPO_IN_OUT);
      if (p <= 0 || p >= 1) return null;
      return <div key={k} style={{position: 'absolute', top: 0, bottom: 0, left: mix(p, W, -W * 1.45), width: W * 1.45, background: c,
        boxShadow: k === 0 ? `0 0 80px ${A.glow}` : undefined}} />;
    })}
  </>
);
