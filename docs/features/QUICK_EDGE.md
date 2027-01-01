# MOE Quick: a smooth edge, a click elsewhere, and quicker commands (v1.49)
The owner, 2026-12-31: smooth the wheel's edges on a 100 % screen; open, close and run faster; a click anywhere but on the wheel closes it, so the floating X goes; any letter typed while the wheel is open goes to the search.
MOE Quick's own plugin only (`quickLauncher.LOOSE` / `SOFT`). The Quick inside the full panel stays as it was (`hostWin.js`). MOE Quick for Premiere has it since v1.52.

## The edge
Windows cuts a window by whole pixels, and After Effects' window cannot be half-transparent inside. So the window is cut one pixel further in, and the helper draws that last pixel in a window of its own right under the wheel, where every pixel has its own alpha
(`UpdateLayeredWindow`): `core/platform/softEdge.js`.
- The page says the line before each `shape`: `rim x,y,w,h,top,bottom,c0,c1,c2;...`, on a 100 % screen only. Larger scales are cut as before: there the steps are already small.
- It holds only the pixels the wheel's window does not have, so See-through looks the same on both. It also covers the search, the settings and the answer.
- It takes no click, keyboard or taskbar place, is shown only with the wheel, and goes within 0.12 s if After Effects itself takes the wheel away.
- It must be created not visible: a window that is created visible takes the keyboard (found by `win-check`).
- Whatever fails leaves the plain cut.

## A click anywhere else
The helper sees the mouse button go down outside the wheel and takes the wheel off the screen at once; After Effects gets the click too. It worked before only when the wheel had the keyboard, and never in the first half second.
- Only while the wheel or its search is up (`loose`). The settings, the eight and Comp Check's list stay (`firm`).
- No hook: the state of three buttons is asked for every 6 ms, and only while the wheel is on the screen.
- No X on MOE Quick's own window. Esc as always.

## Typing
Any letter goes to the search, 1 to 8 choose a slice. What was missing: a helper that had just started did not know which window is the page's, so the first letters went to the program. It looks for it now (`Page`).

## Put right in v1.51 (the owner, after a trial in After Effects)
"A click on the search, the gear or anything but the eight closes the wheel", and "letters do not go to the search until I click it".
- **One cause for both, found on the Windows stand-in** (`--popup`): the page's window can be one that was made as a window of its own and then put into the wheel's. Windows draws and cuts it with the wheel, and still answers *no* to `IsChild`. So every click on the wheel was called a click elsewhere, and the page was never given the keyboard. The eight worked because the click arrived as the wheel closed. That After Effects' window is made this way is concluded from what the owner saw; it was not read there.
- **A click**: asked of the shape the wheel is cut to (`OnIt`), with about 14 px round it. The parents are walked (`Within`), `IsChild` is not used. The page no longer closes on losing the keyboard while the pointer is on it. Another program in front (Alt Tab) for 0.4 s closes it.
- **Letters**: wherever After Effects leaves the keyboard. While the wheel is up and After Effects in front, the helper asks Windows for the letters, digits, Space, Backspace, Enter, Esc, Tab and arrows as shortcuts of its own (`RegisterHotKey`; no hook), and tells the page each one. It presses 232, which is no key, to ask whether the page hears the keyboard; once it does, the page has the keyboard to itself. The keys go back the moment the wheel goes, and with the helper if it ends; if After Effects hangs with the wheel on it, 1.5 s later at the latest (`Guard`; `--hand` hangs the stand-in and asks).
- Until then the letters are English ones, whatever the keyboard's language is.
- `win-check` had never clicked on the wheel with a mouse: `--hand` does now, also with `--popup` and `--deaf` (the page gets no keyboard at all).

## Quicker commands
- A menu command (Easy Ease, Pre-compose...) asked After Effects to describe the comp first, and used none of it: one script now, not two (`contextFree`).
- An effect, a preset or a value uses what was read since this wheel came up, once. The host still checks the comp and the layers.
- After a command the next wheel is ready up to 0.6 s sooner (the window looked every 250 ms, now every 40).

## Checks
`tests/quickedge.test.js`; `node tools/win-check/run.js 4 --ae` clicks elsewhere 0 to 700 ms after the press, and looks for the edge's window. Stand-ins, never After Effects.
