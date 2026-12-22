'use strict';
/**
 * Looks + Styles Instruments (v1.11, docs/features/LOOK_INSTRUMENTS.md — the owner: "make the Look page the same way";
 * Looks and Styles stay two pages). Control's `cc-looks` and `cc-styles` pages, built like Entry, the Counter,
 * Backgrounds and MoGraph: a live stage of the real result, the choice beside it, what it changes under it, one Apply.
 *
 * It is NOT a second engine: Looks writes `glass.thick` / `glass.apply` args, Styles writes `design.style` args
 * (`argsFor`, pure, tested against the schemas); the stage is the tiles' own drawing (studio/thumbs.js), which now
 * reads the tools' own values — glass.lookValues / thick.thickValues with your tint and the parts you keep on, and
 * styles.STYLES[style].params at your Amount — so what plays is what Apply writes.
 *
 *   Looks   Thick · Flat in the stage's corner; the looks beside it; under it the tint (the look's own colour, six
 *           swatches or any colour), the parts as one strip of switches (Thick: Dispersion · Reflection · Highlights
 *           · Shadow · Caustics; Flat: Rim light · Tint layer · Shadow), "One piece" as a light (2+ layers), and
 *           Fine-tune: the look's main numbers as sliders (v1.24) — a number you set is the tool's own arg
 *   Styles  the styles beside the stage; drag the card up / down to set the Amount (the number next to the hand);
 *           the Amount bar, Every for the Light Sweep, and Fine-tune: the effect's own numbers as sliders (v1.24)
 */
const { h, icon } = require('./dom');
const W = require('./widgets');
const S = require('../../core/schema');
const GL = require('../../features/glass/tools');
const TH = require('../../features/glass/thick');
const ST = require('../../features/design/styles');

const LKEY = 'look-inst', SKEY = 'style-inst';
const THICK = Object.entries(TH.THICK_LOOKS).map(([id, l]) => [id, l.label]);
const FLAT = Object.entries(GL.LOOKS).map(([id, l]) => [id, l.label]);
const PARTS = {
  thick: [['prism', 'Dispersion', 'Red / blue fringes at the edge'], ['reflection', 'Reflection', 'The light reflected on top'], ['highlights', 'Highlights', 'The studio highlight on the lit edge'], ['shadow', 'Shadow', 'A soft shadow under the glass'], ['caustics', 'Caustics', 'Light focused through the glass below it']],
  flat: [['rim', 'Rim light', 'A bright edge on the lit side'], ['tintLayer', 'Tint layer', 'A coloured layer over the glass'], ['shadow', 'Shadow', 'A soft shadow under the glass']]
};
const SWATCHES = ['#FFFFFF', '#CFEFFF', '#3A7BFF', '#8052FF', '#FF6A4D', '#FFB829', '#10131A'];
const LDEF = { family: 'thick', thick: 'glaze', flat: 'liquid', tint: '', merge: false, parts: { thick: {}, flat: {} }, nums: {} };
const SDEF = { style: 'softShadow', amount: 1, every: 3, nums: {} };
const STYLE_IDS = Object.keys(ST.STYLES);

const read = (app, key, def) => { let v = null; try { v = app.services.store.get(key, null); } catch (_) { v = null; } return Object.assign({}, def, v || {}, key === LKEY ? { parts: Object.assign({ thick: {}, flat: {} }, (v && v.parts) || {}) } : {}); };
const write = (app, key, def, patch) => { try { app.services.store.set(key, Object.assign(read(app, key, def), patch)); } catch (_) { /* preview without a store */ } app.render(); };
const lookSt = (app) => read(app, LKEY, LDEF), styleSt = (app) => read(app, SKEY, SDEF);
/** v1.24: the numbers you set, per look / style (empty = its own). */
const numKey = (page, st) => (page === 'styles' ? st.style : `${st.family}:${st[st.family]}`);
const numsOf = (page, st) => (st.nums || {})[numKey(page, st)] || {};
const partOn = (st, fam, id) => st.parts[fam][id] !== false;

