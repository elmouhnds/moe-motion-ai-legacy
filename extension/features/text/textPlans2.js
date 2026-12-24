'use strict';
/**
 * v1.16 Text tools 2 (docs/features/TEXT_TOOLS.md) — the pure maths of the ten new tools. Where a tool writes an
 * expression, the expression IS the code here (SRC strings run by tests and by the previews), like the Typewriter.
 *
 *   rotator   Word Rotator: the word on show and how far it has slid in / out at time t
 *   lens      Text Lens: how much each letter swells under a lens centred at c (a Gaussian, one slider)
 *   karaoke   Karaoke Words: the keys of the range that lights the words
 *   gradient  Gradient Text: the ramp of colour B over colour A, still or flowing
 *   caseClean Case & Clean: UPPER / lower / Title / Sentence / tidy spaces
 *   fit       Fit to Frame: the scale (and the anchor at the text's centre) that fits the frame
 *   bars      Line Bars: one bar per measured line, its pivot on the line's start edge
 *   echo      Echo Stack: the copies' delay, fade and offset
 */

const r3 = (x) => Math.round(x * 1000) / 1000;
const lit = (s) => JSON.stringify(String(s)).replace(/[\u0080-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

/* ---------------- Word Rotator ---------------- */
const ROT_SRC = `function moeRotEase(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function moeRotPhase(o, t) {
  var P = o.hold + o.trans, dt = t - o.t0, i, u;
  if (dt < 0) { return { i: 0, u: o.trans }; }
  i = Math.floor(dt / P);
  u = dt - i * P;
  return { i: i % o.words.length, u: u };
}
function moeRotWord(o, t) { return o.words[moeRotPhase(o, t).i]; }
function moeRotAmount(o, t) {
  var ph = moeRotPhase(o, t), P = o.hold + o.trans, h = o.trans / 2;
  if (t < o.t0) { return 0; }
  if (ph.u < h) { return 100 * (1 - moeRotEase(ph.u / h)); }
  if (ph.u > P - h) { return 100 * moeRotEase((ph.u - (P - h)) / h); }
  return 0;
}
function moeRotSign(o, t) { var ph = moeRotPhase(o, t), P = o.hold + o.trans; return ph.u < P / 2 ? 1 : -1; }`;
// eslint-disable-next-line no-new-func
const ROT = new Function(`${ROT_SRC}\nreturn { word: moeRotWord, amount: moeRotAmount, sign: moeRotSign };`)();

function rotWords(text, words) {
  const fromArg = String(words || '').split(/[,|\n]/).map((w) => w.trim()).filter(Boolean);
  if (fromArg.length) return fromArg.slice(0, 12);
  return String(text || '').split(/\r\n|\r|\n|\|/).map((w) => w.trim()).filter(Boolean).slice(0, 12);
}
function rotOpts(args, words, t0) { return { words, hold: Math.max(0.1, Number(args.hold) || 1.2), trans: Math.max(0.05, Number(args.trans) || 0.5), t0: r3(t0) }; }
const rotObj = (o) => `var o = { words: [${o.words.map(lit).join(', ')}], hold: ${o.hold}, trans: ${o.trans}, t0: ${o.t0} };`;
const rotator = {
  SRC: ROT_SRC, word: ROT.word, amount: ROT.amount, sign: ROT.sign, words: rotWords, opts: rotOpts,
  sourceExpr: (o) => ['// MOE Rotator', ROT_SRC, rotObj(o), 'moeRotWord(o, time);'].join('\n'),
  amountExpr: (o) => ['// MOE Rotator', ROT_SRC, rotObj(o), 'moeRotAmount(o, time);'].join('\n'),
  // a text animator's Position is [x, y] in an expression unless the layer is per-character 3D (After Effects 26.5.4x3)
  positionExpr: (o) => ['// MOE Rotator', ROT_SRC, rotObj(o), 'var s = moeRotSign(o, time);', 'value.length > 2 ? [value[0], value[1] * s, value[2]] : [value[0], value[1] * s];'].join('\n')
};

/* ---------------- Text Lens ---------------- */
/** How much letter i of n swells under a lens at c (0…1) of width w (0…1): a Gaussian, 1 at the centre. */
function lensAt(i, n, c, w) { const u = (i - 0.5) / Math.max(1, n), d = (u - c) / Math.max(0.01, w); return Math.exp(-d * d * 4.5); }
const lens = {
  at: lensAt,
  /** Tracking (1/1000 em) that makes room for a letter swollen to `scale` % — about a third of the growth */
  tracking: (scale) => Math.round(Math.max(0, (Number(scale) || 100) - 100) * 3.5),
  /** the Expression Selector's Amount (selectorValue is [100,100,100]; mul keeps it vector maths — CLAUDE.md) */
  amountExpr: (width) => ['// MOE Lens', 'var c = effect("MOE Lens")(1).value / 100;', 'var u = (textIndex - 0.5) / textTotal;', `var d = (u - c) / ${r3(Math.max(0.01, width / 100))};`, 'mul(selectorValue, Math.exp(-d * d * 4.5));'].join('\n'),
  keys(args) {
    const d = Math.max(0.1, Number(args.duration) || 2);
    const e = { easeIn: { speed: 0, influence: 50 }, easeOut: { speed: 0, influence: 50 } };
    if (args.motion === 'still') return [Object.assign({ t: 0, v: 50 }, e)];
    if (args.motion === 'pingpong') return [Object.assign({ t: 0, v: -10 }, e), Object.assign({ t: d / 2, v: 110 }, e), Object.assign({ t: d, v: -10 }, e)];
    return [Object.assign({ t: 0, v: -15 }, e), Object.assign({ t: d, v: 115 }, e)];
  },
  sliderExpr: (args) => (args.motion === 'pingpong' ? '// MOE Lens\nloopOut("cycle");' : '')
};

/* ---------------- Karaoke ---------------- */
function karaoke(args, nWords) {
  const n = Math.max(1, nWords), d = Math.max(0.1, Number(args.duration) || 3);
  const lin = (t, v) => ({ t: r3(t), v: r3(v), interp: 'linear' });
  if (args.mode === 'one') return { selector: { start: 0, end: r3(100 / n), offset: 0 }, keys: { on: 'selector', matchName: 'ADBE Text Percent Offset', list: [lin(0, 0), lin(d, 100 - 100 / n)] } };
  return { selector: { start: 0, end: 0 }, keys: { on: 'selector', matchName: 'ADBE Text Percent End', list: [lin(0, 0), lin(d, 100)] } };
}

/* ---------------- Gradient ---------------- */
const hex = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); if (!m) return null; const n = parseInt(m[1], 16); return [r3(((n >> 16) & 255) / 255), r3(((n >> 8) & 255) / 255), r3((n & 255) / 255), 1]; };
function gradient(args) {
  const d = Math.max(0.2, Number(args.duration) || 3);
  const keys = args.motion === 'flow' ? { on: 'selector', matchName: 'ADBE Text Percent Offset', list: [{ t: 0, v: -60, inInfl: 50, outInfl: 50 }, { t: d / 2, v: 60, inInfl: 50, outInfl: 50 }, { t: d, v: -60, inInfl: 50, outInfl: 50 }] } : null;
  return {
    base: { selector: { start: 0, end: 100, advanced: { units: 1, basedOn: 1, mode: 1, amount: 100, shape: 1, smoothness: 0 } }, props: [{ matchName: 'ADBE Text Fill Color', value: hex(args.from) }], keys: null },
    ramp: { selector: { start: 0, end: 100, offset: 0, advanced: { units: 1, basedOn: 1, mode: 1, amount: 100, shape: 2, smoothness: 100, easeHigh: 0, easeLow: 0 } }, props: [{ matchName: 'ADBE Text Fill Color', value: hex(args.to) }], keys },
    loop: args.motion === 'flow' ? '// MOE Gradient\nloopOut("cycle");' : ''
  };
}

