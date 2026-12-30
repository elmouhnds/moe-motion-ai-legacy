'use strict';
/** The words of the 3D films: transparent pictures, 30 a second. node words.js <out> <film...> */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), OUT = process.argv[2], S = process.env.MOE_SCR;
const END = (a, L, c = 'end') => [a, L + 1, ['MOE Quick'], c];
const W = {
  open: { L: 8.6, w: [[0.25, 1.75, ['One shortcut.']], [2.35, 6.45, ['Eight tools,', 'under your hand.']], END(6.75, 8.6)] },
  pull: { L: 8, w: [[0.45, 4.8, ['Pull out the number.'], 'top'], [5.0, 6.35, ['Let go. Done.'], 'top'], END(6.6, 8, 'end up')] },
  type: { L: 8.8, w: [[0.3, 4.9, ['Or just type it.']], [5.35, 6.8, ['In Arabic too.']], END(7.1, 8.8)] },
  knows: { L: 8.6, w: [[0.45, 3.35, ['It sees what', 'you selected.'], 'top'], [3.85, 6.7, ['And brings', 'the right eight.'], 'top'], END(7.0, 8.6, 'end up')] },
  pro: { L: 9.2, w: [[0.4, 1.5, ['One press.'], 'top'], [1.75, 4.4, ['Layers get', 'real depth.'], 'top'], [4.95, 7.3, ['Layers line up', 'by themselves.'], 'top'], END(7.6, 9.2, 'end up')] },
  yours: { L: 8, w: [[0.35, 2.3, ['In black.']], [2.75, 4.4, ['In light.']], [4.85, 6.15, ['In midnight.']], END(6.4, 8)] }
};
module.exports = W;
if (require.main === module) (async () => {
  const b = await chromium.launch(); const font = fs.readFileSync(path.join(S, 'sora600.ttf')).toString('base64');
  await Promise.all(process.argv.slice(3).map(async (f) => {
    const p = await b.newPage({ viewport: { width: 1080, height: 620 } }); fs.mkdirSync(`${OUT}/${f}`, { recursive: true });
    await p.setContent(`<style>@font-face{font-family:S;src:url(data:font/ttf;base64,${font})}*{margin:0}body{width:1080px;height:620px;background:transparent;font-family:S;color:#20153f;text-align:center;-webkit-font-smoothing:antialiased}.b{position:absolute;left:0;right:0;letter-spacing:-.045em;line-height:1.1;font-size:104px;top:210px}.b.two{top:170px}.b.top{font-size:86px;top:150px;line-height:1.12}.b.top.two{top:120px}.b.end{font-size:124px;top:170px}.b.end.up{top:104px}.s{font-size:42px;letter-spacing:-.02em;color:#5b4d80;margin-top:14px}i{font-style:normal;display:inline-block;will-change:transform}</style><body></body>`);
    await p.evaluate(async (w) => { await document.fonts.load('80px S'); w.forEach(([a, z, l, c = '']) => { const d = document.createElement('div'); d.className = `b ${c} ${l.length > 1 ? 'two' : ''}`; d.innerHTML = l.map((x) => `<div>${x.split(' ').map((q) => `<i>${q}</i>`).join(' ')}</div>`).join('') + (c.startsWith('end') ? '<div class="s"><i>for After Effects</i></div>' : ''); d.dataset.a = a; d.dataset.z = z; document.body.append(d); });
      window.at = (t) => document.querySelectorAll('.b').forEach((d) => { const a = +d.dataset.a, z = +d.dataset.z; d.style.display = t >= a && t < z + .3 ? '' : 'none'; d.querySelectorAll('i').forEach((e, i) => { const k = Math.max(0, Math.min(1, (t - a - i * .07) / .6)), o = 1 - (1 - k) ** 4, q = Math.max(0, Math.min(1, (t - z - i * .02) / .24)); e.style.opacity = Math.min(1, k * 2.2) * (1 - q); e.style.transform = `translateY(${(1 - o) * 60 - q * q * 34}px)`; e.style.filter = k < 1 || q > 0 ? `blur(${(1 - o) * 14 + q * 10}px)` : 'none'; }); }); }, W[f].w);
    const N = Math.round(W[f].L * 30); let last = null, lk = '';
    for (let i = 0; i < N; i++) { const t = i / 30; const st = W[f].w.map(([a, z, l]) => (t < a || t >= z + .3 ? 0 : t > a + 1.3 && t < z ? 1 : `x${i}`)).join(); const file = `${OUT}/${f}/${String(i).padStart(4, '0')}.png`; if (last && st === lk) fs.copyFileSync(last, file); else { await p.evaluate((t) => window.at(t), t); await p.screenshot({ path: file, omitBackground: true }); } last = file; lk = st; }
  })); await b.close();
})();
