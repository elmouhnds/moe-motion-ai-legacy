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
| Kashida (MOE Animate › Text › Tools) | `Kashida-*` (A), `KashidaB-*` … `KashidaF-*` — each `1x1` and `9x16` | 9.5 s | `capture/kashida.js` → `public/panel/kashida/` | Style proposals on ONE timeline (`src/clips/kashida/shared.tsx`); the owner chose **E** |
| Keys to Playhead (MOE Animate › Motion, key row) | `KeysToPlayhead-1x1`, `-9x16` | 8.7 s | `capture/keys.js` → `public/panel/keys/` | Batch 1 (Key timing, v1.20), Style E — `renders/{keys-to-playhead,space-keys,offset-keys,random-timing}-*.mp4` |
| Space Keys Evenly | `SpaceKeys-1x1`, `-9x16` | 8.7 s | 〃 | 〃 |
| Offset Keys (click · Shift · Alt) | `OffsetKeys-1x1`, `-9x16` | 11.6 s | 〃 | 〃 |
| Random Timing | `RandomTiming-1x1`, `-9x16` | 8.7 s | 〃 | 〃 |

### Batch 1 — Key timing (what is real)

- The panel card is the real key row of Animate › Motion; the button under the cursor is the panel's own hover
  style (captured with the pointer resting on it); the toast is the panel's own answer after the tool ran — on the
  preview's **mock** host, never an After Effects result.
- Before each run, `capture/keys.js` sets a small demo scene on the mock comp (`capture/keys-scene.json`: the keys'
  times, the playhead), so the result reads clearly. The clip's timeline is a **schematic** of After Effects' timeline
  (`src/kit/Timeline.tsx`) whose key times come from `extension/features/motion/keyPlan.js` on that same scene —
  `toPlayhead`, `spaceEvenly`, `offset`, `randomOffsets` (`src/clips/keys/plan.ts`). Random Timing also checks that
  the mock's own run gave the same start times as the maths, and refuses to build otherwise.
- Every new time is on the 25 fps frame grid, as the tools write it: Space Evenly's steps read 8 f · 7 f · 7 f · 8 f
  (0.3 s does not fall on a frame at 25 fps).

Style proposals (Kashida, `renders/kashida-{A,B,C}-*.mp4`, side by side in `renders/kashida-ABC-compare.mp4`):

- **A — Calm bloom** (MOE purple): one centred stage, soft accent bloom, the real panel rising at an angle with a cursor
  clicking its four options, lockup at the end.
- **B — Glass & Dial** (electric blue): a 3D glass slab over a reflective perspective floor, a radial dial shot at an
  angle with the active option lit, then the real panel as a floating product shot with a rack focus.
- **C — Editorial stat** (acid green): black grid page with crop marks, a live timecode and the live `MOE Kashida`
  value; the text's six joins as tiles lit by `kashida.joints()` per option, big counts (6 · 2 / 6 · 0 broken
  letters), the real panel flat beside them, the Breathe curve with a bright dot riding it (the same function the word
  breathes with).

Round 2 (the owner: "change the styles and the direction of the motion, keep the identity") — all three in the MOE
identity (purple `#8B63FF` on near-black, Alexandria, the mark, the real panel), each with its own direction of motion
(`renders/kashida-{D,E,F}-*.mp4`, side by side in `renders/kashida-DEF-compare.mp4`):

- **D — Depth** (forward, z): one camera that only moves forward. The word, the panel and the end arrive out of the
  dark far away and fly past the lens; depth of field blurs what is off the focus plane; star dust speeds up in each
  push; the four options float around the panel at different depths and the clicked one comes forward, lit.
- **E — Sweep RTL** (the owner's choice, now the template `src/kit/ClipE.tsx`) (lateral, right → left, the way Arabic reads): purple slabs wipe the frame between beats; the word
  arrives from the right with a motion trail; the titles rise out of masks; the options are a filmstrip of the real
  panel that pans left, a card showing its option only once the cursor has clicked it; a giant outline marquee runs
  behind.
- **F — Orbit** (rotation): scenes open and close through an iris (a purple ring sweeps out, the frame closes to a
  dot); the options orbit the real panel on a tilted ring and the clicked one swings to the front; the panel turns on
  a turntable; a bright dot circles the word; the mark spins into the lockup.

## Rebuild

```bash
cd videos/demos && npm ci
# 1. the panel preview (repo root, another terminal)
node tools/dev-server.js
# 2. captures (Playwright with its Chromium)
node capture/kashida.js
node capture/keys.js
# 3. render (in the cloud container, point Remotion at the pre-installed headless shell)
export MOE_CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render src/index.ts Kashida-1x1 out/kashida-1x1.mp4 --crf=16
npx remotion render src/index.ts Kashida-9x16 out/kashida-9x16.mp4 --crf=16
```

`npx remotion studio` opens the editor. Renders go to `out/` (git-ignored); approved finals are copied to `renders/`.

## Kit

`src/kit/` — `ClipE` (Style E as a template: stage · real panel with cursor, modifier key and toast · end lines),
`Timeline` (the key-timeline schematic), `Slabs`, `Cursor`, `Stage` (near-black, one accent bloom, dot grid, live grain, vignette), `Glass` (frosted card, thin bright
rim), `Mark` (logo), `theme.ts` (accents: MOE purple `#8B63FF`, blue, acid green — one per clip), `ease.ts`.

Remotion licence: free for individuals and companies of up to 3 people; a larger company needs a company licence
(remotion.pro).
