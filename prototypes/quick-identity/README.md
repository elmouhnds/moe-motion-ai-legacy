# MOE Quick: the pictures in MOE's own identity (proposal, fourth round; nothing is built in the plugin)

Turned down before: one two-tone key as the hero (820a06b), the selected layer as the hero (c0cbe8b), Google's Material look (4b54972).
The owner: like Google only in being simple; the shapes and the identity are ours.

- `identity.js`: the hero is MOE's own mark (measured from `extension/icons/moe-mark-128.png`). Three shapes: a square tile (what After Effects
  has), a gold diamond (a preset from outside), a white circle (a tool from outside). Black, white, violet for the thing, gold for the change.
- Proposals: `style` (the pictures), `wheel` (the wheel itself, CSS `.mat` in `build.js`), `out` (presets and tools from outside), `more` (`more.js`).
- The names in `more.js` are from memory: check them in After Effects. The light theme of `.mat` was not looked at.
- `:has()` is used here; After Effects' Chromium 99 does not have it: use a class when building.

Build: `node build.js && python3 mk.py`. Check: `node lib.js && node sheet.js out.png 0.42` and `node shot.js <folder>`. The sheet's notes on
Strobe Light and Checkbox Control are right: they have two states.
