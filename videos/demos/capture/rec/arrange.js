/**
 * MoGraph › Arrange (nine cards selected): the instrument's stage plays each layout, Alt-click morphs between two,
 * Build Grid writes it and the panel's own toast answers. The viewport ends just under the action bar so the toast
 * (fixed to the panel's bottom) is inside the recording.
 */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const lay = (n) => p.locator(`button[title^="${n} — Alt-click"] >> visible=true`).first();
  const build = p.locator('button[title^="Build Grid"] >> visible=true').first();
  // Spiral first: no settings rows, so the panel stays short (the stage is the hero)
  await lay('Spiral').click(); await p.clock.runFor(900);
  const bb = await build.boundingBox();
  await p.setViewportSize({ width: 420, height: Math.round(bb.y + bb.height + 40 + 134 + 12) });
  await p.clock.runFor(300);
  const top = await p.locator('.mg-stage >> visible=true').first().boundingBox();
  const region = { x: top.x - 8, y: top.y - 8, width: 394, height: bb.y + bb.height + 40 + 60 - (top.y - 8) };
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  for (const [n, hint] of [['Sunflower', 'The golden angle, evenly spread'], ['Globe', 'On a sphere, in 3D']]) {
    await r.move(lay(n), 12); r.mark(n, hint); await r.click(); await r.idle(24);
  }
  await r.move(lay('Spiral'), 12); r.mark('Alt · morph', 'Alt-click a second layout: the items morph between them', 'Alt'); await r.click(['Alt']); await r.idle(26);
  // the stage's Morph slider (the grid null's Morph): drag it to Spiral, then back to Globe
  const mb = await p.locator('.mg-morph >> visible=true').first().boundingBox();
  const at = (u) => ({ x: mb.x + mb.width * u, y: mb.y + mb.height / 2 });
  await r.move(at(0.5), 12); r.mark('Drag the morph', 'Live on the stage — one write when you let go'); await r.drag(at(0.95), 26); await r.idle(8);
  await r.drag(at(0.06), 30); await r.idle(16);
  await r.move(build, 14); r.mark('Build Grid', 'One null drives every item — one Ctrl+Z'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  const t = p.locator('.toast >> visible=true').first();
  await r.save({ hero: r.rel(await stage.boundingBox()), toast: (await t.count()) ? (await t.textContent()).trim() : null });
};
