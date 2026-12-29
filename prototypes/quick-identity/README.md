# MOE Quick: the wheel and its pictures, simple (proposal, fifth round; the `orb` was built in 1.36.0)

Turned down before: a two-tone key (820a06b), the selected layer as the hero (c0cbe8b), Google's Material look (4b54972), MOE's mark in a tile
(d0c1c4b). The owner: something simple, elegant, that only looks easy.

- `identity.js`: one disc in two halves; no frame, ground or logo. The tones come from the panel's own text colour and background; the accent
  marks only what acts. Colour effects use a violet and peach disc.
- The owner liked it and asked for a quicker motion: one round is 1.5 s (was 3), the change about half a second.
- Then: is there something more modern? Three treatments of the same pictures (`__Q.look`): flat, `orb` (soft light in colour), `dots` (a matrix).
- Proposals: `style`, `orb`, `dots` (one of the three) (the pictures and the quiet wheel, CSS `.mat` in `build.js`), `out` (presets and tools from outside), `more` (`more.js`).
- The names in `more.js` are from memory: check them in After Effects. The light theme was not looked at.
- `:has()` is used here; After Effects' Chromium 99 does not have it: use a class when building.

Build: `node build.js && python3 mk.py`. Check: `node lib.js && node sheet.js out.png 0.42` and `node shot.js <folder>`.

Since 1.36.0 the plugin holds the result (`extension/app/ui/quickLight.js`); this build patches the files of 1.34.0 and does not run on newer ones.
