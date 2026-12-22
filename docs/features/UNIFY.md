# Unify (v1.24)

The owner approved these from live before / after proposals (2026-12-22). One place for each job, one word, one header.

| What | Where |
|---|---|
| **One Text tab** | Animate · Tools · Numbers · My presets are four sides of one switch (`layoutPanel.textSwitch`); the text library keeps the Text tab lit (`panels.TAB_OF.text`) |
| **Reveals** | The Presets page keeps what no other page has: Organic · Shapes · Wipe · Draw On · Depth · Shake (80 tiles). In / Out moves are Entry's, eases the Motion Control's, Proximity MoGraph's. Their tiles stay in the section as the one source, so the Quick Bar, pins, kits and Ctrl+K still find them |
| **One Templates page** | The tab lists every template, with links to Shapes & Icons, Product UI and Brand. `go('templates')` opens it |
| **Text and settings** (added while building) | The old Templates page was the only place for a template's own words, colours and times, and for the user's saved templates. Both are on the page now: a fold under the picture, and *My templates*. What you set there is what the picture shows and Apply sends (`layoutControlPages.argsOf`) |
| **The picture fills its frame** | `.cc-hero-art` sits above the name, never behind it |
| **Deliver** | A clapper board (Lucide `clapperboard`), not a music note |
| **Background caption** | The name wraps, the colours sit beside it |
| **One header** | A library page has the same head as every other page (`layoutPanel.build`); its own page is a lit tab with an × back. On a narrow panel the lit tab scrolls into sight once |
| **Look numbers are sliders** | See below |
| **Apply** | One word (`toolBlock.verbOf`). A button that takes away, only reads, copies or asks keeps its own word: Remove, Analyze, Copy Motion, Ask Claude |
| **Few settings first** | A tool may say what comes first: `ui.first` (always shown) and `ui.firstIfSet` (shown once it is not 0). The rest is under *More settings (N)*. The Effector uses it |

## Look numbers

They were pictures of numbers; now each is an optional arg of the tool the page runs.

- `glass.thick`: `refractionAmount`, `bevelAmount`, `frostAmount`, `dispersionAmount`
- `glass.apply`: `frostAmount`, `refractionAmount`, `brightnessAmount`, `rimAmount`
- `design.style`: `distance`, `softness`, `direction`, `glowRadius`, `glowIntensity`, `width`, `sweepIntensity`

Empty means the look's own number, so tiles, kits and old presets give exactly what they gave before. The stage and After
Effects read the same function: `thick.thickValues`, `glass/tools.lookValues`, `styles.valuesOf`. Numbers are kept per look.
A new Amount puts the sizes it drives (Distance, Softness, Glow Radius, Width) back to its own.

## Still open
- **Dials**: the owner wants a professional slider; a new live preview comes first.
