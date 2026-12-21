'use strict';
/**
 * MoGraph controls (v1.10, docs/features/MOGRAPH_INSTRUMENT.md — the owner chose them from three rounds of live
 * prototypes). Each one is held by the hand on the thing it changes, shows its number next to the hand while it moves,
 * and commits ONCE when the hand lets go (Smart controls). Every drag goes through scrub.track (Esc puts it back,
 * Shift / Ctrl, a release outside the panel ends it); every canvas is data-fresh (its listeners are its own); arrows
 * step it; double-click puts the default back. Nothing here calls the host — `commit` is the caller's.
 *
 *   columns   Arrange: your N layers reflow while you drag across them (0 = Auto)            → columns
 *   clones    Clone: sweep a matrix (it grows at its edge, up to 20 × 12)                     → clones, columns
 *   spacing   the items themselves: the ringed corner = spacing X / Y (Shift: X = Y), the middle row ◂▸ = row offset
 *   ring      Ring / Fan: the rim = arc (snaps 90 / 120 / 180 / 270 / 360, Ctrl: free), inside ↕ = clones
 *   strength  a bar with 0 in the middle; the way it goes is said in words (grow / shrink…)
 *   spring    the settle curve: ↔ frequency, ↕ decay; it says how many bounces and when it settles
 *   wave      shape tabs that draw their shape; drag the wave ↔ to stretch it; speed is a chip with its direction
 */
const { h } = require('./dom');
const W = require('./widgets');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const css = (el, k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(el).getPropertyValue(k).trim() : '') || fb;
const later = (fn) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(fn, 0));
const track = (e, t) => require('./scrub').track(e, Object.assign({ per: 0, factor: () => 1, click: () => {}, marks: [t.el] }, t));
/** A readout next to the hand while it drags. */
function bubble(host) {
  // data-fresh: the shell morphs old nodes in place — without it the bubble on screen would be the old one
  const b = h('span', { class: 'mg-bub', 'aria-hidden': 'true', 'data-fresh': '' });
  host.appendChild(b);
  return { show: (m, txt) => { const r = host.getBoundingClientRect(); b.style.left = `${m.clientX - r.left}px`; b.style.top = `${m.clientY - r.top}px`; b.textContent = txt; b.classList.add('on'); }, hide: () => b.classList.remove('on') };
}
/** Arrow keys step a canvas control (Shift ×10). */
function keys(el, step) {
  el.tabIndex = 0;
  el.addEventListener('keydown', (k) => { const d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[k.key]; if (!d) return; k.preventDefault(); step(d[0] * (k.shiftKey ? 10 : 1), d[1] * (k.shiftKey ? 10 : 1)); });
}
const canvas = (key, label, cls) => h('canvas', { class: `mg-cv ${cls || ''}`, 'data-key': key, 'data-fresh': '', role: 'slider', 'aria-label': label });
const head = (name, value, right) => h('div', { class: 'mg-k' }, h('b', {}, name), value !== null ? h('span', { class: 'mg-v' }, value) : null, right ? h('span', { class: 'mg-r' }, right) : null);
const chips = (key, items, cur, pick) => h('div', { class: 'mg-chips', role: 'radiogroup' }, items.map(([v, label, title]) => h('button', { class: 'mg-chip', role: 'radio', 'aria-checked': String(v === cur), 'data-key': `${key}-${String(v)}`, title: title || label, onclick: () => pick(v) }, label)));

