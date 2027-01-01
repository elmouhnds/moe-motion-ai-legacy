# MOE Quick's own settings (v1.28)

The owner approved three ideas on a live preview (2026-12-27, prototypes/quick-settings), and they are built as previewed.

| Idea | What it is |
|---|---|
| **The gear** | a small button (24 px) on the wheel, beside the close button: the owner's correction of the preview |
| **The card** | the settings open where the wheel is: Look, Shortcut, Slices, About |
| **On its own** | MOE Quick Home and the settings name no other plugin; theme, colour and motion are Quick's own |

## How it works
- One module, `app/ui/quickSettings.js`, draws the card for both places. In the window it is a solid surface with one outline (`.qs` and `.pie-set` in `main.js SHAPED`).
  `app.quickSheet` keeps the window open while it is there. The arrow goes back to the wheel, Esc closes, and the shortcut always brings the wheel.
- **No black between two pictures**: the window is cut by the helper a moment after the page asks. So what leaves (the wheel, the card) stays painted with `.gone` for 150 ms, out of the
  measuring, and the card is measured two frames after it is drawn. A redraw of the wheel passes `still`, so its entrance is not played twice.
- **Settings**: `ui.quick` = `{ theme, accent, motion, glass }`, read only through `own(app)`, which corrects a damaged value. The wheel's own are in `ui.pie` as before.
- **Only the plugin** (`scope.quickAlone`): the Quick that comes with the full panel has no gear and follows the panel's theme.
- **See-through** is the whole window's alpha, never the page's. The helper that holds the shortcut is told `alpha 153..255` before `ready`, and at once for a visible window.
  The card is solid (255); after a change the window shows the new number for 1.1 s. A window opened from the menu with no panel holding the shortcut has no alpha.
- **The shortcut** is held by a panel (Home, or another MOE plugin). The card sends `RENEW`; the holder's running helper takes the new one itself (v1.28.2, `key <mods> <vk>`) and lets the old one go only when Windows gave the new one; refused, the old one stays and goes back into the settings. It writes `{ combo, on, reason, refused }` to `quick-key` and sends
  `CHANGED`. *Ready* is said only for the present shortcut and a holder whose claim is fresh. An older MOE plugin does not know `RENEW` and takes the new one at its next start.
- **About**: the real update flow (`app.checkUpdates` / `updateNow`), the trial switch on trial copies, *Send a problem* (`report.js` kind `note`: the person's words and the
  versions), *Reset these settings* (My eight stays). Since v1.50 *Slices* holds an eight for each selection: QUICK_CASES.md.
- Gone from Quick: the frame switch (*Only the wheel*; a copy that had it off is put back on once), *Hold Q* and *Right hold* on this page, the list of MOE plugins.
- The wheel still runs the tools of the MOE plugins on the computer (docs/features/QUICK_REACH.md): whether it should is the owner's open question.

## Check
`tests/quicksettings.test.js`, `quickveil`, `quickbare`; `node tools/audit-quick.js` (5 themes x 8 states x both places). **Not in After Effects yet.**
