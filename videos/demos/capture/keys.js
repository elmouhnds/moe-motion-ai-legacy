/**
 * Captures the REAL panel (browser preview, mock After Effects host) on Animate › Motion with keys selected: the key
 * row (12 buttons) idle, each key-timing button lit by the panel's own hover style, and the panel's own result toast
 * after the tool runs. Needs `node tools/dev-server.js` running in the repo (http://localhost:5173/). The AI button is hidden for
 * marketing (owner). The toasts are what the panel answers on the MOCK host, never an After Effects result.
 * Run: node capture/keys.js
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'panel', 'keys');
const BASE = process.env.MOE_PREVIEW || 'http://localhost:5173';
const LABELS = ['Stagger', 'Random timing', 'Offset', 'To playhead', 'Space evenly', 'Reverse', 'Mirror', 'Clone keys', 'Retime', 'Same property', 'Copy motion', 'Paste motion'];
// [file id, button, modifier]
const RUNS = [['toPlayhead', 'To playhead', null, 'toPlayhead'], ['spaceEvenly', 'Space evenly', null, 'spaceEvenly'], ['offset', 'Offset', null, 'offset'], ['offsetShift', 'Offset', 'Shift', 'offset'], ['offsetAlt', 'Offset', 'Alt', 'offset'], ['random', 'Random timing', null, 'random'],
  ['stagger', 'Stagger', null, 'stagger'], ['reverse', 'Reverse', null, 'reverse'], ['mirror', 'Mirror', null, 'mirror'], ['clone', 'Clone keys', null, 'clone'],
  ['retime', 'Retime', null, 'retime'],
  // Copy Motion on one layer, then — on the same page — Paste Motion on others at the playhead
  ['copy', 'Copy motion', null, 'copy', ['paste', 'Paste motion', null, 'paste']]];
const SCENE = JSON.parse(fs.readFileSync(path.join(__dirname, 'keys-scene.json'), 'utf8'));

/** Sets the demo scene on the mock comp (keys' times + selection, the playhead) — the panel then reads it as usual. */
function setScene(sc) {
  const c = app.project.activeItem;
  const find = (n) => { for (let i = 1; i <= c.numLayers; i++) if (c.layer(i).name === n) return c.layer(i); return null; };
  const prop = (ref) => { const [l, p] = ref.split('/'); return find(l).property('ADBE Transform Group').property(p); };
  c.time = sc.time || 0;
  if (sc.select) for (let i = 1; i <= c.numLayers; i++) c.layer(i).selected = sc.select.includes(c.layer(i).name);
  // a property with no keys gets them through the mock's own setValueAtTime: { "Layer/Prop": { "t": [...], "v": [...] } }
  for (const ref of Object.keys(sc.make || {})) {
    const P = prop(ref), m = sc.make[ref];
    P._keys = [];
    m.t.forEach((t, i) => P.setValueAtTime(t, m.v[i]));
    P._keys.forEach((k) => { k.selected = true; }); P.selected = true;
  }
  for (const ref of Object.keys(sc.props || {})) {
    const P = prop(ref), times = sc.props[ref], keys = P._keys;
    const vals = keys.map((k) => k.value);
    const proto = keys[0];
    P._keys = times.map((t, i) => Object.assign(JSON.parse(JSON.stringify(proto)), { t, selected: true, value: vals[Math.min(i, vals.length - 1)] }));
    if (times.length > vals.length) P._keys.forEach((k, i) => { const a = vals[0], b = vals[vals.length - 1], u = i / (times.length - 1); k.value = Array.isArray(a) ? a.map((x, d) => x + (b[d] - x) * u) : a + (b - a) * u; });
  }
  for (const ref of sc.unselect || []) prop(ref)._keys.forEach((k) => { k.selected = false; });
  const out = [];
  return null;
}
/** Every layer's start time and its Transform keys (time, value, selected) — the mock's state, read back after a run. */
const readLayers = () => {
  const c = app.project.activeItem, out = [];
  for (let i = 1; i <= c.numLayers; i++) {
    const L = c.layer(i), T = L.property('ADBE Transform Group'), keys = {};
    for (let j = 1; j <= T.numProperties; j++) { const q = T.property(j); if (q && q._keys && q._keys.length) keys[q.name] = q._keys.map((k) => ({ t: k.t, v: k.value, s: !!k.selected })); }
    out.push({ id: L.id, name: L.name, startTime: L.startTime, keys });
  }
  return out;
};

