# MOE Quick - 30 second film (made with 1.27.0)

Four files from one timeline: English and Arabic, 16:9 (1920 x 1080) and 9:16 (1080 x 1920), 60 fps, 30 s, -14 LUFS.
The films themselves are not in this folder (they are given to the owner); this is everything needed to make them again.

Story, 120 BPM, one beat = 30 frames:

| time | what |
|---|---|
| 0 - 4 s | You need one blur: Effect, Blur & Sharpen, Gaussian Blur ... "All this?" |
| 4 - 6 | One shortcut: Ctrl Shift Space, the wheel opens |
| 6 - 11 | Type it: `blur 40`, Enter, done on 4 layers, one Ctrl Z; then `glow 60` (Arabic film: توهج ٦٠) |
| 11 - 16 | Or just pull: Easy Ease to 80 %, no Graph Editor |
| 16 - 20 | It knows what you picked: text, shape, keyframes, 4 layers |
| 20 - 24 | Five looks |
| 24 - 30 | Free, MOE Quick, Download free, moemotion.com |

**What is real and what is drawn**
- The wheel, the search list, the numbers and the answers are pictures of the real MOE Quick window, running on the test
  host in a browser with a held clock (`capture.js`). They are not a recording from After Effects.
- After Effects around it (menus, comp, timeline), the blur and the glow are drawn here. The easing is the real curve of
  the influence that the wheel shows.
- It says "free right now", not a date, so it stays true for as long as the offer runs.
- Menu and effect names are After Effects' own English names. No "AI" in the film (the owner).

**Make it again**
1. `npm i remotion@4.0.532 @remotion/cli@4.0.532 react react-dom typescript @types/react @fontsource-variable/inter`
2. Fonts into `public/f`: `extension/assets/fonts/alexandria-*.woff2` and Inter's `inter-latin-wght-normal.woff2`.
3. In the repo root `PORT=4197 node tools/dev-server.js`, then here `node capture.js` (pictures into `public/w`).
4. `npx remotion render src/main.tsx EN-16x9 out/en.mp4` (`AR-16x9`, `EN-9x16`, `AR-9x16`).
5. Sound: `mix.py` (numpy, scipy, soundfile), with the samples in `aud/sp` (github.com/sonic-pi-net/sonic-pi, `etc/samples`)
   and `aud/ken` (github.com/Calinou/kenney-interface-sounds). Both are CC0. Then two-pass loudnorm to -14 LUFS / -1.2 dBTP.

Remotion is free for a company of up to 3 people; a larger one needs its licence (remotion.pro).
