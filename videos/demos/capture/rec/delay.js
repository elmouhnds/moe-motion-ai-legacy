/** Delay block (Animate › Motion, several layers): the leader moves, the rest follow — the block's own simulation. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b);
  await R.select(p, ['Title', 'Subtitle', 'Logo'], { keys: false });
  const blk = p.locator('section.mb-delay >> visible=true').first();
  const bb = await blk.boundingBox();
  const r = new R.Rec(p, id, { x: bb.x - 8, y: bb.y - 8, width: bb.width + 16, height: bb.height + 16 });
  const stage = blk.locator('canvas.mb-stage').first();
  const btn = (t) => blk.locator(`button[title^="${t}"]`).first();
  await r.intro(stage);
  await r.move(btn('Even'), 12); r.mark('Even', 'Follows at an even speed'); await r.click(); await r.move(stage, 12); await r.idle(14);
  await r.move(btn('Blend'), 12); r.mark('Blend', 'Quick at first, then settles slowly'); await r.click(); await r.move(stage, 12); await r.idle(14);
  await r.move(btn('Spring'), 12); r.mark('Spring', 'Overshoots and settles'); await r.click(); await r.move(stage, 12); await r.idle(10);
  // 1.24.6: every number is a keyframe slider — a big number, a line, After Effects' diamond as the handle
  const knob = blk.locator('[data-scrub="ccx-n-mb-d-frames"]').first();
  await r.move(knob, 10); r.mark('Drag the slider', 'Delay in frames — live on the stage');
  const kb = await knob.boundingBox();
  await r.drag({ x: kb.x + kb.width / 2 + 50, y: kb.y + kb.height / 2 }, 18);
  await r.finish(300, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
