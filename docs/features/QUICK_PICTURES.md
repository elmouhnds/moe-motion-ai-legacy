# MOE Quick: a picture for everything on the wheel (v1.29)

The owner asked (2026-12-27) for a library of shapes and motion for most of what a person may put on their own wheel, and approved all three parts on a
live preview (`prototypes/quick-library`).

## What it is (`app/ui/quickPictures.js`)
| Part | Holds |
|---|---|
| `COMMANDS` | 38 menu commands beyond the wheel's own 29: menu name, slice name, After Effects' default shortcut, icon, what it needs, picture |
| `EFFECTS`, `MATCH` | 164 effects: icon and picture; their match names, so that an After Effects of any language gets the same |
| `FAMILY` | an effect that is not in the table: by the category After Effects lists it in, else a general one |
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

## Check
`tests/quickpictures.test.js`; `node tools/audit-pictures.js` (all of them on the five looks: no cut name, every icon, every picture moves).
**Not in After Effects yet**: whether it knows each of the 15 names, and how smooth the pictures are there.
