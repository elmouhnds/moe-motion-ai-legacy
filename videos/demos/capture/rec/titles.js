/** Titles (Animate › Text › Animate › Titles · In + Out): a whole title, In · Hold · Out, on the page's own stage. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { fixture: 'studio' });
  await R.select(p, ['Headline EN'], { keys: false });
  await R.go(p, 'Text', 'Animate');
  await p.locator('button.tx-kind:has-text("Titles") >> visible=true').first().click(); await p.clock.runFor(600);
  const stage = p.locator('canvas.tt-canvas.big >> visible=true').first();
  const tile = (t) => p.locator(`button.cc-item[title^="${t}"] >> visible=true`).first();
  const region = await R.union([p.locator('button.tx-kind >> visible=true').first(), tile('Depth Burst'), tile('Lead In')], 8);
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  const step = async (t, label, hint, wait = 22) => { await r.move(tile(t), 12); r.mark(label, hint); await r.click(); await r.move(stage, 14); await r.idle(wait); };
  await step('Zoom Words', 'Zoom Words', 'In · Hold · Out — by words, so Arabic stays joined');
  await step('Wave Rise', 'Wave Rise', 'Each title is one Range Selector per move');
  await step('Depth Burst', 'Depth Burst', 'Click to pick · double-click to apply');
  await r.finish(300, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
