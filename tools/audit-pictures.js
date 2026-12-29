'use strict';
/**
 * MOE Quick's library of pictures (v1.29, docs/features/QUICK_PICTURES.md) on the real wheel: every command and effect, eight at a time,
 * on each look: no name cut, an icon drawn, no error; and on the live screen each picture moves (two frames differ) and is
 * not blank. Needs the dev server (node tools/dev-server.js).   node tools/audit-pictures.js [folder for contact sheets]
 */
const path = require('path');
const { chromium } = require('playwright');
const P = require('../extension/app/ui/quickPictures'), Q = require('../extension/app/ui/quickPie');
const BASE = process.env.MOE_URL || 'http://localhost:5173/', OUT = process.argv[2];
const REFS = Q.COMMANDS.map((c) => `ae:${c[0]}`).concat([...P.FX.keys()].map((n) => `fx:${[].concat(P.MATCH[n] || 'by name')[0]}|${n}`), ['Text/Animate In/Fade Up', 'Backgrounds/Grid', 'Transitions - Wipes/Iris'].map((x) => `pr:/ae/Presets/${x}.ffx`), ['fx:XX Unknown|Another Maker', 'pr:/u/User Presets/Smooth Pop.ffx']);
while (REFS.length % 8) REFS.push(REFS[0]);
(async () => {
  const b = await chromium.launch(), bad = []; let names = 0, pics = 0;
  const run = async (look, theme) => {
    const p = await b.newPage({ viewport: { width: 330, height: 344 } }), tag = `${look}/${theme}`;
    p.on('pageerror', (e) => bad.push(`${tag}: ${e.message}`));
    await p.goto(`${BASE}?mode=quick&alone=1`); await p.waitForFunction(() => !!window.__app && !!document.querySelector('.pie-slot')); await p.waitForTimeout(300);
    for (let i = 0; i < REFS.length; i += 8) {
      const set = REFS.slice(i, i + 8);
      await p.evaluate(([mine, l, t]) => {
        const a = window.__app; a.services.settings.update({ ui: { quick: { theme: t }, pie: { look: l, qmode: 'mine', mine } } }); a.applyAppearance();
        const P = window.require('/extension/app/ui/pie'); P.close(); P.open(a, 0, 0, { standalone: true });
      }, [set, look, theme]);
      await p.waitForTimeout(40);
      const r = await p.evaluate(() => [...document.querySelectorAll('.pie-slot')].map((s) => { const l = s.querySelector('.pie-l'), i = s.querySelector('.svg-i'); return { n: l.textContent, cut: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, icon: !!i && i.childElementCount > 0 }; }));
      if (r.length !== 8) bad.push(`${tag}: ${r.length} slices`);
      r.forEach((x) => { names++; if (x.cut) bad.push(`${tag} cut: ${x.n}`); if (!x.icon) bad.push(`${tag} no icon: ${x.n}`); });
      if (OUT && i % 64 === 0) await p.screenshot({ path: path.join(OUT, `${look}-${theme}-${i}.png`) });
    }
    await p.close();
  };
  const draw = async (theme) => {
    const p = await b.newPage({ viewport: { width: 330, height: 344 } });
    p.on('pageerror', (e) => bad.push(`pictures/${theme}: ${e.message}`));
    await p.goto(`${BASE}?mode=quick&alone=1`); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(300);
    const r = await p.evaluate(async ([refs, t]) => {
      const a = window.__app; a.services.settings.update({ ui: { quick: { theme: t } } }); a.applyAppearance();
      const K = window.require('/extension/app/ui/quickLooks'), Q = window.require('/extension/app/ui/quickPie'), pl = K.player(true), g = pl.el.getContext('2d', { willReadFrequently: true });
      document.querySelector('.pie').append(pl.el);
      const G = [1, 3, 5].map((i) => parseInt(getComputedStyle(pl.el).getPropertyValue('--bg').trim().slice(i, i + 2), 16)); // ink of the ground's own colour is not seen
      return refs.map((id) => {
        const demo = K.demoOf(Q.resolve(id)); if (!demo) return { id, err: 'no picture' };
        try {
          const shots = [0.05, 0.22, 0.38, 0.55, 0.8].map((at) => { pl.at(demo, at); const px = g.getImageData(0, 0, 312, 312).data; let ink = 0, sum = 0; for (let i = 0; i < px.length; i += 28) { ink += px[i + 3] > 20 && Math.abs(px[i] - G[0]) + Math.abs(px[i + 1] - G[1]) + Math.abs(px[i + 2] - G[2]) > 40 ? 1 : 0; sum = (sum * 31 + px[i] + px[i + 3 - (i % 4)] * 3) % 1000000007; } return [ink, sum]; });
          return { id, err: shots.every((x) => x[0] < 20) ? 'blank' : new Set(shots.map((x) => x[1])).size < 2 ? 'does not move' : null };
        } catch (e) { return { id, err: e.message }; }
      });
    }, [REFS, theme]);
    r.forEach((x) => { pics++; if (x.err) bad.push(`${theme} ${x.id}: ${x.err}`); });
    await p.close();
  };
  await Promise.all([run('screen', 'black'), run('fan', 'dark'), run('light', 'midnight'), run('playhead', 'light'), run('halo', 'black'), draw('black'), draw('light')]);
  await b.close();
  console.log(`${names} names, ${pics} pictures, ${bad.length} faults`); [...new Set(bad)].slice(0, 60).forEach((x) => console.log('  ' + x));
  process.exit(bad.length ? 1 : 0);
})();
