import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

/* The panel's own display face: Alexandria (SIL OFL 1.1, public/fonts/LICENSE-alexandria-OFL.txt), split like
   extension/css/tokens.css so Arabic and Latin come from the same family. */
const AR = 'U+0600-06FF,U+0750-077F,U+08A0-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC';
const LA = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+FEFF,U+FFFD';
let started = false;
export const loadMoeFonts = () => {
  if (started) return;
  started = true;
  loadFont({family: 'MOE Display', url: staticFile('fonts/alexandria-arabic-wght-normal.woff2'), weight: '100 900', unicodeRange: AR});
  loadFont({family: 'MOE Display', url: staticFile('fonts/alexandria-latin-wght-normal.woff2'), weight: '100 900', unicodeRange: LA});
};
