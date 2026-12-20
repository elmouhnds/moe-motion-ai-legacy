import React from 'react';
import {Composition} from 'remotion';
import {Kashida, KASHIDA_FRAMES} from './clips/Kashida';
import {FPS} from './kit/theme';

/** One composition per tool, square (1080²) and vertical (1080×1920). */
export const Root: React.FC = () => (
  <>
    <Composition id="Kashida-1x1" component={Kashida} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1080} defaultProps={{accent: 'purple' as const}} />
    <Composition id="Kashida-9x16" component={Kashida} durationInFrames={KASHIDA_FRAMES} fps={FPS} width={1080} height={1920} defaultProps={{accent: 'purple' as const}} />
  </>
);
