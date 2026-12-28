'use strict';
/* Five vertical films, 1080 x 1920, drawn frame by frame: window.film(id, t). The wheel is the plugin's own (capture.js), the small
   pictures are the plugin's own drawings (quickPictures.js); the type is Archivo, cut to fill its block (weight 900, width 62..125 %). */
const K = require('/extension/app/ui/quickLooks'), L = require('/extension/app/ui/quickPictures'), Q = require('/extension/app/ui/quickPie');
const F = document.getElementById('f'), NS = 'http://www.w3.org/2000/svg', CAP = '/@cap/';
const INK = '#0c0c0e', WHITE = '#ffffff', VIOLET = '#5b2bff', LIME = '#c9ff3c', ORANGE = '#ff5c22', SKY = '#4cc3ff', PINK = '#ff9ed2', YELLOW = '#ffd426', MINT = '#2fe0a0';
let IDX = {}, z = 0, CAPH = 0.7; const els = new Map(), used = new Set(), imgs = new Map(), wide = new Map();
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const out = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k)), inn = (k) => k * k * k, io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const pop = (k) => { if (k <= 0) return 0; if (k >= 1) return 1; return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); }; // a small overshoot
const get = (key, make) => { let e = els.get(key); if (!e) { e = make(); els.set(key, e); F.append(e); } used.add(key); e.style.display = 'block'; e.style.zIndex = ++z; return e; };
const div = () => document.createElement('div');

/* ---------- type that fills a block ---------- */
const probe = document.createElementNS(NS, 'svg'), pt = document.createElementNS(NS, 'text'); probe.style.cssText = 'display:block;visibility:hidden'; probe.append(pt); pt.style.fontSize = '200px';
const vary = (w) => `"wdth" ${w}`;
function widths(s) { let w = wide.get(s); if (!w) { pt.textContent = s; w = [62, 75, 87.5, 100, 112.5, 125].map((v) => { pt.style.fontVariationSettings = vary(v); const b = pt.getComputedTextLength(); return [v, b / 200]; }); wide.set(s, w); } return w; }
/** s inside x, y, w, h: letters as tall as h, as wide as the font goes, the rest by stretching. o: fill, rot, blur, alpha, sx, clip */
function type(key, s, x, y, w, h, o = {}) {
  if (!s || h < 2 || w < 2) return;
  const e = get(`t:${key}`, () => { const g = document.createElementNS(NS, 'svg'); g.append(document.createElementNS(NS, 'text')); return g; }), t = e.firstChild;
  const size = h / CAPH, T = widths(s), want = w * 1.0 / size; let v = 125, got = T[5][1];
  if (want <= T[0][1]) { v = 62; got = T[0][1]; } else for (let i = 0; i < 5; i++) if (want >= T[i][1] && want < T[i + 1][1]) { const k = (want - T[i][1]) / (T[i + 1][1] - T[i][1]); v = mix(T[i][0], T[i + 1][0], k); got = want; }
  if (t.textContent !== s) t.textContent = s;
  t.style.fontSize = `${size}px`; t.style.fontVariationSettings = vary(v.toFixed(1)); t.setAttribute('fill', o.fill || INK);
  t.setAttribute('transform', `translate(${x + w / 2} ${y + h / 2}) rotate(${o.rot || 0}) scale(${(o.scale || 1) * want / got} ${o.scale || 1}) translate(${-got * size / 2} ${h / 2})`);
  e.style.opacity = o.alpha === undefined ? 1 : o.alpha; e.style.filter = o.blur > 0.2 ? `blur(${o.blur}px)` : 'none'; e.style.clipPath = o.clip || 'none';
}
const field = (key, colour, clip) => { const e = get(`f:${key}`, div); e.style.width = '1080px'; e.style.height = '1920px'; e.style.background = colour; e.style.clipPath = clip || 'none'; };
const box = (key, x, y, w, h, colour, r = 0) => { const e = get(`b:${key}`, div); Object.assign(e.style, { width: `${w}px`, height: `${h}px`, background: colour, borderRadius: `${r}px`, transform: `translate(${x}px,${y}px)` }); };
/** a line that rises out of nothing: the block grows from its bottom edge */
const grow = (key, s, x, y, w, h, k, o) => { const q = Math.max(0, k); type(key, s, x, y + h * (1 - q), w, h * q, o); };

