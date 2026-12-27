/* The whole library on the page: DEMO, player's pen and the pictures are the wheel's own files (mk.py puts them above this). */
(function () {
  var ARG = { layer: 'محتاج لير', comp: 'محتاج كومب مفتوح', keys: 'محتاج كيفريمات', text: 'محتاج لير تيكست', any: 'بيشتغل في أي وقت' };
  var CAT = { 'Blur & Sharpen': 'بلر', 'Color Correction': 'ألوان', Distort: 'تشويه', Generate: 'توليد', 'Noise & Grain': 'نويز', Perspective: 'عمق', Simulation: 'محاكاة', Stylize: 'ستايل', Time: 'وقت', Transition: 'انتقالات', Keying: 'كروما', Matte: 'ماسك' };
  var all = [], root = document.getElementById('gal'), grid = document.getElementById('gg'), chips = document.getElementById('gc'), box = document.getElementById('gq'), none = document.getElementById('gn');
  function old() { LIB.BASE.forEach(function (c) { all.push({ g: 'cmd', n: c[1], k: c[2], need: c[4], f: DEMO[c[0]], ref: 'ae:' + c[0], was: 1, w: c[0] }); }); }
  LIB.COMMANDS.forEach(function (c) { all.push({ g: c[6] ? 'more' : 'cmd', n: c[1], k: c[2], need: c[4], f: c[5], ref: 'ae:' + c[0], w: c[0] }); });
  Object.keys(LIB.EFFECTS).forEach(function (cat) { Object.keys(LIB.EFFECTS[cat]).forEach(function (n) { all.push({ g: cat, n: n, need: 'layer', f: LIB.EFFECTS[cat][n][1], ref: 'fx:PV ' + n + '|' + n, w: cat }); }); });
  all.push({ g: 'fx0', n: 'Any other effect', need: 'layer', f: LIB.FAMILY[''][1], w: 'plugin third party إفكت تاني' });
  LIB.PRESETS.forEach(function (p) { all.push({ g: 'pr', n: p[1], need: 'layer', f: p[3], w: 'preset بريسيت' }); });
  old();
  var G = [['', 'الكل'], ['cmd', 'أوامر'], ['more', 'أوامر جديدة'], ['pr', 'بريسيتات']].concat(Object.keys(CAT).map(function (k) { return [k, CAT[k]]; }));
  var cur = '', slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches, seen = new Set(), io = new IntersectionObserver(function (E) { E.forEach(function (e) { var t = e.target.tile; if (e.isIntersecting) { seen.add(t); if (!t.p) { t.p = player(true); t.shot.appendChild(t.p.el); } t.p.at(t.f, 0.55); } else seen.delete(t); }); }, { rootMargin: '80px' });
  all.forEach(function (t) {
    var b = document.createElement(t.ref ? 'button' : 'div'); b.className = 'gt'; b.dir = 'ltr'; b.tile = t; t.el = b;
    t.shot = document.createElement('span'); t.shot.className = 'gs'; b.appendChild(t.shot);
    var n = document.createElement('b'); n.textContent = t.n; b.appendChild(n);
    var m = document.createElement('small'); m.dir = t.k ? 'ltr' : 'rtl'; m.textContent = t.k ? t.k.split('+').join(' ') : t.was ? 'موجودة من قبل' : ARG[t.need]; b.appendChild(m);
    if (t.ref) { b.title = 'حطّها على العجلة. ' + ARG[t.need]; b.addEventListener('click', function () { window.dispatchEvent(new CustomEvent('put', { detail: t })); }); }
    b.addEventListener('pointerenter', function () { t.hot = 1; t.t0 = performance.now(); }); b.addEventListener('pointerleave', function () { t.hot = 0; if (slow && t.p) t.p.at(t.f, 0.55); });
    grid.appendChild(b); io.observe(b);
  });
  function filter() {
    var q = box.value.trim().toLowerCase(), n = 0;
    all.forEach(function (t) { var ok = (!cur || t.g === cur) && (!q || (t.n + ' ' + t.w + ' ' + (CAT[t.g] || '')).toLowerCase().indexOf(q) >= 0); t.el.hidden = !ok; if (ok) n++; });
    none.hidden = n > 0; [].forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', String(c.dataset.g === cur)); });
  }
  G.forEach(function (g) { var c = document.createElement('button'); c.dataset.g = g[0]; c.textContent = g[1] + ' ' + all.filter(function (t) { return !g[0] || t.g === g[0]; }).length; c.addEventListener('click', function () { cur = g[0]; filter(); }); chips.appendChild(c); });
  box.addEventListener('input', filter); filter();
  /* the tiles in sight play together, a few milliseconds of drawing a frame, so the page stays light */
  var ring = [], at = 0;
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop); if (document.hidden) return;
    if (at >= ring.length) { ring = Array.from(seen); at = 0; }
    var t0 = performance.now(); while (at < ring.length && performance.now() - t0 < 7) { var t = ring[at++]; if (t.p && !t.el.hidden && (!slow || t.hot)) t.p.at(t.f, (now % 2200) / 2200 > 0.8 ? 0.999 : (now % 2200) / 2200 / 0.8); }
  });
  window.LIBN = all.length;
}());
