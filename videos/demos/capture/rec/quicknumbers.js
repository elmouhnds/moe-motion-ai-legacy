/** MOE Quick 1.27 › a name with its number: blur 40 on the 9 selected layers, a colour, Arabic; then a slice pulled outward for its number. */
const W = require('./quickwheel');
module.exports = async (b, R, id) => {
  const p = await R.openQuick(b);
  const r = new R.Rec(p, id, W.REGION).shapes(W.SHAPED);
  const clear = async () => { await p.keyboard.press('Control+a'); await p.keyboard.press('Backspace'); await r.idle(5); };
  await r.intro(W.C);
  await r.move(W.C, 18); r.mark('Type the number too', 'blur 40'); await r.click(); await r.idle(16); await W.type(r, 'blur 40', 4); await r.idle(36); await clear();
  r.mark('A colour', 'fill #ff5a3c'); await W.type(r, 'fill #ff5a3c'); await r.idle(30); await clear();
  r.mark('In Arabic', 'شفافية ٥٠'); await W.type(r, 'شفافية ٥٠', 4); await r.idle(32);
  r.mark('Enter', 'On the 9 selected layers'); await p.keyboard.press('Enter'); await r.idle(70);
  await p.evaluate(() => { window.__app.state.set({ toast: null }); const c = app.project.activeItem; for (let i = 1; i <= c.numLayers; i++) c.layer(i).selected = i <= 9; });
  await p.evaluate(() => { const s = window.__app.services.settings; s.update({ ui: { pie: Object.assign({}, s.get().ui.pie, { qmode: 'mine', mine: ['ae:Pre-compose...', 'ae:Easy Ease', 'fx:ADBE Gaussian Blur 2|Gaussian Blur', 'fx:ADBE Glo2|Glow', 'ae:Duplicate', 'ae:Null Object', 'ae:Split Layer', 'fx:ADBE Fill|Fill'] }) } }); });
  await R.quickLook(p, 'screen'); await p.mouse.move(r.x, r.y);
  await r.move(W.at(2, 100), 18); r.mark('Or pull a slice', 'Three dots take a number'); await r.idle(16);
  r.press = 1; await p.mouse.down(); await r.frame();
  const go = async (rad, n) => { const x0 = r.x; for (let i = 1; i <= n; i++) { const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; r.x = x0 + (W.C.x + rad - x0) * e; await p.mouse.move(r.x, r.y); await r.frame(); } };
  await go(150, 34); await r.idle(8); await go(130, 16); await r.idle(14);
  r.mark('Let go', 'It runs with that number'); await p.mouse.up(); r.press = 0; await r.idle(66);
  await R.quickLook(p, 'screen'); r.hide();
  await r.finish(Math.max(r.f + 70, 520), W.at(2));
  await r.save({ hero: r.rel(W.DISC) });
};