/* ---------- the plugin's own pictures ---------- */
const pens = new Map();
function picture(key, ref, t, x, y, w, c, parent) {
  let p = pens.get(key);
  if (!p) {
    const pl = K.player(true), px = c.px || 276; pl.el.width = px; pl.el.height = px * 180 / 276; pl.el.className = ''; p = { pl, s: px / 92 }; pens.set(key, p);
    const v = { '--accent': c.A, '--text': c.T, '--pie-dim': c.G, '--ok': '#34d399', '--warn': '#f5b942' }; Object.keys(v).forEach((k) => pl.el.style.setProperty(k, v[k]));
    if (!parent) els.set(`p:${key}`, pl.el), F.append(pl.el); else parent.append(pl.el);
  }
  const e = p.pl.el, demo = K.demoOf(Q.resolve(ref));
  if (!parent) get(`p:${key}`); else e.style.position = 'absolute';
  Object.assign(e.style, { width: `${w}px`, height: `${w * 180 / 276}px`, transform: `translate(${x}px,${y}px)`, left: 0, top: 0, background: c.bg || 'none' });
  p.pl.play((d) => { d.c.setTransform(p.s, 0, 0, p.s, 0, 0); d.c.clearRect(0, 0, 92, 60); demo(d, ((t % 1) + 1) % 1); });
}

/* ---------- the plugin's own wheel ---------- */
/** state = a name of capture.js; cx, cy, d = where and how big; t plays its small screen */
function wheel(key, state, cx, cy, d, o = {}) {
  const m = IDX[state], s = d / m.w, e = get(`w:${key}`, () => { const g = div(); g.append(div()); return g; }), im = e.firstChild;
  Object.assign(e.style, { width: `${d}px`, height: `${d}px`, transform: `translate(${cx - d / 2}px,${cy - d / 2}px) rotate(${o.rot || 0}deg)`, opacity: o.alpha === undefined ? 1 : o.alpha });
  const img = imgs.get(state); if (im.firstChild !== img) im.replaceChildren(img);
  Object.assign(im.style, { width: '100%', height: '100%', clipPath: o.cut || 'circle(49.05%)' });
  [...e.children].slice(1).forEach((c) => { c.style.display = 'none'; });
  if (m.screen && m.screen.w && o.t !== undefined) {
    const i = /^pull/.test(state) ? 0 : Number(state.split('_').pop()), r = m.refs[i], c = m.screen, k = `${key}:${state}`;
    picture(k, r, o.t, c.x * s, c.y * s, c.w * s, { A: c.A, T: c.T, G: c.G, px: 552 }, e); pens.get(k).pl.el.style.display = 'block';
  }
}
/** the search card (its picture is as wide as the wheel) */
const card = (key, state, x, y, w) => wheel(key, state, x + w / 2, y + w / 2, w, { cut: `inset(2.9% 0.7% ${state === 'q0' ? 38.5 : 59.9}% 0.7% round 4.2%)` });
const round = (t, step, from = 0) => (from + Math.floor(t / step)) % 8;

/* ---------- the last picture, the same in every film ---------- */
function end(t, bg, ink, state, alt) {
  field('end', bg); const a = out(seg(t, 0, 0.45)), b = out(seg(t, 0.1, 0.55));
  wheel('end', state, 540, 1650 + 800 * (1 - out(seg(t, 0.05, 0.8))), 1060, { rot: -60 * (1 - out(seg(t, 0.05, 1))), t: 0.05 + t / 1.9 });
  grow('e1', 'MOE', 60, 250, 960, 300, a, { fill: ink }); grow('e2', 'QUICK', 60, 582, 960, 300, b, { fill: ink });
  if (t > 0.35) { const k = out(seg(t, 0.35, 0.75)); type('e3', 'FOR AFTER EFFECTS', 60, 1000, 960 * k, 62, { fill: alt || ink }); }
}

