/**
 * Design › Templates: the page's hero plays the picked template; Arabic templates mirror; Apply builds it in its own comp
 * (MOE Template 1) and the panel's toast answers. One layer is selected first so the context strip keeps its height.
 */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'design', fixture: 'layout', height: 1010 });
  await R.select(p, ['Logo'], { keys: false });
  await p.locator('button.cc-tab[title="Templates"] >> visible=true').first().click(); await p.clock.runFor(1000);
  const hero = p.locator('.cc-page-hero >> visible=true').first();
  const tile = (n) => p.locator(`button.cc-item[title^="${n}\\A"] >> visible=true`).first();
  const apply = p.locator('button:has-text("Apply") >> visible=true').last();
  const top = await hero.boundingBox();
  const r = new R.Rec(p, id, { x: top.x - 8, y: top.y - 8, width: 394, height: 1010 - (top.y - 8) - 4 });
  await r.intro(hero);
  for (const [n, label, hint] of [['Title Card', 'Title Card', 'Real text and shape layers, sized by After Effects'], ['Callout', 'Callout', null], ['شريط الاسم', 'Arabic', 'Mirrored, right to left']]) {
    await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.click(); await r.move(hero, 12); await r.idle(36);
  }
  await r.move(apply, 16); r.mark('Apply', 'Built in its own comp, placed as one layer'); await r.click(); await r.idle(60);
  await r.finish(Math.max(r.f + 80, 330), hero);
  // the intro / end crop: the template tiles themselves (the page hero's drawing is small)
  await r.save({ hero: r.rel(await R.union([tile('Lower Third'), tile('Quote')], 6)) });
};
