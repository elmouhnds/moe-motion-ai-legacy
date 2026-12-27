# Every version of MOE

Written by `npm run versions` - do not edit. 176 versions, each a tag of this repository.

## Going back to one
- **An installer of an old version:** `npm run versions -- --build 1.24.11 --for animate` (or `full`, `mograph`, `design`, `look`, `quick`). It builds from the tag, beside
  the present work, into `dist/versions/`. The separate plugins exist since `v1.2.0`.
- **Its code:** `git switch -c back-to-1.24.11 v1.24.11`.
- **For customers:** an installed copy only goes up, so an old version is sent as a new, higher number built from its code (docs/features/UPDATES.md).

## What the repository holds
| Part | Where |
|---|---|
| The tools (one source for all) | `extension/features/` |
| Which tool belongs to which plugin | `extension/app/ui/scope.js` |
| MOE Animate · MoGraph · Design · Look | `extension/panel-animate.html` · `panel-mograph.html` · `panel-design.html` · `panel-look.html` |
| MOE Quick | `extension/panel-quick.html` (Home) and `quick.html` (the wheel) |
| How each plugin is cut from the source | `tools/edition.js` |
| Installers | `installer/`, `tools/build-release.js` |

| Branch | What it is |
|---|---|
| `editions/panels` | the full panel and all plugins: the main work |
| `plugin/quick` | MOE Quick's own chat works here |
| `update-live` · `update-files` | what customers get now · what is prepared for them |
| `trial` | the owner's own computer |

