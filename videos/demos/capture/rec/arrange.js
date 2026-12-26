/**
 * MoGraph › Arrange (nine cards selected; 1.27's instrument): the stage plays each layout, Alt-click morphs between two,
 * the Morph slider on the stage, Animate morph, then the dock's one Apply — the panel's own toast answers.
 */
module.exports = async (b, R, id) => {
  const L = require('./libtiles');
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const lay = (n) => p.locator(`button[title^="${n} — Alt-click"] >> visible=true`).first();
  const apply = p.locator('button.cc-apply >> visible=true').first();
  // Spiral first: no settings rows, so the panel stays short (the stage is the hero)
  await lay('Spiral').click(); await p.clock.runFor(900);
  const r = await L.dockFrame(p, R, id, p.locator('.mg-stage >> visible=true').first(), { room: 90 });
  await r.intro(stage);
  for (const [n, hint] of [['Sunflower', 'The golden angle, evenly spread'], ['Globe', 'On a sphere, in 3D']]) {
    await r.move(lay(n), 12); r.mark(n, hint); await r.click(); await r.idle(24);
  }
  await r.move(lay('Spiral'), 12); r.mark('Alt · morph', 'Alt-click a second layout: the items morph between them', 'Alt'); await r.click(['Alt']); await r.idle(26);
  // the stage's Morph slider (the grid null's Morph): drag it to Spiral, then back to Globe
  const mb = await p.locator('.mg-morph >> visible=true').first().boundingBox();
  const at = (u) => ({ x: mb.x + mb.width * (0.3 + 0.62 * u), y: mb.y + mb.height / 2 });
  await r.move(at(0.5), 12); r.mark('Drag the morph', 'Live on the stage — one write when you let go'); await r.drag(at(0.98), 26); await r.idle(8);
  await r.drag(at(0.04), 30); await r.idle(16);
  await r.move(p.locator('button:has-text("Animate morph") >> visible=true').first(), 12); r.mark('Animate morph', 'Keys on the Morph — it plays in the comp'); await r.click(); await r.idle(20);
  await r.move(apply, 14); r.mark('Apply', 'One null drives every item — one Ctrl+Z'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  const t = p.locator('.toast >> visible=true').first();
  await r.save({ hero: r.rel(await stage.boundingBox()), toast: (await t.count()) ? (await t.textContent()).trim() : null });
};
