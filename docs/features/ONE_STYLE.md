# One style: Control (v1.24)

The owner approved it on the proposal page (2026-12-22): one style, exactly like the separate plugins. Until now the full
panel had four (Control, Bento, Glass, MOE), so every change was drawn, tested and audited four times and three of the four
were never what a customer of a separate plugin saw.

## What changed for the user
- The full panel has one style, Control. A panel saved in Bento, Glass or MOE (or anything older) opens in Control after the
  update and says so once.
- Settings has no Layout, Glass blur or Section banners any more.
- `Ctrl+1…9` opens the tabs. In a separate plugin it opens that plugin's own tabs.

## Where things went
| It was in | It is now |
|---|---|
| **On this layer** (what MOE did to a layer: change its numbers, remove one thing). It existed only in the old styles | Its own page, *On This Layer*: Motion › Libraries, or Ctrl+K |
| The tabs' groups and the ▾ menus | Control's tabs, the Libraries row, the sidebar's five menus, Ctrl+K |
| The Quick Bar strip on top | The sidebar holds the whole Quick Bar |
| Power cards' explanations | Ctrl+K and the Assistant |

Gone with the old styles, on purpose: pinning tools to NOW, folding and reordering groups, ▸ Recent, the *Next* suggestions
after a run, names in the sidebar, and section banners. The Quick Bar is the place for your own tools.

## In the code
- `layouts.js`: `STYLE`, `RETIRED`, the sidebar and its `MENUS`. `layoutParts.js` (was `layoutAE.js`): only what the pages
  still share. `views/reader.js` is new. `layoutBento.js`, `layoutGlass.js` and `arrange.js` are gone.
- About 52 KB of CSS that nothing could match was removed. 38 screens were compared before and after, pixel by pixel
  (canvases hidden): apart from the page banners, the sidebar and the rows removed from Settings, nothing moved.
- The families of tools that stay together (Flip H / V, Fade In / Out …) are `tests/helpers/families.js`.
- `tests/layouts.test.js`: one style; every page is in the Libraries row; no file or CSS rule names a style that went.

## Checking the interface now
`audit-cut`, `audit-size`, `audit-overlay` and `audit-repeat` test Control and the plugins, several pages at a time, in under
a minute each. `npm run stress` covers seven pages. `audit-ui` waited for a strip Control does not show, so it had stopped
working without saying so; it reads the panel's state now.
