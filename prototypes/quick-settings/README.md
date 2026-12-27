# Preview: MOE Quick's own settings (2026-12-27, approved by the owner and built in 1.28.0)

The real panel of this branch on the test After Effects, patched before the page is built. Nothing here is in the plugin.

`node build.js && python3 mk.py` makes `quick.html` (the panel) and `index.html` (the page with before / after and approve · edit · reject). `node shot.js` takes pictures.

| Proposal | What it is |
|---|---|
| gear | a settings button on the wheel, across from the close button |
| sheet | the settings open where the wheel is: Look · Shortcut · Slices · About, with a See-through number (0 to 40 %, 14 now) |
| home | MOE Quick Home and Settings name no other plugin; Quick keeps its own theme, colour and motion |

`quickSettings.js` is the new page, `patch.js` what changes in the present files, `proto.css` its look, `acts5.js` the hand that plays the scenes.

## When it is approved, building it needs
- the shortcut changed in the wheel's window to reach the panel that holds the helper (an event: `applyQuickKey` lives in Home only);
- `.pie-set` and `.qs` in `SHAPED` (`extension/app/main.js`), or the window's cut hides them;
- See-through as a number the helper is given (it is a fixed 220 of 255 in `core/platform/hotkeyWin.js` now);
- the pieces of `styles.css` it uses in `quick.html`, which loads only `tokens.css` and `app.css`;
- Quick's own `ui.quick` settings, apart from the theme the other plugins share; the Quick inside the full panel stays as it is;
- the trial switch kept for trial copies; icons through `tools/build-ui-icons.js`; tests, the five audits, docs.
