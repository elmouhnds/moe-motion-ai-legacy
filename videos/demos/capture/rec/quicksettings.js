/** MOE Quick 1.28 › its settings where the wheel is: the gear beside the close button, a theme, a colour, a look, back to the wheel. */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b), $ = (k) => p.locator(`[data-key="${k}"]`).first();
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  await r.move(p.locator('.pie-set'), 22); r.mark('The small gear', 'Beside the close button'); await r.idle(8); await r.click(); await r.idle(34);
  await r.move($('qs-a-mint'), 16); r.mark('Colour', 'Nine of them'); await r.click(); await r.idle(26);
  await r.move($('qs-t-light'), 16); r.mark('Theme', 'Its own, apart from other panels'); await r.click(); await r.idle(30);
  await r.move($('qs-l-fan'), 16); r.mark('Look', 'Five to pick from'); await r.click(); await r.idle(28);
  await r.move($('qs-back'), 18); r.mark('Back to the wheel', 'It is dressed already'); await r.click(); await r.idle(18);
  await W.sweep(r, 7, 10, 50); await r.idle(20);
  await r.finish(Math.max(r.f + 70, 450), W.at(1));
  await r.save({ hero: r.rel(W.DISC) });
};