/* ---------- columns (Arrange) ---------- */
function columns(o) {
  const n = Math.max(2, o.n), d = { cols: o.cols };
  const auto = () => Math.max(1, Math.min(n, Math.round(Math.sqrt(n * 1.7))));
  const cv = canvas('mg-cols-cv', 'Columns — drag across your layers');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv); const cols = d.cols || auto(), rows = Math.ceil(n / cols), s = Math.min((Wd - 20) / cols, (H - 14) / rows, 34);
    const acc = css(cv, '--accent', '#8052ff'), ink = css(cv, '--text-2', '#ccc');
    for (let i = 0; i < n; i++) { const q = i % cols, r = Math.floor(i / cols); c.fillStyle = i === 0 ? acc : ink; c.fillRect(Wd / 2 + (q - (cols - 1) / 2) * s - s * 0.38, H / 2 + (r - (rows - 1) / 2) * s - s * 0.3, s * 0.76, s * 0.6); }
  };
  const at = (m) => { const r = cv.getBoundingClientRect(); return clamp(Math.round((m.clientX - r.left) / r.width * n + 0.5), 1, n); };
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault();
    track(e, { el: cv, v0: d.cols, value: (v, m) => { const k = at(m); bub.show(m, `${k} column${k > 1 ? 's' : ''}`); return k; },
      live: (v) => { d.cols = v; draw(); }, commit: (v) => { bub.hide(); o.commit(v); }, click: () => o.commit(at(e)) });
  });
  cv.addEventListener('dblclick', () => o.commit(0));
  keys(cv, (dx) => o.commit(clamp((d.cols || auto()) + Math.sign(dx), 1, n)));
  later(draw);
  const cols = d.cols || auto();
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-cols' }, head('Columns', d.cols ? String(d.cols) : 'Auto', `${cols} × ${Math.ceil(n / cols)} · ${n} layers`), box,
    chips('mg-cols', [[0, 'Auto', 'From the comp shape'], [1, 'One column'], [n, 'One row']], d.cols, (v) => o.commit(v)));
}

/* ---------- clones (Clone): columns × rows ---------- */
function clones(o) {
  const d = { c: o.cols, r: o.rows }; let span = [Math.max(10, o.cols + 2), Math.max(6, o.rows + 2)].map((v, i) => Math.min(v, i ? 12 : 20)), hv = null;
  const cv = canvas('mg-clones-cv', 'Clones — sweep the matrix', 'cell');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const val = h('span', { class: 'mg-v', 'data-fresh': '' }, `${d.c} × ${d.r}`), right = h('span', { class: 'mg-r', 'data-fresh': '' }, `${d.c * d.r} copies of the selected layer`);
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv); const [C, R] = span, cw = (Wd - 10) / C, ch = (H - 10) / R, s = Math.min(cw, ch);
    const [hc, hr] = hv || [d.c, d.r], acc = css(cv, '--accent', '#8052ff'), off = css(cv, '--bg-elev', '#262626');
    for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) { const on = q < d.c && r < d.r, hov = hv && q < hc && r < hr; c.globalAlpha = hov && !on ? 0.55 : 1; c.fillStyle = on || hov ? acc : off; c.fillRect(5 + q * cw + (cw - s) / 2 + 1, 5 + r * ch + (ch - s) / 2 + 1, s - 2, s - 2); }
    c.globalAlpha = 1; val.textContent = `${hc} × ${hr}`; right.textContent = `${hc * hr} copies of the selected layer`;
  };
  const at = (m) => { const r = cv.getBoundingClientRect(); return [clamp(Math.ceil((m.clientX - r.left - 5) / (r.width - 10) * span[0]), 1, 20), clamp(Math.ceil((m.clientY - r.top - 5) / (r.height - 10) * span[1]), 1, 12)]; };
  cv.addEventListener('pointermove', (m) => { if (m.buttons) return; hv = at(m); draw(); });
  cv.addEventListener('pointerleave', () => { hv = null; draw(); });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); const v0 = [d.c, d.r];
    track(e, { el: cv, v0, both: true, value: (v, m) => { const p = at(m); if (p[0] >= span[0] && span[0] < 20) span[0]++; if (p[1] >= span[1] && span[1] < 12) span[1]++; bub.show(m, `${p[0]} × ${p[1]} = ${p[0] * p[1]}`); return p; },
      live: (v) => { [d.c, d.r] = v; hv = null; draw(); }, commit: (v) => { bub.hide(); o.commit(v[0], v[1]); }, click: () => { const p = at(e); o.commit(p[0], p[1]); } });
  });
  keys(cv, (dx, dy) => o.commit(clamp(d.c + Math.sign(dx), 1, 20), clamp(d.r - Math.sign(dy), 1, 12)));
  later(draw);
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-clones' }, h('div', { class: 'mg-k' }, h('b', {}, 'Clones'), val, right), box, h('div', { class: 'mg-hint' }, 'Reach the edge for more (up to 20 × 12) · arrows step it'));
}

