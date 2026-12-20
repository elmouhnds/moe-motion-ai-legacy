/**
 * MoGraph › Clone (one card selected): drag the count grid (5 × 4 → 8 × 5), pick a spacing, a layout, then Clone —
 * the panel's own toast answers. The viewport ends under the action bar so the toast is in the recording.
 */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout' });
  await R.select(p, ['Card 5'], { keys: false });
  await p.locator('button[title="Copies of the selected layer"] >> visible=true').first().click(); await p.clock.runFor(900);
  const stage = p.locator('canvas.mg-stage-cv >> visible=true').first();
  const run = p.locator('button[title^="Clone — one Ctrl+Z"] >> visible=true').first();
  const bb = await run.boundingBox();
  await p.setViewportSize({ width: 420, height: Math.round(bb.y + bb.height + 40 + 134 + 12) });
  await p.clock.runFor(300);
  const top = await p.locator('.mg-stage >> visible=true').first().boundingBox();
  const r = new R.Rec(p, id, { x: top.x - 8, y: top.y - 8, width: 394, height: bb.y + bb.height + 40 + 60 - (top.y - 8) });
  await r.intro(stage);
  const cv = await p.locator('canvas.mg-cv.cell >> visible=true').first().boundingBox();
  const cell = (c, rw) => ({ x: cv.x + (c - 0.5) * (cv.width / 10), y: cv.y + (rw - 0.5) * (cv.height / 6) });
  await r.move(cell(5, 4), 14); r.mark('Drag the count', 'Columns × rows, live — 8 × 5 = 40 clones');
  await r.drag(cell(8, 5), 30); await r.idle(20);
  const chip = (t) => p.locator(`button[title="${t}"] >> visible=true`).first();
  await r.move(chip('Honeycomb'), 14); r.mark('Honeycomb', 'Every other row shifts half a step'); await r.click(); await r.idle(24);
  await r.move(chip('Brick'), 10); r.mark('Brick', 'Rows offset like a wall'); await r.click(); await r.idle(24);
  await r.move(run, 16); r.mark('Clone', 'One layer becomes a grid — one null, one Ctrl+Z'); await r.click(); await r.idle(40);
  await r.finish(330, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
