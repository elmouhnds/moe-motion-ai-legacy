/** Wiggle block (Animate › Motion, a layer without selected keys): the wiggles on the block's own stage, then a dial. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b);
  await R.select(p, ['Title'], { keys: false });
  const blk = p.locator('section.mb-wiggle >> visible=true').first();
  const bb = await blk.boundingBox();
  const r = new R.Rec(p, id, { x: bb.x - 8, y: bb.y - 8, width: bb.width + 16, height: bb.height + 16 });
  const stage = blk.locator('canvas.mb-stage').first();
  const btn = (t) => blk.locator(`button[title="${t}"]`).first();
  await r.intro(stage);
  const steps = [['X only', 'X only', 'Side to side; Y keeps its value'], ['Along an angle', 'Along an angle', 'A shake on a rail'], ['Rotation', 'Rotation', 'A nervous tilt'],
    ['Flicker', 'Flicker', 'A light that cannot settle'], ['Position', 'Position', 'The classic wiggle(freq, amount)']];
  for (const [t, label, hint] of steps) { await r.move(btn(t), 10); r.mark(label, hint); await r.click(); await r.idle(6); }
  // 1.24.6: every number is a keyframe slider — a big number, a line, After Effects' diamond as the handle
  const knob = blk.locator('[data-scrub="ccx-n-mb-w-amp"]').first();
  await r.move(knob, 10);
  r.mark('Drag the slider', 'Amount, live on the stage — one write when you let go');
  const kb = await knob.boundingBox();
  await r.drag({ x: kb.x + kb.width / 2 + 70, y: kb.y + kb.height / 2 }, 22);
  await r.finish(300, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
