/**
 * Captures the REAL panel's Loop block (Animate › Motion, keys selected) for the Loop clip: idle, each mode picked under
 * the pointer's own hover, the Loop square lit before its double-click, the panel's toast, and the expression the tool
 * wrote on the MOCK host (read back — never assumed). Needs `node tools/dev-server.js`. Run: node capture/loop.js
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'panel', 'loop');
const BASE = process.env.MOE_PREVIEW || 'http://localhost:5173';
const MODES = [['cycle', 'Cycle'], ['pingpong', 'Ping-Pong'], ['offset', 'Offset']];

/** Only Title › Position's keys stay selected, so the loop goes on that one property. */
function scene() {
  const c = app.project.activeItem;
  for (let i = 1; i <= c.numLayers; i++) {
    const L = c.layer(i), T = L.property('ADBE Transform Group');
    L.selected = L.name === 'Title';
    for (let j = 1; j <= T.numProperties; j++) { const q = T.property(j); if (q && q._keys) { const on = L.name === 'Title' && q.name === 'Position'; q._keys.forEach((k) => { k.selected = on; }); q.selected = on; } }
  }
}
/** What the run wrote: every Transform property's expression and keys (time, value). */
function readBack() {
  const c = app.project.activeItem, out = {};
  for (let i = 1; i <= c.numLayers; i++) {
    const L = c.layer(i), T = L.property('ADBE Transform Group');
    for (let j = 1; j <= T.numProperties; j++) { const q = T.property(j); if (q && (q.expression || (q._keys && q._keys.length))) out[`${L.name}/${q.name}`] = { expr: q.expression || '', keys: (q._keys || []).map((k) => ({ t: k.t, v: k.value })) }; }
  }
  return out;
}

async function open(b) {
  const p = await b.newPage({ viewport: { width: 420, height: 1600 }, deviceScaleFactor: 3 });
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.clock.install();
  await p.goto(`${BASE}/?layout=control&mode=panel&panel=animate&w=380`);
  await p.addStyleTag({ content: '.assistant,.as-fab,.dev-banner{display:none!important}' });
  await p.clock.runFor(3000);
  await p.evaluate(scene);
  await p.locator('button[title^="Refresh"]').first().click().catch(() => {});
  await p.clock.runFor(1200);
  const hit = p.locator('button.cc-loop-hit >> visible=true').first();
  await hit.scrollIntoViewIfNeeded(); await p.clock.runFor(300);
  const seg = (l) => p.locator(`button.cc-segb:text-is("${l}") >> visible=true`).first();
  return { p, hit, seg };
}
const box = async (l) => l.boundingBox();

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  let { p, hit, seg } = await open(b);
  const PAD = 18;
  const h0 = await box(hit), s3 = await box(seg('Offset'));
  const crop = { x: h0.x - PAD, y: h0.y - PAD, width: h0.width + PAD * 2, height: s3.y + s3.height + PAD - (h0.y - PAD) };
  const rel = (bb) => ({ x: bb.x - crop.x, y: bb.y - crop.y, w: bb.width, h: bb.height });
  const buttons = { Loop: rel(h0) };
  for (const [, l] of MODES) buttons[l] = rel(await box(seg(l)));
  await p.mouse.move(5, 5); await p.clock.runFor(200);
  await p.screenshot({ path: path.join(OUT, 'grid.png'), clip: crop });
  const toasts = {}, runs = {};
  for (const [id, label] of MODES) {
    await p.close();
    ({ p, hit, seg } = await open(b));
    const before = await p.evaluate(readBack);
    if (id !== 'cycle') { // pick the mode: lit under the pointer first, then clicked
      await seg(label).hover(); await p.clock.runFor(200);
      await p.screenshot({ path: path.join(OUT, `seg-${id}.png`), clip: crop });
      await seg(label).click(); await p.clock.runFor(400);
    }
    await hit.hover(); await p.clock.runFor(200);
    await p.screenshot({ path: path.join(OUT, `run-${id}.png`), clip: crop });
    await hit.dblclick(); await p.clock.runFor(1200);
    const t = p.locator('.toast >> visible=true').first();
    if (await t.count()) {
      toasts[id] = (await t.textContent()).trim();
      await t.screenshot({ path: path.join(OUT, `toast-${id}.png`) });
      toasts[id + ':size'] = { w: (await t.boundingBox()).width };
    } else toasts[id] = null;
    runs[id] = { before, after: await p.evaluate(readBack) };
    console.log(id, '→', toasts[id], '·', JSON.stringify(Object.fromEntries(Object.entries(runs[id].after).filter(([, v]) => v.expr).map(([k, v]) => [k, v.expr]))));
  }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ grid: { w: crop.width, h: crop.height }, scale: 3, buttons, toasts, runs }, null, 2));
  await b.close();
})();
