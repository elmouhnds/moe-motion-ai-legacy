/** Design › Shapes & Icons: double-click an icon (Lucide, 1,899) or a native shape — it lands in the comp, animated. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 900;
  const p = await D.open(b, R, { tab: 'Templates', page: 'Shapes & Icons', height: vh });
  const icon = (n) => p.locator(`button[title^="${n} — double"] >> visible=true`).first();
  const shape = (n) => p.locator(`button[title^="${n} — native AE shape"] >> visible=true`).first();
  const sw = p.locator('button:has-text("Icons ·") >> visible=true').first();
  const top = await sw.boundingBox();
  const r = new R.Rec(p, id, D.region({ x: 29, y: top.y }, vh));
  const grid = await R.union([icon('Heart'), icon('Play')], 6);
  const hero = { x: grid.x - r.region.x, y: grid.y - r.region.y, w: grid.width, h: grid.height };
  await r.intro(icon('Rocket'));
  for (const n of ['Sparkles', 'Zap']) { await r.move(icon(n), 12); await r.idle(14); }
  await r.move(icon('Rocket'), 12); r.mark('Double-click', 'An icon lands in the comp, animated'); await r.dbl(); await r.idle(56);
  await r.move(p.locator('button:has-text("Shapes ·") >> visible=true').first(), 14); r.mark('Shapes', 'Native After Effects shapes — they stay editable'); await r.click(); await r.idle(20);
  await r.move(shape('Card'), 12); await r.idle(10);
  await r.move(shape('Rounded Square'), 12); r.mark('Rounded Square', 'Double-click: a real shape layer, animated'); await r.dbl(); await r.idle(56);
  await r.finish(Math.max(r.f + 80, 330), shape('Rounded Square'));
  await r.save({ hero });
};
