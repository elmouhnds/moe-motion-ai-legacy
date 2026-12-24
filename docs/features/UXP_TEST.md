# One tool on UXP (step 4 of the plan, 2026-12-24)

Adobe opened UXP for After Effects as a public beta in November 2026, in After Effects (Beta) 27.1. This is a **separate test panel**,
not a part of the plugin: it answers "can MOE move to UXP, and how much of it has to be written again?".

## What was read
- Adobe's own reference, `github.com/AdobeDocs/uxp-after-effects` (main, 2026-12-17; it calls itself an early preview): `require("aftereffects").app`
  is the scripting object model MOE already uses, synchronous, with `beginUndoGroup` / `endUndoGroup`.
- Counted against `extension/host`: of the 170 After Effects names the host files use (matched by name with the mock), 154 are in that reference. The rest
  are mostly files (`File`, `Folder`) or names of MOE's own. This compares names, not behaviour.
- `PropertyValueType`, `AutoOrientType` and `BlendingMode` are not in the reference. The panel's report lists what is missing (`missing`).
- From another project that runs on 27.1 build 71 (not seen by MOE): `new KeyframeEase(speed, influence)` stores influence x 100. The layer
  checks what it reads back and corrects it only when needed; the report says so (`notes`).
- Dates (from a search summary of Adobe's blog; the pages themselves could not be opened from here): general availability planned for Q2 2027, CEP off
  by default in December 2028 and removed in 2029.

## What was built
- `uxp/src/host.js`: gives the ExtendScript files the names they expect (classes, enums, `$`). **The host .jsx files and the tools run unchanged.**
- `uxp/src/main.js` + `uxp/index.html`: Smart Null through MOE's executor, and the Tool Check of the 21 tools.
- `tools/build-uxp.js` -> `dist/uxp/MOE-UXP-Test/` (three files). No eval: the three `new Function(SRC)` references are written out while building.
- `tests/uxp.test.js`: the built file in a context with no ExtendScript globals and no code from strings. **On the mock**: Smart Null works and
  the 21 tools pass, with and without the influence fault.

It saves nothing, sends nothing, has no update and is never in a release.

## Where it stands
- **Not run in After Effects.** The owner's report from After Effects (Beta) decides: which of the 21 pass, and `missing` / `notes`.
- Not covered: MOE's interface (UXP has no CSS animation, no `gap`), files, the installer, the licence, updates, and the global shortcut.
- To load it: After Effects (Beta) and the UXP Developer Tool from Creative Cloud, Developer Mode on, *Add Plugin* -> `manifest.json` -> *Load*.
