'use strict';
/**
 * The Pro side of MOE Quick's wheel in After Effects (v1.43, docs/features/QUICK_PRO.md - the owner approved all sixteen on
 * 2026-12-30). A slice is `pro:<id>`; what it does is the tool of the same name (features/pro/tools.js). Here: the pictures, the
 * words it is found by, the eight, and the list Comp Check leaves. (Premiere Pro has its own: premiere/overlay/app/ui/pro.js.)
 */
const { h, icon } = require('./dom');
const P = require('./proPick'), { G, K } = P.pens;
/** [id, name, icon, picture on the Light's pen] */
const AE = [
  ['silky', 'Silky Keys', 'ease', (d, t) => { const k = G(t, 0.1, 0.7), x = 14 + 64 * k, v = Math.sin(Math.PI * k); for (let i = 4; i > 0; i--) { d.c.save(); d.c.globalAlpha = 0.16; d.star(x - i * 5 * v, 24, 11, 0, d.A); d.c.restore(); } d.star(x, 24, 11, 0, d.A); d.line([[14, 52], [78, 52]], d.G, 1.6); K(d, 14, 52); K(d, 78, 52); }],
  ['push', 'Slow Zoom', 'resize', (d, t) => { const k = G(t, 0.05, 0.85); d.star(46, 24, 11 + 11 * k, 0, d.A); d.line([[12, 54], [80, 54]], d.G, 1.6); d.line([[12, 54], [12 + 68 * k, 54]], d.A, 1.6); K(d, 12, 54); K(d, 80, 54); }],
  ['ramp', 'Speed Ramp', 'clock', (d, t) => { const f = (x) => 12 + 34 * Math.exp(-Math.pow((x - 0.5) * 5.5, 2)); d.line(Array.from({ length: 31 }, (_, i) => [8 + i * 2.53, f(i / 30)]), d.G, 2); const u = t < 0.3 ? t * 1.2 : t < 0.7 ? 0.36 + (t - 0.3) * 0.7 : 0.64 + (t - 0.7) * 1.2; d.star(8 + 76 * u, f(u), 8, 0, d.A); }],
  ['tight', 'Tight Pre-comp', 'precomp', (d, t) => { const k = G(t, 0.2, 0.6); [[20, 40], [30, 34], [26, 44]].forEach(([x, w], i) => d.box(x + (20 - x) * k, 10 + i * 14 + (14 - i * 14 + 6) * k, w + (54 - w) * k, 9 + 5 * k, 4, [d.A, d.G, d.A][i])); [[20 - 14 * (1 - k)], [74 + 10 * (1 - k)]].forEach(([x]) => d.line([[x, 6], [x, 54]], d.T, 1.8)); }],
  ['dup', 'True Duplicate', 'copy', (d, t) => { const k = G(t, 0.2, 0.6), one = (x, f) => { d.box(x, 6, 30, 13, 4, f); d.line([[x + 15, 19], [x + 15, 27], [x + 4, 27], [x + 4, 34]], f, 1.4); d.line([[x + 15, 27], [x + 26, 27], [x + 26, 34]], f, 1.4); d.box(x - 3, 34, 14, 12, 4, f); d.box(x + 19, 34, 14, 12, 4, f); }; if (k) one(31 + 23 * k, d.A); one(31 - 23 * k, d.G); }],
  ['matte', 'Auto Matte', 'eye', (d, t) => { const k = G(t, 0.25, 0.65); d.c.save(); d.c.globalAlpha = 1 - 0.85 * k; for (let i = 0; i < 5; i++) d.box(10 + i * 15, 8, 12, 42, 3, d.G); d.c.restore(); d.c.save(); d.c.beginPath(); d.c.arc(46, 29, 4 + 16 * k, 0, 7); d.c.clip(); for (let i = 0; i < 5; i++) d.box(10 + i * 15 + 6 * t, 8, 12, 42, 3, d.A); d.c.restore(); }],
  ['seq', 'Smart Sequence', 'stagger', (d, t) => { const k = G(t, 0.2, 0.6); [0, 1, 2].forEach((i) => { const x = 8 + i * 23 * k, y = 8 + i * 16; d.box(x, y, 31, 11, 4, i % 2 ? d.G : d.A); if (k > 0.9 && i) { K(d, x, y + 5.5); K(d, x + 8, y + 5.5); } }); }],
  ['check', 'Comp Check', 'check', (d, t) => { const y = 6 + 46 * G(t, 0.05, 0.75); [8, 21, 34, 47].forEach((q, i) => { d.box(10, q, 58, 8, 3, i === 2 ? d.G : d.A); if (y > q + 3) { if (i === 2) K(d, 79, q + 4); else d.line([[75, q + 4], [78, q + 7], [84, q + 1]], d.A, 1.8); } }); d.line([[8, y], [86, y]], d.T, 1.4); }],
  ['freeze', 'Freeze Hold', 'snowflake', (d, t) => { const k = G(t, 0.25, 0.6); d.box(6, 36, 32, 14, 4, d.G); d.box(38 + 22 * k, 36, 28, 14, 4, d.G); if (k) d.box(39, 36, 20 * k, 14, 4, d.A); d.star(46, 18, 9, 0, d.A); d.line([[38, 30], [38, 56]], d.T, 1.8); }],
  ['loop', 'Seamless Loop', 'refresh', (d, t) => { const q = t * 2 * Math.PI, P = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 2 * Math.PI; return [46 + 30 * Math.sin(a), 30 + 13 * Math.sin(2 * a)]; }); d.line(P, d.G, 1.8); d.star(46 + 30 * Math.sin(q), 30 + 13 * Math.sin(2 * q), 8, 0, d.A); }],
  ['depth', 'Parallax 2.5D', 'layers', (d, t) => { const k = Math.sin(t * 6.28); [[26, 9, 3, d.G], [46, 13, 9, d.G], [62, 17, 17, d.A]].forEach(([x, r, m, f]) => d.star(x + m * k * 0.7, 28, r, 0, f)); }],
  ['cover', 'Fill Frame', 'resize', (d, t) => { const k = G(t, 0.2, 0.6); d.c.save(); d.c.beginPath(); d.c.rect(14, 6, 64, 44); d.c.clip(); d.box(33 - 21 * k, 16 - 12 * k, 26 + 42 * k, 20 + 28 * k, 4, d.A); d.c.restore(); d.rect(14, 6, 64, 44, d.G); }],
  ['scenes', 'Scene Split', 'scissors', (d, t) => { const x = 8 + 76 * G(t, 0.05, 0.75), c = [8, 32, 60, 84]; [0, 1, 2].forEach((i) => { const cut = x > c[i + 1] ? 3 : 0; d.box(c[i], 24, c[i + 1] - c[i] - cut, 18, cut ? 4 : 1, x > c[i] + 2 && i % 2 === 0 ? d.A : d.G); }); d.line([[x, 14], [x, 52]], d.T, 1.8); }],
  ['colour', 'Colour Link', 'palette', (d, t) => { const k = G(t, 0.2, 0.55); [[18, 12], [46, 8], [74, 12]].forEach(([x, y]) => { d.line([[46, 46], [46 + (x - 46) * k, 46 + (y + 6 - 46) * k]], d.T, 1.4); d.star(x, y + 3, 9, 0, t > 0.55 ? d.A : d.G); }); d.dot(46, 46, 7, d.A); }],
  ['time', 'Fit Time', 'trim', (d, t) => { const k = G(t, 0.25, 0.65), e = 84 - 28 * k; d.box(8, 10, 30, 11, 4, d.A); d.box(22, 25, 34, 11, 4, d.A); d.box(8, 40, e - 8, 11, 4, d.G); d.line([[e, 4], [e, 56]], d.T, 1.8); }],
  ['render', 'Render Ready', 'play', (d, t) => { const k = G(t, 0.15, 0.5), q = G(t, 0.5, 0.8); d.box(8, 34, 76, 14, 4, d.G); d.box(8 + 12 * k, 34, 76 - 32 * k, 14, 4, d.A); d.line([[8 + 12 * k, 28], [8 + 12 * k, 54]], d.T, 1.8); d.line([[84 - 20 * k, 28], [84 - 20 * k, 54]], d.T, 1.8); if (q) d.star(46, 16, 9 * q, 0, d.A); }]
];
/** id: [what it needs is the tool's own rule, what it does, words it is found by] */
const ABOUT = {
  silky: ['', 'Smooths the whole move, with no stop at the keys between', 'ease smooth keyframes motion blur تنعيم حركة ناعمه'],
  push: ['', 'A soft push-in over the Work Area, with a Life number for hand movement', 'camera ken burns handheld زوم بطيء تقريب كاميرا'],
  ramp: ['', 'Fast, slow at the playhead, fast again. The same length', 'time remap slow motion سرعه بطيء سلو موشن'],
  tight: ['', 'A pre-comp as big and as long as its content. Nothing shifts', 'precompose crop trim بريكومب'],
  dup: ['', 'A separate copy, with every pre-comp inside it', 'deep independent copy comp نسخه مستقله تكرار'],
  matte: ['', 'The top layer becomes the matte: Alpha or Luma by its picture', 'track mask luma alpha ماسك مات'],
  seq: ['', 'One after the other, with cross-fades that fit', 'slideshow stagger sequence layers تسلسل ورا بعض'],
  check: ['', 'Finds what would go wrong in the render. Changes nothing', 'missing fonts errors preflight مراجعه فحص اخطاء'],
  freeze: ['', 'Holds this frame for a second, then goes on. Shift: later layers move too', 'freeze frame pause stop تثبيت فريم وقوف'],
  loop: ['', 'Closes the move and repeats it. The Work Area is one turn', 'cycle repeat gif تكرار لوب'],
  depth: ['', 'Layers in depth with a soft camera. The first frame does not change', '3d camera parallax عمق كاميرا بارالاكس'],
  cover: ['', 'Fills the frame without stretching. Tall pictures get a blurred copy behind', 'fit scale vertical reels خلفيه ريلز ملء'],
  scenes: ['', 'Finds the cuts in a video: one layer per shot', 'scene edit detection cut split تقطيع مشاهد لقطات'],
  colour: ['', 'The colours of shapes and solids on one Null', 'color palette global link الوان ربط'],
  time: ['', 'Ends the comp with the last thing you see', 'trim comp duration length مده قص الكومب'],
  render: ['', 'Into the Render Queue with the next version number. You start it', 'export output version رندر تصدير']
};
const { BY, all, slots, picture } = P.wheel(AE);
const pick = (app, one) => P.pick(app, { list: AE, about: ABOUT, slots }, one);

