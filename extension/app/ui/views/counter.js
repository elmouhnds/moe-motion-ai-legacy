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
  style: 'number', group: 'comma', mark: 'dot', sign: 'minus', pad: 0, digits: 'latin', currency: 'none', currencyAt: 'auto', signFont: 'moe', signWeight: 'bold' };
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

/** Where the sign stands now: the riyal and dirham always before (their rules); others by the user's choice or the sign's own. */
const sideOf = (a) => { const c = CF.currency(a.currency); return c[6] ? 'before' : a.currencyAt === 'auto' ? c[2] : a.currencyAt; };

/**
 * v1.9 the Counter as an Instrument (the owner: "make the Counter page the same way" as Entry): the controls live on what
 * they change. The STAGE counts with the code After Effects runs; on it: 123 · ١٢٣ in its bottom-right corner, and the
 * sign's side as an arrow on each edge (the riyal and dirham show only the left one — their rule); its caption holds From
 * → To (type or drag) and Settle as a light. The SIGNS stand as a column beside it. Under it, the STYLE, big — each with
 * the real output. Then one deck of sliders (Duration · Decimals · Zeros), the Feel drawing, and the format (grouping,
 * mark, plus sign, text before / after).
 */
function stage(app, a) {
  const sig = JSON.stringify(a);
  const cur = CF.currency(a.currency);
  const side = sideOf(a);
  const cv = h('canvas', { class: 'en-canvas cn-canvas', 'data-key': `cn-canvas|${sig}`, 'aria-label': 'Preview of the counter' });
  const keys = keysOf(a), loop = a.duration + 1, fps = require('../numberWords').rate();
  const room = a.currency !== 'none' ? 76 : 32; // the side arrows take the edges
  W.animated(cv, (now) => {
    const { c, W: Wd, H: Hd } = W.prep(cv);
    const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
    const t = now === null ? a.duration : ((now / 1000) % loop);
    const txt = shown(CF.format(PLAN.valueAt(keys, t), a));
    let size = Math.min(Hd * 0.36, 60);
    c.font = `800 ${size}px ${css('--display', 'sans-serif')}`;
    while (c.measureText(txt).width > Wd - room && size > 12) { size -= 2; c.font = `800 ${size}px ${css('--display', 'sans-serif')}`; }
    c.fillStyle = css('--text', '#fff'); c.textBaseline = 'middle';
    const at = CF.usesSignFont(a) ? txt.search(/[\u20C1\u20C3]/) : -1;
    if (at < 0) { c.textAlign = 'center'; c.fillText(txt, Wd / 2, Hd * 0.44); }
    else {
      // v1.21 MOE Sign: the sign in its own weight (the font the Counter writes it in), the digits in the display font
      const clean = (x) => x.replace(/[\u202A\u202C]/g, '');
      const pre = clean(txt.slice(0, at)), post = clean(txt.slice(at + 1));
      const digitFont = c.font, signFont = `${CF.signWeightCss(a.signWeight)} ${size}px "MOE Sign", ${css('--display', 'sans-serif')}`;
      const wPre = c.measureText(pre).width; c.font = signFont; const wSign = c.measureText(txt[at]).width; c.font = digitFont;
      const wPost = c.measureText(post).width;
      let x = (Wd - (wPre + wSign + wPost)) / 2; c.textAlign = 'left';
      c.fillText(pre, x, Hd * 0.44); x += wPre;
      c.font = signFont; c.fillText(txt[at], x, Hd * 0.44); x += wSign;
      c.font = digitFont; c.fillText(post, x, Hd * 0.44);
    }
    // v1.36: the count itself, a bar per frame (every 2nd, 3rd… when there are many) as tall as the number is there; the
    // keyframe runs along them. The same keys as the number, so a settle rises past the end and comes back.
    const span = (a.to - a.from) || 1, share = (at) => Math.max(0, Math.min(1.1, (PLAN.valueAt(keys, at) - a.from) / span));
    const N = Math.max(1, Math.round(a.duration * fps)), every = Math.max(1, Math.ceil(N / 40)), x0 = Wd * 0.14, w = Wd * 0.72, y = Hd * 0.75, high = Math.min(15, Hd * 0.09), here = Math.min(1, t / a.duration);
    const lit = css('--accent-hover', '#a98bff'), rest = css('--text-3', '#888');
    for (let i = 0; i <= N; i += every) {
      const u = i / N, tall = 3 + high * share(u * a.duration);
      c.globalAlpha = u <= here ? 1 : 0.35; c.fillStyle = u <= here ? lit : rest; c.fillRect(x0 + u * w, y - tall, 1.6, tall);
    }
    const px = x0 + here * w;
    c.globalAlpha = 1; c.fillStyle = css('--text', '#fff'); c.beginPath(); c.moveTo(px, y + 2); c.lineTo(px + 4.5, y + 6.5); c.lineTo(px, y + 11); c.lineTo(px - 4.5, y + 6.5); c.fill();
  });
  const digits = h('div', { class: 'en-life', role: 'radiogroup', 'aria-label': 'Digits', 'data-key': 'cn-digits' }, [['latin', '123', 'Latin digits'], ['arabic', '١٢٣', 'Arabic digits (and the Arabic separators, ألف for Short)']].map(([id, label, title]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(a.digits === id), 'data-key': `cn-digits-${id}`, 'aria-label': title, title, onclick: () => set(app, { digits: id }) }, label)));
  // the sign's side: an arrow on each edge holding the sign itself; the riyal and dirham only on the left (their rule)
  const edges = a.currency === 'none' ? [] : [['before', 'L', 'left'], ['after', 'R', 'right']].filter(([id]) => !cur[6] || id === 'before').map(([id, pos, name]) => h('button', {
    class: `en-edge cn-edge e-${pos}`, role: 'radio', 'aria-checked': String(side === id), 'data-key': `cn-at-${id}`, 'aria-label': `The sign on the ${name}`,
    title: cur[6] ? 'Always on the left of the value, with a space — the official rule' : `The sign on the ${name} of the number`,
    disabled: !!cur[6], onclick: () => set(app, { currencyAt: id }) }, h('span', { class: 'cn-edge-g', dir: 'ltr' }, cur[1])));
  const field = (key, label, k) => X.field(key, { label, value: a[k], step: 1, min: -1e9, max: 1e9, title: `${label}: type it, or drag sideways (Shift ×10)`, commit: (v) => set(app, { [k]: v }) });
  return h('div', { class: 'cc-sq en-stage cn-stage', 'data-key': 'cn-stage' },
    h('div', { class: 'en-frame', 'data-key': 'cn-frame' }, cv, digits, edges),
    h('div', { class: 'en-stage-cap cn-cap', 'data-key': 'cn-cap' },
      h('span', { class: 'cn-range' }, field('cn-from', 'From', 'from'), h('span', { class: 'cn-arrow', 'aria-hidden': 'true' }, icon('chev', 'xs')), field('cn-to', 'To', 'to')),
      h('span', { class: 'en-leds' }, h('button', { class: `en-led ${a.settle ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!a.settle), 'data-key': 'cn-led-settle', title: 'Goes a little past the end number and settles back', onclick: () => set(app, { settle: !a.settle }) }, 'Settle'))));
}

function render(app, o = {}) {
  const a = argsOf(app);
  const s = app.state.get();
  const with_ = (patch) => Object.assign({}, a, patch);
  const plain = { currency: 'none', prefix: '', suffix: '', pad: 0, sign: 'minus' };
  const sample = (v, patch) => X.samplePic(CF.format(v, with_(Object.assign({}, plain, patch))));
  const cur = CF.currency(a.currency);
  const EC = require('../entryComposer');

  // the signs: a column beside the stage, each its glyph (never letters)
  const signs = X.strip('cn-sym', CF.CURRENCIES.map(([id, glyph, , , label]) => [id, label, h('span', { class: 'cn-glyph', dir: 'ltr' }, glyph || '—')]), a.currency, (v) => set(app, { currency: v }), { label: 'Symbol', cls: 'en-moves cn-signs', titleOf: (id, name) => (CF.currency(id)[6] ? `${name} — the new sign, always left of the value with a space` : name) });
  // the style, big, under the stage — each shows what it writes
  const styles = h('div', { class: 'en-casc cn-styles', 'data-key': 'cn-styles', role: 'group', 'aria-label': 'Style' },
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Style ', h('b', {}, { number: 'Number', compact: 'Short', mmss: 'Minutes', hms: 'Hours' }[a.style] || 'Number'),
      cur[6] ? h('span', { class: 'cn-rule', title: 'The official usage rules: the sign always on the left of the value, in every language, with a space; never letters' }, ' · the sign always left, a space') : null),
    X.strip('cn-style', ['number', 'compact', 'mmss', 'hms'].map((id) => [id, { number: 'Number', compact: 'Short', mmss: 'Minutes', hms: 'Hours' }[id], sample({ number: 1234.5, compact: 48200, mmss: 125, hms: 3725 }[id], { style: id })]), a.style, (v) => set(app, { style: v, decimals: v === 'compact' && !a.decimals ? 1 : a.decimals }), { label: 'Style' })));

  const deck = h('div', { class: 'en-deck', 'data-key': 'cn-deck', role: 'group', 'aria-label': 'Timing and digits' },
    X.slider('cn-dur', { label: 'Duration', unit: 's', value: a.duration, min: 0.1, max: 10, step: 0.05, reset: DEFAULTS.duration, title: 'How long it counts', commit: (v) => set(app, { duration: v }) }),
    X.slider('cn-dec', { label: 'Decimals', unit: '', value: a.decimals, min: 0, max: 4, step: 1, reset: 0, title: 'Digits after the mark', commit: (v) => set(app, { decimals: v }) }),
    X.slider('cn-pad', { label: 'Zeros', unit: '', value: a.pad, min: 0, max: 6, step: 1, reset: 0, note: a.pad ? CF.format(7, with_({ style: 'number', decimals: 0, currency: 'none', prefix: '', suffix: '', group: 'none' })) : 'off', title: 'At least this many digits (007)', commit: (v) => set(app, { pad: v }) }));

  const e = require('../../../features/zoom/math').EASES[a.ease];
  const feel = h('div', { class: 'en-feel', 'data-key': 'cn-feel', role: 'group', 'aria-label': 'Feel' },
    h('div', { class: 'en-feel-pic', title: e ? `Ease out ${e.out}% · in ${e.in}%` : 'Linear' }, EC.feelPic(a.ease), h('span', { class: 'en-feel-v' }, e ? `${e.out}% · ${e.in}%` : 'linear')),
    X.strip('cn-feel', FEELS.map(([id, label]) => [id, label, null]), a.ease, (v) => set(app, { ease: v }), { label: 'Feel', cls: 'en-feel-names' }));

  // v1.21 MOE Sign (docs/features/SIGN_FONT.md): only for the riyal and the dirham — the sign's own font and weight
  const signGroup = cur[5] ? h('div', { class: 'en-casc-g cn-signfont', 'data-key': 'cn-signfont' },
    h('span', { class: 'en-casc-k' }, 'Sign font'),
    X.strip('cn-sf', [['moe', 'MOE Sign', null], ['layer', "Layer's font", null]], a.signFont || 'moe', (v) => set(app, { signFont: v }), { label: 'Sign font', titleOf: (id) => (id === 'moe' ? "The sign in MOE Sign (installed with MOE): it always shows, whatever the client's font; the digits keep the layer's font. Needs After Effects 25.0+" : "The sign in the layer's font: it shows only if that font has the new sign") }),
    CF.usesSignFont(a) ? X.strip('cn-sw', CF.SIGN_WEIGHTS.map((w) => [w.value, w.label, h('span', { class: 'cn-glyph cn-sw-g', dir: 'ltr', style: { fontFamily: '"MOE Sign", sans-serif', fontWeight: String(CF.signWeightCss(w.value)) } }, cur[1])]), a.signWeight || 'bold', (v) => set(app, { signWeight: v }), { label: 'Sign weight', titleOf: (id, name) => `${name} — change it later in Effect Controls › MOE Sign` }) : null) : null;

  const format = h('div', { class: 'en-casc cn-format', 'data-key': 'cn-format', role: 'group', 'aria-label': 'Format' },
    signGroup,
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Grouping'),
      X.strip('cn-group', ['comma', 'dot', 'space', 'none'].map((id) => [id, { comma: 'Comma', dot: 'Dot', space: 'Space', none: 'None' }[id], sample(1234567, { group: id, style: 'number', decimals: 0 })]), a.group, (v) => set(app, { group: v, separator: v !== 'none' }), { label: 'Grouping' })),
    h('div', { class: 'cn-pair' },
      h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Mark'), X.strip('cn-mark', ['dot', 'comma'].map((id) => [id, id === 'dot' ? 'Point' : 'Comma', sample(0.5, { mark: id, decimals: 1, style: 'number', group: 'none' })]), a.mark, (v) => set(app, { mark: v }), { label: 'Mark', iconOnly: true })),
      h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Plus sign'), X.strip('cn-sign', ['minus', 'both'].map((id) => [id, id === 'minus' ? 'Minus only' : 'Plus too', sample(25, { sign: id, style: 'number', decimals: 0 })]), a.sign, (v) => set(app, { sign: v }), { label: 'Sign', iconOnly: true }))),
    h('div', { class: 'cn-two' },
      X.text('cn-prefix', { label: 'Text before', value: a.prefix, placeholder: 'e.g. +', commit: (v) => set(app, { prefix: v }) }),
      X.text('cn-suffix', { label: 'Text after', value: a.suffix, placeholder: 'e.g. users', commit: (v) => set(app, { suffix: v }) })));

  return h('div', { class: 'view cn', 'data-key': 'cn' },
    h('div', { class: 'en en19', 'data-key': 'cn-en' },
      h('div', { class: 'en-l', 'data-key': 'cn-l' }, h('div', { class: 'en-top', 'data-key': 'cn-top' }, stage(app, a), signs), styles),
      h('div', { class: 'en-r', 'data-key': 'cn-r' }, deck, feel, format)),
    // v1.13.2: on the Text tab the bar is the page's sticky bar, the same place as Text's Apply (o.barOutside)
    o.barOutside ? null : bar(app, s, a));
}

/** The bar: what it will do (the tool's own card) and one Count. */
function bar(app, s, a) {
  const lib = require('../studio/library');
  const args = fullArgs(app, a);
  const rd = lib.readiness(app, { id: 'counter', label: 'Number Counter', tool: TOOL, args });
  let line = rd.ok ? null : rd.hint, warn = null;
  if (!line && s.ctx) {
    try { const c = require('../../../core/toolcard').card(app.services.registry.get(TOOL), args, s.ctx, app.services); warn = (c.warnings && c.warnings[0]) || null; line = warn || (c.target ? `on ${c.target}` : null); } catch (_) { line = null; }
  }
  const spec = { tool: TOOL, args, label: 'Number Counter' };
  // v1.36: the bar knows whether this count is on the layers (pageBar.js)
  return require('../pageBar').bar(app, s, { key: 'cn-bar', btn: 'cn-apply', aria: 'Counter', cls: 'cn-bar', spec, rd, line, warn: !!warn, run: (o) => require('../pageBar').apply(app, spec, o) });
}

module.exports = { render, bar, argsOf, keysOf, shown, sideOf, DEFAULTS, KEY };
