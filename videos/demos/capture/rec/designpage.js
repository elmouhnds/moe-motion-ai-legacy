/** Shared by the MOE Design and MOE Look clips: open a page of a plugin (a tab, then a page it links to) at a given height. */
async function open(b, R, { tab, page, height = 1000, select, keys = false, panel = 'design', names = false }) {
  const p = await R.openPanel(b, { panel, fixture: 'layout', height, names });
  if (select) await R.select(p, select, { keys });
  if (tab) { await p.locator(`button.cc-tab[title="${tab}"] >> visible=true`).first().click(); await p.clock.runFor(900); }
  if (page) {
    await p.locator(`button:has-text("${page}") >> visible=true`).last().click(); await p.clock.runFor(1500);
  }
  // a page keeps the scroll of the tab its link was on, and a tab opens scrolled to its hero: start at the top, as a
  // run's re-render would put it there anyway
  await p.evaluate(() => { document.querySelector('.content').scrollTop = 0; }); await p.clock.runFor(300);
  return p;
}
/** The region: from an element's top to the viewport's bottom (the sticky bar and the toast are inside). */
function region(top, vh) { return { x: top.x - 8, y: top.y - 8, width: 394, height: vh - (top.y - 8) - 4 }; }
/** The page content scrolls smoothly by dy in n frames (eased), recorded. */
async function scroll(p, r, dy, n = 16) {
  const k = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  for (let i = 1; i <= n; i++) { await p.evaluate((d) => { document.querySelector('.content').scrollTop += d; }, dy * (k(i / n) - k((i - 1) / n))); await r.frame(); }
}
module.exports = { open, region, scroll };
