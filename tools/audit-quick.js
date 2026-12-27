'use strict';
/**
 * MOE Quick's settings card (v1.28, docs/features/QUICK_SETTINGS.md), in the wheel's own window size and in MOE Quick Home, every
 * theme x tab: no text under 10 px, no cut word, every control answers a click 12 px from its centre, the card is solid and
 * inside the window, and nothing is wider than it. Needs the dev server (node tools/dev-server.js).   node tools/audit-quick.js
 */
const { chromium } = require('playwright');
const BASE = process.env.MOE_URL || 'http://localhost:5173/';
const THEMES = ['black', 'dark', 'midnight', 'light', 'auto'];
const STEPS = [['look'], ['open'], ['slices'], ['slices', 'qs-mode-mine'], ['slices', 'qs-s-0'], ['about'], ['about', 'qs-i-new'], ['about', 'qs-i-send']];
(async () => {
  const b = await chromium.launch(), bad = []; let seen = 0;
  const run = async (url, w, h, name) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => bad.push(`${name}: ${e.message}`));
    await p.goto(BASE + url); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(400);
    if (name === 'wheel') await p.click('.pie-set'); else await p.evaluate(() => window.__app.go('settings'));
    for (const theme of THEMES) {
      await p.evaluate((t) => { const s = window.__app.services.settings; s.update({ ui: { quick: { theme: t }, pie: { qmode: 'ae', mine: [] } } }); window.__app.applyAppearance(); window.__app.render(); }, theme);
      for (const [tab, click] of STEPS) {
        await p.click(`[data-key=qs-tab-${tab}]`);
        if (click) { const el = await p.$(`[data-key=${click}]`); if (el) { await el.click(); } }
        await p.mouse.move(1, 1); await p.waitForTimeout(30);
        const r = await p.evaluate(() => {
          const out = [], q = document.querySelector('.qs'), box = q.getBoundingClientRect(), body = q.querySelector('.qs-b');
          if (!q.classList.contains('page')) {
            if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) out.push('the card leaves the window');
            const c = getComputedStyle(q); if (/rgba|transparent/.test(c.backgroundColor) || c.opacity !== '1') out.push('the card is see-through');
          }
          if (body.scrollWidth > body.clientWidth + 1) out.push('wider than the card');
          for (const e of q.querySelectorAll('*')) {
            const s = getComputedStyle(e), own = [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim()), n = (e.textContent || '').slice(0, 30);
            if (own && parseFloat(s.fontSize) < 10) out.push(`${s.fontSize}: ${n}`);
            if (own && e.scrollWidth > e.clientWidth + 1 && s.overflowX !== 'visible') out.push(`cut: ${n}`);
          }
          for (const e of q.querySelectorAll('button, input, textarea')) {
            e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            for (const [dx, dy] of [[-11, 0], [11, 0], [0, -11], [0, 11]]) { const t = document.elementFromPoint(cx + dx, cy + dy); if (!t || !(e === t || e.contains(t) || (e.tagName === 'INPUT' && t.closest('.ky, .qh-pick-h')))) { out.push(`small: ${e.getAttribute('data-key') || e.className}`); break; } }
          }
          body.scrollTop = 0;
          return out;
        });
        seen++; r.forEach((x) => bad.push(`${name} ${theme} ${tab}${click ? ` ${click}` : ''}: ${x}`));
      }
    }
    await p.close();
  };
  await Promise.all([run('?mode=quick&alone=1', 330, 344, 'wheel'), run('?mode=panel&panel=quick&alone=1&w=330', 380, 900, 'home')]);
  await b.close();
  console.log(`MOE Quick's settings: ${seen} pictures · ${bad.length} findings`); [...new Set(bad)].slice(0, 30).forEach((x) => console.log(` ✗ ${x}`));
  process.exitCode = bad.length ? 1 : 0;
})();
