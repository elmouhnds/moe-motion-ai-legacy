/** MOE Quick Home (1.28): the real wheel for each kind of selection, a slice's own line, and the shortcut that leads to the settings. Nothing runs. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 680 });
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 680));
  const pie = p.locator('.qh-pie >> visible=true').first();
  const kind = (n) => p.locator(`.qh-kinds button:has-text("${n}") >> visible=true`).first();
  const hero = r.rel(await pie.boundingBox());
  await r.intro(pie);
  for (const [k, hint] of [['Keys', 'Easy Ease, hold, reverse'], ['Text', 'A text layer'], ['Shapes', 'A shape layer'], ['Nothing', 'New solid, null, text, camera']]) { await r.move(kind(k), 14); r.mark(k, hint); await r.click(); await r.idle(32); }
  await r.move(kind('Layers'), 14); r.mark('Your selection', 'What you have selected now'); await r.click(); await r.idle(24);
  await r.move(p.locator('.qh-pie button >> visible=true').nth(2), 18); r.mark('Click a slice', 'What it does, and its shortcut'); await r.click(); await r.idle(48);
  await r.finish(Math.max(r.f + 70, 450), pie);
  await r.save({ hero });
};
