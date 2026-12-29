/* The whole library on the page, before and after. LIBN comes from lib.js: the drawings are the plugin's own code. */
(function () {
  var N = window.LIBN, grid = document.getElementById('gg'), chips = document.getElementById('gc'), box = document.getElementById('gq'), none = document.getElementById('gn'), ba = document.getElementById('gba');
  var G = [['', 'الكل'], ['commands', 'أوامر'], ['effects', 'إفكتات'], ['colour', 'ألوان'], ['presets', 'بريستس الأفتر'], ['out', 'من بره']], cur = '', after = true;
  var slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches, seen = new Set(), show = function (t, k) { var f = N.demo(t.id, after); if (f) (after ? t.l : t.p).at(f, k); return f; };
  function still(t) { t.shot.classList.toggle('lens', after); t.shot.classList.toggle('none', !show(t, 0.75)); }
  var io = new IntersectionObserver(function (E) { E.forEach(function (e) { var t = e.target.tile; if (e.isIntersecting) { seen.add(t); if (!t.p) { t.p = N.player(true); t.l = N.lens(); t.shot.append(t.p.el, t.l.el); } still(t); } else seen.delete(t); }); }, { rootMargin: '80px' });
  N.hero(N.LAYERS[0]);
  N.items.forEach(function (t) {
    var can = !/^(pk|ex):/.test(t.id), b = document.createElement(can ? 'button' : 'div'); b.className = 'gt'; b.dir = 'ltr'; b.tile = t; t.el = b;
    t.shot = document.createElement('span'); t.shot.className = 'gs'; b.appendChild(t.shot);
    var n = document.createElement('b'); n.textContent = t.n; b.appendChild(n);
    if (t.fresh) { var m = document.createElement('small'); m.dir = 'rtl'; m.textContent = 'جديد'; b.appendChild(m); }
    if (can) { b.title = 'حطّها على العجلة'; b.addEventListener('click', function () { window.dispatchEvent(new CustomEvent('put', { detail: { ref: t.id, n: t.n, g: t.g === 'out' ? 'out' : t.fresh ? 'more' : '' } })); }); }
    b.addEventListener('pointerenter', function () { t.hot = 1; }); b.addEventListener('pointerleave', function () { t.hot = 0; if (slow && t.p) still(t); });
    grid.appendChild(b); io.observe(b);
  });
  function filter() {
    var q = box.value.trim().toLowerCase(), n = 0;
    N.items.forEach(function (t) { var ok = (!cur || t.g === cur) && (!q || (t.n + ' ' + (t.c || '') + ' ' + G.filter(function (g) { return g[0] === t.g; })[0][1]).toLowerCase().indexOf(q) >= 0); t.el.hidden = !ok; if (ok) n++; });
    none.hidden = n > 0; [].forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', String(c.dataset.g === cur)); });
  }
  G.forEach(function (g) { var c = document.createElement('button'); c.dataset.g = g[0]; c.textContent = g[1] + ' ' + N.items.filter(function (t) { return !g[0] || t.g === g[0]; }).length; c.addEventListener('click', function () { cur = g[0]; filter(); }); chips.appendChild(c); });
  [['دلوقتي', false], ['الجديد', true]].forEach(function (x) { var c = document.createElement('button'); c.textContent = x[0]; c.setAttribute('aria-pressed', String(x[1] === after)); c.addEventListener('click', function () { after = x[1]; [].forEach.call(ba.children, function (y) { y.setAttribute('aria-pressed', String(y === c)); }); seen.forEach(still); }); ba.appendChild(c); });
  window.addEventListener('hero', function (e) { N.hero(N.LAYERS[e.detail]); seen.forEach(still); });
  box.addEventListener('input', filter); filter();
  /* the tiles in sight play on one clock, a few milliseconds of drawing a frame, so the page stays light */
  var ring = [], at = 0;
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop); if (document.hidden) return;
    if (at >= ring.length) { ring = Array.from(seen); at = 0; }
    var t0 = performance.now(), k = (now % 2500) / 2500; while (at < ring.length && performance.now() - t0 < 7) { var t = ring[at++]; if (t.p && !t.el.hidden && (!slow || t.hot)) show(t, k); }
  });
}());
