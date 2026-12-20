/** Typewriter (Animate › Text › Tools): the text types itself, with a cursor and a person's rhythm. */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { fixture: 'studio' });
  await R.select(p, ['Headline EN'], { keys: false });
  await R.go(p, 'Text', 'Tools');
  await p.locator('button.tx-tool[title^="Typewriter"] >> visible=true').first().click(); await p.clock.runFor(500);
  const stage = p.locator('canvas.tw-canvas >> visible=true').first();
  const cell = (t) => p.locator(`button.ccx-cell[title^="${t}"] >> visible=true`).first();
  const region = await R.union([stage, p.locator('button.ccx-cell[title="Ease"] >> visible=true').first()], 8);
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  await r.move(cell('Cursor _'), 12); r.mark('Cursor', 'Bar, underscore, block, prompt — or none'); await r.click(); await r.move(stage, 12); await r.idle(26);
  const rhythm = p.locator('[title^="0 = even"] >> visible=true').first();
  await r.move(rhythm, 12); r.mark('Rhythm', 'Pauses after spaces and . , ! ? — a person typing');
  const kb = await rhythm.boundingBox(); await r.drag({ x: kb.x + kb.width / 2, y: kb.y + kb.height / 2 - 40 }, 16);
  await r.move(p.locator('button[title^="After the Hold it is deleted"] >> visible=true').first(), 12); r.mark('Delete after', 'Holds, then deletes itself letter by letter'); await r.click();
  await r.move(stage, 14); await r.idle(20);
  await r.finish(300, stage);
  await r.save({ hero: r.rel(await stage.boundingBox()) });
};
