# MOE Quick: a name with its number, a slice pulled for it (v1.27)

The owner tried seven ideas on a live preview and approved two (2026-12-26). The other five are not built: guess the next step, repeat
with the hand, a slice that says what it needs, two commands in one, a shape that changes.

## Type a name and a number
`blur 40`, `opacity 50`, `scale 120`, `rotate -45`, `easy ease 80`, `fill #ff5a3c`, `توهج ٦٠`, with or without the space, `%`, `px` or `°`.
- The list shows only what takes a number, each with the number it will really use (`opacity 150` says 100 %). Enter runs it.
- Of several that fit (`blur`): what this person used, then what starts with the words, then the usual one (the order of the table).
- A colour is `#` and 3 or 6 digits; half a colour is shown and Enter waits. Six digits with no `#` are tried as a colour, then as a number.
- `t`, `s`, `r` are Opacity, Scale, Rotation: After Effects' own keys. What is really called that ("4-Color Gradient") is still found, below.
- Ctrl+Enter puts an effect on a new adjustment layer, as before.

## Pull a slice
- Three dots on the rim mark a slice that takes a number: an effect of the table (in My pie), Easy Ease, Easy Ease In and Out. In Timeline
  two dots sit beside its keyframe.
- Press it and move outward: the slice fills and the middle is the number. Inward takes it back. Ctrl is a fifth of the pace.
- After Effects changes once, on the release. Esc puts the slice back and the wheel stays open. Under 6 px it is a click, as before.
- If the window loses the focus while pulling, nothing runs.

## What it writes
| | Tool | |
|---|---|---|
| an effect | `quick.applyEffect` + `amount` or `colour` | a NEW effect with its main parameter set; an effect already on the layer is not touched |
| Opacity, Scale, Rotation | `quick.setValue` | the value; a key at the playhead, on a frame, when the property is animated; a mirrored layer stays mirrored |
| Easy Ease, In, Out | `quick.easeKeys` | Smart Ease's own engine with that influence, speed 0 |

- One host call, one Ctrl+Z, read back. A layer with an expression on that property, or a locked one, is left out and named; the answer says
  *on 2 of 3 layers*.
- The three belong to MOE Quick (`scope.QUICKS`), so they run when Quick is alone. `ui.byNumber` keeps the last two out of Ctrl+K, where the
  Motion Control and After Effects already do that job.

## The table (`features/quickapply/amounts.js`)
One main parameter for each of 14 effects. English name first, then match name, never by place. A missing parameter takes off what was
added and fails with the list of what is there. Names, match names and limits come from the recording of After Effects 26.5.3. **Fast Box Blur, Directional Blur
and Mosaic are not in that recording** (`unread: true`, no match name): the Tool Check reads them. A new effect is a new line, with evidence.

## Files
`amounts.js` (pure: table, words, clamp, pull), `quickapply/tools.js`, `host/ops/quickapply.jsx`, `quickSearch.numbers` / `runAmount`, `pie.js`
(`startPull`, on `scrub.track`), `quickLooks.js` (`grip`, `dots`, `rim`, `tint`).

## Proven
Mock and browser preview only: `tests/quicknumbers.test.js`; both ways in five looks and two themes in Chromium. The Tool Check has the
three tools. **Not in After Effects yet**: the three effects above, and whether the mouse is still heard past the edge of the round window while pulling (the way
from the name to the rim is about 50 px; the numbers need up to 100).
