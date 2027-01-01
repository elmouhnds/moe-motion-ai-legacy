# After Effects' last changes on Premiere's wheel (proposal, not built)

MOE Quick 1.49 to 1.51 for After Effects: a smooth edge at 100 %, a click elsewhere closes the wheel (no X), and the eight of each selection. The owner asked (2026-12-31) to see them on Premiere's wheel first.

    git worktree add --detach <tree> HEAD ; merge origin/plugin/quick there ; git apply premiere.patch
    node build.js <folder> <tree>      # before.html, after.html, edge-cut.png, edge-soft.png; index.html goes beside them

`premiere.patch` is what Premiere needs on top: LOOSE and SOFT in `hostWin.js`, its own seven states and their tools (`prCases.js`), and `quickCases.js` reading them.
The stand-in for Premiere, never Premiere. The two edges are computed from the wheel's own picture at 100 %, not taken in Windows.

Found on the way, both in the patch: with LOOSE and KEYS together the helper declared `keybd_event` twice and did not compile (the shortcut would have been dead), and *Mark Out* named an icon that did not exist (1.47.0 has this too).