/* ---------------- Case & Clean ---------------- */
const CASES = [{ value: 'upper', label: 'UPPER' }, { value: 'lower', label: 'lower' }, { value: 'title', label: 'Title Case' }, { value: 'sentence', label: 'Sentence' }, { value: 'clean', label: 'Tidy spaces' }, { value: 'rtl', label: 'Right-to-left' }, { value: 'ltr', label: 'Left-to-right' }];
function caseClean(text, mode) {
  const s = String(text || '');
  if (mode === 'upper') return s.toUpperCase();
  if (mode === 'lower') return s.toLowerCase();
  if (mode === 'title') return s.toLowerCase().replace(/(^|[\s\-/(])([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  if (mode === 'sentence') return s.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)([a-zà-ÿ])/g, (m, a, b) => a + b.toUpperCase());
  if (mode === 'clean') return s.split(/\r\n|\r|\n/).map((l) => l.replace(/[ \t]+/g, ' ').trim()).filter((l, i, a) => l || (i > 0 && a[i - 1])).join('\n').replace(/\n+$/, '');
  return s;
}

/* ---------------- Fit to Frame ---------------- */
/** rect: the text's box in its layer; comp: { width, height }; o: { width % (of the frame), mode: 'width'|'box', center } */
function fit(rect, comp, o = {}) {
  const pct = Math.max(10, Math.min(100, Number(o.width) || 90)) / 100;
  const sw = (comp.width * pct) / Math.max(1, rect.width);
  const sh = (comp.height * pct) / Math.max(1, rect.height);
  const s = r3(100 * (o.mode === 'box' ? Math.min(sw, sh) : sw));
  const out = { scale: [s, s] };
  if (o.center) { out.anchor = [r3(rect.left + rect.width / 2), r3(rect.top + rect.height / 2)]; out.position = [r3(comp.width / 2), r3(comp.height / 2)]; }
  return out;
}

/* ---------------- Line Bars ---------------- */
/** lines: [{ box: [x, y, w, h] }] measured by After Effects; o: { pad, round, rtl, duration, stagger } */
function bars(lines, o = {}) {
  const pad = Number(o.pad === undefined ? 14 : o.pad);
  const rects = lines.map((L, i) => {
    const [x, y, w, h] = L.box;
    const cx = x + w / 2, cy = y + h / 2, edge = o.rtl ? x + w + pad : x - pad;
    // v1.24.7: a group shows its content at position + scale × (point − anchor). The anchor is the line's start edge in the
    // text's space, so the rect is drawn in the text's space too (it was drawn around 0: every bar sat at the text's origin)
    return { name: `Bar ${i + 1}`, size: [r3(w + 2 * pad), r3(h + pad)], center: [r3(cx), r3(cy)], anchor: [r3(edge), r3(cy)], position: [r3(edge), r3(cy)], roundness: Number(o.round) || 0 };
  });
  const d = Math.max(0.05, Number(o.duration) || 0.5), st = Math.max(0, Number(o.stagger) || 0.12);
  const keys = rects.map((r, i) => [{ t: r3(i * st), v: [0, 100], easeIn: { speed: 0, influence: 70 }, easeOut: { speed: 0, influence: 70 } }, { t: r3(i * st + d), v: [100, 100], easeIn: { speed: 0, influence: 70 }, easeOut: { speed: 0, influence: 70 } }]);
  return { rects, keys };
}

/* ---------------- Caption Box ---------------- */
const box = {
  sizeExpr: (pad) => ['// MOE Box', 'var r = thisLayer.parent.sourceRectAtTime(time, false);', `[r.width + ${2 * Number(pad)}, r.height + ${2 * Number(pad)}];`].join('\n'),
  centerExpr: () => ['// MOE Box', 'var r = thisLayer.parent.sourceRectAtTime(time, false);', '[r.left + r.width / 2, r.top + r.height / 2];'].join('\n'),
  /** the reference: the box for a measured rect */
  at: (r, pad) => ({ size: [r.width + 2 * pad, r.height + 2 * pad], center: [r.left + r.width / 2, r.top + r.height / 2] })
};

/* ---------------- Echo ---------------- */
function echo(args) {
  const n = Math.max(1, Math.min(12, Math.round(Number(args.count) || 3)));
  return { count: n, delay: r3(Math.max(0, Number(args.delay) || 0.08)), fade: r3(Math.max(0, Math.min(1, (Number(args.fade) || 60) / 100))), offset: [Number(args.dx) || 0, Number(args.dy) || 0] };
}

module.exports = { rotator, lens, karaoke, gradient, CASES, caseClean, fit, bars, box, echo, hex };