/* ---------- spacing + row offset on the items ---------- */
const AUTO_SP = [90, 72];
const ROW_SNAPS = [-50, -25, 0, 25, 50];
function spacing(o) {
  const d = { sx: o.sx, sy: o.sy, ro: o.rowOffset }; let geo = null, grab = null;
  const cv = canvas('mg-sp-cv', 'Spacing — drag the ringed item; row offset — drag the middle row');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv); const k = Math.min(0.42, (Wd - 60) / (3 * Math.max(d.sx || AUTO_SP[0], 10)) * 0.92, (H - 40) / (2 * Math.max(d.sy || AUTO_SP[1], 10)));
    const sx = (d.sx || AUTO_SP[0]) * k, sy = (d.sy || AUTO_SP[1]) * k, s = Math.max(8, Math.min(22, sx * 0.7));
    const x0 = Wd / 2 - sx * 1.5, y0 = H / 2 - sy, acc = css(cv, '--accent', '#8052ff'), ink = css(cv, '--text-2', '#ccc'), hi = css(cv, '--text', '#fff');
    for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) { const off = r === 1 ? d.ro / 100 * sx : 0; c.fillStyle = r === 2 && q === 3 ? acc : ink; c.globalAlpha = r === 1 && grab === 'row' ? 1 : 0.92; c.fillRect(x0 + q * sx + off - s / 2, y0 + r * sy - s * 0.38, s, s * 0.76); }
    c.globalAlpha = 1;
    const cx = x0 + 3 * sx, cy = y0 + 2 * sy; c.strokeStyle = hi; c.lineWidth = grab === 'corner' ? 2.5 : 1.5; c.beginPath(); c.arc(cx, cy, 14, 0, Math.PI * 2); c.stroke();
    const rx = x0 - 22 + d.ro / 100 * sx, ry = y0 + sy; c.fillStyle = acc; c.beginPath(); c.moveTo(rx - 6, ry); c.lineTo(rx + 1, ry - 6); c.lineTo(rx + 1, ry + 6); c.fill(); c.beginPath(); c.moveTo(rx + 10, ry); c.lineTo(rx + 3, ry - 6); c.lineTo(rx + 3, ry + 6); c.fill();
    geo = { cx, cy, ry, sx, sy, k };
  };
  const which = (m) => { if (!geo) return null; const r = cv.getBoundingClientRect(), x = m.clientX - r.left, y = m.clientY - r.top; return Math.hypot(x - geo.cx, y - geo.cy) < 18 ? 'corner' : Math.abs(y - geo.ry) < Math.max(10, geo.sy * 0.4) ? 'row' : null; };
  cv.addEventListener('pointermove', (m) => { if (m.buttons) return; const g = which(m); cv.style.cursor = g === 'corner' ? 'nwse-resize' : g === 'row' ? 'ew-resize' : 'default'; });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; grab = which(e); if (!grab) return; e.preventDefault();
    const v0 = [d.sx, d.sy, d.ro], sx0 = d.sx || AUTO_SP[0], sy0 = d.sy || AUTO_SP[1], k = geo.k;
    track(e, { el: cv, v0, both: true,
      value: (v, m) => {
        const f = (m.ctrlKey || m.metaKey) ? 0.25 : 1;
        if (grab === 'corner') { const nx = clamp(Math.round(sx0 + (m.clientX - e.clientX) / (3 * k) * f), 10, 4000), ny = m.shiftKey ? nx : clamp(Math.round(sy0 + (m.clientY - e.clientY) / (2 * k) * f), 10, 4000); bub.show(m, `${nx} × ${ny} px${m.shiftKey ? ' · X = Y' : ''}`); return [nx, ny, d.ro]; }
        let ro = Math.round(v0[2] + (m.clientX - e.clientX) / geo.sx * 100 * f); if (!m.ctrlKey) ROW_SNAPS.forEach((s) => { if (Math.abs(ro - s) < 4) ro = s; }); ro = clamp(ro, -100, 100);
        bub.show(m, `row offset ${ro}%${Math.abs(ro) === 50 ? ' · honeycomb' : Math.abs(ro) === 25 ? ' · brick' : ''}`); return [d.sx, d.sy, ro];
      },
      live: (v) => { [d.sx, d.sy, d.ro] = v; draw(); }, commit: (v) => { grab = null; bub.hide(); o.commit({ spacingX: v[0], spacingY: v[1], rowOffset: v[2] }); } });
  });
  cv.addEventListener('dblclick', () => o.commit({ spacingX: 0, spacingY: 0, rowOffset: 0 }));
  keys(cv, (dx, dy) => o.commit({ spacingX: clamp((d.sx || AUTO_SP[0]) + dx * 5, 10, 4000), spacingY: clamp((d.sy || AUTO_SP[1]) - dy * 5, 10, 4000), rowOffset: d.ro }));
  later(draw);
  const ro = d.ro;
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-spacing' }, head('Spacing', d.sx ? `${d.sx} × ${d.sy} px` : 'Auto', `Row offset ${ro}%${Math.abs(ro) === 50 ? ' · honeycomb' : ''}`), box,
    // v1.20.1: spacing and the row style are two settings — Auto spacing is a switch, the rows one choice — so the
    // default (auto + straight rows) shows both; one radio group could show only one and made Straight a dead click
    h('div', { class: 'mg-chips' },
      h('button', { class: 'mg-chip', 'aria-pressed': String(!d.sx), 'data-key': 'mg-sp-auto', title: d.sx ? 'From the layers’ sizes (now set by hand)' : 'From the layers’ sizes — drag the ringed item to set it by hand', onclick: () => { if (d.sx) o.commit({ spacingX: 0, spacingY: 0, rowOffset: d.ro }); } }, 'Auto spacing'),
      chips('mg-sp', [[0, 'Straight'], [25, 'Brick'], [50, 'Honeycomb']], ro, (v) => o.commit({ spacingX: d.sx, spacingY: d.sy, rowOffset: v }))),
    h('div', { class: 'mg-hint' }, 'Drag the ringed item = spacing (Shift: X = Y) · the middle row ◂▸ = row offset · double-click: auto'));
}

