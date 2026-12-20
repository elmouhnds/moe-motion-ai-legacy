import {useEffect, useState} from 'react';
import {continueRender, delayRender} from 'remotion';
import {FONT} from './theme';

/**
 * The largest font size (≤ base) at which every line fits maxW — measured by the browser with the real font
 * (canvas measureText once the font is loaded), so a long word never runs off the frame. ls = letter spacing in em.
 */
export const useFitSize = (lines: string[], base: number, maxW: number, ls = 0, weight = 800): number => {
  const key = lines.join('\n');
  const [em, setEm] = useState<number | null>(null);
  const [handle] = useState(() => delayRender(`fit ${key}`));
  useEffect(() => {
    let live = true;
    document.fonts.load(`${weight} 100px ${FONT}`, key).then(() => document.fonts.ready).then(() => {
      const ctx = document.createElement('canvas').getContext('2d');
      if (ctx && live) {
        ctx.font = `${weight} 100px ${FONT}`;
        setEm(Math.max(...lines.map((l) => ctx.measureText(l).width / 100 + ls * l.length)));
      }
      continueRender(handle);
    });
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return em ? Math.min(base, Math.floor(maxW / em)) : base;
};
