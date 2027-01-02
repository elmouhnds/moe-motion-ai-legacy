# MOE Quick for Premiere Pro: where it stands (2027-01-01)

The owner gave it a chat of its own (2026-12-30), on the branch `plugin/quick-premiere`. MOE Quick for After Effects is made on `plugin/quick`, everything else on `editions/panels`.

## Shared files
Premiere's plugin is made of MOE Quick's own files plus `premiere/overlay`; `tools/build-premiere.js` puts them together. There is never a second copy of the wheel.
- What only Premiere has (`premiere/`, `tests/premiere.test.js`, `tools/build-premiere.js`, `tools/audit-premiere.js`) is changed here.
- A shared file (`extension/app/ui/pie.js`, `proPick.js`, `quickSearch.js`, `quickSettings.js`, `quickPictures.js`, `quickLight.js`, `core/platform/hotkeyWin.js` and the like) is changed only when Premiere needs it, in a version of its own, and the
  After Effects chat is told. `npm run check`, `audit-quick` and `win-check --ae` must stay at 0 as well.

## State
- **1.56.0** is the newest trial: a right click changes a tool, the states as tabs, smoother ways in (docs/features/QUICK_PREMIERE.md). Not seen in Premiere.
- **1.55.0**: easier settings, Tools, Look, Shortcut, More (docs/features/QUICK_PREMIERE.md). Not seen in Premiere.
- **1.52.0**: the eight of each state, a click elsewhere closes the wheel, a smooth edge (docs/features/QUICK_PREMIERE.md). Not seen in Premiere.
- **1.47.0**: the quiet light and the smooth steps of 1.46 (docs/features/QUICK_SMOOTH.md). Not seen in Premiere.
- **1.45.0**: the wheel by what is there, keyframe commands, music endings (docs/features/QUICK_SMART.md). Not seen in Premiere.
- 1.44.0: a transition is pulled for its length in frames (docs/features/QUICK_PREMIERE.md). Not seen in Premiere yet.
- 1.40.0: the Pro wheel, sixteen commands, the person picks eight (docs/features/QUICK_PRO.md). The owner has not reported on it yet.
- The owner on the version before 1.39.0, in Premiere: it opens fast; Cut Here worked once and then not again; the answer should be lower. 1.39.0 has the fixes (a shortcut goes to the panel that had the keyboard). **Not confirmed in Premiere yet.**
- Premiere Pro 25.6 or newer for the link (`premiere/uxp`); older ones have ExtendScript and Premiere's own shortcuts.
- **Not on the customers' update server**, which has no feed for it. The owner: "Premiere بعد التجربة", after the trial.
- The three proposals of 2026-12-30: the pulled length approved and built; the clip under the playhead and the picture in the answer refused.

## What to read first
CLAUDE.md (MOE Quick for Premiere Pro, The Pro wheel, A shortcut goes to a panel, MOE Quick opens at once, Proposals, Updates), docs/features/QUICK_PREMIERE.md, QUICK_PRO.md, QUICK_FAST.md, then docs/plugins-QUICK.md.

## How a version goes out from here
1. Bring in `origin/plugin/quick` and `origin/editions/panels`; take the next number above the lists of all three branches; `release-notes/<version>.txt`.
2. `npm run check`, `node tools/audit-premiere.js`, `node tools/win-check/run.js`; 0 findings. Not at the same time: they use the same ports. A change in `premiere/uxp` raises `LINK`.
3. Commit, `npm run versions`, commit the list, push `plugin/quick-premiere`.
4. The owner's computer: `npm run trial -- --for quickpr --push`, and nothing else on the trial branch changes.
5. Customers: only the main chat prepares it, only the owner publishes it.
