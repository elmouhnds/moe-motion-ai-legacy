/**
 * 1.27: the MoGraph page is one instrument (Arrange · Clone · Effect · More on its stage) with ONE Apply in the bottom
 * dock (`.cc-apply`, "Apply — one Ctrl+Z"); Build Grid / Clone / Add Effector are that Apply on their mode. Builds the
 * grid the panel's own way (Arrange › Grid on the nine selected cards), off camera.
 */
async function buildGrid(p, R) {
  await p.locator('button[title="Lay the selected layers out"] >> visible=true').first().click(); await p.clock.runFor(600);
  await p.locator('button.cc-apply >> visible=true').first().click(); await p.clock.runFor(1500);
  await R.refresh(p);
}
/** How tall the page's content really is: the lowest bottom of its children (scrollHeight is never under the view). */
const contentHeight = (p) => p.evaluate(() => {
  const c = document.querySelector('.content'), top = c.getBoundingClientRect().top - c.scrollTop;
  let low = 0;
  for (const e of c.children) { const r = e.getBoundingClientRect(); if (r.height) low = Math.max(low, r.bottom - top); }
  return low + parseFloat(getComputedStyle(c).paddingBottom || 0);
});
/**
 * Fits the viewport to a dock page: the content (scrolled to the top) plus room for the toast, then the dock. The
 * region runs from `top` to the dock's bottom, so the toast (above the dock) and the Apply are in the recording.
 */
async function dockFrame(p, R, id, top, { room = 70, pad = 8, sh } = {}) {
  const m = await p.evaluate(() => { const c = document.querySelector('.content'); return { ch: c.clientHeight, vh: innerHeight }; });
  const vh = Math.round(m.vh - m.ch + (sh || await contentHeight(p)) + room);
  await p.setViewportSize({ width: 420, height: vh }); await p.clock.runFor(300);
  const t = await top.boundingBox();
  const dock = await p.locator('.bot-dock >> visible=true').first().boundingBox();
  return new R.Rec(p, id, { x: t.x - pad, y: t.y - pad, width: 394, height: dock.y + dock.height + 6 - (t.y - pad) });
}
/** Shared by the MoGraph library clips: open More › Library with a selection, frame the tile grid + its action bar. */
async function library(b, R, { select, keys = false, grid = false, before }) {
  const p = await R.openPanel(b, { panel: 'mograph', fixture: 'layout', height: 1800 });
  if (grid) await buildGrid(p, R);
  if (before) await before(p);
  if (select) await R.select(p, select, { keys });
  await p.locator('button[title^="Guides, cells, colours"] >> visible=true').first().click(); await p.clock.runFor(900);
  return p;
}
const tileOf = (p) => (n) => p.locator(`button.st-tile[title^="${n}"] >> visible=true`).first();
const playOf = (p) => (n) => p.locator(`button.st-play[title="Apply ${n} now"] >> visible=true`).first();
/** The region: from a tile's top to under the action bar, the viewport ending where the toast sits under the bar. */
async function frame(p, R, id, firstTile) {
  const t0 = await firstTile.boundingBox();
  const bb = await p.locator('.st-actbar >> visible=true').last().boundingBox(); // the sticky Apply bar (its button may be disabled)
  await p.setViewportSize({ width: 420, height: Math.round(bb.y + bb.height + 40 + 134 + 12) }); await p.clock.runFor(300);
  return new R.Rec(p, id, { x: t0.x - 10, y: t0.y - 10, width: 394, height: bb.y + bb.height + 40 + 60 - (t0.y - 10) });
}
/** When a run adds something above the tiles (the real panel does), the panel scrolls the tile back to where it was. */
async function scrollBack(p, r, el, y0) {
  const dy = r.rel(await el.boundingBox()).y - y0;
  if (Math.abs(dy) < 1) return;
  const by = (d) => p.evaluate((d) => { document.querySelector('.content').scrollTop += d; }, d);
  for (let i = 1; i <= 12; i++) { const k = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); await by(dy * (k(i / 12) - k((i - 1) / 12))); await r.frame(); }
  for (let k = 0; k < 6; k++) { const e = r.rel(await el.boundingBox()).y - y0; if (Math.abs(e) < 1) break; await by(e); await r.frame(); }
  const left = r.rel(await el.boundingBox()).y - y0;
  const top = await p.evaluate(() => document.querySelector('.content').scrollTop);
  // 1.27: the context header can shrink after a run (the selection's names on one line) — at the top there is
  // nothing to scroll back, the panel really moves up; only a page that could scroll and did not is an error
  if (Math.abs(left) >= 2 && !(left < 0 && top <= 0)) throw new Error(`the tile did not come back (${left.toFixed(1)} px off)`);
}

module.exports = { contentHeight, library, tileOf, playOf, frame, scrollBack, buildGrid, dockFrame };
/**
 * A library group (chip): hover each tile (it plays its own preview), then ▶ the chosen one — the panel's toast
 * answers. `tiles`: [name, caption, hint] in order; the last entry is the one applied.
 */
module.exports.chipClip = (chip, tiles, apply, opts = {}) => async (b, R, id) => {
  const L = module.exports;
  const p = await L.library(b, R, opts);
  await p.locator(`button:text-is("${chip}") >> visible=true`).first().click(); await p.clock.runFor(900);
  const tile = L.tileOf(p), play = L.playOf(p);
  await p.addStyleTag({ content: '.content::after{content:"";display:block;height:900px}' }); // room to scroll back (below the region; padding would move the sticky bar)
  const chipBox = await p.locator(`button:text-is("${chip}") >> visible=true`).first().boundingBox();
  const r = await L.frame(p, R, id, { boundingBox: async () => ({ x: 18, y: chipBox.y, width: 380, height: chipBox.height }) });
  const hero = r.rel(await tile(tiles[0][0]).boundingBox());
  await r.intro(tile(tiles[0][0]));
  for (const [n, label, hint] of tiles) { await r.move(tile(n), 14); if (label) r.mark(label, hint); await r.idle(34); }
  await r.move(play(apply[0]), 12); r.mark(apply[1], apply[2]); await r.click(); await r.idle(24);
  await L.scrollBack(p, r, tile(tiles[0][0]), hero.y);
  await r.idle(20);
  await r.finish(330, tile(tiles[0][0]));
  await r.save({ hero });
};
