/**
 * Design › Backgrounds: the composer's live stage plays each motion and style as it is picked, the palette cards play
 * their own motion under the pointer, the sticky bar's Apply writes it and the panel's own toast answers.
 */
module.exports = async (b, R, id) => {
  const p = await R.openPanel(b, { panel: 'design', fixture: 'layout', height: 900 });
  const stage = p.locator('canvas.bgc-canvas >> visible=true').first();
  const cell = (n) => p.locator(`button.ccx-cell[title^="${n} — "] >> visible=true`);
  const card = (n) => p.locator(`button.pc[title^="${n} — "] >> visible=true`).first();
  const add = p.locator('.st-actbar button.btn.primary >> visible=true').first(); // 1.27: the sticky bar's Apply ("Apply (<palette>)")
  const top = await stage.boundingBox();
  const vh = 900;
  const region = { x: top.x - 8, y: top.y - 8, width: 394, height: vh - (top.y - 8) - 4 };
  const r = new R.Rec(p, id, region);
  await r.intro(stage);
  for (const [n, k, hint] of [['Orbit', 0, 'Each colour point circles its place'], ['Swirl', 0, 'The whole gradient turns']]) {
    await r.move(cell(n).nth(k), 12); r.mark(n, hint); await r.click(); await r.move(stage, 10); await r.idle(30);
  }
  await r.move(cell('Mesh').first(), 12); r.mark('Mesh', 'Four colours blended'); await r.click(); await r.move(stage, 10); await r.idle(30);
  await r.move(cell('Cycle').first(), 12); r.mark('Cycle', 'The colours step through the palette'); await r.click(); await r.move(stage, 10); await r.idle(30);
  // down to the palettes: each card plays its own look under the pointer
  const y0 = await p.evaluate(() => document.querySelector('.content').scrollTop);
  const pcTop = (await card('Northern Lights').boundingBox()).y;
  const dy = pcTop - (top.y + 40);
  const k = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  r.hide();
  for (let i = 1; i <= 18; i++) { await p.evaluate((d) => { document.querySelector('.content').scrollTop += d; }, dy * (k(i / 18) - k((i - 1) / 18))); await r.frame(); }
  for (const [n, hint] of [['Northern Lights', 'A complete look — style + motion'], ['Tokyo Night', null]]) {
    await r.move(card(n), 14); if (hint) r.mark('Palettes', hint); await r.idle(34);
  }
  await r.click(); await r.idle(10);
  await r.move(add, 14); r.mark('Apply', 'Gradient, motion and grain — one layer'); await r.click(); await r.idle(40);
  // back up to the stage for the end scene
  const now = await p.evaluate(() => document.querySelector('.content').scrollTop);
  const back = y0 - now;
  for (let i = 1; i <= 16; i++) { await p.evaluate((d) => { document.querySelector('.content').scrollTop += d; }, back * (k(i / 16) - k((i - 1) / 16))); await r.frame(); }
  await r.finish(Math.max(r.f + 80, 330), stage);
  const t = p.locator('.toast >> visible=true').first();
  await r.save({ hero: r.rel(await stage.boundingBox()), toast: (await t.count()) ? (await t.textContent()).trim() : null });
};
