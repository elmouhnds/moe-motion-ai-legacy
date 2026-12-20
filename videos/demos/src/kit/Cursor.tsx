import React from 'react';
/** The pointer that clicks the real panel's buttons in a clip (press 0 → 1 shrinks it a little). */
export const Cursor: React.FC<{size: number; press: number}> = ({size, press}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{scale: String(1 - 0.12 * press), filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))', transformOrigin: '3px 2px'}}>
    <path d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.6 20 L10.7 13.6 L17 13.4 Z" fill="#fff" stroke="#0b0b10" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);
