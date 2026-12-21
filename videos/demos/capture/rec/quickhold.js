/** MOE Quick Home › MOE: MOE's own one-click tools by selection; then the pie in the panel — hold Q, point, release on
 * Cascade In. The panel's toast answers (mock host). */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'quick', height: 1000 });
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, 1000));
  const h = r.rel(await p.locator('.qh-pie >> visible=true').first().boundingBox());
  const moe = p.locator('button:text-is("MOE") >> visible=true').first();
  await r.intro(p.locator('.qh-pie').first());
  await r.move(moe, 16); r.mark('MOE', "MOE's one-click tools, by selection"); await r.click(); await r.idle(48);
  await r.move(p.locator('button:text-is("In the panel") >> visible=true').first(), 16); r.mark('In the panel', 'The pie opens where you point'); await r.click(); await r.idle(30);
  // hold Q over the panel: the pie opens under the pointer
  await r.move({ x: 210, y: 300 }, 18); r.mark('Hold Q', 'Point at a slice, let go');
  await p.keyboard.down('q'); await r.idle(30);
  const t = p.locator('button[title^="7 · Cascade In"] >> visible=true').last();
  await r.move(t, 18); await r.idle(14);
  r.mark('▶ Cascade In', 'Released on the slice — it runs'); await p.keyboard.up('q'); await r.idle(90);
  // the Tune After strip pushes the stage down; Done (the result stays) brings it back under the hero crop
  const x = p.locator('button.tn-x >> visible=true').first();
  if (await x.count()) { await r.move(x, 14); await r.click(); await r.idle(30); }
  await r.finish(Math.max(r.f + 60, 330), p.locator('.qh-pie').first());
  await r.save({ hero: h });
};
