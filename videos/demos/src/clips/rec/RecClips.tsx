import React from 'react';
import {RecE, RecData} from '../../kit/RecE';
import {AccentName} from '../../kit/theme';
import wiggle from '../../../public/rec/wiggle.json';
import trim from '../../../public/rec/trim.json';
import delay from '../../../public/rec/delay.json';
import entry from '../../../public/rec/entry.json';
import reveals from '../../../public/rec/reveals.json';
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
import ds_backgrounds from '../../../public/rec/backgrounds.json';
import ds_templates from '../../../public/rec/templates.json';
import ds_icons from '../../../public/rec/icons.json';
import ds_productui from '../../../public/rec/productui.json';
import ds_brand from '../../../public/rec/brand.json';
import ds_guides from '../../../public/rec/guides.json';
import ds_scenecheck from '../../../public/rec/scenecheck.json';
import ds_deliver from '../../../public/rec/deliver.json';
import lk_lookstyles from '../../../public/rec/lookstyles.json';
import lk_lookglass from '../../../public/rec/lookglass.json';
import lk_lookzoom from '../../../public/rec/lookzoom.json';
import lk_lookcursor from '../../../public/rec/lookcursor.json';
import lk_lookgrade from '../../../public/rec/lookgrade.json';
import qk_quicklooks from '../../../public/rec/quicklooks.json';
import qk_quickscreen from '../../../public/rec/quickscreen.json';
import qk_quickfind from '../../../public/rec/quickfind.json';
import qk_quickmine from '../../../public/rec/quickmine.json';
import qk_quickhome from '../../../public/rec/quickhome.json';
import qk_quicksettings from '../../../public/rec/quicksettings.json';
import qk_quickglass from '../../../public/rec/quickglass.json';
import qk_quickkey from '../../../public/rec/quickkey.json';
import qk_quicknumbers from '../../../public/rec/quicknumbers.json';

