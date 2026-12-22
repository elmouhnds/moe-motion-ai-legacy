'use strict';
/**
 * v0.54 No cut names (docs/features/NO_CUT_NAMES.md): every page × two widths, then every plugin tab (all at the same time). A text cut with
 * "…" (text-overflow or a line clamp) fails unless it is a description whose full text is in a tooltip (title on it
 * or a parent). Names must wrap instead. Needs the dev server (node tools/dev-server.js).
 *
 *   node tools/audit-cut.js            → exit 1 on any cut name
 */
const { chromium } = require('playwright');
const VIEWS = ['home', 'cc-move', 'entry', 'cc-text', 'cc-design', 'cc-styles', 'cc-looks', 'cc-deliver', 'counter', 'scene', 'reader', 'kits', 'kit', 'animate', 'text', 'layout', 'looks', 'zoom', 'expressions', 'shapes', 'backgrounds', 'compositing', 'deliver', 'quick', 'select', 'brand', 'tools', 'favorites', 'history', 'settings', 'diagnostics', 'templates', 'productui'];
const BASE = process.env.MOE_URL || 'http://localhost:5173/';
// the cut-name finder (runs in the page)
const FIND = () => [...document.querySelectorAll('body *')].filter((e) => {
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
        const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.offsetParent === null) return false;
        const clamped = cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none';
        // also a word clipped with no "…" at all (overflow hidden, not a scrolling row)
        const hidden = cs.overflowX === 'hidden' || cs.overflow === 'hidden';
        if (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') return false;
        return (clamped || hidden) && (e.scrollWidth > e.clientWidth + 1 || (clamped && e.scrollHeight > e.clientHeight + 2));
      }).map((e) => {
        const text = e.textContent.trim();
        let t = e, tip = '';
        for (let k = 0; k < 4 && t; k++, t = t.parentElement) if (t.title) { tip = t.title; break; }
        const key = (e.closest('[data-key]') || { dataset: {} }).dataset.key || '';
        return { id: `${key} | ${e.className || e.tagName.toLowerCase()} | ${text.slice(0, 50)}`, tipped: tip.indexOf(text.slice(0, 40)) >= 0 };
      });
const WIDTHS = [420, 740];
(async () => {
  const b = await chromium.launch();
  const bad = {}, ok = {}, errs = [];
  const wide = WIDTHS.map(async (w) => {
    const p = await b.newPage({ viewport: { width: w + 20, height: 900 } });
    p.on('pageerror', (e) => errs.push(`control@${w}: ${e.message}`));
    await p.goto(`${BASE}?w=${w}`); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(500);
    for (const v of VIEWS) {
      await p.evaluate((v) => window.__app.go(v), v); await p.waitForTimeout(450);
      const found = await p.evaluate(FIND);
      found.forEach((f) => { const m = f.tipped ? ok : bad; (m[f.id] = m[f.id] || []).push(`control@${w}/${v}`); });
    }
    await p.close();
  });
  // v1.2 MOE plugins: every plugin tab at a narrow docked width
  const PN = require('../extension/app/ui/panels.js');
  let panelScreens = 0;
  const plugins = Object.entries(PN.PANELS).map(async ([pid, P]) => {
    const p = await b.newPage({ viewport: { width: 340, height: 900 } });
    p.on('pageerror', (e) => errs.push(`panel ${pid}: ${e.message}`));
    await p.goto(`${BASE}?w=320&mode=panel&panel=${pid}`); await p.waitForFunction(() => !!window.__app); await p.waitForTimeout(500);
    for (const [v] of P.tabs) {
      panelScreens++;
      await p.evaluate((v) => window.__app.go(v), v); await p.waitForTimeout(450);
      const found = await p.evaluate(FIND);
      found.forEach((f) => { const m = f.tipped ? ok : bad; (m[f.id] = m[f.id] || []).push(`panel ${pid}@320/${v}`); });
    }
    await p.close();
  });
  await Promise.all([...wide, ...plugins]);
  await b.close();
  console.log(`${WIDTHS.length * VIEWS.length + panelScreens} screens · cut names ${Object.keys(bad).length} · shortened with full tooltip ${Object.keys(ok).length} · JS errors ${errs.length}`);
  Object.keys(bad).forEach((k) => console.log(` ✗ ${k}  ←  ${bad[k].slice(0, 3).join(', ')}${bad[k].length > 3 ? ` +${bad[k].length - 3}` : ''}`));
  errs.slice(0, 10).forEach((e) => console.log(` ✗ ${e}`));
  process.exitCode = Object.keys(bad).length || errs.length ? 1 : 0;
})();
