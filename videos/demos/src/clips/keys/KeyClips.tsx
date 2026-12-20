import React from 'react';
import {ClipE, clipTimes, Step} from '../../kit/ClipE';
import {KeyTimeline, timelineHeight} from '../../kit/Timeline';
import {AccentName} from '../../kit/theme';
import {ramp} from '../../kit/ease';
import {PANEL, FPS_AE, toPlayhead, spaceEvenly, offset, random} from './plan';

/** Batch 1 — the v1.20 key timing tools (docs/features/KEY_TIMING.md), Style E. The panel, its lit button and its
 *  toast are captures of the real panel on the preview's mock host (capture/keys.js); the timeline is a schematic whose
 *  key times come from keyPlan.js. */
type P = {accent?: AccentName};
const KICK = 'Key timing';

const S_PLAYHEAD: Step[] = [{at: 122, button: 'To playhead', caption: 'To playhead', hint: 'Each property’s first key lands on the playhead — the spacing stays.', lit: 'grid-toPlayhead', toast: 'toast-toPlayhead'}];
export const KEYS_PLAYHEAD_FRAMES = clipTimes(S_PLAYHEAD).frames;
export const KeysToPlayhead: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Keys to', 'playhead']} sub="The selected keys move together, first key on the playhead."
    marquee="TO PLAYHEAD · للمؤشر · " panel={PANEL} steps={S_PLAYHEAD} stageH={(t) => timelineHeight(3, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={2.7} fps={FPS_AE} rows={toPlayhead.rows(p[0])} ghost={1 - ramp(f, S_PLAYHEAD[0].at + 40, S_PLAYHEAD[0].at + 60)}
      playhead={{t: toPlayhead.time, glow: Math.min(ramp(f, S_PLAYHEAD[0].at + 14, S_PLAYHEAD[0].at + 22), 1 - ramp(f, S_PLAYHEAD[0].at + 30, S_PLAYHEAD[0].at + 50))}} />}
    end={['First key,', 'on the playhead.']} endSub="Spacing, values and ease stay · one Ctrl+Z" />
);

const S_SPACE: Step[] = [{at: 122, button: 'Space evenly', caption: 'Space evenly', hint: 'First and last stay; the keys between land at equal steps, on frames.', lit: 'grid-spaceEvenly', toast: 'toast-spaceEvenly'}];
export const KEYS_SPACE_FRAMES = clipTimes(S_SPACE).frames;
export const SpaceKeys: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Space keys', 'evenly']} sub="The first and last key stay; the rest land at equal steps."
    marquee="SPACE EVENLY · بالتساوي · " panel={PANEL} steps={S_SPACE} stageH={(t) => timelineHeight(3, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={1.4} fps={FPS_AE} rows={spaceEvenly.rows(p[0])} ghost={1 - ramp(f, S_SPACE[0].at + 40, S_SPACE[0].at + 60)} />}
    end={['Even steps.', 'Ends stay put.']} endSub="Every key on the frame grid · one Ctrl+Z" />
);

const S_OFFSET: Step[] = [
  {at: 122, button: 'Offset', caption: 'Click', hint: 'The selected keys, 1 frame later.', lit: 'grid-offset', toast: 'toast-offset'},
  {at: 166, button: 'Offset', mod: 'Shift', caption: 'Shift + click', hint: '10 frames later.', lit: 'grid-offsetShift', toast: 'toast-offsetShift'},
  {at: 210, button: 'Offset', mod: 'Alt', caption: 'Alt + click', hint: '1 frame earlier.', lit: 'grid-offsetAlt', toast: 'toast-offsetAlt'},
];
export const KEYS_OFFSET_FRAMES = clipTimes(S_OFFSET).frames;
export const OffsetKeys: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Offset', 'keys']} sub="Nudge the selected keys by frames — later or earlier."
    marquee="OFFSET KEYS · زحزحة المفاتيح · " panel={PANEL} steps={S_OFFSET} stageH={(t) => timelineHeight(3, t)}
    stage={({f, p, w, tall, A}) => {const last = S_OFFSET.reduce((n, s) => (f >= s.at ? s.at : n), 0);
      return <KeyTimeline A={A} w={w} tall={tall} t0={0.2} t1={2.5} fps={FPS_AE} rows={offset.rows(p)} ghost={last ? 1 - ramp(f, last + 30, last + 46) : 1} />;}}
    end={['One frame.', 'Or ten.']} endSub="Click +1 f · Shift +10 f · Alt −1 f" />
);

const S_RANDOM: Step[] = [{at: 122, button: 'Random timing', caption: 'Random timing', hint: `Range ${random.range} f, seed ${random.seed} — the same seed, the same scatter.`, lit: 'grid-random', toast: 'toast-random'}];
export const KEYS_RANDOM_FRAMES = clipTimes(S_RANDOM).frames;
export const RandomTiming: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK} title={['Random', 'timing']} sub="Each layer starts a random number of frames later."
    marquee="RANDOM TIMING · توقيت عشوائي · " panel={PANEL} steps={S_RANDOM} stageH={(t) => timelineHeight(4, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={1.6} fps={FPS_AE} rows={random.rows(p[0])} ghost={1 - ramp(f, S_RANDOM[0].at + 40, S_RANDOM[0].at + 60)} />}
    end={['Organic,', 'not even.']} endSub="Same seed, same scatter · the earliest layer stays" />
);
