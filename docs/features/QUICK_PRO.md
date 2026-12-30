# The Pro wheel - MOE Quick for Premiere Pro (v1.40) and After Effects (v1.43)

The owner asked for sixteen commands an editor really uses, each made of several things and reading the timeline first, eight of them on the wheel. The previews were
approved on 2026-12-29 for Premiere Pro. After Effects' own sixteen, changed as the owner asked, were
approved on 2026-12-30 from a second preview; they are at the end of this page.

## The wheel
- **Pro** (left of the wheel) or **Tab** turns it; the next press of the shortcut always starts with the everyday side.
- The gear, while Pro is on, opens the page that chooses eight of the sixteen: take one out, tap another, Done. Nothing is kept before Done (`ui.pie.pro`). Search finds all sixteen.
- In Premiere it needs MOE Quick Link (Premiere 25.6 or newer). Without it the slices say so.

## Premiere's sixteen (`premiere/uxp/plan.js` decides, `pro.js` writes)
| Command | Reads | Does | Undo steps |
|---|---|---|---|
| Punch In | the playhead, how many clips | one clip: 112 % from the playhead; several: every second one | 1 |
| Slow Push | each clip's length | two scale keys, gentler on a long clip, in and out in turn | 1 |
| Zoom Cut / Whip Cut | the cut nearest the playhead | scale (and slide) on both sides, blur only at the cut | 2 |
| J-Cut | the free sound before the next clip | its sound starts up to 0.4 s early, the last one ends there | 1, or 2 |
| Duck Music | other sound over the selected music (muted tracks and clips that are off do not count) | 12 dB lower under it; pauses under 0.7 s stay low. It looks at places, it does not listen | 1 |
| Fade In & Out | length, picture or sound | half a second at most, a quarter of a short clip | 1 |
| Vertical Fill | the picture's size and the frame | a copy above, the clip below covers the frame, blurred | 3 |
| Beat Hit / Cut to Beat | the markers | a pulse on each / clips end on them, never longer than they are | 1 |
| Close Gaps | every track | closes what is empty on all of them, markers go too; refused with captions | 1 |
| Clean Joins | every cut in the sound | two quiet frames; the same sound running on is left alone | 1 |
| Split Screen | 2 to 4 clips above each other | scale, place and Crop | 2 |
| PiP Corner | size, corner | small with a shadow; again: the next corner | 2, then 1 |
| Impact Shake | the playhead | half a second that dies away; the slide is always smaller than what the enlargement hides | 1 |
| Final Check | the whole timeline | markers named `MOE: ...` on black gaps, clips under 3 frames, clips that are off; its old marks go first | 1 |

## Rules it keeps
- A clip with keyframes of its own on that number is left alone and counted. A clip with another speed gets no keyframes: a key's time is the time of the source.
- Everything is read back. If a Premiere drops the keyframes that came in the same step as "keyframes on", they are written again in a step of their own, and the answer says how many Ctrl+Z.
- An effect's settings are looked for before anything is written: a Premiere in another language refuses and stays as it was.
- After a trim or a move every clip's place is compared with what was asked; if one is elsewhere the answer says to press Ctrl+Z.

## Where the facts come from (read 2026-12-29)
- Adobe's UXP reference: ComponentParam, Keyframe, PointF, SequenceEditor, VideoClipTrackItem, AudioClipTrackItem, Markers, TickTime, Metadata. All from 25.6.
- Not in Adobe's reference, from its developer forum (threads 11697 and 11868): a key's position counts from the source, stills start at one hour (both are `getInPoint`); a place is written with `PointF`; the start value of
  Position reads 0.5, 0.5. One person there saw keys that the panel did not show.
- **Guesses, to be seen in Premiere:** the text of the size column (`Video Info`, "1920 x 1080 (1.0)"); that a trim of the start keeps the sound in step (read back, and put right once); that moving a picture leaves its linked sound where it
  is; that a copy brings no second sound; that "Set to Frame Size" is not on (then the sizes of Vertical Fill, Split Screen and PiP Corner are wrong).

## Check
`tests/premiere.pro.test.js` (the maths and what is written, on the strict stand-in), `tests/premiere.test.js` (all of them on every kind of selection), `node tools/audit-premiere.js`. **Nothing here ran in a real Premiere Pro yet.**

## After Effects' sixteen (v1.43: `features/pro/plan.js` decides, `tools.js` does, `host/ops/pro.jsx` reads and writes)
| Command | Reads | Does |
|---|---|---|
| Silky Keys | the speed on both sides of every key | soft out of the first key, soft into the last, the ones between keep the speed of the move, a turn rests; Motion Blur only on what moves |
| Slow Zoom | the Work Area, the camera | a push-in on `MOE Slow Zoom` (or the comp's own camera), with a `MOE Life` number at 0 |
| Speed Ramp | the footage's frame rate | slow at the playhead, the same start, end and length; Frame Blending only without spare frames |
| Tight Pre-comp | the box of the content over its whole move | a pre-comp as big and as long as that; nothing shifts |
| True Duplicate | every pre-comp inside | a copy that shares none of them; with nothing selected, of the whole comp |
| Auto Matte | the top layer's picture | Alpha when it has transparency, Luma when it is black and white |
| Smart Sequence | the lengths | one after the other, an overlap that fits the shortest, each fades over the next |
| Comp Check | this comp and the ones inside | missing files and fonts, broken expressions, Solo, Guide, pictures over their size: a list whose rows go there. Changes nothing |
| Freeze Hold | the playhead | holds a second, then the same move goes on; Shift: the later layers move too |
| Seamless Loop | the first and last values | closes the move and repeats it; the Work Area is one turn |
| Parallax 2.5D | the order and the sizes | 3D depth and a camera; the first frame does not change, no edge shows; `MOE Depth` is its number |
| Fill Frame | shape against shape | fills without stretching; a tall picture in a wide frame keeps its shape over a blurred copy |
| Scene Split | the picture (After Effects' Scene Edit Detection) | one layer per shot |
| Colour Link | the colours of fills and solids | up to six on one Null `MOE Colours`; a shared solid is never changed |
| Fit Time | the last thing seen | the comp ends there; inside another comp it asks for a second press |
| Render Ready | the content, the folder, the queue | the Render Queue with the next free `_vNN`. It never starts the render |

- **One Ctrl+Z.** Tight Pre-comp, Parallax 2.5D and Auto Matte measure first: Edit > Undo shows one more, harmless step before theirs.
- Locked layers, a person's own expressions, mattes and links are left alone and named in the answer.
- The tools belong to MOE Quick (`scope.js PRO`) and are hidden in the panels; the Pro side is not on the Quick that comes with the full panel. Both programs share the page that picks the eight (`app/ui/proPick.js`).
- **Check**: `tests/pro.ae.test.js` (each command on the mock, with the eases After Effects plays), `tests/pro.wheel.test.js`, and thirteen rows in the Tool Check. Not in the Tool Check: Scene Split (it needs a real video), Comp Check, Render Ready.
- **Nothing here ran in a real After Effects yet.** First to be seen there: Scene Edit Detection from a script, the size of a camera's zoom against the frame, the names of the output templates.
