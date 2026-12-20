/** Entry (Animate › Entry, four layers): six moves, seven orders, In / Out / In+Out — the page's own stage plays each. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b);
  await R.select(p, ['Title', 'Subtitle', 'Logo', 'Light Sweep'], { keys: false });
  await R.go(p, 'Entry');
  const stage = p.locator('canvas.en-canvas >> visible=true').first();
  const cell = (t) => p.locator(`button.ccx-cell[title^="${t}"] >> visible=true`).first();
  const life = (t) => p.locator(`button.en-life-b[title^="${t}"] >> visible=true`).first();
  const region = await R.union([stage, cell('Slide'), cell('Linear')], 8);
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  const step = async (loc, label, hint, wait = 14) => { await r.move(loc, 10); r.mark(label, hint); await r.click(); await r.idle(wait); };
  await step(cell('Slide'), 'Slide', 'Six moves: Slide · Rise · Fade · Pop · Zoom · Spin');
  await step(cell('Pop'), 'Pop', 'Each layer on its own timing, one after the other');
  await step(cell('Spin'), 'Spin', 'Every move plays on the stage before it is applied');
  await step(cell('Centre out'), 'Centre out', 'Seven orders: picked, reverse, by screen, centre out, edges in, random');
  await step(cell('Edges in'), 'Edges in', 'The order follows where the layers sit on screen');
  await step(life('In + Out'), 'In + Out', 'Comes in, holds and goes out — on the same cascade', 20);
  await r.finish(312, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
