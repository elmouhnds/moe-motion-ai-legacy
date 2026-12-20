# MOE Motion — tool demo clips

Short premium "product shot" clips, one per tool, built with **Remotion 4** (React). Square 1080 × 1080 and vertical
1080 × 1920, 30 fps, 6–10 s each. Name in the videos: **MOE Motion** or the plugin (e.g. **MOE Animate**) — never
"MOE Motion AI", and no AI button in any capture (owner).

## What is real in a clip

- **The panel** is the real MOE panel UI, captured from the browser preview (`node tools/dev-server.js`, a mock After
  Effects host) with Playwright on a fake clock, so every still is deterministic. It is the panel's own preview — **never
  an After Effects render**, and the videos do not claim one.
- **The motion on the stage** runs the tool's own maths where there is one (e.g. Kashida calls
  `extension/features/text/kashida.js` `stretch()` — the same code the After Effects expression runs).
- Fonts: Alexandria (SIL OFL 1.1, `public/fonts/LICENSE-alexandria-OFL.txt`), the panel's own display face.
- Logo: the MOE mark path from `extension/app/ui/art.js`.
- No music and no sound effects yet. Any music added later must be CC0 or made in-session, with its licence noted here.

## Clips

| Clip | Compositions | Length | Captures | Notes |
|---|---|---|---|---|
| Kashida (MOE Animate › Text › Tools) | `Kashida-*` (A), `KashidaB-*`, `KashidaC-*` — each `1x1` and `9x16` | 9.5 s | `capture/kashida.js` → `public/panel/kashida/` | Three style proposals on ONE timeline (`src/clips/kashida/shared.tsx`), waiting for the owner's pick |

Style proposals (Kashida, `renders/kashida-{A,B,C}-*.mp4`, side by side in `renders/kashida-ABC-compare.mp4`):

- **A — Calm bloom** (MOE purple): one centred stage, soft accent bloom, the real panel rising at an angle with a cursor
  clicking its four options, lockup at the end.
- **B — Glass & Dial** (electric blue): a 3D glass slab over a reflective perspective floor, a radial dial shot at an
  angle with the active option lit, then the real panel as a floating product shot with a rack focus.
- **C — Editorial stat** (acid green): black grid page with crop marks, a live timecode and the live `MOE Kashida`
  value; the text's six joins as tiles lit by `kashida.joints()` per option, big counts (6 · 2 / 6 · 0 broken
  letters), the real panel flat beside them, the Breathe curve with a bright dot riding it (the same function the word
  breathes with).

## Rebuild

```bash
cd videos/demos && npm ci
# 1. the panel preview (repo root, another terminal)
node tools/dev-server.js
# 2. captures (Playwright with its Chromium)
node capture/kashida.js
# 3. render (in the cloud container, point Remotion at the pre-installed headless shell)
export MOE_CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render src/index.ts Kashida-1x1 out/kashida-1x1.mp4 --crf=16
npx remotion render src/index.ts Kashida-9x16 out/kashida-9x16.mp4 --crf=16
```

`npx remotion studio` opens the editor. Renders go to `out/` (git-ignored); approved finals are copied to `renders/`.

## Kit

`src/kit/` — `Stage` (near-black, one accent bloom, dot grid, live grain, vignette), `Glass` (frosted card, thin bright
rim), `Mark` (logo), `theme.ts` (accents: MOE purple `#8B63FF`, blue, acid green — one per clip), `ease.ts`.

Remotion licence: free for individuals and companies of up to 3 people; a larger company needs a company licence
(remotion.pro).
