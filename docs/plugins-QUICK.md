# MOE Quick for After Effects: where it stands (2026-12-27)

**Since 2026-12-30 MOE Quick for Premiere Pro has its own chat and branch, `plugin/quick-premiere`: docs/plugins-QUICK-PREMIERE.md.** What is said of Premiere below is how it was until then.

This branch, `plugin/quick`, is where MOE Quick is made. The rest of MOE is on `editions/panels`. One source builds both, so a version starts by bringing `editions/panels` in, and a
finished version is merged back there.

## State
- **1.43.0** is the newest: the Pro wheel in After Effects, sixteen commands, eight on the wheel (docs/features/QUICK_PRO.md). Not in After Effects yet.
- 1.42.0: MOE Quick once in the Extensions menu when the full panel is there too (docs/features/PLUGIN_SCOPE.md). It needs the full panel at 1.42 as well.
- 1.40.0: the Pro wheel in Premiere, sixteen commands and a page that chooses eight (docs/features/QUICK_PRO.md). Not seen in Premiere yet.
- 1.39.0: in Premiere a shortcut goes to the panel that had the keyboard, Cut Here is checked, the answer card is lower in both programs (docs/features/QUICK_PREMIERE.md). The fix is not seen in Premiere yet.
- **1.36.1**: one style for every picture, the Light, a quiet wheel, 126 more effects and 30 more commands, in After Effects and Premiere (docs/features/QUICK_PICTURES.md). Not in either program yet.
- **1.34.0**, for Premiere (the owner: nothing else to open): Quick Home is gone there, an unseen page starts with Premiere, the shortcut is Alt+Q, the settings are on the wheel. After Effects' Quick is as it was.
- **1.33.0**, for Premiere: its trials arrive by themselves (docs/features/UPDATES.md). It works when opened from the Window menu with Quick Home closed (the owner's pictures). In After Effects only an empty window after a second opening from the menu is put right.
- **1.32.0**: the waiting wheel in After Effects too, and the shortcut's helper starts again (it was too long for Windows' command line since 1.28.2: docs/features/QUICK_FAST.md). Not in After Effects yet.
- **1.31.0**: in Premiere the next wheel waits ready and the shortcut only shows it; two fixes for both programs (a black moment on the first press, a wheel that came back). Not in a real Premiere yet.
- **1.30.0**: MOE Quick for Premiere Pro, a plugin of its own (docs/features/QUICK_PREMIERE.md). Not in a real Premiere yet. In MOE Quick for After Effects one thing changed: it leaves the shortcut to Premiere while Premiere is in front.
- **1.29.0**: a picture, an icon and a whole name for everything a slice may hold, and 15 more commands (docs/features/QUICK_PICTURES.md). A trial; not in After Effects yet.
- **1.28.3**: a camera, light or solid whose window was closed is no longer called done. A trial.
- **1.28.2**: what the owner's recording of 1.28.0 in After Effects showed is put right (black at open, close and apply; a refused shortcut). A trial; not in After Effects yet.
- **1.28.0**: MOE Quick's own settings (docs/features/QUICK_SETTINGS.md), approved by the owner on the preview. A trial; not in After Effects yet.
- **1.27.2**: the window stays invisible until the wheel is painted (docs/features/QUICK_APPLY.md, "No black window"). Measured on a Windows stand-in: 377 ms of black before, 0 after. The
  owner's word from After Effects is awaited. Opening the wheel from the Window menu with MOE Quick Home closed can still show black.
- **Customers have no MOE Quick on the update server yet.** 1.27.1 was prepared and must not be promoted: it has the black window.
- **Waiting for the owner:** the plugin's new name, and whether the wheel should stop reaching the other MOE plugins on the same computer.

## What to read first
CLAUDE.md (Plugin scope + MOE Quick, Quick Apply, MOE Quick on its own / looks / by number, Proposals, Updates), then docs/features/QUICK_APPLY.md, QUICK_REACH.md, QUICK_LOOKS.md, QUICK_NUMBERS.md, QUICK_SETTINGS.md, QUICK_PICTURES.md.

## Files
| What | Where |
|---|---|
| The wheel's window | `extension/quick.html`, `app/main.js` (mode `quick`), `app/ui/pie.js`, `quickPie.js`, `quickLooks.js`, `quickPictures.js` |
| Home and settings | `extension/panel-quick.html`, `app/ui/views/quickHome.js`, `app/ui/quickSettings.js` |
| Search, numbers | `app/ui/quickSearch.js`, `quickRank.js`, `features/quickapply/` |
| The shortcut and the window | `core/platform/hotkeyWin.js`, `shapeWin.js`, `app/quickLauncher.js` |

## How a version goes out from here
1. `git fetch origin editions/panels && git merge origin/editions/panels`; take the next number above the three branches' docs/VERSIONS.md; release notes `release-notes/<version>.quick.txt`.
2. `npm run check` and the audits, commit, push `plugin/quick`, `npm run versions`, commit the list.
3. The owner's computer: `npm run trial -- --for quick --push` (the other plugins' trials stay as they are). Premiere's trials are made in its own chat.
4. Customers: only the main chat prepares the update, and only the owner publishes it.
