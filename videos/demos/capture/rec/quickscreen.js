/** MOE Quick › Live screen (the default look, v1.26): point at a slice and the middle plays what the command does —
 * a drawing of the idea (quickLooks DEMO), never the user's layers. Nothing runs. */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b, { look: 'screen' });
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  const steps = [[0, 'Pre-compose', 'Ctrl Shift C'], [1, 'Centre Anchor', 'Ctrl Alt Home'], [2, 'Sequence Layers', 'The wheel is its shortcut'], [3, 'Trim Comp', 'Ctrl Shift X'], [4, 'Duplicate', 'Ctrl D']];
  let last = null;
  for (const [i, label, hint] of steps) {
    if (last === null) await r.move(W.at(i), 18); else await W.sweep(r, last, i, i - last > 1 ? 30 : 20);
    r.mark(label, hint); await r.idle(46); last = i;
  }
  await r.finish(Math.max(r.f + 70, 420), W.at(0));
  await r.save({ hero: r.rel(W.DISC) });
};
