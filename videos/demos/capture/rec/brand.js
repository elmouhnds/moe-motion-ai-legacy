/** Design › Brand (nine cards selected): pick a client, its colours / type / motion show; Apply brand colours the layers by role. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 820;
  const cards = ['Card 1', 'Card 2', 'Card 3', 'Card 4', 'Card 5', 'Card 6', 'Card 7', 'Card 8', 'Card 9'];
  const p = await D.open(b, R, { tab: 'Templates', page: 'Brand', height: vh, select: cards });
  const client = (n) => p.locator(`button[title^="${n} — example client"] >> visible=true`).first();
  const top = await client('Nile Roast').boundingBox();
  const r = new R.Rec(p, id, D.region({ x: 29, y: top.y }, vh));
  const sheet = p.locator('button:has-text("Apply brand") >> visible=true').first();
  const hero = r.rel(await R.union([client('Nile Roast'), client('Sahara Atelier'), sheet], 4));
  await r.intro(client('Nile Roast'));
  for (const [n, label, hint] of [['Pulse Pay', 'Clients', 'Colours, type and motion of each client'], ['Sahara Atelier', null, null], ['Nile Roast', null, null]]) {
    await r.move(client(n), 14); if (label) r.mark(label, hint); await r.click(); await r.idle(34);
  }
  await r.move(sheet, 14); r.mark('Apply brand', 'Colours by role — contrast-checked against the background'); await r.click(); await r.idle(60);
  await r.finish(Math.max(r.f + 80, 330), client('Nile Roast'));
  await r.save({ hero });
};
