# Text tools (v1.15, v1.16)

The owner (2026-12-14) asked for the Text section, in the full plugin and in Animate, to have tools for text in
general:

- splitting text into separate words, lines or letters;
- the Arabic kashida stretch (elongation);
- text running along a wavy path, an arc or any path line;
- every modern, essential text tool.

They sit on the Text page in one group, **Text tools**: Typewriter · Split Text · Kashida · Text on Path · Highlight
Word. Each square plays what its tool does, using the tool's own maths. The picked tool shows its options under the
hero, and the page's sticky bar applies it. Every tool is ONE plan (one Ctrl+Z) with an exact Restore.

## Split Text — `text.splitLayers`

- One layer per **word**, **line** or **letter**, named `MOE Word n · <layer>`, `MOE Line n · <layer>` or
  `MOE Letter n · <layer>`, each placed exactly where it was.
- After Effects measures every piece. It is the same `text.split` host op the Text Cloner uses; v1.15 added `lines`
  and `select`.
- The original is hidden, not deleted, and the pieces are selected, ready for a stagger or a text animation.
- Where a line sits is measured, never assumed (v1.24.7): After Effects lines text up by advance widths, `sourceRectAtTime`
  answers the ink, and the space between them differs per font. `lineShift` measures the line at the source's own justification,
  then `alignToSource` moves all pieces so their left edge is the source's own. Line Bars uses the same two.
