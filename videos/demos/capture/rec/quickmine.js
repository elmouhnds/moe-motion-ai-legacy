/** MOE Quick Home › My pie (v1.26): the same eight every time. Click a slice, Change it with the wheel's own search
 * (any MOE tool, effect, preset or command), drag a slice onto another to swap them. Settings only — nothing runs. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 900, names: true });
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 780));
  const pie = p.locator('.qh-pie >> visible=true').first();
  const slice = (n) => p.locator('.qh-pie button >> visible=true').nth(n);
  await r.intro(pie);
  await r.move(p.locator('button:has-text("My pie") >> visible=true').first(), 16); r.mark('My pie', 'The same eight, every time'); await r.click(); await r.idle(30);
  await r.move(slice(2), 16); r.mark('Click a slice', 'Run it, or change it'); await r.click(); await r.idle(30);
  await r.move(p.locator('button:has-text("Change") >> visible=true').first(), 14); r.mark('Change', 'The same search as the wheel'); await r.click(); await r.idle(12);
  const W = require('./quickwheel'); await W.type(r, 'glow'); await r.idle(20);
  await r.move(p.locator('.qh-pick-i >> visible=true').first(), 14); r.mark('Glow', 'Any effect, preset or command'); await r.click(); await r.idle(36);
  const to = await r.center(slice(0));
  await r.move(slice(2), 14); r.mark('Drag to swap', 'Onto another slice'); await r.drag(to, 26); await r.idle(40);
  await r.finish(Math.max(r.f + 70, 480), pie);
  await r.save({ hero: r.rel(await pie.boundingBox()) });
};