/* ---------- 1. everything has a picture ---------- */
const WALL = (function () {
  const C = L.COMMANDS.map((c) => `ae:${c[0]}`), E = Object.keys(L.MATCH).map((n) => `fx:${[].concat(L.MATCH[n])[0]}|${n}`), o = [];
  for (let i = 0; i < 77; i++) o.push(i % 4 === 3 ? C[(i * 5) % C.length] : E[(i * 11) % E.length]);
  return [...new Set(o)];
}());
const sprites = new Map();
function sprite(ref, t) {
  const q = Math.floor((((t % 1) + 1) % 1) * 30), k = `${ref}|${q}`; let s = sprites.get(k);
  if (!s) { picture('sprite', ref, q / 30, -5000, 0, 276, { A: LIME, T: WHITE, G: '#6d6d7c' }); s = document.createElement('canvas'); s.width = 276; s.height = 180; s.getContext('2d').drawImage(pens.get('sprite').pl.el, 0, 0); sprites.set(k, s); }
  return s;
}
function wall(t, cols, oy) {
  const e = get('wall', () => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return c; }), g = e.getContext('2d'); g.fillStyle = INK; g.fillRect(0, 0, 1080, 1920);
  const n = 7, w = 1080 / cols, h = w * 0.66; g.imageSmoothingQuality = 'high';
  for (let r = -7; r <= 7; r++) for (let c = -3; c <= 3; c++) {
    const x = 540 + (c - 0.5) * w, y = 960 + (r - 0.5) * h + oy; if (x > 1080 || y > 1920 || x + w < 0 || y + h < 0) continue;
    const i = ((((r + 70) * n + c + 3) * 1) % WALL.length + WALL.length) % WALL.length;
    g.fillStyle = (r + c) & 1 ? '#17171c' : '#101014'; g.fillRect(x, y, w + 1, h + 1); g.drawImage(sprite(WALL[i], t / 1.5 + i * 0.137), x + w * 0.09, y + h * 0.1, w * 0.82, h * 0.8);
  }
}
const PUNCH = [['FRACTAL', 'NOISE', 0, LIME, INK, VIOLET], ['PARTICLE', 'WORLD', 1, ORANGE, INK, WHITE], ['FLIP', 'HORIZONTAL', 2, SKY, INK, WHITE], ['TURBULENT', 'DISPLACE', 7, WHITE, VIOLET, VIOLET]];
function pictures(t) {
  if (t < 2.5) {
    field('a', VIOLET); const up = io(seg(t, 1.2, 1.6)), H = [430, 430, 430];
    const Y = [mix(250, 230, up), mix(710, 390, up), mix(1170, 550, up)], h = mix(430, 140, up);
    ['SEE IT', 'BEFORE', 'YOU CLICK'].forEach((s, i) => grow(`h${i}`, s, 50, Y[i], 980, h, out(seg(t, i * 0.25, i * 0.25 + 0.35)), { fill: i === 1 ? LIME : WHITE }));
    if (t > 1.15) { const k = out(seg(t, 1.2, 1.9)); wheel('a', `pics_${t < 1.75 ? -1 : t < 2.1 ? 7 : 0}`, 540, 1320 + 1300 * (1 - k), 1060, { rot: 80 * (1 - k), t: (t - 1.7) / 1.2 }); }
    return;
  }
  if (t < 6.5) {
    const n = Math.floor(t - 2.5), u = t - 2.5 - n, [a, b, i, bg, ink, alt] = PUNCH[n], k = out(seg(u, 0, 0.32));
    field('b', bg); const ref = IDX.pics_0.refs[i];
    grow('p1', a, 50, 230, 980, 190, k, { fill: ink }); grow('p2', b, 50, 446, 980, 190, out(seg(u, 0.06, 0.4)), { fill: alt === bg ? ink : alt });
    const w = 980 * mix(0.6, 1, pop(seg(u, 0.02, 0.4)));
    box('pc', 540 - w / 2, 1000 - w * 0.34, w, w * 0.68, INK, 34); picture('punch', ref, 0.1 + u * 0.72, 540 - w * 0.47, 1000 - w * 0.307, w * 0.94, { A: LIME, T: WHITE, G: '#6d6d7c', px: 1104 });
    wheel('b', `pics_${i}`, 540, 1880 + 90 * (1 - k), 1060, { t: 0.1 + u * 0.72 });
    return;
  }
  if (t < 9.5) {
    const u = t - 6.5; wall(u, mix(1, 5, io(seg(u, 0, 0.9))), 0 - u * 60);
    const n = Math.min(2, Math.floor((u - 0.75) / 0.75)); if (u < 0.75) return;
    const v = u - 0.75 - n * 0.75, k = out(seg(v, 0, 0.3)), [num, wd, c] = [['164', 'EFFECTS', LIME], ['67', 'COMMANDS', ORANGE], ['16', 'KINDS OF PRESET', SKY]][n], bh = 760 * (n || v > 0.3 ? 1 : k);
    box('band', 0, 960 - bh / 2, 1080, bh, c); grow('n1', num, 50, 630, 980, 430, k, { fill: INK }); grow('n2', wd, 50, 1100, 980, 180, out(seg(v, 0.08, 0.36)), { fill: INK });
    return;
  }
  end(t - 9.5, VIOLET, WHITE, 'pics_0', LIME);
}

