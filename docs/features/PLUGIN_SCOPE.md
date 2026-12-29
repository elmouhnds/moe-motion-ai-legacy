# Plugin scope + MOE Quick on its own (v1.12)

The owner, after 1.11: "every separate plugin has things in it that have nothing to do with what it holds — its
settings, its code, everything", and "where is the Q pie plugin?". Then, approving the audit: "a separate Q pie that
installs on its own, whose default settings are After Effects' own shortcuts, and smart ones".

## What was wrong (the audit, 1.11.1)
Every plugin showed only its tabs, but everything around them was the full MOE Motion AI panel:
- Settings: the same eight sections in all four, with Updates named "MOE Motion AI", Claude API and Permissions,
  Bento-only options, and MOE Quick's shortcut settings.
- Search (Ctrl+K): all 103 tools in every plugin.
- The Q pie: the animation set (Smooth Ease, Loop…) even in Look and Design.
- About / What's new: "MOE Motion AI · 103 tools" and the full panel's notes.
- Diagnostics: the full Tile Test, every rendered preview, AI usage, the Claude Test Bridge.
- Links into other plugins:
  - Design › Deliver opened the whole MoGraph instrument.
  - Design › Make had Style Kits, which reference tools from every plugin.
  - Animate › Ease › opened the full Toolbox.
- Jobs in two places:
  - Proximity and Bake were in Animate (MoGraph's job).
  - Guides were in MoGraph and in Design.
  - The Click was in Look and in Design's Product UI.
  - Typewriter appeared twice inside Animate.
  - Apply Effect / Preset were in Look.
- MOE Quick had no page. It was a floating pie that closed on the first click away, its settings lived in the other
  plugins, and installed alone nothing held its shortcut.
- Every installer carried every page and 2.7 MB of previews only Animate shows.

## One MOE Quick in the menu (v1.42)
Both the full panel and MOE Quick put "MOE Quick" in Window > Extensions. The full panel's build carries its manifest twice: `CSXS/manifest.menu.xml` and `CSXS/manifest.quiet.xml` (`tools/build-release.js quiet`, one line less).
The installers choose (`FULL_MENU` in `installer/moe-motion-ai.nsi`), whichever plugin came first, in a live update too; removing MOE Quick puts the line back. A full panel older than 1.42 has no quiet copy and keeps its line until it is updated.
Check: `tools/test-menu.sh <full Setup> <Quick Setup>` runs the real installers in Wine. **Not proven:** Adobe's CEP 12 cookbook describes leaving out `<Menu>` for invisible extensions only; that After Effects still opens the full
panel's Quick (Modeless) from its shortcut without the line has to be seen in After Effects.

## The rule
`app/ui/scope.js` is the one table:
- **tools**: each registered tool belongs to exactly ONE plugin (tested).
- **views**: the pages a plugin may open.
- **ai**: its Claude features.
- **pie**: its smart pie, eight slots per kind of selection.

Everything around a plugin reads that table:
- `palette.inScope`: Search.
- `actions.slotsFor(ctx, pie, plugin)`: the pie.
- `views/history.js`: History.
- `chrome.sheet` with `PLUGIN_NEWS`: About and What's new.
- `diagnostics.ownTiles`: Diagnostics.
- `settings.pluginSettings`: Settings.
- `library.scoped`: library pages (tiles, modes, "elsewhere" links).
- `layoutControlPages.scopeGroup`: Control pages (All ›, links, squares).
- `app.go`: says "That page is in MOE X" instead of opening another plugin's page.

The full panel (scope null) keeps everything as before.

Moves (approved by the owner):
- **Proximity and Bake** → MoGraph › More.
- **Guides and safe zones** → Design › Deliver only.
- **The Click** → Look › Zoom only. Since v1.35.1 its effects and Tap are tiles there too: a section says in `adopts` which tiles of a page the plugin does not have
  it takes in (`library.scoped`), and Search opens a tile through `library.homeOf`. The full panel keeps them on Product UI, once.
- **Typewriter** → Animate › Text only (`layoutControl.modulesFor(kind, { noType })`).
- **Style Kits** stay in the full panel.
- **Apply Effect / Preset** belong to MOE Quick's search.

The 3D Carousel (always hidden in More) got its own mode, and the live grid controls now show under More.

A plugin's Settings:
- Updates (its name)
- Appearance (Theme, Accent, Motion)
- Pie (Hold Q, Right hold)
- My Presets (its own)
- Claude (key + budget), only in Animate, Design and Look, which have a Claude feature
- Data

## MOE Quick
- **Its own home.** Window › Extensions › **MOE Quick Home** (`views/quickHome.js`, `panel-quick.html`).
- **The stage** is the real pie for a picked selection: Keys · Layer · Layers · Text · Shapes · Nothing. A dot marks
  what you have selected.
- **Three modes**: After Effects (default) · MOE · My pie. Since v1.25 MOE needs a MOE plugin on the computer (QUICK_REACH.md).
- **Click a slice** to see what it is, its shortcut, and what it needs. Run it, or put another command or MOE tool
  there.
- **Open it**: the global shortcut as key caps, Own window / In the panel, and Bare · Hold Q · Right hold as lights.
- **One dial, Tap**: a press shorter than this keeps the pie open (150–700 ms, `pie.TAP`).
- **The default pie is After Effects itself** (`quickPie.js`): eight of its own menu commands per selection (Easy
  Ease, Hold Keyframe, Pre-compose, Split Layer, Centre Anchor, Fit to Comp, New Solid / Null / Text…). Each slice
  shows its After Effects default Windows shortcut, so the pie is also the cheat sheet. Opposites face each other
  (Easy Ease Out ↔ In, Select ↔ Deselect All).
- **How a command runs.** Only through the registered tool `quick.runCommand`, found again by NAME (the catalogue's
  own spelling, "..." or "…").
- **Shortcuts are the published defaults.** A user who changed theirs sees the default.
- **The pie window keeps its title "MOE Quick"** (the shortcut helpers find it by name); the home panel is "MOE
  Quick Home". The home holds the global shortcut itself (the panels' claim), so Quick works installed alone.
- **Quick's mode** is `ui.pie.qmode`, apart from the full panel's own pie (`ui.pie.mode`). A plugin's in-panel pie
  always uses its own smart set.

## Installers
`tools/edition.js trim`: a plugin ships only its own pages and the bundled previews its tiles play (Animate:
`quick-*`, `reveal-*`; Look: `interact-*`), with the preview index rewritten to match. The code itself is still
whole. Splitting it per plugin waits for the After Effects test of every plugin (phase 2).

## Tests
- `tests/plugins.scope.test.js` (10).
- `tests/edition.test.js`: the Quick manifest and the trimmed installers.

Mock and preview only — not yet run in After Effects.
