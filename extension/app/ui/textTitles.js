'use strict';
/**
 * v1.14 the Text page's Titles and Typewriter (docs/features/TEXT_TITLES.md).
 *
 * Titles: the owner's Text Motion Presets as In · Hold · Out. A square plays the WHOLE life of its title on the page's
 * phrase (features/text/titles.frameAt — the plan the tool writes); the picked one gets a timing deck under the hero
 * (Reveal · Hold · Exit · Motion Ease, the presets' own sliders) and the accent sweep (Color 02 · Color Spread).
 * Typewriter: the hero types with the cursor the tool writes (typewriterPlan.textAt — the expression's own code).
 * Every number is an arg of the tool; the page's sticky bar applies it (library.applyNow).
 */
const { h } = require('./dom');
const W = require('./widgets');
const X = require('./ccControls');
const TL = require('../../features/text/titles');
const TW = require('../../features/quick/typewriterPlan');
const S = require('../../core/schema');
const { hasArabic } = require('../../features/brand/brands');

const KEY_T = 'cc-titles';
const KEY_W = 'cc-typewriter';
const get = (app, k) => { try { return app.services.store.get(k, null) || {}; } catch (_) { return {}; } };
const put = (app, k, patch) => { try { app.services.store.set(k, Object.assign(get(app, k), patch)); } catch (_) { /* preview */ } app.render(); };

/* ---------------- Titles ---------------- */
/** The args of a title: the title's own numbers, then what you tuned for it, then the page's shared accent / leaving. */
function titleArgs(app, T) {
  const tool = app.services.registry.get('text.title');
  const saved = get(app, KEY_T);
  const mine = (saved.tune || {})[T.id] || {};
  return Object.assign(S.defaults((tool && tool.params) || {}), { titleId: T.id, reveal: T.reveal, hold: T.hold, exit: T.exit, ease: T.ease, spread: T.spread },
    mine, { accent: !!saved.accent, accentColor: saved.accentColor || TL.ACCENT, until: saved.until || 'hold', out: saved.out !== false });
}
const tuneTitle = (app, T, patch) => { const saved = get(app, KEY_T); const tune = Object.assign({}, saved.tune || {}); tune[T.id] = Object.assign({}, tune[T.id] || {}, patch); put(app, KEY_T, { tune }); };

function titleItem(app, T) {
  return { key: `title/${T.id}`, label: T.name, section: null, page: 'text', titleT: T, tile: { id: `tt-${T.id}`, label: T.name, tool: 'text.title', args: titleArgs(app, T) } };
}
const sub = (T, a) => `In · Hold · Out · ${(a.reveal + a.hold + (a.out ? a.exit : 0)).toFixed(1)} s${T.arabicSafe ? ' · Arabic-safe' : ''}`;

/** A canvas that plays a title's whole life (still: the middle of the Hold, with the accent's tint). */
function titleCanvas(T, text, a, big) {
  const built = TL.build(T, { reveal: a.reveal, hold: Math.min(a.hold, 1.2), exit: a.out ? a.exit : 0, ease: a.ease, accent: a.accent, accentColor: a.accentColor, spread: a.spread, arabic: hasArabic(text) });
  const cv = h('canvas', { class: `tp-canvas tt-canvas ${big ? 'big' : ''}`, 'data-key': `tt|${T.id}|${text}|${JSON.stringify([a.reveal, a.hold, a.exit, a.ease, a.accent, a.accentColor, a.spread, a.out])}` });
  const loop = built.timing.end + 0.9;
  return W.animated(cv, (now) => {
    const { c, W: Wd, H: Hd } = W.prep(cv);
    const t = now === null ? built.timing.reveal + built.timing.hold / 2 : ((now / 1000) % loop) - 0.3;
    drawUnits(c, Wd, Hd, cv, TL.frameAt(built, text, t), built, text, a);
  });
}

