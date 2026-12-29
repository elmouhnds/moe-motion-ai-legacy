# The keyframe slider (v1.24.6)

**The owner** (2026-12-24), about the dials: *"instead of the circle, sliders in the shape of a keyframe"*, then, after a live
preview of three keys (linear, Easy Ease, plain diamond): *"build the plain keyframe"*.

One control for every number on a page: `ccControls.slider(key, options)`. The number is the big thing, a thin line under it is
its range, and the handle is After Effects' own diamond key. The dial (`knob`) and the bar (`bar`) are gone.

## What it does
| Do | Result |
|---|---|
| Drag anywhere on it | the number follows, and the key stays exactly under the hand (Shift x10, Ctrl fine) |
| Click the line | goes there |
| Click the number | type |
| Double-click | back to its default (the tooltip names it) |
| Esc while dragging | the number it had |

One write when the hand lets go, as before (docs/features/DRAG_ENGINE.md).

## The line
- **The everyday value sits near the middle** (`curveOf`). Duration is 0.1-4 s and is nearly always about 0.6 s; on an even line
  that is the first eighth. Where the default is in the first 40 % of its range the line is
  bent so the default lands at 42 %. A long range whose default is 0 (Blur) is bent a little, for finer small values.
  A range that goes through zero (Angle, Turn) stays even and fills from its zero.
- The handle and the hand use the same line: `scrub.js` measures the travel on `[data-groove]` and converts with the same curve.
- The number is in the accent colour when it is not the default.
- An option it cannot use now is faint, does not drag, and its tooltip says why.

## The finer slider (v1.35, Entry; option `fine`)
The same line and the same key, with a ruler that rises near the key, a hollow key where the drag began, "+0.32" while dragging, a small dot at the
recommended value, and small words from the option (`fine: (v) => '15 f'`). Only Entry has it; another page gets it after its own preview.

## Where
Entry, Wiggle / Trim / Delay in Motion, Titles and the text tools, the Counter, Looks, Styles, Backgrounds, and the tap time in
Quick. Two in a row; a last one alone takes the whole width. Tool forms and the other plain sliders got the same diamond handle.
The Mix's tall squares (Duration, Stagger) stay: they are switches with a level, not numbers in a row.

## For the next number
Use `X.slider`. Never a dial, a bar or a new look for a number. `note` is a word beside the name ("off"), `unit` follows the number.
