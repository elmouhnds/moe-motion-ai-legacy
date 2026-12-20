import React from 'react';
/* The MOE mark (extension/app/ui/art.js MARK_PATH — the owner's identity, moemotion.com). */
export const MARK_PATH = 'M155.45,159.3c-2.13,0-4.24-.75-5.92-2.22l-77.04-67.24L15.75,154.2c-2.61,2.96-6.84,3.88-10.44,2.26-3.6-1.62-5.72-5.39-5.24-9.31L14.07,33.59c.41-3.31,2.61-6.12,5.72-7.3,3.11-1.19,6.62-.56,9.13,1.63l41.91,36.58L125,3.05c2.3-2.6,5.88-3.66,9.22-2.7,3.34.95,5.83,3.74,6.4,7.17l23.7,141.3c.63,3.75-1.17,7.49-4.49,9.34-1.37.77-2.88,1.14-4.39,1.14ZM84.4,76.33l58.02,50.64-16.41-97.84-41.61,47.2ZM29.86,52.62l-8.37,67.84,37.44-42.47-29.07-25.37Z';
export const Mark: React.FC<{size: number; color: string; glow?: string}> = ({size, color, glow}) => (
  <svg width={size} height={size} viewBox="-4 -6.5 172.45 172.3" style={{filter: glow ? `drop-shadow(0 0 ${size * 0.25}px ${glow})` : undefined, overflow: 'visible'}}>
    <path d={MARK_PATH} fill={color} />
  </svg>
);