/* ---------- 2. say the number: the words do what the command does ---------- */
const SAY = [['BLUR', '40', 0, YELLOW, INK], ['OPACITY', '50', 1, INK, WHITE], ['SCALE', '200', 2, SKY, INK], ['ROTATION', '15', 3, PINK, INK], ['FILL', '#FF5A3C', 4, WHITE, INK]];
function numbers(t) {
  if (t < 1.5) { field('a', ORANGE); ['TYPE', 'THE', 'NUMBER'].forEach((s, i) => grow(`h${i}`, s, 50, 250 + i * 470, 980, 440, out(seg(t, i * 0.25, i * 0.25 + 0.35)), { fill: i === 2 ? WHITE : INK })); return; }
  if (t < 7.75) {
    const n = Math.floor((t - 1.5) / 1.25), u = (t - 1.5) - n * 1.25, [w, v, i, bg, ink] = SAY[n]; field('b', bg);
    const typed = w.slice(0, Math.ceil(seg(u, 0, 0.22) * w.length)), num = v.slice(0, Math.floor(seg(u, 0.2, 0.4) * v.length + 0.001)), go = out(seg(u, 0.5, 0.85));
    const o = { fill: ink }; if (i === 0) o.blur = 26 * go; if (i === 1) o.alpha = 1 - 0.5 * go; if (i === 2) o.scale = 1 + go; if (i === 3) o.rot = 15 * go; if (i === 4) o.fill = go > 0.05 ? '#ff5a3c' : ink;
    const full = typed.length === w.length; // the word keeps the size it will have, letter after letter
    const part = (key, s, whole, x, y, W, h, oo) => { if (!s) return; const T = widths(whole), a = widths(s); type(key, s, x, y, W * a[3][1] / T[3][1], h, oo); };
    if (i === 2) { if (full) type('w', w, 175, 350, 730, 300, o); else part('w', typed, w, 175, 350, 730, 300, o); } else if (i === 3) { if (full) type('w', w, 90, 330, 900, 210, o); else part('w', typed, w, 90, 330, 900, 210, o); } else part('w', typed, w, 50, 250, 980, 420, o);
    if (i === 2) part('v', num, v, 50, 830, 980, 330, { fill: ink }); else part('v', num, v, 50, i === 4 ? 730 : 720, 980, i === 4 ? 260 : 440, { fill: i === 4 ? o.fill : ink });
    const k = out(seg(u, 0.34, 0.62)); if (u > 0.34) card('c', `q${i}`, 50, 1280 + 700 * (1 - k), 980);
    return;
  }
  if (t < 10.5) {
    const u = t - 7.75, bg = ORANGE; field('c', bg); const s = Math.round(24 * io(seg(u, 0.55, 2.1))), st = `pull-${s}`, val = s ? (IDX[st].val || '') : '';
    if (u < 0.6 || !/\d/.test(val)) { grow('p1', 'OR', 50, 230, 980, 200, out(seg(u, 0, 0.3)), { fill: INK }); grow('p2', 'PULL IT', 50, 456, 980, 200, out(seg(u, 0.1, 0.4)), { fill: WHITE }); }
    else type('pv', val.replace(/\D/g, ''), 50, 230, 980, 426, { fill: WHITE });
    const k = out(seg(u, 0, 0.5)); wheel('c', st, 540, 1290 + 1000 * (1 - k), 1060, { t: 0.5 });
    return;
  }
  end(t - 10.5, ORANGE, INK, 'pull-0', WHITE);
}

