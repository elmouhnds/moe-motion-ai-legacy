# Smart Null (v1.17)

The owner asked for "a null button, smart enough to trust even in the hardest parenting cases". The button sits in the
Motion Control, beside Anchor and Align. It is the same Quick action as everywhere else (`quick:parentNull`).

## What one click does

1. It reads the selection from the context it already has; it never makes an extra host call to decide:
   - who is under whom (`compLayers[].parentId`, `layers[].parentId`);
   - 3D;
   - the track matte (`matteId`).
2. `features/quick/nullPlan.js` (pure) decides:
   - **Roots only.** A layer with a selected ancestor keeps following it. Select Arm + Hand and only Arm goes under
     the null; Arm → Hand stays.
   - **Shared parent.** The null goes under the deepest layer every root already follows, so a group inside
     "Character" still follows Character.
   - **Different parents.** A root whose own parent is below the shared one would lose that link. The card says so
     before Apply. *Keep links* (right-click) leaves those layers out instead.
   - **3D.** The null is 3D when a root is 3D. When every root sits directly in the shared parent, the null's point
     is the mean of their Position values: the anchor points, in that parent's own space. The null is placed with
     `setParentWithJump` and the value is set exactly. No 2D projection is involved.
   - **Place** (right-click):
     - the centre of the selection (measured by After Effects, `layers.bounds`);
     - the first selected layer (**Shift-click**);
     - the bottom centre;
     - the comp centre (**Alt-click**).
   - **Order.** The null goes right above the topmost root. When that root's track matte is the layer just above
     it, the null goes above the matte, so a matte pair is never split.
   - **Name.** It never repeats a layer name in the comp: Control, Control 2, …
   - **Locked layers** are skipped by `core/lockpolicy.js`, and the card says so.
3. One host call writes it (`layers.parentToNull`, one Ctrl+Z):
   - the null is placed in comp space and `Layer.parent = P`; or, for 3D anchor points, in P's space;
   - each root gets `Layer.parent = null`. After Effects' documented compensation keeps every layer where it is.
   - Before returning, the op reads back every root's parent and the null's own parent.
   - It refuses a shared parent that is inside the selection, so it can never make a cycle.
4. The null is left selected, ready to animate.
5. **Restore** puts every root back under its own parent and removes the null together with its solid.

## What it cannot promise

- A Position expression that does not build on `value` is evaluated in the null's space after parenting. MOE never
  edits a user's expression; the result names those layers.
- That nothing jumps rests on After Effects' own parenting compensation, the same as the pick whip. The mock records
  the parenting but does not draw pixels.

## Tests

`tests/smartnull.test.js` (mock):
- the seven cases with the pure plan;
- a Character / Arm / Hand / Hat rig: roots only, under the shared parent, unique name, order, selection, exact
  restore;
- a 3D pair: a 3D null at the mean of the anchors;
- a cycle refused by the host op.

Not yet run in After Effects.
