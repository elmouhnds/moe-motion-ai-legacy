'use strict';
/* MOE Quick over a picture being made, in the wheel's own light (violet, rose, peach). window.film(id, t).
   The wheel, its search, its settings and its lists are the plugin's own page (capture.js). The picture behind (a sample comp), the timeline and
   what a command does to them are drawings: never an After Effects result. */
const K = require('/extension/app/ui/quickLooks'), A = require('/extension/app/ui/actions');
const F = document.getElementById('f'), CAP = '/@cap/'; let IDX = {}; const pics = new Map();
const cl = (v) => Math.max(0, Math.min(1, v)), seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const out = (k) => 1 - Math.pow(1 - k, 4), sine = (k) => 0.5 - Math.cos(Math.PI * k) / 2, io = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - Math.pow(-2 * k + 2, 3) / 2);
const inout = (t, a, b, i = 0.25, o = 0.25) => sine(seg(t, a, a + i)) * (1 - sine(seg(t, b - o, b)));
const path = (t, keys, e = sine) => { let i = 0; while (i < keys.length - 1 && t >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; if (!b || t <= a[0]) return a[1]; return mix(a[1], b[1], e(seg(t, a[0], b[0]))); };
const el = (p, html, css, cls = '') => { const d = document.createElement('div'); d.className = `ab ${cls}`; d.innerHTML = html || ''; d.style.cssText = css || ''; p.append(d); return d; };

/* ---------- the picture being made: one place at three hours, in layers ---------- */
const PAL = {
  dusk: { sky: ['#191236', '#4b2a78', '#c0648f', '#ffb58f'], sun: ['#ffe6cf', '#ffb08a'], sunY: 1010, d: [['#8a4683', '#5c2c6b'], ['#5b2a66', '#341a4c'], ['#2c1640', '#120a22']], cloud: '#ffd3c2' },
  dawn: { sky: ['#27325f', '#5e6fa8', '#e2a3a6', '#ffe0bd'], sun: ['#fffaf0', '#ffdca8'], sunY: 1080, d: [['#a8748f', '#7a5580'], ['#6f4f7b', '#46365f'], ['#3a2f55', '#1b1833']], cloud: '#fff1e4' },
  night: { sky: ['#070817', '#141a42', '#333071', '#6a4a92'], sun: ['#f4f1ff', '#c9c2f4'], sunY: 900, d: [['#352c66', '#231d4a'], ['#211a44', '#130f2c'], ['#0f0c24', '#06050f']], cloud: '#a99be0' }
};
let ids = 0;
function Scene(parent, pal, word) {
  const p = PAL[pal], n = ++ids, r = el(parent, '', 'overflow:hidden', 'full'), svg = (s) => el(r, `<svg class="ab full" viewBox="0 0 1080 1920">${s}</svg>`, '', 'full'), L = {};
  const G = (id, c, a = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${a}>${c.map((x, i) => `<stop offset="${i / (c.length - 1)}" stop-color="${x}"/>`).join('')}</linearGradient>`;
  L.sky = svg(`<defs>${G(`s${n}`, p.sky)}</defs><rect x="-200" y="-100" width="1480" height="1500" fill="url(#s${n})"/><rect x="-200" y="1399" width="1480" height="700" fill="${p.sky[3]}"/>`
    + Array.from({ length: 70 }, (_, i) => { const a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 37.3) * 24634.6, x = (a - Math.floor(a)) * 1080, y = (b - Math.floor(b)) * 760; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(1 + (i % 3) * 0.7).toFixed(1)}" fill="#fff" opacity="${((1 - y / 800) * (pal === 'night' ? 0.8 : 0.45)).toFixed(2)}"/>`; }).join(''));
  L.sun = svg(`<defs>${G(`u${n}`, p.sun)}<radialGradient id="h${n}"><stop offset=".3" stop-color="${p.sun[1]}" stop-opacity=".5"/><stop offset="1" stop-color="${p.sun[1]}" stop-opacity="0"/></radialGradient></defs><circle cx="540" cy="${p.sunY}" r="430" fill="url(#h${n})"/><circle cx="540" cy="${p.sunY}" r="215" fill="url(#u${n})"/>`);
  L.cloud = svg(`<g fill="${p.cloud}" opacity=".8"><rect x="-60" y="1046" width="560" height="26" rx="13"/><rect x="120" y="1086" width="520" height="18" rx="9"/><rect x="640" y="966" width="520" height="22" rx="11"/><rect x="560" y="1002" width="330" height="14" rx="7"/></g>`);
  const hill = ['M-300 1330C-60 1180 180 1170 420 1290S860 1330 1040 1200S1300 1190 1400 1240V2100H-300Z', 'M-300 1470C-40 1400 160 1520 420 1490S800 1370 1010 1440S1300 1510 1400 1450V2100H-300Z', 'M-300 1690C0 1560 300 1700 560 1660S960 1570 1130 1620S1330 1680 1400 1640V2100H-300Z'];
  L.hills = hill.map((d, i) => svg(`<defs>${G(`d${n}${i}`, p.d[i])}</defs><path d="${d}" fill="url(#d${n}${i})"/>`));
  L.title = el(r, word || '', 'top:426px;font:700 180px/180px Sora;letter-spacing:-8px;color:#fff6ee', 'c'); r.insertBefore(L.title, L.hills[0]);
  L.el = r; L.sunY = p.sunY; return L;
}
const HANDLES = ['0 0', '50% 0', '100% 0', '0 50%', '100% 50%', '0 100%', '50% 100%', '100% 100%'].map((p) => { const [a, b] = p.split(' '); return `<i style="position:absolute;left:${a};top:${b};width:15px;height:15px;margin:-9px;background:#8f6bff;border:2px solid #fff"></i>`; }).join('');
const Sel = (p, x, y, w, h) => el(p, HANDLES, `left:${x}px;top:${y}px;width:${w}px;height:${h}px;box-sizing:border-box;border:3px solid #a68bff;opacity:0`);
const TITLE = [170, 418, 740, 384], CX = 540, CY = 1320, SC = 1000 / 346;

