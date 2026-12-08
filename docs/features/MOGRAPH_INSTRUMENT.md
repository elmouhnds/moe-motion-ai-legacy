# MoGraph Instrument (v1.10 — MOE MoGraph · Control)

The owner (2026-12-08): "make the MoGraph page the same way as Entry — but show me the proposed sliders first", then three
rounds of live prototypes (the slider proposals page, v1 → v3: "the Effect tab must have the reverse — Invert; more
intelligence in the sliders, the distribution by priority, the preview, a study of each tool"), then "build it in the
panel and make sure it works effectively, strongly and smartly in After Effects".

Control's page for the Layout & Grid section (`studio/mographComposer.js`, controls in `app/ui/mgControls.js`); Bento,
Glass and MOE keep the library.

## Not a second engine
- Every control writes `grid.build` / `grid.effector`'s own args — `argsFor(state)` is pure and tested against the
  schemas for every layout × mode × build × morph and every effector variant × override.
- The effector variants ARE the library's tiles (their args); your changes override them (`fx`).
- The stage draws with the engine's maths: `layouts.placeMorph` + `modifiers` (the tool's defaults filled first), and the
  effector through `grid/sim.js` → `effectors.js` (the same `weight` / `applyAt` the expressions use).
- Apply runs the tool through the executor — one Ctrl+Z.

## The page
| Part | What it holds |
|---|---|
| Stage | the real result; **Arrange · Clone · Effect · More** in its bottom-right corner; Effect: the falloff shapes (Sphere · Box · Linear · Noise · Everywhere) in its top-left corner and the falloff's handles — the outer ring is **Size**, the inner ring is where it is full (**Softness**); drag the null to try it (preview only, nothing is stored) |
| Caption | the choice in words ("Grow · outside the box · sweeps across") and the lights: Arrange / Clone — **Build in** (+ **Animate morph** when morphing); Effect — **⇄ Invert** (not with Everywhere), **Sweep** (not with Everywhere / Noise), **Spring** |
| Column | Arrange / Clone: the layouts, each drawn by the engine (Grid · Ring · Fan · Spiral · Sunflower · On a Path · Globe); **Alt-click** a second one = Morph (a scrub on the stage previews the blend — the grid null's Morph slider). Effect: what changes — Size · Show / Hide · Move · Turn · Rhythm · Tint |
| Under the stage | by priority. Grid: **Columns** (your layers reflow while you drag) or **Clones** (a matrix that grows at its edge, ≤ 20 × 12) + **Spacing / Row offset** on the items (the ringed corner = X / Y, Shift X = Y; the middle row ◂▸ = row offset, holds at ±25 / ±50). Ring / Fan: the **ring dial** (the rim = arc, holds at 90 / 120 / 180 / 270 / 360, Ctrl free; inside ↕ = clones). Other clones: a Clones dial. Build in: order pictures, style, time. Effect: the variants (the tiles), the amounts from 0 (only the channels the variant moves; Attract's Move X is **Pull**), Tint's colours + Mix, **Another mix** (Seed) for Random / Noise, the **Wave** tuner (shape, drag to stretch, speed with its direction) for Wave effectors, the **Spring** tuner (↔ frequency, ↕ decay, "≈ n bounces · settles in t s") when Spring is on |
| More | the rest of the section's tiles — Clone (colours, text, points, trails, tracers, Grid Sliders), Effectors (image fields, More Sliders), Guides, Cells — the library as it was |

A tile chosen elsewhere (search, pins, Recent) lands on the instrument (`adopt`): Honeycomb = Grid with row offset 50,
Magnet = Effect › Move › Magnet, a tracer = More.

## Rules
- Every control: held on what it changes, its number next to the hand while it moves, one commit on release
  (`scrub.track`, now with `both` for 2-D handles), Esc puts it back, Shift / Ctrl, arrows step it, double-click resets.
- Canvases with listeners are `data-fresh`; a stage canvas has a CSS height (a canvas without one grows every frame).
- Show only what the choice uses (Controls on demand): no Invert / Sweep with Everywhere, no Spring tuner while Spring
  is off, no Spacing outside the grid, no Scale for a variant that does not scale.
- Nothing the section had may become unreachable — the test walks every tile (instrument or More).
