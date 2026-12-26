/** MOE Quick's window over After Effects in its five looks (v1.26): Live screen, Fan, Lamp, Timeline, Halo — the pointer
 * sweeps round the rim in each. A look only draws; which slice is chosen is the same in all five. Nothing runs. */
const W = require('./quickwheel');
const LOOKS = [['screen', 'Live screen', 'The middle plays the command'], ['fan', 'Fan', 'The slice you point at opens'], ['light', 'Lamp', 'A light follows the mouse'], ['playhead', 'Timeline', 'The mouse is the playhead'], ['halo', 'Halo', 'A line of light on the edge']];
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b, { look: 'screen' });
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  let i = 0;
  for (const [look, label, hint] of LOOKS) {
    if (look !== 'screen') { await R.quickLook(p, look); await p.mouse.move(r.x, r.y); }
    r.mark(label, hint);
    if (i === 0) { await r.move(W.at(0), 16); await r.idle(14); }
    await W.sweep(r, i, i + 2, 44); await r.idle(18);
    i += 2;
  }
  await R.quickLook(p, 'screen');
  await r.finish(Math.max(r.f + 70, 540), W.at(0));
  await r.save({ hero: r.rel(W.DISC) });
};
