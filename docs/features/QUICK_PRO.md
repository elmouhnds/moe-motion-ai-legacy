# The Pro wheel (v1.40) - MOE Quick for Premiere Pro

The owner asked for sixteen commands an editor really uses, each made of several things and reading the timeline first, eight of them on the wheel. The previews were
approved on 2026-12-29 for Premiere Pro. **After Effects has none yet**: the owner wants its sixteen changed first (`extension/app/ui/host.js pro: null`).

## The wheel
- **Pro** (left of the wheel) or **Tab** turns it; the next press of the shortcut always starts with the everyday side.
- The gear, while Pro is on, opens the page that chooses eight of the sixteen: take one out, tap another, Done. Nothing is kept before Done (`ui.pie.pro`). Search finds all sixteen.
- It needs MOE Quick Link (Premiere 25.6 or newer). Without it the slices say so.

## The sixteen (`premiere/uxp/plan.js` decides, `pro.js` writes)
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
