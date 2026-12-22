# Edge cases — tools that know what they were given (v1.22)

The owner, after *Paste ease* refused a Mask Path: *"are there far, difficult scenarios in the other tools? I want them
covered, so the tools are very smart"* — then *"build the three"*, and *"are those the only ones you thought of?"* They
were not, so a second round was run.

## How they were found
Every library tile, Quick action and tool was run on the test mock against 31 kinds of selection, and the key tools on
11 kinds of keys. The mock is a rehearsal, not After Effects.
- Round 1: your expression on Position or on everything · keyed layers · separated Position · flipped · scale 0 · 3D ·
  nulls · a camera in the selection · a 4-frame layer · a layer outside the playhead · the last frame · equal names ·
  odd names (quotes, a backslash, 60 letters).
- Round 2: text (Latin, Arabic, mixed, empty, only spaces, three lines, 3D) · one layer · nothing selected · an empty
  comp · 60 layers · a mixed selection · rotated · under a turned null · stretched · reversed.
- Mixes: three good layers and one odd one (a camera, your expression, locked, a null, 3D).

## What changed
| Scenario | Before | Now |
|---|---|---|
| Loop on a Mask Path, a shape Path, Source Text | wrote `loopOut`, said "active" | loops by reading the property at another time (`fits.timeLoop`) |
| Wiggle, Blinker, Inertia… on a path | said "active" | refused before writing, with what to do instead |
| Blinker / Swing on Position, Orbit on Rotation | wrote a value of the wrong size | refused: "made for Opacity — select the layer" |
| One layer of three has your expression | 55 of 327 buttons did not run normally | 6: the others run, that layer is left alone and named |
| A camera among the layers | 16 buttons failed | 0: its numbers are written in the code (it holds no sliders) |
| Wiggle where you have an expression | refuse or replace | **On top of my expression** |
| Slide In / Out on a layer under a null | refused | works: the way is turned and scaled back through the parents |
| Stare on a layer with a Rotation expression | replaced it silently | left alone and named; *Replace existing* does it |
| Carousel with an animated card | wrote a key into your animation; Restore left it | that card is left out and named |
| 60 organic reveals at once | "Too many steps (max 500)" | says how many fit at a time |
| Offset / Reverse… on a mask key | lost Mask Feather points and the key's label colour | both kept |
| Trim to Keys with no keys · Line Bars on an empty text | no reason · "From 1 to 60 boxes" | said in words |

## The rules
- **`expressions/fits.js`** is the one table of which preset fits which kind of property. `prepare()` reads it, so the
  tile, the Mix and the Tool Card all say it before Apply. A new preset that returns one number, or reads `value[1]`,
  goes into `ONE` / `TWO`; one that only chooses *when* to read goes into `TIME`.
- `loopOut` on a path: the After Effects expression reference (Property › loopIn) lists path shapes and Source Text among
  the properties that cannot loop. `fits.loopTime` is the reference; a test compares the written code with it.
- **One odd layer never stops the others.** A tool leaves it alone, names it with the reason in `verify()` and in the
  summary, and stops only when nothing is left. A user's expression is replaced only by *Replace existing*.
- **On top** (`expressions/onTop.js`): your code stays word for word, its last value becomes `moeBase`, the preset runs in
  its own function and only what it adds is added. An expression ending in `if` / `for` / `var` has no single last value
  and is refused. The first line is `// Yours + MOE …`, never `// MOE`, so every other tool still treats it as yours;
  Trash (`kit.jsx yoursOf`) puts your text back.
- **Under parents** (`animatePlan.throughParents`): turn and scale only, from the top parent down, with each parent's
  values at the layer's start. A 3D parent, or one at scale 0, is left out by name.

## The panel
With keys selected in a panel narrower than 560 px (Control and the plugins): the graph, its numbers, Copy / Paste ease
and the presets, then one **Place** row (Anchor · Align · Null, folded, remembered), then **Timing** (the key jobs), then
Loop and Wiggle. At 400 × 870 Copy ease is on the first screen (729 px down, it was 962) and the key jobs start at 918
(it was about 1,670). A message stands on top of the bottom bar (`.bot-dock`), never over Apply.

## Not covered
- Organic and matte reveals on 3D layers; Thick Glass on 3D layers; splitting 3D or box text: refused by name.
- A layer under a 3D parent for Slide In; cards that are parented, for the Carousel.
- Time-stretched and reversed layers ran without an error, but the mock hardly models stretch: only After Effects can say.
- Roving keys become ordinary keys when a key tool rewrites them.

## In After Effects
The owner ran the Self-Test on 1.22.0 and reported that every check passed (TEST_REPORT.md says what is still by hand).
Diagnostics › Self-Test has three new checks: a looped Mask Path read back point by point, *On top* on a live
expression, and Slide In under a turned null measured by After Effects.