/** Clips whose panel has its own live preview: the panel is recorded (capture/rec/<id>.js) and played by RecE. */
type Copy = {kicker: string; title: [string, string]; sub: string; marquee: string; end: [string, string]; endSub: string; plugin?: string; under?: boolean};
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
  {id: 'Reveals', rec: reveals as RecData, copy: {kicker: 'Reveals', title: ['See the reveal', 'before you use it'], sub: 'Rest on a tile and it plays — ink, smoke, shapes, wipes.', marquee: 'REVEALS · ظهور · ',
    end: ['Rest. Watch.', 'Reveal.'], endSub: "Previews rendered by MOE from each preset's own plan"}},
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
    end: ['Any layout.', 'Morph between two.'], endSub: 'One null drives the grid · Alt-click morphs between two'}},
  {id: 'MgClone', rec: mg_clone as RecData, copy: {plugin: 'MOE MoGraph', kicker: 'Clone', title: ['Clone,', 'one becomes many'], sub: 'Drag the count — honeycomb, brick or straight.', marquee: 'CLONE · استنساخ · ',
    end: ['One layer.', 'A whole grid.'], endSub: 'Up to 20 × 12 · seven layouts · one null drives it'}},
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
  // MOE Design (batch 6): the Design plugin's pages, recorded on the mock host
  {id: 'DsBackgrounds', rec: ds_backgrounds as RecData, copy: {plugin: 'MOE Design', kicker: 'Backgrounds', title: ['Backgrounds', 'that loop'], sub: 'Gradient, mesh, motion and grain — live on the stage.', marquee: 'BACKGROUNDS · خلفيات · ',
    end: ['Pick a look.', 'It loops.'], endSub: 'Linear · radial · mesh · 52 palettes · one layer'}},
  {id: 'DsTemplates', rec: ds_templates as RecData, copy: {plugin: 'MOE Design', kicker: 'Templates', title: ['Templates,', 'native layers'], sub: 'Lower thirds, titles, callouts — Arabic mirrored.', marquee: 'TEMPLATES · قوالب · ',
    end: ['Real layers.', 'Ready to edit.'], endSub: 'Text measured by After Effects · its own comp · Arabic right to left'}},
  {id: 'DsIcons', rec: ds_icons as RecData, copy: {plugin: 'MOE Design', kicker: 'Shapes & Icons', title: ['Icons', '& shapes'], sub: '1,899 icons and native shapes — double-click.', marquee: 'ICONS · أيقونات · ',
    end: ['Double-click.', 'It animates in.'], endSub: 'Lucide icons · native shape layers · they stay editable'}},
  {id: 'DsProductUI', rec: ds_productui as RecData, copy: {plugin: 'MOE Design', kicker: 'Product UI', title: ['Product UI,', 'that moves'], sub: 'Buttons, toggles, notifications — built as layers.', marquee: 'PRODUCT UI · واجهات · ',
    end: ['UI pieces.', 'Already animated.'], endSub: 'Button click · toggle · notification · stat card'}},
  {id: 'DsBrand', rec: ds_brand as RecData, copy: {plugin: 'MOE Design', kicker: 'Brand', title: ['Brand,', 'by role'], sub: "Each client's colours, type and motion — on your layers.", marquee: 'BRAND · هوية · ',
    end: ['Pick the client.', 'On brand.'], endSub: 'Colours by role · contrast-checked · type and ease too'}},
  {id: 'DsGuides', rec: ds_guides as RecData, copy: {plugin: 'MOE Design', kicker: 'Deliver', title: ['Guides,', 'one click'], sub: 'Safe zones, thirds, golden ratio — real guides.', marquee: 'GUIDES · خطوط إرشاد · ',
    end: ['Safe zones.', 'Real guides.'], endSub: 'Social safe zones are approximate published figures'}},
  {id: 'DsSceneCheck', rec: ds_scenecheck as RecData, copy: {plugin: 'MOE Design', kicker: 'Scene Check', title: ['Scene Check,', 'read the comp'], sub: 'What fits, a motion timeline, a quality check.', marquee: 'SCENE CHECK · فحص المشهد · ',
    end: ['One read.', 'Nothing changed.'], endSub: 'Timeline · quality check · storyboard schematic'}},
  {id: 'DsDeliver', rec: ds_deliver as RecData, copy: {plugin: 'MOE Design', kicker: 'Deliver', title: ['Deliver,', 'every format'], sub: '9:16, 1:1, 4:5 — re-stacked from measured boxes.', marquee: 'DELIVER · كل المقاسات · ',
    end: ['One comp.', 'Every format.'], endSub: 'Originals untouched · each result measured and checked'}},
  {id: 'LkStyles', rec: lk_lookstyles as RecData, copy: {plugin: 'MOE Look', kicker: 'Styles', title: ['Styles,', 'one effect'], sub: 'Shadow, glow and light sweep — tuned on a live card.', marquee: 'STYLES · ستايلات · ',
    end: ['Pick a style.', 'Drag to tune.'], endSub: 'One native effect, named MOE Style'}},
  {id: 'LkGlass', rec: lk_lookglass as RecData, copy: {plugin: 'MOE Look', kicker: 'Thick Glass', title: ['Thick Glass,', 'real depth'], sub: 'Chrome, Liquid Gold, Arctic Ice — tinted your way.', marquee: 'THICK GLASS · زجاج · ',
    end: ['Glass with', 'real depth.'], endSub: 'Named MOE Glass layers and effects · restorable'}},
  {id: 'LkZoom', rec: lk_lookzoom as RecData, copy: {plugin: 'MOE Look', kicker: 'Zoom', title: ['Zoom,', 'punch in'], sub: 'Punch-in, smooth zoom, detail, spotlight.', marquee: 'ZOOM · زووم · ',
    end: ['Zoom where', 'it matters.'], endSub: 'Keys on one MOE Zoom rig · your layers untouched'}},
  {id: 'LkCursor', rec: lk_lookcursor as RecData, copy: {plugin: 'MOE Look', kicker: 'Cursor', title: ['A cursor', 'that clicks'], sub: 'Clicks on your layers, in screen order.', marquee: 'CURSOR · كيرسر · ',
    end: ['Point.', 'Click.'], endSub: "Each click at the layer's measured centre"}},
  {id: 'LkGrade', rec: lk_lookgrade as RecData, copy: {plugin: 'MOE Look', kicker: 'Key & Colour', title: ['Read the shot,', 'then grade'], sub: 'Analyze a layer, then recolour it in one click.', marquee: 'GRADE · تلوين · ',
    end: ['Read it.', 'Grade it.'], endSub: 'One MOE Grade effect · checked by read-back'}},
  {id: 'QkLooks', rec: qk_quicklooks as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Five looks', title: ['One wheel,', 'five looks'], sub: 'Live screen, Fan, Lamp, Timeline, Halo — pick yours from the gear.', marquee: 'LOOKS · خمس أشكال · ',
    end: ['Same eight.', 'Your look.'], endSub: 'A look only draws — the slices work the same in all five'}},
  {id: 'QkScreen', rec: qk_quickscreen as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Live screen', title: ['See it', 'before you click'], sub: 'Point at a slice — the middle plays what it does.', marquee: 'LIVE SCREEN · شاشة حية · ',
    end: ['Point.', 'Watch.'], endSub: 'Drawings of each command — not your layers'}},
  {id: 'QkFind', rec: qk_quickfind as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Search', title: ['Type it,', "don't hunt"], sub: 'A typo or Arabic still finds the effect. Enter applies it.', marquee: 'SEARCH · ابحث · ',
    end: ['Type. Enter.', 'Done.'], endSub: 'Next time, what you used last comes first'}},
  {id: 'QkMine', rec: qk_quickmine as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'My pie', title: ['Your eight,', 'your order'], sub: 'Any effect, preset or command in a slice — drag to swap.', marquee: 'MY PIE · قائمتك · ',
    end: ['Yours.', 'Every time.'], endSub: 'Filled with the same search as the wheel'}},
  {id: 'QkHome', rec: qk_quickhome as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Quick Home', title: ['The right eight', 'for what you select'], sub: "After Effects' own commands for keys, layers, text and shapes.", marquee: 'QUICK HOME · كويك · ',
    end: ['Select.', 'The wheel follows.'], endSub: "Shortcuts shown are After Effects' published defaults"}},
  {id: 'QkSettings', rec: qk_quicksettings as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Settings', title: ['Settings,', 'on the wheel'], sub: 'A small gear beside the close button. You never leave the wheel.', marquee: 'SETTINGS · إعدادات · ',
    end: ['Your colour.', 'Your look.'], endSub: 'Look, theme and colour, right where you work'}},
  {id: 'QkGlass', rec: qk_quickglass as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'See-through', title: ['See your comp', 'through it'], sub: 'From solid to 40 % see-through.', marquee: 'SEE-THROUGH · شفاف · ', under: true,
    end: ['Solid,', 'or see-through.'], endSub: 'You choose how much shows'}},
  {id: 'QkKey', rec: qk_quickkey as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'Shortcut & slices', title: ['Your keys,', 'your eight'], sub: 'Change the shortcut and fill the slices from the wheel itself.', marquee: 'YOUR EIGHT · أدواتك · ',
    end: ['Set it once.', 'Use it all day.'], endSub: 'Any effect, preset or command in a slice'}},
  {id: 'QkNumbers', rec: qk_quicknumbers as unknown as RecData, copy: {plugin: 'MOE Quick', kicker: 'By number', title: ['Say how much,', 'in one go'], sub: 'Type blur 40, or pull a slice for its number.', marquee: 'BLUR 40 · بلر ٤٠ · ',
    end: ['Type it.', 'Or pull it.'], endSub: 'Effects, opacity, scale, rotation, ease and colour'}},
];
export const makeRecClip = (rec: RecData, copy: Copy): React.FC<{accent?: AccentName}> => ({accent}) => <RecE accent={accent} rec={rec} {...copy} />;
