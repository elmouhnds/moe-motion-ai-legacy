'use strict';
/** Pictures of MOE Quick's own page (After Effects mock), the whole window with nothing behind it: every state the films use.
 *  node tools/dev-server.js &   node videos/vertical/work/capture.js <folder>   (writes <name>.png, index.json) */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = process.argv[2], BASE = process.env.BASE || 'http://localhost:5173/', W = 346, H = 372; fs.mkdirSync(OUT, { recursive: true });
const P = require('../../../extension/app/ui/quickPictures'), Q = require('../../../extension/app/ui/quickPie');
const fx = (n) => `fx:${[].concat(P.MATCH[n])[0]}|${n}`, ae = (n) => `ae:${n}`;
const MINE = [fx('Gaussian Blur'), ae('Pre-compose...'), fx('Glow'), ae('Null Object'), fx('Fill'), ae('New Mask'), fx('Drop Shadow'), ae('Flip Horizontal')];
// the groups these effects are in, in After Effects' own Effect menu
const CAT = { 'Gaussian Blur': 'Blur & Sharpen', 'Fast Box Blur': 'Blur & Sharpen', 'Directional Blur': 'Blur & Sharpen', 'Bevel Alpha': 'Perspective', 'Brightness & Contrast': 'Color Correction', 'CC Ball Action': 'Simulation', Glow: 'Stylize', 'Drop Shadow': 'Perspective', Fill: 'Generate', '4-Color Gradient': 'Generate', 'Fractal Noise': 'Noise & Grain' };
// a sample of what Comp Check answers, in the tool's own words (host/ops/pro.jsx)
const FOUND = [['missing', 'Dunes', 'The file is missing'], ['solo', 'Sun', 'Solo is on, so the others are hidden'], ['font', 'Title', 'Font not on this computer: Sora']].map(([kind, layer, text], i) => ({ kind, layer, text, comp: 'Slow Tide', compId: 1, layerId: i + 1, time: 0 }));
const PRO = ['depth', 'seq', 'check', 'silky', 'ramp', 'loop', 'tight', 'render'].map((x) => `pro:${x}`), index = {}, bad = [];

