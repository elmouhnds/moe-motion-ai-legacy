# MOE Sign: the riyal and dirham sign in its own font (v1.21)

## The report

The owner, with a screen recording (After Effects 2026): a client always has a brand font. With the Counter's riyal
sign on a price in that font (Tajawal Black, Sultani…), the sign is an **empty space** before the number. The pink
selection boxes in the recording are the invisible sign and its space. Only a font that has U+20C1 shows it; in the
recording that was Windows' Arabic Typesetting. After Effects does no font fallback for a missing glyph.

The owner asked for:
- one text layer;
- the digits in the client's font, changed from the Character panel as usual;
- the sign in its own font, which the Character panel cannot change, with its weight chosen somewhere else;
- five weights.

## How it works

- **Per-character font from the expression.** After Effects 25.0 added
  `TextStyle.setFont(value, startIndex, numOfCharacters)` (expression reference, Text Style: *"The ability to control
  per-character styling was also added in 25.0"*).
- **The expression** is `counterFormat.expression`. It builds the text with the same `moeCountFmt` as the preview, then
  runs:
  ```
  var st = text.sourceText.style.setText(s);
  k < 0 ? st : st.setFont(f, k, 1);
  ```
  - `k` is the position of U+20C1 / U+20C3.
  - `f` is `MOESign-<Weight>`, from the **MOE Sign** menu (Dropdown Menu Control) in Effect Controls.
  - So the Character panel changes the digits, and the menu changes the sign.
- **Read first, refuse before writing.** The read-only op `fonts.check` asks for:
  - `app.version` ≥ 25;
  - each MOE Sign font, through `app.fonts.getFontsByPostScriptName` (After Effects 24.0, scripting guide
    FontsObject). A substitute (`FontObject.isSubstitute`) does not count.

  If either is missing, the Counter writes nothing and says why. The fixes it offers:
  - After Effects older than 25: choose *Sign font › The layer's font*;
  - the font is missing: run the MOE installer again, which installs the fonts.
- **Sign font: The layer's font** keeps the plain v1.6 expression. The card warns that the layer's font must have the
  sign.
- The menu's list is set before its value (`effects.ensure` `menu`, the v0.98.1 rule). Restore removes the menu and
  the slider together.

## The MOE Sign family

- `extension/assets/fonts/moe-sign/MOESign-{Light,Regular,Medium,Bold,Black}.ttf`, built by
  `tools/build-sign-fonts.py`, reproducible with fonttools + shapely.
- Sources:
  - **riyal:** Saudi Riyal Font by Emran Alhaddad (SIL OFL 1.1). Its Regular and Bold are the same outline, so the
    weights are made here.
  - **dirham:** dirham by Pooya Golchian (MIT).
  - No Reserved Font Name is declared in either. The family is OFL 1.1; see `moe-sign/LICENSE-moe-sign.txt`.
- **How the weights are made:**
  - Both signs are normalised to the same height, 700 units of the em, on the baseline.
  - Each weight has a **target stroke width**, the same for both signs, so a riyal and a dirham of one weight look
    equally heavy: Light 44 · Regular 60 · Medium 74 · Bold 88 · Black 100 units.
  - The strokes grow or shrink with mitred corners, then the shape is scaled back to the same height.
  - **Guard:** no gap between two strokes gets narrower than 20 units, and no piece or counter is lost. The riyal's own
    spacing between its bars caps the heaviest stroke near 100, so Black is not as heavy as black digits. Heavier would
    close the sign's gaps.
- **The panel** draws the sign from the same five files, always as the family `"MOE Sign"`: in the Counter's weight chips and stage, and in
  every heading through `--display`. The preview shows the weight After Effects will use.
  - It is never part of `"MOE Display"`: a face with one exact weight there takes the letters of that weight away from
    Alexandria, and the signs are missing at the weights between.
  - In `--display` it comes after `"MOE Display"`: it has a space of its own, which would otherwise be used in every text.
- **The installer** installs the five fonts for the current user, with no admin rights:
  - `%LOCALAPPDATA%\Microsoft\Windows\Fonts`;
  - a value under `HKCU\Software\Microsoft\Windows NT\CurrentVersion\Fonts`;
  - `AddFontResource` and `WM_FONTCHANGE`.

  They stay on uninstall, so projects that use the sign keep opening with it.

## Verified

- Mock (`tests/counter.test.js`):
  - The expression, run with a TextStyle stand-in, gives exactly the preview's text and puts MOE Sign on ONE
    character, the sign.
  - The menu picks the weight, and values above 5 are clamped. With no menu, the weight chosen at Apply is used.
  - $ and *The layer's font* keep the plain expression.
  - On the mock:
    - the menu is written with its five items and the chosen value;
    - Restore removes everything;
    - a missing font and After Effects 24.6 are refused before anything is written;
    - *The layer's font* needs no check.
- **Not yet in After Effects.** To check there:
  1. Install 1.21, so the fonts are installed, and restart After Effects.
  2. Count with the riyal on a text in the client's font. The sign should show in MOE Sign, the digits in the client's
     font.
  3. Change the font in the Character panel: only the digits should change.
  4. Change *Effect Controls › MOE Sign*: only the sign should change.
  5. Render once.

  The order `setText` then `setFont(…, k, 1)` is what After Effects has to confirm: the reference does not say whether
  `setText` keeps per-character styles set before it, so the expression sets the text first.
