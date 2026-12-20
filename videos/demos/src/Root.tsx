import React from 'react';
import {Composition} from 'remotion';
import {Kashida, KASHIDA_FRAMES} from './clips/Kashida';
import {KashidaB} from './clips/KashidaB';
import {KashidaC} from './clips/KashidaC';
import {KashidaD} from './clips/KashidaD';
import {KashidaE} from './clips/KashidaE';
import {KashidaF} from './clips/KashidaF';
import {FPS} from './kit/theme';
import {REC_CLIPS, makeRecClip} from './clips/rec/RecClips';
import {LoopKeys, LOOP_FRAMES} from './clips/loop/LoopClip';
import {AnchorPoint, ANCHOR_FRAMES, AlignLayers, ALIGN_FRAMES, SmartNull, NULL_FRAMES} from './clips/layer/LayerClips';
import {KeysToPlayhead, KEYS_PLAYHEAD_FRAMES, SpaceKeys, KEYS_SPACE_FRAMES, OffsetKeys, KEYS_OFFSET_FRAMES, RandomTiming, KEYS_RANDOM_FRAMES,
  StaggerLayers, KEYS_STAGGER_FRAMES, ReverseKeys, KEYS_REVERSE_FRAMES, MirrorKeys, KEYS_MIRROR_FRAMES, CloneKeys, KEYS_CLONE_FRAMES,
  RetimeKeys, KEYS_RETIME_FRAMES, CopyPasteMotion, KEYS_MOTION_FRAMES} from './clips/keys/KeyClips';

const KEYS = [['KeysToPlayhead', KeysToPlayhead, KEYS_PLAYHEAD_FRAMES], ['SpaceKeys', SpaceKeys, KEYS_SPACE_FRAMES], ['OffsetKeys', OffsetKeys, KEYS_OFFSET_FRAMES], ['RandomTiming', RandomTiming, KEYS_RANDOM_FRAMES],
  ['StaggerLayers', StaggerLayers, KEYS_STAGGER_FRAMES], ['ReverseKeys', ReverseKeys, KEYS_REVERSE_FRAMES], ['MirrorKeys', MirrorKeys, KEYS_MIRROR_FRAMES], ['CloneKeys', CloneKeys, KEYS_CLONE_FRAMES],
  ['RetimeKeys', RetimeKeys, KEYS_RETIME_FRAMES], ['LoopKeys', LoopKeys, LOOP_FRAMES], ['CopyPasteMotion', CopyPasteMotion, KEYS_MOTION_FRAMES],
  ['AnchorPoint', AnchorPoint, ANCHOR_FRAMES], ['AlignLayers', AlignLayers, ALIGN_FRAMES], ['SmartNull', SmartNull, NULL_FRAMES]] as const;

/** One composition per tool, square (1080²) and vertical (1080×1920). */
export const Root: React.FC = () => (
  <>
    <Composition id="Kashida-1x1" component={Kashida} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
    <Composition id="Kashida-9x16" component={Kashida} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaB-1x1" component={KashidaB} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'blue' as const}} />
    <Composition id="KashidaB-9x16" component={KashidaB} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'blue' as const}} />
    <Composition id="KashidaC-1x1" component={KashidaC} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'green' as const}} />
    <Composition id="KashidaC-9x16" component={KashidaC} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'green' as const}} />
    <Composition id="KashidaD-1x1" component={KashidaD} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaD-9x16" component={KashidaD} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaE-1x1" component={KashidaE} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaE-9x16" component={KashidaE} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaF-1x1" component={KashidaF} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
    <Composition id="KashidaF-9x16" component={KashidaF} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
    {/* MOE Animate · batch 1, Key timing (Style E) */}
    {KEYS.map(([id, C, n]) => (
      <React.Fragment key={id}>
        <Composition id={`${id}-1x1`} component={C} durationInFrames={n} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
        <Composition id={`${id}-9x16`} component={C} durationInFrames={n} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
      </React.Fragment>
    ))}
    {/* recorded-panel clips (Style E) */}
    {REC_CLIPS.map(({id, rec, copy}) => {
      const C = makeRecClip(rec, copy);
      return (
        <React.Fragment key={id}>
          <Composition id={`${id}-1x1`} component={C} durationInFrames={rec.frames} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
          <Composition id={`${id}-9x16`} component={C} durationInFrames={rec.frames} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
        </React.Fragment>
      );
    })}
  </>
);
