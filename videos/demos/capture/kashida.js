/**
 * Captures the REAL panel (browser preview, mock After Effects host) on Text › Tools › Kashida, one still per
 * "where in the word" option. Needs `node tools/dev-server.js` running in the repo (http://localhost:5173/).
 * The AI button is hidden for marketing (owner). Run: node capture/kashida.js
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'panel', 'kashida');
const BASE = process.env.MOE_PREVIEW || 'http://localhost:5173';
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 1000 }, deviceScaleFactor: 3 });
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.clock.install(); // the panel's own timers run on a fake clock: every still is deterministic
  await p.goto(`${BASE}/?layout=control&mode=panel&panel=animate&w=380`);
  await p.addStyleTag({ content: '.assistant,.as-fab,.dev-banner{display:none!important} .frame{top:0!important;bottom:0!important;border:0!important}' });
  await p.clock.runFor(3000);
  await p.locator('button[title^="Text"], button[aria-label^="Text"] >> visible=true').first().click(); await p.clock.runFor(800);
  await p.locator('text=Tools >> visible=true').first().click(); await p.clock.runFor(600);
  await p.locator('text=Kashida >> visible=true').first().click(); await p.clock.runFor(600);
  const v = (s) => p.locator(`${s} >> visible=true`).first().boundingBox();
  const top = await v('button:has-text("Typewriter")'), bot = await v('text=Duration'), fr = await p.locator('.frame').boundingBox();
  const crop = { x: top.x - 12, y: top.y - 6, width: fr.x + fr.width - (top.x - 12) - 2, height: bot.y + bot.height + 22 - (top.y - 6) };
  const full = { x: fr.x, y: fr.y, width: fr.width, height: 1000 };
  const fit = await v('button:has-text("Fit to Frame")');
  const tight = { x: crop.x, y: fit.y + fit.height + 2, width: crop.width, height: crop.y + crop.height - (fit.y + fit.height + 2) };
  const boxes = {};
  for (const l of ['Right', 'Middle', 'Left', 'Every join']) {
    const bb = await v(`button:has-text("${l}")`);
    boxes[l] = { x: bb.x - tight.x, y: bb.y - tight.y, w: bb.width, h: bb.height };
  }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ tight: { w: tight.width, h: tight.height }, scale: 3, buttons: boxes }, null, 2));
  const modes = [['right', 'Right'], ['middle', 'Middle'], ['left', 'Left'], ['all', 'Every join']];
  for (const [id, label] of modes) {
    await p.locator(`button:has-text("${label}") >> visible=true`).first().click();
    await p.clock.runFor(800);
    await p.screenshot({ path: path.join(OUT, `crop-${id}.png`), clip: crop });
    await p.screenshot({ path: path.join(OUT, `full-${id}.png`), clip: full });
    await p.screenshot({ path: path.join(OUT, `tight-${id}.png`), clip: tight });
  }
  console.log('crop', crop, 'full', full);
  await b.close();
})();
