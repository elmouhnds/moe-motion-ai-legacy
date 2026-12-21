/** Look › Styles: the stage plays each style on a card; drag the card for Amount; Add Style writes one named effect. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 640;
  const p = await D.open(b, R, { panel: 'look', tab: 'Styles', height: vh, select: ['Card 5'] });
  const stage = p.locator('canvas.lk-cv >> visible=true').first();
  const cell = (n) => p.locator(`button.ccx-cell[title^="${n} — "] >> visible=true`).first();
  const add = p.locator('button.cc-apply >> visible=true').last();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, vh)); // from under the title row: Tune After appears there
  await r.intro(stage);
  for (const [n, hint] of [['Deep Shadow', 'A long, very soft shadow'], ['Glow', 'A soft halo around the bright parts'], ['Light Sweep', 'A highlight that crosses the layer'], ['Soft Shadow', 'A soft, lifted shadow']]) {
    await r.move(cell(n), 12); r.mark(n, hint); await r.click(); await r.move(stage, 10); await r.idle(30);
  }
  const sb = await stage.boundingBox();
  const at = (dy) => ({ x: sb.x + sb.width * 0.5, y: sb.y + sb.height * 0.5 + dy });
  await r.move(at(0), 8); r.mark('Drag the card', 'Up for bigger and softer — live, one write at the end'); await r.drag(at(-55), 26); await r.idle(20);
  await r.move(add, 16); r.mark('Add Style', 'One named effect — MOE Style • Soft Shadow'); await r.click(); await r.idle(70);
  await r.finish(Math.max(r.f + 80, 330), stage);
  await r.save({ hero: r.rel(await p.locator('.en-stage >> visible=true').first().boundingBox()) });
};
