# MOE Quick opens at once (v1.31 in Premiere, v1.32 in After Effects)

The owner: "a direct opening at the moment of the press, no glitch, no delay, no black window", then "the same speed in the After Effects version".

## The wheel that waits
The wheel's window is not closed. As soon as one wheel is done the next is drawn, and waits at 0 % (`hostWin.STAY`; `hotkeyWin.js` Lift / Park, `quickLauncher.js` park, `main.js` park). A press opens, loads and
draws nothing: the helper moves the window under the mouse and shows it, then tells the page.
- Waiting, clicks go through it and the keyboard is the program's. Windows itself is asked (`WindowFromPoint`): if a click would land on it, it is closed after each use, as before (`BLOCKS`).
- Not ready, closed by hand, no Quick Home, or a helper that is gone: the way before, by itself.
- The wheel that opens *In its panel* has no window, and none waits. The Quick inside the full panel stays as it was (`quickLauncher.STAY` is only for MOE Quick's own plugin).

## In After Effects: never in the way of its text edit (docs/features/FOCUS_GATE.md)
- **A waiting wheel runs nothing.** `hostWin.GATED`: its page may call After Effects only after a press; not even MOE's scripts are loaded before the first one.
- **The first wheel is made ready only when it is safe**, because opening its window takes the keyboard for a moment: when After Effects was started less than 3 minutes ago (`hotkeyWin` Young), or when Quick Home has
  the keyboard. Else the first press opens it the old way, and it waits from then on. Premiere has the same rule.
- **What is selected** is read right after the wheel is on the screen, and the eight are drawn again if they differ and nothing is aimed at (`main.js behind`).

## The helper that did not start (v1.28.2 to v1.31.0)
The helper's script was given to PowerShell on the command line. Windows takes at most 32,767 characters there, and since v1.28.2 it was longer (33,236; Premiere's 42,800 and more), so by Windows' rule the helper
does not start and the shortcut is dead. A compiler warning, new in the same version, would have stopped it too: Add-Type takes a warning for an error.
Now `core/platform/psRun.js` starts both helpers: a fixed loader of under 1,100 characters on the command line, and the C# through the helper's own input. Nothing on the disk, no Invoke-Expression, warnings ignored.
**Every check before had missed it, because each compiled the C# itself.** `tests/quickfast.test.js` measures the command line now.

## Check
`node tools/win-check/run.js [presses] [--ae] [--closed]`: from the press to the picture, with the helper's own C# on real windows in Wine. It also checks that no script runs while a wheel waits, that the keyboard is never taken
without a press, and that the eight follow a selection made while it waited. After Effects, Premiere and CEP are stand-ins (`host.cs`).
**Not in a real After Effects or Premiere yet.** To look at first: the shortcut opens the wheel at all; clicks go through where the wheel was; typing in a text layer is not disturbed.

## No Windows frame round the wheel (v1.48)
The owner's picture of After Effects 2026: the wheel inside a Windows window with a title bar. Only the shortcut's helper took the frame off, so a wheel opened from **Window > Extensions** with MOE Quick Home closed was cut to its shape inside a window
that kept its frame. It is not After Effects 2026: Premiere had the same (1.33), and its fix was not brought here.
- `hostWin.ALONE` is on here too: the wheel's page starts the helper itself, and from then on the shortcut works with Home closed. `HOME`: Quick Home is a panel people see, so it is never opened by itself.
- The helper takes the frame off whenever it brings the window on the screen (`Alpha`), so a wheel opened from the menu beside an open Home, or a window the program gave a frame again, has none.
- **The empty wheel** (the owner's second picture): the window was cut before the page had painted. A window with a frame is invisible until the page says `ready` (`Dim`, 0.7 s at most).
- **Another MOE plugin holds the shortcut** (MOE Animate, perhaps an older one, whose helper leaves the frame): MOE Quick's own pages take it (`quickLauncher.OWN`), and the other lets go within 5 s.
- Opened from the menu while the next wheel is still being made ready: `show`, or it stayed invisible.
- Left: with Home closed and no helper yet, the first opening from the menu is a plain window for the 1 to 2 s the helper needs to start.
- The full panel's own Quick starts no helper of its own, as before.
- Check: `node tools/win-check/run.js 1 --ae --alone`, `--ae --alone --beside` and `--ae --menu`. Stand-ins, never After Effects.
