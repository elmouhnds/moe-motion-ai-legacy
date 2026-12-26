/** Design › Product UI: each piece plays the way it is used under the pointer; ▶ builds it in its own comp. */
module.exports = async (b, R, id) => {
  const D = require('./designpage');
  const vh = 860;
  const p = await D.open(b, R, { tab: 'Templates', page: 'Product UI', height: vh });
  const tile = (n) => p.locator(`button.st-tile[title^="${n} ·"] >> visible=true`).first();
  const play = (n) => p.locator(`button.st-play[title="Apply ${n} now"] >> visible=true`).first();
  const top = await p.locator('button:has-text("Library") >> visible=true').first().boundingBox();
  const r = new R.Rec(p, id, D.region({ x: 29, y: top.y }, vh));
  const hero = r.rel(await tile('Button Click').boundingBox());
  await r.intro(tile('Button Click'));
  for (const [n, label, hint] of [['Toggle Switch', 'Toggle', 'Each piece moves the way it is used'], ['Notification', 'Notification', null], ['Stat Card', 'Stat Card', 'Real text and shape layers']]) {
    await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.idle(40);
  }
  await r.move(tile('Button Click'), 14); r.mark('Button Click', 'The press happens on the button itself'); await r.idle(40);
  await r.move(play('Button Click'), 10); r.mark('▶ Build', 'Built in its own comp, placed at the playhead'); await r.click(); await r.idle(60);
  await r.finish(Math.max(r.f + 80, 330), tile('Button Click'));
  await r.save({ hero });
};