/** The tool's own rules on what is selected now: never a second list of them. */
function ready(app, id) {
  const ctx = app.state.get().ctx, t = app.services.registry.get(`pro.${id}`); if (!ctx || !t) return { ok: !!t };
  if (!ctx.comp) return { ok: false, hint: 'open a comp' };
  const r = t.prepare({}, ctx); return r.ok ? r : { ok: false, hint: r.error[0].toLowerCase() + r.error.slice(1) };
}

let asked = null; // Fit Time on a comp that is inside another one: the second press on the same comp does it
async function run(app, x, e) {
  const id = x[0], comp = ((app.state.get().ctx || {}).comp || {}).id, args = id === 'freeze' && e && e.shiftKey ? { push: true } : id === 'time' && asked && asked.comp === comp && Date.now() - asked.at < 120000 ? { anyway: true } : {};
  asked = null;
  const r = await app.runTool(`pro.${id}`, args, { label: x[1] }), out = (r && r.result) || {}, p = app.quickPicked;
  if (r && r.code === 'ASK') asked = { comp, at: Date.now() };
  if (p && r && r.ok) { if (out.on !== undefined) p.on = out.on || (id === 'render' ? 'It is in the Render Queue' : ''); p.undo = p.undo && !out.keep; }
  if (r && r.ok && out.items && out.items.length && app.showQuick) { found(app, out); return r; }
  return require('./quickSearch').said(app, r, x[1]);
}
function resolve(ref) {
  const x = BY.get(ref); if (!x) return null;
  return { id: ref, ref, label: x[1], icon: x[2], fam: 'make', where: 'Pro', kbd: null, hint: ABOUT[x[0]][1], tool: `pro.${x[0]}`, args: {}, ready: (app) => ready(app, x[0]), run: (app, e) => run(app, x, e) };
}
const ITEMS = AE.map((x) => ({ id: `pro:${x[0]}`, ref: `pro:${x[0]}`, name: x[1], kind: 'ae-pro', icon: x[2], tag: 'Pro', tool: `pro.${x[0]}`, desc: `${ABOUT[x[0]][1]} ${ABOUT[x[0]][2]} pro` })), items = () => ITEMS;

