/** Number Counter (Animate › Text › Numbers): signs, Arabic digits, short and time styles on the page's own stage. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { fixture: 'studio' });
  await R.select(p, ['Headline EN'], { keys: false });
  await R.go(p, 'Text', 'Numbers');
  const stage = p.locator('canvas.cn-canvas >> visible=true').first();
  const cell = (t) => p.locator(`button.ccx-cell[title^="${t}"] >> visible=true`).first();
  const region = await R.union([stage, cell('Percent'), cell('Hours')], 8);
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  const step = async (loc, label, hint, wait = 16) => { await r.move(loc, 11); r.mark(label, hint); await r.click(); await r.idle(wait); };
  await step(cell('Minutes'), 'Minutes', '2:05 — a timer from the same counter');
  await step(cell('Number'), 'Number', '50,000 with separators');
  await step(cell('Riyal'), 'Saudi riyal', 'The new sign, left of the value with a space');
  await step(p.locator('button.en-life-b[title^="Arabic digits"] >> visible=true').first(), 'Arabic digits', '١٢٣ with the Arabic separators');
  await step(cell('Dirham'), 'UAE dirham', 'The new sign too');
  await step(cell('Short'), 'Short', '48K — ألف in Arabic digits');
  await r.finish(330, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
