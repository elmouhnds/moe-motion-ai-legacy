# Test Report

## 1.57.0 - MOE Quick: settings you can see (2027-01-02)
- `npm run check`: 1172 pass, 0 fail. `audit-quick` (125 pictures, 5 themes, the window and Home), `audit-premiere` (211), `audit-smooth` (4 times slower, with the right click): 0 findings. `win-check --ae` (four presses, by hand, `--popup`, `--deaf`): 0 findings, the wheel in 9.9 ms after the press on the Windows stand-in.
- The installed page, in Chromium on the mock: a tool put, undone, swapped, searched, removed; looks and colours tried and put back; tap and hold rehearsed; Reset taken back; a right click on the wheel and straight back. Every page fits the card.
- Found on the way: a press on a tile could be lost when its picture was drawn again under it (fixed before this version).
- The mock and Chromium are not After Effects. **Not in After Effects yet**: the new pages, the right click, the names.

## 1.56.0 - MOE Quick for Premiere: a right click changes a tool (2027-01-01)
- **Stand-ins only, nothing here was seen in Premiere Pro.** `npm run check`: 1168 passed, 0 failed. `audit-premiere`: 211 pictures, 0 findings. New in it, in three themes: a right click opens the slice's tools, a pick is on the wheel, Esc changes nothing, the Pro side too, and no state's name is cut in its tab.
- `audit-smooth 4 --pr`, with the right click and the pick in it: no two screens on each other, no frame over 100 ms, 0 findings.
- `win-check` for Premiere (`4`, 6 ms; `--hand` with a real right button that leaves the window open, `--hand --deaf`) and After Effects (`--ae`, `--ae --hand --deaf`): 0 findings.
- After Effects' wheel and settings are unchanged: audit-quick 115 pictures, audit-overlay, audit-pictures, `npm run stress`: 0 findings.
- **Not in Premiere yet**: the right click on CEP's own page, and how the new ways in feel there.

## 1.55.0 - MOE Quick for Premiere: easier settings (2027-01-01)
- **Stand-ins only, nothing here was seen in Premiere Pro.** `npm run check`: 1167 passed, 0 failed. `audit-premiere`: 181 pictures, 0 findings. New in it, in three themes: each of the four pages fits the card, every look and a theme are tried on and nothing is saved before a click (leaving and Esc put back what was), a short and a long press are told apart, Reset is taken back.
- `win-check` for Premiere (`4`, `--hand`, `--hand --deaf`) and After Effects (`--ae`, `--ae --hand --deaf`): 0 findings; the wheel in 6 ms. `audit-smooth 4 --pr`: 0 findings.
- After Effects' own settings are unchanged: audit-quick 115 pictures, audit-overlay, audit-pictures, `npm run stress`: 0 findings.
- **Not in Premiere yet**: the four pages, and the fix of the two screens on each other (1.54.0).

## 1.54.0 - From the wheel to its settings and back (2027-01-01)
- Filmed frame by frame in Chromium, with Windows' cut played 45, 90 and 180 ms late and the see-through on: before, two screens on each other for 7 to 11 frames; after, none.
- `audit-smooth` looks for it now: 6 findings on 1.53.0, 0 on this one, After Effects' and Premiere's page. `npm run check`, `audit-quick`, `audit-premiere`, `win-check`: 0 findings.
- The cut and the see-through are played, not Windows' own. **Not in After Effects yet.**

## 1.53.0 - The eight, chosen on the wheel itself (2027-01-01)
- `npm run check` 1165 pass; `audit-quick` (115 pictures, five themes, the card and Home), `audit-premiere`, `audit-overlay`, `audit-smooth`, `audit-pictures`: 0. `win-check` for After Effects and Premiere, every way: 0 findings. Seen by eye in the five looks.
- With the shared files of MOE Quick for Premiere 1.52.0 merged in.
- Mock, browser and the Windows stand-in only. **Not in After Effects yet.**

## 1.52.0 - MOE Quick for Premiere: the eight of each state, a click elsewhere, a smooth edge (2027-01-01)
- **Stand-ins only, nothing here was seen in Premiere Pro.** `npm run check`: 1164 passed, 0 failed. `audit-premiere`: 151 pictures, 0 findings: in all seven states the page opens on the state, one tool is changed, and the wheel has it.
- `win-check` for Premiere (presses, `--alone`, `--hand`, `--hand --popup`, `--hand --deaf`) and After Effects (`--ae`, `--ae --hand --deaf`): 0 findings; the wheel in 6.7 ms. New there: a command found by typing, whose shortcut is a plain F, reaches the program.
- Found before the build: with the click elsewhere on, Premiere's helper declared one Windows function twice and did not compile (the shortcut would have been dead). A test looks for it now.
- audit-quick 105 pictures, audit-pictures 784, audit-overlay, `npm run stress`, `audit-smooth 4 --pr`: 0 findings.
- **Not in Premiere yet**: all three, and how the edge looks on a 100 % screen.

## 1.51.0 - A click on the wheel, and typing (2026-12-31)
- The owner in After Effects (1.49 / 1.50): a click on the search or the gear closed the wheel; letters did not reach the search. Both happen on the Windows stand-in when the page's window is no child in Windows' words: 11 findings with 1.50.0 (`win-check --ae --hand --popup`), 0 with 1.51.0; 0 as well with a page that gets no keyboard (`--deaf`).
- `npm run check` 1148 pass; `win-check` for After Effects and Premiere, every way: 0 findings; `audit-quick`, `audit-premiere`: 0. One run of `--deaf` failed whole and 15 after it did not; the cause was not found. `audit-smooth`: 1 frame of 117 ms, as before.
- Stand-in only. **Not in After Effects yet**: that this is After Effects' own case, and that both are gone there.

## 1.50.0 - The eight of each selection (2026-12-31)
- Mock and browser only: `tests/quickcases.test.js` (lists, storing, sound, search, drag, old settings), `audit-quick` on the card in every theme, `win-check` on the Windows stand-in. `npm run check` 1146 pass; `audit-quick`, `audit-overlay`, `audit-premiere`, `audit-pictures`, `win-check` (After Effects and Premiere stand-ins): 0 findings. `audit-smooth`: 0 to 3 frames of 100 to 117 ms in three runs; 1.49.0 has 1 on the same machine.
- **Not in After Effects yet**: a sound layer's `hasVideo` / `hasAudio`, and running the tools of the sound list on one.

## 1.49.0 - Smooth edge, a click elsewhere, quicker commands (2026-12-31)
- **Real Windows windows in Wine, After Effects a stand-in.** `win-check --ae`, `--ae --alone`, `--ae --alone --beside`, `--ae --menu`: 0 findings. A click elsewhere 0, 30, 120, 300 and 700 ms after the press: the wheel was gone in 20 to 35 ms and the program got the click.
  1.48.0 on the same check: the wheel stayed. The settings are not closed by such a click. The keyboard was in the wheel 30 to 50 ms after the press.
- The edge: its window is right under the wheel, click-through, and never took the keyboard. **Its look on a Windows screen was not seen**: the before / after picture is the helper's own pixels laid over the page's in a picture program.
- `npm run check` 1135 pass; `audit-quick`, `audit-overlay`, `audit-premiere` 0. `audit-smooth`: 1 to 2 slow frames (100 to 167 ms) when the settings open, with 1.48.0 too on the same computer that day.
- One script instead of two for a menu command: counted on the mock. How much time that is in After Effects is not measured.
- **Not in After Effects yet.**

## 1.48.0 - No Windows frame round the wheel (2026-12-30)
- The owner's picture (After Effects 2026) made again on real Windows windows in Wine, After Effects a stand-in: 1.46.1 keeps the frame when the wheel is opened from the menu with Home closed; 1.48.0 does not.
  `win-check --ae --alone`, `--ae --alone --beside`, `--ae --menu`, `--ae`, and Premiere's own two: 0 findings. The empty circle of the second picture was not made again as such; its cause was read in the code and the colour of the picture.
- **Not in After Effects yet.**

## 1.47.0 - The Director (2026-12-30)
- **Mock and browser only.** `tests/director.test.js` (16) on the real host .jsx: eight pictures and nothing left in the comp or the project; the same edits on the copy and on the comp land within 1 px; the last undo entry is `MOE: Director`;
  Restore is exact (places, keys, words, order, matte, shade); locked layers, a changed comp, a lone pre-comp, a failing render, Stop, no key, and an answer that arrives while the person is in After Effects.
