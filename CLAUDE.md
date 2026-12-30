# MOE Motion AI — Engineering Rules

Permanent rules for anyone (human or AI) working in this repository.

## Product
- MOE Motion AI is an **independent** After Effects 2025 panel. It has no runtime dependency on any other MOE product (Blender, Premiere) or any shared backend.
- It is a **workbench of real tools**, not a chatbot. AI is optional and contextual; every local tool must keep working with no internet and no API key.
- **Size is not a constraint** (owner, v0.46): bundle whatever makes it premium — real preview media, larger libraries, richer assets — as long as it stays fast in AE (lazy-load big assets, never block the panel's start).
- The UI is organized **by creative purpose** (Motion, Expressions, Tools). Never by technology: no "Offline" / "Online" / "AI" sections.

## Platform facts (verified, see docs/CAPABILITY_AUDIT.md)
- Target: After Effects 2025 (25.x) on Windows 11 → **CEP 12** (Chromium 99, Node.js 17.7.1) + **ExtendScript (ES3)**.
- UXP for After Effects is **not** available in AE 2025. Do not use UXP APIs. Re-evaluate when Adobe ships it (public beta announced for late 2026).
- Use only APIs documented in the After Effects Scripting Guide (docsforadobe.dev) and CEP 12 docs. **Never invent API methods.** When unsure, read the docs and cite them in code comments.

## Architecture rules
- `extension/host/` = ExtendScript only. ES3 syntax: no `let/const`, arrow functions, `JSON`, `Array.prototype.forEach/map/indexOf`, `Object.keys`, `String.trim`; **no ES3 reserved words as names or keys** (`final`, `default`, `class`, `int`, `short`, `char`, `native`…); **ASCII-only source** (use `\uXXXX` in strings). Run `npm run lint:jsx`. Host tests run in Node, which is more permissive than ExtendScript — the linter is the guard.
- The panel talks to ExtendScript **only** through `core/host/bridge.js` → `MOE_dispatch(op, argsJson)`. Only ops registered in `MOE.ops` can run. **No generic eval entry point, ever.**
- Host ops are small, explicit primitives. Business logic (targets, ordering, presets, verification) lives in JS tools so it is testable.
- Every capability is a **registered tool** (`core/registry.js` documents the contract). Add tools by adding a file in `extension/features/<module>/` and listing it in `features/index.js`. No giant files.
- Every tool runs through `core/executor.js`: validate → fresh context → requirements → permission → prepare → execute → **verify by read-back** → checkpoint → history.

## Safety rules
- Mutating tools must declare `recovery` and implement `verify()`. Recovery `undo+checkpoint` also needs `checkpoint()` + `restore()`.
- Wrap every mutating host op in one `app.beginUndoGroup / endUndoGroup` (try/finally).
- Address properties by `{ layerId, indices[], matchNames[] }` and verify matchNames on resolve. Refuse to write if the active comp changed (`compId` check).
- Never report success without reading the resulting host state. `status: success` only when `verify()` passes.
- AI output is untrusted input: plans/recipes may only reference registered `ai.callable` tools, and all args are re-validated locally. AI-originated changes always require user approval (hard rule in `permissions.js`).
- **No generated scripts are executed.** Tool Factory produces data-only recipes made of existing tools.
- Do not silently unlock layers, delete data, or scan the whole project. Read only the active comp + selection, with limits.
- Effects MOE adds are named `MOE …`, updated in place (never duplicated), and restorable. Never touch effects MOE did not create, except to *temporarily* bypass MOE's own colour effects during measurement (always re-enabled in `finally`).
- Effect parameters: resolve by English name first; match-name/order fallbacks only when the effect has the exact expected parameter count (`expectParams`). A host op that cannot resolve everything must remove what it added and fail with the parameter list.
- Arabic text: never animate per character by default (letters disconnect) — use Words/Lines; set RTL + universal composer when applying Arabic fonts.
- Never modify shared sources (e.g. `SolidSource.color`) as a side effect; use per-layer effects.
- Text animators, layers and effects MOE creates are named (`MOE In`, `MOE Out`, `MOE In Drift`, `MOE Out Drift`, `MOE Accent`, `MOE Brand Fill`, `MOE Prox …`, `MOE Effector N`, `MOE Grid N`, `MOE Adapt • …`, `MOE Zoom`, `MOE Spotlight N`, `MOE Cursor N`, `MOE Glass N [Tint|Rim|Shadow]`, Thick Glass `MOE Glass N [Map|Prism R|Prism B|Reflect|Highlights|Shadow|Caustic]` + the pre-comp `MOE Glass N Map`, `MOE Trim`, `MOE Counter`, `MOE Typewriter`, `MOE Icon • …`, `MOE Shape • …`, `MOE Background` with `MOE Gradient` / `MOE Mesh` / `MOE Grain`, `MOE Palette Fill`, `MOE Clone n · <layer>`, `MOE Vignette`, `MOE Stare Target`, `MOE Delay …`, `MOE BG Loop` / `MOE BG Amount` / `MOE BG Colour`, `MOE Grid Twist` / `MOE Grid Delay`, `MOE Clone Colour`, `MOE Audio · <layer>`, `MOE Word n · <layer>` / `MOE Line n · <layer>` / `MOE Letter n · <layer>`, `MOE Kashida`, `MOE Path` (mask), `MOE Highlight`, `MOE Rotator`, `MOE Box · <layer>`, `MOE Karaoke`, `MOE Gradient A|B`, `MOE Outline · <layer>` with `MOE Draw` / `MOE Stroke`, `MOE Echo n · <layer>` with `MOE Echo Colour`, `MOE Bars · <layer>`, `MOE Lens` (animator + slider), `MOE Follow` (slider), `MOE Trail N`, `MOE Tracer · <grid>`, `MOE Template N` / `MOE Template N · <part>`, `MOE Matte · <layer>` with `MOE Matte Soft`, `MOE FX N Map|Matte|Edge` pre-comps with `MOE FX Ramp|Noise|Wipe|Liquid|Steps` and the layers `MOE FX N Matte|Edge Matte|Glow|Controls`, `MOE Click N <part>` / `MOE Click N Controls` (`// MOE Click`, `// MOE FX` expressions), `MOE Blur`, `MOE Style • <name>`) and expressions are tagged (`// MOE Proximity`, `// MOE Grid`, `// MOE Glass`, `// MOE Expr`, `// MOE Zoom Follow`, `// MOE Counter`, `// MOE Typewriter`, `// MOE Kashida`, `// MOE Rotator`, `// MOE Box`, `// MOE Gradient`, `// MOE Lens`, `// MOE Follow Position`, `// MOE Background`, `// MOE Stare`, `// MOE Delay`, `// MOE Clone Colour`, `// MOE Trail`, `// MOE Tracer`, `// MOE Style`) — Trash (`rigs.remove`) relies on these tags and names so they can be found, replaced and removed safely.
- Layout maths lives in pure modules (`features/grid/layouts.js`, `features/adapt/planner.js`); generated expressions must mirror it, and tests compare mock-evaluated expressions with the pure maths.
- Never claim AI generates images or video: Claude writes prompts; generation is a separate provider.
- Bundled third-party content keeps its licence next to it (`assets/icons/LICENSE-lucide.txt`, `assets/fonts/LICENSE-sora-OFL.txt`); regenerate icon data with `node tools/build-icons.js` from the pinned `lucide-static` dev dependency — never hand-edit `lucide.json`.
- Design system (v0.23, docs/features/DESIGN_SYSTEM.md): controls are 24 / 28 / 32 px (`--h-s/m/l`), icons 12 / 14 / 16 / 20 (`--ic-*`), corners `--r` 6 / `--r-lg` 8 / pill — never a new size. Generic icons come from Lucide via `tools/build-ui-icons.js` (add to its `MAP`, re-run; never hand-edit `icons-ui.js`); draw a MOE icon only for a motion idea Lucide has no word for (16 grid, 1.5 px, outline).
- Brand import (v0.25, docs/features/BRAND_IMPORT.md): web content is untrusted data — HTTPS only through `platform.http.get` (size-capped, no execution, parsed as text), sent to Claude labelled as data; every AI field is re-validated in `scan.cleanAI`; nothing is saved or written to AE until the user clicks Save. Keep the no-AI local scan working for websites. Brand application (v0.26, docs/features/BRAND_IN_ACTION.md) goes through `brand.applyAll` / `brandRoles` — colours by role are always contrast-checked against the background; never change a shared solid source (use *MOE Brand Fill*); brand actions resolve from the active client (`kit.activeBrand`).
- UI colours come from tokens; every theme × accent must pass `tools/check-contrast.js`. Artwork (`app/ui/art.js`) draws with token colours so it follows themes (fixed colours only for illustrative swatches).
- Imported preset packs are untrusted: re-validate every preset against its tool's schema (`core/presetPacks.js`).
- Ease maths lives in `features/curves/bezier.js` (pure, tested): a curve becomes AE temporal ease per segment (influence from the handle's time, speed from slope × average speed). Position takes one non-negative speed — never pretend an overshoot was applied there; report it.
- Transform changes that must not move pixels (anchor) compensate position with the layer's own scale and rotation (2D, maths) or measure it with AE's own `toWorld` / `fromWorld` through a temporary probe (3D-rotated / auto-oriented); every Position key shifts. When scale / rotation animate, the result is exact at the playhead and the report says so — never silently.
- Micro-tools (Motion Kit) act in one click on the selection — no tiles, no Apply step; options on right-click; modifier variants (Shift / Ctrl / Alt) instead of more buttons. Study the reference tools before designing a new one (docs/features/MOTION_KIT.md).
- Grid (v0.19): one expression holds all layouts (`grid/expressions.js buildAll`); `grid/layouts.js` (`place`, `placeMorph`, `modifiers`) is its reference — change both together; tests compare mock-evaluated values with it. Reordering rewrites only `var i = N`. Never build a grid from items already in one.
- Background motion (`features/design/bgMotion.js`) must loop exactly: build every term from sin / cos of 2π·time / Loop and whole multiples; vector maths with `add()`, never `array + array` (text in AE's JavaScript engine); tests compare mock-evaluated expressions with `pointAt` / `colorAt`.
- Simulation expressions (Delay) must stay bounded (≤ 300 frames per evaluation) and have a plain-JS reference that tests compare against.
- Two panels (main + Motion Kit) share one data folder: the store re-reads a document when the other panel rewrote it, and settings re-read before an update. Never cache a document forever.
- Thick Glass (v0.27, docs/features/THICK_GLASS.md): effects that read another layer (CC Glass Bump Map) get its source only — no effects, masks or transforms — so the height map is a pre-comp (`glass.map`) whose copy is linked to the source by expressions; keep `thick.mapTransform` and the precision test together. Only `glass.removeMap` deletes project items, and only `MOE Glass N Map` comps nothing else uses.
- Pixel measurement uses the documented probe pattern (temporary null + expression `sampleImage` + `valueAtTime`); the probe is removed in `finally` and the layer count is verified.

## AI / cost rules
- The API key lives only in the secret store (Windows DPAPI, `%APPDATA%\MOE Motion AI\secrets.dat`). Never in source, settings, logs, or history. The logger scrubs `sk-ant-…` patterns.
- Send compact context (`core/ai/contextPack.js`): active comp + selection, truncated expressions, no file paths.
- Keep system prompts deterministic (sorted tool catalog) so prompt caching works. Put volatile data in the user message.
- Default model `claude-opus-5-5`, effort `medium`, structured outputs (`output_config.format`). Forced `tool_choice` returns 400 on Opus 5.5 — do not use it.
- Respect the monthly budget gate in `core/ai/cost.js`.

## UI rules (v0.6.2 — learned from the flicker / dead-click report)
- Render through `app.scheduleRender()` / state changes; the shell **morphs** the DOM in place (`dom.morph`). Never clear and rebuild the root. Give list items and canvases a stable `data-key`.
- Event handlers go through `h(..., { onclick })` so morph can swap them; direct `addEventListener` only on inputs / textareas / selects (those are rebuilt) or elements marked `data-fresh` (morph replaces an element when the old OR the new one is `data-fresh` — never reuse one for a different element).
- No hover / active style may move or resize an element (no transform, margin, padding, size, flex changes) — it makes elements tremble under a resting pointer. Use colour, border, shadow, brightness.
- Anything that calls the host in the background must be throttled, adaptive to the host's answer time, and paused during pointer presses; AE runs ExtendScript on its main thread.
- `npm run stress` must pass before a release.
- Library sections end with the sticky action bar (`library.actionBar`); tiles show readiness from the tool's own `requires` + `prepare` — never a separate rule list.
- A run the user may want again passes `{ label }` to `app.runTool` so F4 / ↻ can name it.
- Run `node tools/audit-ui.js` (and `tools/audit-summary.js`) after UI changes: 0 JS errors, 0 unreachable or unnamed controls.
- One-click entry points (pie, Home suggestions, search) go through `app/ui/actions.js` and its `ready()` check; keep the smart pie sets at 8 fixed positions (direction is the memory).
- New sections belong to a workspace in `studio/sections.js` `WORKSPACES` and to a `workflow.STAGES` group.
- **One style: Control** (v1.24, docs/features/ONE_STYLE.md — the owner): the full panel and every plugin look the same; Bento, Glass and MOE are gone (`layouts.RETIRED` opens in Control). Do not add a style unless the owner asks. Its tabs are `panels.FULL` / `PANELS`; a new page goes into `sections.WORKSPACES`, so it is in the Libraries row and Ctrl+K (tested). `layoutParts.js` holds what pages share.
- `workflow.js` (v0.28, trimmed in v1.24): only deep features that need explaining get a `POWER` entry (what · when · needs · 3 steps · real `open` / `try` refs) — Ctrl+K and the Assistant show them. The first ten of `quick/bar.DEFAULT_BAR` are `workflow.EVERYDAY` (Alt+1…0) — never put housekeeping there.
- Assistant (v0.28, docs/features/ASSISTANT.md): one floating button (v0.85: its own mark `assistant.js MARK` — never Lucide `sparkles`, that is the Look stage; a 44 px tile whose rim turns only for a reason — a suggestion once, thinking continuously — and whose body is solid; pages keep 60 px of end room for it; v0.86: the button says AI; the window's order is fixed — what it sees → Suggested now → Do it for me / Ask a question (one list at a time, prompts from `workflow.PROMPTS` / `ASK`) → text box; the Claude / Offline pill comes only from the conversation (`assistant.mode`), never from a guess about the key); plans go through `planner.validatePlan` and need approval like the Copilot; suggestions are a badge, never a pop-up; the offline path (`workflow.keywordsOf` → Ctrl+K results + Power cards) must keep working with no key. Arabic keyword patterns match whole words.
- One place per tool (v0.29, docs/features/FEWER_CLEARER.md): a Quick action may not copy a library tile or another action (same tool + args — `tests/fewer.test.js`); a preset goes on the Quick Bar as the tile itself (`tile:<section>/<id>`). Removing or renaming an id needs a `bar.MIGRATE` entry so saved bars, pins, pie and Recent keep working. A new section must be in the Libraries row — `tests/layouts.test.js` checks it.
- Motion Control (v0.30, docs/features/MOTION_CONTROL.md): space follows content — the graph grows, small tools (anchor 3×3, align icons) sit in a rail inside the same block; ease / anchor / align live only in the Motion Control (`layoutParts.controlTop`), never again as separate groups. Ease Copy goes through `motion.pasteEase` (same engine as Ease Curve). Tools are ordered by function and the sequence of the work.
- Space follows content (v0.31, docs/features/SPACE_FOLLOWS_CONTENT.md): a group's size follows what it holds — opposite moves are one block with a switch (Animate In / Out / Draw On), opposite actions one pair control (Flip), related actions one labelled row (Loop), icon-only tool tiles are buttons, tile grids use `tileCols` (no orphan tile). A tool appears once across the tabs (tested in `tests/space.content.test.js`); never add a group that repeats the Motion Control (ease / anchor / align / curve library). Empty Recent is not rendered.
- Library pages (v0.32, docs/features/LIBRARY_PAGES.md): settings open where you click — beside the tiles from 600 px (`studioWide`), under the clicked row when narrower (`library.js` / `shapes.js` splice the Inspector after the row; columns are explicit so the row is known). A library whose tiles serve different jobs gets `modes` (one set at a time) instead of filter chips; icon-only tool tiles render as rows with their hint. Keep filters on one line.
- Cloner + Effectors (v0.33, docs/features/CLONER_EFFECTORS.md): the direction is advanced tools for pro results (owner, after mCloner Pro). Extend an existing engine before adding a tool (the Cloner is `grid.build clones`, not a new tool). Effector maths lives in `features/grid/effectors.js` (`apply` is the reference, `code()` the expression) — change both together; tests compare mock-evaluated expressions with it. Use a hash (`hs`), not a seeded LCG's first value, for per-item randomness. Grid item expressions are `· v3`; upgrade older ones with `factsOf` (never move an item). Grid effector nulls are `MOE Effector N` with an `Effector Type` control (Proximity's effector nulls share the name without it).
- Clone Colours (v0.34, docs/features/CLONE_COLOURS.md): colour per clone is one `MOE Clone Colour` Fill per item whose Color expression (`effectors.colourCode`) reads the grid null's Colour Mode / Colour 1–4 / Colour Seed and each effector's Colour × Colour Mix; `paletteColour` + `colourWithEffectors` are its reference — change them together. Effectors without colour controls (v0.33) must keep working (try / catch).
- Spring / Inertia Effector (v0.35, docs/features/SPRING_EFFECTOR.md): a spring is a step-response sum over the effector's own past (`effectors.springTerms`), bounded by `SPRING` (≤ 60 samples, ≤ 3 s, Decay ≥ 2) — never an unbounded frame loop. Each effector's result is one function of time (`termsAt` / `TQ`); add new effector behaviour there so the spring follows it. Spring 0 must stay the plain maths; effectors without Spring controls must keep working.
- Target & Audio Effectors (v0.36, docs/features/TARGET_AUDIO_EFFECTORS.md): new effector types are appended to `effectors.TYPES` (never reorder — the menu index is stored in AE) and handled in `termsAt` + `TQ` together. Audio comes only from After Effects' own Convert Audio to Keyframes (`audio.amplitude`, menu command found by name, never an invented id); the amplitude layer is `MOE Audio · <layer>`, reused, and removed on restore only by the run that made it.
- Object & Text Cloner (v0.37, docs/features/OBJECT_TEXT_CLONER.md): new layouts are appended to `layouts.MODES` (the menu index is stored in AE) with their maths in `rawPlace` and `lay()` together. Text is split only by `text.split` (measured with sourceRectAtTime on a temporary duplicate, never guessed); Arabic is split by words only; the source text layer is hidden, never deleted, and restore brings it back. In Place must not move anything — its read-back compares comp boxes, not values.
- Field Effectors (v0.38, docs/features/FIELD_EFFECTORS.md): new falloffs are appended to `effectors.FALLOFFS` (menu index stored in AE) and handled in `weight` (reference, with `{ t, luma }`), `TQ` and `colourCode` together. The Image field reads another layer only through `sampleImage` in the expression (never by measuring from the panel); never change the Field layer itself.
- Templates (v0.49, docs/features/TEMPLATES.md): a template is a pure plan (`design/templates.js`) of real layers — texts are created first and measured by After Effects (`text.create` → `sourceRectAtTime`), shapes are sized from those measurements, never guessed; all parts are `MOE Template N · <part>` parented to the null `MOE Template N`, built since v0.94 in their own comp `MOE Template N` placed as one layer (`container: 'layers'` for the old way); a failure removes everything made so far. Arabic templates mirror the layout and set RTL + the universal composer. The tile preview draws the same plan. With an active client (v0.51) the brand fills only what the user did not set (`templateTool.withBrand`), and the text on an accent is contrast-checked. Text never leaves the frame (v0.52): each line has a `maxWidth` and `text.create` shrinks it by After Effects' own measurement (floor 40 %); shapes follow the fitted size.
- Tool Cards (v0.66, docs/features/TOOL_CARDS.md): a tool says what it will do BEFORE it runs. The card comes only from `core/toolcard.js` (the tool's own `prepare()` + optional `explain()`, under the executor's lock and requirement rules) — never a second rule list, never a host call. A tool whose preview does not say what it acts on and writes adds `explain()`. One action per screen: the library Inspector uses `renderTool(…, { bare: true })` and the sticky bar is the one Apply; a param the tile chooses is `tileFixed`. A list grouped by target puts the groups that fit the selection first (`groupBy` / `groups`). New ideas are queued in docs/research/SMART_TOOLS_STUDY.md §4.
- Smart Layer (v0.67, docs/features/SMART_LAYER.md): a surprise is said before Apply (`card.warnings`) and a conflict the context can already see stops in `prepare()`, never halfway through a run. Hover Cards use the same `toolcard.card()` as the Inspector — never a second description. The Layer Reader reads only on a click (`rigs.find`), lists only MOE-named effects and `// MOE`-tagged expressions, reads numbers back only by an exact match of the preset's own code (`quick.parse`, never a guess), and removes one item at a time. Markers are written only with `MarkerValue` through `markers.add`, carry a MOE comment, and Restore removes only those (time + comment). Sound is read only through After Effects' own Convert Audio to Keyframes.
- Look & Feel (v0.68, docs/features/LOOK_AND_FEEL.md): a page whose job is one instrument gets a composer (`section.composer`): a live stage of the real result, its main choices always visible, the rest in Fine-tune — never the same setting twice. Picking a plain palette keeps the user's style and motion. The stage plays; palettes are cards of the real background (`paletteCard.js`, v0.73) that play their motion only under the mouse (v0.75). Brand (v0.73, docs/features/BRAND_KIT_LAYOUT.md): client cards + tabs; the 3 example clients are seeded only into an empty list. `backdrop-filter` stays out of `app.css`; CSS must exist in Chromium 99 (no `color-mix()`, `:has()`, container queries). No banners.
- Control (v0.70, docs/features/CONTROL_STYLE.md): a square is a registered tool's own args (`layoutControl.plan`, pure, tested) — never a second engine; ease / anchor / align stay in the Motion Control. The Mix bar's line comes from `toolcard.card`, and one Apply runs each tool through the executor in order, stopping (and saying what ran) at the first that is not ready or fails — never a combined host call. Sliders go through `scrub.js` (`axis: 'y'`). Layout (v0.71): Move / Add groups, the tune block beside the Motion square, the Motion Control folded for layers, Libraries one scrolling row, the rail icons only; the context strip is hidden only on Control's home and never over a host error. Pages (v0.72, `layoutControlPages.js`): a square on Text / Design / Look / Deliver is a library tile, text preset or Quick tool (same tool + args), only one-click ones; Apply goes through `library.applyNow`; the page never switches by itself (a dot marks the one that fits). Motion (v0.74): entrance animations play once when an element appears and never on hover; Reduced motion must turn every one off; a Mix's switches are never restored on (only its numbers, `cc-tune`). A Mix is one undo step per tool it runs (v0.94 corrected the v0.75 claim of one group — After Effects closes a group when each call returns).
- Progress (v0.63, docs/features/PROGRESS.md): tools get a stepping host from the executor — never cache `host` outside execute, and never swallow the `STOPPED` error; a long tool is many SHORT host calls (Stop works between them), never one call that loops for minutes.
- Links (v0.62, docs/features/LINKS.md): a MOE expression that reads another layer uses `thisComp.layer("Name")` with the `// MOE` tag and is written through `expressions.set` — the host adds the layer's permanent id (`U.linkCode`); never write such an expression another way, never resolve links by guessing. `tests/links.test.js` checks every tile and tool.
- Engine 2 (v0.61, docs/features/ENGINE2.md): never call app.beginUndoGroup outside `U.withUndo` (one host call = one undo group — see One Ctrl+Z below); every key goes through `keys.write` (frame grid; `subframe: true` only with a reason); a tool that reads the layer's own value under a key snaps first (`core/framegrid.js`), and reads ALL values in one `props.values` call (per-item `time`) — never one call per layer or key; locked layers are handled by `core/lockpolicy.js` (declare `ui.lockedOk` only when the selection is a reference). `fpsmatrix` and `lockedmatrix` must stay green.
- SaaS Interaction (v0.60, docs/features/SAAS_INTERACTION.md): a click point is ALWAYS the target's visual centre measured by After Effects at the click time (`layers.bounds`), never the anchor; the press is keys on the layer's own Scale (read at each key time) with the Position offset P + (1 − f)(C − P) so it presses in place; the cursor is `MOE Cursor N` (removed by Restore with exactly the target keys). Stagger order by screen is `animatePlan.screenOrder` on measured boxes (pure, shared with the preview).
- Styles + Shakes (v0.59, docs/features/STYLES_SHAKES.md): a shake is real keys from `quick/shakePlan.js` (deterministic, eased, back to rest), written as the layer's own value at each key time + the offset — never an expression, never overwriting the animation. A style is one native effect `MOE Style • <name>` set by English parameter names; never set a parameter whose stored scale is unknown (Drop Shadow Opacity, Glow Threshold).
- Apple Motion (v0.58, docs/features/APPLE_MOTION.md): blur in a move is `MOE Blur` (Gaussian Blur) keyed by `animatePlan.blur` on the move's own timing — one per layer, reused, restored exactly; previews draw the same plan. New curves go in `bezier.PRESETS` (pure); text presets stay by word / line unless marked not Arabic-safe.
- Product UI (v0.57, docs/features/PRODUCT_UI.md): UI pieces are templates (`design/uiKit.js`, `kit: 'ui'`) on the Templates engine — extend it, never a second builder; each piece animates the way it is used, with ONE key list per part and property (the preview reads the first). Texts must end above their shapes (`layers.move` after the shapes; tests read the timeline order).
- **Smart controls (v0.56, owner — docs/features/SMART_CONTROLS.md): before adding a button, give the existing control the power** — a gesture where the hand already is (drag, double-click, Shift ×10 / Ctrl fine / Alt variant, wheel only while focused, Esc cancels), After Effects' own habits, the plain way still working and named in the tooltip, live feedback then ONE commit (never a host write per pixel or key press), safe clamps. Every number goes through `app/ui/scrub.js attach`; a slider's double-click restores its default.
- **One slider for every number** (v1.24.6, the owner chose it - docs/features/KEYFRAME_SLIDER.md): `ccControls.slider`, a big number on a thin line with a plain keyframe as the handle. Never a dial, a bar or another look for a number; the line's curve is `curveOf`, used by the drawing and the drag together.
- No cut names (v0.54, docs/features/NO_CUT_NAMES.md): a name never ends in "…" — it wraps (two-line clamp); only a description may be shortened, and then its full text is in a tooltip. Run `node tools/audit-cut.js` after UI changes: 0 cut names.
- Guide presets (v0.53, docs/features/GUIDE_PRESETS.md): guide positions live in `grid/guidePresets.js` (pure; tile previews draw `lines()`); social safe zones are approximate published figures — say so in the result, never present them as official. Every icon the UI names must exist (`tests/guides.test.js`); add generic ones through `tools/build-ui-icons.js`.
- Real Previews (v0.47, docs/features/REAL_PREVIEWS.md): a tile's preview plays the keys its tool writes — build them in a pure plan (`quick/animatePlan.js`) used by both the tool and `thumbs.js`; never a generic ease in a preview of a real preset. Tests compare the keys written on the mock with the plan.
- Live Preview (v0.39, docs/features/LIVE_PREVIEW.md): previews run the real maths (`features/grid/sim.js` → `effectors.js`), never a look-alike; anything only After Effects has (sound, a layer's pixels) is a labelled stand-in. The preview never calls the host in the background — reading the user's grid is one click (*Use my grid*).
- Self-Test (v0.40, docs/features/SELF_TEST.md): it works only in its own `MOE Self-Test …` comp (removed by id + name in finally, with the solids only it used) and never touches the user's comps; a new advanced tool gets a check in `selftest/runner.js CHECKS` that compares After Effects' own read-back with the reference maths and undoes the tool. Report numbers, never just "OK".
- Clone Trails (v0.41, docs/features/CLONE_TRAILS.md): trail copies read the source by name through expressions (`grid/trail.js code`, reference `at`) — refuse when the name is not unique; copies are unparented and follow the source's comp point; never keyframe the copies.
- Bake (v0.42, docs/features/BAKE.md): read every value (`bake.sample`) before writing anything; keys follow `features/bake/plan.js` (LINEAR within `TOL`, HOLD where linear is invalid) and the read-back compares the keys with the samples. Save each property's expression **and its own keys** before clearing them (`bake.write`), so Restore is exact. Stay within `plan.LIMITS` and refuse before writing when a bake would exceed them.
- Smart Arrange (v0.43, docs/features/SMART_ARRANGE.md): tools an artist uses one after the other sit next to each other — declare them in `tests/helpers/families.js FAMILIES`; `tests/arrange.test.js` checks every button list. Words are never cut (two-line names).
- Sidebar Menus (v0.46, docs/features/SIDEBAR_MENUS.md): a sidebar menu is ONE job done many times a day from any tab (Select, Parent & Link, In / Out, Loop, Guides — v0.53, the fifth and last), as 2–5 labelled rows with families side by side — never a whole tab, at most five, never a tab's name; each button also keeps its place in a tab (`tests/norepeat.test.js`).
- Select Modifiers (v0.46, docs/features/SELECT_MODIFIERS.md): a button's modifier variants are data (`mods` on the Quick action) read only by `bar.withMods`; every renderer passes its click event to `run(app, e)`. Shift = add, Alt = remove for selections (After Effects' own keys). Right-click always opens options; Alt-click does only where the action has no Alt variant.
- No Repeats (v0.45, docs/features/NO_REPEATS.md): one button per job on a screen. Before adding a button, check where that job already is one click (a tab, its ▾ quick menu, the Motion Control, the search box, the Assistant button). A second copy on the same screen is clutter; the owner's Quick Bar and pins are exempt. Removing one needs proof that its job stays reachable (`tests/norepeat.test.js`); `node tools/audit-repeat.js` must stay at 0.
- Find Fast (v0.44, docs/features/FIND_FAST.md): distance = how often it is used — a tool a motion designer uses daily gets buttons on Home (a group or labelled rows), never only a text link; rare / deep tools stay on their page. No two different tools (or presets) share a name — `tests/findfast.test.js` compares every visible name; merge a duplicated job instead of keeping two names (with a `bar.MIGRATE` entry). Every one-click button is findable in Ctrl+K (English and the assistant's Arabic words).
- Expression buttons on the Quick Bar carry their preset's own numbers (`quickbar.tileAction`, `bar.resolve` for Kit rigs) — never let a form default replace them.

## Previews, kits and brand motion (v0.75, owner)
- **A text-animation preview plays a phrase that fits the preset's unit** (v1.13.2, the owner — `features/text/samples.js`): by letters two short words ("MOE Motion" / "مو موشن"), by words a phrase on two lines, by lines three lines — never the user's long text or a single word.
- Titles (v1.14, docs/features/TEXT_TITLES.md — the owner's Text Motion Presets): a title is In · Hold · Out from `features/text/titles.js` (pure: `build` is what `text.title` writes, `frameAt` is what the page previews); every animator is one Range Selector with ONE keyed property (Offset, or Advanced › Amount for a drift); Motion Ease becomes key influence (`EASE_FIT`, tested against the presets' power curve); never per-character 3D (draw it in 2D); letters switch to words for Arabic. The Typewriter types the Source Text through `typewriterPlan.SRC` (the expression IS the reference) and one `MOE Typewriter` slider.
- Text tools (v1.15, docs/features/TEXT_TOOLS.md): Split Text extends the ONE `text.split` host op (After Effects measures every piece; Arabic never by letters — `split.js` counts like the host cuts); Kashida stretches by a Source Text expression that IS `kashida.SRC` (joining rules there only, never inside lam-alef or between a letter and its harakat); Text on Path uses After Effects' own Path Options on a `MOE Path` mask (mode None) drawn from `textPath.shape` sized by `text.pathInfo`'s measurement, or the user's own mask; Highlight is a named animator by words (Units = Index). The Text page's previews draw the tools' own maths.
- Text page v1.16 (the owner chose the prototype): three sides Animate · Tools · Numbers; timing is one timeline bar (`textTitles.timeline`, drags through `scrub.track`); a new text tool's options come from its own params (`textToolsUi.genericTune`) — never a second options list; a number set on the preview is a `DRAGS` entry. Expressions the tools write are their plan's SRC (`textPlans2`), tested equal to the reference.
- Smart Null (v1.17, docs/features/SMART_NULL.md — the owner): Parent to Null decides in `quick/nullPlan.js` (pure): roots only (never break a hierarchy inside the selection), the null under the deepest shared parent, 3D anchor points in the parent's space, above a matte pair, a unique name; a replaced link is said before Apply (`Keep links` leaves it out). One write call, read back; it lives in the Motion Control rail beside Anchor and Align. Motion is the first tab (Animate and the full panel), then Entry. v1.18: the row is Null · Release · Follow (under Align in every width). Release reads first (`layers.nullUsage`: children, animated, used by an expression or a matte), refuses locked children / an animated null, removes only a real null nothing uses, Ctrl+Z is its undo. Follow Position writes `followPlan.SRC` (tested equal to `followPlan.at`) + one `MOE Follow` slider; never replaces a user's Position expression.
- Entry, finer (v1.35, docs/features/ENTRY_COMPOSER.md — the owner approved each part from previews): the bar says *Applied* only from its own record AND After Effects' keys (`entryBar.confirm`, one read, only for a selection with a record); Update = its own checkpoints back, then the tool at the recorded `at` — never a second copy, never an edit of the keys. Trying a choice never writes, never calls the host. The `fine` slider and the touches go to another page only after its own preview. `--accent-rgb` is the accent for `rgba()`.
- Page touches (v1.37, docs/features/PAGE_TOUCHES.md — the owner approved all nine from a live preview): trying a choice presses the page's own button on a dry copy (`tryOn.js`), so a new page or choice needs only a stage, never a second drawing; anything new a render registers outside the DOM must be silent while a page is drawn aside (`scrub.muted`, `widgets.setAside`). A new slider gets its words in `numberWords.js` or none. A tool with a record goes into `pageBar.TOOLS` with its slot and its traces (`rigs.present`); never another bar.
- The Text tab's Numbers side is the Number Counter (kept as the owner likes it): one `layoutPanel.textSwitch` in the same place on every side, the Text tab stays lit on the Counter (`panels.TAB_OF`), and both use the page's sticky bar.
- A preview of anything that moves plays **when the mouse rests on it** (Calm); Inspector / tool previews you are tuning keep playing. Palette cards play their real motion on hover.
- **Style Kits** (`app/ui/kits.js`): a look or technique with its own style (SaaS, Apple Glass, Kinetic Type, Social, MoGraph…) gets its tools gathered on one kit page, in build order — refs to EXISTING tools only (never a copy, never a second engine); general tools stay where they are. A new technique becomes a new kit; every ref must resolve (tested).
- **Smart Kits (v0.76, docs/features/SMART_KITS.md)**: interface ideas may be NEW ones, not only a rearrangement of what exists (owner) — but still made of registered tools. A recipe is 2–4 of its kit's own refs run in order through `kitRun.runRecipe` (readiness before every step, one `executor.batch`, stops honestly); never a combined host call, never a tool the kit does not list. Kits are `look` or `technique`. Progress is session memory (never presented as what the comp holds). The *Working in* strip is opt-in, on Home only. A user's own recipe (v0.77) obeys the same rules through `kits.makeRecipe` (2–4 of the kit's own runnable refs, a unique name) and is never offered when one of its tools no longer resolves; removing one asks first. Since v0.78 a recipe is prechecked (`kitRun.precheck`) and never starts with a step that `needs` something; a tool whose result the next steps act on must be in `PRODUCERS`. A recipe anywhere else is the ref `recipe:<kit>/<id>` — never a copy of its steps. Imported recipes are untrusted data (`importMine`).
- A brand's motion identity is its own Ease Out / Ease In (`profile.motion.ease`); Brand ease applies it through `motion.smartEase`.

## Controls on demand (v0.87, docs/features/CONTROLS_ON_DEMAND.md — the owner's rule)
- A tool puts in Effect Controls only the sliders its own settings use — never every variable of the technique. A new effector control belongs to a group in `effectors.GROUPS` and to `needed()`; the item expression reads it with `ev(name, time, default)` and that default must equal `effectors.defaults()` (tests compare a lean effector with a full one). Never read an optional control without a default.
- Changing what the item expression reads from an effector needs a new expression version (now `· v4`) and the rewrite of older items in `grid.effector` (`factsOf` — parse stored code without its `MOE-LINK` ids). The six core controls stay on every effector (older Clone Colour expressions read them unguarded).
- Controls are added later only by `grid.effectorControls` (missing ones, defaults, restorable) — never by rebuilding the effector.
- Quick expressions: `live` defaults to true; a preset's sliders are exactly its own `nums`.
- The grid null (v0.93): a new control goes into `MODE_CONTROLS` / `COMMON_CONTROLS` AND into `gridNeeded()` (or a `GRID_GROUPS` group). Item expressions read the null only through `c(name)`, which falls back to `DFT` — the grid's built values baked in the head (`gridDefaults(params)`, carried through rewrites by `factsOf().defaults`). Never read a grid control with `G.effect(...)` directly except layer pickers inside try. Anything that writes a grid control must cope with it not being there (`grid.update` adds it). Proximity's `needed()` reads the names out of the generated code — keep it that way.
- Wave, Snap To, Clamp (v0.88, docs/features/WAVE_SNAP_CLAMP.md): `effectors.WAVES` is append-only like `TYPES`; a per-item amount goes in `amounts()` + `TQ` together; anything applied to an effector's finished terms goes in `modify()` and after the spring block of the expression — snap first, then clamp; 0 must mean off and return the terms untouched. Falloff Curve / Move Mode (v0.89, docs/features/FALLOFF_MOVE_MODES.md): `CURVES` and `MOVE_MODES` are append-only menus; the edge curve lives in `edge()` and is used by `weight`, `TQ` and `colourCode` together; a move that depends on where the effector is goes in `termsAt` (needs `src.originAt`) and is measured in the grid null's space in the expression (`G.fromComp`). `expressions.VERSION` is bumped whenever the item expression reads something new (`isCurrent` decides the rewrite).

## MoGraph Instrument (v1.10, docs/features/MOGRAPH_INSTRUMENT.md — the owner chose it from three rounds of prototypes)
- Control's Layout & Grid page writes only `grid.build` / `grid.effector` args (`mographComposer.argsFor`, tested against the schemas); its effector variants are the library's own tiles; never a second engine, never a host call while dragging.
- A section tile must stay reachable: on the instrument (`COVERED`, `adopt`) or in More (`moreSection`) — tested.
- A 2-D drag uses `scrub.track({ both: true })`; a stage canvas has a CSS height (a canvas without one grows every frame at 2× DPR).

## Looks + Styles Instruments (v1.11, docs/features/LOOK_INSTRUMENTS.md)
- Control's Looks / Styles pages write only `glass.thick` / `glass.apply` / `design.style` args (`lookComposer.argsFor`, tested); Looks and Styles stay two pages (the owner).
- Their stage is the tiles' own drawing, reading the tools' own values (`lookValues`, `thickValues`, `STYLES[].params`) — never a second look-alike.
- An element a page updates after rendering (a drag bubble, a live header) is `data-fresh` or found through a live parent: the shell morphs old nodes in place.

## Background reads + the focus gate (v1.11.1, v1.14.1 — docs/features/FOCUS_GATE.md, the owner's "having to focus on ourselves (76 :: 59)")
- **Never call After Effects while it has the focus.** Any panel call runs a script on After Effects' main thread, and one that lands during After Effects' own text edit (a text layer, a layer name, an expression, a number field) stops it. `core/host/bridge.js` is the one door: the shell's gate lets a call through only while the panel has the keyboard focus (`dom.ownsFocus`), while a job the user started holds the door (`host.hold()`: tool runs, batches, Restore, Tile Test, Self-Test, preview renders, the Test Bridge), right after an input in the panel or the global shortcut, or while connecting; otherwise it is refused with `AWAY` before any script runs. A new long job the user starts must hold the door; a reader triggered by a render must treat `AWAY` as "wait" (no error, no loop) and read again on focus.
- Reads happen only with the focus (`ctxShare.tick`); other panels pick up the focused panel's read from `shared-ctx` (a file). No background reader, no hover read, no timer that calls the host. Quiet reads (`{ typing: true }` with a Type tool) stay as a second guard; a `typing` answer never replaces the context, relinks or switches the client. v1.19.1: the first press / key / focus back in the panel after a blur is a FULL read (`shell.js cameBack`, forced like Refresh) — never a quiet one, which keeps the old selection while the Type tool is active; a forced read is never swallowed by a quiet one in flight (`tests/comeback.test.js`).
- **Never take the focus from After Effects**: only `dom.focusOwn` / `ownsFocus` in anything a render, timer or answer does (`tests/focusgate.test.js` lists the files allowed to call `.focus()` from the user's own key or click). Animations hold still while the panel has no focus.

## Plugin scope + MOE Quick (v1.12, docs/features/PLUGIN_SCOPE.md — the owner's rule)
- A MOE plugin holds only its own job. `app/ui/scope.js` is the one table:
  - each registered tool belongs to exactly ONE plugin (tested);
  - views, Claude features and each plugin's smart pie come from it too.
- Anything shown around a plugin's pages reads that table, never a second list: Search, the pie, History, About,
  What's new, Diagnostics, Settings, library and Control pages, and links. A new tool goes into the plugin of its job.
- A plugin never opens another plugin's page. `app.go` says where the page lives. The full panel (scope null) keeps
  everything.
- MOE Quick installs and works on its own:
  - its panel is MOE Quick Home; the pie window keeps the title "MOE Quick" for the shortcut helpers.
  - Its default pie is After Effects' own commands (`quickPie.js`), run only through `quick.runCommand` by NAME, and
    only names the catalogue asks for.
  - The shortcuts shown are After Effects' published defaults; say so.
- A plugin installer ships only its own pages and previews (`edition.trim`).
- **MOE Quick on its own** (v1.25, docs/features/QUICK_REACH.md - the owner: only Quick is free): it runs After Effects' items and the tools of the MOE
  plugins on this computer. `scope.reach` is the one place that decides and `executor.run` the one gate; never a second list, and the Quick that
  comes with the full panel is never held back. Its search is `quickRank.js` (pure); its list is kept on the disk, and a failed read never replaces it.
  The window has the outline of what is drawn: a new box goes in `SHAPED`, no shadow, nothing half-transparent (`quickbare`, `quickshape` tests).
- **MOE Quick's looks** (v1.26, docs/features/QUICK_LOOKS.md - the owner chose five, Live screen first): a look in `quickLooks.js` only draws one solid disc; choosing stays in
  `pie.js`. Never a look the owner did not choose. A new command in `quickPie.SETS` gets its picture in `DEMO`. The answer after a run promises only what `quickPie.picked` knows.
- **MOE Quick by number** (v1.27, docs/features/QUICK_NUMBERS.md - the owner approved two of seven): `quickapply/amounts.js` is the one table of what takes a number (name, limits, evidence; `unread` = not seen in After Effects yet). A pull writes nothing until the release, and a plain click stays a click. Not built: guessing the next step, repeat by hand, needs, two in one, changing shape.

## Motion tab blocks (v1.13, docs/features/MOTION_BLOCKS.md)
- Wiggle by hand (v1.41, docs/features/WIGGLE_FIELD.md - the owner approved it): `wiggleField.js`; its limits and its part of the time are `wiggleZone.js`, used by the expression, the stage and the tests. A preset only a block writes is `block: true` (no tile). Each block is one line until opened (`fold`); a closed one builds no stage.
- Wiggle · Trim Paths · Delay are squares of the Mix that write only their tool's args (`motionBlocks.wiggleArgs` / `trimArgs` / `delayArgs`, tested against the schemas). A new Trim move goes into `animatePlan.trim` (the tool, the stage, the glyphs and the tiles all read it) and `TRIM_MODES`; a new wiggle variant is an `expressions/quick` preset whose sliders are exactly its nums (+ From / To when timed).
- Stages: Trim plays its plan, Delay plays `delay.simulate`; the Wiggle stage's path is a stand-in, its limits and time are real (After Effects' noise is its own).

## Key timing (v1.20, docs/features/KEY_TIMING.md — the owner chose all four)
- Keys to Playhead · Space Keys Evenly · Offset Keys · Random Timing: the maths is `motion/keyPlan.js` (pure, tested). The key tools read every property (`keys.snapshot`), plan, refuse a collision / a key before 0 / an unselected key in a span BEFORE writing (never a silent merge), then write all in ONE `keys.rebuild` with their own undo `label`, and read back. Only times change, on frames. Random Timing moves start times like Stagger; per-layer offsets come from `keyPlan.hash01(seed, id)`, the earliest stays.

## Updates (v1.23, docs/features/UPDATES.md — the owner)
- The update server is updates.moemotion.com (Vercel project `moe-updates`). **Only the owner publishes**: prepare (`npm run release:update`), push the files, deploy a PREVIEW, and promote it to production only after the owner says yes to THAT version. A `production` deployment is only ever a redeploy of the approved preview (`deploymentId`), never new files.
- Every release names its plugins (`--for`, after `--suggest` and the owner's word); the rest is carried from `update-live`, which moves ONLY after a promotion (`--approved <commit>`). MOE Quick is separate from the full bundle (the owner): `--for quick` moves nobody else. Releases are made from one session, never from side sessions.
- Every version is on GitHub and listed with its commit in docs/VERSIONS.md (the owner, 2026-12-27): after each version's commit run `npm run versions` and commit the list; `main` (GitHub's front page) follows `editions/panels` by fast-forward; never force-push over history. Going back:
  `npm run versions -- --build 1.24.11 --for animate`.
- MOE Quick has its own chat on the branch `plugin/quick` (the owner, 2026-12-27); everything else is `editions/panels`. A version number is used once for both: take the next one above both branches' lists.
  Quick's chat makes its own trials (`npm run trial -- --for quick --push` keeps the other plugins' trials) and brings `editions/panels` in before a version; the update release stays with the main chat.
- `updater.js SERVER` is in every installed copy: never change it. Each product reads its own feed (`SUITE`); a new product is a new entry there.
- Trial versions (v1.24.2, the owner): `npm run trial -- --for full,animate --push` reaches ONLY the owner's computer (branch
  `trial`) and installs there without a press. Use it for every trial instead of sending installers. Never put `trial.json` in a
  release, and never let a released copy read the trial address.
- A release needs `release-notes/<version>.txt` (customers read it — no team talk). Versions only go up.
- The panel never installs without the user's press (a trial copy on the owner's computer does, when nobody is at the panel).
- Live update (v1.24.9, the owner approved it 2026-12-24): `/LIVE` replaces the copy while After Effects stays open, then every open panel loads again
  once (`app/ui/liveUpdate.js`). The installer saves the old copy first, reads the answer of every file it writes and puts the old copy back on any failure;
  the panel believes only `install.json`. Anything not replaced waits for the close (`/WAITAE`). Never during a tool run, never a host call after it without
  the focus. Change the installer only with `tools/test-installer.sh` green.

## Proposals (the owner, 2026-12-22)
- Every proposal comes with a live preview BEFORE it is approved: the real panel on the mock, before / after, in a separate prototype copy, with approve / edit / reject for each. Nothing is built in the plugin until the owner approved that proposal; an edit is previewed again first.
- Say what is a sample (a mocked result, a screen that sends nothing). A preview on the mock is never an After Effects result.

## Edge cases (v1.22, docs/features/EDGE_CASES.md — the owner)
- One odd layer never stops the others: a tool leaves out what it cannot use, names it with the reason in `verify()` and the summary, and fails only when nothing is left. A user's expression is replaced only by *Replace existing*.
- `expressions/fits.js` is the one table of which quick expression fits which kind of property; a new preset goes into its `ONE` / `TWO` / `TIME` when it applies. Never write `loopOut` on a path or a text.
- On top (`expressions/onTop.js`): the wrapped code starts with `// Yours + MOE`, never `// MOE`, so it stays the user's for every other tool; `kit.jsx yoursOf` and `onTop.yours` change together.
- A way measured in the comp goes through `animatePlan.throughParents` before it is written on a parented layer.
- Rewriting a key keeps everything the key had (feather points, label colour): extend `ser` / `snapKeys` / `writeKeys` in `quick.jsx`, never a second snapshot.

## Unify (v1.24, docs/features/UNIFY.md — the owner)
- The Animate library is **Reveals**: a new reveal goes into one of its modes; a move goes to Entry, an ease to the Motion Control. Tiles that left the page stay in the section (refs resolve).
- One Templates page (`cc-design`): `argsOf` is what the picture shows and Apply sends — never a second settings list.
- A button that makes or changes says **Apply** (`toolBlock.verbOf`); only taking away, reading, copying or asking keeps its own word.
- Every page has the same head (`layoutPanel.build`); never the thin strip or a crumb beside it.
- Look numbers are optional args: empty = the look's own. A new number goes into `thick.NUMBERS` / `styles.NUMBERS`, and the stage and After Effects read the same function.
- A tool with many settings names what comes first in `ui.first` / `ui.firstIfSet`; the rest is under More settings.

## Send the problem (v1.24, docs/features/SEND_PROBLEM.md - the owner)
- No server and no email key (the owner, 2026-12-22): *Send* opens a new email in the person's OWN email, to `core/report.js TO`, with the report written in it. Never post a report anywhere, and never say "Sent": the panel cannot know it.
- The text is made only by `core/report.js build` (redacted). A new field must be in the sheet's *In the email* list first.
- Every link goes through `report.mail` (under `MAX_URL`; a longer report is copied and the email asks to paste it).
- A refusal a person can put right gets a code from `EXPECTED`, so it never offers *Send the problem*.

## Licence (docs/features/LICENCE.md - the owner approved 14 days, 2 computers, 30 days offline)
- It is OFF (`licence.js LIVE`). Switch it on only on the owner's word, after the store, the server, a private repository and a trial version.
- The panel talks to MOE's address, never to a store; it holds only the public key. The private key never enters this repository.
- The store is Polar (`server/licence/polar.js`). Only a clear "no" ends a licence: a fault, a limit or a wrong setting throws and the panel
  keeps its pass. Change the adapter only against Polar's own source or sandbox, and the stand-in in `tests/licence-polar.test.js` with it.
- One gate: `executor.run`. Never refuse Restore, or a tool in `licence.FREE`; never add a second check anywhere else.

## The Director (v1.47, docs/features/DIRECTOR.md - the owner approved the preview)
- Pictures of a comp come only through After Effects' Render Queue on a temporary comp named `MOE Director ...` (never `saveFrameToPng`: it is not in the Scripting Guide). Whatever happens, those comps go (a plan, so Stop never skips it).
- What he says is untrusted: `model.cleanFix` keeps only what this layer can take (`can`), on the way in and again inside `director.apply`. A new edit goes into `cleanFix`, `edit`, `plan.steps`, `plan.undo` and the prompt together.
- Seen = done: `director.look` (a copy) and `director.apply` (the comp) run the same `plan.queue`. Apply is one plan, only after the person's press, refused when the comp changed since he looked (`sig`). Nothing calls After Effects after Apply: a measurement would put a step before their Ctrl+Z.
- An answer that arrives while the person is in After Effects waits for them (`away` / `back`). At most three problems; the measuring is free and needs no key; the cost shown is what the API said was used.

## MOE Sign (v1.21, docs/features/SIGN_FONT.md — the owner)
- The Counter's riyal / dirham sign is written in MOE Sign (`assets/fonts/moe-sign`, built ONLY by `tools/build-sign-fonts.py` — never hand-edit the TTFs; the panel's CSS uses the same files) by the expression's per-character `setFont(f, k, 1)` (After Effects 25.0), the weight from the `MOE Sign` menu; the digits keep the layer's font. Read `fonts.check` first and refuse before writing when After Effects < 25 or the font is missing — never an empty space where the sign should be. The installer installs the fonts per-user and keeps them on uninstall.

## Remove / Freeze Effector (v0.90, docs/features/EFFECTOR_REMOVE_FREEZE.md)
- One verb per tool: Remove (unlink + delete the null, `recovery: 'undo'`), Freeze (keys off, the playhead's values stay, restorable), Bake (the items become keys — `rig.bake`, never a second copy). They act on the selected `MOE Effector N` null, never on the grid.
- Read every value before the first write (Freeze reads all, then removes keys, then sets values).
- The test mock's Layer Control follows its layer like After Effects — never compare a slot with a remembered index after layers changed; read it again.

## Effector on Property (v0.92, docs/features/EFFECTOR_ANY_PROPERTY.md)
- An effector's terms are SIX: [dx, dy, scale, rotate, fade, custom]. Anything that builds, sums or loops over them (`amounts`, `termsAt`, `springTerms`, `modify`, `TQ`, the spring loop in the expression) handles all six — `modify` keeps everything after the fourth untouched.
- A property other than Position / Scale / Rotation / Opacity is wired only through `expressions.buildCustom` (the shared `headOf` + `value + ecu`), carries the `// MOE Grid custom <dims>` mark, and is rewritten with the items in `grid.effector` (`customDims`). Numbers only; refuse colours, paths, text and a property with the user's own expression before writing.
- Never add a second way to drive a property from effectors (no per-property rule list, no copy of the head).

## Tracer (v0.91, docs/features/TRACER.md)
- A tracer is ONE shape layer `MOE Tracer · <grid>` whose paths are expressions (`createPath` of each item's `toComp(anchorPoint)` brought in with `fromComp`), tagged `// MOE Tracer` and written through `expressions.set` (link ids). The layer sits at the comp's origin — never move it in code that assumes otherwise.
- Which items a line joins comes only from `grid/tracer.js lines()` (pure, from measured positions — never from the Columns control or the order); stay within `LIMITS`; refuse duplicate item names before making anything.
- One tracer per grid: running it again removes the grid's own tracer first (`onlyNamed: 'MOE Tracer'`).

## Tune After (v0.79, docs/features/TUNE_AFTER.md)
- A result is tuned by restoring ITS checkpoint and running the same tool again, inside one `executor.batch` — never by editing what the tool wrote, never a write while dragging. The strip (`app/ui/retune.js`) belongs to the selection the run was made on and is forgotten after a write it cannot tune.
- Variations and tunable numbers come only from the tool's own `params` (`retune/plan.js`); a variation must validate against the schema (tested).
- Retime / Paste Motion rebuild a key snapshot (`keys.snapshot` → `keys.rebuild`) because a snapshot carries spatial tangents and per-key interpolation `keys.write` cannot — the times are snapped by `core/framegrid` in `plan.js`. Position is pasted as a move (offset to the target), never as a place; a clip is untrusted text (`parseClip`: Transform properties only).
- A Self-Test check may answer `{ ok, detail }`; the runner turns it into pass / fail.

## Drag engine (v0.79.1, docs/features/DRAG_ENGINE.md)
- A bar the user drags is a `surface` of `scrub.attach` — never a listener on the bar itself: the shell morphs a bar in place but rebuilds its number, so a listener on the bar reads and writes the number of an old render. Surfaces are delegated (`data-scrub`); the newest render's options win.
- Every drag goes through `scrub.track` (window listeners, 16 ms clock, a move with `buttons === 0` or a window blur ends and commits, Esc cancels); a canvas with its own drag adds `scrub.guard`. If a control looks draggable (resize cursor), all of it must drag — `tests/smartcontrols.test.js`.

## Scene Check (v0.80, docs/features/SCENE_CHECK.md)
- The comp is read only on a click (`scene.read`, read-only) and measured only on a second click (`scene.measure`); never in the background, and a read of another comp is never shown. Everything on the page comes from `features/scene/plan.js` (pure, tested) — a finding names the layer and what was read; a heuristic is level `hint`; a suggestion lists its reasons.
- The storyboard is a schematic from measured boxes and is said to be one — never called a render. Its page is built by `boardHtml` with every comp string escaped and no script.

## Layout plan (v0.81, docs/features/LAYOUT_PLAN.md)
- With keys selected, anchor + align are behind `layoutParts.placeToggle`.
- A place has ONE name everywhere.
- Sizes (v0.82): run `node tools/audit-size.js` after UI changes — 0 texts under 10 px, 0 controls that do not answer a click 12 px from their centre. Widen a small control with an invisible `::before` (never by a hover style); if a scrolling row clips it, make the control really 24 px. A size fix is proven by the audit's click probe, never by a computed style.
- The user's own Home is the Quick Bar (tools, presets, `recipe:` and `kit:` refs) — never a second personal page.

## Overlays (v0.83, docs/features/GLASS_OVERLAYS.md — the owner's rule)
- Anything that floats over the page (menu, pop-over, sheet, dialog, toast, tip, Assistant) is SOLID. A new floating surface must be added to `tools/audit-overlay.js`, which must stay at 0 see-through in every theme.
- A visual fix is proven by what is on screen (a click probe, opacity through the parents, a picture after the animation) — a computed style alone passed twice while the result was wrong (v0.82 hit areas, v0.83 a picture taken mid-fade).

## One Ctrl+Z (v0.94, docs/features/ONE_UNDO.md — the owner's rule)
- After Effects closes an undo group when the script returns: **one host call = one undo group**. Never try to hold a group open across calls (`tx.begin` / `tx.end` are no-ops now).
- A tool that makes something (a production, a rig, effects + expressions, keys) sends ALL its writes as ONE `tx.run` built with `core/host/plan.js` — refs (`ref.at(...)`) carry ids between steps. Read first (describe / values / peek, which change nothing), refuse conflicts before writing, then one plan; after a failed commit remove what the run made. Restore is one plan too.
- Writing into a comp made in the same call goes only through `MOE.txComps` (`comps.create`); `comps.place` / `comps.removeMoe` touch only `MOE …` comps.
- A production (template, product UI piece, title) arrives in its own comp `MOE Template N` placed as one layer at the playhead — never as loose layers by default.
- Run `node tools/audit-undo.js` after a tool change: 0 writes with no undo group; a new tool that takes more than one real step says why in its doc. The test mock closes a group after each call like After Effects — never let a test pass on a group that spans calls.

## Matte Reveal (v0.95, docs/features/MATTE_REVEAL.md)
- A reveal through a matte is ONE shape layer `MOE Matte · <layer>` per layer: drawn in the layer's own space (sourceRectAtTime), parented to it with an identity transform, set as its Alpha Track Matte, video off — all in one plan. Styles live only in `reveal/mattePlan.js` (pure: `build`, `valuesAt`, `coverage`); the tool, the tile preview and the read-back all use it. A new style goes into `STYLES` + `build` and must pass the 0 % → 100 % test.
- Never touch the user's own track matte (skip and name the layer); a MOE matte is replaced in the same step.

## Matte FX + Rendered previews (v0.96, docs/features/MATTE_FX.md, RENDERED_PREVIEWS.md — the owner's rules)
- Organic reveals are ONE technique: a Fractal Noise gradient map (`MOE FX N Map`) read by Gradient Wipe (`MOE FX N Matte`) as the layer's alpha matte, an optional edge band (`MOE FX N Edge`, Difference of the matte with itself later) as the luma matte of a glowing linked copy. A new look is a new entry in `fxPlan.PRESETS` — never a second engine. Set only parameters with known units; no native menu except Ramp Shape.
- A tile's preview is After Effects' own render of the tile's own args (`previews/renderer.js` → `previews.render`), played from `<data>/previews`; until it is rendered the tile shows an icon or its existing plan drawing — never a new look-alike drawing (owner). A render is used only when its signature (tool, version, args) matches.
- `previews.render` renders only `MOE Self-Test …` comps into `<user data>/MOE Motion AI/previews/<a-z0-9->`, pauses the user's queued items and restores them in finally.

## Reveal Composer (v0.97, docs/features/REVEAL_COMPOSER.md — the owner's Reveal Seed report)
- A reveal style is a combination, not a new tool: Shape × Material × Motion × Palette in `reveal/grammar.js` (pure, data), composed into the SAME spec `fxPlan.build` reads. A new shape / material / motion / palette is a table entry and must pass the hidden → shown test for every pairing; curated tiles are combinations (`preset: 'compose'`).
- Intensity is the one master: it scales noise, warp and glow together, so no combination breaks. Native menu values only with evidence (`fxPlan.NOISE_MENU` cites its source) and a Self-Test that runs them.

## Controllers + bundled previews (v0.98, docs/features/CLICK_VFX.md, RENDERED_PREVIEWS.md — the owner's rules)
- A tool that builds an effect stack adds ONE controller null per run (`MOE FX N Controls`, `MOE Click N Controls`) with only the look-and-feel values its style uses (Controls on demand), linked by tagged expressions — never a crowd of sliders, never one null per layer.
- Every motion / reveal / click tile ships a render: `npm run previews` (plan values → `tools/render-previews.py` pixels → `assets/previews/*.webp`). The panel plays the user's After Effects render first, MOE's render second, a quiet stage last — never a look-alike drawing. A tile whose args change must be re-rendered (the freshness test fails otherwise). Never call MOE's render an After Effects render.

## Dropdown menus (v0.98.1 — the owner's first real After Effects report)
- A new Dropdown Menu Control has **3 items** until `setPropertyParameters`; `setValue(6)` on it throws "Value 6 out of range 1 to 3". Give the list first: an `effects.ensure` item carries `menu: [labels]` and the host sets it before the value; or set the value with `effects.setMenu`. Never a menu value through `ensure` without its list.
- The mock enforces this (`_checkMenu`). Keep the mock as strict as After Effects: a lenient mock hid this bug from 600+ tests.
- A failure cleanup runs each step on its own (try/catch): one plan stops at its first failing step and left a null in the timeline.

## One undo group at a time + Tile Test (v0.98.2 — the owner's After Effects 26.5 report)
- After Effects warns "Undo group mismatch, will attempt to fix" when a group is opened inside an open one. Never call `app.beginUndoGroup` directly; `U.withUndo` opens a group only at the outermost call (`MOE.undoDepth`) — ops inside `tx.run` write into its group. The mock counts mismatches; `tools/audit-undo.js` must report 0.
- A plan is done even when its host call throws (refs read undefined) — a cleanup must cope with unknown ids (find MOE's own layer by its unique name) and must never hide the real error.
- Before telling the owner a fix works in After Effects, the Tile Test (Diagnostics) is the proof: ask for its report. A new tile must run on a `tileRunner.subjectOf` subject or skip with a reason.

## Testing in After Effects — Claude Test Bridge (v0.99, docs/features/CLAUDE_TEST_BRIDGE.md — the owner's request)
- When this repo is open in Claude Code on the owner's PC with After Effects running, the `moe-after-effects` MCP server (`.mcp.json` → `tools/moe-mcp.js`) is the way to test: `moe_status` → `moe_test_tiles` → fix → `npm run check` → `moe_deploy` → test the failed ids again. Use `moe_try_tool` to LOOK at the rendered frames of anything visual and judge it as a motion designer (premium, not dated) — say what was judged by eye.
- Report After Effects results as After Effects results only when they came from the bridge; mock results stay mock results.
- The bridge has fixed commands only. Never add an eval / raw host-op / file command to it; a new capability is a new registered tool. It runs tools only on `MOE Self-Test …` comps and listens only on 127.0.0.1 with its key.
- If `moe_status` says the bridge is off, ask the owner to click Diagnostics › Claude Test Bridge › Allow Claude to test — never work around it.

## After Effects 26.x facts (v0.99.1 — read in After Effects 26.5.3 by the Tile Test; the mock enforces each)
- `Property.setPropertyParameters` invalidates the old references: use the property it RETURNS (`.parentProperty` is the effect) and re-name the effect if its name changed.
- Gradient Wipe's Transition Completion / Transition Softness are 0–1 to a script (Effect Controls shows %); Linear Wipe's Completion is 0–100. Convert only where it is written (`fxTool WIPE_UNIT`).
- A 2D layer has hidden X / Y Rotation and Orientation: never write them unless `threeDLayer`.
- `Layer.label` is a whole number 0–16 — set it only through `U.isLabel`; an undo name goes in `undoLabel`.
- The Transform effect (ADBE Geometry2) has 13 parameters; match names are not in display order (Uniform Scale -0011, Scale Height -0003, Scale Width -0004, comp shutter -0009, Shutter Angle -0010); names may use typographic apostrophes (`apos()`). `expectParams` may be a list of counts.
- `OutputModule.setSettings({ Format })` is read-only: pick a format with `templates` / `applyTemplate`.
- Linear Wipe at 90° HIDES from the left as Completion rises — a reveal writes the opposite angle (`wipe.aeAngle`).
- A new null has Opacity 0 % — never test an opacity expression on a null.
- After Effects hides some text-selector settings by context: write them through `setShown` (skip + name), never let one hidden setting fail a tool.
- A tile "pass" means the tool ran without an error; correctness is the Self-Test's job (it compares After Effects' output with MOE's maths). Report them separately.
- (26.5.4x3, Tool Check) Text on a path: a paragraph reads right-to-left unless a script gave it a direction, even in English, so
  LEFT_JUSTIFY puts the text's END at the First Margin and the letters run off before the path. CENTER_JUSTIFY sits it in the middle of
  the path and the First Margin moves it by exactly its value: use that, never left / right (`textPath.margins`, `text.pathApply`).
- (26.5.4x3, Tool Check) A Range Selector hides its percent Start / End / Offset while Units = Index (and the index ones while
  Units = Percentage): never set one of the other unit. A text animator's Position / Scale has TWO dimensions in an expression
  unless the layer is per-character 3D: test `value.length` before `value[2]`.
- (26.5.4x3, read by the Tool Check's calibration) `sampleImage()` on a text layer itself reads as empty: read a text's pixels through a comp
  layer (`selftest.readText`), and try a new measuring method on a known picture before it may judge a tool.
- (26.5.4x3, Tool Check) After Effects lines a paragraph up by the letters' ADVANCE widths; `sourceRectAtTime` answers the INK, so a
  centred line's ink is not centred on 0 (0.7 to 2.5 px, by font). Measure where a line sits (`text.jsx lineShift`), never assume it.
- Never trust a mock that is more lenient than After Effects: every After Effects error found goes into `tests/mock/ae-mock.js` with its exact message, and a test fails on the old code.
- (1.0, manual test) An expression on Gradient Wipe's Completion / Softness answers in PERCENT, while a script's setValue takes 0–1. CC Glass Roughness is 0–0.5. A newly made layer takes the selection — tools that measure with a temporary layer put the user's selection back.

## Quick Apply + MOE Quick (v1.0, docs/features/QUICK_APPLY.md — the owner's rule)
- The pie never forces a choice: ✕ / Esc / a click outside cancel, and a release on no slice keeps it open. Its centre
  is the search box (MOE + After Effects) — never put an action back in the centre.
- After Effects items run only through `quick.applyEffect` / `applyPreset` / `runCommand`: effects by a match name
  `app.effects` lists, presets only from After Effects' own Presets / User Presets folders, menu commands found again by
  NAME (never a numeric id from the panel; Undo / Redo refused). The catalogue offers only what this After Effects answers.
- The global shortcut is a fixed script in `core/platform/hotkeyWin.js`, opt-out in Settings, acting only when After
  Effects is in front. Never build its script from data.

## Tool Check (v1.24, docs/features/TOOL_CHECK.md)
- A new tool gets an entry in `features/selftest/toolChecks.js CHECKS` (what After Effects must read back, compared with the tool's own plan) and a fault for it in `tests/toolcheck.test.js`: a check that never fails proves nothing. Undo is pressed before anything is measured (a measurement opens its own undo group).
- A tool that joins `pageBar.TOOLS` gets a `bar()` row in `toolChecks.js` (tested); what it leaves is said in `core/traces.js` only.
- Never ask the owner to run again what already passed (v1.24.4): the first button runs only what is left. A change to a tool that passed, or to its check, sets `since: '<version>'` on its `CHECKS` entry.

## Testing rules
- `npm run check` must pass before every commit (ES3 lint, contrast check, tests).
- Tests run the **real host .jsx** against `tests/mock/ae-mock.js`. That proves logic, not host behaviour. Never describe mock results as After Effects results.
- Host-verification status lives in `TEST_REPORT.md`. Update it honestly: what ran where, what is still unverified.
- Never fabricate test results.

## Release rules
- Ship only through `npm run release` (installer + feed). All five version strings must match; the staged build never contains `.debug` (it opens a remote-debugging port).
- The install folder is always the bundle id (`tv.madtomato.moe.motionai`); never install side-by-side copies. User data stays in `%APPDATA%\MOE Motion AI`, outside the extension folder.
- The update feed is untrusted: HTTPS only, product id + semver + size + SHA-256 checked, mismatching downloads deleted, and the installer only starts after the user clicks.

## Docs to keep current
`ROADMAP.md`, `FEATURES.md`, `CHANGELOG.md`, `TEST_REPORT.md`, `ARCHITECTURE.md` — update in the same commit as the change.

## Communication
- Talk to the product owner in Egyptian Arabic; keep technical names and code in English.
