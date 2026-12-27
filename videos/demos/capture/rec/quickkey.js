/** MOE Quick 1.28 › the shortcut and the eight, from the wheel's own window: another shortcut, how long a press is, My eight and a slice found by the search. */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b), $ = (k) => p.locator(`[data-key="${k}"]`).first();
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  await r.move(p.locator('.pie-set'), 20); r.mark('Settings', 'The small gear'); await r.click(); await r.idle(14);
  await r.move($('qs-tab-open'), 14); r.mark('Shortcut', 'The keys that open the wheel'); await r.click(); await r.idle(30);
  await r.move($('qs-c-ctrl+alt+q'), 16); r.mark('Pick another', 'Ready says it is listening'); await r.click(); await r.idle(44);
  await r.move($('qs-tab-slices'), 16); r.mark('Slices', 'What the wheel holds'); await r.click(); await r.idle(24);
  await r.move($('qs-mode-mine'), 14); r.mark('My eight', 'The same every time'); await r.click(); await r.idle(24);
  await r.move($('qs-s-1'), 14); r.mark('Click a slice', 'Then type a name'); await r.click(); await r.idle(12);
  await W.type(r, 'glow', 4); await r.idle(20); r.mark('Glow', 'Any effect, preset or command'); await p.keyboard.press('Enter'); await r.idle(36);
  await r.move($('qs-back'), 16); r.mark('On the wheel', 'Where you put it'); await r.click(); await r.idle(8); await W.sweep(r, 7, 9, 30); await r.idle(30);
  await r.finish(Math.max(r.f + 70, 450), W.at(1));
  await r.save({ hero: r.rel(W.DISC) });
};
