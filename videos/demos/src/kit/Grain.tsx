import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
/** Live film grain (changes every other frame) + a soft vignette. */
export const Grain: React.FC<{amount?: number; vignette?: number}> = ({amount = 0.2, vignette = 0.55}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const seed = Math.floor(f / 2) % 24;
  return (
    <>
      <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'overlay', opacity: amount}}>
        <svg width={width} height={height}>
          <filter id={`gr${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
          <rect width="100%" height="100%" filter={`url(#gr${seed})`} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)`}} />
    </>
  );
};
