# MOE Quick: the eight of each selection (v1.50)
The owner, 2026-12-31: the user should choose their own tools for every case (text, several layers, sound, keyframes...), with most tools in each list and eight of them on the wheel; Pro stays as it is. Approved from a live preview (prototypes/quick-cases).
MOE Quick's own plugin for After Effects only: `host.js cases` and `scope.quickAlone`. The Quick of the full panel keeps its page. MOE Quick for Premiere has it since v1.52, with its own states and lists (`premiere/overlay/app/ui/prCases.js`).

- **Since v1.57** the page is *Tools*: each tool is its own picture, and a small wheel wears it (QUICK_SETTINGS.md).
- **Settings, Slices** (v1.53, the owner: "make the setting for customize buttons better"; approved from a live preview, prototypes/quick-slices): the page is the wheel itself, in the person's own look.
  - Seven selections on top (nothing, one layer, several, text, shapes, sound, keyframes), the chosen one with its name. It opens on what is selected. A dot marks one that was changed.
  - The mouse on a slice plays its picture in the middle. **Click a slice** for its tools; **drag it on another** and they change places.
  - The tools of a slice: what the mouse is on plays its picture and says what it would replace; one kind at a time (All, Layer, Keys, Time, New, Effects); the search finds every tool and effect. A number says on which slice a tool is already: choosing it makes the two change places. *Remove* leaves the slice empty (never the last one).
  - *Undo* takes back the changes one by one until the page is left; *Reset* gives back MOE Quick's eight for that selection. Esc: the tools, then the card closes.
  - Another render leaves the wheel that is on the screen (`data-keep`, dom.js morph): the lit slice and a drag go on. Nothing here calls After Effects.
- **The lists** are `quickCases.js LISTS`: After Effects' own menu names and effects by their English names (`quickPictures.MATCH`), 28 to 56 for each. What this After Effects does not have is left out once its catalogue was read. Anything else is found with the wheel's own search.
- **Sound** is new: every selected layer has audio and no picture (`AVLayer.hasAudio`, `hasVideo`; `context.get` says `sound`). Before, it was one layer or several layers. A video with sound is still a layer.
- Several shapes hold what several layers hold, as before.
- **Stored** in `ui.pie.byKind`: `{ text: [8 refs] }`, `null` for MOE Quick's own (settings are merged, so a key is never deleted). *Reset these settings* keeps it.
- **My eight** (the same everywhere) stays for whoever had it: the page says *Every selection*, and *Fit each one* goes over to an eight for each; the old eight are kept. In Home it is still *My pie*. Home's *Change* opens the page on that slice.

## Checks
`tests/quickcases.test.js`; `node tools/audit-quick.js`. On the mock, never After Effects. Not seen in After Effects yet: that a sound layer answers `hasVideo` false, and which commands After Effects refuses on one.
