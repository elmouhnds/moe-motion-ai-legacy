'use strict';
/** Pictures of the real wheel (MOE Quick's own page on the preview's mock host), cut out, ~1300 px wide: every state the films use.
 *  node tools/dev-server.js &   node videos/vertical/capture.js <folder>   (writes <name>.png and index.json: where the small screen is) */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const OUT = process.argv[2], BASE = 'http://localhost:5173/'; fs.mkdirSync(OUT, { recursive: true });
const P = require('../../extension/app/ui/quickPictures');
const Q = require('../../extension/app/ui/quickPie');
const fx = (n) => `fx:${[].concat(P.MATCH[n])[0]}|${n}`, ae = (n) => `ae:${n}`;
const PICS = [fx('Fractal Noise'), fx('CC Particle World'), ae('Flip Horizontal'), fx('Glow'), ae('Track Camera'), fx('Hue/Saturation'), fx('Linear Wipe'), fx('Turbulent Displace')];
const MINE = [fx('Gaussian Blur'), ae('Pre-compose...'), fx('Glow'), ae('Null Object'), fx('Fill'), ae('New Mask'), fx('Drop Shadow'), ae('Flip Horizontal')];
const all = [-1, 0, 1, 2, 3, 4, 5, 6, 7], JOBS = [];
const job = (name, o) => JOBS.push(Object.assign({ name, look: 'screen', theme: 'black', accent: 'moe', aims: [-1], n: 1 }, o));
job('pics', { mine: PICS, aims: all, accent: 'lime' });
for (let i = 1; i <= 8; i++) job(`mine${i}`, { mine: MINE.map((r, k) => (k < i ? r : null)), aims: [-1, i - 1], accent: 'rose' });
job('mine', { mine: MINE, aims: all, accent: 'rose' });
job('l-screen', { aims: all }); job('l-fan', { look: 'fan', theme: 'light', aims: all, accent: 'mint' }); job('l-light', { look: 'light', theme: 'midnight', aims: all, accent: 'sky' });
job('l-playhead', { look: 'playhead', theme: 'black', aims: all, accent: 'gold' }); job('l-halo', { look: 'halo', theme: 'light', aims: all, accent: 'rose' });
['keys', 'layer', 'text', 'none'].forEach((k) => job(`k-${k}`, { kind: k, aims: all, accent: 'lime' }));
['blur 40', 'opacity 50', 'scale 200', 'rotation 15', 'fill #ff5a3c'].forEach((q, i) => job(`q${i}`, { type: q, mine: MINE, accent: 'gold' }));
job('pull', { mine: MINE, pull: true, accent: 'gold' });
(async () => {
  const b = await chromium.launch(), index = {}, bad = [];
  const worker = async () => {
    const p = await b.newPage({ viewport: { width: 346, height: 372 }, deviceScaleFactor: 4 });
    p.on('pageerror', (e) => bad.push(e.message));
    await p.goto(`${BASE}?mode=quick&alone=1`); await p.waitForFunction(() => !!window.__app && !!document.querySelector('.pie-slot')); await p.waitForTimeout(400);
    // the mock host names effects after their match names; After Effects' own names, from the Scripting Guide
    await p.evaluate(() => { const L = window.require('/extension/app/ui/quickPictures'), by = {}; Object.keys(L.MATCH).forEach((n) => [].concat(L.MATCH[n]).forEach((m) => { by[m] = n; })); const c = window.require('/extension/app/ui/quickSearch').catalogOf(window.__app); c.data.effects.forEach((e) => { e.n = by[e.m] || e.n; }); });
    await p.addStyleTag({ content: 'html,body,.frame,#app,.overlay,.pie-ov{background:transparent!important;border:0!important}.dev-banner{display:none}.frame{overflow:visible!important}*{transition:none!important;animation:none!important}.pie-x,.pie-set{visibility:hidden}' });
    for (let j; (j = JOBS.shift());) {
      await p.evaluate(async (o) => {
        const a = window.__app, P2 = window.require('/extension/app/ui/pie'), Q = window.require('/extension/app/ui/quickPie');
        a.services.settings.update({ ui: { quick: { theme: o.theme, accent: o.accent }, pie: { look: o.look, qmode: 'mine', mine: o.mine || Q.SETS[o.kind || 'layer'].map((n) => `ae:${n}`) } } }); a.applyAppearance();
        // one shape layer, or three selected keys: what the slices need, so none is shown greyed
        const c = JSON.parse(JSON.stringify(a.state.get().ctx)); c.layers = (c.layers || []).slice(0, 1); if (!c.layers.length) c.layers = [{ id: 1, index: 1, name: 'Title', type: 'text' }]; if (o.kind === 'text' || o.kind === 'keys') c.layers[0].type = 'text';
        c.properties = o.kind === 'keys' ? [{ name: 'Position', selectedKeys: [1, 2, 3], layerId: c.layers[0].id, matchNames: ['ADBE Position'] }] : []; if (o.kind === 'none') c.layers = [];
        a.state.set({ ctx: c }); P2.close(); P2.open(a, 0, 0, { standalone: true });
      }, j);
      await p.waitForTimeout(60);
      const box = await p.evaluate(() => { const r = document.querySelector('.pie .pie-disc, .pie-disc').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const clip = { x: box.x - 3, y: box.y - 3, width: box.w + 6, height: box.h + 6 }, cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      const shot = async (name) => {
        const s = await p.evaluate(() => { const c = document.querySelector('.pie-say .pie-screen'); if (!c) return null; c.style.visibility = 'hidden'; const r = c.getBoundingClientRect(), v = getComputedStyle(c); return { x: r.x, y: r.y, w: r.width, h: r.height, A: v.getPropertyValue('--accent').trim(), T: v.getPropertyValue('--text').trim(), G: v.getPropertyValue('--k-dim').trim() }; });
        const slots = await p.evaluate(() => [...document.querySelectorAll('.pie-slot')].map((e) => !!e.querySelector('.svg-i')).length);
        await p.screenshot({ path: path.join(OUT, `${name}.png`), clip, omitBackground: true });
        const val = await p.evaluate(() => { const b = document.querySelector('.pie-say b'); return b ? b.textContent : ''; });
        index[name] = { w: clip.width, slots, val, refs: j.mine || Q.SETS[j.kind || 'layer'].map((n) => `ae:${n}`), screen: s && Object.assign(s, { x: s.x - clip.x, y: s.y - clip.y }) };
      };
      if (j.type) { await p.click('.pie-centre'); await p.keyboard.type(j.type); await p.waitForTimeout(120); await shot(j.name); continue; }
      if (j.pull) {
        await p.mouse.move(cx, cy - 62); await p.mouse.down();
        for (let k = 0; k <= 24; k++) { await p.mouse.move(cx, cy - 62 - k * 3.4); await p.waitForTimeout(24); await shot(`pull-${k}`); }
        await p.keyboard.press('Escape'); await p.mouse.up(); continue;
      }
      for (const i of j.aims) {
        const q = i * Math.PI / 4;
        await p.mouse.move(i < 0 ? cx : cx + 104 * Math.sin(q), i < 0 ? cy : cy - 104 * Math.cos(q)); await p.waitForTimeout(j.look === 'light' || j.look === 'fan' ? 700 : 40);
        await shot(`${j.name}_${i}`);
      }
    }
    await p.close();
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index)); await b.close();
  console.log(Object.keys(index).length, 'pictures', [...new Set(bad)]);
})();
