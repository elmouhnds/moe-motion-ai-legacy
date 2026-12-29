# Entry's touches on the other pages (v1.37)

The owner approved Entry (docs/features/ENTRY_COMPOSER.md), then a live preview of its touches on eight more pages, all nine points
("build all nine", 2026-12-29). Same pages, same style; nothing moved to another place.

## What each page got
| Page | Its own touch |
|---|---|
| Motion | Trim Paths has a pen of light, Wiggle's trace fades behind its light, Delay's dots leave where they just were |
| Text | A playhead runs over In · Hold · Out while the stage plays |
| Numbers | A bar per frame, as tall as the number is there; the keyframe runs along them |
| Layout (MoGraph) | Your squares travel from the layout you have to the one you try, by the grid's own Morph |
| Backgrounds | The background's colours light the edge of its stage |
| Templates | The picture is the whole stage, 16:9, its name under it |
| Looks, Styles | The picture of a look is the tile's own drawing of that look, cropped |
| All | Rest on a choice to try it · small words by every number · the lit choice, softer blocks, light on the stage |
| All but Motion and Layout | The bar that knows: Apply, Applied, Update, Remove |

## Trying a choice (`tryOn.js`)
- Rest 140 ms on a choice: the page's own button is pressed on a **dry copy** of the panel, the page is drawn aside from it and its stage is laid over the real one with
  "Preview <name>". So it is never a second drawing, and a new choice on a page can be tried with nothing written for it here.
- The dry copy keeps its store and state in memory; its host and executor refuse. Nothing is saved, After Effects is not asked, a render still running is left alone.
- Two traps, both closed and tested: a dry render must not register its bars in `scrub.js` (a later drag would write into the copy: `scrub.muted`), and must not
  leave its pictures playing (`widgets.setAside` starts only the ones on the stage).
- Not while the panel has no focus, a tool runs, or a button is held. A press removes it. Reduced motion shows it still. Entry keeps its own (`entryStage.js`).

## Small words (`numberWords.js`)
One table: a slider's key to its words. A time is counted in the frames of the comp that is open (`setRate`). A number with no entry has none: never invented.

## The bar that knows (`pageBar.js`)
- A record per run made from these pages: comp, layers, tool, args, its checkpoint, the time it was put at, and what it left (`there`). For the session only.
- **Slots** decide what replaces what: an In and an Out live side by side, a shadow and a glow too; two titles, two shadows, two glasses replace each other. A count and
  a typewriter are one slot (both write the words).
- **Which record is it about?** The rest: the layers it was put on are selected. Glass: its layers or its glass. A template: it is selected, or you are still where you put it.
  A background: the comp has one.
- **Update** = its own checkpoint back → the layers it was put on selected again → the tool runs at the time it was first put (`executor.run(…, { at })`). One batch in History;
  in After Effects one Ctrl+Z per tool step, as everywhere.
- **Alt + Apply** on a background or a template adds another one.
- **Applied is said only while After Effects agrees**: `rigs.present` (read-only, one call for all records) runs when the panel has read After Effects again: the layer, the effect
  with the numbers written, the animator, or the keys. A Ctrl+Z, a delete or a change by hand brings the bar back to Apply. AWAY and TIMEOUT mean wait.
- A record takes the place of the tune strip for its run (`tune: null`): one place for the same numbers.
- Text presets from an `.ffx` file have no checkpoint, so they have no record: the bar stays Apply.

## Fixed on the way
- Morphing into a Fan (Alt-click) opened into a full ring: the arc was not written.
- Backgrounds' bar had a settings button that did nothing there (its settings are under *More*). It is gone.
- Backgrounds under 340 px: the name broke in the middle of a word and the page was 25 px too wide.

## Not proven in After Effects yet
Update and Remove from the bar for the nine tools, and `rigs.present` after a real Ctrl+Z. Since v1.38 the Tool Check has a row for each (TOOL_CHECK.md); its report is awaited.
