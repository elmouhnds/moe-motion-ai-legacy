'use strict';
/** node shot.js <folder with after.html> : every wheel of the proposal opened, each slice shown and run once on the stand-in; pictures beside it. */
const { chromium } = require('playwright'), path = require('path'), D = path.resolve(process.argv[2]);
(async () => { const b = await chromium.launch(), bad = [], at = (i, r = 100) => { const a = (i * 45 - 90) * Math.PI / 180; return [165 + r * Math.cos(a), 172 + r * Math.sin(a)]; };
  await Promise.all([['clip0', 'v=1&a=1'], ['picture', 'v=1'], ['cut', 'v=2&a=2'], ['keys', 'v=1'], ['sound', 'a=1'], ['ends', 'a=1']].map(async ([k, sel]) => {
    const p = await b.newPage({ viewport: { width: 330, height: 344 }, deviceScaleFactor: 2 }); p.on('pageerror', (e) => bad.push(`${k}: ${e.message}`));
    await p.goto(`file://${D}/after.html#${sel}&k=${k === 'clip0' ? '' : k}&ui=${encodeURIComponent(JSON.stringify({ pie: { look: 'screen', qmode: 'ae' } }))}`); await p.waitForSelector('.pie-disc'); await p.waitForTimeout(500);
    const l = await p.$$eval('.pie-ov:not(.gone) .pie-l', (x) => x.map((e) => [e.textContent, e.scrollWidth > e.clientWidth + 1 || e.closest('button').classList.contains('blocked')])); l.forEach(([t, c]) => { if (c || t === '—') bad.push(`${k}: ${t} cut or blocked`); }); console.log(k, l.map((x) => x[0]).join(' | '));
    await p.screenshot({ path: `${D}/w-${k}.png`, omitBackground: true });
    for (let i = 0; i < 8; i++) { await p.mouse.move(165, 172); await p.mouse.move(...at(i), { steps: 3 }); await p.waitForTimeout(600); if (!(await p.$('.pie canvas'))) bad.push(`${k} ${i + 1}: no picture`); await p.screenshot({ path: `${D}/w-${k}-${i + 1}.png` }); }
    if (k === 'sound') { await p.keyboard.press('2'); await p.waitForTimeout(500); const n = await p.$$eval('.pie-ov:not(.gone) .pie-l', (x) => x.map((e) => e.textContent)); if (n[0] !== 'Real Ending') bad.push(`endings did not open: ${n}`); }
    else if (k !== 'clip0') { await p.keyboard.press('2'); await p.waitForTimeout(450); const t = await p.evaluate(() => document.body.innerText); if (!/undoes it|Done/.test(t)) bad.push(`${k}: ${t.slice(0, 120)}`); await p.screenshot({ path: `${D}/w-${k}-done.png` }); await p.waitForTimeout(6000); if (!(await p.$('.pie-ov:not(.gone) .pie-disc'))) bad.push(`${k}: not open again`); }
    await p.close();
  }));
  await b.close(); console.log(bad.length ? bad.join('\n') : 'all ok'); })();
