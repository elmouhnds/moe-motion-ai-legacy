# Text tools (v1.15)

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
- Arabic is never cut into letters (they would come apart): Letters switches to Words, and says so.
- `features/text/split.js` counts the pieces the same way the host cuts them (tested together).
- Limits: up to 12 layers and 150 pieces. Text with keyframes, an expression, a 3D layer or box text is refused before
  anything is written (the host op's own rules).

## Kashida Stretch — `text.kashida`

- Tatweel (U+0640 ـ) grows in the joins of Arabic words.
  - **One per word** (default): before the last letter that can take it, like a calligrapher.
  - **Every join**: everywhere a kashida can go.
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
- The text sits in the middle of the path. Left-to-right text is laid from the path's start (First Margin);
  right-to-left text from its end (Last Margin).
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