/* ---------- the plugin's own page ---------- */
function Ui(parent) {
  const w = el(parent, '', 'width:1000px;height:1075px;will-change:transform,opacity', 'ui'), slot = [0, 1].map(() => el(w, '', '', 'full')), pens = slot.map((s) => { const p = K.player(true); p.el.className = 'ab'; s.append(p.el); return p; });
  w.style.filter = 'drop-shadow(0 26px 44px rgba(8,3,24,.5))';
  const D = IDX['m_-1'].disc; w.style.left = `${CX - D.x * SC}px`; w.style.top = `${CY - D.y * SC}px`; w.style.transformOrigin = `${D.x * SC}px ${D.y * SC}px`;
  const put = (n, state, u) => {
    const m = IDX[state], v = pens[n].el; let cur = slot[n].querySelector('img'); if (!cur || cur.dataset.s !== state) { const k = pics.get(state).cloneNode(); k.dataset.s = state; if (cur) cur.replaceWith(k); else slot[n].prepend(k); }
    const c = m.screen; if (!c) { v.style.display = 'none'; return; }
    const no = /_(\d)$/.exec(state), demo = no && K.demoOf(A.resolve(m.refs[Number(no[1])])); if (!demo) { v.style.display = 'none'; return; }
    Object.keys(c.V).forEach((k) => v.style.setProperty(k, c.V[k])); Object.assign(v.style, { display: 'block', left: `${c.x * SC}px`, top: `${c.y * SC}px`, width: `${c.w * SC}px`, height: `${c.h * SC}px` });
    pens[n].at(demo, ((u % 1) + 1) % 1);
  };
  /** list: [when, picture | null]. As in the plugin: it is there at once, and one thing fades into the next in 0.11 s. */
  return { el: w, show(list, t) {
    let i = -1; while (i < list.length - 1 && t >= list[i + 1][0]) i++;
    const now = i >= 0 ? list[i][1] : null, was = i > 0 ? list[i - 1][1] : null, u = i >= 0 ? t - list[i][0] : 0, f = sine(seg(u, 0, 0.11));
    if (!now && (!was || f >= 1)) { w.style.display = 'none'; return; }
    w.style.display = 'block'; w.style.opacity = now ? (was ? 1 : mix(0.4, 1, seg(u, 0, 0.05))) : 1 - f;
    if (!now) { put(1, was, (t - list[i - 1][0]) / 1.5); slot[0].style.display = 'none'; slot[1].style.opacity = 1; return; }
    const both = was && f < 1 && !/^(pull|q-)/.test(now); slot[0].style.display = both ? 'block' : 'none'; if (both) put(0, was, (t - list[i - 1][0]) / 1.5);
    put(1, now, u / 1.5); slot[1].style.opacity = both ? f : 1;
  } };
}
const at = (i, r = 104) => { const q = i * Math.PI / 4; return [CX + r * SC * Math.sin(q), CY - r * SC * Math.cos(q)]; }, MID = [CX, CY];
const inUi = (x, y) => { const D = IDX['m_-1'].disc; return [CX + (x - D.x) * SC, CY + (y - D.y) * SC]; }; // a point of the page, in its own px
const pulls = (from, len, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [from + len * (Math.asin(2 * i / (b - a) - 1) / Math.PI + 0.5), `pull-${a + i}`]);
const types = (k, n, from, gap) => Array.from({ length: n + 1 }, (_, i) => [i ? from + gap * i + (i % 3) * 0.02 : from, `q-${k}-${i}`]);

