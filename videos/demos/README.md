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
| Ease Curves (MOE Animate › Motion Control, keys selected) | `EaseCurves-1x1`, `-9x16` | 11.5 s | `capture/rec/ease.js` → `public/rec/ease.*` | Batch 2 (recorded panel, Style E) — `renders/<kebab-id>-*.mp4` |
| Wiggle (Animate › Motion block) | `Wiggle-*` | 10.0 s | `capture/rec/wiggle.js` | 〃 |
| Trim Paths (Animate › Motion block) | `TrimPaths-*` | 10.4 s | `capture/rec/trim.js` | 〃 |
| Delay (Animate › Motion block) | `Delay-*` | 10.3 s | `capture/rec/delay.js` | 〃 |
| Entry (Animate › Entry) | `Entry-*` | 11.3 s | `capture/rec/entry.js` | 〃 |
| Reveals (Animate › Reveals — the Presets tab of 1.20) | `Reveals-*` | 21.5 s | `capture/rec/reveals.js` | 〃 |
| Titles (Animate › Text › Animate) | `Titles-*` | 10.5 s | `capture/rec/titles.js` | 〃 |
| Typewriter (Animate › Text › Tools) | `Typewriter-*` | 10.0 s | `capture/rec/typewriter.js` | 〃 |
| Text tools (Lens, Highlight, Rotator, Karaoke, Outline, Echo) | `TextTools-*` | 11.1 s | `capture/rec/texttools.js` | 〃 |
| Counter (Animate › Text › Numbers) | `Counter-*` | 11.7 s | `capture/rec/counter.js` | 〃 |
| Stagger Layers (key row) | `StaggerLayers-*` | 8.7 s | `capture/keys.js` → `public/panel/keys/` | Batch 3 (key row, Style E) — read back from the mock |
| Reverse Keys (key row) | `ReverseKeys-*` | 8.7 s | 〃 | 〃 |
| Mirror Keys (key row) | `MirrorKeys-*` | 8.7 s | 〃 | 〃 |
| Clone Keys (key row) | `CloneKeys-*` | 8.7 s | 〃 | 〃 |
| Retime (key row) | `RetimeKeys-*` | 8.7 s | `capture/keys.js` → `public/panel/keys/` | Batch 4 (finishes MOE Animate, Style E) — read back from the mock |
| Copy / Paste Motion (key row) | `CopyPasteMotion-*` | 10.5 s | 〃 | 〃 |
| Loop (Animate › Motion, Add) | `LoopKeys-*` | 12.5 s | `capture/loop.js` → `public/panel/loop/` | 〃 |
| Anchor (Motion Control rail, click · Alt) | `AnchorPoint-*` | 10.9 s | `capture/layer.js` → `public/panel/layer/` | 〃 |
| Align · Space evenly (Motion Control rail) | `AlignLayers-*` | 10.9 s | 〃 | 〃 |
| Parent to Null (Motion Control rail) | `SmartNull-*` | 8.7 s | 〃 | 〃 |
| MoGraph · Arrange (layouts, Alt morph, Animate morph, Apply) | `MgArrange-*` | 15.8 s | `capture/rec/arrange.js` → `public/rec/arrange.*` | Batch 5 — **MOE MoGraph**, recorded panel (Style E) — `renders/mograph-<id>-*.mp4` |
| MoGraph · Clone (count, spacing, Apply) | `MgClone-*` | 12.1 s | `capture/rec/clone.js` | 〃 |
| MoGraph · Effectors (falloff, behaviours, Spring) | `MgEffectors-*` | 15.2 s | `capture/rec/effectors.js` | 〃 |
| MoGraph · Colours & Tracers | `MgColours-*` | 16.1 s | `capture/rec/colours.js` | 〃 |
| MoGraph · Trails | `MgTrails-*` | 11.3 s | `capture/rec/trails.js` | 〃 |
| MoGraph · Text Cloner | `MgTextCloner-*` | 11.0 s | `capture/rec/textclone.js` | 〃 |
| MoGraph · Carousel | `MgCarousel-*` | 12.5 s | `capture/rec/carousel.js` | 〃 |
| MoGraph · Proximity | `MgProximity-*` | 11.0 s | `capture/rec/proximity.js` | 〃 |
| MoGraph · Cells | `MgCells-*` | 12.3 s | `capture/rec/cells.js` | 〃 |
| Design · Backgrounds (stage, styles, palettes, Apply) | `DsBackgrounds-*` | 19.9 s | `capture/rec/backgrounds.js` | Batch 6 — **MOE Design**, recorded panel (Style E) — `renders/design-<backgrounds|templates|shapes-icons|product-ui|brand|guides|scene-check|deliver>-*.mp4` |
| Design · Templates (Lower Third, Arabic, Apply) | `DsTemplates-*` | 14.8 s | `capture/rec/templates.js` | 〃 |
| Design · Shapes & Icons (double-click insert) | `DsIcons-*` | 14.0 s | `capture/rec/icons.js` | 〃 |
| Design · Product UI | `DsProductUI-*` | 15.0 s | `capture/rec/productui.js` | 〃 |
| Design · Brand (clients, Apply brand) | `DsBrand-*` | 13.3 s | `capture/rec/brand.js` | 〃 |
| Design · Guides (safe zones, thirds, Tune after) | `DsGuides-*` | 17.9 s | `capture/rec/guides.js` | 〃 |
| Design · Scene Check (read, measure, storyboard) | `DsSceneCheck-*` | 14.1 s | `capture/rec/scenecheck.js` | 〃 |
| Design · Deliver (every format, Create) | `DsDeliver-*` | 14.2 s | `capture/rec/deliver.js` | 〃 |
| Look · Styles (Deep Shadow, Glow, Light Sweep, Soft Shadow, drag, Add Style) | `LkStyles-*` | 17.9 s | `capture/rec/lookstyles.js` | Batch 7 — **MOE Look**, recorded panel (Style E) — `renders/look-<styles|glass|zoom|cursor|grade>-*.mp4` |
| Look · Thick Glass (Chrome, Liquid Gold, Arctic Ice, tint, Make Thick Glass) | `LkGlass-*` | 18.2 s | `capture/rec/lookglass.js` | 〃 |
| Look · Zoom (Punch-in, Smooth Zoom, Detail, Spotlight, ▶ Punch-in) | `LkZoom-*` | 15.3 s | `capture/rec/lookzoom.js` | 〃 |
| Look · Cursor (Arrow, Hand, ▶ Clicks) | `LkCursor-*` | 13.7 s | `capture/rec/lookcursor.js` | 〃 |
| Look · Key & Colour (▶ Analyze Shot, ▶ Grade) | `LkGrade-*` | 17.0 s | `capture/rec/lookgrade.js` | 〃 |
| Quick · the wheel over After Effects in its five looks | `QkLooks-*` | 18.0 s | `capture/rec/quicklooks.js` | Batch 10 — **MOE Quick 1.26.1**, recorded (Style E) — `renders/quick-<looks|screen|find|mine|home|hold>-*.mp4` |
| Quick · Live screen: the middle plays the command | `QkScreen-*` | 16.0 s | `capture/rec/quickscreen.js` | 〃 |
| Quick · search: a typo, Arabic, Enter on 9 layers, what you used last | `QkFind-*` | 15.4 s | `capture/rec/quickfind.js` | 〃 |
| Quick · My pie: change a slice, drag to swap | `QkMine-*` | 16.0 s | `capture/rec/quickmine.js` | 〃 |
| Quick · Quick Home: by selection, MOE, the five looks, the shortcut | `QkHome-*` | 22.1 s | `capture/rec/quickhome.js` | 〃 |
| Quick · Hold Q in the panel, release on Cascade In | `QkHold-*` | 14.7 s | `capture/rec/quickhold.js` | 〃 |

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

