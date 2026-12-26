/**
 * MoGraph › Effect: a MOE Grid is built first (off camera, the panel's own Apply (Arrange › Grid) on the nine cards), then the
 * effector instrument: falloff shapes, behaviours, Spring, the dock's Apply — the panel's own toast answers.
 */
async function ready(b, R) {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  await require('./libtiles').buildGrid(p, R);
  await p.locator('button[title="Change a grid’s items near a null"] >> visible=true').first().click(); await p.clock.runFor(900);
  return p;
}
module.exports = async (b, R, id) => {
  // a dry run on another page: how tall the page is once Spring has opened its graph (the frame must hold it)
  const L = require('./libtiles');
  const d = await ready(b, R);
  for (const s of ['Turn', 'Falloff: Sphere', 'The items overshoot and settle']) { await d.locator(`[title^="${s}"] >> visible=true`).first().click(); await d.clock.runFor(600); }
  const sh = await L.contentHeight(d);
  await d.close();
  const p = await ready(b, R);
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const run = p.locator('button.cc-apply >> visible=true').first();
  const r = await L.dockFrame(p, R, id, p.locator('.mg-stage >> visible=true').first(), { sh, room: 90 });
  await r.intro(stage);
  const t = (s) => p.locator(`[title^="${s}"] >> visible=true`).first();
  const x = (s) => p.locator(`button[title="${s}"] >> visible=true`).first();
  await r.move(t('Falloff: Box'), 14); r.mark('Falloff', 'Sphere, box, linear, noise — where the effector acts'); await r.click(); await r.idle(20);
  await r.move(t('Falloff: Linear'), 8); await r.click(); await r.idle(24);
  await r.move(x('Move'), 14); r.mark('Move', 'Items push away as the field passes'); await r.click(); await r.idle(26);
  await r.move(x('Turn'), 10); r.mark('Turn', 'Items rotate inside the field'); await r.click(); await r.idle(26);
  await r.move(t('Falloff: Sphere'), 14); r.mark('Spring', 'The items overshoot and settle'); await r.click(); await r.idle(8);
  await r.move(t('The items overshoot and settle'), 12); await r.click(); await r.idle(30);
  await r.move(run, 16); r.mark('Apply', 'One effector null drives the grid — move it, key it'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