function drawUnits(c, Wd, Hd, cv, units, built, text, a) {
  const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
  const rtl = hasArabic(text);
  const lines = built.animators[0] && built.animators[0].spec.selector.advanced.basedOn === 4;
  const rows = [[]];
  if (lines) { rows.length = 0; units.forEach((u) => rows.push([u])); }
  else units.forEach((u) => { if (u.space && /\n/.test(u.text)) { for (let k = 0; k < (u.text.match(/\n/g) || []).length; k++) rows.push([]); } else rows[rows.length - 1].push(u); });
  const nL = Math.max(1, rows.length);
  const fam = css('--font', 'sans-serif');
  let fs = Math.round(Math.min(Hd * 0.3, (Hd * 0.8) / (nL * 1.22)));
  c.font = `650 ${fs}px ${fam}`;
  const widest = Math.max(1, ...rows.map((r) => r.reduce((s, u) => s + c.measureText(u.text).width, 0)));
  const fit = Wd * (nL > 1 ? 0.62 : 0.86);
  if (widest > fit) { fs = Math.max(6, Math.floor(fs * fit / widest)); c.font = `650 ${fs}px ${fam}`; }
  const k = Hd / 300; // After Effects pixels → preview pixels
  const base = css('--text', '#eee');
  const acc = a.accent ? (a.accentColor || TL.ACCENT) : null;
  c.textBaseline = 'middle'; c.textAlign = 'center'; c.direction = rtl ? 'rtl' : 'ltr';
  const lh = fs * 1.22;
  rows.forEach((row, li) => {
    const y = Hd / 2 + (li - (nL - 1) / 2) * lh;
    const ws = row.map((u) => c.measureText(u.text).width + u.track * k * 0.6);
    const total = ws.reduce((s, w) => s + w, 0);
    let x = rtl ? (Wd + total) / 2 : (Wd - total) / 2;
    row.forEach((u, j) => {
      const w = ws[j];
      const cx = rtl ? x - w / 2 : x + w / 2;
      x += rtl ? -w : w;
      if (u.space || u.op <= 0.004) return;
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, u.op));
      const b = u.blur * k;
      if (b > 0.3) c.filter = `blur(${b.toFixed(1)}px)`;
      c.translate(cx + u.dx * k, y + u.dy * k);
      c.scale(Math.max(0.001, u.sx), Math.max(0.001, u.sy));
      c.fillStyle = acc && u.accent > 0.02 ? mix(base, acc, u.accent) : base;
      c.fillText(u.text, 0, 0);
      c.restore();
    });
  });
}

