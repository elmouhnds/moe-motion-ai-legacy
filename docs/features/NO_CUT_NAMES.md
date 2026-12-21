# No Cut Names (v0.54.0)

**The owner** (v0.53 report): some Quick Bar names in the wide MOE sidebar were cut, like *Duplicate Comp (d…*.

A name that loses its end looks unfinished, and *Mirror Keys at Play…* could be anything. The project's own rule (Smart Arrange) already says words are never cut. v0.54 applies it to the whole panel, and adds an audit that keeps it that way.

## What changed

- **The MOE sidebar shows names only when the panel has room** (600 px or wider, the same point where the Inspector moves beside the tiles).
  - On a narrow dock it keeps icons, so the page is not squeezed into 250 px.
  - Your choice (names on / off) is remembered.
  - **v0.54.1 (owner's comment: "useless if it doesn't open the sidebar"):** on a narrow panel the toggle still opens the names, *over* the page. The sidebar keeps its 44 px slot so nothing moves, the rest of the panel is shaded, and a click outside or a shortcut closes it.
- **Names wrap to two lines instead of "…"**:
  - sidebar shortcuts;
  - library tiles and text presets;
  - Bento's power-card titles;
  - Quick Bar editor rows;
  - the action bar's name;
  - field labels;
  - the Inspector's preview lines.

  All 74 possible Quick Bar names now fit (17 take two lines).
- **Segmented controls take a second row** when the panel is narrow, instead of cutting an option (*Snake / Random / Forward*, the Settings choices).
- **The action bar keeps its name readable**: below about 120 px for the name, the buttons move to a second row.
- **Shortened descriptions keep the full text in their tooltip**:
  - tool descriptions and hints;
  - the comp name in the header;
  - Deliver's layer names;
  - the stage lines on Bento Home;
  - Copy ease's status.

## The audit: `node tools/audit-cut.js`

It covers every page (21) in the three styles at 420 and 740 px, with the MOE sidebar open and every Quick Bar action on it (the tightest case). That is 126 screens.

- A text cut with "…" or a line clamp, or a word clipped with no "…" at all, **fails**.
- The only exception is a description whose full text is in a tooltip on it or a parent.
- Before the fix: **155** cut texts. After: **0** cut names, 22 shortened descriptions that all carry their full text, 0 JS errors.

## Checks

- `tests/nocut.test.js` (2):
  - the sidebar is wide only with room, icons on a narrow dock, and the choice is kept;
  - every name rule wraps to two lines;
  - segmented controls and the action bar wrap.
- `node tools/audit-cut.js`: 126 screens, 0 cut names.

## v1.20.1 — two names the audit could not see
- **"Notification" + NEW** on Design's Product UI page (380 px, seen in a demo video): the badge took the room and the
  name shrank below its own word (`min-width: 0` + `overflow: hidden`), so the last letter was clipped. Now the name
  keeps at least its longest word (`min-width: min-content`) and the badge wraps to its own line (`.st-meta` wraps).
- **"Wiggle Rotation Detail"** in the Expressions list at 320 px: a list row puts the name on its own line, but the
  45 % cap of a side-by-side row still applied — two lines were not enough. The name now has its whole line.
- Why the audit missed both: a tile's `title` holds its name, so the cut name counted as "shortened with a tooltip"
  (allowed for descriptions only), and plugin panels were checked on their tabs only, never on pages like Product UI.
  The audit now never excuses `.st-name` / `.tp-name`, and opens every view of every plugin at 320 and 380 px
  (246 screens). It fails on the old CSS (3 cut names) and passes on the new (0).
- `audit-arrange` 72 screens all 0, `audit-repeat` 0, stress stable.
