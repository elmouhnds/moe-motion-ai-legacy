/** Look › Looks: Thick Glass — the stage refracts through each look; tint and parts; Make Thick Glass builds it. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 840;
  const p = await D.open(b, R, { panel: 'look', tab: 'Looks', height: vh, select: ['Card 5'] });
  const stage = p.locator('canvas.lk-cv >> visible=true').first();
  const cell = (n) => p.locator(`button.ccx-cell[title="${n}"] >> visible=true`).first();
  const sw = (c) => p.locator(`button.mg-sw[title="${c}"] >> visible=true`).first();
  const make = p.locator('button.cc-apply >> visible=true').last();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, vh));
  await r.intro(stage);
  for (const [n, hint] of [['Prism', 'Red / blue fringes at the edge'], ['Chrome', null], ['Liquid Gold', null], ['Arctic Ice', null]]) {
    await r.move(cell(n), 12); r.mark(n === 'Prism' ? 'Looks' : n, hint || 'Real refraction through a bevel'); await r.click(); await r.move(stage, 10); await r.idle(30);
  }
  await r.move(sw('#3A7BFF'), 14); r.mark('Tint', 'Over the glass — or the look’s own colour'); await r.click(); await r.move(stage, 10); await r.idle(34);
  await r.move(make, 16); r.mark('Make Thick Glass', 'Native effects on the layer + its height-map pre-comp'); await r.click(); await r.idle(70);
  await r.finish(Math.max(r.f + 80, 330), stage);
  await r.save({ hero: r.rel(await p.locator('.lk-stage >> visible=true').first().boundingBox()) });
};
