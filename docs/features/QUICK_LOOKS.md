# MOE Quick's looks (v1.26)

The owner asked for more shapes of the wheel, modern and creative, then chose on a live preview (2026-12-26): five looks out of
fourteen, and six changes around them. The other nine are not built.

**Since v1.27 a slice can be pulled for its number: docs/features/QUICK_NUMBERS.md.** A look says where its dots sit (`grip`, `dots`).

## The five looks (`app/ui/quickLooks.js`)
| Look | What it does |
|---|---|
| **Cinema** (the default; was Live screen) | the middle is a small screen that plays what the command does |
| Bloom (was Fan) | the slice you point at opens and shows its shortcut; the others make room |
| Lantern (was Lamp) | a light under the slices follows the mouse |
| **MOE** (was Timeline) | the eight are keyframes on a round timeline, the mouse is the playhead |
| Eclipse (was Halo) | nothing but a line of light on the edge |

- **A look only draws.** Which slice is chosen, and how, is `pie.js`, the same for all of them. `create(id)` gives `{ r, nodes(), aim(i, blocked,
  action, say), move?, onPlace?, byDirection?, stop? }`.
- They are for MOE Quick's own window (`ui.pie.look`): chosen in MOE Quick Home, and in the full panel in Settings › Pie menu › Look. The pie inside a panel (hold Q) is as it was.
- Each one is one round, solid surface of 156 px. The window is cut to that circle (`main.js SHAPED`, `shapeWin.js`): no shadow, nothing
  half-transparent over the key colour, nothing outside the disc but the cancel. The slices' own boxes are never part of the cut.
- The fan goes by direction only, and its open slice always covers the direction that opened it, so it does not tremble.
- The lamp mixes solid colours from the theme and the accent and takes less light when a name would drop under 4.5 : 1 (`lampColours`, tested
  on every theme and accent).
- The live screen's pictures (`DEMO`) are drawings of the idea, never the user's layers, one for each command of the default wheel. Since v1.29
  everything else a slice may hold has one too (docs/features/QUICK_PICTURES.md); only a MOE tool keeps its name there.
  Since v1.36 they are all in one style, the Light, and this look's wheel is one quiet disc.
- Loops stop by themselves when nothing moves, and when the wheel closes. Reduced motion (After Effects panel setting or Windows') holds everything still.

## Around them
- **A colour for what a slice does**: keys, time, make, place (`famOf`, `--k-key` ... `--k-place` in `tokens.css`; `check-contrast` reads them).
- **The answer where the wheel was** (`shell.js doneCard`): the name, on what, and *Ctrl Z undoes it*. `quickPie.picked` promises only what is known: nothing
  for a command with its own window (it may be cancelled), no undo for Select All or the render queue. Something that failed says why, longer.
- **A slice that cannot run keeps the wheel open**, and the middle says what it needs.
- **The search remembers**: a click on the empty middle shows what was used last (before the first use, everyday effects). Nothing by that name: it says so
  and offers the same list; Enter runs nothing until one is picked. A small picture says effect, preset, menu command or MOE.
- **My pie** (Quick Home): a slice is filled with the wheel's own search, so it can hold an effect (`fx:<match name>|<name>`) or a preset
  (`pr:<file>`). Drag a slice on another to swap them.
- **Quick Home**: the same drawing as the window. Since v1.28 the look and the shortcut are in Quick's own settings (docs/features/QUICK_SETTINGS.md).

## Faults fixed
- A pointer that trembled as the window opened kept the wheel on an old selection: only a slice pointed at, or typing, holds the redraw now (`pie.aiming`).
- The list opened under a still mouse took the row under it, so Enter ran that one and not the first: only a hand that moves picks a row.
- Light theme: the small switch over a picture was dark words on a dark pill.
- The window's outline refused a radius over 400 px, which a wheel on a 300 % screen needs.
- The answer's font could arrive after the window was measured and lose its last letters: it is read at the start, and measured again.

## Proven
Mock and browser preview only: `tests/quicklooks.test.js`, `quickbare`, `plugins.scope`; every look x theme x kind of selection x slice in Chromium; the cut
compared pixel by pixel with what is drawn at 100 % and 300 %. **Not in After Effects yet**: how the round window looks over the timeline, and how smooth
the moving looks are there.

## The light on Cinema (v1.46, then Live screen)
The owner, 2026-12-30: "why has the main wheel become so plain, with no touch of beauty". They saw three strengths on a live preview and chose the quiet one.
- `quickLooks.js screenLook`: one gradient from the lower left (violet) to the upper right (peach), the light of `quickLight.js`. It is mixed into the theme's ground, so every line is solid: the edge 60 %, the ring of the middle 42 %, the lines between slices 16 %, the lit slice 30 %, its rim whole.
- The icons take `--lt-1` ... `--lt-5` (app.css) by where they stand; a dark and a light set.
- Drawn once when the wheel is drawn; nothing in it runs by itself. A slice fades by opacity alone.
- The colour chosen in the settings is still the search's, the number's and Pro's. The other four looks are as they were.

## Names (v1.57)
The owner asked for more creative names, and for the timeline look to be called MOE. Only the names changed: `screen`, `fan`, `light`, `playhead`, `halo` are what is saved.
