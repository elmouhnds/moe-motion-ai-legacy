# MOE Quick: one style for the pictures (proposal, nothing is built in the plugin)

Three proposals, each before / after on the real wheel and on the mock: one style (`identity.js`), a shape for presets and a shape for tools from
outside (`outPreset`, `outTool`), and a wider library (`more.js`: 110 effects, 63 drawn new and 47 with the nearest effect's picture; 32 commands).

- The names in `more.js` were written from memory (Adobe's sites could not be reached). Check them in After Effects before building.
- The pictures are drawings of the idea, not After Effects renders. Scripts and panels from outside have a shape only: Quick does not run them.
- Build: `node build.js && python3 mk.py`. Check: `node lib.js && node sheet.js out.png 0.42` and `node shot.js <folder>`.
- `quick.html`, `index.html` and `lib.html` are generated.
