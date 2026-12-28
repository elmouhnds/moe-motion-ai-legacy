# MOE Quick for Premiere Pro (proposal, not built)

The owner asked (2026-12-28) for the wheel's features in Adobe Premiere Pro: no errors, fast to open and to run.

    node build.js              # wheel.html (the shipped wheel on a sample Premiere) and index.html (the page); both are generated
    node shot.js <folder>      # pictures, cut names, and every slice of every set run once

- `host.js` what the wheel asks its host for (commands, sets, search, numbers, pictures), in place of `actions`, `scope`, `quickPie`, `quickSearch`.
  `pie.js`, `quickLooks.js`, `quickRank.js`, `amounts.js` and `scrub.js` are the shipped files.
- `stage.js` the sample timeline. Nothing here is Premiere, and no time measured here is Premiere's.

## What Adobe documents (read 2026-12-28: AdobeDocs uxp-premiere-pro, v27.0; the ExtendScript guide)
- UXP (Premiere 25.6 and later) adds effects and video transitions by match name, sets parameters, removes / moves / disables clips, adds markers.
- UXP has no keyboard shortcuts in Premiere yet and no way to run a built-in menu command. Those go by the person's own shortcut, only with Premiere in front.
- The ExtendScript guide has no documented way to add an effect; the QE DOM is undocumented and is not used.

## Proposed parts
1. The window and the Windows helper of today (instant open, no black), listening for Premiere's process.
2. A small UXP plugin that does the work through the documented API, joined to the window on this computer.
3. The helper presses the person's shortcut for the commands with no API.

## Read on 2026-12-28 (other people's reports, not tried by us)
- Adobe's blog (September 2026): Premiere takes new CEP plugins until December 2027, CEP is off by default from December 2028 and gone after December 2029;
  ExtendScript is not affected. So the CEP window is a first step, and the work itself belongs in UXP from the start.
- A developer's bridge (forum topic 12581, Premiere 27.1 beta, Windows 11) joins a UXP panel to a local WebSocket, makes each request one undo step, and
  reads it back. It must send one request at a time (interleaved calls crashed Premiere) and never use sequence.setSelection with createWithTrackItems.
  It also reports clip speed and adjustment layers through UXP in 27.1.
- Topic 11881: an installed plugin's first WebSocket try is refused after a cold start; trying again connects.
- The same topic names a C++ control surface plugin that runs Premiere's commands by id: a way with no shortcuts, to look at later.

## Not known until it runs in a real Premiere
- whether the UXP plugin can be reached while its panel is closed;
- how the person's shortcut file (.kys) is written, and the speed of each step;
- the match names of effects and transitions (read from Premiere, never guessed);
- which Premiere version the owner has.
