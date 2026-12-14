'use strict';
/**
 * v1.15 the Text page's tools (docs/features/TEXT_TOOLS.md): Split Text, Kashida Stretch, Text on Path, Highlight Word —
 * next to the Typewriter in one group. Each square plays what its tool does with the tool's own maths (split.js,
 * kashida.js, textPath.js), and the picked one gets its options under the hero. Every option is an arg of the tool;
 * the page's sticky bar applies it (library.applyNow).
 */
const { h } = require('./dom');
const W = require('./widgets');
const X = require('./ccControls');
const S = require('../../core/schema');
const SPL = require('../../features/text/split');
const KA = require('../../features/text/kashida');
const TP = require('../../features/text/textPath');
const PLAN = require('../../features/quick/animatePlan');

const KEY = 'cc-text-tools';
const TOOLS = [
  ['text.splitLayers', 'Split Text'], ['text.kashida', 'Kashida'], ['text.onPath', 'Text on Path'], ['text.highlight', 'Highlight Word']
];
const ARABIC_SAMPLE = 'حركة جميلة';

const saved = (app) => { try { return app.services.store.get(KEY, null) || {}; } catch (_) { return {}; } };
function argsOf(app, id) {
  const tool = app.services.registry.get(id);
  return Object.assign(S.defaults((tool && tool.params) || {}), saved(app)[id] || {});
}
function set(app, id, patch) {
  const all = saved(app);
  all[id] = Object.assign({}, all[id] || {}, patch);
  try { app.services.store.set(KEY, all); } catch (_) { /* preview */ }
  app.render();
}

/** The page items (a square each), with the args you set. */
const items = (app) => TOOLS.filter(([id]) => app.services.registry.get(id)).map(([id, label]) => ({ key: `tool/${id}`, label, section: null, page: 'text', textTool: id, tile: { id: `tt-${id}`, label, tool: id, args: argsOf(app, id) } }));

const SUB = {
  'text.splitLayers': (a) => `One layer per ${({ words: 'word', lines: 'line', letters: 'letter' })[a.by] || 'word'} · Arabic stays joined`,
  'text.kashida': () => 'The Arabic stretch · letters stay joined',
  'text.onPath': (a) => `${a.kind === 'mask' ? 'Your mask' : (TP.KINDS.find((k) => k.value === a.kind) || {}).label || 'Arc'} · After Effects lays every glyph`,
  'text.highlight': (a) => `Word ${a.word}${a.count > 1 ? `–${a.word + a.count - 1}` : ''} in a colour that pops in`
};
const sub = (it) => (SUB[it.textTool] ? SUB[it.textTool](it.tile.args) : '');

/* ---------------- previews: each the tool's own maths ---------------- */
function canvasFor(it, text, big) {
  const a = it.tile.args;
  const cv = h('canvas', { class: `tp-canvas tx-tool-canvas ${big ? 'big' : ''}`, 'data-key': `txt|${it.textTool}|${text}|${JSON.stringify(a)}` });
  const draw = DRAW[it.textTool];
  return W.animated(cv, (now) => {
    const { c, W: Wd, H: Hd } = W.prep(cv);
    const css = (k, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(k).trim() : '') || fb;
    draw(c, Wd, Hd, now === null ? null : now / 1000, a, text, css);
  });
}
const font = (css, px, w = 650) => `${w} ${Math.max(6, Math.round(px))}px ${css('--font', 'sans-serif')}`;
function fitFont(c, css, text, maxW, px) {
  let fs = px;
  c.font = font(css, fs);
  const w = c.measureText(text).width;
  if (w > maxW) { fs = Math.max(6, fs * maxW / w); c.font = font(css, fs); }
  return fs;
}

