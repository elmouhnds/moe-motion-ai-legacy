# Looks + Styles Instruments (v1.11 — MOE Look · Control)

The owner (2026-12-08): "make the Look page the same way" — Looks and Styles, each its own page (they stay apart: they
will grow into direction kits — SaaS, Apple, Material 3). Control's `cc-looks` and `cc-styles` pages
(`app/ui/lookComposer.js`, routed from `layoutPanel.build`), built like Entry, the Counter, Backgrounds and MoGraph.

## Not a second engine
- Looks writes `glass.thick` (Thick) / `glass.apply` (Flat) args; Styles writes `design.style` args — `argsFor(page, st)`
  is pure and tested against the schemas (every look × tint × part, every style × amount).
- The stage is the tiles' own drawing (`studio/thumbs.js`), which now reads the tools' own values: `glass.lookValues` /
  `thick.thickValues` with your tint and only the parts you keep on, and `styles.STYLES[style].params` at your Amount.
  The tiles take live args too (`library.PLANNED`).
- Apply runs the tool through the executor — one Ctrl+Z. A test runs both on the real host code (mock).

## Looks
- **Thick · Flat** in the stage's corner; the looks beside it (each with its own tint).
- **Tint** under it: the look's own colour, seven swatches, or any colour (a colour input).
- **Parts** as lights that wrap — Thick: Dispersion · Reflection · Highlights · Shadow · Caustics; Flat: Rim light ·
  Tint layer · Shadow. Only what you keep on is built (Controls on demand).
- **One piece** (Thick) as a light on the caption — disabled, and said why, under 2 layers.
- **Fine-tune** (v1.24: sliders, docs/features/UNIFY.md): the look's numbers (Thick: Refraction · Bevel · Frost · Dispersion; Flat: Frost ·
  Refraction · Brightness · Rim) — sliders on the glass layer, tuned in Effect Controls after Apply.

## Styles
- The four styles beside the stage; **drag the card up / down** to set the Amount (Shift faster, Ctrl fine, Esc puts it
  back, double-click 1×) with the values next to the hand; the Amount bar; **Every** only for the Light Sweep.
- **Fine-tune** (v1.24: sliders): the parameters of the one named effect `MOE Style • <name>` at this Amount
  (Drop Shadow Distance / Softness / Direction, Glow Radius / Intensity, CC Light Sweep Width / Intensity).
- A shadow is drawn on a light studio grey — a black shadow cannot be read on the panel's dark stage.

## Rules learned here
- The shell morphs old nodes in place: an element the page updates AFTER rendering (a drag bubble, a live header) is
  `data-fresh`, or found again through a live parent — otherwise the update goes to a node that is not on screen.
