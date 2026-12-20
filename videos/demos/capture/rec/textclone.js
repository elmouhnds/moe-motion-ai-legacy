/** MoGraph › More › Library, the Headline text selected: Text Cloner / Letters Rise play, ▶ splits it into words. */
const L = require('./libtiles');
module.exports = async (b, R, id) => {
  const p = await L.library(b, R, { select: ['Headline'], before: async (q) => q.evaluate(() => {
    // a static title: the Text Cloner refuses a layer whose Transform is keyed (it would split a moving text)
    const c = app.project.activeItem; for (let i = 1; i <= c.numLayers; i++) if (c.layer(i).name === 'Headline') {
      const P = c.layer(i).property('ADBE Transform Group').property('ADBE Position'); while (P.numKeys) P.removeKey(1); P.setValue([960, 540]);
    }
  }) });
  const tile = L.tileOf(p), play = L.playOf(p);
  // room to scroll under the panel (below the recorded region): the split adds the new grid's controls above the tiles
  await p.addStyleTag({ content: '.content::after{content:"";display:block;height:900px}' });
  const r = await L.frame(p, R, id, tile('Clone on Points'));
  await r.intro(tile('Text Cloner'));
  await r.move(tile('Letters Rise'), 14); r.mark('Text Cloner', 'One text becomes a grid of words or letters'); await r.idle(34);
  await r.move(tile('Text Cloner'), 12); await r.idle(30);
  const hero = r.rel(await tile('Text Cloner').boundingBox()), y0 = hero.y;
  await r.move(play('Text Cloner'), 10); r.mark('▶ Split', 'Each word is its own layer, in a new MOE Grid — Arabic by words'); await r.click(); await r.idle(30);
  // the new grid's controls open above the tiles (the real panel): scroll back down with the wheel, as a hand would
  await L.scrollBack(p, r, tile('Text Cloner'), y0);
  await r.idle(30);
  await r.finish(330, tile('Text Cloner'));
  await r.save({ hero });
};
