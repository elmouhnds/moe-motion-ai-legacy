'use strict';
/**
 * Number Counter composer (v1.6, docs/features/COUNTER.md — the owner: "compare with that counter and make ours better,
 * in our style; add the new riyal sign, the dirham and the dollar").
 * One instrument, one composer: a live stage that counts with the SAME code After Effects runs (features/quick/
 * counterFormat SRC — the preview and the Source Text expression are one function), the choices drawn as what they
 * produce (each chip shows the real output), and one Count. Every setting is an arg of `quick.counter`.
 */
const { h, icon } = require('../dom');
const W = require('../widgets');
const X = require('../ccControls');
const CF = require('../../../features/quick/counterFormat');
const PLAN = require('../../../features/quick/animatePlan');
const S = require('../../../core/schema');

const KEY = 'counter';
const TOOL = 'quick.counter';
const DEFAULTS = { from: 0, to: 50000, duration: 2, decimals: 0, prefix: '', suffix: '', ease: 'smooth', settle: false,
  style: 'number', group: 'comma', mark: 'dot', sign: 'minus', pad: 0, digits: 'latin', currency: 'none', currencyAt: 'auto' };
const FEELS = [['linear', 'Linear'], ['smooth', 'Smooth'], ['gentle', 'Gentle'], ['snappy', 'Snappy'], ['expo', 'Expo']];
/** v1.8: the riyal and dirham signs are drawn by the bundled sign fonts (css/tokens.css, MOE Display) — no stand-in. */
const shown = (txt) => txt;

function argsOf(app) {
  let saved = null;
  try { saved = app.services.store.get(KEY, null); } catch (_) { saved = null; }
  return Object.assign({}, DEFAULTS, saved || {});
}
function set(app, patch) {
  try { app.services.store.set(KEY, Object.assign(argsOf(app), patch)); } catch (_) { /* preview without a store */ }
  app.render();
}
/** The keys the counter writes (the tool's own: animatePlan.keysFor + the settle key) — the stage plays them. */
const keysOf = (a) => PLAN.keysFor(PLAN.easePair(a.ease), 0, a.duration, a.from, a.to, a.settle && a.to !== a.from ? a.to + (a.to - a.from) * 0.04 : undefined);
const fullArgs = (app, a) => { const tool = app.services.registry.get(TOOL); return Object.assign(S.defaults((tool && tool.params) || {}), a); };

function stage(a) {
  const sig = JSON.stringify(a);
  const cv = h('canvas', { class: 'en-canvas cn-canvas', 'data-key': `cn-canvas|${sig}`, 'aria-label': 'Preview of the counter' });
  const keys = keysOf(a), loop = a.duration + 1;
  W.animated(cv, (now) => {
    const { c, W: Wd, H: Hd } = W.prep(cv);
    const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
    const t = now === null ? a.duration : ((now / 1000) % loop);
    const txt = shown(CF.format(PLAN.valueAt(keys, t), a));
    c.fillStyle = css('--bg-sunken', '#000'); c.fillRect(0, 0, Wd, Hd);
    let size = Math.min(Hd * 0.42, 64);
    c.font = `800 ${size}px ${css('--display', 'sans-serif')}`;
    while (c.measureText(txt).width > Wd - 32 && size > 14) { size -= 2; c.font = `800 ${size}px ${css('--display', 'sans-serif')}`; }
    c.fillStyle = css('--text', '#fff'); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(txt, Wd / 2, Hd * 0.46);
    // the count's progress, under the number (the same keys, so a settle shows past the end)
    const p = (PLAN.valueAt(keys, t) - a.from) / ((a.to - a.from) || 1);
    c.fillStyle = css('--line', 'rgba(255,255,255,.1)'); c.fillRect(24, Hd * 0.78, Wd - 48, 3);
    c.fillStyle = css('--accent', '#8052ff'); c.fillRect(24, Hd * 0.78, Math.max(0, Math.min(1.1, p)) * (Wd - 48), 3);
  });
  return h('div', { class: 'cc-sq en-stage cn-stage', 'data-key': 'cn-stage' }, cv,
    h('div', { class: 'en-stage-cap' }, h('b', { dir: 'auto' }, shown(`${CF.format(a.from, a)} → ${CF.format(a.to, a)}`)),
      h('span', {}, `${a.duration} s${a.settle ? ' · settles' : ''} · the text After Effects will show`)));
}

