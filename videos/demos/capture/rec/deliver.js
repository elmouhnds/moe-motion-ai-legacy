/**
 * Design › Deliver (nine cards + logo + texts in a 16:9 comp): every format at once — the board shows each new size
 * re-stacked from the layers' measured boxes; Create makes the comps (the originals are untouched).
 */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 980;
  const p = await D.open(b, R, { tab: 'Deliver', page: 'Deliver', height: vh, select: ['Logo'] });
  const chip = (t) => p.locator(`button:text-is("${t}") >> visible=true`).first();
  const create = p.locator('button:has-text("Create ") >> visible=true').last();
  const board = p.locator('button:text-is("Board") >> visible=true').first();
  const top = await board.boundingBox();
  const r = new R.Rec(p, id, D.region({ x: 29, y: top.y }, vh));
  const hero = r.rel(await R.union([chip('9:16'), p.locator('text="4:5" >> visible=true').last(), p.locator('text="Source · 16:9" >> visible=true').first()], 6));
  await r.intro(chip('9:16'));
  await r.move(chip('2:3'), 14); r.mark('Formats', 'Pick every size you deliver'); await r.click(); await r.idle(36);
  await r.move(chip('2:3'), 6); await r.click(); await r.idle(20);
  const card = (t) => p.locator(`text="${t}" >> visible=true`).last();
  await r.move(card('9:16'), 14); r.mark('Smart', 'Background covers, the logo keeps its corner, content re-stacks'); await r.idle(40);
  await r.move(card('4:5'), 14); await r.idle(30);
  await r.move(create, 16); r.mark('Create', 'New comps — the original is untouched, each result measured'); await r.click(); await r.idle(60);
  await r.finish(Math.max(r.f + 80, 330));
  await r.save({ hero: { x: 2, y: hero.y, w: 380, h: hero.h } }); // the whole board, both columns
};
