# MographAE — study and what MOE takes from it (2026-12-05)

Source: the public documentation `mograph-ae.notion.site/MographAE-Documentation-…` (by Kai Henthorn-Iwane), read in
full as text (365 blocks). Its 59 screenshots were NOT viewed (they are served from a host this session cannot reach),
so nothing below describes how it looks beyond what the text says. Nothing of MographAE is copied into MOE.

## 1. What it is
A ScriptUI panel (not CEP) that makes three kinds of objects, each a family with its own colour:
- **Cloners (green)** — Grid, Array (radial), Linear. Each is a NULL linked to the selected layers; one selected layer
  is duplicated (3×3 / 5 / 8). Position + rotation of the children are overridden; order = timeline index. Three tabs:
  Transform, Delay (by index or distance, random min/max + seed, reverse), Scatter (X/Y bounds + seed).
  Shape comes from moving / scaling / rotating the null itself; pixel fields (Gap, Radius) only when exact numbers are needed.
- **Field (pink)** — select PROPERTIES, click: a field null gets one control per linked property, typed by dimensions
  (3D Point, 2D Point, Slider, Color), each with Influence + **Spline**. Circle or Line shape, outer / inner radius,
  random delay, random influence.
- **Effectors (purple)** — Noise (strength, evolution with a loop period, seed; per property Influence + Split
  Dimensions / Based On), Step (by layer index: strength, layers per step, reverse, mode = end value vs per-layer step,
  per property Step + Base Offset), Target (look at + repel, rotation correction, repel radii + force), Inheritance
  (morph layers between cloners: Morph Progress, every 360° = next target; targets are stacked Morph Target effects —
  duplicate the effect to add one; Cloner Type / Number / Valid Cloner).
- **Link functions**: next to every create button a numbered dropdown of that kind's controllers in the comp, a Link
  (add selected layers / properties to controller N) and an Unlink (break the link, keep a snapshot of the values).
- **Helpers**: Select (the layers of a controller; or the same property on several layers), Copy (duplicate a rig,
  renamed), Organize (put a controller's children together + a label colour per cloner), Clean (remove rig, keep a
  value snapshot), Bake (expressions → keys, then remove).
- **"Things to be aware of"**: guides double expression time (turn them off); Bake goes beyond the work area (crop first);
  dropdowns may need a click to refresh (ScriptUI).

## 2. The ideas worth taking (UI / UX)
| # | Idea in MographAE | What MOE has today | What MOE should do |
|---|---|---|---|
| 1 | Three families, one colour each, ~10 buttons in all | 100+ tools, 357 tiles; the Cloner family alone spans Layout & Grid modes, effectors, tracer, colours, trails | A **MoGraph strip** (one module of the Dock): Clone · Field · Effect, one hue each, ≤ 10 buttons; the rest of the depth stays one level down (right-click / the module's full size) |
| 2 | Row = [Create] [▾ which one] [Link] [Unlink] | Grid Items / Effector Remove work on the SELECTED null | Every rig row gets **Link to existing / Unlink** with a picker of the rigs in this comp (read from MOE names, never a ScriptUI-style stale list: refresh on open) |
| 3 | Select properties → one control per property, typed by dimension | Effector on Property (numbers, per grid) | **Field on any selected property**: Point 3D / 2D / Slider / Color from `propertyValueType`; Influence per property |
| 4 | Shape the rig with the null in the viewer | The grid null exists, but MOE leads with number fields | After creating, select the null and say so: "Scale / rotate the null to shape it" — the panel's fields stay for exact values |
| 5 | **Spline = a keyed slider 0→100 % whose easing IS the curve** — After Effects' own Graph Editor becomes the curve editor | Falloff Curve menu (fixed shapes) + MOE's own ease editor | Add a "Custom (Graph Editor)" curve: a keyed `MOE … Curve` slider read with `valueAtTime(t·duration)`; the menu stays for one-click shapes |
| 6 | Delay / Scatter / Influence: the same tabs on every object | Each tool has its own params | One shared grammar for every MOE rig: Delay (index / distance / random + seed), Scatter, Influence — same names, same order, same defaults |
| 7 | Morph targets = a stack of effects; duplicate the effect to add one | Grid morph between layouts | Use the effect stack as the list wherever a rig has "N of something" (targets, colours): After Effects' own Duplicate adds one, no panel UI needed |
| 8 | Organize: children together + one label colour per rig | — | **Organize rigs**: move a rig's layers next to its null, one label colour per rig (MOE already reads its own names) |
| 9 | Copy rig (renamed) | — | **Copy rig**: duplicate a MOE rig with its links renamed (MOE's LINK ids make this safe) |
| 10 | A "things to be aware of" list | Tooltips, Tool Cards | Each rig module carries 2–3 honest notes (performance, work-area bake), shown once, then in the tooltip |

## 3. What MOE should NOT take
- **ScriptUI** (fixed layout, dropdowns that need a click to refresh) — MOE is CEP: live, responsive, previewed.
- **Manual duplication when the count changes** — MOE's Cloner makes the count it is asked for; keep that.
- **Overriding position / rotation outright and switching Separate Dimensions off silently** — MOE says what it changes
  before it runs (Tool Cards) and never changes a setting without saying so.
- **Unlink that sometimes respects the chosen number and sometimes acts on every rig of that type** — one rule only.
- **Bake past the work area** — MOE's Bake already stays inside the work area; keep it.
- **Expression-heavy rigs with no budget** — MOE keeps its bounded expressions, Freeze and Bake.

## 4. Order (after the 1.0.2 retest — tests stay first)
1. Link to existing / Unlink rows + Organize + Copy rig (small, high value, all on rigs MOE can already find by name).
2. Field on any property (typed controls) + the Graph-Editor curve.
3. The shared Delay / Scatter / Influence grammar across MOE's rigs.
4. The MoGraph strip as a Dock module (v2 Phase 3) — with pictures for the owner first.
Every item is done only with its After Effects test (`docs/handoff/AE_RETEST_*`).