const DRAW = {
  /* Split: the text's pieces drift apart, each in its own box (the boxes are the layers After Effects makes) */
  'text.splitLayers'(c, Wd, Hd, t, a, text, css) {
    const plan = SPL.plan(text, a.by), rtl = SPL.ARABIC.test(text);
    const lines = text.split('\n');
    const fs = Math.min(Hd * 0.26, (Hd * 0.7) / lines.length / 1.25);
    c.font = font(css, fs);
    const wide = Math.max(...lines.map((l) => c.measureText(l).width));
    const k = Math.min(1, (Wd * 0.8) / wide);
    c.font = font(css, fs * k);
    // the pieces part and come back together (still frame: parted)
    const gap = 6 + 10 * (t === null ? 1 : Math.sin(((t % 2.6) / 2.6) * Math.PI));
    c.textBaseline = 'middle'; c.direction = rtl ? 'rtl' : 'ltr'; c.textAlign = 'center';
    const lh = fs * k * 1.35;
    const byLine = lines.map((_, li) => plan.pieces.filter((q) => q.line === li));
    byLine.forEach((ps, li) => {
      const ws = ps.map((q) => c.measureText(q.text).width);
      const total = ws.reduce((s, w) => s + w, 0) + gap * Math.max(0, ps.length - 1);
      let x = rtl ? (Wd + total) / 2 : (Wd - total) / 2;
      const y = Hd / 2 + (li - (lines.length - 1) / 2) * (lh + gap * 0.6);
      ps.forEach((q, j) => {
        const w = ws[j], cx = rtl ? x - w / 2 : x + w / 2;
        x += (rtl ? -1 : 1) * (w + gap);
        c.strokeStyle = css('--accent', '#8052ff'); c.globalAlpha = 0.7; c.lineWidth = 1;
        c.strokeRect(cx - w / 2 - 2, y - fs * k * 0.62, w + 4, fs * k * 1.24);
        c.globalAlpha = 1; c.fillStyle = css('--text', '#eee');
        c.fillText(q.text, cx, y);
      });
    });
  },
  /* Kashida: the tatweel grows in the joins, the slider's own keys (stretch, back, breathe) */
  'text.kashida'(c, Wd, Hd, t, a, text, css) {
    const s = KA.hasArabic(text) ? text.split('\n')[0] : ARABIC_SAMPLE;
    const keys = KA.keys(a), d = Math.max(0.1, a.duration || 1);
    const loop = d + (a.style === 'stretch' ? 0.8 : 0.3);
    const n = t === null ? (a.style === 'stretch' ? a.amount : a.amount * 0.6) : PLAN.valueAt(keys, Math.min(d, t % loop));
    const out = KA.stretch(s, n, a.place);
    const full = KA.stretch(s, a.amount, a.place);
    c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFont(c, css, full, Wd * 0.88, Hd * 0.32);
    c.fillStyle = css('--text', '#eee');
    c.fillText(out, Wd / 2, Hd * 0.48);
    // the stretch, as a bar under the word
    const f = Math.max(0, Math.min(1, n / Math.max(0.5, a.amount)));
    c.fillStyle = css('--line', 'rgba(255,255,255,.12)'); c.fillRect(Wd * 0.25, Hd * 0.78, Wd * 0.5, 2);
    c.fillStyle = css('--accent', '#8052ff'); c.fillRect(Wd * 0.5 - Wd * 0.25 * f, Hd * 0.78, Wd * 0.5 * f, 2);
  },
  /* Text on Path: the same shape the tool draws, the letters laid along it, travelling on the tool's own margin keys */
  'text.onPath'(c, Wd, Hd, t, a, text, css) {
    const s = text.split('\n').join(' ');
    c.font = font(css, 40);
    const tw = c.measureText(s).width;
    const rect = { left: -tw / 2, top: -32, width: tw, height: 44 };
    const kind = a.kind === 'mask' ? 'scurve' : a.kind;
    const sh = TP.shape(kind, rect, { bend: a.bend, cycles: a.cycles });
    const Sm = TP.samples(sh), L = Sm[Sm.length - 1].d;
    const xs = Sm.map((q) => q.p[0]), ys = Sm.map((q) => q.p[1]);
    const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys) - 30, Math.max(...ys) + 10];
    const k = Math.min((Wd * 0.86) / (bx[1] - bx[0] || 1), (Hd * 0.8) / (by[1] - by[0] || 1));
    const ox = Wd / 2 - ((bx[0] + bx[1]) / 2) * k, oy = Hd / 2 - ((by[0] + by[1]) / 2) * k;
    c.save(); c.translate(ox, oy); c.scale(k, k);
    c.strokeStyle = css('--accent', '#8052ff'); c.globalAlpha = 0.55; c.lineWidth = 1.5 / k; c.setLineDash([4 / k, 4 / k]);
    c.beginPath(); Sm.forEach((q, i) => (i ? c.lineTo(q.p[0], q.p[1]) : c.moveTo(q.p[0], q.p[1]))); if (sh.closed) c.closePath(); c.stroke();
    c.setLineDash([]); c.globalAlpha = 1;
    const m = TP.margins({ pathLength: L, textWidth: tw, motion: a.motion, duration: a.duration });
    const start = a.motion === 'none' || t === null ? m.rest : PLAN.valueAt(m.keys, t % (a.duration + 0.5));
    c.fillStyle = css('--text', '#eee'); c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.direction = 'ltr';
    let d = start;
    for (const ch of s) {
      const w = c.measureText(ch).width, P = TP.pointAt(sh, d + w / 2, Sm);
      c.save(); c.translate(P.x, P.y); if (a.perpendicular !== false) c.rotate(P.angle); c.fillText(ch, 0, 0); c.restore();
      d += w;
    }
    c.restore();
  },
  /* Highlight: the chosen word takes the colour and pops in (Amount 0 → 100 % on the tool's own timing) */
  'text.highlight'(c, Wd, Hd, t, a, text, css) {
    const words = SPL.pieces(text.split('\n').join(' '), 'words').map((p) => p.text);
    const rtl = SPL.ARABIC.test(text);
    const d = Math.max(0.05, a.duration || 0.5), loop = d + 1.4;
    const f = t === null ? 1 : Math.min(1, (t % loop) / d);
    const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
    const fs = fitFont(c, css, words.join(' '), Wd * 0.8, Hd * 0.26);
    const grow = 1 + ((a.pop || 100) / 100 - 1) * e;
    const isOn = (i) => i >= a.word - 1 && i < a.word - 1 + a.count;
    // a word that pops takes its grown width, so it never runs into its neighbours
    const sp = c.measureText(' ').width, ws = words.map((w, i) => c.measureText(w).width * (isOn(i) ? grow : 1));
    const total = ws.reduce((s, w) => s + w, 0) + sp * (words.length - 1);
    let x = rtl ? (Wd + total) / 2 : (Wd - total) / 2;
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.direction = rtl ? 'rtl' : 'ltr';
    words.forEach((w, i) => {
      const on = isOn(i);
      const cx = rtl ? x - ws[i] / 2 : x + ws[i] / 2;
      x += (rtl ? -1 : 1) * (ws[i] + sp);
      c.save(); c.translate(cx, Hd / 2);
      if (on) c.scale(grow, grow);
      c.fillStyle = on ? mix(css('--text', '#eeeeee'), a.color || '#FF360F', e) : css('--text', '#eee');
      c.font = font(css, fs);
      c.fillText(w, 0, 0); c.restore();
    });
  }
};
function rgbOf(col) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(col).trim());
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const r = /rgba?\(([^)]+)\)/.exec(col);
  return r ? r[1].split(',').slice(0, 3).map((x) => Number(x) || 0) : [238, 238, 238];
}
function mix(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

/* ---------------- the options under the hero ---------------- */
function tune(app, s, it) {
  const id = it.textTool, a = it.tile.args;
  const put = (patch) => set(app, id, patch);
  const dial = (key, o) => X.knob(`ttl-${key}`, Object.assign({ mini: true }, o));
  const strip = (key, opts, cur, label, o = {}) => X.strip(`ttl-${key}`, opts.map((x) => [x.value, x.label, null]), cur, (v) => put({ [key]: v }), Object.assign({ label }, o));
  const tool = app.services.registry.get(id);
  const P = (tool && tool.params) || {};
  let kids = [];
  if (id === 'text.splitLayers') {
    kids = [strip('by', P.by.options, a.by, 'Into'), h('div', { class: 'tt-row' }, X.toggle('ttl-select', 'Select the pieces', a.select, () => put({ select: !a.select }), 'The pieces are selected after the split — ready for a stagger or a text animation'))];
  } else if (id === 'text.kashida') {
    kids = [strip('place', KA.PLACES, a.place, 'Where'), strip('style', KA.STYLES, a.style, 'Motion'),
      h('div', { class: 'en-deck', 'data-key': 'ttl-kd', style: { '--n': '2' } },
        dial('amount', { label: 'Stretch', unit: '', value: a.amount, min: 0.5, max: 20, step: 0.5, reset: 4, title: 'Tatweels per join at the full stretch\nDrag up / down · double-click: 4', commit: (v) => put({ amount: v }) }),
        dial('duration', { label: 'Duration', unit: 's', value: a.duration, min: 0.1, max: 20, step: 0.05, reset: 1.2, title: 'Drag up / down · double-click: 1.2 s', commit: (v) => put({ duration: v }) }))];
  } else if (id === 'text.onPath') {
    kids = [strip('kind', TP.KINDS, a.kind, 'Path'),
      h('div', { class: 'en-deck', 'data-key': 'ttl-pd', style: { '--n': '3' } },
        dial('bend', { label: 'Bend', unit: '%', value: a.bend, min: 0, max: 100, step: 1, reset: 50, disabled: ['circle', 'mask'].includes(a.kind) ? 'Not for this path' : '', disabledShort: 'off', title: 'How curved (Arc, Wave, S-curve) or how steep (Slope)\nDrag up / down · double-click: 50 %', commit: (v) => put({ bend: v }) }),
        dial('cycles', { label: 'Waves', unit: '', value: a.cycles, min: 1, max: 4, step: 1, reset: 2, disabled: a.kind === 'wave' ? '' : 'Wave only', disabledShort: 'off', title: 'How many waves\nDrag up / down · double-click: 2', commit: (v) => put({ cycles: v }) }),
        dial('duration', { label: 'Duration', unit: 's', value: a.duration, min: 0.2, max: 30, step: 0.1, reset: 3, disabled: a.motion === 'none' ? 'Still' : '', disabledShort: 'still', title: 'How long a travel takes\nDrag up / down · double-click: 3 s', commit: (v) => put({ duration: v }) })),
      strip('motion', P.motion.options, a.motion, 'Motion'),
      h('div', { class: 'tt-row' }, X.toggle('ttl-perp', 'Letters stand on the path', a.perpendicular !== false, () => put({ perpendicular: a.perpendicular === false }), 'Off: letters stay upright'))];
  } else if (id === 'text.highlight') {
    kids = [h('div', { class: 'en-deck', 'data-key': 'ttl-hd', style: { '--n': '4' } },
      dial('word', { label: 'Word', unit: '', value: a.word, min: 1, max: 200, step: 1, reset: 1, title: 'Which word (1 = the first; in Arabic the first from the right)', commit: (v) => put({ word: Math.round(v) }) }),
      dial('count', { label: 'Words', unit: '', value: a.count, min: 1, max: 20, step: 1, reset: 1, title: 'How many words from there', commit: (v) => put({ count: Math.round(v) }) }),
      dial('pop', { label: 'Pop', unit: '%', value: a.pop, min: 100, max: 160, step: 1, reset: 112, title: 'How big it grows (100 = only the colour)', commit: (v) => put({ pop: v }) }),
      dial('duration', { label: 'Duration', unit: 's', value: a.duration, min: 0.05, max: 5, step: 0.05, reset: 0.5, title: 'How long the pop takes', commit: (v) => put({ duration: v }) })),
    h('div', { class: 'tt-row' }, h('label', { class: 'tt-swatch', 'data-key': 'ttl-swatch', title: 'The highlight colour (the active client\'s accent when left as it is)', style: { '--sw': a.color } },
      h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : '#FF360F', 'aria-label': 'Highlight colour', 'data-fresh': '1', onchange: (e) => put({ color: e.target.value.toUpperCase() }) })), h('span', { class: 'ccx-name' }, 'Colour'))];
  }
  return h('div', { class: 'tt-tune txt-tune', 'data-key': `ttl-tune-${id}` }, kids);
}

module.exports = { items, argsOf, canvasFor, tune, sub, TOOLS, KEY, ARABIC_SAMPLE };
