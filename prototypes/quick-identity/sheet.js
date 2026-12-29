'use strict';
/** node sheet.js <file.png> [t]: every picture of the new style on one sheet; and a check: it moves, it is not blank, no error. */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 1200 } }), err = []; p.on('pageerror', (e) => err.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'lib.html')); await p.waitForFunction(() => !!window.LIBN);
  const r = await p.evaluate(([at, h]) => { window.LIBN.hero(window.LIBN.LAYERS[h]);
    const o = [], g = document.createElement('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(14,104px);gap:4px;padding:6px;font:9px sans-serif;color:#aaa';
    for (const x of window.LIBN.items) { const pl = window.LIBN.lens(); document.body.append(pl.el); pl.el.style.cssText = 'width:104px;height:104px;display:block'; const c = pl.el.getContext('2d', { willReadFrequently: true }), f = window.LIBN.demo(x.id, true); const sh = [];
      try { for (const t of [0.05, 0.25, 0.36, 0.5, 0.8]) { pl.at(f, t); const q = c.getImageData(60, 40, 190, 170).data; let s = 0; for (let i = 0; i < q.length; i += 4) s = (s * 31 + q[i] * 3 + q[i + 1]) % 1e9; sh.push(s); } if (new Set(sh).size < 3) o.push(x.id + ' hardly moves'); if (sh[4] === sh[0]) o.push(x.id + ' ends where it began'); pl.at(f, at); } catch (e) { o.push(x.id + ': ' + e.message); }
      const w = document.createElement('div'); w.append(pl.el, x.n); g.append(w); }
    document.body.textContent = ''; document.body.style.cssText = 'background:#0b0b0b;margin:0'; document.body.append(g); return { n: window.LIBN.items.length, o };
  }, [Number(process.argv[3] || 0.7), Number(process.argv[4] || 1)]);
  console.log(r.n, 'pictures', err, r.o.length, 'notes\n' + r.o.join('\n')); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
