'use strict';
/**
 * The Pro wheel of MOE Quick for Premiere Pro (v1.40, docs/features/QUICK_PRO.md - the owner approved the sixteen and choosing eight of them).
 * A slice is `pro:<id>`; what it does is premiere/uxp/pro.js, over the link. Here: the pictures, when it is possible, the eight, and the page that picks them.
 */
const { h, icon } = require('./dom');
const R = require('../../core/pr/run'), W = require('./host');
const L = (a, b, k) => a + (b - a) * k;
const E = (t) => t * t * (3 - 2 * t), G = (t, a, b) => E(Math.max(0, Math.min(1, (t - a) / (b - a))));
const K = (d, x, y) => d.dia(x, y, d.T, 6);
/** [id, name, icon, picture on the Light's pen] */
const PR = [
  ['punch', 'Punch In', 'scissors', (d, t) => { const k = G(t, 0.35, 0.55); d.box(8, 38, 36, 14, 4, d.G); d.box(48, 38 - 5 * k, 36, 14 + 6 * k, 4, k ? d.A : d.G); d.star(66, 18, 8 + 6 * k, 0, d.A); d.star(26, 18, 8, 0, d.G); d.line([[46, 8 + 10 * G(t, 0.1, 0.35)], [46, 54]], d.T, 2); }],
  ['push', 'Slow Push', 'resize', (d, t) => { const k = G(t, 0.05, 0.85); d.star(46, 24, 11 + 11 * k, 0, d.A); d.line([[12, 54], [80, 54]], d.G, 1.6); d.line([[12, 54], [12 + 68 * k, 54]], d.A, 1.6); K(d, 12, 54); K(d, 80, 54); }],
  ['zoom', 'Zoom Cut', 'grade', (d, t) => { const a = G(t, 0.15, 0.45), b = G(t, 0.45, 0.8); if (t < 0.45) d.star(46, 28, 12 + 26 * a, 0, d.A); else { d.star(46, 28, 38 - 18 * b, 1.6, d.A); } if (t > 0.3 && t < 0.62) for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; d.line([[46 + 24 * Math.cos(q), 28 + 24 * Math.sin(q)], [46 + 36 * Math.cos(q), 28 + 36 * Math.sin(q)]], d.T, 1.8); } }],
  ['jcut', 'J-Cut', 'moveLR', (d, t) => { const k = G(t, 0.25, 0.6); d.box(8, 12, 36, 13, 4, d.G); d.box(48, 12, 36, 13, 4, d.A); d.box(8, 36, 36 - 16 * k, 13, 4, d.G); d.box(48 - 16 * k, 36, 36 + 16 * k, 13, 4, d.A); d.line([[46, 4], [46, 56]], d.T, 1.6); }],
  ['duck', 'Duck Music', 'sliders', (d, t) => { const k = G(t, 0.2, 0.6); d.box(30, 8, 32, 12, 4, d.A); for (let i = 0; i < 19; i++) { const x = 8 + i * 4.2, inn = x > 28 && x < 63, h = (10 + 12 * Math.abs(Math.sin(i * 1.7))) * (inn ? 1 - 0.7 * k : 1); d.box(x, 44 - h / 2, 2.4, h, 1.2, d.G); } d.line([[8, 32], [24, 32], [30, 32 + 14 * k], [62, 32 + 14 * k], [68, 32], [84, 32]], d.T, 2); }],
  ['fade', 'Fade In & Out', 'ease', (d, t) => { const k = G(t, 0.15, 0.6), y = 14 + 30 * (1 - k); d.box(8, 48, 76, 6, 3, d.G); d.line([[8, 44], [8 + 20 * k, 44 - 30 * k], [84 - 20 * k, 44 - 30 * k], [84, 44]], d.A, 2); K(d, 8 + 20 * k, y); K(d, 84 - 20 * k, y); K(d, 8, 44); K(d, 84, 44); }],
  ['fill', 'Vertical Fill', 'layers', (d, t) => { const k = G(t, 0.25, 0.65); if (k) { d.c.save(); d.c.globalAlpha = 0.45 * k; d.box(46 - 16 * k, 28 - 27 * k, 32 * k, 54 * k, 5, d.A); d.c.restore(); } d.rect(30, 1, 32, 54, d.G); d.box(30, 19, 32, 18, 3, d.A); }],
  ['beat', 'Beat Hit', 'target', (d, t) => { const p = [0.2, 0.48, 0.76]; let k = 0; p.forEach((q) => { if (t >= q) k = Math.max(k, Math.exp(-(t - q) * 14)); }); d.star(46, 24, 14 + 10 * k, 0, d.A); d.line([[10, 54], [82, 54]], d.G, 1.6); p.forEach((q) => (t >= q ? K(d, 10 + 72 * q, 54) : d.dia(10 + 72 * q, 54, d.G, 6))); }],
  ['beatcut', 'Cut to Beat', 'pulse', (d, t) => { const k = G(t, 0.2, 0.6), a = [8, 26, 58, 84], b = [8, 33, 58, 84]; [0, 1, 2].forEach((i) => { const x = L(a[i], b[i], k) + (i === 1 ? 0 : 0), e = L([22, 64, 80][i], b[i + 1], k); d.box(x, 32, e - x - 2, 15, 4, [d.A, d.G, d.A][i]); }); [33, 58, 84].forEach((x) => K(d, x, 18)); }],
  ['gaps', 'Close Gaps', 'alignLeft', (d, t) => { const k = G(t, 0.25, 0.65); [[8, 20, 8], [38, 18, 30], [68, 16, 50]].forEach(([x, w, e]) => d.box(L(x, e, k), 22, w, 16, 4, d.A)); if (k < 0.9) [[33], [62]].forEach(([x]) => d.arrow(x, 30, -0.4, d.T)); }],
  ['click', 'Clean Joins', 'spark', (d, t) => { const k = G(t, 0.3, 0.65); for (let i = 0; i < 19; i++) { const x = 8 + i * 4.2, q = Math.min(1, Math.abs(x - 45) / 14), h = (12 + 18 * Math.abs(Math.sin(i * 1.7))) * (1 - k * (1 - q)); d.box(x, 30 - h / 2, 2.4, h, 1.2, x < 45 ? d.A : d.G); } d.line([[45, 8], [45, 52]], d.T, 1.8); }],
  ['whip', 'Whip Cut', 'moveLR', (d, t) => { const k = G(t, 0.2, 0.7), v = Math.sin(Math.PI * k); [[46 - 70 * k, d.G], [116 - 70 * k, d.A]].forEach(([x, f]) => { for (let i = 4; i > 0; i--) { d.c.save(); d.c.globalAlpha = 0.16; d.star(x + i * 7 * v, 28, 14, 0, f); d.c.restore(); } d.star(x, 28, 14, 0, f); }); }],
  ['split', 'Split Screen', 'cells', (d, t) => { const k = G(t, 0.25, 0.65); d.box(18, 8, 56 - 29 * k, 44, 5, d.A); if (k) d.box(74 - 27 * k, 8, 27 * k, 44, 5, d.G); d.line([[46, 6], [46, 6 + 48 * k]], d.T, 1.8); }],
  ['pip', 'PiP Corner', 'precomp', (d, t) => { const k = G(t, 0.2, 0.6); d.rect(14, 6, 64, 46, d.G); d.box(14 + 36 * k, 6 + 26 * k, 64 - 40 * k, 46 - 30 * k, 5, d.A); }],
  ['shake', 'Impact Shake', 'target', (d, t) => { const q = Math.max(0, t - 0.25), a = t < 0.25 ? 0 : 9 * Math.exp(-q * 6); d.star(46 + a * Math.sin(q * 60), 28 + a * 0.7 * Math.cos(q * 47), 16, 0, d.A); d.line([[10, 54], [82, 54]], d.G, 1.6); K(d, 28, 54); }],
  ['check', 'Final Check', 'check', (d, t) => { const x = 8 + 76 * G(t, 0.05, 0.8); d.box(8, 32, 28, 15, 4, d.A); d.box(38, 32, 3, 15, 1, d.A); d.box(50, 32, 34, 15, 4, d.A); d.line([[x, 24], [x, 54]], d.G, 1.8); if (x > 39) K(d, 39, 16); if (x > 46) K(d, 46, 16); }]
];
/** id: [what it needs, what it does, words it is found by] */
const ABOUT = {
  punch: ['video', '12% closer from the playhead on. Several clips: every second one', 'jump cut enlarge قرب تقريب زوم'],
  push: ['video', 'A slow move closer over the whole clip, gentler on a long one', 'ken burns زوم بطيء تقريب'],
  zoom: ['seq', 'A fast push and a blur through the nearest cut', 'transition punch انتقال زوم'],
  jcut: ['seq', 'The next clip’s sound comes in early, the picture stays', 'audio lead split edit صوت'],
  duck: ['audio', 'Select the music: 12 dB lower wherever other sound lies over it', 'music voice sidechain موسيقى صوت توطيه'],
  fade: ['clip', 'Picture and sound come in and go out', 'ظهور اختفاء فيد'],
  fill: ['video', 'A blurred copy of the clip fills the frame behind it', 'reels shorts background blur ريلز طولي خلفيه'],
  beat: ['video', 'A small pulse on every marker', 'markers music pulse ايقاع بيت ماركر'],
  beatcut: ['video', 'The selected clips end on the markers', 'markers music edit ايقاع بيت'],
  gaps: ['seq', 'Closes what is empty on every track', 'space ripple فراغات مسافات'],
  click: ['seq', 'Two quiet frames at every cut in the sound', 'audio pop click crossfade صوت طقطقه'],
  whip: ['seq', 'A fast slide and a blur through the nearest cut', 'pan transition swipe انتقال سحبه'],
  split: ['two', '2, 3 or 4 clips above each other, side by side', 'grid collage تقسيم شاشه'],
  pip: ['video', 'Small in a corner with a shadow. Again: the next corner', 'picture in picture ركن صغير'],
  shake: ['video', 'A hit at the playhead that dies away', 'camera impact هزه رجه'],
  check: ['seq', 'Marks black gaps, very short clips and clips that are off', 'export review مراجعه فحص']
};
const BY = new Map(PR.map((x) => [`pro:${x[0]}`, x])), all = [...BY.keys()];
const picksOf = (app) => (((app.services.settings.get().ui.pie || {}).pro) || []).filter((x, i, l) => BY.has(x) && l.indexOf(x) === i);
/** The eight on the wheel: the person's own, or the first eight. */
const slots = (app) => { const p = picksOf(app); return p.length === 8 ? p : all.slice(0, 8); };
const picture = (id) => (BY.get(id) || [])[3] || null;