function rgbOf(col) {
  const m = /^#([0-9a-f]{6})$/i.exec(col.trim());
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const r = /rgba?\(([^)]+)\)/.exec(col);
  return r ? r[1].split(',').slice(0, 3).map((x) => Number(x) || 0) : [238, 238, 238];
}
function mix(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

/** The deck under the hero for a picked title: timing dials, then the accent sweep and how it leaves. */
function titleTune(app, s, it) {
  const T = it.titleT;
  const a = it.tile.args;
  const dial = (key, o) => X.knob(`tt-${key}`, Object.assign({ mini: true }, o));
  const deck = h('div', { class: 'en-deck tt-deck', 'data-key': 'tt-deck', role: 'group', 'aria-label': 'Timing', style: { '--n': '4' } },
    dial('reveal', { label: 'Reveal', unit: 's', value: a.reveal, min: 0.1, max: 6, step: 0.05, reset: T.reveal, title: `How long it takes to come in\nDrag up / down · double-click: ${T.reveal} s`, commit: (v) => tuneTitle(app, T, { reveal: v }) }),
    dial('hold', { label: 'Hold', unit: 's', value: a.hold, min: 0, max: 30, step: 0.05, reset: T.hold, disabled: a.until === 'layer' && a.out ? 'Hold: runs to the layer\'s end' : '', disabledShort: 'to end', title: `How long it stays\nDrag up / down · double-click: ${T.hold} s`, commit: (v) => tuneTitle(app, T, { hold: v }) }),
    dial('exit', { label: 'Exit', unit: 's', value: a.exit, min: 0.1, max: 6, step: 0.05, reset: T.exit, disabled: a.out ? '' : 'No Out: it stays', disabledShort: 'off', title: `How long it takes to leave\nDrag up / down · double-click: ${T.exit} s`, commit: (v) => tuneTitle(app, T, { exit: v }) }),
    dial('ease', { label: 'Ease', unit: '%', value: a.ease, min: 0, max: 100, step: 1, reset: T.ease, title: `Motion Ease: 0 = even speed · 100 = a strong ease in and out\nDrag up / down · double-click: ${T.ease} %`, commit: (v) => tuneTitle(app, T, { ease: v }) }));
  const swatch = h('label', { class: `tt-swatch ${a.accent ? '' : 'off'}`, 'data-key': 'tt-swatch', title: 'The accent colour (the active client\'s accent when left as it is)', style: { '--sw': a.accentColor } },
    h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(a.accentColor) ? a.accentColor : TL.ACCENT, 'aria-label': 'Accent colour', 'data-fresh': '1', onchange: (e) => put(app, KEY_T, { accentColor: e.target.value.toUpperCase(), accent: true }) }));
  const sweep = h('div', { class: 'en-casc tt-sweep', 'data-key': 'tt-sweep', role: 'group', 'aria-label': 'Accent sweep and leaving' },
    h('div', { class: 'tt-row' },
      X.toggle('tt-accent', 'Accent sweep', a.accent, () => put(app, KEY_T, { accent: !a.accent }), 'A colour sweeps across the words as they come in, leaves a tint and goes with the Out'),
      swatch,
      X.bar('tt-spread', { label: 'Tint', unit: '%', value: a.spread, min: -100, max: 100, step: 1, reset: T.spread, slim: true, disabled: a.accent ? '' : 'Turn the accent sweep on', disabledShort: 'off', title: 'Where the sweep rests during the Hold — lower leaves more words in the accent\nDrag · double-click: 60 %', commit: (v) => tuneTitle(app, T, { spread: v }) })),
    h('div', { class: 'tt-row' },
      X.toggle('tt-out', 'Out', a.out, () => put(app, KEY_T, { out: !a.out }), 'Off: it comes in and stays'),
      X.strip('tt-until', [['hold', 'After Hold'], ['layer', 'At layer end']].map(([id, l]) => [id, l, null]), a.until, (v) => put(app, KEY_T, { until: v }), { label: 'Leaves', disabled: !a.out, cls: 'tt-until' })));
  return h('div', { class: 'tt-tune', 'data-key': 'tt-tune' }, deck, sweep);
}

/* ---------------- Typewriter ---------------- */
function typeArgs(app) {
  const tool = app.services.registry.get('quick.typewriter');
  return Object.assign(S.defaults((tool && tool.params) || {}), get(app, KEY_W));
}

/** The hero types with the tool's own code: the MOE Typewriter keys → textAt (the expression's source). */
function typeCanvas(text, a, big) {
  const cv = h('canvas', { class: `tp-canvas tw-canvas ${big ? 'big' : ''}`, 'data-key': `tw|${text}|${JSON.stringify(a)}` });
  const T = TW.timing(a);
  const loop = (T.t3 || T.t1 + Math.max(1.2, a.hold || 0)) + 0.8;
  const keys = TW.keys(a);
  const opts = TW.optsOf(a, 0);
  const PLAN = require('../../features/quick/animatePlan');
  return W.animated(cv, (now) => {
    const { c, W: Wd, H: Hd } = W.prep(cv);
    const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
    const t = now === null ? T.t1 + 0.1 : (now / 1000) % loop;
    const p = PLAN.valueAt(keys, t);
    const shown = TW.textAt(text, p, t, opts);
    const full = TW.textAt(text, 100, T.t1 + 0.01, Object.assign({}, opts, { cursor: '' }));
    const rows = full.split('\n');
    const fam = css('--mono', css('--font', 'monospace'));
    let fs = Math.round(Math.min(Hd * 0.28, (Hd * 0.78) / (rows.length * 1.25)));
    c.font = `600 ${fs}px ${fam}`;
    const widest = Math.max(1, ...rows.map((r) => c.measureText(`${r}|`).width));
    if (widest > Wd * 0.84) { fs = Math.max(6, Math.floor(fs * Wd * 0.84 / widest)); c.font = `600 ${fs}px ${fam}`; }
    const rtl = hasArabic(text);
    c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = rtl ? 'right' : 'left'; c.textBaseline = 'middle';
    c.fillStyle = css('--text', '#eee');
    const lh = fs * 1.25;
    const lines = shown.split('\n');
    lines.forEach((ln, i) => {
      const w = c.measureText(rows[i] || '').width;
      const x = rtl ? (Wd + w) / 2 : (Wd - w) / 2;
      c.fillText(ln, x, Hd / 2 + (i - (rows.length - 1) / 2) * lh);
    });
  });
}

