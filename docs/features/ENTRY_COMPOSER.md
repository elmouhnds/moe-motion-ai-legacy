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

## The Instrument (v1.9 — the owner chose direction A of three: "its smart use of the arrows; keep putting each tool
in the right place, the best use of room, the simplest experience, the best look — in our plugin's style")
Three directions were shown as working prototypes (Instrument · Sentence · After Effects); the owner chose the first.
Each control lives on what it changes and takes no room of its own when it can ride on something else:
- **The stage** carries **In · Out · In + Out** (its top-right corner) and, for a slide, **four arrows on its edges** —
  you point at the edge the layer comes from; the arrow points the way it travels. Its caption carries **+ Fade** and
  **Overshoot** as two small lights (a fade says why it has neither). The stage takes the comp's own shape (16:9, 9:16…),
  capped in height — no dead bands around the frame.
- **The moves** are six tiles whose picture is the move itself — a small square doing it, under the mouse (Calm; Reduced
  motion holds it still).
- **One deck of numbers** (keyframe sliders since v1.24.6, `ccControls.slider`; drag, double-click resets, Shift / Ctrl): Duration ·
  Stagger (2+ layers) · Hold (In + Out) · the move's number (Distance / From / Turn — none for a fade) · Blur. Only the
  numbers the choice uses (Controls on demand).
- **The feel** is one drawing of the five curves, the picked one lit (its influences in the corner), names under it.
- **The cascade** (2+ layers) is one row: seven order pictures + three spread pictures, the picked names above them.
  Random clicked again reshuffles — no separate Shuffle button.
- The owner's comments on the preview (same day): **In · Out · In+Out** smaller, in the stage's **bottom-right corner**
  (the bottom arrow moves to the bottom-left); the **moves stand as a column beside the stage**; the **cascade takes their
  place under it, bigger** — every order and spread with its picture and its name ("Selection" reads "Picked" in its
  ~40 px cell; the full name is in the header and the tooltip). The caption's two lights wrap together to a second line
  when the stage is narrow.
- Wide panels (≥ 600 px): the stage, the moves and the cascade on the left, the dials and the feel on the right.
- The bar names the choice in a few words ("Slide from right · In + Out"); the runs' full names are Apply's tooltip.

## Finer (v1.35, the owner approved each part from live previews: "enhancements and attractive touches, not another style")
The page, its order and its style stay. Files: `entryModel.js` (settings, ready values, the runs; pure), `entryStage.js` (the stage and the curve),
`entryPics.js` (the pictures), `entryBar.js` (the bar), `entryComposer.js` (the page).
- **Trying**: rest the mouse on a choice (120 ms) and the stage plays it with a quiet *Preview <name>*; leave and yours is back; choose it and the same
  loop goes on. Faint ghosts keep every layer's place, so the eye does not jump. Trying writes nothing and never calls After Effects.
- **By hand**: drag a layer on the stage from where it should come; its direction and distance become a Slide.
- **Ready values**: three per move, made for the comp's size and frame rate and the number of layers; double-click applies one.
- **The feel** is one large curve of the tool's own keys: a dot per frame, words for it, two handles. A pulled handle makes *Mine* (`ease: 'custom'`,
  `easeOut` / `easeIn` = the influences After Effects shows); within 3 % of a named feel it becomes that one.
- **The slider** has a ruler near the key, where you started, how far you went, and seconds in frames too (KEYFRAME_SLIDER.md).
- **The bar knows what is on the layers** (`entryBar.js`):

| It says | Means | Buttons |
|---|---|---|
| 9 layers, starts at 1.00 s | nothing of this page is on them | Apply |
| On 9 layers | this very move is on them | Remove, Applied |
| 3 changes, Duration 0.6 → 0.92 s | the settings changed since | Reset, Update |

  Update takes the old one off through its own checkpoints and runs again **where it started** (`at`), so there is never a second copy. An exit at another
  time than the entrance is a new move with a record of its own; Alt+click always adds one. *Applied* is said only while After Effects agrees: when the
  panel reads After Effects again and the selection has a record, one read-only call checks that the keys are still there (never without the focus).
  A record lasts for the session. A hand-made change of a key's ease or value is not noticed, only its time; Update writes over it.
- **Ctrl+Z**: Apply is one step. Update is more than one (off, then on), as in TUNE_AFTER.md; Remove is one per run.
- **Restore puts the still value back** (`keys.remove`, `still`): a property that had no key returns to the value it had, not to its last key's.
- Reduced motion turns every touch off; nothing moves or resizes under the mouse; colours come from `--accent-rgb`, so every accent and theme follows.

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
