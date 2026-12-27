/** MOE Quick › the wheel's search (v1.25–1.26): a click on the middle lists the everyday effects; a typo still finds
 * Gaussian Blur; Arabic finds Glow; Enter applies it to the 9 selected layers and the answer says what, on how many,
 * and that Ctrl Z undoes it. Opened again, the search offers what was used last. On the mock host, with After
 * Effects' own effect names put on the mock's effects (capture/aeNames.js). */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b, { look: 'screen' });
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  await r.intro(W.C);
  await r.move(W.C, 18); r.mark('Click the middle', 'It is a search'); await r.click(); await r.idle(30);
  r.mark('A typo', 'gausian → Gaussian Blur'); await W.type(r, 'gausian'); await r.idle(36);
  await p.keyboard.press('Control+a'); await p.keyboard.press('Backspace'); await r.idle(6);
  r.mark('In Arabic', 'توهج → Glow'); await W.type(r, 'توهج', 4); await r.idle(36);
  r.mark('Enter', 'On the 9 selected layers'); await p.keyboard.press('Enter'); await r.idle(70);
  await R.quickLook(p, 'screen'); r.hide(); await r.idle(10);
  await r.move(W.C, 14); r.mark('Next time', 'What you used last comes first'); await r.click(); await r.idle(40);
  await r.finish(Math.max(r.f + 70, 420));
  await r.save({ hero: r.rel(W.DISC) });
};