/* ---------- 3. five looks ---------- */
const LOOK = [['LIVE SCREEN', 'l-screen', LIME, INK], ['FAN', 'l-fan', MINT, INK], ['LAMP', 'l-light', SKY, INK], ['TIMELINE', 'l-playhead', YELLOW, INK], ['HALO', 'l-halo', '#ff4d6d', WHITE]];
function looks(t) {
  if (t < 1.25) { field('a', INK); type('five', '5', 120, mix(300, 230, out(seg(t, 0, 0.5))), 840, 980 * out(seg(t, 0, 0.35)) + 1, { fill: LIME }); grow('lk', 'LOOKS', 50, 1290, 980, 330, out(seg(t, 0.25, 0.6)), { fill: WHITE }); return; }
  if (t < 9.25) {
    const n = Math.floor((t - 1.25) / 1.6), u = t - 1.25 - n * 1.6, [name, st, bg, ink] = LOOK[n], k = out(seg(u, 0, 0.5)), off = out(seg(u, 0, 0.3));
    if (n) field('b0', LOOK[n - 1][2]); else field('b0', INK);
    field('b', bg, `inset(${1920 * (1 - off)}px 0 0 0)`); // the next colour comes from under
    const i = u < 0.42 ? -1 : round(u - 0.42, 0.15, n);
    grow('nm', name, 50, 250, 980, 330, out(seg(u, 0.08, 0.42)), { fill: ink }); type('no', `${n + 1}`, 50, 1720, 60, 90, { fill: ink });
    wheel('l', `${st}_${i}`, 540, 1190 + 1300 * (1 - k), 1060, { rot: (n % 2 ? -1 : 1) * 110 * (1 - k), t: 0.3 + u / 2 });
    return;
  }
  end(t - 9.25, INK, WHITE, 'l-screen_0', LIME);
}

