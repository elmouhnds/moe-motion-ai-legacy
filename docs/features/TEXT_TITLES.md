# Text Titles + Typewriter v2 (v1.14)

The owner sent twelve After Effects presets (`Text_Motion_Preset_01 … 12.ffx`, 2026-12-10) and asked to add them to
the Text page, make them better, improve the page, and improve the Typewriter.

## What the presets are (read from the .ffx files)

All twelve share one design:

- Slider controls on the layer: **Reveal Time · Hold Time · Exit Time · Motion Ease**. Most also have **Position Offset**,
  and some have **Tracking**, **Scale Max** or **Blur**.
- Every animator is driven by an expression that eases with `easeInOutPower`. Its power is p = 1 + 7 · Motion Ease / 100.
- A two-colour sweep: **Color 01**, then **Color 02** on a ramp-up selector. Its Offset goes −100 → Color Spread → 100 across the In, the Hold and the Out.
- Most presets pair a staggered animator ("In 01") with a whole-line drift ("In 02").

| # | Preset | MOE title | Unit |
|---|---|---|---|
| 01 | words slide in from the right, the line glides | Glide | words |
| 02 | words rise | Rise | words |
| 03 | the first words (Word Index), then the rest | Lead In | words |
| 04 | words settle from Scale Max, tracking | Zoom Words | words |
| 05 | Source Text typed with a cursor, blink, delete | **Typewriter tool** | letters |
| 06 | words flip up (Rotation X, Z) | Flip Up | words |
| 07 | letters rise with a delayed echo | Lift | letters |
| 08 | a ramp of letters rolls up | Wave Rise | letters |
| 09 | letters pop open on a ramp | Pop Letters | letters |
| 10 | a Wiggly Selector drop + scale | Jitter Drop | letters |
| 11 | words slide out of a blur | Blur Slide | words |
| 12 | the line rushes in from Z, letters in random order | Depth Burst | letters |

## What MOE changed (the improvements)

1. **Timed from the playhead or the layer's start.** The presets read `time` from the comp's 0 s, so a title on a layer that starts at 10 s was already finished.
2. **Real keyframes.** MOE writes real keys on the comp's frame grid, editable in the Graph Editor, instead of eleven expressions reading sliders by name. Motion Ease becomes the influence of speed-0 keys that draw the same curve (`titles.EASE_FIT`). The test measures the curve within 0.06 of the move at every value.
3. **The Hold can run to the layer's end** (*Leaves: At layer end*). The title fills its layer.
4. **Your own fill colour stays.** The presets painted every letter white with a Color 01 animator.
5. **The accent sweep is optional.** When a client is active it uses that client's accent colour (`titleTool.accentOf`), with **Tint** taking the place of Color Spread.
6. **Values the presets read but did not ship are real numbers.** Several files read a Scale Max, Tracking or Blur slider they did not include, which is an expression error in After Effects.
7. **3D moves are drawn in 2D.** The flip (Rotation X) and the depth (Z −4000) need per-character 3D, which would turn the layer 3D. They are drawn with Scale Y and Scale, so a 2D comp stays 2D.
8. **Arabic.** Letter titles switch to words, so letters stay joined.
9. **One run is one Ctrl+Z.** Running again replaces the title's animators and removes any the new title does not have.

## The engine — `features/text/titles.js` (pure)

- Each animator is one Range Selector with ONE keyed property:
  - **Offset** for the stagger;
  - **Advanced › Amount** for the whole-line drift. The presets' drift expressions are linear in the amount, so keying Amount 100 → 0 % is the same move.
- `build(title, opts)` returns the spec `text.applyAnimator` writes. The tool sends one plan, so one Ctrl+Z.
- `frameAt(built, text, t)` is the same maths for the Text page's previews and for the tests.
- Animator names: `MOE In`, `MOE In Drift`, `MOE Out`, `MOE Out Drift`, `MOE Accent`.

## Typewriter v2 — `features/quick/typewriterPlan.js`

This is the owner's preset 05, made a tool:

- **One slider.** `MOE Typewriter` (0 → 100 %) is keyed from the playhead. With *Delete after*, it is held, then goes back to 0.
- **One expression.** The Source Text expression is `typewriterPlan.SRC`, the same code the panel previews with. The tests run both and compare them.
- **The cursor:** `|`, `_`, `▍`, `>` or none. It is solid while typing and blinks while waiting, and *Keep cursor* keeps it after the text is typed. The preset blinked while typing and dropped the cursor at the end.
- **Rhythm:** short pauses after spaces and longer ones after `. , ! ? ، ؛ ؟`. They are deterministic, so every render is the same.
- **Arabic types letter by letter and stays joined.** The text is cut, not faded, so After Effects shapes each new letter with its neighbour.
- **Emoji:** a surrogate pair is never cut in half.
- **Restore** puts back the Source Text expression and removes the slider. Running it removes the v1 `MOE Typewriter` animator.

## The Text page

- **In · Out · Titles.** On *Titles*, each square plays its title's whole life on the page's phrase.
- **The picked title** gets a deck under the hero:
  - Reveal · Hold · Exit · Ease (the presets' own sliders);
  - the accent sweep, its colour and Tint;
  - Out on / off, and *Leaves: After Hold / At layer end*.
- **The Typewriter**, when picked, types in the hero with the tool's own code. Under it:
  - the cursor glyphs;
  - Typing · Rhythm · Blink · Hold;
  - Keep cursor · Delete after · Pace.

## Not verified yet

Nothing here has run in After Effects. To check there (Tile Test / bridge):

- keys on Advanced › Amount;
- a Fill Color animator value `[r, g, b, 1]`;
- the Typewriter expression in the JavaScript engine;
- Wiggly settings by name on a Range + Wiggly animator.
