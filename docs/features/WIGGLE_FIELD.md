# Wiggle, by hand (v1.41)

The owner: "the way the Wiggle window is shown is not the best, there is much better" (how it appears, its look, its size and place, how it is
used). Four ideas went to them as a live preview on 2026-12-29; they approved all four ("build all four").

## The four
| Part | What it is |
|---|---|
| Limits by hand | The stage is the layer itself inside its limits. Pull the side = Wide, the top = Tall, the ring = Angle (it catches at 45 degrees), the middle = both. An arc for Turn, an outline for Size. Shift: tens; Esc cancels. |
| Eight feels | Float, Handheld, Nervous, Quake, Sway, Breathe, Flicker, Blink: each drawn by its own numbers. Pick one, then shape it on the stage. |
| When | The comp's own time as a line. Pull an end, slide the piece whole, double-click for all the time. A cut end is soft (0.35 s, shorter in a short piece); 0 and the comp's end are not. |
| Closed until needed | Trim Paths, Wiggle and Delay are one line each; opening one closes the other. What you left open stays. A closed block builds no stage. |

**Exact numbers** holds every value as a slider (Wide, Tall, Angle, Turn, Size, Starts at, Stops at), *One way* (when it moves on one line only) and *On top of mine*.

## What it writes (`expressions.quick`)
- Three presets with no tile of their own (`block: true`): `zone` (Position), `zoneTurn` (Rotation), `zoneSize` (Scale). Light is `flicker` or `blinkDuty`; One way is `wiggleOneWay`.
- `timed`, `from`, `to`: the part of the time. They wrap the preset (`wiggleZone.windowed`), so they work on every preset the block uses, and under *On top of mine*.
- The maths is `features/expressions/wiggleZone.js`: `limit`, `offset` and `envelope` are the reference, the expression is the same lines; tests compare the two.
- After Effects' `wiggle(freq, 1, 3, roughness)` adds three layers of noise that can reach 1 + m + m^2. The sum is divided by that and held to -1..1, so **a layer never leaves its limits**.
- Only the sliders in use: From and To arrive only with a cut.

## A selected property decides
Position, Rotation, Scale or Opacity selected: the block is about that one, and the feels of another are off, with the reason. Any other number gets the plain wiggle
(Speed, Amount, Texture) and the line it always had.

## Numbers and mixes saved before
`wiggleField.stateOf` reads the old words: X = a Wide with no Tall, Y = the other way, Along = a line at its angle, 2 values = Texture 0. The part of the time is not
kept for the next session (it belongs to one comp); a saved Mix keeps it.

## Proven, and not
- `tests/wiggle.field.test.js`: the expressions in the mock's engine. Its noise is a stand-in, so **After Effects' own wiggle is not proven yet**.
- Tool Check, *Wiggle inside its limits*: After Effects computes the Position at 51 times inside the window and 5 outside it.
- The stage's noise is a stand-in too: the limits, angle, speed and time are the real ones, the path is not the one you will get.