### Batch 3 — Stagger · Reverse · Mirror · Clone (what is real)

- Same template and panel shots as batch 1. These four are host ops (`keys.reverse`, `keys.mirror`,
  `motion.stagger`), so the timeline does not recompute them: `capture/keys.js` clicks the real button and reads every
  layer's start time and Transform keys (time, value, selection) back from the **mock** host; `src/clips/keys/plan.ts`
  draws exactly that and refuses to build when the read-back does not hold the expected keys.
- Reverse labels each key by its value (1 · 2 · 3) so the swap is visible even where a time does not move; Mirror /
  Clone label the pasted copies by the key whose value they carry (3′ 2′ 1′ / 1′ 2′ 3′). Selection is drawn as read.
### Batch 2 — Recorded panel (what is real)

- These tools have their own live preview in the panel (a stage that plays the tool's maths: Trim plays
  `animatePlan.trim`, Delay plays `delay.simulate`, Titles plays `titles.frameAt`, the ease graph draws the keys' own
  curve). So the clip plays a **recording of the real panel** on the preview's mock host: `capture/recorder.js` drives
  the page with Playwright on a **paused** fake clock (each frame is exactly 1/30 s of the panel's time — see the
  clock note below), one screenshot per frame at 30 fps, while the pointer moves and clicks the
  real buttons (`capture/rec/<id>.js`, run with `node capture/record.js <id…>`); ffmpeg makes `public/rec/<id>.mp4`,
  and `<id>.json` holds the pointer's path, the captions and the preview's rectangle.