const CUR = [['bar', '|'], ['underscore', '_'], ['block', '▍'], ['arrow', '>'], ['none', 'None']];
function typeTune(app, s, it) {
  const a = it.tile.args;
  const set = (patch) => put(app, KEY_W, patch);
  const dial = (key, o) => X.knob(`tw-${key}`, Object.assign({ mini: true }, o));
  const cursor = X.strip('tw-cursor', CUR.map(([id, g]) => [id, id === 'none' ? 'No cursor' : `Cursor ${g}`, h('span', { class: 'tw-glyph', 'aria-hidden': 'true' }, g)]), a.cursor, (v) => set({ cursor: v }), { label: 'Cursor', iconOnly: true, cls: 'tw-cursors' });
  const deck = h('div', { class: 'en-deck tw-deck', 'data-key': 'tw-deck', role: 'group', 'aria-label': 'Typing', style: { '--n': '4' } },
    dial('dur', { label: 'Typing', unit: 's', value: a.duration, min: 0.1, max: 30, step: 0.1, reset: 1.5, title: 'How long it takes to type the whole text\nDrag up / down · double-click: 1.5 s', commit: (v) => set({ duration: v }) }),
    dial('rhythm', { label: 'Rhythm', unit: '%', value: a.rhythm, min: 0, max: 100, step: 1, reset: 40, title: '0 = even · higher = a person\'s typing: pauses after spaces and . , ! ?\nDrag up / down · double-click: 40 %', commit: (v) => set({ rhythm: v }) }),
    dial('blink', { label: 'Blink', unit: '/s', value: a.blink, min: 0, max: 6, step: 0.5, reset: 2, disabled: a.cursor === 'none' ? 'No cursor' : '', disabledShort: 'off', title: 'Blinks per second while it waits (0 = solid)\nDrag up / down · double-click: 2', commit: (v) => set({ blink: v }) }),
    dial('hold', { label: 'Hold', unit: 's', value: a.hold, min: 0, max: 30, step: 0.1, reset: 1, disabled: a.exit === 'backspace' ? '' : 'Stays — no delete', disabledShort: 'stays', title: 'How long it stays before it is deleted\nDrag up / down · double-click: 1 s', commit: (v) => set({ hold: v }) }));
  const then = h('div', { class: 'tt-row', 'data-key': 'tw-then' },
    X.toggle('tw-keep', 'Keep cursor', a.keep && a.cursor !== 'none', () => set({ keep: !a.keep }), 'The cursor stays and blinks after the text is typed', a.cursor === 'none' ? 'No cursor' : ''),
    X.toggle('tw-del', 'Delete after', a.exit === 'backspace', () => set({ exit: a.exit === 'backspace' ? 'none' : 'backspace' }), 'After the Hold it is deleted again, letter by letter'),
    X.strip('tw-pace', [['linear', 'Even', null], ['smooth', 'Ease', null]], a.ease, (v) => set({ ease: v }), { label: 'Pace' }));
  return h('div', { class: 'tt-tune tw-tune', 'data-key': 'tw-tune' }, cursor, deck, then);
}

module.exports = { titleItem, titleArgs, titleCanvas, titleTune, sub, typeArgs, typeCanvas, typeTune, KEY_T, KEY_W };
