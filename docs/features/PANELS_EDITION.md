# MOE plugins — the same tools, one job per plugin, one installer each (1.1 → 1.3)

The owner (2026-12-06): the full panel holds too many tools; a user should open only the tool the work needs. Keep the
full panel optional, and make the split a separate version so the full MOE Motion AI stays as it is.
The owner (2026-12-07): **every plugin in its own file** (its own installer), and **Control** is the approved style.
Then (1.3): **merge Motion and Animate** with an **Entry** page (preview + duration, amount, cascade, stagger — ENTRY_COMPOSER.md),
and the **animated Backgrounds** belong to Design.

## Products, one source
| | MOE Motion AI (full) | Each MOE plugin (v1.2) |
|---|---|---|
| Build | `npm run release` | `node tools/build-release.js --edition plugins` (all) or `--edition motion` (one) — `tools/edition.js` |
| Installer | `MOE-Motion-AI-Setup-x.exe` | `MOE-Animate-Setup-x.exe` · `MOE-MoGraph-…` · `MOE-Design-…` · `MOE-Look-…` · `MOE-Quick-…` |
| Bundle | `tv.madtomato.moe.motionai` | `tv.madtomato.moe.<id>` (animate · mograph · design · look · quick) |
| Host global | `MOE` / `MOE_dispatch` | `MOEP<letter>` (`MOEPA`, `MOEPG`, `MOEPD`, `MOEPL`, `MOEPQ`) |
| Data folder | `%APPDATA%\MOE Motion AI` | `%APPDATA%\MOE Panels` — SHARED by every plugin |
| Window › Extensions | MOE Motion AI · MOE Motion Kit · MOE Quick | one item per installed plugin |
| Update feed | `latest.json` | `<File>-latest.json` (product = the plugin's bundle) |

- All CEP extensions run their host scripts in After Effects' one ExtendScript engine, so each plugin has its own global
  (tests load two plugins and a `MOE` global in one engine and call each).
- The data folder is shared on purpose: settings, clients, presets, Recent and the shortcut claim are the same in every
  plugin (the store re-reads a document another panel rewrote). An uninstaller deletes it only after asking, and says
  it is shared.
- **MOE Quick** is its own plugin: the floating pie window, extension id `tv.madtomato.moe.quick.window`. Whichever
  plugin holds the global shortcut opens that window; with MOE Quick not installed no plugin takes the shortcut
  (`quickLauncher.quickInstalled`, CSInterface `getExtensions`).
- A plugin's installer removes the RETIRED products once (`edition.RETIRED`): the combined **MOE Panels 1.1.x**
  (`tv.madtomato.moe.panels`) and **MOE Motion 1.2.0** (`tv.madtomato.moe.motion`, merged into MOE Animate) — two copies
  would show menu items twice.

## The plugins (`extension/app/ui/panels.js`) — Control style
| Plugin | Tabs | Why together |
|---|---|---|
| Animate | **Entry** (the composer: live stage + cascade timeline; move, life In / Out / In + Out, duration, delay, hold, amount, blur, fade, overshoot, feel, stagger, order, spread) · Text (Control's Text page) · **Motion** (the Motion Control always open — the full graph for keys; anchor, align; Loop, Wiggle, key jobs and the Mix) · Presets · Expressions | how it appears and moves, by the timeline (v1.3: Motion merged in) |
| MoGraph | Layout & Grid (cloners, effectors, fields, trails, tracer, bake) | its own way of thinking: rigs and controllers |
| Design | **Backgrounds** (the composer: animated — style, motion, colour motion, palettes) · Design (templates, make — without the background squares) · Deliver (social safe zones, guides, export) | building content; guides are set while arranging |
| Look | **Styles** · **Looks** (separate — v1.5, the owner: they grow into kits per design direction) · Zoom · Key & Colour | finishing the look of a layer |
| Quick | the pie + search over After Effects | rare tools (Scene Check, render, project cleanup) by name |

Rules:
- A tab is a Control page (`cc-<page>`, drawn by `layoutControl` / `layoutControlPages`), a page the plugin draws itself
  (`panels.OWN`: the Entry composer) or a library page of the full panel — never a copy of a tool. A page a plugin has no tab for (an "All ›" or a link) opens as a temporary tab with
  a way back. No splash, no Home, no sidebar.
- `app/ui/layoutPanel.js` assembles a plugin from Control's own parts only: the selection head, the page tabs, the
  squares and the Mix bar (Motion), the hero + squares + Apply bar (other Control pages). The panel root carries
  `layout-control`, so Control's CSS applies as it is.
- Settings shows no style choice in a plugin (`app.env.mode`); the full MOE Motion AI keeps Bento · Glass · MOE · Control.
- Several plugins may be open; ONE holds the global shortcut (`quickLauncher` claim in the shared data folder, renewed
  every 5 s, taken over after 15 s).
- Narrow docks: names wrap (never "…"); `tools/audit-cut.js` checks every plugin tab at 320 px.

History: 1.1.0 one bundle with every panel; 1.1.2 one look built on the MOE style (the owner then chose Control);
1.2.0 one installer per plugin, Control style; 1.3.0 Motion merged into Animate with the Entry composer, Design opens on
the animated Backgrounds.

## Status
Mock tests and the web preview only. To check in After Effects: each installer installs one plugin and it docks; two or
more plugins open together (memory — each CEP panel is its own browser process; one ExtendScript engine shared);
settings changed in one are seen in another; the shortcut moves to another plugin when its holder closes, and does
nothing without MOE Quick; the full edition installed at the same time; MOE Panels 1.1 removed by the first plugin
installer.