/* ---------- 4. one key ---------- */
const MENU = [].concat(...Object.values(L.EFFECTS).map((o) => Object.keys(o)));
function menus(t, on) {
  const e = get('menus', () => { const g = div(); g.style.cssText += 'width:1080px;height:1920px;overflow:hidden;font:600 34px/54px Arch;white-space:nowrap'; for (let c = 0; c < 3; c++) { const q = div(); q.style.cssText = 'position:absolute;width:350px;overflow:hidden'; q.style.left = `${24 + c * 356}px`; q.innerHTML = Array.from({ length: 230 }, (_, i) => `<div>${MENU[(i * 7 + c * 41) % MENU.length]} ›</div>`).join(''); g.append(q); } return g; });
  e.style.color = on; [...e.children].forEach((q, c) => { const y = (c % 2 ? -1 : 1) * (260 * t + 900 * t * t); q.style.transform = `translateY(${-4200 - y}px)`; });
}
const ON = [['KEYFRAMES?', 'k-keys', VIOLET, WHITE, 0], ['TEXT?', 'k-text', ORANGE, INK, 0], ['NOTHING?', 'k-none', PINK, INK, 1]];
function onekey(t) {
  if (t < 2) { field('a', INK); menus(t, '#56565f'); ['STOP', 'DIGGING'].forEach((s, i) => { const k = out(seg(t, 0.3 + i * 0.3, 0.65 + i * 0.3)); if (k > 0.01) { box(`hb${i}`, 0, 560 + i * 420, 1080 * k, 400, i ? LIME : WHITE); grow(`h${i}`, s, 50, 600 + i * 420, 980, 320, k, { fill: INK }); } }); return; }
  if (t < 3.75) {
    const u = t - 2; field('b', LIME); const go = u > 1.1, d = go ? 26 * (1 - out(seg(u, 1.1, 1.4))) : 0;
    [['CTRL', 0], ['SHIFT', 0.25], ['SPACE', 0.5]].forEach(([s, at], i) => { const k = pop(seg(u, at, at + 0.3)); if (u < at) return; const y = 240 + i * 480, w = 980 * k, x = 540 - w / 2; box(`kb${i}`, x, y + 34, w, 420, '#000', 70); box(`k${i}`, x + 0, y + d, w, 420, '#26262c', 70); type(`kt${i}`, s, 540 - w * 0.41, y + 95 + d, w * 0.82, 230 * Math.min(1, k), { fill: WHITE }); });
    return;
  }
  if (t < 5.25) {
    const u = t - 3.75; field('b', LIME); const k = pop(seg(u, 0, 0.4)); grow('e1', 'EIGHT', 50, 230, 980, 200, out(seg(u, 0.05, 0.35)), { fill: INK }); grow('e2', 'ONE MOVE AWAY', 50, 456, 980, 130, out(seg(u, 0.15, 0.45)), { fill: INK });
    wheel('m', `k-layer_${u < 0.55 ? -1 : round(u - 0.55, 0.12)}`, 540, 1220, 1060 * k, { rot: 40 * (1 - k), t: 0.55 }); return;
  }
  if (t < 9.3) {
    const n = Math.floor((t - 5.25) / 1.35), u = t - 5.25 - n * 1.35, [q, st, bg, ink, land] = ON[n], k = out(seg(u, 0, 0.4)); field('c', bg);
    grow('q', q, 50, 250, 980, 310, out(seg(u, 0, 0.32)), { fill: ink });
    const i = u < 0.3 ? -1 : u < 0.72 ? (land + 5 + Math.floor((u - 0.3) / 0.14)) % 8 : land; wheel('c', `${st}_${i}`, 540, 1190, 1060 * mix(0.86, 1, k), { rot: 24 * (1 - k), t: 0.05 + Math.max(0, u - 0.72) * 1.1 }); return;
  }
  end(t - 9.3, LIME, INK, 'k-text_0', INK);
}

/* ---------- 5. your eight ---------- */
const EIGHT = ['BLUR', 'PRE-COMPOSE', 'GLOW', 'NULL', 'FILL', 'MASK', 'SHADOW', 'FLIP'], TINT = [PINK, YELLOW, SKY, LIME, ORANGE, MINT, WHITE, PINK];
function eight(t) {
  if (t < 1.25) { field('a', PINK); grow('y', 'YOUR', 50, 250, 980, 330, out(seg(t, 0, 0.35)), { fill: INK }); type('8', '8', 110, 640, 860, 1010 * out(seg(t, 0.25, 0.65)) + 1, { fill: WHITE }); return; }
  if (t < 6.25) {
    const u = t - 1.25, first = seg(u, 0, 0.5), n = u < 0.5 ? 0 : Math.min(8, 1 + Math.floor((u - 0.5) / 0.5)), v = u < 0.5 ? u : u - 0.5 - (n - 1) * 0.5;
    field('b', n ? TINT[n - 1] : PINK);
    if (n) { type('nm', EIGHT[n - 1], 50, 250, 980, 330 * out(seg(v, 0, 0.28)) + 1, { fill: INK }); type('ct', `${n}`, 50, 1700, 70, 110, { fill: INK }); }
    else grow('nm0', 'PICK THEM', 50, 250, 980, 330, out(seg(v, 0, 0.3)), { fill: INK });
    const hit = n ? 1 - out(seg(v, 0, 0.3)) : 0; wheel('w', n ? `mine${n}_${v < 0.38 ? n - 1 : -1}` : 'mine1_-1', 540, 1190 + 1300 * (1 - out(first)), 1060 * (1 + 0.05 * hit), { rot: 60 * (1 - out(first)) - 5 * hit, t: 0.3 + v }); return;
  }
  if (t < 8.75) {
    const u = t - 6.25; field('c', INK); ['SAME PLACE', 'EVERY TIME'].forEach((s, i) => grow(`s${i}`, s, 50, 230 + i * 210, 980, 185, out(seg(u, i * 0.25, i * 0.25 + 0.35)), { fill: i ? PINK : WHITE }));
    const i = Math.floor(u / 0.3) % 8; wheel('w', `mine_${[0, 4, 2, 6, 1, 5, 3, 7, 0][i]}`, 540, 1250, 1060, { t: 0.2 + (u % 0.3) }); return;
  }
  end(t - 8.75, PINK, INK, 'mine_0', INK);
}

