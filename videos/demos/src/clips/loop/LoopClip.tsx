import React from 'react';
import {ClipE, clipTimes, Step} from '../../kit/ClipE';
import {LoopGraph, loopGraphHeight} from '../../kit/LoopGraph';
import {AccentName} from '../../kit/theme';
import {EXPO_OUT, ramp} from '../../kit/ease';
import {PANEL, EXPR, KEYS, MODES, Mode, valueAt} from './plan';

/** Loop (Animate › Motion › Add): pick a mode, double-click the Loop square — the panel writes loopOut() on the keys. */
const S: Step[] = [
  {at: 122, button: 'Loop', double: true, caption: 'Cycle', hint: 'Double-click Loop: the keys repeat, forever.', lit: 'run-cycle', toast: 'toast-cycle'},
  {at: 160, button: 'Ping-Pong', caption: 'Ping-Pong', hint: 'Forward, then back — forever.', lit: 'seg-pingpong'},
  {at: 178, button: 'Loop', double: true, caption: 'Ping-Pong', hint: 'Forward, then back — forever.', lit: 'run-pingpong', toast: 'toast-pingpong'},
  {at: 218, button: 'Offset', caption: 'Offset', hint: 'Each loop adds the whole move — endless travel.', lit: 'seg-offset'},
  {at: 236, button: 'Loop', double: true, caption: 'Offset', hint: 'Each loop adds the whole move — endless travel.', lit: 'run-offset', toast: 'toast-offset'},
];
const RUN: [number, Mode][] = [[0, 'cycle'], [2, 'pingpong'], [4, 'offset']];
export const LOOP_FRAMES = clipTimes(S).frames;
const T1 = 4;
const all = MODES.flatMap((m) => Array.from({length: 81}, (_, i) => valueAt((i / 80) * T1, m)));
const LO = Math.min(...all), HI = Math.max(...all), PADV = (HI - LO) * 0.12;

export const LoopKeys: React.FC<{accent?: AccentName}> = ({accent}) => (
  <ClipE accent={accent} kicker="Keyframes" title={['Loop,', 'three ways']} sub="Cycle, Ping-Pong or Offset — on the selected keys."
    marquee="LOOP · تكرار · " panel={PANEL} steps={S} stageH={(t) => loopGraphHeight(t)}
    stage={({f, w, tall, A}) => {
      const done = RUN.filter(([i]) => f >= S[i].at + 10);
      const cur = done.length ? done[done.length - 1] : null, prev = done.length > 1 ? done[done.length - 2] : null;
      const t0 = cur ? S[cur[0]].at + 10 : 0;
      const head = cur ? KEYS[KEYS.length - 1].t + ramp(f, t0, t0 + 44, EXPO_OUT) * (T1 - KEYS[KEYS.length - 1].t) : 0;
      return <LoopGraph A={A} w={w} tall={tall} t1={T1} keys={KEYS} lo={LO - PADV} hi={HI + PADV} label="Title › Position · Y"
        at={(t) => valueAt(t, cur ? cur[1] : null)} prevAt={prev ? (t) => valueAt(t, prev[1]) : undefined} prevO={prev ? 1 - ramp(f, t0, t0 + 30) : 0}
        head={head} tag={cur ? EXPR[cur[1]] : 'no loop: the last value holds'} tagO={cur ? ramp(f, t0, t0 + 10) : 0.8} />;
    }}
    end={['Animate once.', 'Loop forever.']} endSub="Cycle · Ping-Pong · Offset · one expression, tagged // MOE" />
);
