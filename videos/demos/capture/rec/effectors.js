/**
 * MoGraph › Effect: a MOE Grid is built first (off camera, the panel's own Build Grid on the nine cards), then the
 * effector instrument: falloff shapes, behaviours, Spring, Add Effector — the panel's own toast answers.
 */
async function ready(b, R) {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  await p.locator('button[title^="Build Grid"] >> visible=true').first().click(); await p.clock.runFor(1500);
  await R.refresh(p);
  await p.locator('button[title="Change a grid’s items near a null"] >> visible=true').first().click(); await p.clock.runFor(900);
  return p;
}
module.exports = async (b, R, id) => {
  // a dry run on another page: where the action bar ends once Spring has opened its graph (the frame must hold it)
  const d = await ready(b, R);
  for (const s of ['Turn', 'Falloff: Sphere', 'The items overshoot and settle']) { await d.locator(`[title^="${s}"] >> visible=true`).first().click(); await d.clock.runFor(600); }
  const bb = await d.locator('button:has-text("Add Effector") >> visible=true').first().boundingBox();
  await d.close();
  const p = await ready(b, R);
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const run = p.locator('button:has-text("Add Effector") >> visible=true').first();
  await p.setViewportSize({ width: 420, height: Math.round(bb.y + bb.height + 40 + 134 + 12) });
  await p.clock.runFor(300);
  const top = await p.locator('.mg-stage >> visible=true').first().boundingBox();
  const r = new R.Rec(p, id, { x: top.x - 8, y: top.y - 8, width: 394, height: bb.y + bb.height + 40 + 60 - (top.y - 8) });
  await r.intro(stage);
  const t = (s) => p.locator(`[title^="${s}"] >> visible=true`).first();
  const x = (s) => p.locator(`button[title="${s}"] >> visible=true`).first();
  await r.move(t('Falloff: Box'), 14); r.mark('Falloff', 'Sphere, box, linear, noise — where the effector acts'); await r.click(); await r.idle(20);
  await r.move(t('Falloff: Linear'), 8); await r.click(); await r.idle(24);
  await r.move(x('Move'), 14); r.mark('Move', 'Items push away as the field passes'); await r.click(); await r.idle(26);
  await r.move(x('Turn'), 10); r.mark('Turn', 'Items rotate inside the field'); await r.click(); await r.idle(26);
  await r.move(t('Falloff: Sphere'), 14); r.mark('Spring', 'The items overshoot and settle'); await r.click(); await r.idle(8);
  await r.move(t('The items overshoot and settle'), 12); await r.click(); await r.idle(30);
  await r.move(run, 16); r.mark('Add Effector', 'One null drives the grid — move it, key it'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