function ready(app, need) {
  const ctx = app.state.get().ctx, l = (ctx && ctx.layers) || [], v = l.filter((x) => x.type !== 'audio').length;
  if (ctx && ctx.project === false) return { ok: false, hint: 'open a project' };
  if (ctx && !ctx.comp) return { ok: false, hint: 'open a sequence' };
  if (!app.services.link.linked) return { ok: false, hint: 'needs 25.6' };
  if (!ctx || need === 'seq') return { ok: true };
  if (need === 'clip' && !l.length) return { ok: false, hint: 'select a clip' };
  if (need === 'audio' && l.length === v) return { ok: false, hint: 'select the music' };
  if (need === 'video' && !v) return { ok: false, hint: 'select a video clip' };
  if (need === 'two' && (v < 2 || v > 4)) return { ok: false, hint: 'select 2 to 4 clips' };
  return { ok: true };
}
function resolve(r) {
  const x = BY.get(r); if (!x) return null; const a = ABOUT[x[0]];
  return { id: r, ref: r, label: x[1], icon: x[2], fam: 'make', where: 'Pro', kbd: null, hint: a[1], ready: (app) => ready(app, a[0]), run: (app) => R.run(app, r, x[1]) };
}
const items = () => PR.map((x) => ({ ref: `pro:${x[0]}`, name: x[1], kind: 'ae-pro', icon: x[2], tag: 'Pro', desc: `${ABOUT[x[0]][1]} ${ABOUT[x[0]][2]} pro` }));