- Tool Check 37 of 37 on the mock, a fault for each of the 28 tools is caught.
- **Claude, really asked** (two adverts of the approved preview, their pictures, the plugin's own request; through agents, not through the API client): 6 problems, all visible in the pictures; 17 of 17 edits valid; on the mock both adverts were
  written and measured where they were asked to be, and nothing was left for the measuring to complain about. Text widths in the mock are fixed boxes, so line breaks were not judged.
- Chromium, the real window at 330, 420 and 560 px, dark and light: the whole way from opening to undo, with stand-in pictures; 0 errors.
- `npm run check` in parts: ES3 lint, contrast, 1,024 tests passed; stress stable.
- Audits: cut, size, overlay (with the window), repeat 0; undo group mismatches 0; a write with no undo group 0.
- Found while building: After Effects' own templates often have a TIFF sequence and no JPEG or PNG one, and the panel cannot open TIFF. It is decoded in the panel now, tested pixel by pixel against files written by another program (plain, PackBits, LZW, 16 bits).
- Click audit of the Motion page, Entry, Text and Settings (the first 25 new controls each click opens): 1,237 presses, 0 JavaScript errors, 0 unnamed; the refusals are tools the sample selection does not fit.
- **Not in After Effects yet**: the pictures (which image template that computer has, how long eight pictures take), the edits, one Ctrl+Z. **Not with a real key yet**: the cost, about 0.20$, is an estimate.

## 1.47.0 - The light on Premiere's wheel (2026-12-30)
- **Stand-ins only, nothing here was seen in Premiere Pro.** `audit-smooth 4 --pr`: the black spot in 8 of 36 steps in 1.45.0, 0 now. Opening the settings has one slow frame, 67 to 117 ms with the processor slowed four times (1.45.0: 50 to 83); 2 of 5 runs were over the limit of 100 for it, once each.
- `npm run check`: 1126 passed. `audit-premiere`: 130 pictures, 0 findings. win-check (Premiere stand-in): the wheel in 5.8 ms, slowest 6.9, 0 findings. audit-quick 95 pictures, audit-pictures 784, audit-overlay, `npm run stress`: 0 findings. The real installer in Wine, 1.45.0 to 1.47.0: 11 of 11.
- **Not in Premiere yet**: the look, the fades and the cut of the window on the owner's screen.

## 1.46.1 - The eight, once (2026-12-30)
- 660 presses in random order, 0 to 60 ms apart, on the settings, Pro, the eight, the tabs and the search (browser, mock): one thing on the screen at the end, nothing left behind. Before the fix the eight lay on itself up to 7 times.
- The installer, 1.46.0 to 1.46.1, in Wine (a stand-in for Windows): 9 of 9, with After Effects' stand-in open, a held file, and an older version offered.
- `npm run check`: 1113 passed; audit-smooth, audit-quick, win-check `3 --ae`: 0 findings.
- **Not run in After Effects**: the owner asked to publish without waiting for a trial.

## 1.46.0 - The light on the wheel, and one screen into the next (2026-12-30)
- `tools/audit-smooth.js` (browser, After Effects mock, four times slower): 8 findings before (black ground for 4 to 7 frames in the search and after the eight), 0 after; the slowest frame 67 ms, opening the settings.
- `node tools/win-check/run.js 6 --ae` (real Windows windows in Wine, a stand-in for After Effects): the wheel 5.9 ms after the press, slowest 6.5; Comp Check's first script 10 ms; 0 findings. Premiere stand-in: 5.6 ms, 0 findings.
- `npm run check`: 1112 passed. audit-quick 95 pictures, audit-pictures 784, audit-premiere 73, audit-overlay: 0 findings.
- **Not seen in After Effects**: the look, the fades and the cut on the owner's screen.

## 1.45.0 - MOE Quick for Premiere Pro: the wheel by what is there (2026-12-30)
- **Stand-ins only, nothing here was seen in Premiere Pro.** `tests/premiere.smart.test.js`: which wheel for what is there; a transition on one cut; L-Cut in step; the eight keyframe commands (places, values, ease, one step, refused before writing); the nine
  sounds at six lengths each (exact length, the song itself until the join, no click, silence at the end); the ending in the timeline at the clip's volume; what is refused. The song is a made-up one. `npm run check`: 1121 passed. `audit-premiere`: 130 pictures, 0 findings.
  win-check (stand-in windows): 0 findings, the wheel in 6.1 ms. The real installer in Wine, 1.44.0 to 1.45.0: 11 of 11, the new MOE Quick Link installed once.
- Found on the way and fixed: a pressed shortcut that gave up could take the answer of the next one, and a link that closed before its first word was waited for without end.
- **Not in Premiere yet**: how fast it says a cut or a keyframe, reading a real MP3 and joining it, importing the new file and what Ctrl+Z does after it, the ease of a rewritten keyframe, a clip with Audio Gain.

## 1.44.0 - MOE Quick for Premiere Pro: the length of a transition (2026-12-30)
- **Stand-ins only.** `tests/premiere.test.js`: the length at 25 and 23.976 frames a second, one undo step, a shorter one said, odd numbers refused before writing, the pull, the search in both languages, no link. `npm run check`: 1110 passed. `audit-premiere`: 79 pictures, 0 findings, the pull among them. win-check (stand-in windows): 0 findings, the wheel in 7.6 ms. The real installer in Wine, 1.40.0 to 1.44.0: 11 of 11, the new MOE Quick Link asked for once.
- **Not in Premiere yet**: whether it takes the length as asked at a cut, and what it does where the clips have no frames beyond the cut.

## 1.43.0 - MOE Quick's Pro wheel in After Effects (2026-12-30)
- **Mock and browser only.** `tests/pro.ae.test.js`: the sixteen commands on the mock, with the eases After Effects plays: what is written, what is left out, one Ctrl+Z, nothing moved on screen. `tests/pro.wheel.test.js`: the
  eight, choosing them, the search in both languages, Shift, the second press of Fit Time, the list of Comp Check. `npm run check`: 1108 passed.
- Tool Check 48 of 48 on the mock; a fault put into each of the thirteen new rows is caught. The mock learned retiming, mattes, scene cuts, a camera, the Work Area's limits and an Undo of all of them.
- `audit-quick` 95 pictures, 0 findings (the Pro wheel, the page of the eight and the list, five themes); `audit-pictures` 0; `audit-premiere` 0; `audit-undo` 0 writes without a group; win-check 0 for both programs (stand-ins).
- After the trial went out, the installed page in real windows with the helper (`win-check --ae`, now with the Pro side; After Effects is a stand-in): 12 presses, middle 5.2 ms, slowest 5.6, the first after an update 149.5; the Pro wheel, the page
  of the eight and Comp Check's list are cut to their drawing and never blink; the first script 7 ms after the press. Premiere's: 5 ms, a shortcut in 38 to 57 ms. 0 findings. How long After Effects itself takes for a command is not known.
- Before its first release for people, the installer in Wine: clean, over 1.36.1 and beside the published full panel 1.37.0 end in the same 319 files, and the full panel's files do not change. Beside 1.37.0 the menu has two lines
  called MOE Quick until the full panel is at 1.42 or newer.
- **Not in After Effects yet: any of the sixteen.** To look at first: Scene Split (Scene Edit Detection from a script), Parallax 2.5D (the camera's zoom), Render Ready (the names of the output templates), Speed Ramp on real footage.

## 1.42.0 - One MOE Quick in the Extensions menu (2026-12-29)
- `tools/test-menu.sh`, the real installers in Wine (never Windows, never After Effects): 12 of 12 - either plugin first, both installed again, live updates of both, MOE Quick removed, each alone.
- `tests/quickmenu.test.js`; `npm run check`: 1085 passed. The installer test from 1.39.0 to 1.42.0 for MOE Quick: 9 of 9.
- **Not in After Effects yet**: the menu itself, and the full panel's own Quick opening from its shortcut without a menu line.

## 1.41.0 - Wiggle, by hand (2026-12-29)
- **Mock and browser only.** `tests/wiggle.field.test.js`: the layer stays inside Wide and Tall in their own angle and does move; outside From and To it stands still, inside it is the same
  movement times the pure envelope (Position, One way, Rotation, Scale, Blinker, and on top of a user's expression); old numbers and mixes convert; Restore leaves no slider.
- The mock has After Effects' `wiggle(freq, amp, octaves, amp_mult)` now. Its noise is a stand-in: the rules are After Effects', the path is not.
- Tool Check 35 of 35 on the mock. Its fault test caught the new row passing on numbers that were not numbers; it fails on them now.
- Found by the tests: a timed wiggle on a shape layer made text of an array in the mock (`instanceof Array` across two script contexts); the expression asks for `value.length` instead.
- Chromium, the real page at 400 and 300 px, dark and light: pulled, cancelled with Esc, a feel tried and chosen, a part of the time, applied, Delay opened under the hand.
- `npm run check` in parts: ES3 lint, contrast, 1,007 tests passed. Audits cut, size, overlay, repeat: 0. Undo group mismatches: 0; a write with no undo group: 0. Stress: stable (7 pages, 20 of 20 clicks,
  nothing replaced under the mouse). Every button of the three blocks pressed in the full panel and in Animate: 62 presses, 0 errors, 0 unnamed.
- Click audit of the whole Motion page (full panel): 430 presses, 0 errors, 0 unnamed controls, nothing wider than the panel. 4 tools refused for what the sample comp lacks (keys, a source, a sound layer).
- **Not in After Effects yet**: all of it.

## 1.40.0 - MOE Quick for Premiere Pro: the Pro wheel (2026-12-29)
- On a strict stand-in for Premiere's API, never Premiere: `tests/premiere.pro.test.js` (11 tests: the maths, what each of the sixteen writes, the undo steps, what is left alone, two ways a Premiere may treat keyframes) and all sixteen on
  six kinds of selection in `tests/premiere.test.js`. `npm run check`: 1075 passed.
- In Chromium: the Pro side, Tab, eight pictures, a run, choosing eight (73 pictures, 0 findings). MOE Quick's settings 80 and its pictures 784: 0. On the Windows stand-in: Premiere 0, After Effects 0, opened alone 0.
- **Not in Premiere yet: every one of the sixteen.** The guesses to look at first are listed in docs/features/QUICK_PRO.md.

## 1.39.0 - MOE Quick: a shortcut that arrives every time (2026-12-29)
- **The owner tried 1.36.1 in Premiere Pro**: it opens fast; Cut Here worked the first time and not again until the look was changed. The first real report from Premiere.
- **The cause is found on a Windows stand-in, not in Premiere**: there, a program back in front keeps the keyboard on its frame, and 1.36.1's helper pressed Ctrl K into the frame (0 of 7 cuts, and it still
  said "pressed"). With 1.39.0: 7 of 7, about 60 ms from the click to the key.
- `tests/premiere.test.js`: two new tests (the count, the second press, the three reasons; a slice asked again).
- **Not in Premiere yet**: this fix, the count of clips, and the lower card.

## Unreleased - headings in Alexandria at every weight (2026-12-29)
- Browser preview only (Chromium), by the font that really draws, at 300, 400, 500, 600, 700, 800 and 900: Latin and Arabic letters in Alexandria; the riyal and the dirham in
  MOE Sign at the nearest weight. Before: letters fell to Sora or the system's font at 400, 500, 700 and 900, the signs at 300, 600 and 800.
- `tests/counter.test.js` keeps it so (MOE Display is Alexandria alone; MOE Sign after it). `npm run check`: 969 passed. Audits cut, size, overlay, repeat: 0.
- After it was brought into `editions/panels` (with 1.37 and 1.38): 999 tests passed, the four audits 0 again.
- **Not in After Effects yet**: the panel's own window (CEP 12, Chromium 99).

## 1.38.0 - The Tool Check covers Applied, Update and Remove (2026-12-29)
- **Mock only; its report from After Effects is what it is for.** `tests/toolcheck.test.js`: 34 of 34 pass, each with one Ctrl+Z. Four faults are caught: a Remove that leaves something and a
  bar that finds nothing (9 of 9 rows each), a bar that still finds what Ctrl+Z took away (9 of 9), an Update that follows the playhead (the 4 tools with a beginning).
- Found by a fault: a failed row left MOE's own pre-comps in the project. It takes its runs back now.
- Not covered: the start of a text preset after an Update (its row checks that it is found, replaced and removed), and the page itself, clicked by a person.

## 1.37.0 for customers - published (2026-12-29)
- Both feeds read back from updates.moemotion.com: version, size and SHA-256 as built. No customer computer has been seen updating yet.
- `tools/test-installer.sh` in Wine from the released 1.24.11: 9 of 9. Both installers installed there: no trial file, no debug file, no key, the licence off.
- **Nothing since 1.24.11 has a report from After Effects**: Entry (1.35), these touches, the wheel's looks and numbers (1.25 to 1.27). The owner published on that footing.

## 1.37.0 - Entry's touches on eight more pages (2026-12-29)
- Mock and browser preview only. New: `tests/page.touches.test.js` (26): on each of the eight pages every choice is tried and nothing is saved, changed or asked of
  After Effects; a dry page never takes the place of the bars on screen; the bar's Apply, Applied, Update in place and Remove for seven tools, at the time they were first put;
  something deleted or changed by hand is no longer called Applied; an Out beside an In; Alt adds; History; the words in the comp's own frames. `npm run check`: 998 passed.
- Three older tests drew on a stand-in canvas that had no gradients: the stand-in has them now, as a real canvas does.
- Chromium, the real pages in the five panels: tried, left, chosen, applied, updated and removed at 360 and 300 px, dark and light, no error; the bar is 56 px in every state; no word lies
  on a number; no task over 50 ms while trying choices one after the other.
- Audits cut, size, overlay, repeat: 0. Undo group mismatches: 0; a write with no undo group: 0. Contrast 208 of 208. Stress: stable.
- Click audit of the eight pages and Entry: 1,374 clicks, 0 errors, 0 unnamed controls (Backgrounds was stopped at 500, in the middle of its palettes); what refused said why (a delay with no keys, beats with no sound).
- **Not in After Effects yet**: Update and Remove from the new bar, a real Ctrl+Z followed by the bar going back to Apply, and how the previews feel in After Effects' own panel.

## 1.36.1 - match names for the new effects (2026-12-29)
- Browser, mock and Wine only. `npm run check`: 1,032 tests pass. `audit-pictures`: 1,960 names, 784 pictures, 0 faults. The 164 match names from before were compared with the Scripting Guide's list: no difference.
- **Not proven**: in After Effects itself.

## 1.36.0 - MOE Quick's Light (2026-12-29)
- **Not in After Effects or Premiere Pro.** Browser, the mock and Windows windows in Wine only.
- `npm run check`: 1,032 tests, 0 failures. `audit-pictures`: 752 pictures (five looks, every theme kind) and 1,880 names, 0 faults; it now also fails a picture drawn in the ground's own colour (two were
  invisible and had passed: CC Split, CC Split 2). `audit-premiere` 58 pictures, `audit-quick` 80: 0. `npm run stress`: stable.
- One frame of a picture takes 1 to 4.3 ms in Chromium here (four measured, dark and light).
- `win-check`: Premiere 12 presses, 0 findings; `--alone` 0. After Effects 12 presses: 0 findings before the last drawing fixes; after them one run beside two other checks said once that the
  keyboard did not arrive with a new holder; the two runs alone after it: 0 findings each.
- Premiere's installer in Wine, 1.34.0 to 1.36.0: 11 of 11.
- **Not proven**: that After Effects answers for the 30 new commands and calls the 110 effects by these names; how smooth the pictures are in either program.

## 1.35.1 - click effects in MOE Look, templates on a light theme, the installer's old text (2026-12-29)
- Mock, browser preview and Wine only. New tests: MOE Look's Zoom page has the five tiles once and Search lands on them, the full panel is unchanged
  (`tests/plugins.scope.test.js`); a template's picture shows its text on light and dark themes (`tests/templates.test.js`); a second click effect lands on the first one's place
  (`tests/click.vfx.test.js`, fails on the old code). `npm run check`: 969 passed.
- Chromium, MOE Look: the four effects run one after the other at the same point; Tap asks for layers, as it should. Audits cut, size, overlay, repeat: 0. Undo group
  mismatches: 0. Stress: stable.
- Click audit of Zoom, Templates and Product UI: 440 clicks, 0 errors, 0 unnamed controls (Cursor said it needs Position keys, as it should).
- The real installer under Wine 9 (a stand-in for Windows): `tools/test-installer.sh` 1.24.11 to 1.35.1, 9 of 9. Seen in English; its Arabic page was not seen.
- **Not in After Effects or on Windows yet**: the click effects run from MOE Look's Zoom page, and the installer's window.

## 1.35.0 - Entry, finer (2026-12-29)
- Mock and browser preview only. New: `tests/entry.finer.test.js` (8): your own ease in the keys, every ready value a valid run in whole frames, the bar's four states, Update in
  place, an exit made later, In + Out as one record, undone in After Effects or from History, another selection, trying writes nothing. `npm run check`: 967 passed.
- Tool Check: 25 on the mock, a fault caught in each (Entry: your influences, the given start, Remove).
- Chromium, the real page: every gesture (rest, choose, leave, drag a layer, the curve's handle, a slider and Esc, Update, Reset, Remove) in one run, no error; 0 boxes moved
  under the mouse; the bar is 56 px in every state from 240 to 440 px; Reduced motion: 0 animations; 0.1 % of a core at rest, 18.9 % while the stage plays.
- Audits cut, size, overlay, repeat: 0. Click audit of Entry: 83, 0 errors (two changed nothing, as they should: Refresh with nothing new, and In while In is chosen). Undo group mismatches: 0. Stress: stable.
- **Not in After Effects yet**: Entry with a feel of your own, Update, Remove, and the bar after a Ctrl+Z in After Effects (the Tool Check's Entry reads the first three).

## 1.34.0 - in Premiere, nothing to open but the wheel (2026-12-29)
- **Not in a real Premiere Pro.** Adobe's sources do not agree on whether Premiere starts an unseen page by itself, nor on whether a hidden UXP plugin loads at the start; only a real Premiere shows it.
- On the Windows stand-in (Wine, the real helper with Alt+Q): 12 presses, the wheel seen after 6.4 ms in the middle, 13.3 ms at most; `--alone` (nobody else holds the shortcut): 0 findings. After Effects' stand-in with its own shortcut: 12 presses, 0 findings.
- Installer in Wine, 1.33.0 to 1.34.0: 11 of 11.
- 1015 tests pass; lint clean; contrast 208 of 208; audit-premiere 58 pictures (Quick Home's are gone), audit-quick 80, audit-pictures 480: 0 findings.
- **Not proven**: the start by itself, effects without opening anything, that no other plugin or custom shortcut of the person's uses Alt+Q.

## 1.33.0 - MOE Quick for Premiere opened from the Window menu, and its trials (2026-12-29)
- **In the real Premiere Pro (the owner, two pictures, version not known): it did not work.** Opened from the Window menu with Quick Home closed, *Cut Here* had nobody to press Ctrl+K, a Windows frame stayed round the wheel, and
  the window was empty when it was opened again. The pictures do show that the window is found and cut to its shape there.
- On the Windows stand-in (Wine, the real helper; `win-check --alone`, 6 runs, 0 findings): opened that way the frame goes, Cut Here arrives, and the shortcut works with no Quick Home. After an update the first press shows the new wheel, never the old page.
- `win-check` 12 presses, 3 runs of each program at the same time: 0 findings. Its earlier now-and-then failures were two runs on one X display; each has its own now.
- Installer in Wine, 1.32.0 to 1.33.0: 11 of 11; an update with the same MOE Quick Link does not call Adobe's installer.
- 1012 tests pass; audit-premiere 64 pictures, audit-quick 80, audit-pictures 480: 0 findings.
- **Not proven**: any of it in Premiere Pro or After Effects; an update arriving in Premiere by itself.

## 1.32.0 - the same speed in After Effects, and a helper that starts (2026-12-29)
- **Not in a real After Effects or Premiere Pro.** Real windows in Wine; the programs and CEP are stand-ins.
- `npm run check`: lint clean, contrast 208 of 208, 1,008 tests. `audit-quick` 80 pictures, `audit-premiere` 62, `audit-pictures` 480: 0 findings. `npm run stress`: stable.
- `node tools/win-check/run.js 12 --ae`: from the press to the picture 6.9 ms (middle), 8.3 slowest, 6.6 the first. The way before (`--closed`): 72 ms, 333 the first. 0 findings: no script while it waits, no keyboard taken
  without a press, the right eight 89 ms after a press on another selection, a slice that runs, its answer, and the next press. Premiere: 6.8 ms, 10.4 slowest, 0 findings.
- **Found: the helper's command line was over Windows' limit of 32,767 characters since 1.28.2** (After Effects 33,236 to 36,044; Premiere 42,800 to 55,624). What 1.28.2 to 1.31.0 say about the shortcut was measured on
  the compiled C#, not started the way Windows starts it. Now 694 characters at most for the shortcut's helper.
- The new loader ran in PowerShell 7.2 on Linux: the whole C# compiled, and lines sent before and after "READY" arrived. Windows PowerShell 5.1 itself was not here.

## 1.31.0 - the wheel that waits, and everything tried once (2026-12-29)
- **Not in a real Premiere Pro or After Effects.** The windows below are real ones, in Wine; Premiere and CEP are a stand-in (`tools/win-check/host.cs`).
- `node tools/win-check/run.js`: the shipped helper on .NET, the shipped launcher, the staged page in Chromium. From the press to the picture: about 6 to 8 ms (slowest seen 11). The way before (`--closed`): about 68 ms, 176 for the
  first press, with a stand-in that opens its window at once, which CEP does not. In every press: seen only cut and at the pointer, no blink, the keyboard in the wheel, then keys and clicks back in the program.
- The same run: pressed again after 0 to 160 ms, twice in a row, in the corner of the screen, after the settings, a slice that presses Ctrl K (it arrives), and a new holder taking over a waiting wheel: 0 findings.
- `tests/premiere.test.js` (25): every command, number (also at its two ends), effect and transition the search finds, on six kinds of selection, is done in the undo steps it says, sent as its shortcut, or refused in plain words.
- To look at first in Premiere: that a waiting window at 0 % lets clicks through, and that the wheel has the keyboard.

## 1.30.0 - MOE Quick for Premiere Pro (2026-12-28)
- **Not in a real Premiere Pro.** Everything below is a stand-in.
- `tests/premiere.test.js` (22): the plugin as it is installed, with real sockets, on `tests/mock/ppro-mock.js`, written strictly from Adobe's published API (promises, locks, one transaction, stale objects).
- `tools/audit-premiere.js` (Chromium): 62 pictures of the wheel in its four states and five looks, search, a pulled number, the settings and Quick Home: no error, no cut name, every slice with its picture.
- The helper's C# compiles with Mono, key pressing included. It was not run: no Windows here.
- The installer in Wine (a stand-in, with a dummy "Adobe Premiere Pro.exe"): installs, updates live, puts the old copy back when a file is held, and waits for Premiere to close. Adobe's plugin installer was not there to take the link.

## 1.29.0 - MOE Quick's library of pictures (2026-12-27)
- `tests/quickpictures.test.js` (mock): every command and effect has a picture, an icon and a whole name; the match names are those of the After Effects Scripting Guide.
- `tools/audit-pictures.js` (Chromium): 240 slices on each of the five looks, no name cut; every picture moves, in the black and the light theme.
- **Not in After Effects yet**: the version itself, whether After Effects knows the 15 new menu names, and how smooth the pictures are there. They are drawings, not After Effects' render.

## 1.28.3 - a closed window is not "Done" (2026-12-27)
- Seen in After Effects in the owner's recording of 1.28.0 (at 2:31): Camera Settings closed with its X, then "New Camera - Done". Now the layers are counted before and after.
- The mock only (`tests/quickapply.test.js`): no new layer is said, a new layer is done. Not in After Effects yet.

## 1.28.2 - what the owner's recording showed (2026-12-27)
- **In After Effects** (the owner's recording of 1.28.0, 170 s, 30 frames a second, read frame by frame): opening, the settings, themes, looks, `Gaussian Blur 50` and the answer card
  worked. Faults seen: a black upper left quarter for 2 to 4 frames at most openings; the wheel black for 1 to 2 frames at two of the closings looked at; the search box black for 5 frames or more
  while an effect was applied; the settings cut to the wheel's circle for 3 to 5 frames or more; Ctrl Alt Space refused after about 8 s, and nothing opened for about 30 s after the card was closed.
- The fixes ran in jsdom (`tests/quickveil.test.js`, `tests/quicksettings.test.js`), and the helper's own C# with stand-ins for Windows' functions under Mono: the window was at alpha 0
  at every change of outline after a "hide", and a refused shortcut left the old one registered.
- **Not in After Effects yet**: 1.28.2 itself.

## Clean Setup for MOE Quick 1.28.0 (2026-12-27)
- `tools/clean-quick.nsi`, run in Wine (a stand-in, not Windows): with "AfterFX.exe" running it stopped (exit 2). With it closed, two MOE Quick folders (one under another name) and an
  old MOE Panels folder went and 1.28.0 was installed; the settings, MOE Motion AI, MOE Animate, another maker's panel and a folder without a manifest stayed.
- Not run on Windows, and not on the owner's computer. Not tried: a linked developer copy, a copy for all users.

## 1.28.0 - MOE Quick's own settings (2026-12-27)
- Mock, jsdom and Chromium only. `tests/quicksettings.test.js` (10): the gear, own theme, See-through, the shortcut's real state, slices, update, problem, reset, keys, and
  the page's talk with the window's helper (the card's shape and `alpha 255`, the wheel's number before `ready`).
- `tools/audit-quick.js`: 80 pictures (5 themes, 8 states, the wheel's window and Home): no cut word, nothing under 10 px, every control answers 12 px from its centre.
- The helper's C# compiles with Mono for both ways, and its new line was run with stand-ins for Windows' functions: a number is worn at once by a visible window, never by
  a veiled one, which stays at 0 until the wheel is painted and then takes it; numbers outside 153 to 255 change nothing. Not on Windows.
- Closing the wheel, opening the card, going back: the old picture is still on the page when the window is asked for its new shape, and the card is measured only after it is painted
  (jsdom, the page's real talk). Chromium: a press on an open page draws the wheel in 4 to 19 ms and has it painted in about 33 ms.
- **Not in After Effects yet**: no black and no delay on the owner's computer, the card in the real window, See-through on the real window, and a shortcut changed from the wheel.

## 1.28.1 - trials from trial.moemotion.com (2026-12-27)
- Real server, real token: three feeds and three installers downloaded, size and SHA-256 equal to the feeds; MoGraph, Design and Look have no trial (404); wrong key 404.
- Not seen yet: the owner's own panel arriving at the new address, and a private repository.

## 1.27.2 - no black window behind the wheel (2026-12-27)
- The helper itself, compiled from the shipped script and run against a real Win32 window under **Wine 9 + Wine Mono** (a stand-in for After Effects that opens
  "MOE Quick" black and paints it 350 ms later, watched every ms). Time in which the black window could be seen: 1.27.1 **377 ms** on the first open and
  62 ms on the next; 1.27.2 **0 ms** and **0 ms**. A page that never answers is given up after 5 s; the helper ends when its panel is gone.
- `tests/quickveil.test.js` (6): the order (invisible, frame off, placed, shape, painted, shown), what may cross to the helper, one helper instead of two.
- Chromium, the real page with a stand-in for the panel's events: the shape, then `ready`, with the disc whole on the screen at that moment; the same after Esc and
  a second press; the same press said four times opens one wheel. 240 names in 5 looks, none cut. `npm run check`: 944 passed.
- **Not in After Effects yet**: that CEP's own window behaves like that stand-in, and how long the first opening after a start takes.

## 1.27.1 - MOE Quick for people (2026-12-27)
- Mock and browser preview only. Chromium, the real page, Quick alone: 20 uses (point, click, pull, Esc, My pie, numbers, Arabic, a colour, Ctrl+Enter, last used,
  nothing found, refused, 1-8, the answer of a real run) x 5 looks x 2 themes = 200 of 200.
- The names on the wheel, 5 looks x 6 kinds of selection: 240, none cut, none on a keyframe (1.27.0 had one on the Timeline look).
- **Not in After Effects yet**: everything 1.25.0, 1.26 and 1.27.0 still wait for (below).

## 1.27.0 - MOE Quick by number (2026-12-26)
- Mock and browser preview only. New: `tests/quicknumbers.test.js` (13): the words, the table against the recording of After Effects 26.5.3, one undo step, refusals before
  a write, a missing parameter cleaned up, another language, keys, mirrored layers, expressions and locks, the search, and the pull in the five looks.
- Tool Check: 24 on the mock, a fault caught in each. The mock learned the recorded limits and match names of these parameters.
- Chromium, the real page: 5 looks x 2 themes, 8 slices pulled, Esc and release each time: no fault. The window's cut again, 60 pictures: nothing lost.
  Quick Home in 5 widths and themes: 0. Audits cut, size, overlay, repeat: 0. Undo group mismatches: 0. `npm run stress` is stable.
- Click audit: Diagnostics (48) and Settings (82) were clicked through; the full panel's Quick library page ran out of time, so the audit gave no error list.
- **Not in After Effects yet**: the parameter names of Fast Box Blur, Directional Blur and Mosaic (the Tool Check reads them), whether the mouse is heard past the edge of
  the round window while pulling, and everything 1.26 still waits for.

## 1.26.1 - MOE Quick's looks (2026-12-26)
- Mock and browser preview only. New: `tests/quicklooks.test.js` (14); `quickbare` and `plugins.scope` follow the disc.
- Chromium, the real page: 5 looks x 2 themes x 5 kinds of selection x 8 slices at three distances: nothing cut, touching or outside the disc, and the slice pointed at is
  the one that lights. The cut of the window against the drawing, pixel by pixel, at 100 % and 300 %: 60 pictures, nothing lost, no holes.
- Quick Home at 320 / 332 / 360 / 420 / 820 px in four themes, 30 states each: no cut name, no target under 24 px, typing kept on a redraw.
- Moving looks: about 61 frames a second in Chromium; the loop stops at rest and after the wheel closes.
- The window closes 1.5 s after its answer (3.2 s when something stopped it), also when the run begins a moment late: timed in Chromium.
- Click audit (browser preview + mock, Control style): 23 pages and 2329 clicks, no JavaScript error (the 404s are preview pictures the preview looks for in another folder). **Not finished**: animate,
  looks, zoom, expressions, shapes, backgrounds, quick and diagnostics ran out of time; this version changes none of them. `npm run stress` is stable.
- **Not in After Effects yet**: the round window over the timeline, how smooth it is there, and everything 1.25.0 still waits for.

## 1.25.0 - MOE Quick on its own (2026-12-26)
- Mock and browser preview only. New: `tests/quickreach.test.js` (what Quick may run, the gate, the search, the wheel, the ranking, the saved list);
  `quickbare`, `quickshape` and `plugins.scope` follow the new wheel. Search over 4,700 made-up effects and presets: 9 to 18 ms for each key.
- **Not in After Effects yet**: whether After Effects lists the other MOE plugins (`getExtensions`), the window's outline with the search open,
  the time to open with the saved list, and the real names of the commands.

## UXP test panel (2026-12-24)
- Mock only: Smart Null and the 21 tools pass through the UXP layer (`tests/uxp.test.js`). Not run in After Effects (Beta) yet.

## 1.24.11 for customers - published (2026-12-24)
- Both feeds read back from updates.moemotion.com: version, size and SHA-256 as built. No customer computer has been seen updating yet.
- `tools/test-installer.sh` in Wine from the released 1.23.1: 8 of 9. `/WAITAE` (the way 1.23.1 updates) passes. The one that failed: a `/LIVE` stopped by a held
  file gave every old file back but left 3 unused new ones. 1.23.1 never uses `/LIVE`; fixed in the installer after 1.24.11 was built.

## 1.24.11 - The live update leaves a proof (2026-12-24)
- **The live update worked on the owner's computer**: the copied result says `liveUpdate` 1.24.11, reached, 2026-12-24 14:44:15 UTC, nine minutes after the
  trial was pushed: the panel was replaced and loaded again as the new version by itself. (After Effects' own version at that moment is not in it.)
- **In After Effects 26.5.4x3** (MOE 1.24.11, 15:20 UTC): Split Text 0 px off, Text on Path 5 of 5 places (still, moving, circle), Line Bars 0 px off.
  All 21 tools have now passed in 26.5.4; the three fixed ones in 25.6.6 too.
- Before that: the owner's Settings page said 1.24.10 after closing and opening After Effects (the wait-for-close way).
- **In After Effects 25.6.6x4** (the owner's report, MOE 1.24.10, 14:32 UTC): Split Text 0 px off, Text on Path on the curve at 5 of 5 places (still, moving,
  circle), Line Bars 0 px off. With the earlier 18 (MOE 1.24.3, After Effects 26.5.4x3) all 21 have passed, **in two different versions**: these three
  failed in 26.5.4 and have not been checked there since their fixes. Ctrl+Z was measured for 1 of 21 only.
- Click audit (browser preview + mock, spread over 1.24.9 to 1.24.11): every page but two in full; **Shapes and Backgrounds stopped at the 2 h limit** after
  1400 and 800 clicks. No JavaScript error; the 404s are preview pictures the browser preview looks for in another folder (all of them are in the extension).
- `liveUpdate` in the Tool Check's result: mock + jsdom only.

## 1.24.10 - A trial that did not arrive (2026-12-24)
- **The live update is still not seen working on the owner's computer.** The owner said it updated to 1.24.10 (14:18 UTC), but the Tool Check started a
  minute later (14:19:09) was run by a panel still on **1.24.4**: that panel can only wait for After Effects to close.
- That report (After Effects 26.5.4x3): Split Text 2.5 px off and Text on Path 0 of 5 - the 1.24.4 code, before their fixes (1.24.7, 1.24.5).
  It says nothing about the fixed tools; Split Text, Text on Path and Line Bars are still to be checked with 1.24.7 or newer.
- The owner: 1.24.9 did not arrive. Not seen on the owner's computer; found here by running the 1.24.3, 1.24.6 and 1.24.8 updaters on the real trial address:
  one alone downloads and starts both installers; three at once into one folder spoiled each other's file (ENOENT).
- Read in the code of 1.24.3 to 1.24.7: with an update waiting they stop looking until After Effects closes.

## 1.24.9 - Live update (2026-12-24)
- **The real installer in Wine 9** (not Windows; `tools/test-installer.sh`, 1.24.8 to 1.24.9, 9 of 9): `/LIVE` with a program named AfterFX.exe
  open gives exactly the new files, stale ones removed (about 1.6 s in a separate run); a file held against writing gives exit 3 and the old copy byte for
  byte; let go after 1.5 s it installs; an older version changes nothing; `/WAITAE` leaves an open program alone and installs after a quick reopen.
- Mock + jsdom (`tests/liveupdate.test.js`): fallbacks, cover, one reload per version, the same page, quiet rules, a second panel following.
- **Not verified in After Effects or on Windows**: the whole live update - replacing files a CEP panel has loaded, and the reload.

## 1.24.8 - Updates are not missed (2026-12-24)
- **The real installer, run in Wine 9** (a Windows stand-in, not Windows; AfterFX.exe is a dummy program of that name). `/WAITAE` waiting,
  After Effects killed and opened again after 1 s, four phases of the wait: 1.24.7 installed 1 of 4 within 8 s; 1.24.8 installed 4 of 4
  (1.61 to 1.72 s after the close). It never installed while the program was running.
- Mock + jsdom: a panel with an update waiting downloads a newer one and starts its installer once; *Check now* with nothing newer
  keeps the waiting one.
- **Not verified on Windows**: the wait on the process handle with the real After Effects.

## 1.24.7 - Split words on the text (2026-12-24)
**In After Effects 26.5.4x3 with MOE 1.24.3 (the owner's Tool Check, 09:34 UTC): 19 of 21 passed.** Two failed:
- Split Text, 2.5 px off (it had passed at 0.7 px with another font). Fixed here.
- Text on Path, 0 of 5 places. That is the fault 1.24.5 fixes; this report was made with the version before it.
Line Bars passed there only because its check compared widths. The stronger check fails on the mock with the old code (every bar
at the text's origin), which follows from how a shape group's anchor works; it was not seen in After Effects. Fixed here.
Undo: After Effects brought everything back for Outline Draw; for the other 20 it ignored the press, so Undo was not measured.
**On the mock**: it now keeps space beside the first and last letter like a real font; the old code fails there, the new one is
exact for left, centre and right, one line and two, English and Arabic.
**Not verified in After Effects**: Split Text, Line Bars (its check changed) and Text on Path in 1.24.7.

## 1.24.6 - The keyframe slider (2026-12-24)
**Chromium and jsdom on the mock; not in After Effects.** Every page with a slider was looked at at 420 px dark, 340 px light and
700 px dark. In the real panel: dragging keeps the key under the hand (0.0 px off), a drag past the end stops at the maximum, Esc
gives the number back, double-click resets, a click on the line and typing work.
`npm run check`: 885 pass. `audit-size`, `audit-cut`, `audit-repeat`, `audit-overlay`: 0 findings. `npm run stress`: stable.
`audit-ui` (clicks every control) finished on Entry, Text, the Counter, Looks, Styles, MoGraph and Quick, and did the first 100
controls of Motion and of Backgrounds: no control failed. Two notes belong to the browser preview, not the panel: some preview
files answer 404 there, and headless Chromium refuses the clipboard. The full run over all 35 views was **not** finished (too slow here).
The browser preview used to say it had last seen 1.24.4, so *What's new* covered the pages during audits; it now reads the
panel's own version, and the audits above were run again after that.
**Not verified**: the feel inside After Effects' own panel (CEP) on Windows.

## The licence with Polar (2026-12-24)
**Node only, against a stand-in for Polar** that answers as Polar's published source does; not Polar itself, nothing deployed. The real
panel code over HTTP through the real address and adapter: two computers, the third refused, Remove, a revoked key, the same computer
twice, another plugin's key, and faults (401, 422, 429, 5xx, a wrong organisation id) that must not end a licence.
**Not verified**: Polar's sandbox, a real purchase and refund, Vercel, Windows.

## 1.24.5 - Text on Path (2026-12-24)
**In After Effects** (the owner's Tool Check with 1.24.3, After Effects 26.5.4x3, Windows): 20 passed, Text on Path failed, and the
report says why. The letters were seen only in x 320-640, y 720-1080: before the start of the arc, running out of the frame.
With the same text centred they were on the arc at 4 of 5 places, too far along by exactly the margin MOE had written; right
alignment gave the same numbers. So a "left" paragraph ends at the First Margin (it reads right-to-left), and a centred one sits in
the middle of the path plus the First Margin.
**On the mock**, which now lays text on a path that way: the old tool fails with the report's own message and the same pattern in
every state; the new one passes in English and Arabic, still and travelling, and Restore gives the paragraph back. 880 tests pass.
**Not in After Effects yet**: the fix, a travel, a circle, Arabic, and a path you drew yourself.
Undo: After Effects ignored the script's Ctrl+Z for 20 of the 21 tools, so Undo is still not measured for them.

## The licence, switched off (2026-12-23)
**Node, jsdom and Chromium on the mock; nothing in After Effects or on Windows.** The real panel code against the real server handler with
real Ed25519 signatures and a store made for the test: trial and its end, a clock set back, three computers on one key,
Remove, no internet, renewal, refund, a store that is down, edited and copied passes. The window was looked at in seven
states. **Not verified**: reading MachineGuid on Windows, CEP's own Node.js, a real store, a deployed server.

## 1.24.4 - check only the tool that failed (2026-12-24)
On the mock and in Chromium, **not in After Effects**: 879 tests pass; the first button ran Text on Path alone and kept the 20 other
results, looked at in the panel. Whether Text on Path passes in After Effects is still open: the 1.24.3 result was not read yet.

## 1.24.2 in After Effects: the second Tool Check (2026-12-23)
**In After Effects** (the owner's report MOE-AVJND5: MOE Animate 1.24.2, After Effects 26.5.4x3, Windows): **20 passed, 1 failed.**
- Highlight Word and Word Rotator, fixed in 1.24.1, run and are right. Text Title, Karaoke, Gradient Text and Text Lens pass: their
  first failure was the check's colour reader.
- The reader: through a comp it reads white with alpha 0.34 to 0.37 on the words and 0 beside them; on the text layer itself, 0
  everywhere. `sampleImage` on a text layer reads as empty: proven.
- **Text on Path fails**: After Effects takes the path, but there is no letter at any of the 5 places. Cause not known yet;
  1.24.3 measures it.

## 1.24.2 - trial versions install by themselves (2026-12-23)
Tested on the mock and in jsdom (`tests/trial.test.js`, `tests/updater.test.js`): a trial copy joins, downloads and starts the
installer with no press and once only; a released copy never reads the trial address and still asks. **Not yet seen on Windows.**
The same test found that the full panel's page threw while an update was waiting. Reproduced on the released 1.23.1 source
(jsdom): the full panel draws no offer, MOE Animate does. Fixed and tested here.

## 1.24.1 - after the first Tool Check in After Effects (2026-12-23)
**In After Effects** (the owner's report MOE-GMMXUD: MOE Animate 1.24.0, After Effects 26.5.4x3, Windows): 14 passed, 7 failed.
- Passed: Split Text (0.7 px off), Kashida, Caption Box, Outline Draw, and the ten that are not in the list of failures (Fit to
  Frame, Echo Stack, Line Bars, Case & Clean, Release Null, Follow Position, Keys to Playhead, Space Keys Evenly, Offset Keys,
  Random Timing; the pasted text was cut before their own lines).
- Failed because of the tool: Highlight Word (a hidden property), Word Rotator (`value[2]` on a 2D text). Both never ran.
- Failed because of the CHECK, very likely: Text Title, Text on Path, Karaoke, Gradient Text, Text Lens. All five, and only
  they, were judged by `sampleImage()` on the text layer. **They are not proven either way.**
- The report reached the owner's inbox from the panel, so *Send the result* works from After Effects.

**On the mock** (rehearsal): made as strict as the report, the old code gives the same seven messages, word for word; the new code
passes 21 of 21. 865 tests pass. **1.24.1 has not run in After Effects yet**: the colour reader through a temporary comp is new.

## 1.24.0 - trial copy for the owner (2026-12-23)
- Installers of MOE Motion and MOE Animate built from this commit; mock, lint and contrast green. **Not yet run in After Effects.**
- Asked of the owner: *Check the 21 new tools*, then *Send the result* (this also proves that Send opens an email from inside
  After Effects). The address itself works: an email written by the panel's own code arrived on 2026-12-23.

## Unreleased - Send the problem
Mock and Chromium only; **not After Effects, and no email program was opened**.
- `tests/sendproblem.test.js` (6 tests): what is covered, which failures count, the email's address, subject and text read back
  from both links, the 1,900-character limit (a long check, Arabic, emoji), the whole report on the clipboard.
- Clicked through at 760 (dark) and 380 px (light) with a stand-in for CEP's open call: card -> sheet -> a refused open (the note
  stays) -> Send -> *One step left* -> Open in Gmail -> Done; a long check result is copied.
- audit-overlay 22 surfaces, 0 see-through (the card and the sheet are in it); audit-cut 80 screens, 0; audit-size 66, 0;
  audit-repeat 0; stress 20 / 20.
- Unverified: CEP opening the email from inside After Effects, what each email program does with the link, a real report.

## Unreleased - One style

- Mock: 856 pass, ES3 and contrast clean. Fewer tests than before because those of Bento, Glass and MOE went with them; what
  they guaranteed for everyone (every button resolves, families stay together, every page reachable) is tested on Control.
- Chromium on the mock: 38 screens before / after are the same apart from the banners, the sidebar and the removed Settings
  rows; 80 screens with 0 cut names, 66 with 0 text under 10 px and 0 small targets, 18 floating surfaces with 0 see-through,
  0 repeated jobs; stress 20/20 clicks on 7 pages; `audit-undo` 0 mismatches.
- `audit-ui` (clicks every button) was found to have stopped working on Control and was fixed. Clicked through since: Motion,
  Entry, Text, Templates, Looks, Styles, Deliver, On This Layer, Settings, Select. No panel error; the one refusal (Space Keys
  Evenly on keys that are already even) says why. The dev server's missing preview pictures (404) are not a panel error. Not
  clicked through: MoGraph, Backgrounds, Counter, Brand, Expressions, Reveals, Shapes and the smaller pages.
- **Not run in After Effects.** Nothing in the host changed.

## Unreleased - Unify

- Mock: 885 pass (`tests/unify.test.js`, and two in `tests/look.instruments.test.js`: a number set on a slider is read back
  from the style's effect and from the glass layer's own controls).
- Looked at in Chromium: Text, Reveals, Templates, Styles, Looks, Backgrounds, Expressions, Shapes, Settings at 340 / 420 px.
- **Not run in After Effects yet**: the new numbers on `glass.thick`, `glass.apply` and `design.style`.

## Unreleased - Check the 21 new tools

- Mock only: all 21 checks pass, and a fault put into each of the 21 tools is caught (`tests/toolcheck.test.js`, 7 tests).
  The mock's text pixels are a model, so the colour and position reads prove the check's logic, not After Effects.
- The card was looked at in Chromium at 420 and 900 px on the mock.
- **Not run in After Effects yet.** Its report is what will say whether the 21 tools work there.

## 1.23.1 (2026-12-22) — Choose the plugins of every release

- Mock: 870 pass. New: who a changed file reaches; a release leaves the other plugins' file, SHA-256, words and date
  untouched; the panel offers only the product that was released.
- 1.23.1 published for MOE Animate and MOE Motion only; the live feeds read back with the right version and SHA-256, MOE
  Look's answers 404.
- **On Windows with After Effects (the owner, 2026-12-22):** the 1.23.1 update arrived in MOE Animate and installed. Reported
  by the owner in chat; not confirmed separately: that MOE Look stayed at 1.23.0, two products updating together, and
  *Later*. This says nothing about the tools: the features of 1.14-1.23 still wait for their After Effects tests.

## 1.23.0 (2026-12-22) — Updates reach everyone

- Mock: 867 pass, ES3 and contrast clean. `tests/updater.test.js` has 7 new tests: every product against its own feed,
  one press for all, one bad file starts nothing, *Later*, one panel at a time, the server's build and its checks.
- **The real installers, on Wine 9 (not Windows)** with a stand-in AfterFX.exe: 1.22.0 of Animate and Look installed, the
  1.23.0 installers started with /WAITAE. While AfterFX ran nothing changed and a second copy left at once; 5 s after it
  closed both were 1.23.0, the shared settings untouched. A newer installed version is left alone.
- Preview: the offer, the download, *Ready* and Settings looked at in MOE Animate; the offer in the full panel.
- The server: 1.23.0 built on Vercel as a preview, all six SHA-256 matched there, its feed read back; updates.moemotion.com
  answers with the empty page and 404 for the feeds.
- Not run yet: on Windows with After Effects, and an update from the live server. The first real one needs 1.23.0
  installed by hand, then a later release approved.
- The 1.22.0 Self-Test has not been run in After Effects (a message that said so was sent by mistake).

## 1.22.0 (2026-12-22) — Tools that know what they were given

- Mock: `npm run check` 860 pass, ES3 and contrast clean. `tests/edgecases.test.js` is new (16 tests).
- Mock, one odd layer among three good ones (327 buttons that work on the good ones): with your expression 55 → 6 do not
  run normally; with a camera 16 → 0.
- Changed on purpose: three older tests expected the whole run to be refused because of one layer with an expression.
- Panel: cut names 0, sizes 0, repeats 0, arrange 0, see-through overlays 0; `npm run stress` stable. 299 tiles: no write without an undo group.
- Self-Test has three new checks (Mask Path loop, On top, Slide In under a null). They pass on the mock.
- After Effects: not run yet. Run Diagnostics › Self-Test, then by hand: a wiggle on top of your own expression, and
  Offset Keys on a mask with Mask Feather points.

## 1.21.1 (2026-12-22) — Paste Ease on a Mask Path

- Mock: `tests/motion.control.test.js` has 2 new tests.
  - Paste Ease on Mask Path keys with the clip from the owner's screenshot (0.12, 0, 0.08, 1): influence 12 % /
    92 %, speed 0, Restore complete.
  - An overshoot curve lands as influence and the result says "influence only"; Ease Curve takes the same road.
  - The graph reads a path's ease from its influence.
- After Effects: not run yet. To check: Copy ease from Position keys, then Paste ease on Mask Path keys; the Graph
  Editor shows the influence, and Ctrl+Z puts the old ease back.

## 1.21.0 (2026-12-21) — MOE Sign

- Mock: `tests/counter.test.js` has 2 new tests (9 in total). 842 pass.
  - The expression, run with a TextStyle stand-in, gives the preview's exact text, with MOE Sign on the sign
    character only.
  - The menu sets the weight (clamped); without a menu, the weight chosen at Apply is used.
  - $ and "The layer's font" keep the plain expression.
  - On the mock: the menu is written with five items and the chosen value; Restore is complete; a missing font and
    After Effects 24.6 are refused before writing.
- The fonts: built by `tools/build-sign-fonts.py`. The five weights were checked by eye next to Liberation Sans
  digits, then up close:
  - the stroke widths are equal for both signs;
  - no gap closes;
  - small curls at the dirham's bar ends come from its source design.
- Audits: cut 0, size 0, repeat 0.
- After Effects: not run yet. To check in After Effects (docs/features/SIGN_FONT.md):
  - the fonts appear after the install;
  - the sign shows in MOE Sign while the digits stay in the client's font;
  - the Character panel changes the digits only, and the MOE Sign menu changes the sign only;
  - a render.

  The open question is the order `setText` then `setFont(..., k, 1)`.

## 1.20.0 (2026-12-20) — Key timing tools

- Mock: `tests/keytiming.test.js` (6, new). 840 pass.
  - The pure plan (`keyPlan.js`): frame snapping, kept spacing / value / ease / tangents, every refusal, the input never
    changed, and one seed giving the same scatter in any selection order.
  - On the mock:
    - one undo step named after the tool;
    - values travel with their keys;
    - a refused offset writes nothing;
    - Restore is exact;
    - Random Timing twice with one seed gives the same start times.
  - Updated: control (12 key jobs), selectmods (Offset Keys' Shift / Alt), fewer (79 Quick actions).
- Audits: cut 0, size 0, repeat 0, arrange 0, undo 0 writes without a group.
- After Effects: not run yet. `keys.rebuild` is the op Retime and Restore already use. It now takes the tool's own
  undo name, and After Effects must confirm Edit › Undo shows it. Note: as in After Effects, rebuilt keys are no
  longer selected after a tool or a Restore.

## 1.19.2 (2026-12-20) — Key jobs

- Mock: `tests/control.test.js` checks the 8 key jobs; each is a registered action in Keyframes & Loops, so it is one
  tool in two styles. `tests/findfast.test.js` checks that Clone Keys is named Clone, and that Copy / Paste motion
  share no icon with Copy / Paste ease or with each other. 834 pass.
- Audits: cut 0, size 0, repeat 0, arrange 0.
- After Effects: nothing new to check in After Effects; the tools are unchanged, only their buttons.

## 1.19.1 (2026-12-20) — The selection after coming back to the panel

- Mock + jsdom: `tests/comeback.test.js` (new) runs the real shell on the mock.
  - One layer selected and read; then, away from the panel, the Type tool active and three layers selected.
  - A quiet read keeps one layer: that is the owner's bug, reproduced.
  - A press back in the panel reads three layers. This test fails on the 1.19.0 shell at exactly that step.
  - A forced read is not swallowed by a quiet read already in flight.
- After Effects: not run yet. To check in After Effects: select one layer, then select more in the timeline (also
  with the Type tool active), click anywhere in the panel. The page should show the many-layer options at once.
  Whether CEP sends the press and the window focus on that first click is what After Effects has to confirm.

## 1.19.0 (2026-12-20) — Kashida: where it stretches

- Mock: `tests/texttools.test.js` has 2 new tests (10 in total) and a longer mock test.
  - The pure plan: Right / Middle / Left / Every join × Every / First / Last word on known words, the first word
    that can stretch, and an unknown value falling back to the default.
  - Expression = reference: the Source Text expression for each of the 12 combinations is run on 4 texts × 3
    amounts and compared with `kashida.stretch`; each expression is ASCII.
  - The tool: the new params and defaults; the card names the place; on the mock the expression carries the chosen
    place and words.
- After Effects: not run yet. The expression only adds string arguments and array `slice`, which After Effects'
  JavaScript expression engine has; this still has to be confirmed in After Effects.

## 1.18.0 (2026-12-16) — Release Null + Follow Position

- Mock: `tests/smartnull.test.js` has 5 new tests (11 in total).
  - Release, plan: nested nulls go to the nearest kept ancestor. Refused when a child is locked or the null is
    animated. Kept when an expression uses it or it is not a null.
  - Release, on the mock: Parent to Null, then Release. Every parent comes back, and the null and its "Null N" solid
    are gone. An animated null changes nothing.
  - Follow, expression: SRC is evaluated with stub layers and compared with `followPlan.at`.
    - Combinations: 3 axes × 2 lags × 2 amounts × with / without a parent × 2D / 3D × 4 times.
  - Follow, on the mock: one plan with the slider and the linked expression. Re-apply replaces it. Restore is exact.
    The user's own expression is never replaced.
- Audits: repeat 0, size 0, cut 0, undo 0 writes without a group (0 mismatches), stress stable.
- After Effects: not run yet. The real After Effects still has to confirm:
  - `Layer.parent` compensation on release;
  - `toWorld` / `fromWorld` with a time argument inside the Follow expression;
  - `dimensionsSeparated` read through `props.values`.

## 1.17.0 (2026-12-16) — Motion first + Smart Null

- Mock: `tests/smartnull.test.js` (6):
  - the seven hard cases on the pure plan;
  - a rig on the mock: roots only, the shared parent, a unique name, order, the null selected, and an exact restore;
  - a 3D null at the mean of the anchors;
  - the host refuses a cycle.
- Tests updated for the new tab order: `control.full`, `edition`, `selectmods`.
- The mock records parenting but does not draw. That nothing jumps rests on After Effects' documented `Layer.parent`
  compensation.
- Audits: repeat 0, size 0, cut 0, undo 0 writes without a group (0 mismatches), stress stable.
- After Effects: not run yet.

## 1.16.1 (2026-12-14) — plugin installers

- Windows (the owner): the MOE Animate 1.16.0 installer stopped at "the check after copying failed".
  - Cause: the read-back looked for `index.html`, which plugin builds do not ship.
  - Fixed and tested in `tests/edition.test.js`, which fails on the old code.
- The rebuilt installers are checked here by unpacking them. Each plugin's page and its manifest version are inside.
- Not yet run on Windows.

## 1.16.0 (2026-12-14) — Text tab v2 + 10 tools (branch editions/panels)

- Mock: `npm run check` all pass. New: `tests/texttools2.test.js` (9):
  - the Rotator expressions equal the reference at every 0.07 s for 6 s;
  - the Lens selector expression equals the Gaussian for 3 lens places × 10 letters;
  - the case and fit maths;
  - each tool on the mock, with Restore.
- The mock gained Create Shapes from Text, an Expression Selector, and paint / operators at a shape layer's root (as in
  After Effects).
- Audits: cut names 0; size 0 after the Glass Select label swatches went from 22 to 24 px (the click probe found 22 px at 420 wide).
- After Effects: not run yet. To check there:
  - the Expression Selector Amount match name;
  - Create Shapes from Text by its menu name;
  - `parent.sourceRectAtTime` in a shape expression;
  - the timeline bar inside CEP.

## 1.15.0 (2026-12-14) — Text tools (branch editions/panels)

- Mock: `npm run check` all pass. New: `tests/texttools.test.js` (8):
  - Split by lines and words (names, selection, the original hidden, Restore);
  - Kashida rules, and its expression = the reference for 4 texts × 5 amounts;
  - the Kashida slider keys and Restore, and Latin text refused;
  - path shapes (length, centring, travel keys, right-to-left from the end);
  - the MOE Path mask and Path Options › Path, margin keys, Restore, and a missing mask refused;
  - the Highlight animator by Index with its colour and keys.
- The mock gained Path Options (Path refuses an index with no mask behind it) and a Range Selector's Index Start / End.
- Audits: cut 0, size 0, repeat 0, undo 0 writes without a group, stress stable. A probe of the new option blocks at 320, 420 and 700 px: no text under 10 px, nothing cut, no overflow.
- After Effects: not run yet. To check there:
  - Path Options › Path set to a mask index by script;
  - Index Start / End;
  - the tatweel in the fonts you use;
  - Split by lines on centred and Arabic text.

## 1.14.1 (2026-12-13) — focus gate (branch editions/panels)

- Mock / Node: `npm run check` all pass.
  - New: `tests/focusgate.test.js`. An `AWAY` refusal runs no script; `hold()` lets a job through until released; the
    timer, the hover read, the retry and the shell gate ask the focus; only the allowed files call `.focus()`; the page
    readers wait quietly on `AWAY`.
  - `tests/ctxshare.test.js` is rewritten: the panel reads only with the focus, and there is no background reader.
- Stress: stable (no swaps under the mouse, every click registered).
- After Effects: **not verified yet**. It needs the owner's check that a text, layer-name and expression edit no
  longer stops After Effects with the plugins open.

## 1.14.0 (2026-12-10) — Titles, Typewriter v2 (branch editions/panels)

- Mock: `npm run check` all pass.
  - New: `tests/titles.test.js` and `tests/typewriter.test.js`.
  - The ease fit stays within 0.06 of the presets' power curve.
  - All 11 titles go hidden → at rest → hidden in `frameAt`.
  - Arabic switches to words.
  - Text Title on the mock: animators, Amount keys, values read back, Restore.
  - Typewriter: the expression equals the reference for 6 options × 5 texts × 5 progress values × 5 times; its slider keys; Restore.
- The `.ffx` files were read with a RIFX reader (chunk tree, display names, values, expressions). The reading is described in `docs/features/TEXT_TITLES.md`.
- Audits: cut 0, size 0, repeat 0, stress stable, undo 0 mismatches and 0 writes without a group. A probe of the new Titles and Typewriter blocks at 320, 420 and 700 px: no text under 10 px, nothing cut, no overflow.
- After Effects: not run yet. To verify there:
  - keys on Advanced › Amount;
  - a Fill Color animator value of 4 numbers;
  - the Typewriter expression;
  - a Wiggly Selector next to a Range Selector.

## 1.13.2 (2026-12-10) — Text · Numbers, phrases per unit (branch editions/panels)

- Mock: `npm run check` all pass.
  - The phrase per unit (`samples.sampleFor`: 1 / 2 / 3 lines, Arabic too).
  - The switch marks the page it is on.
  - The Counter maps to the Text tab, and the Count card is gone.
- Audits: cut 0 (214 screens), size 0 (200), repeat 0, stress stable.
- UI (browser): both pages at 360 px are in step: the same head, tabs, switch and sticky bar. Text cards show
  multi-line phrases inside their frame. 0 page errors.
- After Effects: nothing here writes to After Effects (previews and page layout only).

## 1.13.1 (2026-12-10) — Trim move previews under the mouse (branch editions/panels)

- UI (browser probe, pixels compared): with the mouse away, the Loop cell's preview and the Trim stage stay still. With
  the mouse on the cell, the cell plays and the stage stays still. With the mouse on the stage, the stage plays. No
  other page puts a canvas in a strip cell, so nothing else changed. 0 page errors.

## 1.13.0 (2026-12-10) — Wiggle · Trim Paths · Delay on the Motion tab (branch editions/panels)

- Mock: `npm run check` all pass. `tests/motion.blocks.test.js` (6) checks:
  - every Wiggle target × Detail × One way gives a valid preset whose numbers are its own sliders, with 2 or 4 values;
  - the new expressions' code (Along on its rail, One Way with `Math.abs`, Detail with four arguments, Blinker
    Duty's rule);
  - every Trim move × other end × one by one is valid and inside 0–100 %, and Loop turns a whole number of times;
  - a real host-code run: Loop keys Offset 0 → 720, One by one sets Trim Multiple Shapes to 2, Stagger starts the
    second layer 0.2 s later, Restore removes the trim;
  - the Delay args per mode, and the stage's followers from `delay.simulate`;
  - the Mix order Trim → Wiggle → Delay.
- UI (browser): the three blocks at 320 / 420 / 700 px with shape layers selected: no text under 10 px, no target
  under 24 px, no cut text, no sideways overflow, 0 page errors (a probe; the standard audits only see the preview's
  keyframe selection).
- After Effects: NOT run yet. Not yet confirmed there:
  - Trim Multiple Shapes (`ADBE Vector Trim Type`);
  - four-argument `wiggle()` in the new presets;
  - the Mix with all three on.

## 1.12.0 (2026-12-09) — plugin scope + MOE Quick on its own (branch editions/panels)

- Mock: `npm run check` 775 / 775 pass.
  - `tests/plugins.scope.test.js` (10):
    - every tool in one plugin;
    - every plugin pie ref resolves to its own tool;
    - Quick's After Effects commands are all names the catalogue asks for, with valid shortcuts and eight distinct
      per selection;
    - library pages, Control pages and Search inside each plugin carry no other plugin's tool or page;
    - Settings, About and History per plugin;
    - Quick Home's stage, slot card, My pie, key caps and Tap dial;
    - the Quick manifest.
  - `tests/edition.test.js`: each installer keeps only its own pages and previews.
- UI (browser, dev preview):
  - every plugin probed (Settings sections, Search, pie, About, Diagnostics), 0 page errors;
  - Quick Home at 340 px for Keys / Layers / Nothing, and the in-panel pie, judged on screenshots;
  - the built web preview opens each plugin by its link (#p-animate … #p-quick), 0 errors.
  - audits: cut names 0 (214 screens, every plugin tab incl. Quick Home); sizes 0 (full panel, 200 screens); repeat 0;
    `npm run stress` stable.
- After Effects: NOT run yet. Not yet confirmed there:
  - that each After Effects command name is found by `findMenuCommandId` (a name it does not know is refused with
    its name, never guessed);
  - the MOE Quick Home panel and the shortcut held by it when installed alone.

## 1.11.1 (2026-12-09) — background reads stay out of text editing (branch editions/panels)

- Mock: `npm run check` 761 / 761 pass — `tests/ctxshare.test.js` (4): a quiet `context.get` with the Horizontal or
  Vertical Type tool answers `{ typing }` and reads neither `selectedLayers` nor `selectedProperties` (a spy on the comp;
  it fails on 1.11.0); a tool run still reads everything; `ctxShare.tick` decides who reads / picks up and the waits;
  one reader holds the claim, the others pick up its published context once, the claim lapses after 8 s.
- UI (browser, dev preview): with the mock's tool set to Type, the selection changed and was NOT read for 9 s (2 typing
  answers); back to the Selection tool, the new selection arrived; 0 page errors. `npm run stress` stable in Bento.
- After Effects: NOT run yet — whether the owner's symptoms are gone (a word selected inside a sentence stays
  selected, a font change takes, typing works with every plugin open) is the side-chat test.

## 1.11.0 (2026-12-08) — Looks and Styles as Instruments (branch editions/panels)

- Mock: `npm run check` 756 / 756 pass — every look × tint × part and every style × amount validates against
  glass.thick / glass.apply / design.style; the look's numbers equal the tools' own values; Apply ran design.style
  (one `MOE Style • Soft Shadow`, restored away) and Flat glass with Shadow off (no shadow layer) on the real host code.
- UI (browser): audits cut / size / repeat / overlay 0, stress stable; a probe dragged the Styles card (Amount 1.4,
  the values next to the hand, Esc puts it back) and re-checked the MoGraph bubbles (Columns, the falloff ring) and the
  Clones header live.
- After Effects: NOT run yet.

## 1.10.0 (2026-12-08) — the MoGraph Instrument (branch editions/panels)

- Mock: `npm run check` 750 / 750 pass — every layout × Arrange / Clone × build × morph and every effector variant ×
  override (Invert, Box falloff, Size, Spring, Scale) validates against the tools' schemas; the page's own args run
  through the real host code (a grid with row offset, build and morph; then an inverted box effector with a spring:
  Invert 1, Falloff 3, Size 260, Spring 100 read back; each restores on its own); every section tile stays reachable.
- UI (browser, dev preview): audits cut / size / repeat / overlay 0, `npm run stress` stable; a probe drove every
  control (Columns, Spacing corner, Esc, the Clones matrix, the ring rim and its centre, Alt-click Morph + its scrub,
  the falloff ring, the null — which stores nothing — and Invert) and read the stored values back; Clone / Effect / More
  at 320 and 720 px: no cut names, no new target under 24 px.
- After Effects: NOT run yet (no computer is attached to this session) — the side-chat prompt lists the checks.

## 1.9.2 (2026-12-08) — Backgrounds as an Instrument (branch editions/panels)

- Mock: `npm run check` 741 / 741 pass — the angle dial is on the stage and reads the angle the tool draws
  (gradientPoints); the motions stand beside the stage; a linear drift shows Loop · Movement · Angle · Spread · Grain and
  no Colours dial; a flat colour has no angle / loop / spread / second colour and its motions are disabled; Glass keeps
  its v0.68 composer.
- UI (browser, dev preview): audits cut / size / repeat / overlay 0; `npm run stress` stable in Bento; a Control probe:
  motion / style / palette clicks 10 / 10 each, no node swapped under a resting mouse, the angle drag commits.
- After Effects: NOT run yet.

## 1.9.1 (2026-12-07) — the Counter as an Instrument (branch editions/panels)

- Mock: `npm run check` 740 / 740 pass — the digits switch and the sign's side arrows are on the stage (the riyal: only the
  left arrow, fixed; the dollar: its right-edge arrow writes `currencyAt: after`); From → To and Settle on its caption; the
  signs beside the stage; the Style, dials, Feel and format as tested keys.
- After Effects: NOT run yet.

## 1.9.0 (2026-12-07) — Entry as an Instrument (branch editions/panels)

- Mock: `npm run check` 740 / 740 pass — the In / Out switch and a slide's four arrows are on the stage, + Fade /
  Overshoot on its caption; one deck of dials holding only what the choice uses (5 for a slide in + out; no Distance /
  Hold / arrows for a fade in); Random clicked again reshuffles; the runs are the same Quick Animate args as 1.8.
- After Effects: NOT run yet (the page writes the same runs as 1.7–1.8; nothing new reaches the host).

## 1.8.0 (2026-12-07) — Entry modules, true currency signs (branch editions/panels)

- Mock: `npm run check` 740 / 740 pass — the riyal / dirham are always left with a space and held left-to-right, never
  letters; Arabic Short words; the expression still equals the preview on every option; modules and strips render in the
  decided order; one big Counter button on the Text page, no Counter tab.
- After Effects: NOT run yet — to check there: the sign with a font that has it, the left position in an RTL paragraph
  (LRE / PDF), ألف in Arabic text.

## 1.7.0 (2026-12-07) — Entry re-ordered (branch editions/panels)

- Mock: `npm run check` 738 / 738 pass — the page reads Move → Feel → Timing → Finish → Cascade; Delay and Done are gone;
  runs start at the playhead; In + Out's exit holds each layer duration + hold.
- After Effects: NOT run yet.

## 1.6.0 (2026-12-07) — Number Counter v2 (branch editions/panels)

- Mock: `npm run check` 738 / 738 pass — the Source Text expression and the panel's format() agree on 19 option sets ×
  13 values; old counters write the same text; the new signs are written as U+20C1 / U+20C3 (ASCII escapes in the
  expression); Settle writes 3 keys; the card warns about the font; the composer's settings are valid tool args.
- Web preview: the Counter in MOE Animate (narrow) and the full panel (wide), no page errors.
- After Effects: NOT run yet (fonts with the new signs to be checked there).

## 1.5.0 (2026-12-07) — shaped controls; Styles and Looks apart (branch editions/panels)

- Mock: `npm run check` 731 / 731 pass — knob / bar are scrub surfaces with the value as their fill and clamp typed
  values; the d-pad marks one side and points inward; each drawn chip is the maths (rankOf, startOffsets, the ease);
  the Entry composer uses each shape for its job; Styles and Looks are separate pages with valid squares.
- Web preview: MOE Animate › Entry (narrow) and the main Control home (wide) with no page errors.
- After Effects: NOT run yet.

## 1.4.0 (2026-12-07) — the main plugin in the Control style (branch editions/panels)

- Mock: `npm run check` 725 / 725 pass — Control is the default; its home draws the plugins' tabs and remembers the
  last one; a non-tab page keeps its crumb; Ctrl+1…8 / Enter wiring; backgrounds start on Drift and the Apply bar reads
  the same start.
- Web preview: the full panel in Control at 420 and 760 px (Entry, Motion, Backgrounds, Look) with no page errors.
- After Effects: NOT run yet.

## 1.3.0 (2026-12-07) — Entry composer, Motion merged into Animate (branch editions/panels)

- Mock: `npm run check` 722 / 722 pass — the cascade maths (every order a permutation, the same total whatever the
  spread, seeded random); Quick Animate writes each layer's keys at the plan's start on the frame grid; every Entry
  setting is a valid Quick Animate run; In + Out holds each layer the same time; the stage's offsets are the tool's.
- Web preview: Animate (Entry, Motion), Design (Backgrounds) with no page errors.
- After Effects: NOT run yet.

## 1.2.0 (2026-12-07) — one installer per plugin, Control style (branch editions/panels)

- Mock: `npm run check` 713 / 713 pass — every plugin tab is a Control page or a full-panel page; each plugin's
  bundle / global / installer is its own; two plugins load in ONE ExtendScript engine beside a `MOE` global and both
  answer; the installer keeps the shared data unless asked and removes MOE Panels 1.1; no shortcut without MOE Quick.
- Web preview: the five panel plugins rendered in the Control style with no page errors.
- After Effects: NOT run yet.

## 1.1.2 (2026-12-06) — one look for the panels (branch editions/panels)

- Mock: `npm run check` 709 / 709 pass (the groups tab renders MOE's groups in order without the Motion Control; no
  style choice in a panel). `audit-cut`: 208 screens, 0 cut names (every panel page at 320 px added).
- Web preview: Animate, Design, Look, MoGraph panels rendered with no page errors.
- After Effects: NOT run yet.

## 1.1.1 (2026-12-06) — MOE Panels with MOE's identity (branch editions/panels)

- Mock: `npm run check` 707 / 707 pass; `check-contrast` 156 / 156 (4 themes × 9 accents, MOE Violet + MOE Black new);
  the Tomato → MOE Violet move is tested (`tests/settings.identity.test.js`).
- Web preview: the four panels, the full panel (MOE Black and Auto) and Animate in the light theme rendered with no
  page errors.
- After Effects: NOT run yet — panel icons, Alexandria in CEP and the panels themselves still need the owner's test.

## 1.0.2 (2026-12-02)
- Hand retest of 1.0.1 in After Effects 26.5.3x9 (`docs/handoff/reports/RETEST_1.0.md`): Tile Test 352 pass · 0 fail ·
  100 undo not measured (checked by hand on 4 runs, one Ctrl+Z each); Self-Test 27 / 30, the 3 failures fixed and
  re-run green in After Effects (text, textArabic, exploder).
- After that, review fixes (MOE Quick close, Brand Font direction, hidden animator settings, window ownership) and two
  new Self-Test checks — **mock only** (`npm run check`). The full Tile Test and Self-Test must run once more in After
  Effects on 1.0.2.

## 1.0.1 (2026-11-20)
- The one tile that failed in the full Tile Test, `layout/cloneSun`, is removed at the owner's request (saved refs
  migrate to `layout/cloneGrid`). Mock only.

## 1.0.0 (2026-11-20) — what changed since the full Tile Test below, and where it ran
- The fixes below are in 1.0.0, plus three from the review of those branches (undo counting, honest Restore,
  Self-Test cleanup) — **mock only** (`npm run check`: 677 / 677).
- **Quick Apply (the pie's search) and MOE Quick (the window over After Effects) are NOT verified in After Effects.**
  Mock tests only (`tests/quickapply.test.js`, the pie tests in `tests/workflow.test.js`) and the UI audits in the
  web preview. To verify by hand: `docs/handoff/AE_RETEST_1.0.md`.
- After the review fix, the Tile Test now counts every Undo press; the 352 below was counted with the old rule (a
  refused press retried for free), so its "one Ctrl+Z" numbers must be read again on 1.0.

## Full Tile Test in After Effects 26.5.3 after the manual-test session (v0.99.5 + the fixes on `manual-test/0…11`)

**352 pass · 1 fail · 0 skip · 220 undo not measured · 1765 s**, all 353 tiles, run through the Claude Test Bridge
on the owner's PC (After Effects 26.5.3x9, Windows 11). The previous full run was **222 pass · 126 fail · 5 skip**.

**Read the 352 for what it is: every tile RUNS without an error. It is not proof that the one-Ctrl+Z rule holds.**
220 of the 353 tiles could not have their undo measured at all, because After Effects intermittently ignores
Edit › Undo run from a script (measured: the command is found by its own menu text, executed, and nothing changes —
four times inside one host call and four times in four separate calls). Before that was understood, the runner
counted those as presses and reported the TOOL as leaving things behind; that is where most of the old 126 came
from. The one-undo rule was checked **by hand** instead, tile by tile, in the group reports —
`docs/handoff/reports/MANUAL_01…11`.

What really was broken, and is fixed with a test that fails on the old code:

| Found | Where |
|---|---|
| `setPropertyParameters` loses an effect's MOE name on 26.5.3 — the whole Cloner / Grid / Effector family could not run | `MANUAL_07` |
| CC Glass `Roughness` is 0–0.5, not 0–100 — every Thick Glass look died at step 9 of 12 | `MANUAL_09` |
| Align & Distribute cleared the selection, so its own next step was dead | `MANUAL_01` |
| Slide In / Out left a solid in the project on every run | `MANUAL_02` |
| The Tile Test's undo check blamed tools for an Undo After Effects never performed | `MANUAL_08` |
| The Retune strip offered numbers that do not apply to the run that was made | `MANUAL_08` |
| `rig.bake`'s Restore reported success without reading the host's answer | `MANUAL_10` |
| Style Kits promised "one click, one undo"; a 3-step recipe takes 3 | `MANUAL_11` |

### The one failure
```
FAIL layout/cloneSun (grid.build) — After Effects is still working on "tx.run" after 300 s
     (it may be busy or showing a dialog). It is not stopped — After Effects cannot interrupt a script.
```
`layout/cloneSun` is a phyllotaxis cloner: **60 clones with an animated build-in, sent as ONE `tx.run`**. That is
the one place `docs/features/PROGRESS.md` is not honoured — *"a long tool is many SHORT host calls (Stop works
between them), never one call that loops for minutes"* — and the error text says itself that it cannot be stopped.
Not fixed: splitting it is engine work on the plan builder, and it wants its own measurement.

### Still open, measured, not guessed at
- **Matte FX / Reveal Composer: Edge softness does nothing.** Rendered at softness 0, 50 and 100 the front is the
  same 4 partly-transparent pixels on a 358 px card. The number reaches the controller (Softness slider 16) but
  Gradient Wipe reads Transition Softness 0 %. The unit is NOT the cause — writing 16 throws `Value 16 out of range
  0 to 1`. (`MANUAL_08`)
- **Bake's Restore is not exact**, as `BAKE.md` requires: `item 1 Position at 0.4s: [-920,-540,0] vs
  [-150,-120,0]` — the restored expressions no longer resolve to their grid. The bake itself is exact (worst 0).
  (`MANUAL_10`)
- **Text / Object Cloner** places split words 340 px (EN) / 216 px (AR) from their words, 3 allowed; **Exploder**
  read-back mismatch. (`MANUAL_07`)
- **A measurement leaves its own undo step** (`MOE: Measure (temporary)`, in `main` since v0.4.0), so a tool that
  measures takes two Ctrl+Z. (`MANUAL_08`)

---

Last run: 2026-11-06 (v0.59.0), Linux cloud sandbox (Node 22.22.0). **After Effects was not available in this environment.**

## First Self-Test in After Effects (still on v0.99.0)
32 checks, 7 pass / 25 fail — the first OUTPUT check in After Effects. 15 failures are the grid bug (fixed in 0.99.1),
4 the stall behind a slow grid, 1 the render Format (0.99.1), 1 Matte FX (0.99.1). New and fixed in 0.99.5: Wipe Reveal
from the wrong side (the tile test had passed it), the Marker In / Out check on a null (nulls are at 0 % in 26.x — the
tool itself is right), Explode on a hidden selector setting. Undo was confirmed by three checks (trail, matte, wipe).

## Third run in After Effects (still on v0.99.0)
222 / 126 / 5 — identical to run 1 tile for tile: the five bugs are deterministic (fixed since 0.99.1, not yet installed
there). New: per-tile times — layout 83 % of the run; the clone grids took 49–121 s and blocked the next tiles. The
cascade of false timeouts is fixed in 0.99.5; whether the clone grids themselves are slow in After Effects is measured
on the next run with 0.99.5.

## Tile Test coverage (v0.99.4, mock)
353 / 353 tiles run on the mock with no skip (was 340 + 13 skipped / failed for want of a subject). The host profile is
read in every run. **Mock, not After Effects** — the next After Effects run on 0.99.4 gives the real numbers and the
first real host profile.

## Render previews in After Effects (still on v0.99.0)
The owner clicked Diagnostics › Render previews on 0.99.0: 0 rendered · 208 failed, every one "Invalid Value for key: <Format>. Property is read-only" — the shared render path, fixed in 0.99.1 (output-module template). Not yet re-run on 0.99.1+. The failures left no line in the logs; logged since 0.99.3.

## Second run in After Effects (still on v0.99.0)
The owner ran Diagnostics › Test every tile on 0.99.0 (before installing 0.99.1): 222 pass · 127 fail · 4 skip — the same five bugs, as expected; the layout timeouts grew from 6 to 11 as a cascade (After Effects busy after the failing grids). Its new finding — `logs` lost most errors in a long run while `diagnostics.jsonl` kept all 123 — is fixed in 0.99.2. The "unescaped quote in logs" claim was withdrawn by the side session itself for the logger; the bridge answer is `JSON.stringify` and parses strictly in `tests/testbridge.test.js`.

## First full run inside After Effects (v0.99.0 → v0.99.1)
The side session on the owner's laptop (After Effects 26.5.3x9, Windows 11, MOE 0.99.0) ran all 353 tiles through the Claude Test Bridge: **222 pass · 126 fail · 5 skip**. Healthy in After Effects: backgrounds 52/52, expressions 37/37, templates 12/12, quick.animate 42/42, reveal.matte 15/15, interact.clickFx 4/4 and more. The 126 failures were 5 bugs (grid/effectors 51, reveal.fx 43, glass 14, carousel/click label 6, zoom 5) + 6 timeouts on big clone grids; the bridge could not render (Format read-only) or press Undo by name, and its log lost the errors in a long run. All fixed in 0.99.1 and reproduced first in the mock (each old-code failure checked). **The visual quality and the Undo count are still unverified in After Effects** — they need the next bridge run on 0.99.1. Not reproduced here: "unescaped quotes in the logs JSON" (the bridge answer parses strictly in `tests/testbridge.test.js`).

## Claude Test Bridge (v0.99.0)
`tests/testbridge.test.js`: a real HTTP bridge on 127.0.0.1 and the real MCP server process over stdio, with the mock After Effects behind them — key required (401 without / wrong), unknown command 404, browser Origin 403, unknown tool 400; MCP initialize / tools/list / moe_status / moe_try_tool (Globe on cards: PASS) / moe_test_tiles (3 tiles: 3 pass) / a bad tool → isError; with the bridge off the MCP server says how to turn it on; reload sets a 2-minute resume ticket. **Mock, not After Effects; not yet run on the owner's PC.**

## Second real After Effects report (v0.98.1 → v0.98.2)

After Effects 26.5 (Windows): the Cloner still failed; "Undo group mismatch, will attempt to fix"; grid.build failed with PLAN_NOT_COMMITTED and left 20+ clones; context.get then timed out (After Effects blocked by the dialog). Causes found in code: nested undo groups (every op inside `tx.run` opened its own), and a plan that stayed "not committed" when the host call threw. The mock now counts undo-group mismatches (before: almost every tile; after: 0) and a test reproduces the throw + leftover clones. 635/635 pass. **Not yet confirmed in After Effects** — the new Tile Test (Diagnostics) is the way to confirm: it runs every tile in After Effects and presses Undo for real.

## First real After Effects report (v0.98.0 → v0.98.1)

The owner ran the Cloner in After Effects 2025: only a null appeared, then "Globe 3D: After Effects error: Unable to call "setValue" because of parameter 1. Value 6 out of range 1 to 3." The mock had accepted any Dropdown Menu Control value; After Effects gives a new one 3 items until `setPropertyParameters`. Fixed in `effects.ensure` (list first) and the grid cleanup (each step guarded). The mock now enforces the 3-item default (`_checkMenu`), which turned 20+ tests red before the fix; `tests/dropdown.menu.test.js` fails on v0.98.0 and passes on v0.98.1. 630/630 pass; undo audit 288 tiles, 0 writes outside an undo group. **Still to confirm in After Effects** (owner's retry + Self-Test).

## Summary

| Layer | How it was tested | Result |
|---|---|---|
| ExtendScript host ops (`extension/host/*.jsx`) | Real .jsx files executed in a Node `vm` against `tests/mock/ae-mock.js` (AE object model mock written from the Scripting Guide) | 266/266 automated tests pass (incl. `tests/kit.test.js` and the rewritten anchor / align tests in `tests/transform.test.js`) |
| ES3 compatibility of host files | `npm run lint:jsx` — parses with acorn `ecmaVersion: 3`, rejects ES5+ runtime APIs | Pass (16 files) — since v0.6.3 also: ES3 reserved words (AST), ASCII-only sources, ES5+ APIs. **Why it matters:** the host tests run the .jsx in Node (V8), which is more permissive than ExtendScript — v0.6.2 and earlier had `final:` as an object key, legal in V8, reserved in ES3 |
| Core (registry, schema, permissions, executor, storage, logger, bridge) | Unit + integration tests | Pass |
| Claude integration | Mocked HTTPS responder: request shape, retries, refusal, truncation, 401, offline, budget; plan-schema size guard | Pass — **no real API call was made** (a mocked API does not compile the schema; that is how the v0.6.3 "grammar too large" error got through — now guarded by a size test, but only a real call proves acceptance) |
| Panel UI | Browser preview (`dev/preview.html`) with the real UI code + real host .jsx on the mock; Playwright clicks through 49 scenarios (wide 900 px and narrow 380/280 px), incl. 19 v0.6 Premium screens; zero page/console errors | Pass — **not the CEP runtime** |
| Colour contrast | `tools/check-contrast.js`, WCAG — 3 themes (dark, midnight, light) × 8 accents, 93 pairs | Pass |
| Windows installer (`dist/MOE-Motion-AI-Setup-0.6.1.exe`) | Run under **Wine 9.0 (64-bit) on Linux**, not real Windows: silent install, legacy cleanup, in-place updates 0.6.0 → 0.6.1 → … → 0.6.4 (one folder, `install.json` version updated, no `.debug`), `/WAITAE` with a fake `AfterFX.exe`, silent uninstall; welcome page rendered under Xvfb | Pass — **real Windows 11 not run yet** |
| UI stability under AE-like load | `npm run stress`: Chromium, host answers in 250 ms, selection changes on every read, mouse resting on tiles, slow 120 ms clicks, pointer 1 px inside a tile edge — Animate, Shapes, Home, Backgrounds | Pass after v0.6.2 (before: swaps in every view, 12–14/20 clicks, 22–24 hover flips). **Not yet confirmed inside AE** — checklist 63–66 |
| Every button (v0.6.5) | `node tools/audit-ui.js`: every button / tab / chip / tile in 19 views + 3 data variants clicked from a known state with real mouse clicks, tiles double-clicked, controls revealed by a click clicked too; layout at 340–900 px — see `docs/UX_AUDIT.md` | 2,495 interactions: 0 JS errors, 0 unreachable or unnamed controls, 0 overflow; 7 bugs found and fixed. **Preview + mock host, not After Effects** |
| Every button (v0.7.0) | Same audit on v0.7.0 (19 views + 3 data variants; revealed controls sampled 3–4 per click) + `tests/workflow.test.js` + browser flow check of every new feature | 2,451 interactions: 0 JS errors, 0 unreachable; failed tool runs 99 → 12 (all host-time conditions with a clear message: no Position keys, no screen colour found, project not saved). Single-file web preview tested in Chromium with and without a no-eval CSP. **Preview + mock host, not After Effects** |
| Every button (v0.8.0) | Same audit incl. the Pie menu (header button → every slice) and workspace tabs + `tests/workflow.test.js` (profile, sets, geometry, keys 1–8, centre, Esc) + browser flow: hold Q / point / release, tap Q, right-hold, Ctrl 1–6 | 2,436 interactions: 0 JS errors; 1 real overlap found and fixed (Inspector under the Apply bar); remaining failures are host-time conditions with clear messages. Pie also checked in the single-file preview under a no-eval CSP. **Preview + mock host, not After Effects** — Q / right-hold inside AE still to confirm (checklist 82–84) |
| Styles + Shakes (v0.59.0) | `tests/stylesshakes.test.js` (5: shake plan — rest at both ends, first peak at 1/2f, decays, Jitter deterministic, frequency clamped; Bump on the mock — every Position key = the layer's own value at that time + the offset, Restore puts it back; Zoom Punch keys Scale + Rotation; styles — one `MOE Style • Soft Shadow` (Drop Shadow) with Distance / Softness by name, updated in place, Glow Radius 60, Restore removes, Light Sweep centre tagged expression reading sourceRectAtTime; 5 shake tiles + 4 style tiles) + mock models Drop Shadow / Glow / CC Light Sweep with AE's parameter names + Playwright (Shake mode, Looks › Styles) + `audit-ui animate looks` + `audit-cut` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass (476). Motion + Looks **498 interactions, 0 errors / dead / failures**. Cut 0, arrange 0, repeat 0, stress stable. **Mock / preview, not After Effects** — parameter names follow After Effects' English UI; Drop Shadow Opacity and Glow Threshold are deliberately not set (stored scale unverified) |
| Workspaces (v0.65.0) | Tab / stage / Motion Control tests updated (`layouts`, `space.content`, `workflow.home`, `motion.control`, `findfast`, `templates`); browser preview: every MOE tab, Bento and Glass at 500 and 360 px, Graph → Timing in MOE and in place in Glass, 0 page errors. The full `audit-ui` could not finish on this machine (one page > 9 min; container restarts), so a lighter click check ran instead: every visible button on the six MOE tabs and Bento / Glass home clicked once from a fresh state — 299 clicks, 0 JS errors, 0 unnamed (Bento home: 105 of 241 controls reached). `audit-repeat` 0 (it found the Motion Bar's Out Expo / Out Back repeated in NOW — fixed), `audit-cut` 0, `audit-arrange` 0 ("Assemble" was cut at 340 px — row label now "Gather"), `npm run stress` pass | 516/516 pass — **preview on the mock, not yet seen in After Effects** |
| Installer redesign (v0.65.1) | Wine 9.0 under Xvfb, pages screenshotted and driven by key presses: update 0.65.0 → 0.65.1 (welcome says *Update 0.65.0 → 0.65.1*, button *Update*), reinstall (*Reinstall*, button *Install*), Arabic locale (right-to-left, Arabic buttons), progress page (one line per step), finish page (*Open After Effects* hidden — no After Effects under Wine); the read-back check stopped a test build whose staged files were another version; silent `/S` update, silent uninstall (Apps entry removed) and fresh silent install all leave one folder with the right version | Pass under Wine — **not run on real Windows; After Effects detection (registry `InstallPath` / default folder) and Open After Effects are untested** |
| After Effects 2026 (v0.65.2) | Wine: `HKCU\Software\Adobe\CSXS.11 / .12 / .13` `PlayerDebugMode` = 1 after install; manifest host range `[25.0,99.9]`, CSXS 12.0 minimum | Pass under Wine — **never run in After Effects 2026**; the panel is still unsigned (a public 26.3 report says an unsigned panel was refused there) |
| Tool Cards (v0.66.0) | `tests/toolcards.test.js` (6): ready / not-ready cards, every registered tool gets a card with an undo line, the card makes no host call, code runs rebuild the code, Live Stagger = the layer's own keys delayed by rank × delay (3 layers × 4 times, keys unmoved), Marker Pulse peak after each marker, fitting groups first, plurals; browser preview of Expressions (list, card, code) and the Motion / Looks / Layout cards at 380 / 520 / 700 px, 0 page errors; `audit-repeat` 0, `audit-cut` 0, `audit-arrange` 0; click check on Expressions 25 controls (of 89 visible — the check stops when a click changes the page), 0 errors; `npm run stress` pass | Pass on the mock — **not run in After Effects**; markers in the mock are a stand-in for AE's marker property |
| Smart Layer (v0.67.0) | `tests/smartlayer.test.js` (6): foresight blocks before writing (your expression untouched) and warns with Replace; keyframe tools warn about a hiding expression; hover card = Inspector card; Layer Reader lists MOE items with read-back numbers, removes one, leaves the other MOE item and your own expression; all 37 presets parse back exactly, an edited one is not guessed; Marker Trigger / In-Out values at 4 / 3 times; beat finder on a 0.5 s pulse train; Beat Markers end to end (Convert Audio to Keyframes mock, markers on the pulses, Restore keeps your marker and removes the amplitude layer); Self-Test `markers` passes on the mock; browser preview: Layer Reader on 4 layers, Remove, hover card, 0 page errors; `audit-repeat` 0, `audit-cut` 0, `audit-arrange` 0, `npm run stress` pass | Pass on the mock — **not run in After Effects** (the Self-Test check `markers` is the proof there) |
| Look & Feel (v0.68.0) | `tests/lookfeel.test.js` (3); browser preview of the Background Composer in MOE / Glass / Bento at 360 and 500 px (pick Aurora → Mesh → Orbit: the stage follows, args keep the style), frosted Glass home, 0 page errors; `audit-repeat` 0, `audit-cut` 0, `audit-arrange` 0; `npm run stress` pass — Backgrounds 20/20 clicks, idle CPU 2 % (was 5 % with 36 animated tiles) | Pass on the mock / preview — **not seen in After Effects** (frost cost in CEP: Appearance › frost off is the switch) |
| Glass restored (v0.68.1) | `css/styles.css` byte-identical to v0.67 (`git diff` empty); `tests/lookfeel.test.js` checks no frost layer remains | Pass |
| Glass with the sidebar (v0.69.0) | `tests/lookfeel.test.js` +1; browser preview: Glass home at 380 / 520 px with the sidebar and its Select menu, NOW spacing; a label-overlap probe inside the Motion Control at 340 / 380 / 440 / 520 / 760 px in Bento, Glass and MOE: 0 overlaps, 0 page errors; `audit-repeat` 0, `audit-cut` 0, `audit-arrange` 0 (it caught Loop Cycle / Ping-Pong split across rows in Glass NOW at 600 px with the sidebar — fixed with an even column count), `npm run stress` pass | Pass on the preview — **not seen in After Effects** |
| Control style (v0.70.0) | `tests/control.test.js` (6): the fourth style, squares per selection, the Mix's args, one Apply on the mock (Pop In keys + wiggle on both layers, each verified), a Mix that stops before replacing your own expression; browser preview of Control with keys / text / 9 shapes at 420 and 640 px (Motion preview plays, sliders, switches, Mix chips + Apply): 0 page errors; `audit-cut` over four styles | Pass on the preview — **not seen in After Effects** |
| Control layout (v0.71.0) | `tests/control.test.js` +1; browser preview before / after at 420 and 640 px (9 shapes), 420 px keys and text, 520 px with the Motion Control open: 0 page errors; `audit-cut`, `audit-arrange`, `audit-repeat` over four styles; `npm run stress` | Pass on the preview — **not seen in After Effects** |
| Control pages (v0.72.0) | `tests/control.test.js` +1 (every square on every page is a registered tool with valid args, picked / default item, fits-page dot); browser preview of the five pages at 420 (text layers) and 640 px (9 shapes), picking a background, the Text page playing the selected text: 0 page errors; `audit-cut`, `audit-arrange`, `audit-repeat`; `npm run stress` | Pass on the preview — **not seen in After Effects** |
| Palettes, Brand, Control everywhere (v0.73.0) | `tests/control.test.js` +1; browser preview: Backgrounds in Bento / Glass / MOE / Control at 440 px, Brand (all three examples, every tab) in Control and Bento, Control library pages (Motion, Looks, Text), Control in the light theme: 0 page errors; contrast 108/108; `audit-cut`, `audit-arrange`, `audit-repeat`; `npm run stress` | Pass on the preview — **not seen in After Effects**; the example fonts are Windows' own — whether each is installed is checked only on the user's machine |
| Control comes alive (v0.74.0) | `tests/control.test.js` +1 (wiggle targets map to real presets, numbers kept without switches, My mixes save / load / forget); browser preview: the Move hero draws 5 distinct frames in 2.8 s in Calm, the Text hero changes between frames, Esc empties the Mix, ☆ saves a mix: 0 page errors; `audit-cut`, `audit-arrange`, `audit-repeat`; `npm run stress` | Pass on the preview — **not seen in After Effects** (CEP's frame rate for these animations is unmeasured) |
| Click VFX + controllers + bundled previews (v0.98.0) | `tests/click.vfx.test.js` (4): 4 Click VFX styles one real undo step each, controller with only its controls (≤ 4) linked, Restore clean, plan values (grow / fade / Mosaic 48 × 27 / scatter 0 → 160); Matte FX: one controller per run with only the style's controls, Softness linked into the Matte pre-comp; every bundled preview's signature matches its tile and its file exists (110). Full suite 627 / 627 on the mock. Self-Test `clickFx`. **Not run in After Effects**; the previews are MOE's renderer (an approximation), looked at in the web preview here. |
| Reveal Composer (v0.97.0) | `tests/matte.fx.test.js` (+1): every shape × material hidden → shown; point field from the chosen point clears the farthest corner; Intensity scales noise + warp; Shuffle keeps locks, deterministic; Pixel Rain on the mock sets Noise Type 1 / Fractal Type 11 / Brightness −35 / Uniform Scaling 0 + Scale Width / Height / Posterize Time 12, all by name. Self-Test `fxMatte` includes Pixel Rain. **Not run in After Effects: the menu values come from the studied project file, not from this After Effects.** |
| Matte FX + Rendered previews (v0.96.0) | `tests/matte.fx.test.js` (5): every effect hidden → shown (and Out reversed) by Gradient Wipe's rule; the three pre-comps, alpha + luma mattes, parents, hidden layers, Gradient Wipe reading the Map, Completion 100 → 0, Difference edge; one Ctrl+Z; Restore removes layers and pre-comps; refusals; the renderer: one comp per tile, JPEG sequence, nothing left, the user's queue kept, cached until args change; host refuses other comps / names. Self-Test `fxMatte`, `renderPreview` pass on the mock. **Not run in After Effects: effect parameter names, the Render Queue's JPEG output and file:// frames in CEP are unverified.** |
| Matte Reveal (v0.95.0) | `tests/matte.reveal.test.js` (5): every style × 3 option sets, In and Out, coverage 0 → 100 % (Card ≥ 97 %); directions and cascade; on the mock one undo step, alpha matte = the MOE matte, parented, hidden, right above, keys = plan, Restore one step; the user's own matte and 3D layers skipped, a MOE matte replaced, nothing usable = nothing written; `layers.rects` is no undo step. Self-Test `matte` passes on the mock. **Not run in After Effects; the mock does not render a matte** — whether the picture shows through is unverified. |
| One Ctrl+Z (v0.94.0) | `tests/oneundo.test.js` (4): a template is one layer in its own comp at the playhead, undo steps `MOE: Measure Text` + one; re-apply and Restore one step each; the own comp equals the layers build at settled times; `tx.run` safety (no other comp writable, unknown op refused first, failing step named, refs, PLAN_NOT_COMMITTED, MOE comps only). The harness closes every group after a call like AE; `tools/audit-undo.js`: 226 tiles, 210 one real step, 16 two (Grid Build), 0 writes without a group. Full suite 611 / 611 on the mock. **Not run in After Effects** — the undo behaviour itself is the Scripting Guide's documented one; it needs a Ctrl+Z check in AE. |
| Controls on demand, part 2 (v0.93.0) | `tests/grid.controls.demand.test.js` (4): a lean grid (8 controls) equals a full one (46) item by item for plain / animated / radial / random-order grids at 3 times; Grid Controls adds a missing control and restores exactly; Grid Sliders adds groups with the built values, nothing moves; Layout switched in Effect Controls on a lean grid equals a full grid; effectors / tracer work on it. Proximity: 8 of 13 for five reactions. **Mock only**; the longer expressions' cost in After Effects is not measured. |
| Effector on Property (v0.92.0) | `tests/effector.property.test.js` (5): the six-term maths; a slider on 9 items = 10 + the reference's custom term at 5 times; Step 0 … 80; refusals write nothing; upgrade keeps it current; Restore exact. **Mock only** — wiring a deep shape property (Trim Paths) on real shape layers is not exercised anywhere. |
| Tracer (v0.91.0) | `tests/tracer.test.js` (4): the plan; on a mock grid in 5 kinds every path point = its item's comp position at 3 times under a Wave effector; replace / closed / refusals; link ids. **Mock only** — `createPath` exists in the mock because After Effects documents it; its behaviour and speed in After Effects are not verified. |
| Remove / Freeze Effector (v0.90.0) | `tests/effector.remove.test.js` (3): removing one of two effectors leaves the items equal to a grid that only had the other; Freeze removes 6 keys, holds the frame, Restore is exact. The mock's Layer Control now follows its layer (as AE does) — 594 tests pass with it. **Mock only.** |
| Falloff curve, move modes (v0.89.0) | `tests/falloff.move.test.js` (5) + 2 cases in `clone.colour`: curves; attract / repel distances exact, stops at the null; absolute on the null + offset; Random + sweep = reference. **Mock only**; `G.fromComp` on a transformed grid null is not exercised by the mock tests and not run in After Effects. |
| Wave, Snap To, Clamp (v0.88.0) | `tests/wave.snap.clamp.test.js` (5): wave shapes; Snap / Clamp maths; every shape's expressions = reference at 5 times and periodic; Snap lands on steps; Clamp holds through a spring overshoot (1.6 limit vs > 1.8 free); groups added later move nothing. **Mock only.** A Self-Test check *Wave + Clamp* exists and has not been run in After Effects. |
| Controls on demand (v0.87.0) | `tests/controls.demand.test.js` (5): `needed()` per setting; a lean effector vs all 24 controls item by item; Effector Controls adds only what is missing and restores exactly; a v3 grid is rewritten as v4 and restored; quick expressions with and without sliders. All earlier effector suites (spring, target, audio, field, colour) pass against lean effectors. **Mock only — not run in After Effects**; the Self-Test's effector checks read missing controls as defaults but have not been re-run in AE. |
| Assistant window (v0.86.0) | Pictures in Bento / Glass (light) / Control at 420 and 340 px: empty state on both tabs and after an offline answer; 0 JS errors; `audit-size`, `audit-overlay`, `audit-cut`, stress. The Claude path (online answer, *Claude* pill) was not exercised — no key in the preview. The long click-every-button audit (`audit-ui`) was started for 0.85 and stopped unfinished after about 2 hours. **Chromium preview only.** |
| Assistant mark (v0.85.0) | Pictures of the button in 4 styles × dark / light; measured: the last row ends above the button after scrolling to the end in all 8; a click at the button's centre reaches it; `audit-overlay` includes the button's body. **Chromium preview only — not seen in After Effects.** |
| Glass nav and sizes (v0.84.0) | `tools/audit-size.js`: 192 screens, 0 texts under 10 px, 0 controls under 24 px in all four styles (no waiting list). `audit-cut`, `audit-overlay`, stress. Nav pictures in dark and light. **Chromium preview only.** |
| Glass menus (v0.83.0) | `tools/audit-overlay.js`: 64 floating surfaces (4 styles × 2 themes × search, sidebar menu, panel menu, tool options, more quick actions, sheet, dialog, toast, assistant) — 0 see-through (Glass was 7 % on five of them). Pictures before / after in dark, light checked after the fade-in. Not opened by the audit: the pie, the hover card (both live outside the Glass page and use the theme's solid tokens), Brand's New menu, the narrow floating sidebar (covered by the same rule, not probed). **Chromium preview only.** |
| Easier to hit (v0.82.0) | `tools/audit-size.js` on 192 screens: 0 texts under 10 px, 0 kinds of control under 24 px in Bento / MOE / Control (was 19), Glass: 9 kinds + 9 px key hints waiting for the owner. Real hit probes in the preview (1.5 px outside a segment, chip, switch, ★). `audit-cut`, `audit-arrange`, `audit-repeat` with every Bento stage open. **Chromium preview only.** |
| Layout plan (v0.81.0) | `tests/control.test.js` +2 (fold default + explicit choice wins, Place hidden for keys in Bento / Control only, Control's six key jobs are Keyframes & Loops refs, one set of names, kits on the Quick Bar and dropped when gone); 3 tests updated for the names (Glass's labels asserted unchanged). Browser preview: Bento Home 5 070 → 1 002 px, Anchor · Align toggles, Bento library opens on tiles, Control with keys shows six key jobs and uncut Libraries, Glass before / after pictures (proposal only). **Not run in After Effects.** |
| Scene Check (v0.80.0) | `tests/scene.test.js` (5: suggest with reasons, timeline fractions, every finding with what was read, scenes order + escaped page, on the mock: read opens no undo group and counts every layer, measure leaves no layer and measures per scene); Self-Test `scene` check on the mock. Browser preview in Bento 740 and Control 420: Read → 5 rows / 3 spans → Measure → 4 frames / 20 boxes, layer count unchanged → page saved. **Not run in After Effects.** |
| Drag engine (v0.79.1) | `tests/smartcontrols.test.js` +4 (bar: range over its own size, Ctrl / Shift, click sets, double-click resets, inner button and number keep their clicks, lost mouse-up and blur commit, Esc cancels, the number rebuilt by a render is the one dragged, guard). Browser preview with real mouse moves: the three Control bars (bar, number, click, full travel, Esc, release-with-no-button, Ctrl, double-click, typing, switch inside the bar), four drags in a row, the Inspector number, the Tune strip. **Not tried in After Effects' own panel.** |
| Tune after (v0.79.0) | `tests/tuneafter.test.js` (6: scale on the grid with speed ÷ factor, place + Position delta, tunables / variations valid for the tool, Retime on the mock read back + restore, Copy → Paste Motion with B moving 200 px from its own place + restore + junk clips refused, Tune = one tx for restore + run and only for its selection); `tests/selftest.test.js` (every check has a status; the Retime check passes on the mock). Browser preview: Pop In → strip → Faster → Duration 1.2. **Not run in After Effects.** |
| Recipes everywhere (v0.78.0) | `tests/control.test.js` +1 (Reel Pop with nothing selected writes nothing — no tx, no guides; `after` steps never block; the ref resolves, is ready by the precheck and runs; on the Quick Bar and dropped when removed; export → import on a second store, duplicates / junk / foreign tools refused). **Not run in After Effects.** |
| Your own recipes (v0.77.0) | `tests/control.test.js` +1 (makeRecipe limits and naming, the click flow picks instead of running, saved per kit, runs as one chain, a chain with a missing tool is hidden, remove, ready-now follows the selection); the 14 built-in recipes run on the mock (Word Cascade and Pulse on the Beat stop before writing when their need is missing). **Not run in After Effects.** |
| Smart Kits (v0.76.0) | `tests/control.test.js` +1 (recipes use only their kit's tools, all 11 run on the mock — Word Cascade stops before writing on a non-text layer, one tx.begin / tx.end per recipe, steps ticked, pure progress); browser preview: recipes clicked in SaaS / Glass / Social, the Home strip in Bento / Glass / MOE / Control. **Not run in After Effects.** |
| Style Kits & Signature (v0.75.0) | `tests/control.test.js` +2 (tx.begin / tx.end once for a two-run Mix on the mock, nested batch, kits refs, 16 Signature looks valid + moving, MOE Motion samples, brand ease → Smart Ease args); browser preview: liquid slider while dragging, Style Kits (all + SaaS + Glass), Brand › Motion curve on hover, Backgrounds with Signature: 0 page errors; `audit-cut` (now with Style Kits: 184 screens, 0 cut after shortening the kits link description), `audit-arrange`, `audit-repeat`; `npm run stress` | Pass on the preview and the mock — **not seen in After Effects**: one undo group across runs relies on `app.beginUndoGroup` staying open between `evalScript` calls, as Engine 2's runs already do |
| Apple Motion (v0.58.0) | `tests/applemotion.test.js` (4: Blur In on the mock — a MOE Blur per layer, Repeat Edge Pixels 1, Blurriness keys at the plan's times with values 40 → 0, a second run reuses the effect, Restore removes keys + effect; Blur 0 adds nothing; out plan 0 → 30; previews call PLAN.blur; seven Native curves storable 0 → 1, springs overshoot, Anticipate winds up; six Hero text presets Arabic-safe with blur; seven Blur tiles) + Playwright (Blur In preview blurred mid-entrance, Blur 40 px in the Inspector) + `audit-ui animate text` + `audit-cut` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass (471). Motion 295 + Text 152 = 447 interactions, 0 errors, 0 tool failures; 1 dead click = *Import .ffx presets* (opens a file picker the preview cannot show, as noted in UX_AUDIT). Cut 132 screens 0, arrange 0, repeat 0, stress stable. **Mock / preview, not After Effects** — Gaussian Blur's Blurriness name is After Effects' documented English name; the AE Self-Test does not cover blur yet |
| Product UI (v0.57.0) | `tests/productui.test.js` (5: all eight pieces build with every planned part in one null and every text above every shape (timeline order); the stacking fix on Tag + End Card; toggle knob slides right + track 0 → 100, button presses < 96 % and returns, ripple invisible until the click, progress fill keyed, task dims to 55 %, typing dots bounce; Light / Dark card colours; the brand replaces the kit blue, a chosen colour stays; 12 tiles on the Design tab + stage, settings only where they apply) + templates tests scoped to the eight originals + Playwright (the page; big previews mid-action) + `audit-ui productui` + `audit-cut` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass (467). Product UI 107 interactions, 0 errors / dead / failures. Cut 132 screens 0, arrange 0, repeat 0, stress stable. **Found while building:** template texts could sit under their own shapes in After Effects (new layers go on top) — the mock modelled it, no test read it; fixed + tested. **Mock / preview, not After Effects** |
| Smart controls (v0.56.0) | `tests/smartcontrols.test.js` (4, jsdom: drag ±step / Shift ×10 / Ctrl fine / clamp / one commit; a click focuses; Esc restores with no commit; ↑ ↓ live + one commit after the burst; wheel ignored unless focused; Inspector numbers scrubbable; slider double-click → default) + Playwright (Templates Inspector Duration 0.7 → drag 2.7 → double-click 0.7; 0 JS errors) + `audit-ui zoom` + `audit-cut` + `audit-arrange` + `npm run stress` | All pass (462). Zoom 109 interactions, 0 errors / dead; 8 expected refusals (*Cursor*: the test layer has no Position keys — it says so). Cut 0, arrange 0, stress stable. **Preview, not After Effects** — CEP's Chromium 99 supports pointer capture |
| Hidden sliders (v0.55.0) | `tests/nocut.test.js` (+1: scrub on pointerdown, Shift ×10 / Ctrl fine, a click focuses, influence 1–99 %, speed ≥ 0, ew-resize cursor) + Playwright (drag Out influence 33 → 53 % live, accent bar shown, release applied *Curve on 7 keyframes*; a click on In speed focuses it for typing; 0 JS errors) + `audit-ui kit` + `audit-cut` + `npm run stress` | All pass (457). Motion Kit 119 interactions, 0 errors / dead; 1 expected refusal (*Bake*: no MOE rig in the test comp, it says so). Cut names 0, stress stable. **Preview, not After Effects** |
| Sidebar toggle (v0.54.1) | `tests/nocut.test.js` (narrow dock + toggle → floats over the page; with room never floats) + Playwright at 420 px (toggle opens 172 px over the page, the page stays at x 61; a click on the speed graph closes it; a shortcut closes it; 0 JS errors) + `audit-cut` + `npm run stress` | All pass (456). Found while testing: the speed graph cancels mouse events, so the outside click now listens to `pointerdown`. Cut names 0. Stress stable. **Preview, not After Effects** |
| No cut names (v0.54.0) | `node tools/audit-cut.js` (new: 21 pages × Bento / Glass / MOE × 420 / 740 px = 126 screens, MOE sidebar wide with all 74 Quick Bar actions) + `tests/nocut.test.js` (2: sidebar wide only with ≥ 600 px, icons on a narrow dock, choice kept; every name rule is a two-line wrap; segmented / action bar wrap) + Playwright screenshots (MOE 420 / 740, Bento 420 Settings / Layout) + `audit-ui settings deliver` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass (456 tests). Cut texts **155 → 0 cut names** (22 shortened descriptions, all with their full text in a tooltip), 0 JS errors. Settings + Deliver 127 interactions, 0 errors / dead. Arrange 72 screens 0, repeat 0, stress stable. **Preview, not After Effects** — CEP's Chromium 99 supports the same line clamp |
| Guides menu + anchor pad (v0.53.0) | `tests/guides.test.js` (5: Centre / Golden / TV Safe positions read back from the mock comp; TikTok at 1080 × 1920, Reels box, Shorts scaled to 540 × 960, the not-9:16 note, Stories without side guides; pressed twice adds 0 (`skipSame`), Clear leaves 0, Restore brings back 8; the Guides menu rows and every button in Comp › Guides; every icon name the UI uses exists — it found only `link`, the empty Parent icon) + Playwright (MOE sidebar: Parent & Link icon shown, Guides menu open with 11 icons; anchor pad hover; Layout › Guides tiles; every guide tile built 3×, 0 errors) + `audit-ui layout` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass (454 tests). Layout page **335 interactions, 0 errors / dead / failures** (2 skipped: controls of another state, as before). Arrange 72 screens 0 (a cut *Title / Action* at 340 px → *TV Safe*; the Guides family split per row). Repeat 0. Stress stable. Social safe-zone margins are approximate published figures, not measured in the apps. Guides are not in the AE Self-Test (layer-based). **Mock / preview, not After Effects** |
| Auto-fit Templates (v0.52.0) | `tests/templates.test.js` (12: a long Title Card title measures ≤ its safe width on the mock with a smaller font, ≥ 40 % of the design size, listed as *Fitted to the safe area*; the underline follows the fitted width; a short title keeps 120 px; a long Arabic quote fits and the quote mark keeps 220 px; `fitSize` cases; `thumbs.js` uses the same formula) + Playwright (a 63-character title typed in the Inspector: the big preview shows it inside the frame, underline under it) + `audit-ui templates` + `npm run stress` | All pass (449 tests). Templates page **108 interactions, 0 errors / dead / failures**. Stress stable. Wine install 0.52.0. The mock's text width is an estimate (0.55 × size per Latin letter); After Effects' real measurement drives the fit in AE. **Mock / preview, not After Effects** |
| Branded Templates (v0.51.0) | `tests/templates.test.js` (11: `brandOpts` — primary as accent, the best-contrast word colour (≥ 4.5), font by script, no colours → none; built on the mock with Nile & Co. active — pill fill = primary, word fill = best colour, font Montserrat-Bold, summary names the brand; own accent wins; *Use the brand* off; previews use `withBrand`) + Playwright (Nile & Co. active: every tile in Nile Green, Build toast “· Nile & Co. brand”) + `audit-ui templates` + `npm run stress` | All pass. Templates page **108 interactions, 0 errors / dead / failures (55 builds)**. Stress 20/20. Wine install 0.51.0. The preview cannot show the brand's font (After Effects uses it). **Mock / preview, not After Effects** |
| More Templates + Exit (v0.50.0) | `tests/templates.test.js` (9: all 8 templates placed by the plan with sizes measured in the comp; Hold writes entrance + exit keys = the plan, the exit after the hold, ending where it started, Hold 0 = no exit; Arabic quote mirrored with its own mark, End Card button fits its word, handle pill holds the name in the bottom corner, chapter number) + Playwright (12 tiles sampled 6 s: 0 % empty frames after capping a tile's hold at 1 s) + `audit-ui templates` + `home@bento` + `npm run stress` | All pass. Templates page **107 interactions, 0 errors / dead / failures (55 templates built)**; Bento 531, 0 JS errors (16 builds). Stress 20/20. Wine install 0.50.0. **Mock / preview, not After Effects** |
| Native Templates (v0.49.0) | `tests/templates.test.js` (7: every template's layers named + parented to one null, each part where `templates.layout` puts it with the sizes measured in the comp; pill / underline sized to the measured text; entrance keys = the plan at the playhead in the null's space, leader Trim End 0 → 100; Arabic RTL on both lines + mirrored layout, English LTR; numbering, Restore only its own, user layer untouched, bad colour refused with nothing changed; previews and placement; the assistant-button overlap fix) + Self-Test `template` / `templateArabic` on the mock + Playwright (live preview follows typed title / accent; Build makes 4 layers) + `audit-ui templates animate` + `home@bento` + `audit-arrange` + `audit-repeat` + `npm run stress` | All pass; Self-Test 0 px from the plan, undo removes it. First Templates audit: **6 Build clicks covered by the assistant button** (short page: the sticky bar is not at the bottom, the lifted button landed on it) → the bar keeps the button's corner free → re-audit Templates 72 + Animate 262: **0 errors, 0 dead, 0 failures** (30 templates built). Bento 527 interactions, 0 JS errors (12 template builds). Arrange 68 screens 0, repeat 0. Stress 20/20. Wine install 0.49.0. Text widths in the preview are the browser's; in AE the template uses AE's own (`sourceRectAtTime`). **Mock / preview, not After Effects** |
| Combined Moves (v0.48.0) | `tests/combined.test.js` (3: each of the 12 presets on the mock — Opacity and Scale / Rotation keys = the plan, Position keys share the fade's timing, move the stated distance and keep the rest pose, Restore removes the fade keys too; From / to + Angle maths and v0.47 Pop / Spin unchanged; unique names, In / Out badges, previews from the plan) + Playwright (form shows Also fade / From / to; first label *Scale at the far end* was cut → renamed) + `node tools/audit-ui.js animate` + `npm run stress` | Keys = plan for all 12. Animate page **262 interactions, 0 JS errors** (the new tiles 78 times, no failures); the same *Pin to Favorites* re-render note as v0.47 (clicks land). Stress 20/20. Wine install 0.48.0. **Mock / preview, not After Effects** |
| Real Previews (v0.47.0) | `tests/realpreview.test.js` (4: Quick Animate on the mock writes exactly the plan — times, values, out / in influence of every key — for fade, pop + overshoot and spin with Snappy / Smooth / Gentle / Expo; Trim Paths writes the plan in all four modes; `valueAt` holds ends, passes the overshoot key, linear stays linear, monotone between eased keys; tools and tiles use the plan) + Playwright frames of the Animate page and the Inspector (data follows Duration / Ease / Overshoot, key strip drawn) + `node tools/audit-ui.js animate` + `npm run stress` | Keys = plan in every case. Animate page: **204 interactions, 0 JS errors**; one click (*Pin to Favorites*) reported “covered” by its own icon during a re-render — reproduced by hand: the click lands and pins. Stress 20/20 (animate, shapes, home, backgrounds, kit). Wine install 0.47.0. The mock interpolates linearly, so the ease *playback* is the tested `bezier.fromTemporal` mapping, not a mock read-back. **Mock / preview, not After Effects** |
| Select Modifiers + Sidebar Menus (v0.46.0) | `tests/selectmods.test.js` (4: exactly the 12 filters carry Shift / Alt; `withMods`; on the mock Shift adds, Alt removes, plain replaces, Same Label + Shift, Back; every renderer passes its click) + `tests/norepeat.test.js` sidebar-menu rule (≤ 5 menus, one job, 2–5 labelled rows, families side by side, every button also in a tab, no tab names) + Playwright in Bento / Glass / MOE, the MOE menu and the sidebar (selection read back from the mock) + each new menu opened from the Design tab and a button run + `node tools/audit-arrange.js` + `audit-repeat` + `audit-ui home@moe` / `home@bento` + `npm run stress` ×2 | Shift / Alt: every case matched the expected selection, 0 JS errors; first placement of the hint in the group header cut the name to “S..” at 340 px → moved under the rows. Arrange **68 screens** (the 3 new menus × 4 widths) all 0; repeat 0. Buttons: MOE **332** interactions (the new menus included), Bento **514** — **0 JS errors**; refusals with their reason only. Stress 20/20 ×2. Wine install 0.46.0. F4 does not repeat selections (by design since v0.7: it repeats changes). **Mock / preview, not After Effects** |
| No Repeats (v0.45.0) | `tests/norepeat.test.js` (5: the sidebar has only Select and every button of the 9 removed menus is still reachable; NOW never repeats Search / Assistant / the Motion Control, open and folded; same job = same tool and values; Glass NOW skips what the open groups show; whole tile keys) + `node tools/audit-repeat.js` at 340 / 420 / 900 (84 screens each: Bento, every Glass space, every MOE tab × 7 kinds of selection) + `node tools/audit-arrange.js` + `node tools/audit-ui.js home@moe` + `home@bento` + `home@glass` + `npm run stress` (×3) + `LAYOUT=glass` | Repeat audit on v0.44: **44** repeats on one screen → v0.45: **0** at all three widths (32 Bento NOW-vs-group, info). It found the library tile keys cut (`t-eIn` for Fade In / Rise In / Cascade In) → fixed. Arrange: 56 screens (28 fewer: the removed menus), **0 family · 0 group · 0 hole · 0 cut · 0 JS errors**. Buttons: MOE 298 interactions (v0.44: 390 — the removed menus), Bento 514, Glass 363 — **0 JS errors**; refusals with their reason only (fixture layers with own expressions, no source, locked BG, no pre-comp); Glass counted 1 click blocked by a toast on top. Stress 20/20 ×3, Glass 20/20; `LAYOUT=moe` still cannot run its Home check (known since v0.43). Wine install 0.45.0. **Mock / preview, not After Effects** |
| Find Fast (v0.44.0) | `tests/findfast.test.js` (8: Select buttons on the mock — type, footage, cameras & lights, same label, invert, all, none, Back, refusals; placement; Arabic-safe text rows; nothing important buried; no shared names; Ctrl+K in English and Arabic; failure messages; text buttons with the preset duration) + `node tools/audit-arrange.js` (84 screens incl. the MOE Select menu) + `node tools/audit-ui.js home@bento` + `home@moe` + a Playwright run of all 9 text buttons on English + Arabic text + `npm run stress` (×5 after the fix) | Arrange: first runs found 28 cut labels in the new MOE Select menu → it now shows the group's labelled rows → **0 family · 0 group · 0 hole · 0 cut · 0 JS errors**. Bento: 522 interactions, **0 JS errors** — it found the 8 text buttons refused (*Duration must be ≥ 0.1*: the tool's own default) and *Flip Horizontal: failed* with no reason → both fixed; text buttons then animated 2 layers (EN + AR) each, Remove removed 4 animators. MOE: 390 interactions, **0 JS errors** (the dev server stopped once at its 2-hour limit; the run was redone). Stress: Home failed 4/20 and 5/20 in two runs → cause: *Your grid*'s late smooth scroll after Build Grid → fixed → **20/20 in 5 runs**, Glass 20/20. `LAYOUT=moe npm run stress` cannot run its Home check (the MOE Home sometimes shows only 4 targets under selection churn — same on v0.43; a test limitation). Wine install 0.44.0. **Mock / preview, not After Effects** |
| Smart Arrange (v0.43.0) | `node tools/audit-arrange.js` (new: Bento, every Glass space, every MOE tab and menu, the Motion Kit × 340 / 420 / 600 / 900 px = 80 screens, every group opened; rules family / group / hole / cut) + `node tools/audit-ui.js home@bento` + `node tools/audit-ui.js home@moe` + `npm run stress` + `tests/arrange.test.js` (5: engine incl. `pack` on 400 random lists; every button list of the UI data keeps families together and in one tier; opposites whole; Bento without dense flow) | Arrange audit, first run: 26 split families (Loop in Glass's NOW strip and the labelled Loop row) + 34 cut labels (MOE menus at 340 / 420, "Look from Words") → fixed → **0 family · 0 group · 0 hole · 0 cut · 0 JS errors**. Bento: 477 interactions, **0 JS errors**, both Flip halves run ("Flipped 4 layer(s)"); no-effect clicks only on already-active buttons and *Refresh selection*. MOE: 372 interactions, **0 JS errors**; no-effect clicks = *Refresh selection* and the background of three menu panels (not controls); failures are host-time conditions with messages (a repeated *Bake keys* keeps the same toast on screen). Stress: Home first failed (5/20) — found two real movements: the *Next* row came and went above the NOW tiles (fixed: one fixed-height line below them) and Build Grid's one-time scroll to its panel happened mid-click (the stress test now waits for a scroll to finish, as a person does) → **20/20 on every view, Bento and Glass**. Wine install 0.43.0. **Preview (Chromium), not After Effects** — CEP 12 is Chromium 99 and every CSS rule used works there |
| Every button (v0.42.0) | `node tools/audit-ui.js kit` (Motion Kit with *Bake* in Clean up) + `node tools/audit-ui.js home@tkeys` (Keys tab with *Bake keys*) + the full `home` audit stopped at 300 clicks (it had already clicked *Bake keys*) + `npm run stress` + `tests/bake.test.js` (7: plan maths; a swept, coloured 6-item grid baked from its null = the live rig at every frame (≤ 0.005, colour ≤ 0.0005), smart keys < half the samples, restore = the same expressions; one key per sample every 2 frames; a trail baked from its null, keys under the copies restored, source untouched; MOE rigs vs every expression; refusals before any change; UI + Arabic words) + `tests/selftest.test.js` (the bake check passes on the mock, 16 checks) | Kit: 119 interactions, **0 JS errors**, 1 no-effect click (*All*, already active). Keys tab: 476 interactions, **0 JS errors**; 22 tool failures, all host-time conditions with a clear message (e.g. *Bake keys* with no MOE rig selected: "No MOE expressions on the selection"); no-effect clicks only on already-active buttons and *Refresh selection*. Home (partial): 300 interactions, 0 JS errors. Stress 20/20. A Spring grid in the mock: 434 keys for 1,440 samples, worst 0.0013 from the live rig. Wine install 0.42.0. **Mock / preview, not After Effects** — the Self-Test's bake check covers it in AE; the owner's AE report is still pending |
| Every button (v0.41.0) | `node tools/audit-ui.js layout` (Clone mode with Echo / Ghost / Spin Trail and their Inspectors) + `node tools/audit-ui.js diagnostics` (the self-test, now 15 checks, run from Start) + `npm run stress` + `tests/clone.trail.test.js` (4: a 5-copy trail on a keyframed layer = `trail.js` at 4 times for position / scale / rotation / opacity, live Delay, restore; parented source follows its comp point; refusals; tiles) + `tests/selftest.test.js` (the trail check passes on the mock) | Layout: 293 interactions, **0 JS errors**, 0 dead, 1 covered click (*Pin*, as before). Diagnostics: 6, 0 errors. Stress 20/20. Wine install 0.41.0. **Mock / preview, not After Effects** — the Self-Test's trail check covers it in AE; the owner's AE report is still pending |
| Every button + Self-Test (v0.40.0) | `node tools/audit-ui.js diagnostics` (Check in After Effects → Start ran the whole self-test in the preview) + `node tools/audit-ui.js layout` (re-run for v0.39's Sweep / Reset fix) + a Playwright run of the self-test from Diagnostics + `npm run stress` + `tests/selftest.test.js` (4: all 14 checks on the mock, user comp untouched, test comp + project items cleaned; an injected `applyAt` fault fails the effector check (~10 %); a failing tool fails only its check; the card) | Diagnostics: 6 interactions, **0 JS errors**, 0 dead (Start ran `selftest.begin` … `selftest.end`). Layout: 293 interactions, **0 JS errors**, **0 dead** (the v0.39 Sweep / Reset fix holds), 1 covered click (*Pin*, as before). Self-test in the preview: 13 pass, 1 info (speed), test comp removed, user comp active again. Fixed during testing: the status badges were hidden (class name shared with library tiles). Stress 20/20. Wine install 0.40.0. **Mock / preview only — the self-test exists to be run by the owner in After Effects 2025; no AE results yet** |
| Every button (v0.39.0) | `node tools/audit-ui.js layout` alone (every Effector Inspector with the Live Preview, its Sweep / Reset / Use my grid, the Grid Builder preview for Points / In Place) + a targeted Playwright run (drag the null, Sweep, Reset, Use my grid on a built radial grid) + `npm run stress` + `tests/cloner.preview.test.js` (4: still null = `effectors.applyAt` for 4 falloffs / types, a jump overshoots and settles, Inertia trails, bounded history, sweep / grab, own-grid sizing, wiring) | Audit: 274 interactions, **0 JS errors**, 0 error toasts, 1 covered click (*Pin*, as before); it found **2 dead clicks** (Sweep, Reset changed only the canvas) → fixed: the preview label and Sweep (on / off) now show the null's state, Reset is disabled at rest; the targeted run then saw every state change, 0 JS errors (full audit re-run with v0.40). Also fixed during testing: a click slid the null instead of jumping; *Use my grid* read positions before expressions (now `props.values`). Stress 20/20. Wine install 0.39.0. **Preview + mock host, not After Effects** |
| Every button (v0.38.0) | `node tools/audit-ui.js layout` alone (Effectors mode with Noise Grow / Noise Flicker / Image Grow / Image Reveal and their Inspectors with Field speed / Field layer) + screenshots at 420 px + `npm run stress` + `tests/field.effector.test.js` (4: Noise Field mock = `effectors.js` at three times, drift with a still null, hard edge at Softness 0; Image field from a gradient layer picked from the selection = reference, brighter → bigger, Clone Colour tint follows the brightness, restore keeps the map; no layer → refused; tiles) | 281 interactions: **0 JS errors**, 0 error toasts, 0 dead. 1 covered click: *Pin* (as in v0.32–0.37); 17 *Your grid* controls not found after an earlier click changed the selection. Stress 20/20. Wine install 0.38.0. **Preview + mock host, not After Effects** — the mock's sampleImage reads a procedural pixel function; sampleImage speed on big grids / video and Spring + Image are unverified |
| Every button (v0.37.0) | `node tools/audit-ui.js layout` alone (Clone mode with Clone on Points / Text Cloner / Letters Rise and their Inspectors, Split text field) + screenshots at 420 px + `npm run stress` + `tests/object.text.cloner.test.js` (6: Points = `layouts.place` incl. facing, Point Offset live, restore, refusals; Text Cloner words centred on 2 lines and Arabic RTL right-justified at 50 % — every piece's comp box = its word in the original, In Place read-back by comp boxes; Letters Rise + a sweeping effector; keyed text refused; tiles) | 275 interactions: **0 JS errors**, 0 error toasts, 0 dead. 1 covered click: *Pin* (as in v0.32–0.36); 15 *Your grid* controls not found after an earlier click changed the selection. Stress 20/20. Wine install 0.37.0. Found and fixed during testing: an In Place grid moved the whole text by the null's position (setParentWithJump keeps values) — the null is now anchored on its position and the read-back compares comp boxes. **Preview + mock host (simple text metric), not After Effects** — real glyph bounds, kerning across words, mixed styles and a rotated source are unverified |
| Every button (v0.36.0) | `node tools/audit-ui.js layout` alone (Effectors mode with Aim / Look Near / Beat Pulse / Beat Wave and their Inspectors) + screenshots at 420 px + `npm run stress` + `tests/target.audio.test.js` (5: Target aims mock = `effectors.js` at 4 times with the +X axis on the effector, Target + Spring swings and settles, Audio through a mocked Convert Audio to Keyframes — one `MOE Audio · <layer>` at the bottom, Audio Max = loudest frame, scale = reference with per-item delay, reuse, restore; no sound → refused) | 261 interactions: **0 JS errors**, 0 error toasts, 0 dead. 1 covered click: *Pin* (as in v0.32–0.35); 16 *Your grid* controls not found after an earlier click changed the selection. Stress 20/20. Wine install 0.36.0 (below). **Preview + mock host, not After Effects** — Convert Audio to Keyframes is mocked: its real menu name, where AE adds the layer and speed on long tracks are unverified |
| Every button (v0.35.0) | `node tools/audit-ui.js layout` alone (Effectors mode with Spring Grow / Jelly / Inertia / Bounce Up and their Inspectors with Spring, Frequency, Decay) + screenshots at 420 px + `npm run stress` + `tests/spring.effector.test.js` (5: step response, bounded window ≤ 60 samples / 3 s, mock-evaluated items = `effectors.js applyAt` at 7 times on a sweep, overshoot past the direct result and swing past the rest, Inertia never overshoots, effectors without Spring controls unchanged, tiles) | 258 interactions: **0 JS errors**, 0 error toasts, 0 dead. 1 covered click: *Pin* while the inline Inspector moved rows (as in v0.32–0.34). Stress 20/20. Wine install 0.35.0 OK. **Preview + mock host (2D), not After Effects** — the speed of the spring expression on big grids and `toComp` / `fromComp` with a time argument are unverified in AE |
| Every button (v0.34.0) | `node tools/audit-ui.js layout` alone (Clone mode with Colour Cycle / Gradient / Random, Effectors with Shrink and Tint, their Inspectors) + screenshots at 420 px + `npm run stress` + `tests/clone.colour.test.js` (4: Fill colours mock-evaluated = `effectors.js` for every mode, live palette change, soft sphere and linear tint at three times, update in place, restore) | 250 interactions: **0 JS errors**, 0 error toasts. 1 covered click: *Pin* while the inline Inspector moved rows (as in v0.32–0.33, not reproducible). **Preview + mock host (2D), not After Effects** |
| Every button (v0.33.0) | `node tools/audit-ui.js layout home@moe` alone (Layout & Grid with Clone / Effectors modes and their Inspectors, Layer › Arrange · Clone · Effectors switch) + screenshots at 420 px + `npm run stress` + `tests/cloner.effectors.test.js` (6: every effector type and falloff, mock-evaluated expressions = `features/grid/effectors.js`) | 450 interactions: **0 JS errors**. Error toasts are correct refusals on the sample comp (a layer with its own rotation expression is not overwritten without *Replace existing*; Open Folder / Open Pre-comp). 1 covered click: *Pin* while the inline Inspector moved rows (as in v0.32, not reproducible). The tests found Random giving near-equal values to neighbour items (seeded LCG) → fixed with a hash before release. **Preview + mock host (2D), not After Effects** |
| Every button (v0.32.0) | `node tools/audit-ui.js animate compositing shapes quick layout` alone (modes, inline Inspector under the clicked row, icon rows, one-line filters, Shapes inline settings, Quick Bar rows) + screenshots at 300 / 420 / 700 px of every library page, Shapes, Quick Bar + `npm run stress` + `tests/library.pages.test.js` (5) | 700 interactions: **0 JS errors**. 9 error toasts are the tools' own refusals on the sample selection (Screen Key: no screen colour; Open Folder: project not saved; Open Pre-comp; Delay: nothing animated) — correct. 2 covered clicks: *Pin* while the inline Inspector moved rows (not reproducible: the button is on top), *Screen Key* under the Assistant button on the All tools tab → fixed (64 px room at the end of pages without the sticky bar), checked. Stress 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.31.0) | `node tools/audit-ui.js home@moe home home@glass` alone (merged groups: Animate In / Out / Draw On switch, Keyframes & Loops, Flip pair, Sliders, Key & Color, Deliver & Project; compact Motion Control) + screenshots of all six MOE tabs and 15 pages at 420 px, Bento / Glass at 420, MOE at 300 / 700 + `npm run stress` + `tests/space.content.test.js` (6) | 250 interactions: **0 JS errors**, 0 click errors, 0 error toasts (partial per view: 100 / 50 / 100, audit time cap). No orphan tile, no empty Recent row. Stress 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.30.1) | `node tools/audit-ui.js home home@glass kit` alone (Motion Control with the filled rail and named Ease Copy) + screenshots at 300 / 420 / 600 / 700 px in Bento, Glass, MOE and the docked Motion Kit + `npm run stress` + `tests/motion.control.test.js` (7) | 300 interactions: **0 JS errors**, 0 covered (partial per view: 100 each, audit time cap). No empty space beside the anchor at any width; nothing cut at 300 px. Stress 20/20. Installer under Wine: in-place 0.30.0 → 0.30.1. **Preview + mock host, not After Effects** |
| Every button (v0.30.0) | `node tools/audit-ui.js home home@glass home@moe kit` (Motion Control on top of Bento NOW, the Glass Now card and MOE tabs, the Motion Kit) run alone + a Playwright run of Copy ease → Paste ease on the preview mock (2 segments copied, 7 keys pasted, verified) and the Next row + the shortcut script + `npm run stress` + `tests/motion.control.test.js` (6) | 500 interactions: **0 JS errors**, 0 covered. Runs cut by the audit time cap — partial per view (Bento 100, Glass 150, MOE 150, Motion Kit 100). Shortcuts 18/18. Stress 20/20. Installer under Wine: in-place 0.29.0 → 0.30.0, one folder, no `.debug`. **Preview + mock host, not After Effects** |
| Every button (v0.29.0) | `node tools/audit-ui.js` on Bento / Glass / MOE home, Quick Bar (Customize), Animate, Expressions, Settings — run alone after a first run was spoiled by running the stress test and the Wine install at the same time (page loads timed out) + a Playwright shortcut script (Ctrl+K, Ctrl+Space, `, Ctrl+1…5 incl. scroll position, Alt+1 / Alt+4 / Alt+9, ?, Esc) + `npm run stress` + `tests/fewer.test.js` (5) | 850 interactions: **0 JS errors**. Found and fixed: on library pages the assistant button covered the sticky **Apply** button (Expressions: Wiggle, Wiggle X) → it sits above the Apply bar now (checked in Bento, Glass, MOE); Ctrl+4 (Finish) lit Design after the jump because the page cannot scroll Finish to the top → the jumped-to stage stays lit while on screen. Runs were cut by the audit time cap — partial per view (Bento / Glass home 50, MOE home 100, Quick 150, Animate 150, Expressions 150, Settings 50). Shortcuts 18/18. Stress 20/20. Installer under Wine: in-place 0.28.0 → 0.29.0, removed files gone, no `.debug`. **Preview + mock host, not After Effects** |
| Every button (v0.28.0) | `node tools/audit-ui.js home home@assist home@learned home@glass home@glook home@moe` (Bento home with stages + Power cards, the Assistant open, cards learned, Glass with its five stage spaces, MOE) + re-run of `home@assist` after the fix + a Playwright shortcut script (Ctrl+K, Ctrl+Space, `, Ctrl+1…5 incl. scroll position, Alt+1 / Alt+4 / Alt+9, ?, Esc) + `npm run stress` + `tests/workflow.home.test.js` (11) | 782 interactions: **0 JS errors**, 0 covered after the fix. Found and fixed: the open Assistant sheet floated over the page and covered 17 controls → it is now a drawer at the bottom and the page shrinks above it (re-run: 150 clicks, 0 covered); Ctrl+1…5 lit the wrong stage chip while the page was still scrolling → the chosen chip holds during the jump; *Send* with an empty box did nothing → it focuses the box and says what to type. Every run was cut by the 28-min (and 16-min) audit time caps — partial per view (home 150, assist 150, glass 150, Glass › Design 132, learned 100); the MOE run produced no rows before the cap. Shortcuts 18/18. Stress 20/20. Installer under Wine: in-place upgrade 0.27.0 → 0.28.0, one folder, no `.debug`. **Preview + mock host, not After Effects** |
| Every button (v0.27.0) | `node tools/audit-ui.js looks home@bento home@moe glook` (Looks & Glass with the 7 Thick looks and their Inspector, Bento / MOE home, the Glass style's Look space) + `npm run stress` + Playwright: Prism tile → Inspector → *Make Thick Glass* on the preview mock → 9 layers + map, all checks ✓ + `tests/glass.thick.test.js` (9) | 681 interactions: **0 JS errors**, 0 dead, 0 covered. Expected refusals only (Open Folder, Open Pre-comp, Grid tiles on the fixture). Bento (150) and MOE (200) runs were cut by the 28-min audit time cap — partial. Found and fixed: the dev preview hard-coded *seen version* 0.26.0, so the What's new sheet covered every page in the audit (test setup, not the panel); the Inspector label *One glass for all* was cut at 420 px → *One piece*. Stress 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.26.0) | `node tools/audit-ui.js brand@seed home@bento home@moe backgrounds` (Brand page with a client: Apply brand / Brand whole comp / Brand ease / Make backgrounds; Bento NOW with the brand tile; MOE sidebar with drag reorder; Backgrounds with custom brand presets in Mine) + `npm run stress` + `LAYOUT=moe` + Playwright: import → 3 backgrounds in Mine (rendered in the client colours) → Apply brand verified on the selection → brand tile in NOW; drag reorder in the MOE sidebar saved to the Quick Bar + `tests/brand.action.test.js` (Apply Whole Brand on the AE mock incl. full restore) | 1,208 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow**. Expected refusals only (Open Folder, Open Pre-comp, Grid tiles on the fixture, Screen Key). Found and fixed: readiness ran `prepare` without services (brand tools said "Choose a client"); Mine background tiles showed the original palette; `bgDraw` could not draw a custom palette. Stress 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.25.0) | `node tools/audit-ui.js home@bento home@glass home@moe brand` (Bento with pins / folds / index, Glass with the Now fold and capsule, MOE with its sidebar — every menu by object and every shortcut — and the Brand page with *From website / PDF*) + `npm run stress` (Bento is now the default) + `LAYOUT=glass|moe node tools/stress-ui.js` + Playwright: MOE sidebar narrow / wide, Bento pin / fold, Glass fold / Ctrl+3 / Electric accent, Brand import → review → save (demo site and canned Claude answer) + `tests/brand.import.test.js` (mocked web / Claude / AE) | 1,108 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow**. Expected refusals only (Open Folder, Open Pre-comp, Grid tiles on the fixture, Screen Key); no effect: Refresh selection, empty Plan, a click on an open MOE menu's background. Stress 20/20 in all three styles. **Preview + mocks — no real website, PDF, Claude call or After Effects** |
| Every button (v0.24.0 styles) | `node tools/audit-ui.js home@glass home@glook home@apple home@aplayer home@bento` (Glass: Now card + Motion and Look spaces + capsule; Apple: root + Layer category; Bento: the whole page) + `LAYOUT=glass|apple|bento node tools/stress-ui.js` + Playwright 10-task click benchmark (Classic 22 clicks / 678 px scroll, Glass 21 / 1,517, Apple 18 / 1,049, Bento with its index 18 / 543) + screenshots dark / light, 340 / 420 px | 1,206 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow**. Expected refusals as in Classic (Open Folder, Open Pre-comp, Grid tiles on the fixture with the user's own Rotation expression — same message, checked by hand in Apple and Classic, Screen Key). Found and fixed: Bento index chips gave no visible feedback (now marked); kit block titles repeated inside Apple cards and Bento tiles; empty caption rows in Bento. Stress 20/20 in all three (Bento home 12 % busy — the whole page is drawn). **Preview + mock host, not After Effects; backdrop blur not measured inside AE** |
| Every button (v0.23.0) | `node tools/audit-ui.js home@tkeys home@tanimate home@tlayer home@tdesign home@teffect home@tcomp kit` after the design system (new sizes, Lucide icons, tiers, restyled rigs / links / menus) + Playwright measurement of every control in the six tabs before / after + light 340 px / midnight 420 px screenshots | 1,747 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow** at 340 / 420 / 600 / 900 px (fixed on the way: long group titles wrapped at 340 px, the Align ↔ ↕ glyph overflowed its 12 px box). Small targets (< 24 px) are the same kinds as before: the tab ▾ (right-click on the tab does the same) and the inner segments of the 24 px Ease / graph controls. Refusals are the expected ones (Open Folder, Open Pre-comp, Grid tiles on the fixture, Screen Key). Contrast 108 / 108 (new: text on raised and elevated surfaces). Stress 20/20. **Preview + mock host, not After Effects; Windows display scaling not tested** |
| Every button (v0.22.0) | `node tools/audit-ui.js home@tkeys home@tanimate home@tlayer home@tdesign home@teffect home@tcomp` with ▸ Recent filling as the audit runs (it clicks the new Recent items, *Clear* and every ▾ menu from every tab) + Playwright: Recent row height unchanged when it fills, ↓ / Alt+↑ / ← / → on group headers, drag *Arrange* above *Recent*, order kept per tab, *Reset group order* from ▾ | 1,612 interactions: **0 JS errors**, 0 unnamed controls, 0 overflow at 340 / 420 / 600 / 900 px. Refusals are the expected ones (Open Folder, Open Pre-comp, Grid tiles on the fixture, Screen Key) — more of them only because each ▾ menu is now reached from every tab; no effect: Refresh selection, empty Plan. Stress 20/20. The preview stores data in memory, so "kept after restart" is covered by the store tests, **not** by a real AE restart (checklist 145). **Preview + mock host, not After Effects** |
| Every button (v0.21.0) | `node tools/audit-ui.js home@tkeys home@tanimate home@tlayer home@tdesign home@teffect home@tcomp` after the tab ▾ quick menus + Playwright 12-task click benchmark Classic vs MOE ★ (420 px, comp HERO_Title, keys selected; shortest working route per task) + layout metrics of all six layouts | 768 interactions: **0 JS errors**, 0 unnamed controls, 0 overflow at 340 / 420 / 600 / 900 px. Expected refusals as in v0.20 (Open Folder, Open Pre-comp, Grid tiles on the fixture, Screen Key with no screen colour); no effect: Refresh selection, empty Plan. Benchmark: Classic 19 clicks, MOE ★ 20. Stress 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.20.0) | `node tools/audit-ui.js home@tkeys home@tanimate home@tlayer home@tdesign home@teffect home@tcomp` (all six tabs of the new default Classic layout: tabs, ≡ menu, search, every group twirl, action, tile, link) + `npm run stress` (Home now clicks Classic actions / tiles) | 768 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow at 340 / 420 / 600 / 900 px**. Refusals are the expected ones with clear messages: *Open Folder* (unsaved project), Grid tiles (fixture Title has the user's own Rotation expression → *Replace existing*), *Screen Key* (no screen colour in the fixture), *Open Pre-comp* (no pre-comp selected). Found and fixed: tab id `animate` collided with the Motion presets page (stress); *All N ›* links 17 px tall → 24 px. Stress 20/20 stable. **Preview + mock host, not After Effects** |
| Every button (v0.19.0) | `node tools/audit-ui.js layout layout@gridsel` (Layout & Grid library + a built grid with its null selected → the "Your grid" panel: Layout / Morph To / Orient chips, Morph slider, sort buttons, ↑ / ↓, tweak) + Playwright on the panel (Layout chip → ring, Morph 50, Reverse, ↓, drag 3 → 1, Twist on selected only) + `npm run stress` | 349 interactions: **0 JS errors, 0 dead clicks, 0 tool failures**; 96 panel controls clicked. Found and fixed: the panel's tip line overflowed narrow panels (342 px at 340); every slider's fill ignored its value (CSS variables dropped by `h()`). Stress 20/20, stable. **Mock host, not After Effects** |
| Every button (v0.18.1 tiles) | `node tools/audit-ui.js backgrounds` after hover-moving tiles + palette tiles keeping your motion + event-based hover; `npm run stress`; Playwright: hovered tile changes between frames, still when the mouse leaves, Mesh + Orbit + Cycle survive a palette click | 396 interactions: 0 JS errors, 0 dead clicks, 0 tool failures, 0 overflow at 340–900 px. Stress busy on Backgrounds 5 % (was 64 % before the per-frame `require()` fix). **Preview + mock host, not After Effects** |
| Every button (v0.18.0) | `node tools/audit-ui.js backgrounds` (every palette tile, filter, Motion / Colours chip, slider and Add Background) + Playwright: the preview canvas changes between frames, chips switch, Add Background with Mesh + Swirl + Pulse on the mock comp passes its 13 checks | 396 interactions: **0 JS errors, 0 dead clicks, 0 tool failures**, 0 overflow at 340 / 420 / 600 / 900 px; all 12 Motion / Colours chips clicked, each changes the choice. Small target: the existing *Advanced* toggle. **Preview + mock host, not After Effects** |
| Every button (v0.17.0) | `node tools/audit-ui.js home@moe` (Home in the MOE ★ layout, every menu and its items, Quick Bar, tabs) + Playwright: MOE × 3 demo comps × 340 / 420 / 640 px, every menu / tab / card / crumb (82 clicks) | 426 interactions: **0 JS errors**, 0 unnamed controls, **0 overflow and no small targets in the new rows at 340 / 420 / 600 / 900 px**. Expected refusals and no-effect clicks are the same as v0.16 (Open Folder, Open Pre-comp, Grid / Ring / Honeycomb / Spiral on the fixture, Refresh selection, empty Plan, a menu's background). **Preview + mock host, not After Effects** |
| Every button (v0.16.0) | `node tools/audit-ui.js home@hub home@bar home@workspace` (Home in each of the three new layouts, incl. every Command Bar menu and its items) + Playwright: 3 layouts × 3 demo comps × 340 / 420 / 640 px, every tab / sub-tab / card / crumb / menu clicked (122 clicks) | 950 interactions (Hub 297, Command Bar 335, Workspace 318): **0 JS errors**, 0 unnamed controls, **0 overflow at 340 / 420 / 600 / 900 px**. Found and fixed before the release: right-hand menus opened past the panel edge, Esc did not close a menu, tab rows / menu row / context bar overflowed at 340–420 px, empty tab buttons at 340 px, the "AI" menu 18 px wide, no route to Motion presets from the Command Bar. Expected refusals (same as v0.15): *Open Folder* (unsaved project), *Open Pre-comp* (no pre-comp selected), *Grid / Ring / Honeycomb / Spiral* (fixture Title has the user's own Rotation expression); no effect: *Refresh selection* (nothing changed), Copilot *Plan* with an empty request, a click on a menu's empty background. Remaining small targets (< 24 px) are the existing Ease / Align segmented controls, unchanged from v0.15. `npm run stress` (current layout): 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.15.0) | `node tools/audit-ui.js home kit` on the Smart Home | 449 interactions (Home 322, Kit 127): 0 JS errors, 0 unnamed controls, 0 overflow at 340 / 420 / 600 / 900 px. Expected refusals: *Open Folder* (unsaved project); *Grid / Ring / Honeycomb / Spiral / Fan* from the focus card refuse because the fixture's Title layer carries the user's own Rotation expression (the message offers *Replace existing*). `npm run stress` now clicks the focus-card buttons on Home: 20/20. **Preview + mock host, not After Effects** |
| Every button (v0.14.1) | `node tools/audit-ui.js home kit` after per-segment curves, folding blocks, grouped Toolbox and the Quick Bar Fit mode | 448 interactions (Home 321, Kit 127): 0 JS errors, 0 unnamed controls; found a 6 px overflow at 340 px (Ease header) and the +N pop-up covering its button — both fixed in 0.14.1, overflow re-measured 0 at 340 / 420 / 600 / 900 px. Expected refusals as in v0.13. **Preview + mock host, not After Effects** |
| Every button (v0.13.0) | `node tools/audit-ui.js home kit` after the graphs / presets / Align rework | 435 interactions (Home 308, Kit 127): 0 JS errors, 0 unreachable or unnamed controls, 0 overflow. 4 flagged, all expected: *Open Folder* refuses on an unsaved project, *Grid* / *Ring* refuse layers that already carry the user's own expressions, *Refresh selection* with nothing changed shows no visible effect. Small targets left: segmented buttons 20 px high (Both / Value / Speed, Sel / Key / Comp), as before. **Preview + mock host, not After Effects** |
| Every button (v0.10.0) | Same audit, 23 views incl. Home (kit blocks) and the Toolbox | 3,112 interactions: 0 JS errors, 0 unreachable, 0 overflow. Found: kit segmented controls under 24 px and a silent click on the source line with no keys — both fixed in 0.11.0. **Preview + mock host, not After Effects** |
| Every button (v0.9.0) | Same audit, now 22 views incl. the new *Ease Curves* and *Anchor & Align* sections + `tests/transform.test.js` (Bézier maths, anchor with scale + rotation, keyed position shift, align / distribute, ring / row clone, Ease Curve speeds + influences, restore of each; UI wiring and every new thumbnail) + browser flow: drag a curve handle, Apply Curve, Set Anchor, Clone tile | 2,831 interactions: 0 JS errors, 0 unreachable; 1 overflow found and fixed (curve row at 340 px). The one new "dead" click is the anchor picker's already-selected point (no change expected). Other failures are the known host-time conditions. **Preview + mock host, not After Effects** — checklist 87–95 |
| Updater over HTTPS | Real Node HTTPS download from a local self-signed server (redirect, progress, SHA-256, oversize cut-off) | Pass |
| **Inside After Effects 2025** | — | **Not run yet** |

What the mock proves: our logic, argument handling, ES3 syntax, undo-group balance, verification and restore paths.
What it does not prove: real AE behaviour (timing of `expressionError`, selection order, CEP loading, Node in CEP, DPAPI, network from AE).

## Automated tests (npm test)

- ✅ Request shape: structured output, cached system prompt, fallback, key only in header
- ✅ System prompt is deterministic (prompt-cache friendly)
- ✅ Plan schema only allows AI-callable tools
- ✅ Copilot: plan validated → approved → executed → verified → rolled back
- ✅ Copilot: hallucinated tools and bad args are rejected before approval
- ✅ Plan schema stays compact: no per-tool variants (API "compiled grammar is too large")
- ✅ Copilot: args_json is parsed and re-validated locally; broken JSON and unknown keys are refused
- ✅ Copilot: agent-origin changes need approval
- ✅ API failures: no key, 401, refusal, truncation, retry on 429, offline
- ✅ Cost monitor: pricing math and monthly budget gate
- ✅ AI disabled in settings: AI blocked, local tools unaffected
- ✅ Expression Assistant returns code for diff without touching the host
- ✅ AT1 Analyze: known mean colour, probe removed, project unchanged
- ✅ AT2 Analyze: detects warm cast and black/white points on a gradient
- ✅ AT3/AT4 Grade neutral: identity Channel Mixer, re-run updates in place
- ✅ AT5 Grade auto balance: measured warm mean maps to neutral grey
- ✅ AT6 Restore: removes a created grade; restores previous values after an update
- ✅ AT7 Match Color: target stats transferred to reference; MOE Match placed before MOE Grade
- ✅ AT8 Match Color blocked: reference = target, missing, or not visible now
- ✅ AT9 Screen Key: samples green, builds Keylight → Cleaner → Spill → Choke, no duplicates on re-run
- ✅ AT9b Screen Key goes before an existing MOE Grade
- ✅ AT9c Screen Key: no screen visible → clear error, nothing added
- ✅ AT10 Screen Key blocked on layers with a user keyer, and on null/camera layers
- ✅ AT11 Unresolvable parameter: no effect left behind, error lists the parameters
- ✅ AT12 Non-English parameter names resolve by match-name convention and are flagged
- ✅ AT13 Permission: modify.effects Off blocks; Copilot origin needs approval
- ✅ AT14 Look from Words: sends measured stats, validates/clamps values, never writes; offline is clean
- ✅ AT15 Copilot plans with compositing.grade and the plan validates
- ✅ AT16 Backwards compatibility: old settings file gains the new scope; existing tools unchanged
- ✅ Adjustment layers: manual grade allowed, auto options blocked
- ✅ Colour math: transfer, saturation and contrast behave as documented
- ✅ effects.ensure rolls back its own changes when a later layer fails
- ✅ Conflict: keyed layers are measured after the key (subject only), with MOE Grade/Match bypassed
- ✅ Conflict: Match Color refuses an unkeyed green-screen layer, writes nothing
- ✅ all built-in tools pass registry validation
- ✅ registry rejects incomplete or unsafe definitions
- ✅ search ranks name matches first
- ✅ schema: defaults, coercion, bounds, unknown keys
- ✅ permissions: agent can never modify silently; deny wins
- ✅ context requirements produce human reasons
- ✅ logger scrubs API keys
- ✅ host literal is ASCII-only and ES3-safe
- ✅ Apply expression: applied + verified, checkpoint restores originals
- ✅ Apply expression: engine error → reverted and reported as failed
- ✅ Validate: reports syntax errors and leaves the property unchanged
- ✅ Inspect and Remove
- ✅ Expression Assistant works offline-safely: clear error, no host change
- ✅ Green prompt rules are enforced even when the AI text forgets them or asks for another background
- ✅ Green prompt via Claude (mocked HTTP): enforced and returned with keying advice
- ✅ Import & Key: generated file imported at the playhead, fitted and keyed (Keylight chain); restore removes it
- ✅ Glass: adjustment matted to the source + linked tint/rim/shadow; controls drive the effects; restore
- ✅ Glass Look: switches controls on an existing glass
- ✅ Layouts: rectangular, snake, columns order, honeycomb offset (pure)
- ✅ Layouts: radial ring / sphere radius / phyllotaxis are geometric
- ✅ Layout guides: columns, gutters, margins and cells
- ✅ Grid build (rect): null + controls + live expressions; mock-evaluated positions equal the JS preview; restore is exact
- ✅ Grid build: radial with face-center, random order, animate-in keys on Build (Rise style)
- ✅ Grid build: sphere makes items 3D and restores them to 2D
- ✅ Grid build: path mode follows a shape path (points evaluated on the path)
- ✅ Grid build: refuses to overwrite your expressions unless "Replace existing", and leaves no null behind
- ✅ Grid remove + freeze
- ✅ Layout guides + Place in Cells (keyframes kept, measured centres)
- ✅ host loads and answers ping
- ✅ context.get reads only the selection, with stable addresses
- ✅ context.get with no project / no comp returns empty context, not an error
- ✅ unknown host op is rejected
- ✅ arguments cannot inject ExtendScript
- ✅ stale address is detected by matchName verification
- ✅ comp switch between read and write is refused
- ✅ Planner: roles — background, band, pinned, content, skip
- ✅ Planner: Fit / Fill / Keep are one uniform map for every layer
- ✅ Planner: smart 16:9 → 9:16 keeps the logo top-left, CTA bottom-right, stacks headline above product, BG covers
- ✅ Planner: overrides and Claude layout are applied and clamped
- ✅ Adapt: 16:9 → 9:16 as a new comp keeps every keyframe, original untouched, verified by measurement; restore removes the copy
- ✅ Adapt: in place with rig nulls — layers parented to MOE Adapt rigs, values untouched; restore is exact
- ✅ Adapt: in place direct — restore puts values, keys and eases back
- ✅ Adapt: a full-frame layout pre-comp is adapted inside a copy and swapped in
- ✅ Adapt: same size is refused; custom size validated
- ✅ Smart Ease: correct dimension count per value type, verified by read-back
- ✅ Smart Ease: HOLD sides are preserved, not converted
- ✅ Smart Ease: checkpoint restores exact previous ease and interpolation
- ✅ Smart Ease: invalid params never reach the host
- ✅ Smart Ease: blocked when no keyframes selected
- ✅ Stagger: frame-exact at 23.976 fps
- ✅ Stagger: frame-exact at 24 fps
- ✅ Stagger: frame-exact at 25 fps
- ✅ Stagger: frame-exact at 29.97 fps
- ✅ Stagger: frame-exact at 30 fps
- ✅ Stagger: frame-exact at 50 fps
- ✅ Stagger: frame-exact at 59.94 fps
- ✅ Stagger: frame-exact at 60 fps
- ✅ Stagger: selection order and reverse order
- ✅ Stagger: random order is reproducible with a seed
- ✅ Stagger: locked layers are skipped and reported
- ✅ Stagger: keyframes move with the layer, and restore puts them back
- ✅ Stagger: large selection (300 layers) completes in one host call
- ✅ Context limit: selections beyond maxLayers are truncated and flagged
- ✅ History records verified runs
- ✅ store: atomic JSON docs, jsonl logs, corrupt file recovery
- ✅ secrets (non-Windows fallback): stored outside source, mode 0600, clearable
- ✅ Reverse keyframes: times mirrored inside the span, values swapped; restore rebuilds
- ✅ Clone & Mirror keys at the playhead (out animation)
- ✅ Flip horizontal negates scale on value/keys; restore flips back
- ✅ Quick Animate: slide in right→left off-screen ends at the current pose; fade out; restore
- ✅ Trim Paths travel: MOE Trim added, End and Start keyed with lag; restore removes it
- ✅ Typewriter on Arabic text uses Words; Counter writes a live Source Text expression
- ✅ Parent to Null, Select Same Property, Pre-compose, Separate X/Y, Duplicate deep, Reveal, Purge
- ✅ Quick expressions: wiggle on natural target, wiggle X keeps Y, blink, loops need keys, live controls
- ✅ recipe validation: binds params, rejects unknown tools/params/non-callable tools
- ✅ recipe save → preflight → run (no AI needed) → history
- ✅ Tool Factory draft conversion keeps Claude output untrusted
- ✅ Copilot plan → saved recipe
- ✅ Brand store: create, validate, update, export/import, delete
- ✅ Brand colour → text fill, shape fill + stroke, solid via MOE Brand Fill (solid source untouched); restore
- ✅ Brand colour → selected COLOR property wins over layer targets
- ✅ Brand font auto: Arabic text → Arabic font + RTL; English → English font; keyframed Source Text at CTI; missing font refused
- ✅ Palette extraction (k-means) and fonts.list with Arabic detection
- ✅ FFX parser reads all four owner presets exactly
- ✅ Built-in Signature presets match the decoded owner files
- ✅ Animate Text builds the animator at CTI; Out ends at layer out point; re-apply replaces; restore removes
- ✅ Arabic text: character presets switch to Words; distance & direction controls
- ✅ Imported .ffx: stored in the library, previewable, applied via applyPreset to exactly the selected text layers
- ✅ Preview engine: hidden at start, revealed at end, words reveal in order
- ✅ Proximity: effector + controls created, combined expressions per property, engine-valid, restore removes everything
- ✅ Proximity: reuses a selected effector, protects user expressions, rejects contradictory features, 3D-only features skipped on 2D
- ✅ Proximity remove (selected / all) and Center Anchor keeps the layer in place
- ✅ Select: types, filters, modes, search, same-as, labels, invert, history
- ✅ Select tool (Copilot) and layer switches with restore
- ✅ Copilot catalog includes the new tools and context carries brands + preset ids
- ✅ Zoom maths: centre mode clamps so the frame stays covered; in-place keeps the point
- ✅ Focus Zoom on the selected layer: rig + Transform effect + keys; read-back at zoom-in; restore removes the rig
- ✅ Focus Zoom chains: a second zoom starts from the rig state (pan), restore removes only its keys
- ✅ Follow Zoom: anchor expression follows the target and is clamped
- ✅ Cursor Animator: cursor layer with travel/hold, pulse and ripple from a keyed null
- ✅ Studio: every tile is a registered tool with valid preset args
- ✅ Studio: every tool belongs to a section that exists in the sidebar
- ✅ Studio: thumbnail recipes draw without throwing (canvas stub)
- ✅ 34 × "UI module loads" (every panel UI file parses and loads)
- ✅ v0.6 SVG → AE Shape: absolute/relative lines, H/V, Z merge; cubic tangents relative to their vertex, S reflection, Q → cubic; arcs stay on the circle (< 0.01 px), compact arc flags; circle / rounded rect / line / polygon elements
- ✅ v0.6 every bundled Lucide icon (1,899) converts and stays inside its 24-grid box; search ranks the exact name first
- ✅ v0.6 Insert icon (line + pop): paths, round caps, stroke = size/12, scale keys, starts at the playhead; restore removes it
- ✅ v0.6 Insert native star: Polystar points / radii, fill colour; draw-on refused for fill-only shapes
- ✅ v0.6 Insert with draw-on (MOE Trim end 0 → 100) and duotone (35 % even-odd fill)
- ✅ v0.6 Unknown icon / bad colour refused before touching AE; every native primitive inserts and verifies
- ✅ v0.6 Background geometry; linear + grain + drift on a bottom `MOE Background` (Ramp colours read back, tagged drift expressions); mesh = 4-Colour Gradient; flat = no effect; restore removes the layer
- ✅ v0.6 Palette maths (cycle wraps, blend hits both ends, shuffle deterministic); 32 palettes valid; Colorize text + shape + footage, restore
- ✅ v0.6 Preset packs round-trip; unknown tools, bad args and junk skipped; appearance resolve; artwork for every section; banner copy; expressions (33, tagged, own numbers, no `undefined` in code); NEW badges; Home/Shapes sections

Expression maths: the mock now *evaluates* generated expressions (`tests/mock/ae-expr.js`) — Grid positions, Zoom follow, Glass links and Quick expressions are checked numerically, not only for syntax. This is still not the AE expression engine.

### Compositing module (v0.2.0) — acceptance tests from docs/features/COMPOSITING.md §7
| AT | Result (mock host) |
|---|---|
| 1 Analyze: known mean, probe removed, project unchanged | ✅ |
| 2 Cast + black/white detection | ✅ |
| 3–4 Neutral grade = identity mixer; re-run updates in place | ✅ |
| 5 Auto balance neutralises measured mean | ✅ |
| 6 Restore: created → removed, updated → previous values | ✅ |
| 7 Match: transferred mean = reference mean; Match before Grade | ✅ |
| 8 Match blocked (self, missing, not visible now) | ✅ |
| 9 Screen Key: sampled colour, chain order, no duplicates, placed before Grade, no-screen error | ✅ |
| 10 Blocked on user keyer / null / camera | ✅ |
| 11 Unresolvable parameter → nothing left behind, parameter dump | ✅ |
| 12 Non-English names → match-name fallback, flagged | ✅ |
| 13 Permission Off blocks; Copilot needs approval | ✅ |
| 14 Look from Words: stats sent, values clamped/validated, no writes, offline error | ✅ |
| 15 Copilot plan with compositing.grade validates | ✅ |
| 16 Old settings gain `modify.effects`; existing tools unchanged (all 56 earlier tests still pass) | ✅ |
| 17 UI preview Comp at 260/360/560 px, layer picker | ✅ (preview, not CEP) |
| Studio (v0.3.0): brand store/colour/font/palette, ffx parser vs owner files, built-in presets = decoded values, animator build/replace/restore, Arabic switch, ffx import + applyPreset selection, preview engine, proximity build/reuse/protect/remove/center-anchor, select types/modes/search/same/labels/history, Copilot context | ✅ (mock host) |
| Extra: host rollback on mid-call failure; keyed-layer measurement with bypass; unkeyed screen refused for Match | ✅ |

Mock limitations specific to this module: the mock's `sampleImage` averages a procedural image; its Keylight is a colour-distance threshold and its Channel Mixer applies the documented affine maths. Real Keylight quality, real Channel Mixer units, and real parameter names are **not** proven here.

## Installer runs (Wine 9.0, v0.6.1)
| Check | Result |
|---|---|
| `/S` install → files in `%APPDATA%\Adobe\CEP\extensions\tv.madtomato.moe.motionai`, `install.json`, no `.debug` | ✅ |
| `HKCU\Software\Adobe\CSXS.12\PlayerDebugMode = 1`; one Apps entry (name, version, publisher, icon, uninstall + quiet uninstall, size) | ✅ |
| Old MOE copy `moe-motion-ai-v0.5.0` (same bundle id) removed; `moe-motion-ai-backup` (other bundle id) and another panel kept | ✅ |
| User data folder `%APPDATA%\MOE Motion AI` untouched by install / update / silent uninstall | ✅ |
| Update 0.6.0 → 0.6.1: same folder, Apps version 0.6.1, a file that no longer exists in 0.6.1 is gone, installed files == staged files | ✅ |
| `/WAITAE` while a process named `AfterFX.exe` runs: waits (14 s) until it exits, then installs | ✅ |
| Silent uninstall: extension folder, Apps entry and tool folder removed | ✅ |
| Developer junction unlinked without touching its target | ⏳ not testable under Wine — Windows checklist 57 |

## UI preview scenarios (node tools/screenshot.js)
v0.6.1 Updates: Settings › Updates with a demo feed — update available (notes, size), downloaded and verified, scheduled for After Effects close.
v0.6 Premium: Home, Shapes & Icons (grid, search + duotone preview, insert + report, native shapes), Backgrounds (palette panel, mesh applied), Expressions "Auto", Animate "Ease", What's New, Shortcuts, About, Settings (Appearance + My Presets), Midnight + Violet, Light + Mint, save to My Presets, splash, narrow Home and Shapes.
v0.5 Studio: Animate (library, pick, double-click apply, All tools), Text, Layout & Grid (Ring, Wall Build applied + report), Looks & Glass (applied), Zoom & Focus, Expressions (tile, Editor), Deliver (board, per-format override, Create 3 comps), Compositing, Quick, Quick options popover, Brand, Select, Copilot, Settings, History, light theme, command search; narrow: Animate, Layout, Deliver at 380 px, compact 280 px.

Earlier scenario list (v0.4 and before): motion, motion-compact (260 px), motion-wide (560 px), expressions, copilot plan, copilot executed, expression assistant diff, tool factory draft, history after a run, settings, diagnostics, command palette, light theme, Text/Brand/Select/Proximity (v0.3), and v0.4: Quick section, Quick options popover, Quick Bar run, Grid preview, Ring preset, Grid built + verification, Adapt plan preview, Adapt run, Layout Guides, Focus Zoom map picker, Glass applied, one-click expressions — screenshots in `dev/screens/` (git-ignored). The AI scenarios use canned responses (`dev/demo-ai.js`, preview only).

## Host checklist (run on Windows 11 + After Effects 2025)
Record results here with AE version/build from the Diagnostics view.

1. `powershell -ExecutionPolicy Bypass -File tools\install-dev.ps1`, restart AE → *Window › Extensions › MOE Motion AI* appears and opens.
2. Diagnostics shows AE version, build, host module 0.1.0, runtime `cep-node`, Node v17.x.
3. Context strip updates when selecting layers / properties / keys (hover the panel).
4. Smart Ease on Position (spatial), Scale (3D), Opacity (1D), a Color property, a Shape path: graph editor shows the influence; one *Edit › Undo MOE: Smart Ease* reverts it; History › Restore reverts it exactly.
5. Smart Ease on a key with HOLD out-interpolation keeps HOLD.
6. Stagger at 23.976 and 29.97 fps: layers land exactly on frames; locked layer untouched; Undo reverts in one step.
7. Stagger order "Selection": does AE return `selectedLayers` in click order? (record)
8. Apply `thisComp.layer("Nope").position` → reported error and reverted (confirms `expressionError` is synchronous).
9. Validate a valid and an invalid expression → original expression unchanged.
10. Settings › Save key → `%APPDATA%\MOE Motion AI\secrets.dat` contains `"protection":"dpapi"`; Diagnostics shows no key in logs.
11. Copilot: "make the selected keys snappy" → plan → Approve → result verified → Roll back.
12. Disconnect network → local tools still work; AI shows "Cannot reach the Claude API".
13. 500+ selected layers: context read time acceptable; stagger completes.
14. Change AE brightness (Preferences › Appearance) → panel follows.

### Motion Control checklist (v0.30.0) — inside After Effects 2025
173. Select keys on a Title's Position (3 keys, different eases): Copy ease; select Scale keys on another layer; Paste ease — each segment gets its curve (Graph Editor), Edit › Undo and History › Restore bring the old ease back.
174. Copy one segment, paste on 5 segments of a long move: the same feel everywhere; Ease out only leaves the incoming handles alone.
175. Docked narrow (≈300 px): the anchor and align rail sits under the graph; folded strip shows Copy / Paste + anchor + align; anchor and align still run.

### Fewer, clearer checklist (v0.29.0) — inside After Effects 2025
171. A panel that used Classic / Apple / Sidebar before: after updating it opens in Bento with the notice; ≡ › Panel layout offers Bento · Glass · MOE.
172. A Quick Bar saved before v0.29 (with Slide In, Wiggle, Loop Cycle…) shows the same buttons once each and they run the same presets; ☆ next to Apply in the Animate library adds a preset to the bar.

### Workflow Home + Assistant checklist (v0.28.0) — inside After Effects 2025
167. With the panel focused, Alt+1 (Easy Ease on selected keys) and Alt+3 (Center Anchor) run; holding Alt shows the numbers on the Quick Bar. If Windows / AE takes Alt+digit first, note it — the buttons themselves still work.
168. ` (backquote) and Ctrl+Space open the Assistant; ask a question in Arabic → answer in Arabic; ask for a change → plan → Approve → steps verified → Roll back. Without a key: the offline answer lists matching tools.
169. Two projects with different clients: work in one with client A active, open the other with client B, switch back → toast "… → client A" and Brand actions use A.
170. A 1080×1920 comp: NOW shows "9:16 · HD"; the assistant suggests Social safe area → guides appear (≈ 65 px sides, ≈ 269 px top / bottom), Snap to Guides works.

### Thick Glass checklist (v0.27.0) — inside After Effects 2025
162. A shape logo over a photo: Thick Glass (Thick Clear) runs without "Cannot map parameter" — if it fails, copy the CC Glass parameter list from the message into the issue; the photo bends at the bevel and stays straight in the middle.
163. Move, scale, rotate and parent the original logo (and animate it): the glass, highlights, prism and reflection stay exactly on the shape at every frame; edit a path point and the text of a title — the glass follows.
164. Looks: Prism shows red / blue fringes, Chrome / Liquid Gold look metallic, Sugar Glass is frosted; Light Angle moves highlights, shadow and caustic together; Thick Glass Look changes look and keeps keyframes on the controls.
165. One glass for all on a title + a shape: one map comp with both, one refraction; History › Restore removes every layer and the map comp from the Project panel; Edit › Undo also works step by step.
166. Render a 1080p 5 s comp with one Thick Glass at Full quality: note the render time against the same comp without glass.

### Brand in action checklist (v0.26.0) — inside After Effects 2025
159. A real comp (headline, body, Arabic line, two shapes, a BG solid) with a client that has installed fonts: Apply brand → fonts by script, colours by role, BG solid gets MOE Brand Fill; one Edit › Undo removes everything; History › Restore too.
160. Brand whole comp with nothing selected; a locked layer and a MOE Background stay untouched; a keyframed Source Text is set at the current time and the report says so.
161. Backgrounds › Mine: the client's backgrounds render in its colours and Add Background works; Brand ease on selected keys; drag shortcuts in the MOE sidebar and pinned tiles in Bento NOW.

### Three styles + Brand import checklist (v0.25.0) — inside After Effects 2025
154. Brand › From website / PDF with 3 real client sites (one Arabic / RTL): colours and fonts are right; a font you have installed is matched (✓), a missing Google font opens its page; Save, then click a colour on a layer and *Auto fonts* on text.
155. The same with a real brand book PDF (10–40 pages); then with the API key removed: the website gives a local scan, the PDF explains it needs Claude.
156. A site behind Cloudflare / a login: a clear message (403 → try the PDF), AE stays responsive while it reads.
157. MOE: the sidebar at ~340 / ~600 px, ⇔ names, each menu opens beside it, a shortcut runs and right-click opens its options.
158. Bento: pin 4 tiles to NOW, fold Animate, scroll — the index follows; Glass: Ctrl+1…4, fold Now, Settings › Glass blur Off.

### New styles checklist (v0.24.0) — inside After Effects 2025
151. ≡ › Panel layout › Glass, docked ~420 px: scroll a space with the mouse resting on cards — smooth, no lag, AE stays responsive (backdrop blur on the capsule / Now card / menus); switch AE brightness to light: pastel glass, readable.
152. Apple: open each category and come back with ‹ MOE; run a big tinted button and a row (one Undo each); presets shelf scrolls sideways with the wheel.
153. Bento: select keys → the ease graph is on top; select several layers → Align; the index chips jump to each section; at 340 px tiles go to two columns.

### Design system checklist (v0.23.0) — inside After Effects 2025
148. Docked ~340 / ~420 px at Windows scaling 100 % and 150 %: every icon is sharp and the same weight (Quick Bar, header, group buttons, menus); primary buttons (Easy Ease, Reverse Keys …) are visibly larger than the rest; chips at the end of Keyframe Assistant / Project.
149. Edit › Preferences › Appearance: AE brightness dark / light — the panel follows; menus (≡, tab ▾) float above the panel with a shadow and stay readable.
150. Animate › Animate Out: every tile shows a shape (none empty); hover plays the motion.

### Classic groups checklist (v0.22.0) — inside After Effects 2025
145. Layer tab: drag *Arrange (Grid Builder)* by its header above *Align* — an accent line shows where it lands; close and reopen AE: the order is still there (and the Keys tab kept its own). Tab ▾ › Reset group order puts it back.
146. Run Flip Horizontal, a Slide In tile and a tool from the ▾ menu: they appear in ▸ Recent, newest first, and the groups below do not move; click one in Recent — Recent keeps its order. Clear empties it.
147. Click a group header and use ↑ / ↓ / ← / → / Alt+↑ while the panel has focus: focus moves, groups fold / open / move, and AE's own shortcuts (e.g. the Timeline's ↑ / ↓ layer selection) do not fire.

### Final layout checklist (v0.21.0) — inside After Effects 2025
142. Classic, docked ~420 px: click ▾ next to Layer, then right-click the Effect tab — each opens its quick menu next to the tab; run an item (one Undo); Esc and a click outside close it.
143. Ctrl 1…6 switch the tabs while the panel has focus (and do not reach AE's own shortcuts when it does not).
144. Settings › Panel layout lists Classic · MOE ★ · Sidebar (old); MOE ★ shows the object menus over the same tabs; switch back to Classic.

### Classic layout checklist (v0.20.0) — inside After Effects 2025
139. Fresh install: the panel opens on Classic. Select keys / a text layer / several layers / nothing: the dot moves between tabs, the matching group opens and says *for selection*; nothing else moves.
140. ≡ menu: every item works (What's new, shortcuts, pie, Copilot, Favorites, History, Quick Bar, Panel layout ✓, Settings, Diagnostics, About). Ctrl K jumps to the search; typing "wig" lists Wiggle presets; Enter applies.
141. Docked at ~340 and ~420 px: tabs fit, groups twirl, a tile applies in one click (Undo), right-click opens its settings, All 37 › opens the library and the crumb returns.

### Grid Builder 2 checklist (v0.19.0) — inside After Effects 2025
135. Select 9 layers › Layout & Grid › **Grid → Ring** › Build: the items build in, then morph into a ring (one Undo each). In Effect Controls switch **Layout** to Spiral / Sunflower / Sphere and back: no expression errors, Spacing keyframes still work. Repeat with Project Settings › Expressions **Legacy ExtendScript**.
136. Rotate the grid null 45°: **Orient** Forward turns the items, Face Screen keeps them upright, Face Center faces out. Drag one item by hand in the comp: it keeps the nudge.
137. Select the grid null: the **Your grid** panel shows Layout / Morph To / Morph / Orient / Places. Drag an item to another place, Reverse, Shuffle: places change, the Timeline order does not. Select 3 items › Twist 30 › Apply: only those turn; Undo removes it.
138. Effector: Effector = a null, Push −100 attracts, Rotate 90 and Fade 100 act near the null only. Path mode on a shape layer and on a masked solid; then switch the Path layer control to the other one.

### Moving backgrounds checklist (v0.18.0) — inside After Effects 2025
132. Backgrounds › a palette › Mesh, Motion Orbit, Colours Cycle › Add Background: RAM-preview 0 → 8 s; frame 0 and frame 8 s look identical (seamless loop); the four points circle; colours step through the palette. Effect Controls shows MOE BG Loop / Amount / Colour; change each while playing.
133. Repeat for Linear + Swirl, Radial + Breathe, Linear + Wander + Hue, Mesh + Wave + Pulse; Expression engine set to **JavaScript** and to **Legacy ExtendScript** (File › Project Settings › Expressions): no expression errors in either. Compare the preview's look with AE's 4-Colour Gradient (the preview approximates its blending).
134. Open a project saved with an old "Slow drift" background preset: Add Background still works and moves (Drift).

### MOE layout checklist (v0.17.0) — inside After Effects 2025
131. Settings › Panel layout › MOE ★, docked at ~340 and ~420 px: three rows (menus, Quick Bar, tabs) above the graphs; select keys / a shape / text — only the lit menu changes; run a quick action, F4 appears next to the title and repeats it.

### Panel layouts checklist (v0.16.0) — inside After Effects 2025
128. Settings › Panel layout › Hub, Command Bar, Workspace, Current: the panel rearranges at once, nothing is lost (Ease graphs, pins, Quick Bar edits), and the choice survives an AE restart. The dock panel (MOE Motion Kit) is not affected.
129. Command Bar docked at ~340 and ~420 px: every menu opens inside the panel (Design / Layout / Finish / AI open towards the left), Esc and a click outside close it, the menu for the selection is highlighted and follows a selection change within ~1 s.
130. Workspace: the context bar's 8 actions run on the selection (one Undo each); × hides it, *For this* in the header brings it back; a Design card opens Backgrounds inside the tab and the crumb returns.

### Smart Home checklist (v0.15.0) — inside After Effects 2025
125. Select in turn: two keyframes, one solid, three layers, a text layer, a shape layer, nothing. The focus card's title and rows change each time within ~1 s (note the delay — MOE reads on its light poll and when the panel gets focus). Nothing below the card jumps.
126. On keyframes open *More › Anchor*; select a layer, then keyframes again: Anchor is open only for keyframes. Restart AE: still so.
127. Home footer *Layout: fixed*: the v0.14 order (Ease, Anchor/Align, Your tools); back to *smart*.

### Per-segment + panel checklist (v0.14.0) — inside After Effects 2025
122. Select 4 Position keys: the strip shows All · 1 · 2 · 3 with the curve on each. Click 2, drag the graph: Graph Editor › Speed shows the change only between keys 2 and 3 (one Undo). Click segment 3 in the overview, apply Out Expo: segments 1 and 2 keep theirs. Select other keys: back to All.
123. Fold Ease / Anchor / Align / Pinned on Home, close and reopen AE: they stay folded; the dock panel (MOE Motion Kit) keeps its own folds.
124. Quick Bar at ~300 / 400 / 500 px: one row, +N opens the rest inside the panel; a button in the pop-up runs and closes it; Utilities › Quick Bar › Bar cycles fit / wrap / one row.

### Graphs + Align checklist (v0.13.0) — inside After Effects 2025
118. Home docked at ~400 px: Value and Speed graphs stacked; drag the speed graph's start up — the value graph follows live, the keys change once on release (one Undo); compare the speed with Graph Editor › Speed. Hover one graph: the other shows the same time line.
119. Alt + wheel over the end of the value graph: ease-in influence changes 1 % per notch and lands on the keys ~0.7 s after the last notch. Check AE does not also react to the wheel (Alt + wheel in CEP).
120. + saves the curve as a picture (no dialog); + again says it already exists; right-click it → ↶ brings it back. Restart AE: saved curves are still there.
121. Align with 3 layers of different widths: Space evenly ↔ (equal gaps, first and last stay), Gap 20 + Space evenly ↕, Key + Align right (the first selected does not move), Alt-click centre (comp), Shift-click top (key). Parented and keyframed layers keep their animation.

### Delay = C4D checklist (v0.12.0) — inside After Effects 2025
114. Even / Blend / Spring on one layer with a fast Position jump: Even = a straight ramp, Blend = fast then slow, Spring = overshoot and settle. Both expression engines (Project Settings › Expressions).
115. Leader + 10 followers, Field on: **MOE Delay Field** appears at the comp centre with Radius / Falloff / Invert; layers near it lag, far ones do not. Move the null over the layers (keyframe it): the delay sweeps with it. Scale the null: the field grows. Invert: swaps.
116. Check every follower's *MOE Delay Leader* still points at the leader and the leader's *MOE Delay Field* points at the null (the null went on top of the stack). Point *MOE Delay Field* at your own layer (no MOE sliders): it still works with default radius 200 / falloff 300.
117. Edit › Undo / History › Restore after a run that created the null: the null is gone. Trash: rig gone, null stays. Scrub / RAM preview speed with 20+ layers and Field on.

### Free drag checklist (v0.11.1) — inside After Effects 2025
113. Select two Position keys. On the kit graph press in the **middle** (not on a handle) and drag right: both influences grow together; drag up: the curve gets steeper. Press in the **right third** and drag up: the end overshoots (Value mode) — AE reports it is not possible on Position (one speed) and says so. Speed mode: start / end drags change only that key's speed; compare with Graph Editor › Speed. One *Edit › Undo* per drag. Note whether the drag feels too fast / slow at ~400 px panel width.

### Delay + speed graph checklist (v0.11.0) — inside After Effects 2025
107. Delay (Spring) on one layer with a Position move: it overshoots and settles; scrubbing stays smooth; AE accepts the expression on both the JavaScript and the Legacy ExtendScript engine (Project Settings › Expressions).
108. Delay with 1 leader + 10 followers (Offset 3 frames): each follower 3 frames later than the one before; render a RAM preview and note the time per frame (the expression simulates up to 300 frames per evaluation).
109. Change the MOE Delay sliders on the leader (Strength / Delay / Stiffness / Damping): every follower updates; keyframe a slider.
110. Trash on the leader and followers: expressions and MOE Delay effects gone; your own effects stay.
111. Speed mode on Position keys: the velocity fields (px/s and %) equal AE's *Keyframe Velocity* dialog for the same keys; on Rotation (°/s) and Opacity (%/s) too.
112. Select 3 keys, turn Pass-through on, apply Out Expo: the middle key has the same speed in and out (Graph Editor › Speed shows no drop to 0).

### Motion Kit checklist (v0.10.0) — inside After Effects 2025
96. The main panel opens on Home with the ease graph and the anchor grid on the first screen (docked ~400 px and wide). *Window › Extensions › MOE Motion Kit* opens the slim kit panel; dock it next to the Timeline at ~280 px. Change a setting in one panel (e.g. Auto off), then use the other: nothing is lost or reset.
97. Select two keys eased by hand in the graph editor: the kit graph shows the same curve within ~1 s and names the layer › property; selecting other keys updates it. Note any delay or flicker (it reads the host once per key-selection change).
98a. Speed mode: drag the out handle sideways and up — AE's own speed graph (Graph Editor › Speed) should show the same influence % and the same speed (× the average) as the live label; Value mode overshoot (Out Back) shows above 100 %; type `cubic-bezier(.16,1,.3,1)` + Enter.
98. Drag a handle and release: the keys change once (one *Edit › Undo*); Shift-drag keeps the handle flat; with Auto off nothing changes until Apply.
99. Preset chip click / Shift-click / Ctrl-click: both / in only / out only on every selected segment (graph editor).
100. Easy Ease, Linear, Hold on In / Both / Out; Copy on one pair of keys, Paste on another layer's keys.
101. Anchor dots on: a plain layer, a scaled + rotated layer, a parented layer, a layer with Position keys, a layer with a keyed anchor, a text layer, a shape layer, a 3D layer rotated in Y, an auto-oriented layer. Nothing should jump at the playhead; motion paths keep their shape. Record the 3D result (probe) and whether the selection stays.
102. Alt-click the bottom-right dot: the layer's bottom-right corner sits on the comp's bottom-right corner (unparented and parented).
103. Align / distribute on parented layers (parent scaled and rotated): edges line up in the viewer; the animation moves as a whole.
104. Tools: Null, Parent (Alt reverse), Excite / Jump / Orbit / Spin / Swing / Wiggle (Effect Controls show MOE sliders with the preset's numbers), Stare (2 layers: the first faces the second; 1 layer: pick in Effect Controls — check that AE accepts the expression, no circular-reference error), Clone keys (Alt mirror), Trim keys, Vignette, Trash (your own expressions stay).
105. Right-click a tool: its options open; changed options run once from there; Toolbox › Pin to Home changes the pinned row on Home; pin a kit tool to the Quick Bar.
106. Performance with 50 selected layers: the kit stays responsive; dimmed tools explain why.

### Ease Curves, Anchor & Align checklist (v0.9.0) — inside After Effects 2025 (items 91–92 superseded by 101)
87. Ease Curve *Out Expo* on two Opacity keys (0 → 100 over 1 s): the graph editor's speed graph shows a fast start and a long tail; out influence ≈ 16 %, in influence ≈ 70 %; one *Edit › Undo MOE: Ease Curve* reverts it; History › Restore reverts it exactly.
88. Same curve on Scale (3 dimensions) and on a joined Position (spatial, one ease): the value graph matches the curve in the panel. Record the speed units AE shows for Position (px/s) — the maths assumes speed along the path.
89. *Out Back* on Opacity overshoots (negative / > 100 % speeds accepted); on joined Position the report says anticipation is limited to 0; on separated X/Y the overshoot works.
90. *Read from keys* on keys eased by hand in the graph editor gives back a curve that, applied again, leaves the eases unchanged (within 0.1 %).
91. Anchor *Bottom* on a scaled (e.g. 50 %) and rotated (30°) solid, a text layer, a shape layer: nothing moves on screen; the anchor sits on the bottom edge. Text: the box comes from `sourceRectAtTime` at the current time — check with a text that changes length over time.
92. Anchor on a layer with Position keys (joined and separated): every key shifts by the same amount; the motion path keeps its shape. A keyframed anchor, a locked layer and a layer with keyed Scale are skipped with a reason.
93. Align left / centre / distribute on 3–5 layers of different sizes (incl. a scaled one): edges / centres line up in the comp viewer; parented layers are skipped; Undo in one step.
94. Clone *Ring × 8* on a shape layer: 7 copies named `MOE Clone n · …`, facing out; Restore deletes exactly those copies and puts the source back. Clone on a keyed layer is refused with a reason.
95. Quick Bar *Align* group and the new pie slots (keys → E Out Expo, W Out Back; one layer → SW Anchor bottom) run the same tools.

### Workspaces & Pie checklist (v0.8.0) — inside After Effects 2025
81. Sidebar: Home + Animate · Design · Layout · Finish · Tools; tabs at the top of each workspace; a workspace reopens its last section; Ctrl 1–6.
82. Click inside the panel, hold Q, point east, release: the eastern slice runs (with keyframes selected: Out Expo curve since v0.9). Note whether AE itself also reacted to Q (it should not while the panel has focus).
83. Tap Q: the pie stays open; 1–8 runs a slice; Esc closes; the centre repeats the last change.
84. Hold the right mouse button on an empty part of the panel, point, release. Right-click on a Quick Bar button still opens its options (not the pie).
85. Select text layers / shape layers / several layers / nothing: the pie slices change accordingly; dimmed slices explain why.
86. Settings › Pie menu › My pie: fill slots, "Start from the smart set", turn Q / right-hold off.

### Workflow checklist (v0.7.0) — inside After Effects 2025, panel docked ~400 px wide
74. Animate: the action bar (preset name + Apply) is visible at the bottom without scrolling; Apply works.
75. Hover a tile → ▶ appears without the tile moving; ▶ applies it. With no shape layer selected, Trim tiles are dimmed and ▶ shows "Select shape layers".
76. After applying, select other layers and press F4 (panel focused) — the same change is applied; the ↻ chip shows its name.
77. Ctrl K → type "pop" → Enter applies Pop In; Shift+Enter only opens it.
78. Sidebar shows the five groups; Settings › Sidebar hides a section; Ctrl 1–9 skips hidden ones.
79. Leave a section and come back: its banner is one line; tiles are compact (3+ columns); thumbnails stay visible after clicks.
80. Compositing: tiles for Analyze / Grade / Look / Match / Key / Green prompt / Import & Key; "setup" tiles open their settings.

### Audit fixes checklist (v0.6.5) — inside After Effects 2025
71. Ctrl K → move the mouse over results → click one: it opens (before: the click was often lost).
72. Text section: every card shows its text at rest, including OUT presets; only the card under the mouse animates.
73. Quick Bar in a narrow panel: the mouse wheel over the bar scrolls it sideways; a failing button shows a red message.

### Copilot checklist (v0.6.4) — inside After Effects 2025, with an API key
69. Select 2+ circle layers → Copilot: "radial clone of these circles" → a plan appears (no "API error 400"); it should propose Grid Builder in Radial mode. Approve → circles arranged on a ring with a MOE Grid null → Roll back.
70. With nothing selected, the same request returns a clarification (what to select), not an error.

### Connection checklist (v0.6.3) — inside After Effects 2025
67. Open the panel: the strip shows the comp name (green dot), not "not connected". If not: Details → Copy report → send (the message names the host file and line).
68. Diagnostics shows AE version, build, ExtendScript version and Host module 0.9.0.

### UI stability checklist (v0.6.2) — inside After Effects 2025
63. Rest the mouse on icons / tiles / sidebar buttons for 10 s: nothing blinks or shakes; the pointer is steady.
64. Click 20 different buttons and tiles at normal speed: every click responds the first time.
65. Diagnostics › Panel performance after 2 minutes of hovering: renders/min low (< 10 when nothing changes in AE), selection read time noted (ms).
66. Scrub the timeline / change selection in AE while the pointer is over the panel: the context strip updates, AE stays responsive.

### Install checklist (v0.6.1) — Windows 11 + AE 2025
55. Run Setup.exe as a normal user: no UAC prompt; SmartScreen "More info › Run anyway" appears (unsigned) — record the wording.
56. AE open during install → "close After Effects" retry message; after closing, install continues.
57. With `tools\install-dev.ps1` installed first: the installer unlinks the junction and the repo folder is intact.
58. AE → Window › Extensions › MOE Motion AI opens; Settings › Updates says "Installed with the MOE installer".
59. Host `dist/latest.json` + Setup.exe on HTTPS (e.g. GitHub Release): Check now → Download & verify → Install when I close AE → quit AE → reopen: new version, settings / presets / API key still there.
60. Install from file… with a downloaded Setup.exe (CEP file dialog opens).
61. Settings › Apps shows one MOE Motion AI entry with the new version; Uninstall asks about data; default keeps it.
62. Run an older Setup over a newer install → downgrade question.

### Premium checklist (v0.6.0)
45. *Window › Extensions*: the MOE panel icon shows (dark and light AE brightness; normal and roll-over).
46. Shapes & Icons: insert 10 icons of different categories (incl. ones with circles / rounded rects / arcs) → compare with the preview; Trim Paths draw-on runs on every path; Solid fills with even-odd holes look right; native shapes stay editable (Polystar Points / Roundness).
47. Shape property match names: confirm `ADBE Vector Stroke Line Cap/Join`, `ADBE Vector Fill Rule`, `ADBE Vector Star Inner/Outer Roundess` resolve in AE 2025 (otherwise the op fails cleanly and lists them).
48. Backgrounds: Gradient Ramp parameter names (Start of Ramp, Start Color, End of Ramp, End Color, Ramp Shape) and 4-Color Gradient points/colours resolve (record any fallback used); Noise "Amount of Noise" resolves; drift loops without jumps.
49. Colorize: cycle / shuffle / blend on 8 mixed layers; Restore returns every colour exactly.
50. Settings › Appearance: Midnight, Light, all 8 accents read well inside AE; Auto follows AE brightness changes live.
51. Sora headings render in CEP (bundled woff2); System falls back cleanly.
52. Splash + What's New appear once after an update, never again; Reduced motion stops thumbnails, banners and sheet animations.
53. My Presets: save, apply by double-click, delete (right-click); export pack file lands in the data folder; import the pack on a second machine.
54. Performance: Shapes grid with 300+ icons and the Backgrounds grid scroll smoothly; idle CPU stays low when tiles are off-screen.

### Studio checklist (v0.5.0)
41. Dock the panel narrow (≈ 320 px) and wide (≈ 900 px): sidebar labels / Inspector beside the library switch at the documented widths; nothing overlaps.
42. Thumbnails animate smoothly with 20+ tiles visible (CEP Chromium 99 canvas); CPU stays low when the panel is hidden.
43. Double-click a tile applies with its preset; the report and Restore appear in the Inspector.
44. Deliver: Create 3 comps from a real key visual; the active comp stays the original during the batch; each copy verified; Restore removes one copy.

### Layout & Speed checklist (v0.4.0)
29. Grid Builder: select 12 layers → Wall / Ring / Galaxy / Globe; preview in the panel matches the comp; change Spacing, Twist, Build in Effect Controls; scrub the Build keys; JavaScript and Legacy expression engines; time per frame with 100+ items.
30. Grid Path mode on a pen-drawn shape layer and on a masked solid; Path Offset animates items along it.
31. Grid Release (layers return exactly) and Freeze (static values, no expressions); History › Restore.
32. Layout Guides: guides appear at the right pixels; View › Snap to Guides; Restore removes exactly the added guides (records the `comp.guides` index base).
33. Resize & Adapt on a real 16:9 key visual with animation: 9:16, 1:1, 4:5 copies; compare motion timing and easing; check backgrounds cover, logo corner, CTA, re-stacked content; Ask Claude with an API key; in-place + Restore.
34. Adapt on a project whose layout lives in one full-frame pre-comp → nested copy is created and swapped in; original pre-comp untouched.
35. Focus Zoom on a screen recording: point and layer, chained zooms pan, end at playhead, motion blur on render; record the Transform effect parameter mapping in the report ("mapping unverified" or not).
36. Follow Zoom on a tracked null; Cursor Animator from a null keyed at click points (arrow and hand).
37. Glass on a rounded rectangle, a text layer and a PNG with alpha; all 7 looks over footage; animate the source (move/scale/rotate) → glass follows; Optics Compensation direction looks like a lens; Restore.
38. Quick Bar: each button once (Reveal folder opens Explorer; Purge; Flip; Parent to Null with keyframed children stays in place; Separate X/Y keeps the graph shape; Reverse / Mirror; Slide in/out; Trim Paths; Typewriter on Arabic; Counter).
39. One-click expressions on Position/Scale/Rotation/Opacity and on keyed properties (loops), with Live controls; JavaScript and Legacy engines.
40. Generate on Green: with an API key, write a prompt for image / video / 3D; generate in your tool; Import & Key a PNG and an MP4 → Keylight chain verified.

### Studio checklist (v0.3.0)
23. Text: apply IN Down to an English and an Arabic text layer at the CTI; compare with your own `Animation_IN_Down.ffx` applied manually (same timing, ease, look). Apply OUT Down → ends at the layer out point.
24. Text: import your 4 `.ffx` files with the upload button; previews appear; Apply → only the selected text layers receive them; selection restored.
25. Brand: create a client, set Arabic/English fonts from the picker (fonts list loads), click a colour with text / shape / solid / an effect colour property selected; Auto fonts on mixed Arabic/English layers → Arabic gets RTL.
26. Proximity: select 10 shape layers → Apply (Grow + Repel) → move `MOE Effector 1` → layers react; change Proximity Radius in Effect Controls; Remove (Whole comp); History › Restore.
27. Proximity on 3D layers with Position Z / Rotation X; check no expression errors with the JavaScript and the Legacy expression engines.
28. Select: counts match your comp; Shift-click adds, Alt-click removes; Back/Forward; scope Project on a large project (record time); label names come from your preferences.

### Compositing checklist (v0.2.0)
15. Analyze Shot on a footage layer: swatches match the frame; no "MOE Probe (temporary)" layer remains; Edit › Undo history shows one "MOE: Analyze (temporary)" entry. Record time taken (Balanced, 1080p and 4K).
16. Grade Neutral: a "MOE Grade" Channel Mixer appears; check in Effect Controls that Red-Red/Green-Green/Blue-Blue = 100 and Const = 0. Verification checks should say "added, 12 param(s)" with **no** "mapping unverified" (confirms English names).
17. Grade Warm/Cool visibly shift the image the right way; re-run updates the same effect; History › Restore removes it.
18. Match Color: foreground over a plate, reference = plate, CTI on a plate frame → "MOE Match" above "MOE Grade"; result visually closer.
19. Screen Key on real green-screen footage: Keylight's Screen Colour equals the screen; Key Cleaner, Advanced Spill Suppressor, Simple Choker (if choke ≠ 0) follow in order; check Simple Choker param 2 really is "Choke Matte".
20. After keying, Analyze shows "keyed subject" and MOE Grade/Match are enabled again afterwards.
21. Look from Words with an API key: suggestion appears, "Use in Grade" fills the Grade form; nothing changes until Apply Grade.
22. Non-English AE UI (if available): Grade still works and checks show "mapping unverified" — record the parameter list from any error.
