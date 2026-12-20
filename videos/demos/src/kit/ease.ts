import {Easing, interpolate} from 'remotion';
export const EXPO_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EXPO_IN_OUT = Easing.bezier(0.83, 0, 0.17, 1);
export const SINE_IN_OUT = Easing.bezier(0.37, 0, 0.63, 1);
const C = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** 0 → 1 between two frames, eased (default expo out). */
export const ramp = (f: number, a: number, b: number, ease = EXPO_OUT) => interpolate(f, [a, b], [0, 1], {...C, easing: ease});
/** fade in at [a, b], fade out at [c, d]. */
export const window4 = (f: number, a: number, b: number, c: number, d: number) => Math.min(ramp(f, a, b), 1 - ramp(f, c, d, EXPO_IN_OUT));
export const mix = (t: number, x: number, y: number) => x + (y - x) * t;
