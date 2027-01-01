# MOE Quick: from one thing to the next (v1.46)

The owner, 2026-12-30: no glitch, no stutter, no stops; smooth between the settings, the buttons, the commands and running them.

## What was wrong
Windows cuts the window to a new outline a moment after the page asks (about 45 ms in the stand-in). When the new drawing was **smaller** than the old one, the window's own ground showed in between, and it was black (#010203, a key colour that never worked in After Effects). Seen: typing in the search until the list is short, emptying it, opening it, and coming back from the page of the eight.

## What is done
- The ground is the theme's own (`app.css`), so nothing black can show.
- What leaves stays painted until the window has the new outline: the settings and the wheel (`gone`, since v1.28), now also the eight, and the wheel behind the search (`hold`).
- What comes fades over it in 110 ms (`qk-in`, `soft`, `fade`): opacity and colour only, so nothing moves under the hand. It starts at 0.02, never 0: a thing of no opacity is not measured (`main.js drawn`).
- **The shortcut's wheel does not fade**: it is shown whole, at once (QUICK_FAST.md).
- *Animation* off, or Windows' own setting, turns the fades off.

## One thing at a time (v1.54)
The owner, 2027-01-01: a glitch on the way into the settings and back. Filmed: the two screens faded over each other, so the words of both were seen at once, and the see-through jumped (14 % to 0) in the middle of it.
- What leaves goes first (80 ms). Its plain ground stays, and the window gets its new outline while nothing is written on it, so a cut that lands late is not seen.
- Then what comes is written on it (110 ms). The settings wait until the window heard the outline (`.qs.wait`); the wheel waits 95 ms (`qk-from`).
- The see-through goes in six steps (`glide`), not in one.
- The same for the Pro side and the page of its eight. *Animation* off: the wheel stands until the cut, then the whole card is there.

## How it is checked
`node tools/audit-smooth.js [slow]`: the installed page, black and light, 18 steps, with Windows' cut played late and the processor slowed four times. Every frame is looked at: a bare spot in a colour that is not the theme's, or a frame over 100 ms, is a finding. Before: 8. After: 0.
It is a browser on the After Effects mock: never an After Effects result.

## In Premiere (v1.47)
The files are shared, so MOE Quick for Premiere Pro has the same light and the same fades; the owner approved it on Premiere's wheel first (`prototypes/quick-light`). `node tools/audit-smooth.js 4 --pr` watches its page on the stand-in for Premiere. Before: 8. After: 0. Never a Premiere result.
