# MOE Quick: a picture for everything on the wheel (v1.29)

The owner asked (2026-12-27) for a library of shapes and motion for most of what a person may put on their own wheel, and approved all three parts on a
live preview (`prototypes/quick-library`).

## One style: the Light (v1.36, `app/ui/quickLight.js`)
The owner (2026-12-28): the pictures were random shapes with no identity. Turned down on previews: a two-tone key, the layer as a hero, Google's Material look, MOE's mark in a tile. Chosen:
one disc, simple and elegant, quick, then this treatment of it (`prototypes/quick-identity`).
- **One soft orb on nothing**: no frame, no ground, no logo. Its light runs from one side to the other, so a turn or a flip is seen. Lines are thin, bars are soft pills, keys are dots.
- **One colour**, laid on everything light: violet, rose, peach. A picture about colour (`scene`, the category Color Correction) and one that fills the circle (`fills`) keep their own.
- **One round is 1.5 s**; the change takes about half a second, then the result rests. Reduced motion shows one still moment.
- **Light themes**: the picture is drawn as its own negative (dark on light) and the colour is laid on the dark parts.
- **From outside**: `outPreset(name)` is a path of four keys made from the preset's name, so each keeps its own; `outTool(name)` is two letters and a ring that closes half way.
- The live screen's wheel is one even disc; only the slice under the mouse lights up. The other four looks did not change.
- A new picture is drawn on this pen only. Never a second style, never a ground behind it.

## What it is (`app/ui/quickPictures.js`)
| Part | Holds |
|---|---|
| `COMMANDS` | 68 menu commands beyond the wheel's own 29: menu name, slice name, After Effects' default shortcut, icon, what it needs, picture |
| `EFFECTS`, `MATCH` | 290 effects: icon and picture. 276 have their match names, so an After Effects of any language gets the same; 14 (the VR effects, Cryptomatte, Video Limiter) are not in the Scripting Guide and are found by their English name |
| `FAMILY` | another maker's effect: an icon by its category; its picture is `outTool` |
| `PRESETS` | 16 kinds of preset, by folder; a person's own presets have theirs |
| `SHORT` | names that a slice would cut; the tool still gets the whole name |

- **The pictures play in the Live screen look**, in the middle of the wheel. The other four looks have no screen: they get the icons and the names.
- A picture is a drawing of the idea on our own sample, never the user's layers and never After Effects' render.
- A MOE tool on a slice has no picture: it shows its name.
- Icons come from Lucide through `tools/build-ui-icons.js` (`lu-<name>`), from the library's own list.
- The search list and the slice picker keep their four small pictures (effect, preset, menu command, MOE).

## The 15 new commands
In `quickapply/catalog.js MENU` like the others: found again by name, and offered only when this After Effects answers for the name. A saved catalogue that
asked for fewer names is read again at once. *Ctrl Z undoes it* is not promised for the clipboard, saving, views, the project or tracking (`quickPie.NO_UNDO`).
New Comp whose window was closed is not called done: the project's items are counted before and after.

## The 30 commands and 126 effects of v1.36
The commands' names are Adobe's English names, written here and not read in an After Effects: one it does not answer for is not offered. The effects' match names were read in the Scripting Guide
(ae-scripting.docsforadobe.dev, First-Party Effect Match Names) in 1.36.1; none was guessed. *Ctrl Z undoes it* is promised for none of the 30 (`NO_UNDO`). An effect that does what a known one does shares its picture.

## Check
`tests/quickpictures.test.js`; `node tools/audit-pictures.js` (all of them on the five looks: no cut name, every icon, every picture moves).
**Not in After Effects yet**: whether it knows each of the 15 names, and how smooth the pictures are there.
