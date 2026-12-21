/** Design › Scene Check: one read of the comp (nothing changes) — what fits, the motion timeline, a quality check. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 980;
  const p = await D.open(b, R, { tab: 'Deliver', page: 'Scene Check', height: vh, select: ['Logo'] });
  const read = p.locator('button:has-text("Read this comp") >> visible=true').first();
  const head = p.locator('text="Scene Check" >> visible=true').last();
  const top = await head.boundingBox();
  const r = new R.Rec(p, id, D.region({ x: 29, y: top.y - 4 }, vh));
  const card = await R.union([head, read, p.locator('text="Motion timeline" >> visible=true').first()], 10);
  await r.intro(read);
  await r.move(read, 16); r.mark('Read this comp', 'One read — nothing is changed, nothing runs in the background'); await r.click(); await r.idle(60);
  const measure = p.locator('button:has-text("Measure for title safe") >> visible=true').first();
  await r.move(measure, 16); r.mark('Measure', 'Title safe, colours and the storyboard — measured by After Effects'); await r.click(); await r.idle(40);
  r.hide(); await D.scroll(p, r, 300, 22); r.mark('Storyboard', 'A schematic frame per scene, from measured boxes — not a render'); await r.idle(60);
  await D.scroll(p, r, -300, 20); await r.idle(10);
  await r.finish(Math.max(r.f + 90, 330));
  await r.save({ hero: r.rel(card) });
};
