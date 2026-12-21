/**
 * Shared by the Look library clips (Zoom, Cursor, Analyze / Grade): hover tiles (each plays its preview), then ▶ one or
 * more — the panel's toast answers each. Region from under the title row to the viewport's bottom.
 */
module.exports = ({ tab, vh, select, chip, hover, apply, hero, closeTune }) => async (b, R, id) => {
  const D = require('./designpage');
  const p = await D.open(b, R, { panel: 'look', tab, height: vh, select });
  if (chip) { await p.locator(`button.chip-btn:text-is("${chip}") >> visible=true`).first().click(); await p.clock.runFor(800); }
  const tile = (n) => p.locator(`button.st-tile[title^="${n} ·"] >> visible=true`).first();
  const play = (n) => p.locator(`button.st-play[title="Apply ${n} now"] >> visible=true`).first();
  const r = new R.Rec(p, id, D.region({ x: 29, y: 72 }, vh));
  const h = r.rel(await R.union(hero.map(tile), 6));
  const rest = await r.center(tile(hero[0])); // after a run the new layer takes the selection and the tiles change their titles
  await r.intro(tile(hover[0][0]));
  for (const [n, label, hint] of hover) { await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.idle(36); }
  for (const [n, label, hint] of apply) { await r.move(play(n), 12); r.mark(label, hint); await r.click(); await r.idle(84); }
  if (closeTune) { // the Tune After strip pushes the tiles down; Done (the result stays) brings them back under the hero crop
    const x = p.locator('button.tn-x >> visible=true').first();
    if (await x.count()) { await r.move(x, 12); await r.click(); await r.idle(30); }
  }
  await r.finish(Math.max(r.f + 80, 330), rest);
  await r.save({ hero: h });
};
