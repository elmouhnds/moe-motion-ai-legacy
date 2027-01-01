'use strict';
/**
 * MOE Quick, moving from one thing to the next (v1.46, docs/features/QUICK_SMOOTH.md): the wheel, its settings, the search, the Pro side and a command that runs, frame by frame.
 *   node tools/audit-smooth.js [slow] [--pr]      slow = how many times slower than this machine (4); --pr = MOE Quick for Premiere Pro, on its own stand-in
 * The page is the installed one on the After Effects mock (win-check/page-ae.js); Windows' cut is played: it lands CUT ms after the page asks, hiding HIDE ms after.
 * Two screens whose words are seen on each other are one too (v1.54).
 * A finding: a bare spot (the window is there and nothing is drawn on it), or a frame that waited longer than LONG ms. Never an After Effects result.
 */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const SLOW = Number(process.argv[2]) || 4, PR = process.argv.includes('--pr'), CUT = 45, HIDE = 12, LONG = 100;
const { TMP } = require(PR ? './audit-premiere' : './win-check/page-ae');

/** In the page: what the helper does, late, and an eye on every frame. */
function eye([CUT, HIDE, PR]) {
  const S = window.__eye = { cut: null, on: true, frames: [], bare: [], twice: {}, step: '' }, box = (s) => s.split(';').map((p) => p.split(',').map(Number));
  let q = Promise.resolve();
  window.__bus = (t, d) => { d = String(d); if (!/window$/.test(t)) return; const m = /^(\w+) ?(.*)$/.exec(d); q = q.then(() => new Promise((ok) => setTimeout(() => {
    if (m[1] === 'shape') S.cut = m[2] === 'all' ? null : box(m[2]); if (m[1] === 'hide' || m[1] === 'park') S.on = false; if (m[1] === 'ready') S.on = !window.__app.quickParked; ok();
  }, m[1] === 'shape' ? CUT : HIDE))); setTimeout(() => window.__in(`tv.madtomato.moe.${PR ? 'quickpr' : 'quick'}.heard`, 'ok'), 6); };
  const inside = (x, y, b, r) => { if (x < b.left || x > b.right || y < b.top || y > b.bottom) return false; const dx = Math.max(b.left + r - x, x - b.right + r, 0), dy = Math.max(b.top + r - y, y - b.bottom + r, 0); return Math.hypot(dx, dy) <= r + 1.5; };
  let was = performance.now();
  const look = (now) => {
    S.frames.push([S.step, now - was]); was = now;
    // v1.54 how much of each screen's words is seen now: two of them at once is a double picture
    const seen = (e) => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none') return 0; o *= Number(c.opacity); } return o; };
    const words = [...document.querySelectorAll('.pie-ov .pie-slot .pie-l, .qs .qs-tabs, .pro-pick .pro-h')].reduce((m, e) => m.set(e.closest('.pie-ov, .qs, .pro-pick'), Math.max(m.get(e.closest('.pie-ov, .qs, .pro-pick')) || 0, seen(e))), new Map());
    const box = document.querySelector('.pro-pick'), under = (el) => box && el.classList.contains('pie-ov') && (el.classList.contains('gone') || !box.classList.contains('gone')) && !/rgba/.test(getComputedStyle(box).backgroundColor); // behind a solid page
    const two = [...words.entries()].filter(([el, o]) => o > 0.2 && !under(el)).length;
    if (S.on && S.step && two > 1) S.twice[S.step] = (S.twice[S.step] || 0) + 1;
    // the window's own ground is only seen if it is another colour than the card's
    const rgb = (c) => c.match(/\d+/g).slice(0, 3).map(Number), t = document.createElement('i'); t.style.color = 'var(--bg-raised)'; document.body.append(t); const G = rgb(getComputedStyle(document.body).backgroundColor), want = rgb(getComputedStyle(t).color); t.remove();
    if (S.on && S.cut && G.some((v, i) => Math.abs(v - want[i]) > 6)) {
      const P = [...document.querySelectorAll('.pie-ring .pie-disc, .pie-centre, .pie-x, .pie-set, .pie-res, .qk-done, .qs, .pro-pick')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => { const b = e.getBoundingClientRect(), c = getComputedStyle(e); return [b, e.classList.contains('pie-disc') ? b.width / 2 : Math.min(Math.max(parseFloat(c.borderTopLeftRadius) || 0, parseFloat(c.borderBottomLeftRadius) || 0), b.width / 2, b.height / 2)]; });
      let n = 0, spots = []; for (let x = 5; x < innerWidth; x += 10) for (let y = 5; y < innerHeight; y += 10) { if (!S.cut.some(([l, t, w, h, r]) => inside(x, y, { left: l + 3, top: t + 3, right: l + w - 3, bottom: t + h - 3 }, Math.max(0, r - 1.5) ))) continue; if (!P.some(([b, r]) => inside(x, y, b, r))) { n++; if (spots.length < 3) spots.push(`${x},${y}`); } }
      if (n > 3) S.bare.push([S.step, n, spots.join(' ')]);
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

(async () => {
  const b = await chromium.launch(), bad = [];
  for (const theme of ['black', 'light']) {
    const p = await b.newPage({ viewport: { width: 330, height: 344 } }); p.on('pageerror', (e) => bad.push(`${theme}: ${e.message}`));
    await p.goto(`file://${TMP}/quick.html#v=1&a=1&ui=${encodeURIComponent(JSON.stringify({ quick: { theme } }))}`); await p.waitForFunction(() => window.__app && document.querySelector('.pie-disc')); await p.waitForTimeout(700);
    await p.evaluate(eye, [CUT, HIDE, PR]); await p.evaluate(() => { window.__app.showQuick(); }); await p.waitForTimeout(400);
    const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    const again = async () => { await p.evaluate(() => { const a = window.__app; a.quickParked = false; a.showQuick({ still: true }); a.quickShape && a.quickShape(); window.__eye.on = true; }); await p.waitForTimeout(500); };
    const step = async (name, f, ms = 450) => { await p.evaluate((n) => { window.__eye.step = n; }, name); await f(); await p.waitForTimeout(ms); await p.evaluate(() => { window.__eye.step = ''; }); await p.waitForTimeout(60); };
    const at = (i, r = 105) => [165 + r * Math.sin(i * Math.PI / 4), 172 - r * Math.cos(i * Math.PI / 4)];
    await p.mouse.move(165, 172);
    await step('round the slices', async () => { for (let k = 0; k <= 48; k++) await p.mouse.move(...at(k / 3)); }, 200);
    await p.mouse.move(165, 172);
    await step('settings', () => p.click('.pie-set:not(.pie-pro)'));
    for (const t of ['open', 'slices', 'about', 'look']) await step(`tab ${t}`, () => p.click(`[data-key=qs-tab-${t}]`), 200);
    await step('another look', () => p.click('[data-key=qs-l-fan]'), 250); await step('the look back', () => p.click('[data-key=qs-l-screen]'), 250);
    await step('back to the wheel', () => p.click('[data-key=qs-back]'));
    await step('Pro', () => p.click('.pie-pro')); await step('the eight', () => p.click('.pie-set:not(.pie-pro)')); await step('back from the eight', () => p.keyboard.press('Escape')); await step('Pro off', () => p.click('.pie-pro'));
    if (PR) { await step('right click', () => p.mouse.click(...at(2), { button: 'right' })); await step('a tool picked', () => p.click('.qc-t')); await p.mouse.move(165, 172); }
    await step('search', () => p.mouse.click(165, 172)); await step('a letter', () => p.keyboard.type('b')); await step('fewer', () => p.keyboard.type('lur 4')); await step('one', () => p.keyboard.type('0 zz')); await step('nothing typed', async () => { for (let i = 0; i < 9; i++) await p.keyboard.press('Backspace'); });
    await again(); await p.mouse.move(165, 172);
    await step('a command', () => p.keyboard.press('1'), 2600);
    const r = await p.evaluate(() => window.__eye); const names = [...new Set(r.frames.map((f) => f[0]).filter(Boolean))];
    for (const n of names) { const f = r.frames.filter((x) => x[0] === n).map((x) => x[1]), worst = Math.max(...f), bare = r.bare.filter((x) => x[0] === n); console.log(`${theme.padEnd(6)} ${n.padEnd(20)} worst frame ${worst.toFixed(0).padStart(4)} ms${bare.length ? ` · bare in ${bare.length} frames (${Math.max(...bare.map((x) => x[1]))} spots, ${bare[0][2]})` : ''}`); if (worst > LONG) bad.push(`${theme} ${n}: a frame of ${worst.toFixed(0)} ms`); if (bare.length) bad.push(`${theme} ${n}: bare in ${bare.length} frames`); }
    for (const [n, k] of Object.entries(r.twice)) bad.push(`${theme} ${n}: two screens on each other in ${k} frames`);
    await p.close();
  }
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`MOE Quick, from one thing to the next (${SLOW} times slower): ${bad.length} findings`); bad.forEach((x) => console.log(` x ${x}`)); process.exitCode = bad.length ? 1 : 0;
})();
