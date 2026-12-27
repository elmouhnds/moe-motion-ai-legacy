/** MOE Quick 1.28 › See-through: the slider dragged to 40 % and back to 0; the window shows the chosen number for a moment
 * (quickSettings PEEK), then the wheel wears it. The alpha is the page's own message to the Windows helper. */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b), $ = (k) => p.locator(`[data-key="${k}"]`).first();
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  await r.move(p.locator('.pie-set'), 20); r.mark('Settings', 'The small gear'); await r.click(); await r.idle(20);
  const ky = p.locator('.qs .ky').first(), box = await ky.boundingBox(), y = box.y + box.height - 8, x = (v) => box.x + 7 + (box.width - 14) * v / 40;
  await r.move({ x: x(14), y }, 18); r.mark('See-through', 'Drag from 0 to 40 %'); await r.drag({ x: x(40), y }, 34); await r.idle(48);
  await r.move($('qs-back'), 18); r.mark('40 %', 'Your comp shows through the wheel'); await r.click(); await r.idle(10); await W.sweep(r, 7, 9, 40); await r.idle(24);
  await r.move(p.locator('.pie-set'), 18); await r.click(); await r.idle(12);
  await r.move({ x: x(40), y }, 16); r.mark('0 %', 'Or completely solid'); await r.drag({ x: x(0), y }, 30); await r.idle(44);
  await r.move($('qs-back'), 16); await r.click(); await W.sweep(r, 7, 9, 36); await r.idle(14);
  await r.finish(Math.max(r.f + 70, 450), W.at(0));
  await r.save({ hero: r.rel(W.DISC) });
};
