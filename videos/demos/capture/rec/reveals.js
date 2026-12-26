/**
 * Animate › Reveals (1.27; the Presets tab of 1.20 — its In and Out moves are in Entry now): rest on a tile and it plays
 * the reveal — MOE's bundled render of the tool's own plan (not an After Effects render). Organic edges, then the
 * Shapes and Wipe sets; click Ink Bleed (its settings and Tool Card), Reveal.
 */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 900;
  const p = await D.open(b, R, { panel: 'animate', tab: 'Reveals', height: vh, select: ['Logo'] });
  const tile = (n) => p.locator(`button.st-tile[title^="${n} ·"] >> visible=true`).first();
  const anyTile = (i) => p.locator('button.st-tile >> visible=true').nth(i);
  const chip = (n) => p.locator(`button:text-is("${n}") >> visible=true`).first();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, vh));
  const h = r.rel(await R.union(['Organic Sweep', 'Ink Bleed', 'Smoke Rise'].map(tile), 6));
  await r.intro(tile('Organic Sweep'));
  for (const [n, label, hint] of [['Ink Bleed', 'Rest on a tile', 'It plays the reveal it writes'], ['Smoke Rise', 'Smoke Rise', 'Organic edges, rendered'], ['Electric Edge', 'Electric Edge', 'A glowing band on the edge']]) {
    await r.move(tile(n), 14); r.mark(label, hint); await r.idle(34);
  }
  await r.move(chip('Shapes'), 14); r.mark('Shapes', 'Iris, blinds, split'); await r.click(); await r.idle(8);
  await r.move(anyTile(1), 12); await r.idle(34);
  await r.move(chip('Wipe'), 14); r.mark('Wipe', 'A straight wipe, from any side'); await r.click(); await r.idle(8);
  await r.move(anyTile(0), 12); await r.idle(34);
  await r.move(chip('Organic'), 14); await r.click(); await r.idle(10);
  const rest = await r.center(tile('Ink Bleed')); // after a run the tiles change their titles (the selection changed)
  // a click opens its settings under the row: what it will do before it runs; the sticky bar is the one Apply
  await r.move(tile('Ink Bleed'), 12); r.mark('Click: settings', 'It says what it will write first'); await r.click(); await r.idle(54);
  await r.move(p.locator('button.btn.primary[title$="(Ink Bleed)"] >> visible=true').first(), 16);
  r.mark("Apply", "One step on the selected layer"); await r.click(); await r.idle(70);
  await r.finish(Math.max(r.f + 80, 330), rest);
  await r.save({ hero: h });
};
