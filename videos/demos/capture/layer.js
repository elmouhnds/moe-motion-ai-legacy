/**
 * Captures the REAL panel's Motion Control rail (Anchor 3×3 · Align · Null / Release / Follow) for the layer clips:
 * the rail idle, each button lit by the panel's own hover, the toast, and every layer read back from the MOCK host
 * after the click (position, anchor, box, parent, new layers). Needs `node tools/dev-server.js`. Run: node capture/layer.js
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'panel', 'layer');
const BASE = process.env.MOE_PREVIEW || 'http://localhost:5173';
const SCENE = JSON.parse(fs.readFileSync(path.join(__dirname, 'layer-scene.json'), 'utf8'));
// [run id, the button's first title line, modifier, scene] — runs listed in one group share a page, in order
const GROUPS = [
  [['anchorBL', 'Bottom left', null, 'anchor'], ['anchorTRalt', 'Top right', 'Alt', null]],
  [['alignL', 'Align left edges to the selection', null, 'align'], ['spaceV', 'Space evenly ↕', null, null]],
  [['null', 'Parent to Null', null, 'null']],
];

/** The demo scene on the mock comp: which layers are selected, where they are (no keys: a still layout). */
function setScene(sc) {
  const c = app.project.activeItem;
  c.time = 0;
  for (let i = 1; i <= c.numLayers; i++) {
    const L = c.layer(i), T = L.property('ADBE Transform Group');
    L.selected = sc.select.includes(L.name);
    for (let j = 1; j <= T.numProperties; j++) { const q = T.property(j); if (q && q._keys) { q._keys.forEach((k) => { k.selected = false; }); q.selected = false; } }
    const at = (sc.place || {})[L.name];
    if (at) { const P = T.property('ADBE Position'); P._keys = []; P.setValue(P.value.length === 3 ? [at[0], at[1], 0] : at); }
  }
}
/** Every layer as the mock holds it at time 0: box (sourceRectAtTime), position, anchor, scale, parent. */
function readLayers() {
  const c = app.project.activeItem, out = [];
  for (let i = 1; i <= c.numLayers; i++) {
    const L = c.layer(i), T = L.property('ADBE Transform Group'), r = L.sourceRectAtTime(0, false);
    out.push({ id: L.id, name: L.name, null: !!L.nullLayer, parent: L.parent ? L.parent.name : null, selected: !!L.selected,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      pos: T.property('ADBE Position').valueAtTime(0, false), anchor: T.property('ADBE Anchor Point').valueAtTime(0, false), scale: T.property('ADBE Scale').valueAtTime(0, false) });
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
  return p;
}
const ALL = 'button.kit-dot, button.kit-ib, button.kit-nullbtn';
/** A rail button by the first line of its title (the dots' "Bottom" would also match "Bottom left" by prefix). */
async function btn(p, first) {
  const titles = await p.$$eval(ALL, (bs) => bs.map((b) => (b.offsetParent ? b.title.split('\n')[0] : '')));
  const i = titles.findIndex((t) => t === first || t.startsWith(first + ' —'));
  if (i < 0) throw new Error(`no rail button "${first}" in ${JSON.stringify(titles)}`);
  return p.locator(ALL).nth(i);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  let p = await open(b);
  await p.evaluate(setScene, SCENE.align); // three layers: every rail button is enabled
  await p.locator('button[title^="Refresh"]').first().click().catch(() => {}); await p.clock.runFor(1200);
  const a = await (await btn(p, 'Top left')).boundingBox(), z = await (await btn(p, 'Follow Position')).boundingBox(), e = await (await btn(p, 'Space evenly ↕')).boundingBox();
  const PAD = 14, TOP = 54; // TOP: room for the Align group's header (ALIGN · Sel Key Comp)
  const crop = { x: a.x - PAD, y: a.y - TOP, width: e.x + e.width + PAD - (a.x - PAD), height: z.y + z.height + PAD - (a.y - TOP) };
  const NAMES = ['Top left', 'Top', 'Top right', 'Left', 'Centre', 'Right', 'Bottom left', 'Bottom', 'Bottom right', 'Align left edges to the selection', 'Space evenly ↕', 'Parent to Null'];
  const buttons = {};
  for (const n of NAMES) { const bb = await (await btn(p, n)).boundingBox(); buttons[n] = { x: bb.x - crop.x, y: bb.y - crop.y, w: bb.width, h: bb.height }; }
  await p.mouse.move(5, 5); await p.clock.runFor(200);
  await p.screenshot({ path: path.join(OUT, 'grid.png'), clip: crop });
  const toasts = {}, runs = {};
  for (const group of GROUPS) {
    await p.close(); p = await open(b);
    for (const [id, label, mod, scene] of group) {
      if (scene) { await p.evaluate(setScene, SCENE[scene]); await p.locator('button[title^="Refresh"]').first().click().catch(() => {}); await p.clock.runFor(1200); }
      const before = await p.evaluate(readLayers);
      const t0 = await (await btn(p, 'Top left')).boundingBox(); // the rail may move: crop from its own corner
      const clip = { x: t0.x - PAD, y: t0.y - TOP, width: crop.width, height: crop.height };
      const B = await btn(p, label);
      await B.hover(); await p.clock.runFor(200);
      await p.screenshot({ path: path.join(OUT, `grid-${id}.png`), clip });
      await B.click({ modifiers: mod ? [mod] : [] }); await p.clock.runFor(1200);
      const t = p.locator('.toast >> visible=true').first();
      if (await t.count()) {
        toasts[id] = (await t.textContent()).trim();
        await t.screenshot({ path: path.join(OUT, `toast-${id}.png`) });
        toasts[id + ':size'] = { w: (await t.boundingBox()).width };
      } else toasts[id] = null;
      runs[id] = { before, after: await p.evaluate(readLayers) };
      console.log(id, '→', toasts[id]);
      await p.clock.runFor(5000);
    }
  }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ grid: { w: crop.width, h: crop.height }, scale: 3, buttons, toasts, runs }, null, 2));
  await b.close();
})();