/* ---------- words, keys, pointer, the last card ---------- */
const SVGP = '<svg width="74" height="74" viewBox="0 0 26 26" style="display:block;filter:drop-shadow(0 5px 7px rgba(0,0,0,.4))"><path d="M4 2.5v18.2l4.7-4.4 3 7 3.3-1.4-3-6.9h6.5z" fill="#0d0b14" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
function Stage(o) {
  const r = el(F, '', 'background:#000;overflow:hidden', 'full'), S = { r }; o.scene(r, S);
  el(r, '', 'background:linear-gradient(rgba(12,7,32,.6),rgba(12,7,32,0) 21%)', 'full'); S.ui = Ui(r); if (o.over) o.over(r, S);
  const caps = o.says.map(([a, b, big, small]) => [a, b, el(r, `${big}${small ? `<div style="font:400 40px/56px Sora;letter-spacing:-.6px;color:rgba(255,255,255,.82);margin-top:18px">${small}</div>` : ''}`, 'top:132px;font:650 88px/102px Sora;letter-spacing:-3.6px', 'c')]);
  const keys = (o.keys || []).map(([a, b, press, list]) => [a, b, press, el(r, list.map((k) => `<span style="display:inline-block;padding:0 34px;margin:0 9px;height:96px;border-radius:20px;background:#0f0c1a;border:2px solid rgba(255,255,255,.16);font:600 38px/94px Sora">${k}</span>`).join(''), 'top:1272px', 'c')]);
  const ring = (o.clicks || []).map((c) => [c, el(r, '', 'width:110px;height:110px;margin:-55px;border-radius:50%;border:4px solid #fff;box-sizing:border-box')]), cur = el(r, SVGP, 'margin:-7px 0 0 -11px');
  el(r, 'Sample comp', 'left:0;right:0;top:1846px;text-align:center;font:500 24px/30px Sora;color:rgba(255,255,255,.45)');
  const end = el(r, `<div class="ab full" style="background:rgba(12,7,30,.6)"></div><svg class="ab full" viewBox="0 0 1080 1920"><defs><linearGradient id="e${++ids}" x1="0" y1="1" x2="1" y2="0"><stop offset=".1" stop-color="#8f6bff"/><stop offset=".55" stop-color="#f08cc4"/><stop offset=".9" stop-color="#ffb58f"/></linearGradient></defs><circle cx="540" cy="900" r="372" fill="#0b0b0d"/><circle cx="540" cy="900" r="372" fill="none" stroke="url(#e${ids})" stroke-width="5" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" transform="rotate(135 540 900)"/></svg>`
    + '<div class="ab c" style="top:800px;font:650 106px/120px Sora;letter-spacing:-5px">MOE Quick</div><div class="ab c" style="top:930px;font:400 40px/56px Sora;letter-spacing:-.6px;color:rgba(255,255,255,.75)">for After Effects</div>', '', 'full'), line = end.querySelectorAll('circle')[1], disc = end.querySelectorAll('circle')[0], words = end.querySelectorAll('.c');
  const X = (t) => path(t, o.move.map((k) => [k[0], k[1][0]])), Y = (t) => path(t, o.move.map((k) => [k[0], k[1][1]]));
  return (t) => {
    o.draw(t, S); S.ui.show(o.list, t);
    caps.forEach(([a, b, e]) => { const i = out(seg(t, a, a + 0.7)), x = sine(seg(t, b - 0.28, b)); e.style.opacity = Math.min(sine(seg(t, a, a + 0.35)), 1 - x); e.style.transform = `translateY(${30 * (1 - i) - 12 * x}px)`; e.style.display = t >= a && t < b ? 'block' : 'none'; });
    keys.forEach(([a, b, p, e]) => { e.style.opacity = inout(t, a, b, 0.14, 0.14); e.style.transform = `translateY(${9 * seg(t, p, p + 0.07) * (1 - seg(t, p + 0.17, p + 0.25))}px)`; });
    const gone = sine(seg(t, o.end - 0.2, o.end)); cur.style.opacity = seg(t, 0, 0.3) * (1 - gone); cur.style.transform = `translate(${X(t)}px,${Y(t)}px)`;
    ring.forEach(([c, e]) => { const k = seg(t, c, c + 0.4); e.style.display = k > 0 && k < 1 ? 'block' : 'none'; e.style.left = `${X(c)}px`; e.style.top = `${Y(c)}px`; e.style.transform = `scale(${mix(0.35, 1, out(k))})`; e.style.opacity = 0.85 * (1 - k); });
    end.style.display = t > o.end - 0.1 ? 'block' : 'none'; end.style.opacity = sine(seg(t, o.end - 0.1, o.end + 0.35)); const k = io(seg(t, o.end, o.end + 1.15)); line.setAttribute('stroke-dasharray', `${k} 1`); line.style.opacity = k ? 1 : 0; disc.setAttribute('r', 372 * mix(0.94, 1, out(seg(t, o.end - 0.1, o.end + 0.6))));
    words.forEach((w, i) => { const q = seg(t, o.end + 0.25 + i * 0.12, o.end + 0.95 + i * 0.12); w.style.opacity = sine(q); w.style.transform = `translateY(${24 * (1 - out(q))}px)`; });
  };
}
const drift = (S, t, len) => { S.s.el.style.transform = `scale(${mix(1.05, 1, seg(t, 0, len))})`; };
const glow = (k) => (k ? `0 0 ${16 * k}px rgba(255,244,232,${0.9 * k}),0 0 ${60 * k}px rgba(255,190,170,${0.85 * k}),0 0 ${120 * k}px rgba(240,140,196,${0.6 * k})` : 'none');
const say = (f, on) => { f.style.opacity = on; };