const FILMS = { pictures: [pictures, 11.5], numbers: [numbers, 12.5], looks: [looks, 11.25], onekey: [onekey, 11.3], eight: [eight, 10.75] };
/* what is heard, and when: cut (a new colour), hit (a word lands), tick (a slice, a letter), turn (the wheel comes in), end */
const at = (n, a, d) => Array.from({ length: n }, (_, i) => a + i * d), ev = (kind, l) => l.map((t) => [Number(t.toFixed(3)), kind]), flat = (l) => [].concat(...l);
window.SOUND = {
  pictures: flat([ev('hit', [0, 0.25, 0.5]), ev('turn', [1.2]), ev('tick', [1.75, 2.1]), ev('cut', at(4, 2.5, 1)), ev('turn', [6.5]), ev('hit', at(3, 7.25, 0.75)), ev('end', [9.5])]),
  numbers: flat([ev('hit', [0, 0.25, 0.5]), ...at(5, 1.5, 1.25).map((t) => flat([ev('cut', [t]), ev('tick', [0.04, 0.09, 0.14, 0.19, 0.28, 0.35].map((x) => t + x)), ev('hit', [t + 0.5])])), ev('cut', [7.75]), ev('tick', at(14, 8.42, 0.1)), ev('end', [10.5])]),
  looks: flat([ev('hit', [0, 0.25]), ...at(5, 1.25, 1.6).map((t) => flat([ev('cut', [t]), ev('tick', at(8, t + 0.42, 0.15))])), ev('end', [9.25])]),
  onekey: flat([ev('hit', [0.3, 0.6, 2, 2.25, 2.5]), ev('cut', [3.1]), ev('turn', [3.75]), ev('tick', at(7, 4.3, 0.12)), ...at(3, 5.25, 1.35).map((t) => flat([ev('cut', [t]), ev('tick', [t + 0.3, t + 0.44, t + 0.58]), ev('hit', [t + 0.72])])), ev('end', [9.3])]),
  eight: flat([ev('hit', [0, 0.25]), ev('turn', [1.25]), ev('hit', at(8, 1.75, 0.5)), ev('cut', [6.25]), ev('tick', at(8, 6.25, 0.3)), ev('end', [8.75])])
};
window.FILMS = Object.keys(FILMS).map((k) => [k, FILMS[k][1]]);
window.film = (id, t) => { z = 0; used.clear(); FILMS[id][0](t); els.forEach((e, k) => { if (!used.has(k)) e.style.display = 'none'; }); };
window.ready = (async () => {
  F.append(probe); IDX = await (await fetch(`${CAP}index.json`)).json(); await document.fonts.load('900 100px Arch'); await document.fonts.ready;
  const c = document.createElement('canvas').getContext('2d'); c.font = '900 1000px Arch'; CAPH = c.measureText('H').actualBoundingBoxAscent / 1000;
  await Promise.all(Object.keys(IDX).map((k) => { const i = new Image(); i.decoding = 'sync'; i.style.cssText = 'display:block;width:100%;height:100%'; i.src = `${CAP}${k}.png`; imgs.set(k, i); return i.decode(); }));
})();
