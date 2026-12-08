# Look & Feel (v0.68)

Owner: *improve the Backgrounds interface and how it is used — look, function and speed; give Glass the frosted
glass touch; better interface design overall.*

## Background Composer (`app/ui/studio/bgComposer.js`, section `composer: 'background'`)
One instrument instead of a wall of 36 animated tiles and a hidden Inspector:
- **Stage** — the real background (`bgDraw.bgFrame`: the same plan and motion maths as the expressions in After Effects)
  at the comp's own size, with the palette name, size, loop length and its colours (click one: copy the hex). Its
  canvas key carries the look, so a new look gets a new canvas (a reused one kept drawing the old look).
- **Style · Motion · Colours** — always visible under the stage (Linear / Radial / Mesh / Flat; the point motions; the
  colour motions). Flat disables the motions and says why.
- **Palettes** — light colour strips (CSS, no canvas each: only the stage animates). A plain palette swaps **only the
  colours** — your style and motion stay (`nextArgs`, tested); a designed look (Product, your own presets, marked ✦)
  takes all of it. Double-click applies.
- **Colorize selection · Save as client · Fine-tune** (angle, spread, grain, loop, movement — `renderTool` bare with
  `hide` + `noBody`, so nothing is shown twice). The library's sticky bar is the one Apply.
- Filters stay one line: they scroll sideways and fade at the edge instead of cutting a chip.

## Glass (v0.68.1)
The v0.68.0 "frosted" layer (drifting light behind the panel, blur + grain on every surface) looked wrong to the
owner and was removed in v0.68.1: `css/styles.css` is exactly the v0.67 file again. `backdrop-filter` stays out of
`app.css` (costly in CEP — tested).

## Everywhere
- MOE (Classic) shows no section banners (the rule was already "no banners in Classic"); composer pages explain
  themselves with their stage in every style.
- Only CSS that Chromium 99 (CEP 12) has: no `color-mix()`, `:has()` or container queries (tested).

## Tests
`tests/lookfeel.test.js` (3).

## Backgrounds as an Instrument (v1.9.2 — Control; the owner: "the Backgrounds page the same way" as Entry)
Control's Backgrounds page is built like Entry and the Counter (`bgComposer.renderInstrument`); Bento, Glass and MOE keep
the composer above. The stage plays the real background; on a linear one a dial in its middle is the angle (drag it
round; the arrow points from colour A to colour B — `angleOf` is the inverse of `gradientPoints`); the motions stand as a
column beside it; the Style (each cell painted with the palette by `stylePaint`) and the colour motion sit under it; one
deck of dials shows only what the tool's own `showIf` keeps; the two colours are rows of swatches; the palettes and the
one Apply follow.
