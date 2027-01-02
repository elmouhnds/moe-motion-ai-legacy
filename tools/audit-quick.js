'use strict';
/**
 * MOE Quick's settings card (v1.28, docs/features/QUICK_SETTINGS.md), in the wheel's own window size and in MOE Quick Home, every
 * theme x tab: no text under 10 px, no cut word, every control answers a click 12 px from its centre, the card is solid and
 * inside the window, and nothing is wider than it. Since v1.43 the Pro side too. Needs the dev server (node tools/dev-server.js).   node tools/audit-quick.js
 */
const { chromium } = require('playwright');
const BASE = process.env.MOE_URL || 'http://localhost:5173/';
const THEMES = ['black', 'dark', 'midnight', 'light', 'auto'];
const STEPS = [['look'], ['open'], ['slices'], ['slices', 'qc-k-text'], ['slices', 'qc-k-audio'], ['slices', 'qc-8-7'], ['slices', 'qc-8-0', 'qc-f-fx'], ['about'], ['about', 'qs-i-tips'], ['about', 'qs-i-new'], ['about', 'qs-i-send']];
(async () => {
  const b = await chromium.launch(), bad = []; let seen = 0;
  const run = async (url, w, h, name) => {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', (e) => bad.push(`${name}: ${e.message}`));
    await p.goto(BASE + url); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(400);
    if (name === 'wheel') await p.click('.pie-set'); else await p.evaluate(() => window.__app.go('settings'));
    for (const theme of THEMES) {
      await p.evaluate((t) => { const s = window.__app.services.settings; s.update({ ui: { quick: { theme: t }, pie: { qmode: 'ae', mine: [] } } }); window.__app.applyAppearance(); window.__app.render(); }, theme);
      for (const [tab, click, then] of STEPS) {
        await p.click(`[data-key=qs-tab-${tab}]`);
        if (click) { const el = await p.$(`[data-key=${click}]`); if (el) { await el.click(); } else if (/^qc/.test(click)) bad.push(`${name} ${click}: it is not there`); if (then) await p.click(`[data-key=${then}]`); }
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
            if (!e.getClientRects().length) continue; // not shown here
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
  /* v1.43 the Pro side (docs/features/QUICK_PRO.md): the wheel, the page of the eight and the list of Comp Check, on the window's own size */
  const pro = async () => {
    const p = await b.newPage({ viewport: { width: 330, height: 344 } });
    p.on('pageerror', (e) => bad.push(`pro: ${e.message}`));
    await p.goto(`${BASE}?mode=quick&alone=1`); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(400);
    const look = async (what, sel) => {
      await p.waitForTimeout(460); // v1.57 the wheel's words come in one after the other: measured where they stand
      const r = await p.evaluate((q0) => {
        const out = [], q = document.querySelector(q0); if (!q) return ['it is not there'];
        if (q0 === '.pro-pick') { const c = getComputedStyle(q), box = q.getBoundingClientRect(); if (/rgba|transparent/.test(c.backgroundColor) || c.opacity !== '1') out.push('see-through'); if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) out.push('it leaves the window'); }
        for (const e of q.querySelectorAll('*')) { const s = getComputedStyle(e); if (![...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue; if (!e.getClientRects().length || s.visibility === 'hidden' || s.opacity === '0') continue; if (parseFloat(s.fontSize) < 10) out.push(`${s.fontSize}: ${e.textContent}`); if (e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline') out.push(`cut: ${e.textContent}`); }
        for (const e of q.querySelectorAll('button')) { const r = e.getBoundingClientRect(); if (e.scrollHeight > e.clientHeight + 1 || r.height < 24) out.push(`too small: ${e.textContent}`); }
        return out;
      }, sel); seen++; r.forEach((x) => bad.push(`pro ${what}: ${x}`));
    };
    await p.evaluate(() => { const c = window.app.project.activeItem; c.layer(1).solo = true; c.layer(2).guideLayer = true; for (let i = 0; i < 9; i++) { c.layers.addText(`A layer with a rather long name ${i}`).guideLayer = true; } });
    for (const theme of THEMES) {
      await p.evaluate((t) => { window.__app.pro = false; window.__app.services.settings.update({ ui: { quick: { theme: t } } }); window.__app.applyAppearance(); window.__app.showQuick({ still: true }); }, theme);
      await p.click('.pie-pro'); await p.waitForTimeout(60);
      await look(`wheel ${theme}`, '.pie-ov:not(.gone)');
      await p.click('.pie-set:not(.pie-pro)'); await p.waitForTimeout(180); /* its fade is over */ await look(`eight ${theme}`, '.pro-pick');
      if (await p.$$eval('.pro-g button', (l) => l.length) !== 16) bad.push('pro eight: not sixteen');
      await p.keyboard.press('Escape'); await p.waitForTimeout(60); await p.keyboard.press('8'); await p.waitForSelector('.pro-list'); await look(`list ${theme}`, '.pro-pick');
      await p.keyboard.press('Escape'); await p.waitForTimeout(120); if (await p.$('.pro-list')) bad.push('pro list: Esc does not close it');
    }
    await p.close();
  };
  await Promise.all([pro(), run('?mode=quick&alone=1', 330, 344, 'wheel'), run('?mode=panel&panel=quick&alone=1&w=330', 380, 900, 'home')]);
  await b.close();
  console.log(`MOE Quick's settings: ${seen} pictures · ${bad.length} findings`); [...new Set(bad)].slice(0, 30).forEach((x) => console.log(` ✗ ${x}`));
  process.exitCode = bad.length ? 1 : 0;
})();
