# MOE Quick: where it stands (2026-12-27)

This branch, `plugin/quick`, is where MOE Quick is made. The rest of MOE is on `editions/panels`. One source builds both, so a version starts by bringing `editions/panels` in, and a
finished version is merged back there.

## State
- **1.27.2** is the newest: the window stays invisible until the wheel is painted (docs/features/QUICK_APPLY.md, "No black window"). Measured on a Windows stand-in: 377 ms of black before,
  0 after. Not confirmed in After Effects yet: the owner's word is awaited. Opening the wheel from the Window menu with MOE Quick Home closed can still show black.
- **Customers have no MOE Quick on the update server yet.** 1.27.1 was prepared and must not be promoted: it has the black window.
- **Waiting for the owner:** the settings preview (prototypes/quick-settings), the plugin's new name, and whether the wheel should stop reaching the other MOE plugins on the same computer.

## What to read first
CLAUDE.md (Plugin scope + MOE Quick, Quick Apply, MOE Quick on its own / looks / by number, Proposals, Updates), then docs/features/QUICK_APPLY.md, QUICK_REACH.md, QUICK_LOOKS.md, QUICK_NUMBERS.md.

## Files
| What | Where |
|---|---|
| The wheel's window | `extension/quick.html`, `app/main.js` (mode `quick`), `app/ui/pie.js`, `quickPie.js`, `quickLooks.js` |
| Home and settings | `extension/panel-quick.html`, `app/ui/views/quickHome.js`, `settings.js pluginSettings` |
| Search, numbers | `app/ui/quickSearch.js`, `quickRank.js`, `features/quickapply/` |
| The shortcut and the window | `core/platform/hotkeyWin.js`, `shapeWin.js`, `app/quickLauncher.js` |

## How a version goes out from here
1. `git fetch origin editions/panels && git merge origin/editions/panels`; take the next number above both branches' docs/VERSIONS.md; release notes `release-notes/<version>.quick.txt`.
2. `npm run check` and the audits, commit, push `plugin/quick`, `npm run versions`, commit the list.
3. The owner's computer: `npm run trial -- --for quick --push` (the other plugins' trials stay as they are).
4. Customers: only the main chat prepares the update, and only the owner publishes it.
