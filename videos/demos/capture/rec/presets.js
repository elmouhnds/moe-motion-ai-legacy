/**
 * Animate › Presets: rest on a tile and it plays the preset's move — MOE's bundled render of the tool's own plan (not an
 * After Effects render). Hover the In tiles, scroll to the organic reveals, click Ink Bleed (its card), Reveal.
 * The page scrolls so the reveal row ends where the first row began: the hero crop shows tiles at the start and the end.
 */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 900;
  const p = await D.open(b, R, { panel: 'animate', tab: 'Presets', height: vh, select: ['Logo'] });
  const tile = (n) => p.locator(`button.st-tile[title^="${n} ·"] >> visible=true`).first();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, vh));
  const h = r.rel(await R.union(['Slide In ←', 'Slide In →', 'Slide In ↓'].map(tile), 6));
  await r.intro(tile('Slide In ←'));
  for (const [n, label, hint] of [['Pop In', 'Rest on a tile', 'It plays the move it writes'], ['Cascade In', 'Cascade In', 'One layer after another']]) {
    await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.idle(34);
  }
  r.hide();
  const dy = (await tile('Organic Sweep').boundingBox()).y - (await tile('Slide In ←').boundingBox()).y;
  r.mark('Reveals', 'Wipes, mattes and organic edges');
  await D.scroll(p, r, dy, 32);
  await r.idle(6);
  for (const [n, label, hint] of [['Smoke Rise', 'Smoke Rise', 'Organic reveals, rendered'], ['Ink Bleed', 'Ink Bleed', 'A noise edge that spreads']]) {
    await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.idle(30);
  }
  const rest = await r.center(tile('Ink Bleed')); // after a run the tiles change their titles (the selection changed)
  // a click opens its settings under the row: what it will do before it runs; the sticky bar is the one Apply
  await r.move(tile('Ink Bleed'), 10); r.mark('Click: settings', 'It says what it will write first'); await r.click(); await r.idle(54);
  await r.move(p.locator('button.btn.primary[title="Reveal (Ink Bleed)"] >> visible=true').first(), 16);
  r.mark('Reveal', 'One step on the selected layer'); await r.click(); await r.idle(70);
  await r.finish(Math.max(r.f + 80, 330), rest);
  await r.save({ hero: h });
};
