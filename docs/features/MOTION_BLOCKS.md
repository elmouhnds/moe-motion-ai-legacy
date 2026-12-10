# Motion tab: Wiggle · Trim Paths · Delay (v1.13)

The owner, on the live preview of the Motion tab:

> "Wiggle has many more features with other specs: four values for more control, sometimes only two; a wiggle in one
> direction; a wiggle that blinks. In the space below, Trim Paths and its animations like the Trim Pack plugin — all
> the movements Trim Paths can make, the smartest and best. And a feature like Cinema 4D's Delay: layers that follow
> the same motion with a delay once linked, with the delay in your hands."

## The blocks (`app/ui/motionBlocks.js`)
Each block is one square of the Mix: the switch puts it in, Run runs only it. It writes only a registered tool's own
args. The pure `wiggleArgs`, `trimArgs` and `delayArgs` are validated against the schemas in
`tests/motion.blocks.test.js`. Nothing calls the host while you tune, and every stage plays under the mouse (Calm).

**Wiggle** runs `expressions.quick`.
- Eight targets: Position · X · Y · Angle · Rotation · Scale · Blinker · Flicker.
- **2 values** (Frequency · Amount), or **4 with Detail**: + Octaves · Roughness. These are After Effects' own
  `wiggle(freq, amp, octaves, amp_mult)`. They use the presets `wiggleDetail`, `wiggleXDetail`, `wiggleYDetail`,
  `wiggleRotDetail` and `wiggleScaleDetail`.
- **Angle**: `wiggleAlong` moves back and forth on a rail at an angle. With **One way** it uses `wiggleOneWay`, which
  stays on one side of the layer's place and never goes past it.
- **Blinker**: `blinkDuty` has Rate, On % (its on-time) and Off % (the opacity it drops to, not always 0).
- **Flicker**: the existing preset.
- The stage draws the wiggle's *feel*: value noise summed over octaves the way wiggle sums them. It is a labelled
  stand-in, because After Effects' own noise differs in detail.

**Trim Paths** runs `quick.trimPaths`.
- Eight moves come from `animatePlan.trim`, the plan the tool writes. The stage, the glyphs and the tile previews draw
  it:
  - **Draw on**
  - **Erase**
  - **Travel** (tail lag)
  - **Draw + erase** (hold)
  - **From centre**: both ends open from the middle
  - **To centre**: both ends close to the middle
  - **Ping-pong**: draws, holds, draws back
  - **Loop**: a segment of Length % runs round the path on Offset, a whole number of Turns, so it loops exactly
- **Other end** mirrors the move: Start and End become 100 − value. On Loop it turns Offset the other way.
- **One by one** sets Trim Multiple Shapes to Individually (`ADBE Vector Trim Type` = 2, read back and verified), so
  each path of the layer draws after the one before.
- **Stagger** starts each selected layer later.
- **Ease**: Smooth · Snappy · Linear.
- Four new library tiles: Draw From Centre, Erase To Centre, Draw Ping-Pong, Loop Around.

**Delay** runs `kit.delay`, the Cinema 4D MoGraph Delay effector (v0.12), now on the Motion tab.
- With two or more layers, the first selected layer leads and the others follow its motion, each one more delayed
  (Delay frames × its order). With one layer, its own keys lag.
- Modes: Even · Blend · Spring, with Strength, or Stiffness / Damping for Spring.
- Lights: Position / Rotation / Scale, and Field (a "MOE Delay Field" null that sweeps the delay by distance).
- The stage plays `delay.simulate`, the plain-JS reference the expression mirrors.

## The Mix
`layoutControl.modulesFor`: shape layers get Trim right after the move, and Delay comes last among the motion,
because it follows what the moves above made. `plan()` fills a missing square from its defaults, so a Mix saved
before these squares existed still runs.

## Not yet verified in After Effects
- Trim Multiple Shapes (`ADBE Vector Trim Type`).
- `wiggle()` with four arguments in each new preset.
- The Mix with all three on.

The side-chat test lists them.
