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
import mg_arrange from '../../../public/rec/arrange.json';
import mg_clone from '../../../public/rec/clone.json';
import mg_effectors from '../../../public/rec/effectors.json';
import mg_colours from '../../../public/rec/colours.json';
import mg_trails from '../../../public/rec/trails.json';
import mg_textclone from '../../../public/rec/textclone.json';
import mg_carousel from '../../../public/rec/carousel.json';
import mg_proximity from '../../../public/rec/proximity.json';
import mg_cells from '../../../public/rec/cells.json';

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
  // MOE MoGraph (batch 5): the MoGraph Instrument and its library, recorded on the mock host
  {id: 'MgArrange', rec: mg_arrange as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Arrange', title: ['Arrange,', 'any shape'], sub: 'Grid, spiral, sunflower, globe — your layers, one click.', marquee: 'ARRANGE · ترتيب · ',
    end: ['Any layout.', 'Morph between two.'], endSub: 'One null drives the grid · Alt-click morphs · one Ctrl+Z'}},
  {id: 'MgClone', rec: mg_clone as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Clone', title: ['Clone,', 'one becomes many'], sub: 'Drag the count — honeycomb, brick or straight.', marquee: 'CLONE · استنساخ · ',
    end: ['One layer.', 'A whole grid.'], endSub: 'Up to 20 × 12 · seven layouts · one Ctrl+Z'}},
  {id: 'MgEffectors', rec: mg_effectors as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Effect', title: ['Effectors,', 'fields that move'], sub: 'Grow, move, turn or tint the items near a null.', marquee: 'EFFECTORS · مؤثرات · ',
    end: ['Move the null.', 'The grid reacts.'], endSub: 'Sphere · box · linear · noise · spring'}},
  {id: 'MgColours', rec: mg_colours as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Colours', '& tracers'], sub: 'Colour every clone, draw lines between them.', marquee: 'COLOURS · ألوان · ',
    end: ['Colour it.', 'Connect it.'], endSub: 'Cycle · gradient · random · tracer line, grid, hub'}},
  {id: 'MgTrails', rec: mg_trails as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Trails,', 'motion echoes'], sub: 'Copies that follow a move, a few frames behind.', marquee: 'TRAILS · أثر الحركة · ',
    end: ['One move.', 'Its echo.'], endSub: 'Echo · ghost · spin · no keys on the copies'}},
  {id: 'MgTextCloner', rec: mg_textclone as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Text Cloner,', 'word by word'], sub: 'One text becomes a grid of its words or letters.', marquee: 'TEXT CLONER · نص مستنسخ · ',
    end: ['Split it.', 'Arrange it.'], endSub: 'Words or letters · Arabic by words'}},
  {id: 'MgCarousel', rec: mg_carousel as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Carousel,', 'in 3D'], sub: 'Your layers on a turning ring.', marquee: 'CAROUSEL · دوّار · ',
    end: ['Round', 'and round.'], endSub: '3D · tilted · quick · one null turns it'}},
  {id: 'MgProximity', rec: mg_proximity as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Proximity,', 'react to a point'], sub: 'Layers grow or step aside as a point passes.', marquee: 'PROXIMITY · قرب · ',
    end: ['Bring it near.', 'Watch them react.'], endSub: 'Grow · repel · one null you move'}},
  {id: 'MgCells', rec: mg_cells as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Library', title: ['Cells,', 'split the screen'], sub: 'Halves, quarters, tiles — one layer per cell.', marquee: 'CELLS · تقسيم الشاشة · ',
    end: ['Split the frame.', 'Fill every cell.'], endSub: '2 × 2 · 3 × 2 · split · each layer fitted'}},
];
export const makeRecClip = (rec: RecData, copy: Copy): React.FC<{accent?: AccentName}> => ({accent}) => <RecE accent={accent} rec={rec} {...copy} />;
