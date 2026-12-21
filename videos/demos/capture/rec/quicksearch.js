/** MOE Quick: a tap of Q opens the pie with a search in its middle — type, pick, it runs and its page opens to tune it
 * (mock host; the preview's catalogue has MOE's tools and presets only). */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 1000 });
  await p.locator('button:text-is("In the panel") >> visible=true').first().click(); await p.clock.runFor(600);
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 1000));
  const h = r.rel(await p.locator('.qh-pie >> visible=true').first().boundingBox());
  await r.intro(p.locator('.qh-pie').first());
  await r.move({ x: 210, y: 250 }, 18); r.mark('Tap Q', 'The pie opens — its middle is a search');
  await p.keyboard.down('q'); await r.idle(3); await p.keyboard.up('q'); await r.idle(30);
  r.mark('wiggle', 'Type it — no menus');
  for (const ch of 'wiggle') { await p.keyboard.press(ch); await r.idle(5); }
  await r.idle(30);
  const res = p.locator('text="Wiggle" >> visible=true').first();
  await r.move(res, 16); await r.idle(16);
  r.mark('▶ Wiggle', 'It runs — its page opens to tune it'); await r.click(); await r.idle(96);
  await r.finish(Math.max(r.f + 60, 330), { x: 210, y: 400 });
  await r.save({ hero: h });
};