/* ---------- ring dial: arc + clones ---------- */
const ARC_SNAPS = [90, 120, 180, 270, 360];
function ring(o) {
  const d = { arc: o.arc, n: o.n }; let geo = null, grab = null;
  const cv = canvas('mg-ring-cv', 'Arc — drag the rim; clones — drag inside up or down');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv), cx = Wd / 2, cy = H / 2 + 2, R = Math.min(Wd, H) * 0.36; geo = { cx, cy, R };
    const acc = css(cv, '--accent', '#8052ff'), off = css(cv, '--bg-elev', '#262626'), ink = css(cv, '--text', '#fff'), dim = css(cv, '--text-3', '#999');
    c.strokeStyle = off; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
    const a0 = (-90 - d.arc / 2) * Math.PI / 180, a1 = (-90 + d.arc / 2) * Math.PI / 180;
    c.strokeStyle = acc; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, R, a0, a1); c.stroke(); c.lineCap = 'butt';
    const n = Math.min(d.n, 72);
    for (let i = 0; i < n; i++) { const t = d.arc >= 360 ? i / n : i / Math.max(1, n - 1), a = a0 + t * (a1 - a0); c.fillStyle = i === 0 ? css(cv, '--accent-2', '#ffb829') : ink; c.beginPath(); c.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 3.4, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 20px ${css(cv, '--display', 'sans-serif')}`; c.fillText(o.cloning ? String(d.n) : `${d.arc}°`, cx, cy - 6);
    c.font = '10px sans-serif'; c.fillStyle = dim; c.fillText(o.cloning ? 'clones ↕' : 'arc', cx, cy + 12);
  };
  const angleAt = (m, free) => { const r = cv.getBoundingClientRect(); let a = Math.round(Math.abs(Math.atan2(m.clientX - r.left - geo.cx, -(m.clientY - r.top - geo.cy)) * 180 / Math.PI) * 2); if (!free) ARC_SNAPS.forEach((s) => { if (Math.abs(a - s) < 7) a = s; }); return clamp(a, 10, 360); };
  cv.addEventListener('pointermove', (m) => { if (m.buttons || !geo) return; const r = cv.getBoundingClientRect(); cv.style.cursor = Math.hypot(m.clientX - r.left - geo.cx, m.clientY - r.top - geo.cy) > geo.R * 0.6 ? 'grab' : (o.cloning ? 'ns-resize' : 'grab'); });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); const r = cv.getBoundingClientRect();
    grab = !o.cloning || Math.hypot(e.clientX - r.left - geo.cx, e.clientY - r.top - geo.cy) > geo.R * 0.6 ? 'arc' : 'n';
    const v0 = [d.arc, d.n];
    track(e, { el: cv, v0, both: true,
      value: (v, m) => { if (grab === 'arc') { const a = angleAt(m, m.ctrlKey || m.metaKey); bub.show(m, `${a}°${m.ctrlKey ? '' : ARC_SNAPS.includes(a) ? ' · holds' : ''}`); return [a, d.n]; } const n = clamp(Math.round(v0[1] + (e.clientY - m.clientY) / 6 * (m.shiftKey ? 10 : 1)), 1, 200); bub.show(m, `${n} clones`); return [d.arc, n]; },
      live: (v) => { [d.arc, d.n] = v; draw(); }, commit: (v) => { grab = null; bub.hide(); o.commit(v[0], v[1]); }, click: () => {} });
  });
  cv.addEventListener('dblclick', () => o.commit(360, d.n));
  keys(cv, (dx, dy) => o.commit(clamp(d.arc + dx, 10, 360), o.cloning ? clamp(d.n + dy, 1, 200) : d.n));
  later(draw);
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-ring' }, head('Arc', `${d.arc}°`, o.cloning ? `${d.n} clones · the first is amber` : 'the first item is amber'), box,
    chips('mg-arc', [[360, 'Full'], [270, '¾'], [180, 'Half'], [120, 'Fan'], [90, '¼']], d.arc, (v) => o.commit(v, d.n)),
    h('div', { class: 'mg-hint' }, `The rim = arc (Ctrl: no snap)${o.cloning ? ' · inside ↕ = clones (Shift ×10)' : ''} · double-click: full`));
}

/* ---------- strength: 0 in the middle ---------- */
function strength(key, o) {
  const max = o.max, min = o.min === undefined ? -max : o.min, d = { v: o.value };
  const pos = (v) => (v - min) / (max - min) * 100, zero = pos(0);
  const fill = h('span', { class: 'mg-bip-f' }), edge = h('span', { class: 'mg-bip-e' }), num = h('span', { class: 'mg-v' }), dir = h('span', { class: 'mg-dir' });
  const show = () => { const p = clamp(pos(d.v), 0, 100); fill.style.left = `${Math.min(p, zero)}%`; fill.style.width = `${Math.abs(p - zero)}%`; edge.style.left = `calc(${p}% - 1px)`; num.textContent = `${d.v > 0 && min < 0 ? '+' : ''}${d.v}${o.unit || ''}`; dir.textContent = d.v ? (d.v < 0 ? o.lo || '' : o.hi || '') : ''; };
  const bar = h('div', { class: 'mg-bip', 'data-key': `mg-bip-${key}`, 'data-fresh': '', role: 'slider', tabindex: '0', 'aria-label': o.label, 'aria-valuemin': String(min), 'aria-valuemax': String(max), 'aria-valuenow': String(d.v), title: `${o.label} — drag · 0 holds in the middle · Ctrl: fine · ←→ step · double-click: ${o.reset || 0}` },
    fill, min < 0 ? h('span', { class: 'mg-bip-z', style: { left: `${zero}%` } }) : null, edge, h('span', { class: 'mg-bip-n' }, o.label), h('span', { class: 'mg-bip-v' }, num, dir));
  bar.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); const r = bar.getBoundingClientRect(), v0 = d.v;
    track(e, { el: bar, v0, value: (v, m) => { let x = v0 + (m.clientX - e.clientX) / r.width * (max - min) * ((m.ctrlKey || m.metaKey) ? 0.25 : m.shiftKey ? 2 : 1); x = Math.round(x / (o.step || 1)) * (o.step || 1); if (Math.abs(x) < (max - min) * 0.025) x = 0; return clamp(Number(x.toFixed(2)), o.floor === undefined ? min : Math.max(min, o.floor), max); },
      live: (v) => { d.v = v; show(); }, commit: (v) => o.commit(v), click: () => {} });
  });
  bar.addEventListener('dblclick', () => o.commit(o.reset || 0));
  bar.addEventListener('keydown', (k) => { const s = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[k.key]; if (!s) return; k.preventDefault(); o.commit(clamp(Number((d.v + s * (o.step || 1) * (k.shiftKey ? 10 : 1)).toFixed(2)), o.floor === undefined ? min : Math.max(min, o.floor), max)); });
  show();
  return bar;
}

/* ---------- spring ---------- */
const settleOf = (decay) => Math.min(3, 9.2 / Math.max(decay, 2));
function spring(o) {
  const d = { f: o.frequency, k: o.decay };
  const cv = canvas('mg-spring-cv', 'Spring — drag: left / right = frequency, up / down = decay');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const val = h('span', { class: 'mg-v', 'data-fresh': '' }), right = h('span', { class: 'mg-r', 'data-fresh': '' });
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv), acc = css(cv, '--accent', '#8052ff'), dim = css(cv, '--line-strong', '#333'), amb = css(cv, '--accent-2', '#ffb829');
    c.strokeStyle = dim; c.lineWidth = 1; c.beginPath(); c.moveTo(0, H * 0.34); c.lineTo(Wd, H * 0.34); c.stroke();
    c.strokeStyle = acc; c.lineWidth = 2.2; c.beginPath();
    for (let x = 0; x <= Wd; x++) { const t = x / Wd * 2.5, y = 1 - Math.exp(-d.k * t * 0.5) * Math.cos(2 * Math.PI * d.f * t); x ? c.lineTo(x, H * 0.92 - y * H * 0.58) : c.moveTo(x, H * 0.92 - y * H * 0.58); }
    c.stroke();
    const sx = settleOf(d.k) / 2.5 * Wd; c.strokeStyle = amb; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(sx, 6); c.lineTo(sx, H - 6); c.stroke(); c.setLineDash([]);
    val.textContent = `${d.f.toFixed(1)} Hz · decay ${d.k}`; right.textContent = `≈ ${Math.max(0, Math.round(d.f * settleOf(d.k) * 0.8))} bounces · settles in ${settleOf(d.k).toFixed(1)} s`;
  };
  const at = (m) => { const r = cv.getBoundingClientRect(); return [Math.round(clamp((m.clientX - r.left) / r.width, 0, 1) * 100) / 10, Math.round((2 + clamp(1 - (m.clientY - r.top) / r.height, 0, 1) * 28) * 2) / 2]; };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const v0 = [d.f, d.k]; track(e, { el: cv, v0, both: true, value: (v, m) => { const p = at(m); bub.show(m, `${p[0].toFixed(1)} Hz · decay ${p[1]}`); return p; }, live: (v) => { [d.f, d.k] = v; draw(); }, commit: (v) => { bub.hide(); o.commit(v[0], v[1]); }, click: () => { const p = at(e); o.commit(p[0], p[1]); } }); });
  cv.addEventListener('dblclick', () => o.commit(2.5, 5));
  keys(cv, (dx, dy) => o.commit(clamp(Math.round((d.f + dx * 0.1) * 10) / 10, 0, 10), clamp(d.k + dy * 0.5, 2, 30)));
  later(draw);
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-spring' }, h('div', { class: 'mg-k' }, h('b', {}, 'Spring'), val, right), box, h('div', { class: 'mg-hint' }, 'Drag: ↔ how fast it shakes · ↕ how soon it stops · double-click: 2.5 Hz, 5'));
}

/* ---------- wave ---------- */
const SHAPES = [['sine', 'Sine', 'M1 7 C3 0,5 0,7 7 S11 14,13 7'], ['triangle', 'Triangle', 'M1 11L4 3l6 8 3-8'], ['rampDown', 'Saw', 'M1 3l6 8V3l6 8'], ['square', 'Square', 'M1 11V3h6v8h6V3']];
function waveAt(shape, p) { const u = ((p % 1) + 1) % 1; return shape === 'square' ? (u < 0.5 ? 1 : -1) : shape === 'triangle' ? 1 - 4 * Math.abs(u - 0.5) : shape === 'rampDown' ? 1 - 2 * u : shape === 'rampUp' ? 2 * u - 1 : Math.sin(u * 2 * Math.PI); }
function wave(o) {
  const d = { len: o.length, sp: o.speed };
  const cv = canvas('mg-wave-cv', 'Wave — drag left / right to stretch it');
  const box = h('div', { class: 'mg-fr' }, cv), bub = bubble(box);
  const draw = (now) => {
    const { c, W: Wd, H } = W.prep(cv), N = 14, ph = now === null || now === undefined ? 0 : now / 1000 * d.sp, ink = css(cv, '--text', '#fff'), dim = css(cv, '--line-strong', '#333'), amb = css(cv, '--accent-2', '#ffb829');
    c.strokeStyle = dim; c.lineWidth = 1.5; c.beginPath(); for (let x = 0; x <= Wd; x++) { const v = waveAt(o.shape, x / Wd * N / d.len - ph); x ? c.lineTo(x, H / 2 - v * H * 0.3) : c.moveTo(x, H / 2 - v * H * 0.3); } c.stroke();
    const lw = Math.min(d.len / N * Wd, Wd - 16); c.strokeStyle = amb; c.beginPath(); c.moveTo(8, H - 8); c.lineTo(8 + lw, H - 8); c.moveTo(8, H - 12); c.lineTo(8, H - 4); c.moveTo(8 + lw, H - 12); c.lineTo(8 + lw, H - 4); c.stroke();
    for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * Wd, v = waveAt(o.shape, (i + 0.5) / d.len - ph); c.fillStyle = ink; c.beginPath(); c.arc(x, H / 2 - v * H * 0.3, 3.3, 0, Math.PI * 2); c.fill(); }
  };
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const v0 = d.len; track(e, { el: cv, v0, value: (v, m) => { const L = clamp(Math.round(v0 * Math.pow(2, (m.clientX - e.clientX) / 140 * ((m.ctrlKey || m.metaKey) ? 0.25 : 1)) * 2) / 2, 0.5, 1000); bub.show(m, `one wave = ${L} items`); return L; }, live: (v) => { d.len = v; }, commit: (v) => { bub.hide(); o.commit({ waveLength: v }); } }); });
  cv.addEventListener('dblclick', () => o.commit({ waveLength: 6 }));
  keys(cv, (dx) => o.commit({ waveLength: clamp(d.len + dx * 0.5, 0.5, 1000) }));
  W.animated(cv, draw);
  const speed = h('span', { class: 'mg-num', 'data-key': 'mg-wave-speed', 'data-fresh': '', role: 'slider', tabindex: '0', 'aria-label': 'Wave speed', title: 'Wave speed (waves a second) — drag ↔ · left of 0 runs it backwards · double-click: 0.5' });
  const showSp = () => { speed.textContent = `${d.sp < 0 ? '◀' : d.sp > 0 ? '▶' : '■'} ${Math.abs(d.sp).toFixed(2)} waves/s`; };
  speed.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const v0 = d.sp; track(e, { el: speed, v0, value: (v, m) => { let s = Math.round((v0 + (m.clientX - e.clientX) / 120 * (m.shiftKey ? 10 : (m.ctrlKey || m.metaKey) ? 0.25 : 1)) * 20) / 20; if (Math.abs(s) < 0.04) s = 0; return clamp(s, -20, 20); }, live: (v) => { d.sp = v; showSp(); }, commit: (v) => o.commit({ waveSpeed: v }) }); });
  speed.addEventListener('dblclick', () => o.commit({ waveSpeed: 0.5 }));
  showSp();
  return h('div', { class: 'mg-ctl', 'data-key': 'mg-wave' },
    head('Wave', `one wave = ${d.len} items`, null),
    h('div', { class: 'mg-tabs', role: 'radiogroup', 'aria-label': 'Wave shape' }, SHAPES.map(([id, label, path]) => h('button', { class: 'mg-tab', role: 'radio', 'aria-checked': String(o.shape === id), 'data-key': `mg-wave-${id}`, onclick: () => o.commit({ waveShape: id }), html: `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.4"/></svg><span>${label}</span>` }))),
    box, h('div', { class: 'mg-row' }, h('span', { class: 'mg-hint' }, 'Speed'), speed, h('span', { class: 'mg-hint' }, 'drag the wave ↔ to stretch it')));
}

module.exports = { columns, clones, spacing, ring, strength, spring, wave, waveAt, settleOf, ARC_SNAPS, ROW_SNAPS, AUTO_SP, SHAPES };
