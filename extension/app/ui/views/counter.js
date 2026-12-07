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
/**
 * The new official signs (riyal U+20C1, Unicode 17 · dirham U+20C3, Unicode 18) are not in the panel's fonts yet, so the
 * panel cannot draw them: it shows the ISO code in their place and SAYS so (a labelled stand-in — LIVE_PREVIEW rule).
 * After Effects gets the real character; the tool's card asks for a font that has it.
 */
const STAND_IN = { '\u20C1': 'SAR', '\u20C3': 'AED' };
const drawable = {};
function canDraw(ch) {
  if (ch in drawable) return drawable[ch];
  let ok = false;
  try {
    const c = document.createElement('canvas').getContext('2d');
    if (c) { c.font = '32px sans-serif'; const w = c.measureText(ch).width, none = c.measureText('\u0378').width; ok = w > 0 && Math.abs(w - none) > 0.5; }
  } catch (_) { ok = false; }
  drawable[ch] = ok;
  return ok;
}
/** The text to draw in the panel: the real one, or the stand-in code where the panel has no glyph. */
const shown = (txt) => Object.keys(STAND_IN).reduce((t, ch) => (t.includes(ch) && !canDraw(ch) ? t.split(ch).join(STAND_IN[ch]) : t), txt);
const standsIn = (a) => { const g = CF.currency(a.currency)[1]; return !!(STAND_IN[g] && !canDraw(g)); };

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
      h('span', {}, standsIn(a) ? `${CF.currency(a.currency)[4]}: ${STAND_IN[CF.currency(a.currency)[1]]} stands in for the new sign this panel's font lacks — After Effects gets the real sign` : `${a.duration} s${a.settle ? ' · settles' : ''} · the text After Effects will show`)));
}

const seg = (key, label, items, cur, onPick) => h('div', { class: 'ccx-row', 'data-key': `cn-row-${key}` }, h('span', { class: 'ccx-k' }, label),
  h('div', { class: 'cc-seg cn-seg', role: 'radiogroup', 'aria-label': label }, items.map(([id, name]) => h('button', { class: 'cc-segb', role: 'radio', 'aria-checked': String(id === cur), 'data-key': `cn-${key}-${id}`, onclick: () => onPick(id) }, name))));

