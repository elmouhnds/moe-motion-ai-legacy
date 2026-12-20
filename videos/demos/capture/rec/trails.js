/** MoGraph › More › Library, the animated Headline selected: the trail tiles play under the pointer, ▶ Echo Trail. */
const L = require('./libtiles');
module.exports = async (b, R, id) => {
  const p = await L.library(b, R, { select: ['Headline'] });
  const tile = L.tileOf(p), play = L.playOf(p);
  const r = await L.frame(p, R, id, tile('Echo Trail'));
  await r.intro(tile('Echo Trail'));
  await r.move(tile('Ghost Trail'), 14); r.mark('Trails', 'Copies that follow the move, a few frames behind'); await r.idle(32);
  await r.move(tile('Spin Trail'), 12); await r.idle(32);
  await r.move(tile('Echo Trail'), 12); await r.idle(24);
  await r.move(play('Echo Trail'), 10); r.mark('▶ Echo Trail', 'The copies read the source by expression — no keys'); await r.click(); await r.idle(44);
  await r.finish(330, tile('Echo Trail'));
  await r.save({ hero: r.rel(await tile('Echo Trail').boundingBox()) });
};
