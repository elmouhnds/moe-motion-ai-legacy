# Number Counter v2 (v1.6)

The owner (2026-12-07), with a screen recording of another plugin's counter: "compare — if we have it, make it better in
our style, make sure it really works; add symbols like the new riyal sign and the dirham, besides the dollar."

## Compared
| In the reference | MOE before | MOE v1.6 |
|---|---|---|
| From → To, live number | from / to (form) | live stage that counts with the **same code After Effects runs**, From / To as drag-or-type fields |
| 1,000 · 1.000 · 1 000 · none | comma on / off | **Grouping** chips that show their own output; a dot grouping takes a comma mark automatically |
| . or , mark | — | **Mark** (point / comma) |
| − or ± | — | **Sign**: minus only / plus too (never "−0") |
| Places 0–4 | decimals | **Decimals** 0–4 (segmented) |
| 123 · 1.2K · mm:ss · h:m:s · ss.ff | — | **Style**: Number · Short (K M B T, never "1000.0K") · Minutes (m:ss) · Hours (h:mm:ss), decimals carry into seconds |
| Zeros | — | **Zeros** dial (at least N digits — 007) |
| $ · % | prefix / suffix text | **Symbol**: $ · the new **Saudi riyal sign** (U+20C1, Unicode 17) · **ر.س** · the new **UAE dirham sign** (U+20C3, Unicode 18) · **د.إ** · € · £ · % — Auto / Before / After, a no-break space where the sign wants one; prefix / suffix stay |
| — | — | **Arabic-Indic digits** ٠–٩ with the Arabic separators ٬ ٫ (ours only) |
| Linear · Smooth · Settle · Snappy · Expo | ease menu | **Feel** chips that draw their curve + **Settle** switch (a key 4 % past the end, on the same timing) |
| Switch / Roll digits | — | not yet: a rolling odometer needs one animator per digit — queued, not faked |

## How it works
- `features/quick/counterFormat.js` holds the formatter as ONE ES3 source text (`SRC`). The panel runs it for the
  preview and the chips; `expression()` writes the SAME text into the Source Text expression (ASCII only — every non-ASCII
  character as `\uXXXX`), with the counter's options and the `MOE Counter` slider. `tests/counter.test.js` runs the
  expression and `format()` on 19 option sets × 13 values and compares them character by character.
- `quick.counter` keeps its old args (decimals, prefix, suffix, separator) and writes the same text for them as before
  (tested against the old expression); the new args are appended (`style`, `group`, `mark`, `sign`, `pad`, `digits`,
  `currency`, `currencyAt`, `settle`). One plan, one Ctrl+Z, Restore puts the text back.
- **The new signs need a font that has them.** The tool's card says so before Apply (`explain()` warning); the Arabic
  abbreviations work with any Arabic font. The panel's own fonts do not have them yet, so the composer shows **SAR /
  AED** in their place with a "new" tag and says it is a stand-in — After Effects gets the real character.
- The composer is `app/ui/views/counter.js` (the `counter` view): a Counter tab in MOE Animate, the **Count** link on
  Control's Text page, and a page every style can open. Its controls follow their job (CONTROL_STYLE.md): fields for
  From / To, a bar for Duration, a switch for Settle, a dial for Zeros, chips that show their own output.

## Status
Mock tests and the web preview only. To check in After Effects: each style / grouping / symbol on a text layer; the new
riyal and dirham signs with a font that has them (and the box without one); Arabic digits in an RTL paragraph.
