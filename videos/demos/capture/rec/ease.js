/** Ease curves (Animate › Motion Control, keys selected): presets on the real graph, a drag on the curve, Copy ease. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b);
  await R.select(p, ['Title'], { keys: true });
  const graph = p.locator('canvas.kit-graph >> visible=true').first();
  const chip = (t) => p.locator(`button.kit-chip[title^="${t} —"] >> visible=true`).first();
  const copy = p.locator('button.kit-ec:has-text("Copy ease") >> visible=true').first();
  // warm-up: the first run adds the panel's result strip above, which moves everything down — settle the layout first
  for (const t of ['Out Cubic', 'Linear']) { await chip(t).click(); await p.clock.runFor(1500); }
  await p.clock.runFor(6000);
  const region = await R.union([p.locator('button.kit-src >> visible=true').first(), graph, p.locator('canvas.kit-graph >> visible=true').nth(1), chip('Glide'), copy], 10);
  const r = new R.Rec(p, id, region);
  await r.intro(graph);
  const step = async (loc, label, hint, wait = 18) => { await r.move(loc, 11); r.mark(label, hint); await r.click(); await r.idle(wait); };
  await step(chip('Out Expo'), 'Out Expo', 'Fast start, long settle — written as After Effects key ease');
  await step(chip('In-Out Expo'), 'In-Out Expo', 'Slow, fast, slow — on every selected segment');
  await step(chip('Snap'), 'Snap', 'A hard push in the middle');
  const gb = await graph.boundingBox();
  await r.move({ x: gb.x + gb.width * 0.82, y: gb.y + gb.height * 0.35 }, 12);
  r.mark('Drag the curve', 'Right = the end handle · Shift fine · Ctrl snap');
  await r.drag({ x: gb.x + gb.width * 0.55, y: gb.y + gb.height * 0.2 }, 24);
  await r.idle(14);
  await step(copy, 'Copy ease', 'Every segment — paste it on any other keys');
  await r.finish(330, graph);
  await r.save({ hero: r.rel(await graph.boundingBox()) });
};