(async () => {
  const b = await chromium.launch();
  const open = async () => {
    const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 4 }); p.on('pageerror', (e) => bad.push(e.message));
    await p.goto(`${BASE}?mode=quick&alone=1`); await p.waitForFunction(() => !!window.__app && !!document.querySelector('.pie-slot')); await p.waitForTimeout(400);
    // the mock host names effects after their match names; After Effects' own names, from the Scripting Guide
    await p.evaluate((CAT) => { const L = window.require('/extension/app/ui/quickPictures'), by = {}; Object.keys(L.MATCH).forEach((n) => [].concat(L.MATCH[n]).forEach((m) => { by[m] = n; })); const c = window.require('/extension/app/ui/quickSearch').catalogOf(window.__app); c.data.effects.forEach((e) => { e.n = by[e.m] || e.n; e.c = CAT[e.n] || e.c; }); }, CAT);
    await p.addStyleTag({ content: 'html,body,.frame,#app,.app,.app-quick,body.quick,html.quick,.overlay,.pie-ov{background:transparent!important;border:0!important}.dev-banner{display:none!important}.frame{overflow:visible!important}*{transition:none!important;animation:none!important;caret-color:transparent!important}.gone{display:none!important}' });
    const set = async (o) => { await p.evaluate((o) => {
      const a = window.__app, P2 = window.require('/extension/app/ui/pie'), Q = window.require('/extension/app/ui/quickPie');
      a.services.settings.update({ ui: { quick: { theme: o.theme || 'black', accent: 'moe' }, pie: { look: o.look || 'screen', qmode: 'mine', mine: o.mine || Q.SETS[o.kind].map((n) => `ae:${n}`), pro: o.pro || [] } } }); a.applyAppearance();
      const c = JSON.parse(JSON.stringify(a.state.get().ctx)); c.layers = (c.layers || []).slice(0, 1); if (!c.layers.length) c.layers = [{ id: 1, index: 1, name: 'Title', type: 'shape' }]; c.layers[0].type = o.kind === 'text' || o.kind === 'keys' ? 'text' : c.layers[0].type;
      c.properties = o.kind === 'keys' ? [{ name: 'Position', selectedKeys: [1, 2, 3], layerId: c.layers[0].id, matchNames: ['ADBE Position'] }] : []; if (o.kind === 'none') c.layers = []; if (o.pro) c.layers = ['Sky', 'Sun', 'Dunes'].map((n, i) => Object.assign({}, c.layers[0], { id: 11 + i, index: 1 + i, name: n }));
      a.quickKey = { on: true, combo: 'ctrl+shift+space' };
      a.state.set({ ctx: c }); a.pro = !!o.pro; P2.close(); P2.open(a, 0, 0, { standalone: true, still: true });
    }, o); await p.waitForTimeout(80); };
    let refs = null;
    const shot = async (name) => {
      await p.waitForTimeout(40);
      const s = await p.evaluate((VARS) => {
        const c = document.querySelector('.pie-ov:not(.gone) .pie-say .pie-screen'), d = document.querySelector('.pie-ov:not(.gone) .pie-disc'), D = d && d.getClientRects().length ? d.getBoundingClientRect() : null; let screen = null;
        if (c && c.getClientRects().length) { c.style.visibility = 'hidden'; const r = c.getBoundingClientRect(), v = getComputedStyle(c); screen = { x: r.x, y: r.y, w: r.width, h: r.height, V: Object.fromEntries(VARS.map((n) => [n, v.getPropertyValue(n).trim()])) }; }
        const say = document.querySelector('.pie-say b'); return { screen, disc: D && { x: D.x + D.width / 2, y: D.y + D.height / 2, r: D.width / 2 }, val: say ? say.textContent : '' };
      }, ['--accent', '--text', '--k-dim', '--bg', '--ok', '--warn', '--bg-elev', '--accent-ink']);
      await p.screenshot({ path: path.join(OUT, `${name}.png`), omitBackground: true }); index[name] = Object.assign({ refs }, s);
    };
    const C = () => p.evaluate(() => { const r = document.querySelector('.pie-ov:not(.gone) .pie-disc').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    const aim = async (i, r = 104) => { const [x, y] = await C(), q = i * Math.PI / 4; await p.mouse.move(i < 0 ? x : x + r * Math.sin(q), i < 0 ? y : y - r * Math.cos(q)); };
    const wheel = async (name, o, aims) => { refs = o.pro || o.mine || Q.SETS[o.kind].map(ae); await set(o); for (const i of aims) { await aim(i); await shot(`${name}_${i}`); } };
    return { p, set, shot, aim, wheel, C, refs: (r) => { refs = r; } };
  };
  const all = [-1, 0, 1, 2, 3, 4, 5, 6, 7];
  const parts = [
    async () => { const k = await open(); await k.wheel('m', { mine: MINE }, all); const [x, y] = await k.C(); await k.p.mouse.move(x, y - 62); await k.p.mouse.down(); for (let i = 0; i <= 40; i++) { await k.p.mouse.move(x, y - 62 - i); await k.p.waitForTimeout(16); await k.shot(`pull-${i}`); } await k.p.keyboard.press('Escape'); await k.p.mouse.up(); await k.p.close(); },
    async () => { const k = await open(); for (const kind of ['text', 'layer', 'keys', 'none']) await k.wheel(`k${kind}`, { kind }, [-1, 0, 1, 2]); await k.wheel('pro', { mine: MINE, pro: PRO }, all); await k.p.close(); },
    async () => { const k = await open(); for (const [n, q] of [['blur', 'blur 40'], ['op', 'fill #ff5a3c'], ['ar', 'توهج']]) { await k.set({ mine: MINE }); await k.p.click('.pie-centre'); await k.shot(`q-${n}-0`); for (let i = 1; i <= q.length; i++) { await k.p.keyboard.insertText(q[i - 1]); await k.p.waitForTimeout(110); await k.shot(`q-${n}-${i}`); } await k.p.keyboard.press('Escape'); } await k.p.close(); },
    async () => { const k = await open(); for (const look of ['screen', 'fan', 'light', 'playhead', 'halo']) { await k.wheel(`l-${look}`, { mine: MINE, look }, [-1, 1]); }
      for (const theme of ['light', 'midnight']) await k.wheel(`t-${theme}`, { mine: MINE, theme }, [-1, 1]); await k.p.close(); },
    async () => { const k = await open(); await k.set({ mine: MINE }); await k.p.click('.pie-ov:not(.gone) .pie-set:not(.pie-pro)'); await k.p.waitForTimeout(200); await k.shot('s-look');
      for (const l of ['fan', 'light', 'playhead', 'halo', 'screen']) { await k.p.click(`[data-key="qs-l-${l}"]`); await k.p.waitForTimeout(80); await k.shot(`s-look-${l}`); }
      for (const l of ['light', 'midnight', 'black']) { await k.p.click(`[data-key="qs-t-${l}"]`); await k.p.waitForTimeout(80); await k.shot(`s-theme-${l}`); }
      for (const t of ['open', 'slices']) { await k.p.click(`[data-key="qs-tab-${t}"]`); await k.p.waitForTimeout(200); await k.shot(`s-${t}`); }
      await k.p.click('[data-key=qs-back]'); await k.p.waitForTimeout(200); await k.set({ mine: MINE, pro: PRO }); await k.p.click('.pie-ov:not(.gone) .pie-set:not(.pie-pro)'); await k.p.waitForTimeout(200); await k.shot('eight'); await k.p.keyboard.press('Escape');
      await k.set({ mine: MINE, pro: PRO }); await k.p.evaluate((items) => { const a = window.__app; a.runTool = async () => ({ ok: true, status: 'success', result: { items } }); return window.require('/extension/app/ui/actions').resolve('pro:check').run(a); }, FOUND).catch((e) => bad.push(`check: ${e.message.slice(0, 200)}`)); await k.p.waitForTimeout(500); await k.shot('check'); await k.p.close(); }
  ];
  const q = parts.slice(); await Promise.all([1, 2, 3, 4].map(async () => { for (let f; (f = q.shift());) await f(); }));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index)); console.log(Object.keys(index).length, 'pictures', [...new Set(bad)]); process.exit(0);
})();