- `src/kit/RecE.tsx` plays it in Style E: scene 1 and 3 show the panel's own preview (cropped from the recording),
  scene 2 the recorded panel with a camera that follows the pointer. The pointer and its click ring are **drawn** on
  the recorded path (Playwright's pointer is invisible in a screenshot); every click is a real click on the panel.
  When the camera has panned away from the preview (Ease, Titles, Entry), the same recording's preview floats beside
  the card as a picture-in-picture, so the result of each click stays in sight.
- Wiggle's stage is the panel's labelled stand-in of the feel (After Effects' noise is its own). Nothing here is an
  After Effects render and the videos do not say otherwise.
- The ease recording starts after one warm-up run (the panel's result strip moves the layout once). On Position the
  drag on the curve cannot overshoot — the panel clamps the speed and says so, as the tool does.
- Titles fit their frame: `src/kit/fit.ts` measures each line with the real font before the first frame.
- **Clock note (fixed during batch 6):** the first takes of batches 2 and 5 used `clock.install()` alone, which lets
  the page's time also run in real time — each screenshot (~150 ms) aged the panel's previews, timers and toasts by
  far more than a frame, so the previews played about five times too fast and toasts vanished early. The recorder
  now pauses the clock (`clock.pauseAt`); batches 2 and 5 were recorded and rendered again.

### Batch 4 — Retime · Copy / Paste Motion · Loop · Anchor · Align · Null (what is real)

- Same template (`ClipE`) and the same method as batch 3: the capture clicks the real button in the preview and reads
  the **mock** host back; each clip's `plan.ts` draws that read-back and refuses to build when it does not hold what
  the clip says (Retime's percentage, Loop's `loopOut("<mode>")` expression, the anchor on the corner with the box
  unmoved, equal gaps, every layer parented to the null).
- Retime scales the key spans by the read-back (the scene's spans are whole multiples of 4 frames so 75 % is exact).
  Copy / Paste Motion copies Logo's keys and pastes them on Subtitle and Light Sweep as a move (an offset), as the tool
  does.
- Loop's graph is a drawing of After Effects' documented `loopOut()` after the last key — never a render; the panel's
  own expression is printed under it, as written (tag line dropped).
- The layer clips draw the comp as a **labelled schematic** (`src/kit/CompView.tsx`, "schematic" in its corner): each
  layer is its `sourceRectAtTime` box placed by its read-back position, anchor and scale. In the Null clip, the null
  moving its children after the run is a drawing of what parenting does; the tool writes no key.

### Batch 5 — MOE MoGraph (what is real)

- Same method as batch 2: the real panel (`?panel=mograph`, the `layout` preview fixture: nine cards, a logo, an
  animated headline) is recorded on the **mock** host while the pointer clicks its real buttons. The Instrument's stage
  and the library tiles are the panel's own drawings of the tools' maths (`grid/sim.js`, the tiles' plans) — not After
  Effects renders, and the videos do not say otherwise.
- Every run ends with the panel's own toast (e.g. "MOE Grid 1: 9 layers arranged", "MOE Effector 1 on MOE Grid 1
  (9 items)"): the viewport is sized so the toast, fixed to the panel's bottom, falls inside the recording.
- Off camera, before a recording starts: Effectors and Colours build a grid first with the panel's own Build Grid
  (an effector or a colour needs one); Text Cloner removes the headline's position keys on the mock (the tool refuses a
  keyed Transform — it said so in the first take); Cells selects four cards (a 2 × 2 needs four).
- When a run adds controls above the tiles (Text Cloner's new grid, Cells), the page is scrolled back so the tile sits
  where it was; Colours selects the grid again after the tracer (a new layer takes the selection, as in After Effects)
  and uses the panel's own Refresh. `capture/rec/libtiles.js` refuses to finish when a tile does not come back.

### Batch 6 — MOE Design (what is real)

- Same method as batches 2 and 5 (`?panel=design`, the `layout` fixture), on the **mock** host. The Backgrounds stage,
  the palette cards, the template / Product UI tiles and the guide drawings are the panel's own previews — not After
  Effects renders. Deliver's board and Scene Check's storyboard are the panel's labelled schematics from measured
  boxes ("schematic, not a render" is on screen).
- Every run ends with the panel's own answer: a toast ("MOE Background added", "Lower Third "سارة أحمد" — 4 layers in
  its own comp MOE Template 1", "MOE Icon • Rocket inserted and animated", "Brand applied to 9 layers", "8 guides
  added", "3 of 3 comps created — originals untouched"). Guides and Deliver show the panel's **Tune After** strip
  appear at the top after the run; the crop includes it, so the page moves down for a visible reason.
- Off camera: Templates, Guides, Scene Check and Deliver select one layer (Logo) first so the context strip keeps its
  height; Brand selects the nine cards (the brand colours the selection). `capture/rec/designpage.js` opens each page
  at the top (a page keeps the scroll of the tab its link was on).
- The safe-zone captions say what the panel says: social safe zones are approximate published figures.
- Product UI was recorded and rendered again after the panel's cut-name fix: the first take showed "Notificatior"
  (the NEW badge took the room); the name is whole now (docs/features/NO_CUT_NAMES.md, v1.20.1).

### Batch 7 — MOE Look (what is real)

- Same method as batch 6 (`?panel=look`, the `layout` fixture), on the **mock** host. The Styles and Looks stages and
  the Zoom / Cursor / Grade tile drawings are the panel's own previews — not After Effects renders.
- Every run ends with the panel's own toast: "Soft Shadow on 1 layer", "Arctic Ice thick glass on 1 layer",
  "Zoom 150% · 1.00–3.55s", "MOE Cursor 1: 3 clicks", "Card 5: neutral · luminance 50%" (Analyze Shot — the mock's
  pixels, not a real shot) and "Graded 1 layer — MOE Grade verified".
- Off camera: Styles, Thick Glass, Zoom and Key & Colour select Card 5 first; Cursor selects Cards 2, 5 and 8 (one click
  per selected layer). The Key & Colour clip closes the **Tune After** strip ("Done tuning — the result stays") before
  the end so the last frame shows the tiles again.
- Left out because they refuse on this fixture (honestly, before writing): Screen Key (no green / blue screen) and
  Cursor · Arrow (needs Position keys).

### Batch 11 — every clip again on 1.27.0 (what is real) — replaces the recordings of batches 1–7 and 9

- The owner's plugin moved on (1.20 → 1.27.0), so every clip except MOE Quick (batch 10, 1.26.1) was recorded again on
  the panel of `editions/panels` **24d31da (v1.27.0 — a trial build the owner has not published)**, served from a
  separate checkout; the recorder and the clips stay on this branch. Same mock host, same fixture — the panel's own
  preview, **never an After Effects render**.
- Two files of that checkout were not 1.27.0's own, only on the local server: `tools/dev-server.js` from this branch
  (it serves `assets/previews/*.webp` to the browser preview — batch 9) and the `.st-meta` / `.st-name` hunk of
  `de34399` (No cut names: "Notification" + NEW on Product UI). The 1.27.0 line does not have that fix yet: without it
  the Product UI tile reads "Notificatior".
- What changed in the panel, and so in the clips:
  - every number is the keyframe slider (1.24.6): Wiggle drags Amount and Delay drags Delay on the slider instead of
    a dial; Kashida's Stretch / Duration are sliders.
  - Animate's Presets tab is now **Reveals** (its In and Out moves are in Entry): `Presets-*` became `Reveals-*` —
    organic edges, the Shapes and Wipe sets, Ink Bleed's settings, Apply.
  - MoGraph is one instrument: Arrange · Clone · Effect · More on its stage and ONE Apply in the bottom dock (Build Grid,
    Clone and Add Effector are that Apply on their mode); Arrange also shows Animate morph. After the Effect run the
    new effector null is selected, so the dock honestly asks for a grid again.
  - Design's tabs are Backgrounds · Templates · Deliver (Shapes & Icons, Product UI and Brand open from Templates); a
    background is added by the sticky bar's Apply.
  - after a run the context header can be a line shorter; at the top of a page the page moves up with it
    (`libtiles.scrollBack` only fails where the page could scroll back and did not).
- The key-row, Loop, Layer and Kashida stills (`capture/keys.js`, `loop.js`, `layer.js`, `kashida.js`) were captured
  again from the same panel; their answers (toasts) are the mock's.

### Batch 10 — MOE Quick 1.26.1 (what is real) — replaces batch 8

- MOE Quick changed in 1.25–1.26 (docs/features/QUICK_REACH.md, QUICK_LOOKS.md on `editions/panels`), so batch 8
  (1.20) was recorded again. The panel code is `editions/panels` at **075ca7d (1.26.1)**, served by its own
  `tools/dev-server.js` from a separate checkout; the recorder and the clips are this branch's. Mock host throughout.
- **The window over After Effects** (QkLooks, QkScreen, QkFind) is the preview's `?mode=quick` — the same page After
  Effects opens. In After Effects the window is cut to what the page draws (`main.js SHAPED`); the recorder measures
  the same parts at every frame (`Rec.shapes`) and the clip shows the recording through that outline. The look is
  switched as its setting does (the window opens again in the new look), so each look starts on a cut.
- **Live screen**'s middle plays MOE's drawing of each command (`quickLooks DEMO`), never the user's layers.
- **No After Effects menu command runs**: the mock does not answer them ("After Effects has no menu command …"), so
  the wheel's commands are only pointed at. What runs: an effect from the search (Glow on 9 layers, the answer card
  with *Ctrl Z undoes it*) and Hold Q › Cascade In (MOE's tool).
- **The effects in the search** carry After Effects' own display names and categories (`capture/aeNames.js`), put on
  the effects the mock implements — the mock calls them "Glo2" in a category "Mock". In After Effects the list is
  `app.effects` itself. The search, its ranking (typo, Arabic), *What you used last* and the run are the panel's own.
- My pie and Quick Home are settings only. Shortcuts shown are After Effects' published defaults.

### Batch 9 — Animate › Presets (what is real) — on 1.27 this tab is Reveals (batch 11)

- Same method (`?panel=animate`, the `layout` fixture, Logo selected), on the **mock** host. Each tile plays when the
  pointer rests on it: what it plays is MOE's **bundled preview render** (`extension/assets/previews/*.webp`, made by
  `npm run previews` from the preset's own plan) — not an After Effects render, and the end card says so.
- Until this batch the browser preview could not load those renders (`tools/dev-server.js` served `assets/…` only
  under `/extension/`); a dry run of every earlier recording (`MOE_DRY=1 node capture/record.js <id>`) showed that none
  of them asked for one — only the Presets tab uses them — so no earlier clip changed.
- Clicking Ink Bleed opens its settings with the Tool Card ("Will do"); Reveal runs `quick.reveal` through the executor
  ("Ink Bleed on 1 layer", with its read-back). The run leaves its controller null `MOE FX 1 Controls` selected, so the
  last frames honestly show the Reveal tiles as not ready for a null.

## Rebuild

```bash
cd videos/demos && npm ci
# 1. the panel preview (repo root, another terminal)
node tools/dev-server.js
# 2. captures (Playwright with its Chromium). Batch 11 (every clip but Quick) was recorded on 1.27.0: serve a checkout
#    of editions/panels 24d31da with this repo's tools/dev-server.js and de34399's app.css hunk (see batch 11)
node capture/kashida.js
node capture/keys.js
node capture/loop.js
node capture/layer.js
node capture/record.js ease wiggle trim delay entry titles typewriter texttools counter
node capture/record.js arrange clone effectors colours trails textclone carousel proximity cells
node capture/record.js backgrounds templates icons productui brand guides scenecheck deliver
node capture/record.js lookstyles lookglass lookzoom lookcursor lookgrade
# MOE Quick (batch 10): serve the 1.26.1 panel — a checkout of editions/panels, `node tools/dev-server.js` there
node capture/record.js quicklooks quickscreen quickfind quickmine quickhome quickhold
node capture/record.js reveals
# 3. render (in the cloud container, point Remotion at the pre-installed headless shell)
export MOE_CHROME=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render src/index.ts Kashida-1x1 out/kashida-1x1.mp4 --crf=16
npx remotion render src/index.ts Kashida-9x16 out/kashida-9x16.mp4 --crf=16
```

`npx remotion studio` opens the editor. Renders go to `out/` (git-ignored); approved finals are copied to `renders/`.

## Kit

`src/kit/` — `RecE` (Style E around a panel recording, follow camera), `fit.ts` (fit a title to the frame), `ClipE` (Style E as a template: stage · real panel with cursor, modifier key and toast · end lines),
`Timeline` (the key-timeline schematic), `LoopGraph` (a value graph with loopOut after the last key), `CompView` (a schematic comp from read-back boxes), `Slabs`, `Cursor`, `Stage` (near-black, one accent bloom, dot grid, live grain, vignette), `Glass` (frosted card, thin bright
rim), `Mark` (logo), `theme.ts` (accents: MOE purple `#8B63FF`, blue, acid green — one per clip), `ease.ts`.

Remotion licence: free for individuals and companies of up to 3 people; a larger company needs a company licence
(remotion.pro).
