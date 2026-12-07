# Entry composer (v1.3 — MOE Animate › Entry · v1.4 Control's first tab)

The owner (2026-12-07): "merge Motion and Animate; in Animate an Entry page with a preview and control of the entrance —
duration, value and so on, cascade, stagger… be creative in this area and smart in how the functions are built."

## What it is
One instrument, so one composer (LOOK_AND_FEEL.md): a live stage of the real result, the main choices always visible,
nothing set twice. Built from Control's own squares (sliders through `scrub.js`), `app/ui/entryComposer.js`.

| Block | Controls | Quick Animate args |
|---|---|---|
| Stage | the comp frame with one item per selected layer (4 when none; "MOE Motion" / "مو موشن" for text) + a **cascade timeline**: one row per layer, its In bar (and Out bar), the playhead | — (plays the plan) |
| Move | Slide (From: right · left · top · bottom) · Rise · Fade · Pop · Zoom · Spin | `kind` (+ the move's defaults: Rise = up 120 px with a fade, Pop overshoots, Zoom from 130 % with a fade) |
| Life | In · Out · **In + Out** | `dir`; In + Out = two runs, the exit `delay` = delay + duration + hold |
| Timing | Duration · Stagger (2+ layers) · Hold (In + Out) — v1.7: no Delay | `duration`, `stagger`, the exit's `delay` |
| Shape | **Amount** — the one number the move has (Distance px, 0 = off-screen / From % / Turn °), each move remembers its own · Blur · + Fade · Overshoot · Feel (Snappy · Smooth · Gentle · Expo · Linear) | `distance` / `away` / `angle`, `blur`, `fade`, `overshoot`, `ease` |
| Cascade | Stagger · Order (Selection · Reverse · Screen ↘ · Screen ↙ · Centre out · Edges in · Random + Shuffle) · Spread (Even · Speeds up · Slows down) | `stagger`, `order`, `spread`, `seed` |

A text selection gets one line under the stage: "Animate the words instead → Text" (the Text tab's presets move words or
lines, Arabic-safe).

## Designed as modules (v1.8 — the owner: "no layer bars in the preview; buttons designed with deep study — place, size,
shape, room; no big gaps")
- The stage shows only the layers moving — the stagger reads in them (no layer bars under it).
- Five modules (`ccControls.card`), 8 px apart, 6 px between rows: **Move** (a strip of six; In · Out · In + Out in the
  header; a slide's side as a strip of four arrows) · **Feel** (a strip of five drawn curves; the header gives the
  influences, e.g. "out 12% · in 88%") · **Timing** · **Finish** (slim 32 px rows: name left, value right, the fill is the
  value; + Fade and Overshoot as two switches) · **Cascade** (Order as seven pictures in one strip, the picked name beside
  it; Spread as a strip).
- A strip (`ccControls.strip`) is one control of equal cells, hairline dividers, no gaps; the picked cell is tinted with an
  accent underline. Heights: 44 (picture + word), 32 (pictures, slim rows, switches), 28 (arrows).

## Order of the decision (v1.7 — the owner: "re-order by what a motion designer needs; drop Delay and Done")
**Move** (the six moves; In · Out · In + Out on the same row; a slide's side as four arrows) → **Feel** (the curves) →
**Timing** (Duration; Stagger only with 2+ layers; Hold only with In + Out) → **Finish** (the move's one number, Blur, +
Fade, Overshoot) → **Cascade** (Order, Spread — only with 2+ layers). Delay and the "Done" readout are gone: a run starts at
the playhead (a Delay saved by v1.3–1.6 is not applied); In + Out's exit is the only delayed run. Wide: the stage, Move and
Feel on the left; Timing, Finish and Cascade on the right.

## Shapes (v1.5)
Duration is the tall square; Delay, Hold, Distance and Stagger are bars; From %, Turn ° and Blur are dials; the slide's
side is a d-pad; + Fade and Overshoot are switches; Feel, Order and Spread are chips that draw their curve, order and
gaps from the maths (CONTROL_STYLE.md › Controls in more than one shape). When the move does not slide there is no
d-pad; with In only, the end time stands where Hold would be.

## Rules
- **Not a second engine.** Every setting is an arg of `quick.animate` (`entryComposer.runs`, pure, tested: every move ×
  side × life validates against the tool's schema). Apply runs the tool through the executor — two runs for In + Out in
  one `executor.batch`; it stops at the first that does not succeed and says what ran.
- **One maths, two places.** The stage plays `animatePlan.animate / fade / blur` keys with `valueAt`; who moves first and
  when is `animatePlan.rankOf` + `startOffsets`; "away" is `animatePlan.offsetFor` — the same functions Quick Animate
  writes with (tests/entry.cascade.test.js compares the written key times with the plan).
- **Cascade maths** (append-only menus — the tool stores the words): the whole cascade lasts stagger × (n − 1) whatever
  the spread; Speeds up = gaps shrink (1 − (1 − x)²), Slows down = gaps grow (x²); Random is a seeded hash (never an
  LCG's first value); Edges in = Centre out reversed. Screen orders read the boxes After Effects measures at the
  playhead (the preview reads its own layout).
- The stage keeps playing in Calm (you are tuning it: `.en-stage` in `widgets.animated`); Reduced motion draws the
  finished pose.
- The settings are the user's, remembered in the data folder (`entry`).
- Where: MOE Animate's first tab, and since v1.4 the first tab of the full panel's Control style. A wide panel shows it
  in two columns (stage + move, sticky · timing, shape, cascade); Enter applies it.

## Status
Mock tests and the web preview only — Quick Animate's new args (`delay`, `spread`, `seed`, orders reverse / edges /
random) are NOT run in After Effects yet.
