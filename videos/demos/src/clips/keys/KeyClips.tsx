import React from 'react';
import {ClipE, clipTimes, Step} from '../../kit/ClipE';
import {KeyTimeline, timelineHeight} from '../../kit/Timeline';
import {AccentName} from '../../kit/theme';
import {ramp} from '../../kit/ease';
import {PANEL, FPS_AE, toPlayhead, spaceEvenly, offset, random, stagger, reverse, mirror, clone, retime, copyPaste} from './plan';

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

/* ---- Batch 3 — the rest of the key row. The timeline shows what the tool wrote on the mock (read back after the click). ---- */
const KICK3 = 'Keyframes';
const ghostAt = (f: number, at: number) => 1 - ramp(f, at + 40, at + 60);

const S_STAGGER: Step[] = [{at: 122, button: 'Stagger', caption: 'Stagger', hint: `Each layer ${stagger.step} frames after the one above — top to bottom.`, lit: 'grid-stagger', toast: 'toast-stagger'}];
export const KEYS_STAGGER_FRAMES = clipTimes(S_STAGGER).frames;
export const StaggerLayers: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK3} title={['Stagger', 'layers']} sub="One click: every layer a few frames after the last."
    marquee="STAGGER · تتابع الطبقات · " panel={PANEL} steps={S_STAGGER} stageH={(t) => timelineHeight(4, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={1.6} fps={FPS_AE} rows={stagger.rows(p[0])} ghost={ghostAt(f, S_STAGGER[0].at)} />}
    end={['A cascade,', 'frame-exact.']} endSub="Top → bottom · by selection · random order · on frames" />
);

const S_REVERSE: Step[] = [{at: 122, button: 'Reverse', caption: 'Reverse', hint: 'Times mirrored, values swapped — the motion plays backwards.', lit: 'grid-reverse', toast: 'toast-reverse'}];
export const KEYS_REVERSE_FRAMES = clipTimes(S_REVERSE).frames;
export const ReverseKeys: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK3} title={['Reverse', 'keys']} sub="The same animation, played backwards — eases swapped too."
    marquee="REVERSE · عكس الحركة · " panel={PANEL} steps={S_REVERSE} stageH={(t) => timelineHeight(3, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={1.4} fps={FPS_AE} rows={reverse.rows(p[0])} ghost={ghostAt(f, S_REVERSE[0].at)} />}
    end={['In becomes', 'out.']} endSub="Selected keys, or every key of the property · one Ctrl+Z" />
);

const pasteClip = (id: 'mirror' | 'clone', plan: typeof mirror, button: string, title: [string, string], sub: string, marquee: string, hint: string, end: [string, string], endSub: string) => {
  const S: Step[] = [{at: 122, button, caption: button, hint, lit: `grid-${id}`, toast: `toast-${id}`}];
  const C: React.FC<P> = ({accent}) => (
    <ClipE accent={accent} kicker={KICK3} title={title} sub={sub} marquee={marquee} panel={PANEL} steps={S} stageH={(t) => timelineHeight(3, t)}
      stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={3.0} fps={FPS_AE} rows={plan.rows(p[0])}
        playhead={{t: plan.time, glow: Math.min(ramp(f, S[0].at + 10, S[0].at + 20), 1 - ramp(f, S[0].at + 30, S[0].at + 50))}} />}
      end={end} endSub={endSub} />
  );
  return {C, frames: clipTimes(S).frames};
};
const M_ = pasteClip('mirror', mirror, 'Mirror', ['Mirror', 'keys'], 'The selected keys, pasted at the playhead — back to the start.', 'MIRROR · مرآة · ',
  'At the playhead, in reverse order: the out move for free.', ['Animate in.', 'Get the out.'], 'Select the in keys · playhead · Mirror');
export const MirrorKeys = M_.C; export const KEYS_MIRROR_FRAMES = M_.frames;
const C_ = pasteClip('clone', clone, 'Clone keys', ['Clone', 'keys'], 'The selected keys, pasted at the playhead as they are.', 'CLONE · نسخ المفاتيح · ',
  'The same keys again, starting at the playhead.', ['Once more,', 'on cue.'], 'Values, eases and spacing kept · one Ctrl+Z');
export const CloneKeys = C_.C; export const KEYS_CLONE_FRAMES = C_.frames;

/* ---- Batch 4 — Retime · Copy / Paste Motion ---- */
const S_RETIME: Step[] = [{at: 122, button: 'Retime', caption: 'Retime', hint: `${retime.pct} % of the length — every key keeps its ease, and lands on a frame.`, lit: 'grid-retime', toast: 'toast-retime'}];
export const KEYS_RETIME_FRAMES = clipTimes(S_RETIME).frames;
export const RetimeKeys: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK3} title={['Retime', 'keys']} sub="The same move, faster or slower — the ease stays."
    marquee="RETIME · تسريع · " panel={PANEL} steps={S_RETIME} stageH={(t) => timelineHeight(3, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={1.6} fps={FPS_AE} rows={retime.rows(p[0])} ghost={ghostAt(f, S_RETIME[0].at)} />}
    end={['Faster.', 'Same feel.']} endSub="Stretches from the first key · right-click for any %" />
);

const S_MOTION: Step[] = [
  {at: 122, button: 'Copy motion', caption: 'Copy motion', hint: 'Logo’s whole move: keys, values, ease, paths.', lit: 'grid-copy', toast: 'toast-copy'},
  {at: 176, button: 'Paste motion', caption: 'Paste motion', hint: 'On the other layers, at the playhead — each one moves from where it is.', lit: 'grid-paste', toast: 'toast-paste'},
];
export const KEYS_MOTION_FRAMES = clipTimes(S_MOTION).frames;
export const CopyPasteMotion: React.FC<P> = ({accent}) => (
  <ClipE accent={accent} kicker={KICK3} title={['Copy motion,', 'paste it'] } sub="One layer’s animation onto others — the move, not the place."
    marquee="COPY MOTION · نسخ الحركة · " panel={PANEL} steps={S_MOTION} stageH={(t) => timelineHeight(4, t)}
    stage={({f, p, w, tall, A}) => <KeyTimeline A={A} w={w} tall={tall} t0={0} t1={2.5} fps={FPS_AE} rows={copyPaste.rows(p)}
      playhead={f >= S_MOTION[1].at - 30 ? {t: copyPaste.time, glow: Math.min(ramp(f, S_MOTION[1].at + 10, S_MOTION[1].at + 20), 1 - ramp(f, S_MOTION[1].at + 30, S_MOTION[1].at + 50))} : undefined} />}
    end={['Animate once.', 'Use it everywhere.']} endSub="Position pasted as a move · Scale, Rotation, Opacity as they are" />
);
