/** One accent per clip (owner brief): MOE purple is the brand; blue and acid green are the alternates. */
export const ACCENTS = {
  purple: {main: '#8B63FF', soft: '#B9A0FF', deep: '#2A1A63', glow: 'rgba(139,99,255,0.55)'},
  blue: {main: '#3D8BFF', soft: '#9CC3FF', deep: '#0E2A5C', glow: 'rgba(61,139,255,0.55)'},
  green: {main: '#B6FF3B', soft: '#DAFF9C', deep: '#2C4A0A', glow: 'rgba(182,255,59,0.45)'},
} as const;
export type AccentName = keyof typeof ACCENTS;
export type Accent = (typeof ACCENTS)[AccentName];
export const INK = {bg: '#06050A', text: '#F4F2FA', dim: 'rgba(244,242,250,0.62)', faint: 'rgba(244,242,250,0.34)'};
export const FONT = '"MOE Display", system-ui, sans-serif';
export const FPS = 30;
