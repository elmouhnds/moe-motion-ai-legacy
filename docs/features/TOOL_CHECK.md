# Tool Check (v1.24)

The owner approved it on 2026-12-22 as the first step of the plan: prove the tools made since v1.14 before building more.
The Self-Test and the Tile Test do not cover these 21 tools. Since v1.27 there are 24 (MOE Quick's three by number), since v1.35 25: `quick.animate` with a feel of your own, a given start and Remove; since v1.41 26: Wiggle inside its limits, only between From and To. Since v1.47 the Director's two.
Since v1.38 nine more rows prove the bar of the pages (below): 35 in all. Since v1.43 thirteen for MOE Quick's Pro commands (docs/features/QUICK_PRO.md), and the Director's two: 50.

Where: **Diagnostics > Check the 50 new tools** in the full panel; MOE Animate has 29, MOE Look 3, MOE Design 2.

**Two After Effects on one computer** (v1.24.11): `seenIn: 26` on a `CHECKS` entry = the fault was found in After Effects 26, so in 26 a pass from another version
does not settle it. Every row says which After Effects it came from: read `ae` per row, not only at the top.

## What it does for each tool
1. Makes its own comp, `MOE Self-Test Tools` (1920 x 1080, 25 fps, playhead at 1 s), with the layers the tool needs.
2. Takes a fingerprint of the comp (names, parents, times, effects, masks, animators, texts, Transform values and keys).
3. Runs the tool through the executor, as a click does, then presses After Effects' own Edit > Undo and compares the
   fingerprint after each press. One press must bring everything back.
4. Runs the tool again and reads what After Effects computed: texts after expressions, boxes (`sourceRectAtTime`), keys and
   colours on screen (`sampleImage`). It compares them with what the tool promises: the line under its name on the card.
5. Removes the comp and opens the user's comp again, whatever happened.

**Colours** are read in a temporary comp, `MOE Self-Test Probe`, that holds the test comp as a layer (v1.24.1). The reader is first
tried on a plain white text where the answer is known; the older way (`sampleImage` on the text layer itself) is tried too, only
to learn whether After Effects allows it. If neither works, a tool judged by colours is **Not read**: it is neither a pass nor
the tool's failure. The result of this trial is in the report (*Colours read through*).

**Text on Path** (v1.24.3): when it fails, `findOnPath` reads the whole comp on a grid and repeats that with Reverse Path, First
Margin + 100, Perpendicular off and left / right alignment (`selftest.pathOptions`, test comp only). `above` / `below` = the five
places on each side of the curve in percent; `at` = the box that holds text, in comp pixels.
That report found the cause (v1.24.5): "left" laid the text off the start of its path. The check now reads three states, each at
5 places on the letters and one empty place past each end: as the tool left it, moved along by a First Margin, and on a circle.

**Only what is left** (v1.24.4, the owner: testing 21 tools again for the one that failed is not workable). A pass is kept with the MOE
and After Effects it came from, also after an update. The first button runs only the tools that have not passed (*Check Text on
Path*, *Check the 3 left*); the button on a row runs that tool alone; *All 24* is there for a full run. When a tool or its check
changes after it passed, give its entry in `CHECKS` `since: '<version>'`: an older pass then no longer counts. The result is in
the shared data folder, so MOE Motion and MOE Animate on one computer read the same one.

A press that After Effects ignores is reported as **Undo not measured**. It is neither a pass on Undo nor the tool's failure.

## The 24
Text Title, Split Text, Kashida Stretch, Text on Path, Highlight Word, Word Rotator, Caption Box, Karaoke Words, Gradient
Text, Outline Draw, Fit to Frame, Echo Stack, Line Bars, Case & Clean, Text Lens, Release Null, Follow Position, Keys to
Playhead, Space Keys Evenly, Offset Keys, Random Timing. MOE Quick (v1.27): an effect with a number (it also reads the parameter of every effect in `amounts.js`), Opacity /
Scale / Rotation by a number, Easy Ease with an influence. The numbers each one is held to are in
`features/selftest/toolChecks.js` (`CHECKS`).

Each tool is checked with ONE set of settings on ONE subject. A pass says that case works, not every option of the tool.

## The bar that knows (v1.38)
One row per tool in `pageBar.TOOLS` (a test compares the two lists), `id: 'bar:<tool>'`. The tool is put at 0.6 s with the playhead at 1 s, then as the bar does it:
1. **Applied**: `rigs.present` finds everything the run left (`core/traces.js`, the bar's own words), and nothing after one Ctrl+Z.
2. **Update**: its checkpoint goes back, the tool runs again with another number. Everything is found again and, for a title, a typewriter, a counter and a template, it starts at 0.6 s.
3. **Remove**: the comp's fingerprint is the one from before.
Items After Effects keeps in the project panel (its Solids folder) are said, not judged. A row that fails presses Undo until the comp is back, so no pre-comp stays in the project.

## Files
- `features/selftest/toolChecks.js` (checks + runner), `app/ui/views/toolCheckCard.js` (the card).
- `host/ops/selftest.jsx`: `selftest.fingerprint` and `selftest.readText`, only on a `MOE Self-Test ...` comp.
- `tests/toolcheck.test.js`: all 50 pass on the mock, a fault put into each of the 41 tools is caught, and four faults put into the bar.
- The mock learned: a text layer's pixels (`tests/mock/text-pixels.js`, a model), an Undo that brings values back
  (`undo.deep`), and that setting `layer.parent` keeps the layer where it is on screen.

A new tool gets an entry in `CHECKS` and a fault in the test.

A check with `reads: true` (v1.47, `director.look`) is a tool that only looks: the comp must be exactly as it was, so there is no Ctrl+Z to measure.
