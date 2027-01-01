'use strict';
/**
 * The Pro side of the wheel (v1.40, docs/features/QUICK_PRO.md): what both programs share - the page that picks the eight, and the
 * pens of the pictures. The commands themselves are app/ui/pro.js: After Effects' here, Premiere Pro's in premiere/overlay.
 */
const { h, icon, focusOwn } = require('./dom');
const L = (a, b, k) => a + (b - a) * k;
const E = (t) => t * t * (3 - 2 * t), G = (t, a, b) => E(Math.max(0, Math.min(1, (t - a) / (b - a))));
const K = (d, x, y) => d.dia(x, y, d.T, 6);

/** list → { all, picture, slots }: the person's own eight, or the first eight. */
function wheel(list) {
  const BY = new Map(list.map((x) => [`pro:${x[0]}`, x])), all = [...BY.keys()];
  const picksOf = (app) => (((app.services.settings.get().ui.pie || {}).pro) || []).filter((x, i, l) => BY.has(x) && l.indexOf(x) === i);
  return { BY, all, slots: (app) => { const p = picksOf(app); return p.length === 8 ? p : all.slice(0, 8); }, picture: (id) => (BY.get(id) || [])[3] || null };
}

/** Choose eight of the sixteen: over the wheel, one solid surface (main.js SHAPED). Nothing is kept until Done. */
function pick(app, { list, about, slots }, one) { // one: the slice that was right-clicked; a single pick fills it and is kept
  if (app.quickPick) return; // it is open: Enter again on the gear behind it
  const swap = Number.isInteger(one) && one >= 0; let mine = slots(app).slice(), say = swap ? `For slice ${one + 1}` : '';
  const box = h('div', { class: 'pro-pick', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Choose eight Pro commands' });
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } };
  const end = (quiet) => { document.removeEventListener('keydown', key, true); app.quickPick = null;
    if (app.quickShape && quiet !== true) { box.classList.add('gone'); setTimeout(() => box.remove(), 220); } else box.remove(); // v1.46 painted until the wheel has the window (main.js SHAPED)
    if (quiet !== true) { app.pro = true; app.showQuick({ still: true, soft: true }); } };
  const keep = () => { const ui = app.services.settings.get().ui; app.services.settings.update({ ui: { pie: Object.assign({}, ui.pie || {}, { pro: mine.slice() }) } }); end(); };
  const tap = (id, at) => { if (swap) { const was = mine[one]; if (at >= 0) mine[at] = was; mine[one] = id; keep(); return; } say = ''; const free = mine.indexOf(null); if (at >= 0) mine[at] = null; else if (free < 0) say = 'Take one out first'; else mine[free] = id; draw(id); };
  const draw = (at) => {
    const n = mine.filter(Boolean).length;
    box.replaceChildren(h('div', { class: 'pro-h' }, h('b', {}, swap ? 'Change it' : 'Your eight'), h('span', { role: 'status' }, say || `${n} of 8`),
      h('button', { class: 'pro-no', title: 'Leave it as it was (Esc)', onclick: () => end() }, 'Cancel'), swap ? null : h('button', { class: 'pro-ok', disabled: n < 8, onclick: keep }, 'Done')),
    h('div', { class: 'pro-g' }, ...list.map((x) => { const id = `pro:${x[0]}`, i = mine.indexOf(id); return h('button', { class: i >= 0 ? 'on' : '', 'data-id': id, 'aria-pressed': String(i >= 0), title: about[x[0]][1], onclick: () => tap(id, i) }, i >= 0 ? h('i', {}, String(i + 1)) : null, icon(x[2], 'sm'), h('span', {}, x[1])); })));
    if (at) { const b = box.querySelector(`[data-id="${at}"]`); if (b) focusOwn(b); }
  };
  app.quickPick = end; draw(); document.body.appendChild(box); document.addEventListener('keydown', key, true); if (app.quickShape) requestAnimationFrame(app.quickShape);
}
module.exports = { focusOwn, pick, wheel, pens: { L, E, G, K } };
