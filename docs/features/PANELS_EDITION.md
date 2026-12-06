# MOE Panels — the same tools, one job per panel (1.1.0 · one look 1.1.2)

The owner (2026-12-06): the full panel holds too many tools; a user should open only the tool the work needs. Keep the
full panel optional, and make the split a separate version so the full MOE Motion AI stays as it is.

## Two products, one source
| | MOE Motion AI (full) | MOE Panels |
|---|---|---|
| Build | `npm run release` | `npm run release -- --edition panels` (`tools/edition.js`) |
| Bundle | `tv.madtomato.moe.motionai` | `tv.madtomato.moe.panels` |
| Data folder | `%APPDATA%\MOE Motion AI` | `%APPDATA%\MOE Panels` |
| Host global | `MOE` / `MOE_dispatch` | `MOEP` / `MOEP_dispatch` |
| Window › Extensions | MOE Motion AI · MOE Motion Kit · MOE Quick | MOE Motion · MOE Animate · MOE MoGraph · MOE Design · MOE Look · MOE Quick · MOE Full Panel |
They install side by side and never touch each other's files, settings or ExtendScript (tests/edition.test.js loads the
renamed host beside a `MOE` global and checks it is untouched). A fix in the source reaches both.

## The panels (`extension/app/ui/panels.js`)
| Panel | Pages (the full panel's own) | Why together |
|---|---|---|
| Motion | the Motion Kit (ease, anchor, align, keys, stagger, loop) | used every minute: a slim strip by the timeline |
| Animate | **Animate** (MOE's groups) · Layer (animate in / out) · Text · Expressions | one question: how does it appear and move; opens on Text when text is selected |
| MoGraph | Layout & Grid (cloners, effectors, fields, trails, tracer, bake) | its own way of thinking: rigs and controllers |
| Design | **Design** (MOE's Design + Deliver groups) · Templates · Product UI · Shapes · Backgrounds · Brand · Guides & Deliver | building content; guides are set while arranging |
| Look | **Look** (MOE's groups) · Styles & Glass · Zoom · Key & Colour | finishing the look of a layer |
| Quick | the pie + search over After Effects | rare tools (Scene Check, render, project cleanup) by name |
Rules: a panel shows only the full panel's page renderers (never a copy of a tool); a page it does not own opens as a
temporary tab with a way back; no splash or Home; several panels may be open, and ONE holds the global shortcut
(`quickLauncher` claim in the shared data folder, renewed every 5 s, taken over after 15 s).

## One look (1.1.2 — the owner chose it)
The four styles of the full panel (Bento · Glass · MOE · Control) are not offered in the panels:
- Bento is built around a Home sorted by use — a one-job panel has no Home; Glass is a colour field and a blur per
  panel process — loud beside After Effects' grey panels and paid five times; Control is one instrument.
- So every panel has ONE look built on the MOE style (After Effects' words, twirl-down groups, compact): its first tab
  is MOE's own groups for its job (`layoutAE.panelGroups` — the same groups, order, open state and Recent as the MOE
  style's tab, without the Motion Control), then the library pages. The panel root carries `layout-moe`.
- The Motion Control (ease · anchor · align) is the MOE Motion panel's whole job; it is not repeated in the others.
- Settings shows no style choice in a panel or in MOE Motion (`app.env.mode`); MOE Full Panel keeps all four.
- Narrow docks: tile names wrap to two lines (never "…"); `tools/audit-cut.js` checks every panel page at 320 px.

## Status
Mock tests and the web preview only. To check in After Effects: each panel opens and docks; memory with 3–5 panels open
(each CEP panel is its own browser process); the shortcut moves to another panel when its holder closes; both
editions installed at once.
