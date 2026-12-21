/** Design › Deliver: guides for every day — social safe zones and composition guides, one click; the hero draws them. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 900;
  const p = await D.open(b, R, { tab: 'Deliver', height: vh, select: ['Logo'] }); // one layer: the context strip keeps its height after the run
  const hero = p.locator('.cc-page-hero >> visible=true').first();
  const tile = (n) => p.locator(`button.cc-item[title^="${n}\\A"] >> visible=true`).first();
  const apply = p.locator('button.cc-apply >> visible=true').last();
  const top = await hero.boundingBox();
  const r = new R.Rec(p, id, D.region({ x: top.x, y: 72 }, vh)); // from under the title row: the Tune After strip appears there after the run
  await r.intro(hero);
  for (const [n, label, hint] of [['Reels Safe', 'Safe zones', 'TikTok · Reels · Shorts · Stories — approximate published figures'], ['Thirds', 'Thirds', 'Composition guides'], ['Golden Ratio', 'Golden Ratio', null], ['Title / Action Safe', 'Title / Action Safe', 'Broadcast safe areas']]) {
    await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.click(); await r.move(hero, 12); await r.idle(30);
  }
  await r.move(tile('Thirds'), 14); await r.click(); await r.idle(12);
  await r.move(apply, 14); r.mark('Apply', 'Real After Effects guides on the comp'); await r.click(); await r.idle(30);
  r.mark('Tune after', 'Columns, rows, gutter — change a number and it runs again in place'); await r.idle(50);
  await r.finish(Math.max(r.f + 80, 330), hero);
  await r.save({ hero: r.rel(await hero.boundingBox()) });
};