/** Choose eight of the sixteen: over the wheel, one solid surface (main.js SHAPED). Nothing is kept until Done. */
function pick(app) {
  let mine = slots(app).slice(), say = '';
  const box = h('div', { class: 'pro-pick', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Choose eight Pro commands' });
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  const end = (quiet) => { document.removeEventListener('keydown', key, true); box.remove(); app.quickPick = null; if (quiet !== true) { app.pro = true; app.showQuick({ still: true }); } };
  const keep = () => { const ui = app.services.settings.get().ui; app.services.settings.update({ ui: { pie: Object.assign({}, ui.pie || {}, { pro: mine.slice() }) } }); end(); };
  const tap = (id, at) => { say = ''; const free = mine.indexOf(null); if (at >= 0) mine[at] = null; else if (free < 0) say = 'Take one out first'; else mine[free] = id; draw(id); };
  const draw = (at) => {
    const n = mine.filter(Boolean).length;
    box.replaceChildren(h('div', { class: 'pro-h' }, h('b', {}, 'Your eight'), h('span', { role: 'status' }, say || `${n} of 8`),
      h('button', { class: 'pro-no', title: 'Leave it as it was (Esc)', onclick: () => end() }, 'Cancel'), h('button', { class: 'pro-ok', disabled: n < 8, onclick: keep }, 'Done')),
    h('div', { class: 'pro-g' }, ...PR.map((x) => { const id = `pro:${x[0]}`, i = mine.indexOf(id); return h('button', { class: i >= 0 ? 'on' : '', 'data-id': id, 'aria-pressed': String(i >= 0), title: ABOUT[x[0]][1], onclick: () => tap(id, i) }, i >= 0 ? h('i', {}, String(i + 1)) : null, icon(x[2], 'sm'), h('span', {}, x[1])); })));
    if (at) { const b = box.querySelector(`[data-id="${at}"]`); if (b) b.focus({ preventScroll: true }); }
  };
  app.quickPick = end; draw(); document.body.appendChild(box); document.addEventListener('keydown', key, true); if (app.quickShape) requestAnimationFrame(app.quickShape);
}
module.exports = { slots, pick, all, picture, resolve, items, ABOUT };