/* ---------- what Comp Check found: each row opens its comp with the layer selected ---------- */
const LOOK = { missing: 'folder', font: 'type', expression: 'code', solo: 'eye', guide: 'grid', large: 'resize' };
function found(app, out) {
  const box = h('div', { class: 'pro-pick pro-list', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'What Comp Check found' });
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  const gone = () => { document.removeEventListener('keydown', key, true); box.remove(); app.quickSheet = false; app.quickPick = null; };
  const end = (quiet) => { if (quiet === true) { gone(); return; } const hid = app.quickHide ? app.quickHide() : Promise.resolve(); hid.then(() => { gone(); app.closeQuick(); }); };
  const open = (it) => { const hid = app.quickHide ? app.quickHide() : Promise.resolve(); hid.then(() => { gone(); app.quickPicked = null; return app.runTool('pro.goTo', { compId: it.compId, layerId: it.layerId, time: it.time || 0 }, { label: 'Go to Layer' }); })
    .then((r) => { if (r && !r.ok) app.toast((r.errors || ['It is not there any more'])[0], 4000, 'warn'); app.closeQuick(); }); };
  const n = out.items.length;
  box.append(h('div', { class: 'pro-h' }, h('b', {}, 'Comp Check'), h('span', { role: 'status' }, `${n}${out.truncated ? '+' : ''} to look at`), h('button', { class: 'pro-ok', onclick: () => end() }, 'Close')),
    h('div', { class: 'pro-l' }, ...out.items.map((it) => h('button', { title: `${it.layer}: ${it.text}. In ${it.comp}. Press to go there`, onclick: () => open(it) }, icon(LOOK[it.kind] || 'info', 'sm'), h('span', {}, h('b', {}, it.layer), h('span', {}, it.text), h('small', {}, it.comp))))));
  app.quickSheet = true; app.quickPicked = null; app.quickPick = end;
  document.body.appendChild(box); document.addEventListener('keydown', key, true); P.focusOwn(box.querySelector('.pro-l button'));
  if (app.quickShape) requestAnimationFrame(app.quickShape);
}
module.exports = { slots, pick, all, picture, resolve, items, ABOUT };
