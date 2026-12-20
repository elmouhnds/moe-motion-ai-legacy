/**
 * MoGraph › More › Library (a MOE Grid selected — built off camera by the panel's own Build Grid on nine cards): the
 * colour and tracer tiles play their own previews under the pointer, ▶ applies one at once, the panel's toast answers.
 */
const L = require('./libtiles');
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout', height: 1800 });
  await p.locator('button[title^="Build Grid"] >> visible=true').first().click(); await p.clock.runFor(1500);
  await R.refresh(p);
  await p.locator('button[title^="Guides, cells, colours"] >> visible=true').first().click(); await p.clock.runFor(900);
  await p.addStyleTag({ content: '.content::after{content:"";display:block;height:900px}' }); // room to scroll back
  const tile = (n) => p.locator(`button.st-tile[title^="${n}"] >> visible=true`).first();
  const play = (n) => p.locator(`button.st-play[title="Apply ${n} now"] >> visible=true`).first();
  const bar = p.locator('button.btn.primary[title^="Colour Clones"] >> visible=true').first();
  const t0 = await tile('Colour Cycle').boundingBox(), bb = await bar.boundingBox();
  await p.setViewportSize({ width: 420, height: Math.round(bb.y + bb.height + 40 + 134 + 12) }); await p.clock.runFor(300);
  const r = new R.Rec(p, id, { x: t0.x - 10, y: t0.y - 10, width: 394, height: bb.y + bb.height + 40 + 60 - (t0.y - 10) });
  const hero = r.rel(await tile('Colour Gradient').boundingBox());
  await r.intro(tile('Colour Cycle'));
  await r.move(tile('Colour Gradient'), 14); r.mark('Colour per clone', 'Cycle, gradient or random — from the palette'); await r.idle(30);
  await r.move(tile('Colour Random'), 12); await r.idle(30);
  await r.move(play('Colour Gradient'), 14); r.mark('▶ Apply', 'One Fill per item, read from the grid null'); await r.click(); await r.idle(40);
  await r.move(tile('Tracer Line'), 16); r.mark('Tracers', 'A line through the items, following them'); await r.idle(26);
  await r.move(tile('Tracer Hub'), 12); await r.idle(26);
  await r.move(tile('Tracer Grid'), 12); await r.idle(20);
  await r.move(play('Tracer Grid'), 10); r.mark('▶ Tracer Grid', 'One shape layer, its paths are expressions'); await r.click(); await r.idle(16);
  // the new tracer layer took the selection (as in After Effects) and the grid's controls closed: select the grid
  // again on the mock and let the panel read it (its own Refresh) — the page comes back to where it was
  await p.evaluate(() => { const c = app.project.activeItem; for (let i = 1; i <= c.numLayers; i++) c.layer(i).selected = c.layer(i).name === 'MOE Grid 1'; });
  await p.locator('button[title^="Refresh"]').first().click();
  await r.idle(14);
  await L.scrollBack(p, r, tile('Colour Gradient'), hero.y);
  await r.idle(16);
  await r.finish(400, tile('Tracer Grid'));
  const back = r.rel(await tile('Colour Gradient').boundingBox());
  if (Math.abs(back.y - hero.y) > 1) throw new Error('colours: the tiles did not come back');
  await r.save({ hero });
};