/** What the page will run (pure, tested). page: 'looks' | 'styles'. */
function argsFor(page, st) {
  if (page === 'styles') return { tool: 'design.style', label: ST.STYLES[st.style].label, args: Object.assign({ style: st.style, amount: st.amount, every: st.every }, numsOf('styles', st)) };
  if (st.family === 'flat') {
    const a = Object.assign({ look: st.flat, tint: st.tint || '' }, numsOf('looks', st));
    PARTS.flat.forEach(([id]) => { a[id] = partOn(st, 'flat', id); });
    return { tool: 'glass.apply', label: `${GL.LOOKS[st.flat].label} Glass`, args: a };
  }
  const a = Object.assign({ look: st.thick, tint: st.tint || '', merge: !!st.merge }, numsOf('looks', st));
  PARTS.thick.forEach(([id]) => { a[id] = partOn(st, 'thick', id); });
  return { tool: 'glass.thick', label: TH.THICK_LOOKS[st.thick].label, args: a };
}
const fullArgs = (app, r) => { const tool = app.services.registry.get(r.tool); return Object.assign(S.defaults((tool && tool.params) || {}), r.args); };
/** Fine-tune's rows (pure, tested): [arg, label, value After Effects gets, the look's own, min, max, step, unit]. */
const SHOW = { distance: 200, softness: 360, glowRadius: 240, glowIntensity: 4, width: 240, sweepIntensity: 200, refractionAmount: 120, frostAmount: 40, brightnessAmount: 40 };
function numberRows(page, st) {
  const { args } = argsFor(page, st), plain = argsFor(page, Object.assign({}, st, { nums: {} })).args;
  if (page === 'styles') {
    const own = Object.fromEntries(ST.valuesOf(plain));
    return ST.valuesOf(args).map(([name, v]) => { const k = Object.keys(ST.NUMBERS).find((x) => ST.NUMBERS[x][0] === name), N = ST.NUMBERS[k]; return [k, name, v, own[name], N[1], Math.max(SHOW[k] || N[2], v, own[name]), N[3], ST.UNITS[k] || '']; });
  }
  const flat = st.family === 'flat', val = flat ? GL.lookValues : TH.thickValues, v = val(args.look, args.tint, args), own = val(args.look, args.tint);
  // a part you switched off has no number to tune
  const on = (k) => !(k === 'dispersionAmount' && args.prism === false) && !(k === 'rimAmount' && args.rim === false);
  return (flat ? TH.FLAT_NUMBERS : TH.THICK_NUMBERS).filter(on).map((k) => { const N = TH.NUMBERS[k]; return [k, N[1], v[N[0]], own[N[0]], N[2] < 0 ? -(SHOW[k] || 100) : N[2], Math.max(SHOW[k] || N[3], v[N[0]], own[N[0]]), 1, '']; });
}