/**
 * v1.8: the same design as the Entry composer (the owner: one studied design, not a page of loose buttons) — MODULES
 * (ccControls.card) on an 8 px rhythm; choices are STRIPS whose cells show their own output; numbers are slim rows.
 */
function render(app) {
  const a = argsOf(app);
  const s = app.state.get();
  const with_ = (patch) => Object.assign({}, a, patch);
  const plain = { currency: 'none', prefix: '', suffix: '', pad: 0, sign: 'minus' };
  const sample = (v, patch) => X.samplePic(CF.format(v, with_(Object.assign({}, plain, patch))));
  const cur = CF.currency(a.currency);
  const strip = (key, items, val, pick, o) => X.strip(key, items, val, pick, o);
  const count = X.card('count', 'Count', null, [
    h('div', { class: 'cn-range' },
      X.field('cn-from', { label: 'From', value: a.from, step: 1, min: -1e9, max: 1e9, commit: (v) => set(app, { from: v }) }),
      h('span', { class: 'cn-arrow', 'aria-hidden': 'true' }, icon('chev', 'sm')),
      X.field('cn-to', { label: 'To', value: a.to, step: 1, min: -1e9, max: 1e9, commit: (v) => set(app, { to: v }) })),
    h('div', { class: 'cn-time' },
      X.bar('cn-dur', { slim: true, label: 'Duration', unit: 's', value: a.duration, min: 0.1, max: 10, step: 0.05, reset: DEFAULTS.duration, title: 'How long it counts', commit: (v) => set(app, { duration: v }) }),
      X.toggle('cn-settle', 'Settle', a.settle, () => set(app, { settle: !a.settle }), 'Goes a little past the end number and settles back')),
    strip('cn-feel', FEELS.map(([id, label]) => [id, label, X.curvePic(id)]), a.ease, (v) => set(app, { ease: v }), { label: 'Feel' })
  ], 'cn-g-count');
  const number = X.card('number', 'Number', null, [
    strip('cn-style', ['number', 'compact', 'mmss', 'hms'].map((id) => [id, { number: 'Number', compact: 'Short', mmss: 'Minutes', hms: 'Hours' }[id], sample({ number: 1234.5, compact: 48200, mmss: 125, hms: 3725 }[id], { style: id })]), a.style, (v) => set(app, { style: v, decimals: v === 'compact' && !a.decimals ? 1 : a.decimals }), { label: 'Style' }),
    h('div', { class: 'cn-pair' },
      h('div', { class: 'cn-cap' }, 'Decimals', strip('cn-dec', [0, 1, 2, 3, 4].map((d) => [d, String(d), null]), a.decimals, (v) => set(app, { decimals: v }), { label: 'Decimals', cls: 'cn-small' })),
      h('div', { class: 'cn-cap' }, 'Digits', strip('cn-digits', ['latin', 'arabic'].map((id) => [id, id === 'latin' ? 'Latin' : 'Arabic', sample(123, { digits: id, style: 'number', decimals: 0 })]), a.digits, (v) => set(app, { digits: v }), { label: 'Digits', iconOnly: true }))),
    strip('cn-group', ['comma', 'dot', 'space', 'none'].map((id) => [id, { comma: 'Comma', dot: 'Dot', space: 'Space', none: 'None' }[id], sample(1234567, { group: id, style: 'number', decimals: 0 })]), a.group, (v) => set(app, { group: v, separator: v !== 'none' }), { label: 'Grouping' }),
    h('div', { class: 'cn-pair' },
      h('div', { class: 'cn-cap' }, 'Mark', strip('cn-mark', ['dot', 'comma'].map((id) => [id, id === 'dot' ? 'Point' : 'Comma', sample(0.5, { mark: id, decimals: 1, style: 'number', group: 'none' })]), a.mark, (v) => set(app, { mark: v }), { label: 'Mark', iconOnly: true })),
      h('div', { class: 'cn-cap' }, 'Sign', strip('cn-sign', ['minus', 'both'].map((id) => [id, id === 'minus' ? 'Minus only' : 'Plus too', sample(25, { sign: id, style: 'number', decimals: 0 })]), a.sign, (v) => set(app, { sign: v }), { label: 'Sign', iconOnly: true }))),
    X.bar('cn-pad', { slim: true, label: 'Zeros', unit: '', value: a.pad, min: 0, max: 6, step: 1, reset: 0, sub: a.pad ? CF.format(7, with_({ style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', group: 'none' })) : 'off', title: 'At least this many digits (007)', commit: (v) => set(app, { pad: v }) })
  ], 'cn-g-number');
  // v1.8 (the owner + SAMA's rules): signs, never letters; the riyal and dirham always left of the value with a space
  const symbol = X.card('symbol', 'Symbol', cur[6] ? h('span', { title: 'The official usage rules: the sign always on the left of the value, in every language, with a space; never letters' }, 'always left · a space') : null, [
    strip('cn-sym', CF.CURRENCIES.map(([id, glyph, , , label]) => [id, label, h('span', { class: 'cn-glyph' }, glyph || '—')]), a.currency, (v) => set(app, { currency: v }), { label: 'Symbol', cls: 'cn-syms' }),
    a.currency !== 'none' && !cur[6] ? strip('cn-at', [['auto', 'Auto', null], ['before', 'Before', null], ['after', 'After', null]], a.currencyAt, (v) => set(app, { currencyAt: v }), { label: 'Place', cls: 'cn-small' }) : null,
    h('div', { class: 'cn-two' },
      X.text('cn-prefix', { label: 'Before', value: a.prefix, placeholder: 'e.g. +', commit: (v) => set(app, { prefix: v }) }),
      X.text('cn-suffix', { label: 'After', value: a.suffix, placeholder: 'e.g. users', commit: (v) => set(app, { suffix: v }) }))
  ], 'cn-g-symbol');
  return h('div', { class: 'view cn', 'data-key': 'cn' },
    h('div', { class: 'en' },
      h('div', { class: 'en-l' }, stage(a), count),
      h('div', { class: 'en-r' }, number, symbol)),
    bar(app, s, a));
}

/** The bar: what it will do (the tool's own card) and one Count. */
function bar(app, s, a) {
  const lib = require('../studio/library');
  const args = fullArgs(app, a);
  const rd = lib.readiness(app, { id: 'counter', label: 'Number Counter', tool: TOOL, args });
  let line = rd.ok ? null : rd.hint;
  if (!line && s.ctx) {
    try { const c = require('../../../core/toolcard').card(app.services.registry.get(TOOL), args, s.ctx, app.services); line = (c.warnings && c.warnings[0]) || (c.target ? `on ${c.target}` : null); } catch (_) { line = null; }
  }
  return h('div', { class: `cc-mix cc-pick cn-bar ${rd.ok ? '' : 'blocked'}`, 'data-key': 'cn-bar', role: 'region', 'aria-label': 'Counter' },
    h('div', { class: 'cc-mix-row' },
      h('span', { class: 'cc-mix-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'cc-mix-t', title: line || '' }, h('b', {}, 'Number Counter'), line ? ` · ${line}` : ''),
      h('button', { class: 'btn primary cc-apply', 'data-key': 'cn-apply', disabled: !!(!rd.ok || s.running), title: rd.ok ? 'Count on the selected text layers' : rd.hint,
        onclick: () => app.runTool(TOOL, args, { label: 'Number Counter' }).then((r) => r && app.toast(r.status === 'success' ? (r.summary || 'Counter') : `Counter: ${(r.errors || r.reasons || [r.status]).join(' · ')}`, 3000, r.status === 'success' ? 'ok' : 'err')) },
      icon('play', 'sm'), 'Count')));
}

module.exports = { render, argsOf, keysOf, shown, DEFAULTS, KEY };
