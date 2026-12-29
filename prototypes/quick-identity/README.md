# MOE Quick: the pictures after Google's Material 3 Expressive (proposal, third round; nothing is built in the plugin)

Turned down before: one two-tone key as the hero (820a06b), the selected layer as the hero (c0cbe8b). The owner then asked for "google material 5";
no release of that name was found (December 2026 search), so this follows Material 3 Expressive.

- `identity.js`: a family = one shape + one tonal colour (`FAM`, `SHAPE`); the container springs from a circle into the shape. Shapes and colours
  are drawn here, nothing of Google's is copied (no logo, font or asset).
- Proposals: `style` (the pictures), `wheel` (the wheel itself, CSS `.mat` in `build.js`), `out` (presets and tools from outside), `more` (`more.js`).
- The names in `more.js` are from memory: check them in After Effects. The light theme of `.mat` was not looked at.
- `:has()` is used here; After Effects' Chromium 99 does not have it: use a class when building.

Build: `node build.js && python3 mk.py`. Check: `node lib.js && node sheet.js out.png 0.42` and `node shot.js <folder>`.