## The versions
| Tag | Date | What it brought |
|---|---|---|
| `v1.27.2` | 2026-12-27 | No black window any more |
| `v1.27.1` | 2026-12-27 | A release for `quick` alone no longer takes the full panel with it |
| `v1.27.0` | 2026-12-26 | Type a name and a number |
| `v1.26.1` | 2026-12-26 | The full panel has MOE Quick's window but no Quick Home, so its look could not be chosen there |
| `v1.26.0` | 2026-12-26 | MOE Quick's wheel in five looks |
| `v1.25.0` | 2026-12-26 | Quick on its own is After Effects |
| `v1.24.11` | 2026-12-24 | The check's result says if the live update happened |
| `v1.24.10` | 2026-12-24 | A trial that does not arrive says why |
| `v1.24.9` | 2026-12-24 | Updates without closing After Effects |
| `v1.24.8` | 2026-12-24 | A waiting update is not missed |
| `v1.24.7` | 2026-12-24 | Split words sit exactly on the text |
| `v1.24.6` | 2026-12-24 | Every number is a keyframe on a line |
| `v1.24.5` | 2026-12-24 | Text on Path sits on its path |
| `v1.24.4` | 2026-12-24 | Check only the tool that failed |
| `v1.24.3` | 2026-12-23 | Where did Text on Path go? |
| `v1.24.2` | 2026-12-23 | Trial versions install by themselves |
| `v1.24.1` | 2026-12-23 | What the first check in After Effects found |
| `v1.24.0` | 2026-12-23 | Unify, and check the 21 new tools |
| `v1.23.1` | 2026-12-23 | Choose the plugins of every release |
| `v1.23.0` | 2026-12-22 | Updates reach everyone |
| `v1.22.0` | 2026-12-22 | Tools that know what they were given |
| `v1.21.1` | 2026-12-22 | Paste Ease on a Mask Path |
| `v1.21.0` | 2026-12-21 | MOE Sign: the riyal sign shows in any client font |
| `v1.20.0` | 2026-12-20 | Four key timing tools |
| `v1.19.2` | 2026-12-20 | Key jobs: no look-alikes, Clone keys back |
| `v1.19.1` | 2026-12-20 | The selection updates when you come back to the panel |
| `v1.19.0` | 2026-12-20 | Kashida: choose where it stretches |
| `v1.18.0` | 2026-12-16 | Release Null and Follow Position |
| `v1.17.0` | 2026-12-16 | Motion first; a Null you can trust |
| `v1.16.1` | 2026-12-14 | every plugin installer installs again |
| `v1.16.0` | 2026-12-14 | the Text tab redesigned; nine new text tools + Text Lens |
| `v1.15.0` | 2026-12-14 | Text tools: Split, Kashida, Text on Path, Highlight |
| `v1.14.1` | 2026-12-13 | After Effects no longer stops on a text edit with MOE open |
| `v1.14.0` | 2026-12-10 | Titles from the owner's presets; Typewriter v2 |
| `v1.13.2` | 2026-12-10 | Text and Numbers in step; previews in phrases |
| `v1.13.1` | 2026-12-10 | a preview for each Trim move, only under the mouse |
| `v1.13.0` | 2026-12-10 | Wiggle, Trim Paths and Delay on the Motion tab |
| `v1.12.0` | 2026-12-10 | each plugin holds only its own job; MOE Quick on its own |
| `v1.11.1` | 2026-12-09 | the panels stay out of your text editing |
| `v1.11.0` | 2026-12-08 | Looks and Styles as Instruments |
| `v1.10.0` | 2026-12-08 | the MoGraph Instrument |
| `v1.9.2` | 2026-12-08 | Backgrounds as an Instrument |
| `v1.9.1` | 2026-12-07 | the Counter as an Instrument |
| `v1.9.0` | 2026-12-07 | Entry as an Instrument (the owner's choice of three directions) |
| `v1.8.0` | 2026-12-07 | Entry designed as modules; the riyal and dirham as true signs |
| `v1.7.0` | 2026-12-07 | Entry in the order a motion designer decides |
| `v1.6.0` | 2026-12-07 | Number Counter v2: formats, the new riyal and dirham signs, its own composer |
| `v1.5.0` | 2026-12-07 | Control's controls in several shapes; Styles and Looks apart |
| `v1.4.0` | 2026-12-07 | The main plugin in the Control style; backgrounds start moving |
| `v1.3.0` | 2026-12-07 | MOE Animate gets an Entry composer; Motion merged in; Design opens on animated backgrounds |
| `v1.2.0` | 2026-12-07 | Every MOE plugin in its own installer, in the Control style |
| `v1.1.2` | 2026-12-06 | One look for every panel (built on the MOE style) |
| `v1.1.1` | 2026-12-06 | MOE's own identity (moemotion.com) |
| `v1.1.0` | 2026-12-06 | MOE Panels: the same tools, one job per panel (a separate product) |
| `v1.0.2` | 2026-12-02 | Retested by hand in After Effects; MOE Quick is only the wheel |
| `v1.0.1` | 2026-12-02 | Clone Sunflower removed |
| `v1.0.0` | 2026-11-20 | Tested by hand in After Effects, and the pie that searches After Effects |
| `v0.99.5` | 2026-11-20 | One slow call is one timeout, not a cascade; the full error list in the report |
| `v0.99.4` | 2026-11-15 | Tile Test: every tile runs, and a host profile of After Effects |
| `v0.99.3` | 2026-11-15 | Render failures are logged; a partial tile run keeps the full report |
| `v0.99.2` | 2026-11-15 | The bridge reads the whole error log |
| `v0.99.1` | 2026-11-15 | Fixes from the first full run inside After Effects 2026 (Claude Test Bridge) |
| `v0.99.0` | 2026-11-14 | Claude Test Bridge: Opus tests MOE inside After Effects |
| `v0.98.2` | 2026-11-14 | Undo groups fixed, nothing left behind, every tile testable in After Effects |
| `v0.98.1` | 2026-11-14 | Fix: Cloner and Effectors in real After Effects |
| `v0.98.0` | 2026-11-14 | Click VFX, controller nulls, every effect previewed |
| `v0.97.0` | 2026-11-14 | Reveal Composer: Shape × Material × Motion × Palette |
| `v0.96.0` | 2026-11-14 | Matte FX library + real rendered previews |
| `v0.95.0` | 2026-11-13 | Matte Reveal: alpha-matte reveals in nine styles |
| `v0.94.0` | 2026-11-13 | One Ctrl+Z per production; productions in their own comp |
| `v0.93.0` | 2026-11-13 | Controls on demand, part 2: the grid null and Proximity |
| `v0.92.0` | 2026-11-13 | Effector on Property (8 of 8 from the React 3 study) |
| `v0.91.0` | 2026-11-13 | Tracer (7 of 8 from the React 3 study) |
| `v0.90.0` | 2026-11-13 | Remove Effector, Freeze Effector (5 of 8 from the React 3 study) |
| `v0.89.0` | 2026-11-13 | Falloff curve, Attract / Repel, Absolute (3 and 4 of 8 from the React 3 study) |
| `v0.88.0` | 2026-11-13 | Wave, Snap To, Clamp (2 of 8 from the React 3 study) |
| `v0.87.0` | 2026-11-13 | Controls on demand (1 of 8 from the React 3 study) |
| `v0.86.0` | 2026-11-12 | The Assistant: AI on the button, an organised window |
| `v0.85.0` | 2026-11-12 | The Assistant button says what it is |
| `v0.84.0` | 2026-11-12 | Glass: a clean nav, controls you can hit |
| `v0.83.0` | 2026-11-12 | Glass: menus you can read |
| `v0.82.0` | 2026-11-12 | Easier to hit, the rest of the layout plan |
| `v0.81.0` | 2026-11-12 | A shorter Home, a fuller Control |
| `v0.80.0` | 2026-11-12 | Scene Check |
| `v0.79.1` | 2026-11-12 | Dragging that follows your hand |
| `v0.79.0` | 2026-11-12 | Tune after you apply |
| `v0.78.0` | 2026-11-12 | Recipes: checked first, everywhere, shareable |
| `v0.77.0` | 2026-11-10 | Your own recipes, Beat Sync, Living Loops |
| `v0.76.0` | 2026-11-10 | Smart Kits: recipes, progress, Effectors Pro |
| `v0.75.0` | 2026-11-10 | Style Kits, Signature colours, a brand that moves |
| `v0.74.0` | 2026-11-10 | Control comes alive |
| `v0.73.0` | 2026-11-09 | Palettes as backgrounds, Brand organised, Control everywhere |
| `v0.72.0` | 2026-11-09 | Control has pages |
| `v0.71.0` | 2026-11-09 | Control, laid out better |
| `v0.70.0` | 2026-11-09 | Control: a Control Center for motion |
| `v0.69.0` | 2026-11-08 | Glass with the sidebar |
| `v0.68.1` | 2026-11-07 | Glass restored |
| `v0.68.0` | 2026-11-07 | Look & Feel |
| `v0.67.0` | 2026-11-07 | Smart Layer |
| `v0.66.0` | 2026-11-07 | Tool Cards |
| `v0.65.2` | 2026-11-07 | After Effects 2026 |
| `v0.65.1` | 2026-11-06 | A redesigned installer |
| `v0.65.0` | 2026-11-06 | Workspaces: tabs in the order of the work |
| `v0.64.0` | 2026-11-06 | Wave 4: Decode, Exploder, Depth Reveal |
| `v0.63.0` | 2026-11-06 | Progress + Stop, Wipe Reveal, Carousel 3D |
| `v0.62.0` | 2026-11-06 | Rename-safe links |
| `v0.61.0` | 2026-11-06 | Engine 2 |
| `v0.60.0` | 2026-11-06 | SaaS Interaction |
| `v0.59.0` | 2026-11-06 | Styles + Shakes |
| `v0.58.0` | 2026-11-06 | Apple Motion |
| `v0.57.0` | 2026-11-06 | Product UI |
| `v0.56.0` | 2026-11-05 | Smart Controls |
| `v0.55.0` | 2026-11-05 | Hidden sliders on Keyframe Velocity |
| `v0.54.1` | 2026-11-05 | Sidebar toggle always opens |
| `v0.54.0` | 2026-11-05 | No Cut Names |
| `v0.53.0` | 2026-11-05 | Guides menu, social safe zones, anchor pad |
| `v0.52.0` | 2026-11-05 | Auto-fit Templates |
| `v0.51.0` | 2026-11-05 | Branded Templates |
| `v0.50.0` | 2026-11-05 | More Templates + Exit |
| `v0.49.0` | 2026-11-04 | Native Templates |
| `v0.48.0` | 2026-11-04 | Combined Moves |
| `v0.47.0` | 2026-11-04 | Real Previews |
| `v0.46.0` | 2026-11-04 | Select Modifiers + Sidebar Menus |
| `v0.45.0` | 2026-11-04 | No Repeats |
| `v0.44.0` | 2026-11-03 | Find Fast |
| `v0.43.0` | 2026-11-03 | Smart Arrange |
| `v0.42.0` | 2026-11-03 | Bake to Keyframes |
| `v0.41.0` | 2026-11-03 | Clone Trails |
| `v0.40.0` | 2026-11-03 | Self-Test inside After Effects |
| `v0.39.0` | 2026-11-03 | Live Preview for Effectors |
| `v0.38.0` | 2026-11-03 | Field Effectors |
| `v0.37.0` | 2026-11-02 | Object Cloner & Text Cloner |
| `v0.36.0` | 2026-11-02 | Target & Audio Effectors |
| `v0.35.0` | 2026-11-02 | Spring / Inertia Effector: clones with weight |
| `v0.34.0` | 2026-11-02 | Clone Colours: a colour for every clone, effectors that tint |
| `v0.33.0` | 2026-11-01 | Cloner + Effectors (MoGraph in After Effects) |
| `v0.32.0` | 2026-11-01 | Library pages: settings where you click, modes instead of a wall |
| `v0.31.0` | 2026-11-01 | Space follows content, in every tab |
| `v0.30.1` | 2026-11-01 | Motion Control: no empty space, Ease Copy you can find |
| `v0.30.0` | 2026-11-01 | Motion Control: graph + anchor + align, Ease Copy, Next |
| `v0.29.0` | 2026-11-01 | Fewer, clearer: one place per tool |
| `v0.28.0` | 2026-11-01 | Organised the way you work + the Assistant |
| `v0.27.0` | 2026-10-31 | Thick Glass (Glaze-class) |
| `v0.26.0` | 2026-10-31 | Brand in action |
| `v0.25.0` | 2026-10-31 | Bento · Glass · MOE, and Brand from website / PDF |
| `v0.24.0` | 2026-10-29 | Three new styles (proposals): Glass, Apple, Bento |
| `v0.23.0` | 2026-10-29 | Design system: icons, buttons, look, tools by importance |
| `v0.22.0` | 2026-10-29 | Classic: your group order, ▸ Recent, keyboard |
| `v0.21.0` | 2026-10-29 | Final layout: Classic |
| `v0.20.0` | 2026-10-29 | Classic layout: organised like After Effects |
| `v0.19.0` | 2026-10-29 | Grid Builder 2 (and moving palette tiles) |
| `v0.18.0` | 2026-10-29 | Moving backgrounds |
| `v0.17.0` | 2026-10-29 | ★ MOE: the recommended layout |
| `v0.16.0` | 2026-10-28 | Three panel layouts you can try |
| `v0.15.0` | 2026-10-28 | Smart Home: the selection decides what comes first |
| `v0.14.1` | 2026-10-28 | Layout fixes from the button audit |
| `v0.14.0` | 2026-10-28 | A curve for each segment, tidier panel |
| `v0.13.0` | 2026-10-28 | Value + Speed graphs together, icon presets, better Align |
| `v0.12.0` | 2026-10-28 | Delay matches Cinema 4D: Even · Blend · Spring + Field |
| `v0.11.1` | 2026-10-27 | Free drag on the ease graph (Motion 4) |
| `v0.11.0` | 2026-10-27 | Delay (C4D MoGraph) and a deeper speed graph |
| `v0.10.0` | 2026-10-27 | Motion Kit (rebuilt after studying Motion 4 and Flow) |
| `v0.9.0` | 2026-10-27 | Ease Curves, Anchor & Align (Motion-4-style tools) |
| `v0.8.0` | 2026-10-27 | Workspaces and Pie menu |
| `v0.7.0` | 2026-10-23 | Faster workflow (UX audit recommendations) |
| `v0.6.5` | 2026-10-23 | Click-every-button audit |
| `v0.6.4` | 2026-10-21 | Fix: Copilot "compiled grammar is too large" |
| `v0.6.3` | 2026-10-21 | Fix: "After Effects not connected" |
| `v0.6.2` | 2026-10-20 | Fix: flicker, trembling icons and ignored clicks |
| `v0.6.1` | 2026-10-20 | Easy install & in-place updates |
| `v0.6.0` | 2026-10-20 | Premium: content libraries, artwork, appearance |
| `v0.5.0` | 2026-10-20 | Studio interface (concept B) |
| `v0.4.0` | 2026-10-20 | Layout & Speed: Grid, Resize & Adapt, Zoom, Glass, Quick Bar |
| `v0.3.0` | 2026-10-20 | Studio: Text, Brand, Proximity, Select |
| `v0.2.0` | 2026-10-20 | Compositing module |
| `v0.1.0` | 2026-10-19 | Foundation milestone |