const MAKE = {
  /* 1: select, the shortcut, look, pull a number, take it back, a glow */
  hand: () => Stage({
    end: 12.1, scene: (r, S) => { S.s = Scene(r, 'dusk', 'SLOW\nTIDE'); S.sel = Sel(r, ...TITLE); },
    says: [[0.15, 1.75, 'Select a layer.'], [1.8, 5, 'Eight commands,\nunder your mouse.'], [5.05, 8.05, 'Pull one out\nfor its number.'], [8.1, 9.35, 'Not that one?'], [9.4, 12, 'Try the next.']],
    keys: [[1.15, 1.8, 1.45, ['Ctrl', 'Shift', 'Space']], [8.15, 9.2, 8.6, ['Ctrl', 'Z']]], clicks: [0.8, 10.45],
    list: [[1.6, 'm_-1'], [2.35, 'm_7'], [3.1, 'm_1'], [3.85, 'm_2'], [4.7, 'm_0'], ...pulls(5.3, 1.0, 4, 20), [6.75, null], [9.45, 'm_-1'], [9.85, 'm_2'], [10.5, null]],
    move: [[0, [880, 1500]], [0.7, [560, 640]], [0.95, [560, 640]], [1.4, MID], [2.05, MID], [2.45, at(7)], [2.9, at(7)], [3.2, at(1)], [3.65, at(1)], [3.95, at(2)], [4.45, at(2)], [4.85, at(0, 62)], [5.3, at(0, 62)], [6.4, at(0, 86)], [6.9, at(0, 86)], [7.7, MID], [9.55, MID], [10, at(2)], [10.7, at(2)], [11.7, [900, 1560]]],
    draw(t, S) { drift(S, t, 12.5); const b = 40 * sine(seg(t, 6.8, 7.05)) * (1 - sine(seg(t, 8.66, 8.8))); S.s.title.style.filter = b ? `blur(${b * 0.55}px)` : 'none'; S.s.title.style.textShadow = glow(sine(seg(t, 10.55, 10.85))); S.sel.style.opacity = seg(t, 0.8, 0.86) * (1 - seg(t, 11, 11.3)); }
  }),
  /* 2: type it, with its number, in English or Arabic */
  type: () => Stage({
    end: 12.4, scene: (r, S) => { S.s = Scene(r, 'dawn', 'FIRST\nLIGHT'); S.sun = Sel(r, 325, 865, 430, 430); S.sel = Sel(r, ...TITLE); },
    says: [[0.15, 2.7, 'Click the middle.\nType.'], [2.75, 5, 'The number\ngoes with it.'], [5.05, 8.5, 'Or a colour.'], [8.55, 12.3, 'Arabic works too.']],
    keys: [], clicks: [0.95, 5.65, 9.15],
    list: [[0.3, 'm_-1'], ...types('blur', 7, 1.0, 0.24), [3.75, null], [5.2, 'm_-1'], ...types('op', 12, 5.7, 0.1), [7.45, null], [8.7, 'm_-1'], [9.2, 'q-ar-0'], [9.75, 'q-ar-4'], [10.75, null]],
    move: [[0, [880, 1500]], [0.8, MID], [1.2, MID], [1.8, [930, 1700]], [5.1, [930, 1700]], [5.5, MID], [5.8, MID], [6.4, [930, 1700]], [8.6, [930, 1700]], [9, MID], [9.3, MID], [9.9, [930, 1700]]],
    over: (r, S) => { S.enter = el(r, '<span style="display:inline-block;padding:0 44px;height:96px;border-radius:20px;background:#0f0c1a;border:2px solid rgba(255,255,255,.16);font:600 38px/94px Sora">Enter</span>', 'top:1620px', 'c'); },
    draw(t, S) {
      drift(S, t, 13); const b = sine(seg(t, 3.8, 4.1)), o = sine(seg(t, 7.5, 7.8)); S.s.sun.style.filter = b ? `blur(${22 * b}px)` : 'none'; S.s.title.style.color = `rgb(${[[255, 246, 238], [255, 90, 60]].reduce((a, b) => a.map((v, i) => Math.round(mix(v, b[i], o)))).join()})`; S.s.title.style.textShadow = glow(0.75 * sine(seg(t, 10.8, 11.1)));
      say(S.sun, 1 - seg(t, 4.8, 4.9)); say(S.sel, seg(t, 4.9, 5) * (1 - seg(t, 11.5, 11.8)));
      const p = [3.45, 7.15, 10.45].find((x) => t > x - 0.45 && t < x + 0.6); S.enter.style.opacity = p ? inout(t, p - 0.45, p + 0.45, 0.14, 0.14) : 0; S.enter.style.transform = `translateY(${p ? 9 * seg(t, p, p + 0.07) * (1 - seg(t, p + 0.17, p + 0.25)) : 0}px)`;
    }
  }),
  /* 3: the Pro side */
  pro: () => Stage({
    end: 17.7, scene: (r, S) => { S.s = Scene(r, 'dusk', 'SLOW\nTIDE'); S.b = Scene(r, 'dawn', 'FIRST\nLIGHT'); S.c = Scene(r, 'night', 'LONG\nNIGHT'); },
    over: (r, S) => {
      const row = (n, i, c) => `<div class="ab" style="left:36px;top:${84 + i * 82}px;font:500 28px/58px Sora;color:rgba(255,255,255,.7)">${n}</div><div class="bar ab" style="top:${84 + i * 82}px;left:200px;width:270px;height:58px;border-radius:12px;background:${c}"></div>`;
      S.tl = el(r, `${row('Dusk', 0, '#8f6bff')}${row('Dawn', 1, '#f08cc4')}${row('Night', 2, '#ffb58f')}<div class="head ab" style="top:36px;width:4px;height:300px;background:#fff;border-radius:2px"></div>`, 'left:60px;top:1360px;width:960px;height:360px;border-radius:34px;background:#0f0c1a;border:2px solid rgba(255,255,255,.12);box-sizing:border-box');
      S.bars = [...S.tl.querySelectorAll('.bar')]; S.head = S.tl.querySelector('.head');
    },
    says: [[0.15, 3.05, 'Press Pro.'], [3.1, 6.3, 'Parallax 2.5D', 'Depth from flat layers'], [6.35, 7.55, 'And again.'], [7.6, 11.5, 'Smart Sequence', 'One after the other, with cross-fades'], [11.55, 15.1, 'Comp Check', 'What would go wrong, before you render'], [15.15, 17.6, 'Sixteen commands.', 'Choose your eight']],
    clicks: [1.05, 2.95, 7.45, 12.7],
    list: [[0.35, 'm_-1'], [1.1, 'pro_-1'], [1.75, 'pro_0'], [3, null], [6.4, 'pro_-1'], [6.7, 'pro_1'], [7.5, null], [11.55, 'pro_-1'], [11.85, 'pro_2'], [12.75, 'check'], [15.15, 'eight'], [17.6, null]],
    move: [[0, [880, 1500]], [0.9, inUi(48, 41)], [1.2, inUi(48, 41)], [1.85, at(0)], [3.1, at(0)], [3.9, [940, 1720]], [6.4, [940, 1720]], [6.85, at(1)], [7.6, at(1)], [8.3, [960, 1790]], [11.5, [960, 1790]], [12, at(2)], [12.9, at(2)], [13.6, inUi(170, 100)], [14.9, inUi(170, 180)], [15.7, [960, 1790]]],
    draw(t, S) {
      const p = sine(seg(t, 3.3, 6.2)), x = -150 * p * (1 - seg(t, 7.5, 7.55)), P = [[S.s.sky, 0.06], [S.s.sun, 0.16], [S.s.cloud, 0.3], [S.s.title, 0.1], [S.s.hills[0], 0.5], [S.s.hills[1], 0.85], [S.s.hills[2], 1.35]];
      S.s.el.style.transform = 'scale(1.02)'; P.forEach(([e, k]) => { e.style.transform = `translateX(${x * k}px) scale(${1 + 0.06 * p * k * (1 - seg(t, 7.5, 7.55))})`; });
      const q = [0, 1, 2].map((i) => io(seg(t, 7.95 + i * 0.07, 8.55 + i * 0.07))), h = seg(t, 8.9, 11.3), in3 = inout(t, 7.6, 11.55, 0.2, 0.2);
      S.tl.style.opacity = in3; S.tl.style.display = in3 ? 'block' : 'none'; S.bars.forEach((b, i) => { b.style.transform = `translateX(${222 * i * q[i]}px)`; }); S.head.style.left = `${200 + 714 * h}px`;
      const u = 714 * h, f = (a) => sine(seg(u, a, a + 48)) * (t > 8.8 && t < 11.62 ? 1 : 0) * (1 - seg(t, 11.5, 11.6)); S.b.el.style.opacity = f(222); S.c.el.style.opacity = f(444); S.b.el.style.display = f(222) ? 'block' : 'none'; S.c.el.style.display = f(444) ? 'block' : 'none';
    }
  }),
  /* 4: the eight follow the selection */
  knows: () => Stage({
    end: 12.2, scene: (r, S) => {
      S.s = Scene(r, 'night', 'LONG\nNIGHT'); const d = 'M540 900C610 1090 760 1130 890 1000', pts = [[540, 900], [702, 1069], [890, 1000]];
      S.path = el(r, `<svg class="ab full" viewBox="0 0 1080 1920"><path d="${d}" fill="none" stroke="#7c5cff" stroke-width="6" stroke-dasharray="1 15" stroke-linecap="round"/>${pts.map(([x, y]) => `<rect x="${x - 13}" y="${y - 13}" width="26" height="26" rx="3" transform="rotate(45 ${x} ${y})" fill="#8f6bff" stroke="#fff" stroke-width="3"/>`).join('')}</svg>`, '', 'full'); S.line = S.path.querySelector('path'); S.len = S.line.getTotalLength();
      S.sel = Sel(r, ...TITLE); S.sun = Sel(r, 325, 685, 430, 430);
    },
    says: [[0.15, 1.4, 'It sees what\nyou select.'], [1.45, 3.9, 'Text.'], [3.95, 6.35, 'A layer.'], [6.4, 9.7, 'Keyframes.'], [9.75, 12.1, 'Or nothing yet.']],
    clicks: [0.75, 4.1, 6.55, 8.15, 9.85],
    list: [[1.4, 'ktext_-1'], [2.05, 'ktext_0'], [2.85, 'ktext_2'], [3.8, null], [4.45, 'klayer_-1'], [5, 'klayer_0'], [5.75, 'klayer_1'], [6.3, null], [6.9, 'kkeys_-1'], [7.4, 'kkeys_0'], [8.2, null], [10.15, 'knone_-1'], [10.65, 'knone_0'], [11.3, 'knone_1'], [12.1, null]],
    move: [[0, [880, 1500]], [0.65, [440, 610]], [0.85, [440, 610]], [1.35, MID], [1.7, MID], [2.15, at(0)], [2.7, at(0)], [2.95, at(2)], [3.6, at(2)], [4.05, [560, 920]], [4.2, [560, 920]], [4.5, MID], [5.1, at(0)], [5.6, at(0)], [5.85, at(1)], [6.2, at(1)], [6.5, [705, 1072]], [6.65, [705, 1072]], [6.95, MID], [7.5, at(0)], [8.3, at(0)], [9, [930, 1500]], [9.8, [930, 1500]], [10.2, MID], [10.75, at(0)], [11.2, at(0)], [11.4, at(1)]],
    draw(t, S) {
      drift(S, t, 12.6); const m = t < 8.35 ? 0 : t < 9.6 ? io(seg(t, 8.4, 9.5)) : 1, on = seg(t, 6.35, 6.5) * (1 - seg(t, 9.75, 9.85)), P = S.line.getPointAtLength(S.len * m); S.s.sun.style.transform = `translate(${P.x - 540}px,${P.y - S.s.sunY}px)`;
      say(S.path, on); say(S.sel, seg(t, 0.75, 0.81) * (1 - seg(t, 4.05, 4.1))); say(S.sun, seg(t, 4.1, 4.16) * (1 - seg(t, 6.35, 6.4)));
    }
  }),
  /* 5: make it yours */
  yours: () => Stage({
    end: 14.1, scene: (r, S) => { S.s = Scene(r, 'dusk', 'SLOW\nTIDE'); }, says: [[0.15, 1.7, 'Make it yours.'], [1.75, 6.15, 'Five looks.'], [6.2, 8.85, 'Dark or light.'], [8.9, 10.6, 'Your shortcut.'], [10.65, 12.3, 'Your eight.'], [12.35, 14, 'See your work\nthrough it.']],
    clicks: [1.05, 2.05, 6.65, 8.95, 10.65],
    list: [[0.35, 'm_-1'], [1.1, 's-look'], [2.1, 's-look-fan'], [2.7, 'l-fan_1'], [3.55, 'l-light_1'], [4.4, 'l-playhead_1'], [5.25, 'l-halo_1'], [6.1, 's-look'], [6.7, 's-theme-light'], [7.25, 't-light_1'], [8.05, 't-midnight_1'], [8.75, 's-look'], [9, 's-open'], [10.7, 's-slices'], [12.3, 'm_-1'], [14, null]],
    move: [[0, [880, 1500]], [0.9, inUi(290, 41)], [1.2, inUi(290, 41)], [1.9, inUi(68, 82)], [2.2, inUi(68, 82)], [2.75, at(1)], [6, at(1)], [6.5, inUi(182, 183)], [6.8, inUi(182, 183)], [7.3, at(1)], [8.6, at(1)], [8.85, inUi(116, 47)], [9.2, inUi(116, 47)], [10.5, inUi(190, 47)], [10.8, inUi(190, 47)], [11.6, inUi(250, 200)], [12.4, MID], [13.6, [930, 1720]]],
    draw(t, S) { drift(S, t, 14.5); if (t > 12.3 && t < 14.1) S.glass = 1; }, over: (r, S) => { S.see = true; }
  })
};
window.FILMS = [['hand', 14.4], ['type', 14.7], ['pro', 20], ['knows', 14.5], ['yours', 16.4]]; const made = {};
window.film = (id, t) => { if (!made[id]) { F.replaceChildren(); made[id] = MAKE[id](); } made[id](t); if (id === 'yours') { const u = document.querySelector('.ui'); if (t > 12.3 && t < 13.95) u.style.opacity = mix(1, 0.6, sine(seg(t, 12.7, 13.3))); } };
const S = (k, l) => l.map((t) => [t, k]);
window.SOUND = {
  hand: [].concat(S('tap', [0.8, 1.45, 8.6, 10.45]), S('tick', [2.35, 3.1, 3.85, 4.7, 9.85]), S('slide', [5.3]), S('tap', [6.7]), S('rest', [12.1])),
  type: [].concat(S('tap', [0.95, 3.45, 5.65, 7.15, 9.15, 10.45]), S('tick', [1.24, 1.5, 1.76, 1.96, 2.22, 2.48, 2.68, 5.8, 5.9, 6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.9, 9.35, 9.48, 9.61, 9.74]), S('rest', [12.4])),
  pro: [].concat(S('tap', [1.05, 2.95, 7.45, 12.7]), S('air', [3.2, 9]), S('tick', [1.8, 6.75, 8, 8.1, 8.2, 11.9, 15.15]), S('rest', [17.7])),
  knows: [].concat(S('tap', [0.75, 4.1, 6.55, 8.15, 9.85]), S('tick', [2.05, 2.85, 5, 5.75, 7.4, 10.65, 11.3]), S('air', [8.3]), S('rest', [12.2])),
  yours: [].concat(S('tap', [1.05, 2.05, 6.65, 8.95, 10.65]), S('tick', [2.7, 3.55, 4.4, 5.25, 7.25, 8.05]), S('air', [12.5]), S('rest', [14.1]))
};
window.ready = (async () => { IDX = await (await fetch(`${CAP}index.json`)).json(); await Promise.all([400, 500, 600, 650, 700].map((w) => document.fonts.load(`${w} 80px Sora`))); await Promise.all(Object.keys(IDX).map((k) => { const i = new Image(); i.src = `${CAP}${k}.png`; i.decoding = 'sync'; pics.set(k, i); return i.decode(); })); })();