async function open(b) {
  const p = await b.newPage({ viewport: { width: 420, height: 1400 }, deviceScaleFactor: 3 });
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await p.clock.install(); // the panel's own timers on a fake clock: every still is deterministic
  await p.goto(`${BASE}/?layout=control&mode=panel&panel=animate&w=380`);
  await p.addStyleTag({ content: '.assistant,.as-fab,.dev-banner{display:none!important}' });
  await p.clock.runFor(3000);
  // the key row's own buttons (Loop has an "Offset" too): every label is looked up inside the Stagger button's row
  const row = p.locator('button:has-text("Stagger") >> visible=true').first().locator('xpath=..');
  const v = (l) => row.locator(`button:has-text("${l}")`).first();
  await v('Stagger').scrollIntoViewIfNeeded();
  await p.clock.runFor(300);
  await p.clock.runFor(300);
  return { p, v };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  let { p, v } = await open(b);
  const a = await v('Stagger').boundingBox(), z = await v('Paste motion').boundingBox();
  const PAD = 22;
  const crop = { x: a.x - PAD, y: a.y - PAD, width: z.x + z.width + PAD - (a.x - PAD), height: z.y + z.height + PAD - (a.y - PAD) };
  const buttons = {};
  for (const l of LABELS) { const bb = await v(l).boundingBox(); buttons[l] = { x: bb.x - crop.x, y: bb.y - crop.y, w: bb.width, h: bb.height }; }
  await p.mouse.move(5, 5);
  await p.screenshot({ path: path.join(OUT, 'grid.png'), clip: crop });
  const toasts = {};
  const scenes = {};
  /** One run on the open page: the scene, the button lit by its own :hover, the click, the toast, the read-back. */
  const shoot = async (p, v, id, label, mod, scene) => {
    await p.evaluate(setScene, SCENE[scene]);
    const before = await p.evaluate(readLayers);
    await p.locator('button[title^="Refresh"], button[aria-label^="Refresh"]').first().click().catch(() => {});
    await p.clock.runFor(600);
    await v('Stagger').scrollIntoViewIfNeeded(); await p.clock.runFor(100);
    const a2 = await v('Stagger').boundingBox();
    await v(label).hover(); await p.clock.runFor(200);
    await p.screenshot({ path: path.join(OUT, `grid-${id}.png`), clip: { x: a2.x - PAD, y: a2.y - PAD, width: crop.width, height: crop.height } });
    await v(label).click({ modifiers: mod ? [mod] : [] });
    await p.clock.runFor(900);
    const t = p.locator('.toast >> visible=true').first();
    if (await t.count()) {
      toasts[id] = (await t.textContent()).trim();
      await t.screenshot({ path: path.join(OUT, `toast-${id}.png`) });
      const tb = await t.boundingBox(); toasts[id + ':size'] = { w: tb.width, h: tb.height };
    } else toasts[id] = null;
    scenes[id] = { before, after: await p.evaluate(readLayers) };
    console.log(id, '→', toasts[id]);
    await p.clock.runFor(5000); // the toast goes before a next run on the same page
  };
  for (const [id, label, mod, scene, then] of RUNS) {
    await p.close();
    ({ p, v } = await open(b));
    await shoot(p, v, id, label, mod, scene);
    if (then) await shoot(p, v, ...then);
  }
  fs.writeFileSync(path.join(OUT, 'layout.json'), JSON.stringify({ grid: { w: crop.width, h: crop.height }, scale: 3, buttons, toasts, layers: scenes }, null, 2));
  await b.close();
})();