- Arabic is never cut into letters (they would come apart): Letters switches to Words, and says so.
- `features/text/split.js` counts the pieces the same way the host cuts them (tested together).
- Limits: up to 12 layers and 150 pieces. Text with keyframes, an expression, a 3D layer or box text is refused before
  anything is written (the host op's own rules).

## Kashida Stretch — `text.kashida`

- Tatweel (U+0640 ـ) grows in the joins of Arabic words.
- **Where in the word** (`place`, v1.19 — the owner):
  - **Right** (`start`): the first join, where an Arabic word starts.
  - **Middle** (`middle`): the middle join (of two, the right one).
  - **Left** (`word`, default): the last join, before the last letter that can take it, like a calligrapher. This
    was *One per word* in v1.15, so old tiles keep it.
  - **Every join** (`all`): everywhere a kashida can go.
- **Which words** (`words`, v1.19): **Every word** (`all`, default), **First word** (`first`, the rightmost) or
  **Last word** (`last`, the leftmost). Words with no join are skipped, so First / Last is the first / last word
  that can stretch.
- The values are strings stored in presets and in the expression: add new ones, never rename `word` or `all`. An
  unknown value falls back to the default.
- Motion: **Stretch** and stay; **Stretch & back**; or **Breathe** (a loop, `loopOut("cycle")` on the slider).
- Where a kashida may go (`features/text/kashida.js`):
  - only after a letter that joins forward (never after ا د ذ ر ز و ة ء);
  - only before an Arabic letter;
  - never inside lam-alef;
  - after the harakat on a letter, never between the letter and its marks.
- The amount is one slider, `MOE Kashida` (tatweels per join). A fraction spreads over the joins in order, so the
  stretch grows one join at a time.
- The Source Text expression (`// MOE Kashida`) is `kashida.SRC`, the same code the preview runs. The tests run both.
- The text is stretched, never cut, so the letters stay joined. A text with several styles shows its first style while
  the expression is on (said on the card).

## Text on Path — `text.onPath`

- After Effects' own **Path Options**: the text layer gets one mask `MOE Path` (mode None, so nothing is cut away), and
  Text › Path Options › Path points at it. After Effects lays every glyph, so Arabic stays joined.
- Shapes (`features/text/textPath.js`, sized from the text's box as After Effects measures it with
  `text.pathInfo` → `sourceRectAtTime`):
  - **Arc**: 30°–270°, by Bend;
  - **Wave**: 1–4 waves, height by Bend;
  - **Circle**: the text wraps round;
  - **S-curve**;
  - **Slope**: −30°…30°, by Bend;
  - **My mask**: the first mask you drew on the text layer with the Pen tool, so **any path**.
- The text sits in the middle of the path: the paragraph is centred, in every language, and the First Margin moves it
  along (v1.24.5). Before, it was "left" with a margin. After Effects reads a paragraph right-to-left unless a script gave
  it a direction, even in English, so the text ended where it should have started and ran off the frame.
- Motion: **Still**, **Travel along** (the whole text comes on at the path's start and leaves at its end), or
  **Back & forth**. These are margin keys on the frame grid.
- *Letters stand on the path* = Perpendicular To Path.
- Restore removes the MOE mask and the margin keys, and puts back Path, the margins and the justification.

## Highlight Word — `text.highlight`

- One word, or a run of words, takes a colour and pops in at the playhead. The rest of the text stays as it is.
- It is a named animator `MOE Highlight`:
  - Range Selector, Units = Index, Based On = Words (Arabic-safe), Index Start / End = the words;
  - Fill Color, plus Scale for the pop;
  - Amount keyed 0 → 100 %.
- The colour is the active client's accent unless you pick one.

## Verified

- Mock (`tests/texttools.test.js`):
  - split counts match the host's cutting;
  - Split by lines and words on the mock (names, selection, the original hidden, Restore);
  - Kashida rules, and the expression = the reference for every sample and amount;
  - the Kashida slider keys and Restore, and Latin text refused;
  - path lengths and centring;
  - the MOE Path mask, Path Options › Path = its index, margin keys and Restore;
  - a missing mask refused before writing;
  - the Highlight animator by Index with its colour and keys.
- **Not yet in After Effects.** To check there:
  - Path Options › Path takes the mask index;
  - the Index Start / End of a Range Selector set by script;
  - the tatweel in the fonts you use;
  - Split by lines on a centred and an Arabic paragraph.


## v1.16 — the Text tab redesigned, nine more tools and Text Lens

The owner used the prototype (https://claude.ai/artifact/K8pyqfF5SDzQbVESdstRra) and said: build it as it is, with all
nine tools, plus one more creative tool with a new technique — MOE to decide.

### The page

- **Three sides**: Animate · Tools · Numbers. `layoutPanel.textSwitch` remembers the side in `cc-text-side`, and Numbers
  is the Counter, unchanged.
- **Animate**:
  - In · Out · Titles are big choices (`textKinds`), the preview below them, then its options;
  - the squares are compact (three to a row) under one line of family chips.
- **Tools**: one toolbar of all 15 text tools, each with its preview and its options.
- **Options**:
  - Titles and In/Out presets use a **timeline bar** (`textTitles.timeline`): drag a border to move time between two
    parts, drag up / down inside In or Out for its ease (the curve is drawn in the part), and ⇥ makes the Hold run to
    the layer's end;
  - the accent is the active client's colours as dots, plus any colour, and a tint track;
  - the new tools' options come from their own params (`textToolsUi.genericTune`): menus as strips, numbers as one deck
    of dials, switches, colours as dots, words as a field.
- **Drags on the preview** (`textToolsUi.DRAGS`, `layoutControlPages.stageDragOf`), all through `scrub.track` (one commit):
  - distance for a move;
  - kashida stretch;
  - path bend;
  - highlight pop, and a tap picks the word;
  - lens swell;
  - box padding;
  - echo delay.

### The tools (`features/text/textTools2.js`, maths in `textPlans2.js`)

| Tool | What it writes |
|---|---|
| Word Rotator | animator `MOE Rotator` (no keys) + three `// MOE Rotator` expressions: Source Text (the word), Advanced › Amount (in / out), Position (up / down) — all `textPlans2.rotator` SRC |
| Caption Box | shape layer `MOE Box · <layer>` parented to the text (identity transform), its rect's size and centre `// MOE Box` expressions reading `parent.sourceRectAtTime` — live |
| Karaoke Words | animator `MOE Karaoke` by words, LINEAR keys on End (all so far) or Offset (the current word) |
| Gradient Text | animators `MOE Gradient A` (colour A) and `MOE Gradient B` (colour B on a ramp across the letters); Flow keys the ramp's Offset with `loopOut` |
| Outline Draw | After Effects' Create Shapes from Text (by name) → `MOE Outline · <layer>`, letter fills off, one root `MOE Draw` Trim Paths + `MOE Stroke`; the text's Opacity keyed to fill in |
| Fit to Frame | Scale (and Anchor at the measured centre + Position at the comp centre); refuses keyed transforms |
| Echo Stack | copies `MOE Echo n · <layer>` under the text, each `delay` later (startTime — every animation echoes), fading, offset, tinted by `MOE Echo Colour` |
| Line Bars | each line measured by After Effects (`text.lineRects`) → one bar per line in `MOE Bars · <layer>`, its group Scale keyed from the line's start edge (right edge for Arabic) |
| Case & Clean | the text itself (`text.setContent`): UPPER / lower / Title / Sentence / tidy spaces, or the paragraph direction |
| **Text Lens** | the creative one: animator `MOE Lens` with an **Expression Selector** — its Amount `// MOE Lens` is a Gaussian of the letter's place against the slider `MOE Lens` (where the lens is, keyed sweep / back & forth); Scale + Lift + Tracking (the swollen letters make room). Arabic swells by words. |

**Why Text Lens.** The brainstorm also had a variable-font weight wave (After Effects 25 cannot animate font axes by
script), a physics drop (too heavy for an expression), a marquee (close to Word Rotator) and a 3D cube rotator (needs
per-character 3D, which turns the layer 3D). The lens is:
- a look that reads as premium in product and brand videos;
- live in After Effects (re-key one slider);
- a technique MOE did not have: a selector driven by an expression.

### Verified

- Mock (`tests/texttools2.test.js`):
  - the Rotator and Lens expressions equal the reference at every sampled time;
  - the case and fit maths;
  - every tool on the mock with its Restore.
- The mock gained After Effects' Create Shapes from Text (a shape layer `<name> Outlines` with a group per letter,
  the text off) and an Expression Selector.
- **Not yet in After Effects.** To check there:
  - the Expression Selector's Amount match name;
  - Create Shapes from Text through the menu name in non-English After Effects (it is refused with a message if not
    found);
  - `parent.sourceRectAtTime` in a shape expression.
