# MOE Quick on its own (v1.25)

The owner approved five changes on a live preview (2026-12-26): the boundary, the wheel, the search, the speed and the home.
MOE Quick is free; the other plugins are not.

## What Quick runs
| On this computer | Search, MOE and My pie hold |
|---|---|
| MOE Quick only | After Effects' effects, animation presets and menu commands |
| + a MOE plugin | the same + that plugin's own tools |
| + the full MOE Motion AI | everything |

- One place decides: `app/ui/scope.js` `reach(app)` (null = everything, `[]` = After Effects only, else the plugins here).
  `has(app, tool)`, `missing(app, action)` and `refuses(app, tool)` are read from it. Never a second list.
- **One gate**: `core/executor.js` asks `services.reach` before a run, beside the licence. The search and the pie only
  offer what passes, but a saved pie, a recipe or a repeat goes through the same gate (code `NOT_HERE`).
- What is here: After Effects' own list of extensions (`getExtensions`) and the folders beside this one that MOE's
  installer wrote (`system.siblings`), because a plugin installed while After Effects is open is not in the first yet.
- The Quick window that comes with the full panel is part of it: the product or the extension id says so, and nothing is held back.
- `kit.trash`, `kit.removeRig` and `links.relink` always run: they take MOE's work away or repair it.
- A slice of My pie whose plugin is gone stays and says "in MOE Look". The MOE set needs one plugin; what it cannot fill
  with MOE tools it fills with After Effects' commands.

## The wheel
**Since v1.26 the wheel is a disc in five looks: docs/features/QUICK_LOOKS.md.** What follows is 1.25's.

Every chip was 82 x 60 (icon, name, shortcut as plain words) on a ring of 122 px in the 330 x 344 window: none touch and none leave
it (`tests/quickbare.test.js`). The slice you point at is filled with the accent, the round search in the middle says its name
and shortcut, and an arc on its rim turns to it. At rest the middle says how much is selected.
The window is cut to what is drawn. The search bar is round at the top and its list at the bottom, and `shapeWin.partOf` lets
each reach into the other so the seam is neither cut nor black.

## The search (`app/ui/quickRank.js`, pure)
- Exact name, start of the name, start of a word, first letters ("gb"), inside the name, one slip of the finger ("gausian"), description.
- Then what this person runs (`quick-used`, on this computer only, the last 200), then what motion designers reach for daily (`COMMON`).
- Arabic words for the everyday effects ("توهج" finds Glow).
- The letters that matched are bold; the row says the shortcut or the category; the foot says what Enter will do and to how many layers.

## Ready on the first letter (`features/quickapply/catalog.js`)
The list of effects, presets and commands is kept on the disk, one for each After Effects (`quick-catalog-25`, `-26`). It opens
from there, and is read again from After Effects when it is older than 10 minutes. A read that fails or brings no effects
never replaces a good list. A plugin or preset installed in After Effects a moment ago can therefore take 10 minutes to appear.

## The home
(1.25; redrawn in 1.26.) The same chips as the window, *Runs your plugins* with a check on each one here, and a picker that offers only what runs.
In a narrow panel the chips narrow and the shortcut moves to the card of the slice you click.

## Later
When the licence goes live (docs/features/LICENCE.md), a paid tool run from Quick must follow the licence of its own plugin.
Today the gate asks only whether the plugin is installed.

## Proven
Mock and browser preview only: `tests/quickreach.test.js`, `quickbare`, `quickshape`, `plugins.scope`. **Not in After Effects yet**:
`getExtensions` listing the other plugins, the window's shape with the search open, and the opening time.
