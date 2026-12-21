/** MOE Quick Home › Anywhere in After Effects: the global shortcut as key caps, where the pie opens, how a press keeps it
 * open (the Tap dial) and the ways to open it. Settings only — nothing runs on the host. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 1000 });
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 1000));
  const open = p.locator('.qh-open >> visible=true').first();
  const h = r.rel(await open.boundingBox());
  const combo = (t) => p.locator(`button[title^="Press ${t}"] >> visible=true`).first();
  await r.intro(open);
  await r.move(combo('Ctrl+Alt+Q'), 16); r.mark('Ctrl Alt Q', 'Your shortcut, over the timeline'); await r.click(); await r.idle(36);
  await r.move(combo('Ctrl+Shift+Space'), 14); r.mark('Ctrl Shift Space', 'The default'); await r.click(); await r.idle(30);
  await r.move(p.locator('button:text-is("In the panel") >> visible=true').first(), 14); r.mark('Where it opens', 'Its own window, or in the panel'); await r.click(); await r.idle(30);
  await r.move(p.locator('button:text-is("Own window") >> visible=true').first(), 12); await r.click(); await r.idle(20);
  const dial = p.locator('.qh-open canvas, .qh-open [class*=dial], .qh-open [data-scrub] >> visible=true').first();
  const c = await r.center(dial);
  await r.move(c, 14); r.mark('Tap ↔ Hold', 'How short a press keeps it open');
  r.press = 1; await p.mouse.down(); await r.frame();
  for (let i = 1; i <= 18; i++) { r.y = c.y - i * 2.5; await p.mouse.move(r.x, r.y); await r.frame(); }
  await p.mouse.up(); r.press = 0; await r.idle(30);
  await r.finish(Math.max(r.f + 60, 300), open);
  await r.save({ hero: h });
};