/* ---------- the stage: the tiles' own drawing, big ---------- */
function stageCanvas(key, th, aspect) {
  const cv = h('canvas', { class: 'lk-cv', 'data-key': `${key}|${JSON.stringify(th)}`, 'aria-label': 'Preview', style: { aspectRatio: aspect || '16 / 10' } });
  const thumbs = require('./studio/thumbs');
  W.animated(cv, (now) => { const { c, W: Wd, H } = W.prep(cv); thumbs.draw(c, Wd, H, now === null ? Object.assign({}, th, { still: true }) : th, now === null ? 1.6 : now / 1000); });
  return cv;
}
const led = (key, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': key, disabled: !!why, title: why || title, onclick: tap }, label);
const round2 = (v) => Math.round(v * 100) / 100;
/** Fine-tune: real sliders on the numbers the tool writes. Double-click puts the look's own number back. */
function fineTune(page, st, set) {
  const X = require('./ccControls'), key = numKey(page, st), cur = numsOf(page, st);
  const put = (next) => set({ nums: Object.assign({}, st.nums, { [key]: next }) });
  const without = (k) => { const n = Object.assign({}, cur); delete n[k]; return n; };
  return h('div', { class: 'mg-ctl lk-nums', 'data-key': 'lk-nums' },
    h('div', { class: 'mg-k' }, h('b', {}, 'Fine-tune'), h('span', { class: 'mg-r' }, Object.keys(cur).length ? h('button', { class: 'mg-chip', 'data-key': 'lk-reset', title: 'Put every number back to its own', onclick: () => put({}) }, 'Reset') : 'drag, type, double-click resets')),
    numberRows(page, st).map(([k, label, v, own, min, max, step, unit]) => X.bar(`lk-${k}`, { slim: true, label, unit, value: round2(v), min, max, step, reset: round2(own), title: `${label}: ${round2(own)}${unit} is its own\nDrag, type, or double-click to put it back`,
      commit: (x) => put(round2(x) === round2(own) ? without(k) : Object.assign({}, cur, { [k]: x })) })));
}

/* ---------- Looks ---------- */
function renderLooks(app, s) {
  const X = require('./ccControls');
  const st = lookSt(app), r = argsFor('looks', st), fam = st.family, list = fam === 'flat' ? FLAT : THICK, cur = fam === 'flat' ? st.flat : st.thick;
  const n = ((s.ctx && s.ctx.layers) || []).length;
  const set = (patch) => write(app, LKEY, LDEF, patch);
  const famPill = h('div', { class: 'en-life lk-fam', role: 'radiogroup', 'aria-label': 'Kind of glass', 'data-key': 'lk-fam' }, [['thick', 'Thick', 'Thick Glass — real refraction through a bevel, dispersion, caustics'], ['flat', 'Flat', 'Flat UI glass — frost, tint and a rim on the layer']].map(([id, label, title]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(fam === id), 'data-key': `lk-fam-${id}`, title, onclick: () => set({ family: id }) }, label)));
  const stage = h('div', { class: 'cc-sq en-stage lk-stage', 'data-key': 'lk-stage' },
    h('div', { class: 'en-frame', 'data-key': 'lk-frame' }, stageCanvas('lk-cv', { k: fam === 'flat' ? 'glass' : 'thick', look: cur, args: r.args }), famPill),
    h('div', { class: 'en-stage-cap', 'data-key': 'lk-cap' },
      h('span', { class: 'en-cap-t' }, h('b', {}, r.label), h('span', {}, fam === 'flat' ? 'flat glass on the layer · its sliders stay live' : 'thick glass · real refraction through its bevel')),
      fam === 'thick' ? h('span', { class: 'en-leds' }, led('lk-led-merge', 'One piece', st.merge, () => set({ merge: !st.merge }), 'One glass over every selected layer — they refract as one piece', n < 2 ? 'Select 2 or more layers to make them one piece' : null)) : null));
  const col = X.strip('lk-look', list.map(([id, label]) => [id, label, h('span', { class: 'lk-gl', 'aria-hidden': 'true', style: { '--c': (fam === 'flat' ? GL.lookValues(id, '') : TH.thickValues(id, '')).tint } })]), cur, (v) => set(fam === 'flat' ? { flat: v } : { thick: v }),
    { label: 'Look', cls: 'en-moves lk-col', titleOf: (id, name) => name });
  const tint = h('div', { class: 'mg-ctl', 'data-key': 'lk-tint' },
    h('div', { class: 'mg-k' }, h('b', {}, 'Tint'), h('span', { class: 'mg-v' }, st.tint || 'the look’s own'), h('span', { class: 'mg-r' }, 'over the glass')),
    h('div', { class: 'mg-chips', role: 'radiogroup', 'aria-label': 'Tint' },
      h('button', { class: 'mg-chip', role: 'radio', 'aria-checked': String(!st.tint), 'data-key': 'lk-tint-own', title: 'The look’s own colour', onclick: () => set({ tint: '' }) }, 'Look colour'),
      SWATCHES.map((c) => h('button', { class: 'mg-sw', role: 'radio', 'aria-checked': String(String(st.tint).toUpperCase() === c), 'data-key': `lk-sw-${c.slice(1)}`, style: { background: c }, title: c, 'aria-label': `Tint ${c}`, onclick: () => set({ tint: c }) })),
      (() => { const inp = h('input', { type: 'color', class: 'lk-pick', 'data-fk': 'lk-pick', value: /^#[0-9a-f]{6}$/i.test(st.tint) ? st.tint : '#ffffff', 'aria-label': 'Any colour', title: 'Any colour' }); inp.addEventListener('change', (e) => set({ tint: String(e.target.value).toUpperCase() })); return h('label', { class: 'mg-chip lk-any', title: 'Any colour' }, inp, 'Any'); })()));
  const parts = h('div', { class: 'mg-ctl', 'data-key': 'lk-parts' },
    h('div', { class: 'mg-k' }, h('b', {}, 'Parts'), h('span', { class: 'mg-r' }, 'only what you keep on is built')),
    // one light per part (they wrap — never a cut word); only what you keep on is built
    h('div', { class: 'mg-chips lk-parts', role: 'group', 'aria-label': 'Parts', 'data-key': 'lk-parts-row' }, PARTS[fam].map(([id, label, title]) => h('button', {
      class: `en-led ${partOn(st, fam, id) ? 'on' : ''}`, role: 'switch', 'aria-checked': String(partOn(st, fam, id)), 'data-key': `lk-part-${id}`, title,
      onclick: () => set({ parts: Object.assign({}, st.parts, { [fam]: Object.assign({}, st.parts[fam], { [id]: !partOn(st, fam, id) }) }) }) }, label))));
  return h('div', { class: 'en en19 lk', 'data-key': 'lk' },
    h('div', { class: 'en-l', 'data-key': 'lk-l' }, h('div', { class: 'en-top', 'data-key': 'lk-top' }, stage, col), tint),
    h('div', { class: 'en-r', 'data-key': 'lk-r' }, parts, fineTune('looks', st, set)));
}

/* ---------- Styles ---------- */
const STYLE_GLYPH = {
  softShadow: '<rect x="4" y="3" width="10" height="7" rx="1.5" fill="currentColor"/><rect x="5" y="9" width="10" height="4" rx="2" fill="currentColor" opacity=".3"/>',
  deepShadow: '<rect x="4" y="2" width="10" height="7" rx="1.5" fill="currentColor"/><rect x="4" y="9" width="12" height="6" rx="3" fill="currentColor" opacity=".22"/>',
  glow: '<circle cx="9" cy="8" r="6.5" fill="currentColor" opacity=".25"/><rect x="5" y="5" width="8" height="6" rx="1.5" fill="currentColor"/>',
  lightSweep: '<rect x="3" y="4" width="12" height="8" rx="1.5" fill="currentColor" opacity=".55"/><path d="M8 13 11 3" stroke="#fff" stroke-width="1.6"/>'
};
function renderStyles(app, s) {
  const X = require('./ccControls');
  const st = styleSt(app), r = argsFor('styles', st), SD = ST.STYLES[st.style];
  const set = (patch) => write(app, SKEY, SDEF, patch);
  // a new Amount is a new size: the numbers it drives go back to it (Direction and intensities stay as you set them)
  const setAmount = (v) => set({ amount: v, nums: Object.assign({}, st.nums, { [st.style]: Object.fromEntries(Object.entries(numsOf('styles', st)).filter(([k]) => !['distance', 'softness', 'glowRadius', 'width'].includes(k))) }) });
  const live = { amount: st.amount };
  const cv = stageCanvas('st-cv', { k: 'style', style: st.style, args: r.args }, '16 / 10');
  cv.setAttribute('data-fresh', '');
  cv.classList.add('st-drag');
  const box = h('div', { class: 'en-frame mg-fr', 'data-key': 'st-frame' }, cv);
  const bub = h('span', { class: 'mg-bub', 'data-fresh': '' }); box.appendChild(bub);
  // drag the card up / down: the Amount (bigger and softer up) — one commit on release
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault();
    const thumbs = require('./studio/thumbs');
    require('./scrub').track(e, { el: cv, marks: [cv], v0: st.amount, vert: true, per: 0.01, factor: (m) => ((m.ctrlKey || m.metaKey) ? 0.25 : m.shiftKey ? 3 : 1),
      value: (v, m) => { const a = Math.round(Math.min(3, Math.max(0.2, v)) * 20) / 20; const b = box.getBoundingClientRect(); const p = Object.fromEntries(SD.params({ amount: a, every: st.every })); bub.style.left = `${m.clientX - b.left}px`; bub.style.top = `${m.clientY - b.top}px`; bub.textContent = `${a}× · ${Object.entries(p).filter(([k]) => k !== 'Direction').map(([k, val]) => `${k} ${Math.round(val)}`).join(' · ')}`; bub.classList.add('on'); return a; },
      live: (v) => { live.amount = v; const { c, W: Wd, H } = W.prep(cv); thumbs.draw(c, Wd, H, { k: 'style', style: st.style, args: Object.assign({}, r.args, { amount: v }) }, 1.6); },
      commit: (v) => { bub.classList.remove('on'); setAmount(v); }, click: () => {} });
  });
  cv.addEventListener('dblclick', () => setAmount(1));
  cv.title = 'Drag the card up / down: Amount (Shift faster, Ctrl fine) · double-click: 1×';
  const stage = h('div', { class: 'cc-sq en-stage st-stage', 'data-key': 'st-stage' }, box,
    h('div', { class: 'en-stage-cap', 'data-key': 'st-cap' }, h('span', { class: 'en-cap-t' }, h('b', {}, SD.label), h('span', {}, `${ST.nameOf(st.style)} · drag the card ↕`))));
  const col = X.strip('st-style', STYLE_IDS.map((id) => [id, ST.STYLES[id].label, h('span', { class: 'lk-sg', 'aria-hidden': 'true', html: `<svg width="18" height="16" viewBox="0 0 18 16">${STYLE_GLYPH[id]}</svg>` })]), st.style, (v) => set({ style: v }),
    { label: 'Style', cls: 'en-moves lk-col', titleOf: (id, name) => `${name} — ${ST.STYLES[id].hint}` });
  const amount = X.bar('st-amount', { slim: true, label: 'Amount', unit: '×', value: st.amount, min: 0.2, max: 3, step: 0.05, reset: 1, title: 'Bigger and softer above 1, tighter below\nDrag · double-click: 1×', commit: setAmount });
  const every = st.style === 'lightSweep' ? X.bar('st-every', { slim: true, label: 'Every', unit: 's', value: st.every, min: 1, max: 20, step: 0.5, reset: 3, title: 'The sweep crosses once every … seconds, from the playhead\nDrag · double-click: 3 s', commit: (v) => set({ every: v }) }) : null;
  return h('div', { class: 'en en19 lk', 'data-key': 'st' },
    h('div', { class: 'en-l', 'data-key': 'st-l' }, h('div', { class: 'en-top', 'data-key': 'st-top' }, stage, col)),
    h('div', { class: 'en-r', 'data-key': 'st-r' },
      h('div', { class: 'mg-ctl', 'data-key': 'st-amount-c' }, amount, every, st.style === 'lightSweep' ? h('div', { class: 'mg-hint' }, `It crosses the layer once every ${st.every} s from the playhead (its centre is an expression that reads the layer’s own box).`) : null),
      fineTune('styles', st, set)));
}

/* ---------- the bar ---------- */
function bar(app, s, page) {
  const lib = require('./studio/library');
  const r = argsFor(page, page === 'styles' ? styleSt(app) : lookSt(app));
  const args = fullArgs(app, r);
  const rd = lib.readiness(app, { id: `inst-${page}`, label: r.label, tool: r.tool, args });
  let line = rd.ok ? null : rd.hint;
  if (!line && s.ctx) { try { const c = require('../../core/toolcard').card(app.services.registry.get(r.tool), args, s.ctx, app.services); line = (c.warnings && c.warnings[0]) || (c.target ? `on ${c.target}` : null); } catch (_) { line = null; } }
  const verb = 'Apply';
  return h('div', { class: `cc-mix cc-pick ${rd.ok ? '' : 'blocked'}`, 'data-key': `lk-bar-${page}`, role: 'region', 'aria-label': page === 'styles' ? 'Styles' : 'Looks' },
    h('div', { class: 'cc-mix-row' }, h('span', { class: 'cc-mix-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'cc-mix-t', title: line || '' }, h('b', {}, r.label), line ? ` · ${line}` : ''),
      h('button', { class: 'btn primary cc-apply', 'data-key': `lk-apply-${page}`, disabled: !!(!rd.ok || s.running), title: rd.ok ? `${verb} — one Ctrl+Z` : rd.hint, onclick: () => apply(app, page) }, icon('play', 'sm'), verb)));
}
async function apply(app, page) {
  const s = app.state.get();
  if (s.running) return null;
  const r = argsFor(page, page === 'styles' ? styleSt(app) : lookSt(app));
  const res = await app.runTool(r.tool, fullArgs(app, r), { label: r.label });
  if (res) app.toast(res.status === 'success' || res.status === 'partial' ? (res.summary || r.label) : `${r.label}: ${(res.errors || res.reasons || [res.status]).join(' · ')}`, 3000, res.status === 'success' ? 'ok' : 'err');
  return res;
}
const render = (app, s, page) => (page === 'styles' ? renderStyles(app, s) : renderLooks(app, s));

module.exports = { render, bar, apply, argsFor, numberRows, numKey, lookSt, styleSt, LKEY, SKEY, LDEF, SDEF, THICK, FLAT, PARTS };