function render(app) {
  const a = argsOf(app);
  const s = app.state.get();
  const with_ = (patch) => Object.assign({}, a, patch);
  const sample = (v, patch) => X.samplePic(CF.format(v, with_(patch)));
  const styleSample = { number: 1234.5, compact: 48200, mmss: 125, hms: 3725 };
  const cur = CF.currency(a.currency);
  return h('div', { class: 'view cn', 'data-key': 'cn' },
    h('div', { class: 'en' },
      h('div', { class: 'en-l' },
        stage(a),
        h('section', { class: 'cc-group', 'aria-label': 'Count', 'data-key': 'cn-g-count' }, h('div', { class: 'cc-cap' }, 'Count'),
          h('div', { class: 'cn-range' },
            X.field('cn-from', { label: 'From', value: a.from, step: 1, min: -1e9, max: 1e9, commit: (v) => set(app, { from: v }) }),
            h('span', { class: 'cn-arrow', 'aria-hidden': 'true' }, icon('chev', 'sm')),
            X.field('cn-to', { label: 'To', value: a.to, step: 1, min: -1e9, max: 1e9, commit: (v) => set(app, { to: v }) })),
          h('div', { class: 'cn-time' },
            X.bar('cn-dur', { label: 'Duration', unit: 's', value: a.duration, min: 0.1, max: 10, step: 0.05, reset: DEFAULTS.duration, title: 'How long it counts', commit: (v) => set(app, { duration: v }) }),
            X.toggle('cn-settle', 'Settle', a.settle, () => set(app, { settle: !a.settle }), 'Goes a little past the end number and settles back')),
          X.drawnChips('cn-feel', 'Feel', FEELS.map(([id, label]) => [id, label, X.curvePic(id)]), a.ease, (v) => set(app, { ease: v })))),
      h('div', { class: 'en-r' },
        h('section', { class: 'cc-group', 'aria-label': 'Number', 'data-key': 'cn-g-number' }, h('div', { class: 'cc-cap' }, 'Number'),
          X.drawnChips('cn-style', 'Style', ['number', 'compact', 'mmss', 'hms'].map((id) => [id, { number: 'Number', compact: 'Short', mmss: 'Minutes', hms: 'Hours' }[id], sample(styleSample[id], { style: id, currency: 'none', prefix: '', suffix: '' })]), a.style, (v) => set(app, { style: v, decimals: v === 'compact' && !a.decimals ? 1 : a.decimals })),
          seg('dec', 'Decimals', [0, 1, 2, 3, 4].map((d) => [d, String(d)]), a.decimals, (v) => set(app, { decimals: v })),
          X.drawnChips('cn-group', 'Grouping', ['comma', 'dot', 'space', 'none'].map((id) => [id, { comma: 'Comma', dot: 'Dot', space: 'Space', none: 'None' }[id], sample(1234567, { group: id, style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', pad: 0, sign: 'minus' })]), a.group, (v) => set(app, { group: v, separator: v !== 'none' })),
          X.drawnChips('cn-mark', 'Mark', ['dot', 'comma'].map((id) => [id, id === 'dot' ? 'Point' : 'Comma', sample(0.5, { mark: id, decimals: 1, style: 'number', currency: 'none', prefix: '', suffix: '', pad: 0, group: 'none' })]), a.mark, (v) => set(app, { mark: v })),
          h('div', { class: 'cn-two' },
            X.drawnChips('cn-sign', 'Sign', ['minus', 'both'].map((id) => [id, id === 'minus' ? 'Minus only' : 'Plus too', sample(25, { sign: id, style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', pad: 0 })]), a.sign, (v) => set(app, { sign: v })),
            X.knob('cn-pad', { label: 'Zeros', unit: '', value: a.pad, min: 0, max: 6, step: 1, reset: 0, sub: a.pad ? `${CF.format(7, with_({ style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', group: 'none' }))}` : 'off', title: 'At least this many digits (007)', commit: (v) => set(app, { pad: v }) })),
          X.drawnChips('cn-digits', 'Digits', ['latin', 'arabic'].map((id) => [id, id === 'latin' ? 'Latin' : 'Arabic', sample(123, { digits: id, style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', pad: 0 })]), a.digits, (v) => set(app, { digits: v }))),
        h('section', { class: 'cc-group', 'aria-label': 'Symbol', 'data-key': 'cn-g-symbol' }, h('div', { class: 'cc-cap cc-cap-row' }, h('span', {}, 'Symbol'), cur[5] ? h('span', { class: 'en-note', title: 'A font without the new sign shows a box in After Effects' }, 'needs a font with the new sign') : null),
          h('div', { class: 'cn-syms', role: 'radiogroup', 'aria-label': 'Symbol' }, CF.CURRENCIES.map(([id, glyph, , , label, fresh]) => h('button', {
            class: `cc-sq cn-sym ${id === a.currency ? 'on' : ''}`, role: 'radio', 'aria-checked': String(id === a.currency), 'data-key': `cn-sym-${id}`, title: `${label}${fresh ? ' — the new official sign (needs a font that has it)' : ''}`, onclick: () => set(app, { currency: id })
          }, STAND_IN[glyph] && !canDraw(glyph) ? h('span', { class: 'cn-glyph cn-code' }, STAND_IN[glyph], h('i', {}, 'new')) : h('span', { class: 'cn-glyph', dir: 'auto' }, glyph || '—'), h('span', {}, label)))),
          a.currency !== 'none' ? seg('at', 'Place', [['auto', 'Auto'], ['before', 'Before'], ['after', 'After']], a.currencyAt, (v) => set(app, { currencyAt: v })) : null,
          h('div', { class: 'cn-two' },
            X.text('cn-prefix', { label: 'Before', value: a.prefix, placeholder: 'e.g. +', commit: (v) => set(app, { prefix: v }) }),
            X.text('cn-suffix', { label: 'After', value: a.suffix, placeholder: 'e.g. users', commit: (v) => set(app, { suffix: v }) }))))),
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

module.exports = { render, argsOf, keysOf, shown, STAND_IN, DEFAULTS, KEY };
