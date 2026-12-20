import React from 'react';
import {FONT, INK} from '../../kit/theme';
import {EXPO_IN_OUT, ramp} from '../../kit/ease';
// The tool's own maths (extension/features/text/kashida.js): the same function the After Effects expression runs.
import kashida from '../../../../../extension/features/text/kashida.js';

/** One timeline for the three style proposals (A · B · C), so they compare like for like. */
export const TEXT = 'حركة جميلة';
export type Place = 'start' | 'middle' | 'word' | 'all';
export const MODES: {id: string; label: string; place: Place; n: number; at: number; hint: string}[] = [
  {id: 'right', label: 'Right', place: 'start', n: 3, at: 100, hint: 'the first join'},
  {id: 'middle', label: 'Middle', place: 'middle', n: 3, at: 130, hint: 'the middle join'},
  {id: 'left', label: 'Left', place: 'word', n: 3, at: 160, hint: 'the last join'},
  {id: 'all', label: 'Every join', place: 'all', n: 1.5, at: 190, hint: 'all of them'},
];
export const S2_IN = 86, S2_OUT = 226, S3 = 230, FRAMES = 285;
export const BREATHE_PERIOD = 60;

/** Stretch amount + place at a frame: S1 grows Left to 3; S2 collapses and regrows for each mode; S3 breathes. */
export function stretchAt(f: number): {n: number; place: Place} {
  if (f < MODES[0].at) {
    const n = 3 * ramp(f, 26, 72, EXPO_IN_OUT) * (1 - ramp(f, MODES[0].at - 8, MODES[0].at, EXPO_IN_OUT));
    return {n, place: 'word'};
  }
  if (f < S3) {
    const i = modeIndex(f, 0);
    const m = MODES[i], next = MODES[i + 1];
    const end = next ? next.at : S3;
    const grow = ramp(f, m.at, m.at + 13, EXPO_IN_OUT), shrink = ramp(f, end - 6, end, EXPO_IN_OUT);
    return {n: m.n * grow * (1 - shrink), place: m.place};
  }
  return {n: breathe(f), place: 'word'};
}
/** Breathe (loop) — the slider's loopOut("cycle"): a slow breath. */
export const breathe = (f: number) => (f < S3 + 4 ? 0 : 3 * (0.5 - 0.5 * Math.cos((2 * Math.PI * (f - S3 - 4)) / BREATHE_PERIOD)));
/** The mode on screen at f (switches `lead` frames before its stretch starts — the click). */
export function modeIndex(f: number, lead = 8) {
  let mi = 0;
  for (let i = 0; i < MODES.length; i++) if (f >= MODES[i].at - lead) mi = i;
  return mi;
}
export const stretch = (n: number, place: Place): string => kashida.stretch(TEXT, n, place, 'all');
export const joints = (place: Place): number[] => kashida.joints(TEXT, place, 'all');
/** Every join the text has, as the two letters it joins (Arabic order). */
export const ALL_JOINS = joints('all').map((j) => ({at: j, pair: TEXT[j - 1] + 'ـ' + TEXT[j]}));

/** The word's width in px (Alexandria 700, measured in Chromium: the text 5.71 em, one tatweel 0.218 em). */
export const wordWidth = (n: number, place: Place, size: number) => size * (5.71 + 0.218 * (stretch(n, place).length - TEXT.length));

export const KWord: React.FC<{n: number; place: Place; size: number; color?: string; accentSoft: string; glow: string; weight?: number}> = ({n, place, size, color = INK.text, accentSoft, glow, weight = 700}) => {
  const runs = stretch(n, place).split(/(ـ+)/).filter(Boolean);
  return (
    <div dir="rtl" style={{fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: 1, color, whiteSpace: 'nowrap'}}>
      {runs.map((r, i) => (r[0] === 'ـ' ? <span key={i} style={{color: accentSoft, textShadow: `0 0 18px ${glow}, 0 0 44px ${glow}`}}>{r}</span> : <span key={i}>{r}</span>))}
    </div>
  );
};

export const Cursor: React.FC<{size: number; press: number}> = ({size, press}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{scale: String(1 - 0.12 * press), filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.6))', transformOrigin: '3px 2px'}}>
    <path d="M3 2 L3 19 L7.6 14.8 L10.6 21.4 L13.6 20 L10.7 13.6 L17 13.4 Z" fill="#fff" stroke="#0b0b10" strokeWidth="1.2" strokeLinejoin="round" />
  </svg>
);

import layout from '../../../public/panel/kashida/layout.json';
type Box = {x: number; y: number; w: number; h: number};
/** The real panel capture's size (CSS px) and its four option buttons (capture/kashida.js → layout.json). */
export const PANEL = {w: layout.tight.w, h: layout.tight.h, buttons: layout.buttons as Record<string, Box>};
/** A button's click point at a given display scale. */
export const buttonAt = (i: number, scale: number) => {const b = PANEL.buttons[MODES[i].label]; return {x: (b.x + b.w * 0.55) * scale, y: (b.y + b.h * 0.6) * scale};};
/** The cursor that clicks each option 9 frames before its stretch starts: position, press and the click ring. */
export function clickTrack(f: number, scale: number, lead = 22) {
  const rest = {x: buttonAt(0, scale).x + 120 * scale / 1.7, y: buttonAt(0, scale).y + 140 * scale / 1.7};
  let x = rest.x, y = rest.y, press = 0;
  for (let i = 0; i < MODES.length; i++) {
    const t0 = MODES[i].at - lead, t1 = MODES[i].at - 9;
    const prev = i === 0 ? rest : buttonAt(i - 1, scale);
    if (f >= t0) {const k = ramp(f, t0, t1, EXPO_IN_OUT); x = prev.x + (buttonAt(i, scale).x - prev.x) * k; y = prev.y + (buttonAt(i, scale).y - prev.y) * k;}
    press = Math.max(press, Math.min(ramp(f, t1 - 1, t1 + 2), 1 - ramp(f, t1 + 4, t1 + 9)));
  }
  const mi = modeIndex(f, 9), ringAt = MODES[mi].at - 9;
  return {x, y, press, mi, ring: ramp(f, ringAt, ringAt + 20), ringOn: f >= ringAt};
}
