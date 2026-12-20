import React from 'react';
import {RecE, RecData} from '../../kit/RecE';
import {AccentName} from '../../kit/theme';
import wiggle from '../../../public/rec/wiggle.json';
import trim from '../../../public/rec/trim.json';
import delay from '../../../public/rec/delay.json';
import entry from '../../../public/rec/entry.json';
import titles from '../../../public/rec/titles.json';
import typewriter from '../../../public/rec/typewriter.json';
import texttools from '../../../public/rec/texttools.json';
import counter from '../../../public/rec/counter.json';
import ease from '../../../public/rec/ease.json';

/** Clips whose panel has its own live preview: the panel is recorded (capture/rec/<id>.js) and played by RecE. */
type Copy = {kicker: string; title: [string, string]; sub: string; marquee: string; end: [string, string]; endSub: string; plugin?: string};
export const REC_CLIPS: {id: string; rec: RecData; copy: Copy}[] = [
  {id: 'EaseCurves', rec: ease as RecData, copy: {kicker: 'Motion Control', title: ['Ease,', 'on the real curve'], sub: 'Presets, a drag on the graph, Copy ease — on the selected keys.', marquee: 'EASE · نعومة الحركة · ',
    end: ['Every key,', 'eased right.'], endSub: 'Value + speed graphs · Shift = ease in only · Copy / Paste ease'}},
  {id: 'Wiggle', rec: wiggle as RecData, copy: {kicker: 'Motion', title: ['Wiggle,', 'eight ways'], sub: 'Position, X, Y, an angle, rotation, scale, blink, flicker.', marquee: 'WIGGLE · اهتزاز · ',
    end: ['Shake it', 'your way.'], endSub: 'One click per wiggle · dials you drag · Detail for octaves'}},
  {id: 'TrimPaths', rec: trim as RecData, copy: {kicker: 'Motion', title: ['Trim Paths,', 'every move'], sub: 'Draw, erase, travel, from centre, ping-pong, loop.', marquee: 'TRIM PATHS · رسم الخط · ',
    end: ['Lines that', 'draw themselves.'], endSub: 'One click per move · Other end flips the direction'}},
  {id: 'Delay', rec: delay as RecData, copy: {kicker: 'Motion', title: ['Delay,', 'follow the leader'], sub: 'The first layer leads — the others follow, frames behind.', marquee: 'DELAY · تتابع · ',
    end: ['One moves.', 'All follow.'], endSub: 'Even · Blend · Spring · one dial for the delay'}},
  {id: 'Entry', rec: entry as RecData, copy: {kicker: 'Entry', title: ['Entrances,', 'in one click'], sub: 'Slide, rise, pop, spin — in an order you pick.', marquee: 'ENTRY · دخول · ',
    end: ['Every layer', 'arrives on cue.'], endSub: 'Order by screen · spread · In, Out or both'}},
  {id: 'Titles', rec: titles as RecData, copy: {kicker: 'Text', title: ['Titles,', 'in · hold · out'], sub: 'A whole title move in one click — words, not letters, in Arabic.', marquee: 'TITLES · عناوين · ',
    end: ['Text that', 'makes an entrance.'], endSub: 'Drag the timing bar · ease per side · accent sweep'}},
  {id: 'Typewriter', rec: typewriter as RecData, copy: {kicker: 'Text', title: ['Typewriter,', 'with a cursor'], sub: 'Types the text letter by letter — Arabic stays joined.', marquee: 'TYPEWRITER · كتابة · ',
    end: ['Type it', 'out loud.'], endSub: 'Cursor · rhythm · blink · delete after'}},
  {id: 'TextTools', rec: texttools as RecData, copy: {kicker: 'Text', title: ['Text tools,', 'one click each'], sub: 'Lens, highlight, rotator, karaoke, outline, echo.', marquee: 'TEXT TOOLS · أدوات النص · ',
    end: ['More than', 'just words.'], endSub: 'Typewriter · Kashida · Text on Path · and more'}},
  {id: 'Counter', rec: counter as RecData, copy: {kicker: 'Numbers', title: ['Counter,', 'any currency'], sub: 'Riyal, dirham, dollar — Arabic or Latin digits.', marquee: 'COUNTER · عدّاد · ',
    end: ['Numbers', 'that count.'], endSub: 'Currency sign · Arabic digits · short, minutes, hours'}},
];
export const makeRecClip = (rec: RecData, copy: Copy): React.FC<{accent?: AccentName}> => ({accent}) => <RecE accent={accent} rec={rec} {...copy} />;
