/**
 * MoGraph › Clone (one card selected): drag the count grid (5 × 4 → 8 × 5), pick a spacing, a layout, then the dock's Apply —
 * the panel's own toast answers. The viewport ends under the action bar so the toast is in the recording.
 */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  await R.select(p, ['Card 5'], { keys: false });
  await p.locator('button[title="Copies of the selected layer"] >> visible=true').first().click(); await p.clock.runFor(900);
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const run = p.locator('button.cc-apply >> visible=true').first(); // 1.27: the dock's one Apply ("Apply — one Ctrl+Z")
  const r = await require('./libtiles').dockFrame(p, R, id, p.locator('.mg-stage >> visible=true').first(), { room: 90 });
  await r.intro(stage);
  const cv = await p.locator('canvas.mg-cv.cell >> visible=true').first().boundingBox();
  const cell = (c, rw) => ({ x: cv.x + (c - 0.5) * (cv.width / 10), y: cv.y + (rw - 0.5) * (cv.height / 6) });
  await r.move(cell(5, 4), 14); r.mark('Drag the count', 'Columns × rows, live — 8 × 5 = 40 clones');
  await r.drag(cell(8, 5), 30); await r.idle(20);
  const chip = (t) => p.locator(`button[title="${t}"] >> visible=true`).first();
  await r.move(chip('Honeycomb'), 14); r.mark('Honeycomb', 'Every other row shifts half a step'); await r.click(); await r.idle(24);
  await r.move(chip('Brick'), 10); r.mark('Brick', 'Rows offset like a wall'); await r.click(); await r.idle(24);
  await r.move(run, 16); r.mark('Apply', 'One layer becomes a grid, driven by one null'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
