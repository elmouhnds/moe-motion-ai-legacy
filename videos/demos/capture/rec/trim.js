/** Trim Paths block (Animate › Motion, a shape layer): the draw-on moves on the block's own stage. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { fixture: 'studio' });
  await R.select(p, ['Badge'], { keys: false });
  const blk = p.locator('section.mb-trim >> visible=true').first();
  const bb = await blk.boundingBox();
  const r = new R.Rec(p, id, { x: bb.x - 8, y: bb.y - 8, width: bb.width + 16, height: bb.height + 16 });
  const stage = blk.locator('canvas.mb-stage').first();
  const tile = (t) => blk.locator(`[title^="${t} —"]`).first();
  await r.intro(stage);
  // a tile plays on the stage while the pointer rests on it; a click picks it
  const steps = [['Erase', 'Erase', 'The stroke leaves'], ['Travel', 'Travel', 'A segment runs along the path'], ['Draw + erase', 'Draw + erase', 'In and out in one move'],
    ['From centre', 'From centre', 'Grows both ways from the middle'], ['Ping-pong', 'Ping-pong', 'There and back'], ['Loop', 'Loop', 'Round and round, forever']];
  for (const [t, label, hint] of steps) { await r.move(tile(t), 9); r.mark(label, hint); await r.idle(12); }
  await r.click(); await r.idle(4);
  await r.move(blk.locator('button[title^="The same move from the other end"]').first(), 10);
  r.mark('Other end', 'The same move from the other end of the path'); await r.click(); await r.idle(8);
  await r.finish(300, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
