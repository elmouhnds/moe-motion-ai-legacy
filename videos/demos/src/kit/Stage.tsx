import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {Accent, INK} from './theme';
import {ramp} from './ease';

/** Near-black stage: one accent bloom, a faint dot grid fading out from the centre, live film grain. */
export const Stage: React.FC<{accent: Accent; children: React.ReactNode; bloomY?: number; bloom?: number}> = ({accent, children, bloomY = 0.38, bloom = 1}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const on = ramp(f, 0, 18);
  const breathe = 1 + 0.04 * Math.sin((f / 30) * Math.PI * 0.5);
  const seed = Math.floor(f / 2) % 24; // grain changes every other frame (film, not TV snow)
  const m = Math.min(width, height);
  return (
    <AbsoluteFill style={{background: INK.bg, overflow: 'hidden'}}>
      <AbsoluteFill style={{opacity: on * bloom}}>
        <div style={{position: 'absolute', left: '50%', top: `${bloomY * 100}%`, width: m * 1.5 * breathe, height: m * 1.1 * breathe, translate: '-50% -50%',
          background: `radial-gradient(closest-side, ${accent.glow}, rgba(0,0,0,0) 100%)`, opacity: 0.5, filter: 'blur(30px)'}} />
        <div style={{position: 'absolute', left: '50%', top: '-12%', width: m * 1.4, height: m * 0.7, translate: '-50% 0',
          background: `radial-gradient(closest-side, ${accent.deep}, rgba(0,0,0,0))`, opacity: 0.9}} />
      </AbsoluteFill>
      <AbsoluteFill style={{opacity: 0.55 * on,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.11) 1.2px, transparent 1.6px)', backgroundSize: '36px 36px', backgroundPosition: 'center',
        WebkitMaskImage: `radial-gradient(ellipse ${width * 0.55}px ${height * 0.45}px at 50% ${bloomY * 100}%, #000 0%, transparent 100%)`}} />
      {children}
      <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: 0.2}}>
        <svg width={width} height={height}>
          <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
          <rect width="100%" height="100%" filter={`url(#g${seed})`} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};
