'use strict';
/**
 * v1.24 (Tool Check, docs/features/TOOL_CHECK.md): what the text layers of a mock comp look like, for sampleImage() on a layer made of that comp. Each
 * character is a solid block (90 % of its advance wide, cap-height tall) in the text's own fill, moved by the layer's
 * text animators — Range Selectors (percent or index; Square and Ramp Up; Amount), Expression Selectors, and Fill
 * Colour, Opacity, Position, Scale and Tracking — and laid along Path Options when a mask is set. The metric is the
 * mock's own (measureText). It is a model for tests of the CHECK's logic; it is not After Effects.
 */
const CAP = 0.72;
const adv = (ch, fs) => (ch === ' ' ? 0.3 : /[\u0600-\u06FF]/.test(ch) ? 0.5 : 0.55) * fs;

/** 0…1 for a unit [a, b] (percent) in the range [s, e]. */
function amountOf(shape, a, b, s, e, smooth) {
  const c = (a + b) / 2;
  if (shape === 2) return c <= s ? 0 : c >= e ? 1 : (c - s) / (e - s);
  const hard = c >= s && c <= e ? 1 : 0;
  if (!smooth) return hard;
  return Math.max(0, Math.min(b, e) - Math.max(a, s)) / (b - a);
}

function animatorAmounts(A, chars, t) {
  const sel = A.property('ADBE Text Selectors')._children[0];
  if (!sel) return chars.map(() => 1);
  const num = (n, mn) => Number(n.property(mn).valueAtTime(t, false));
  if (sel.matchName === 'ADBE Text Expressible Selector') {
    const code = sel.property('ADBE Text Expressible Amount')._expression;
    const L = sel.property('ADBE Text Expressible Amount')._layer();
    const effect = (n) => (i) => ({ value: L.property('ADBE Effect Parade')._children.find((f) => f.name === n).property(i).valueAtTime(t, false) });
    // eslint-disable-next-line no-new-func
    const run = new Function('time', 'effect', 'textIndex', 'textTotal', 'selectorValue', 'mul', `return eval(${JSON.stringify(code)});`);
    return chars.map((c, i) => (code ? run(t, effect, i + 1, chars.length, [100, 100, 100], (v, k) => v.map((x) => x * k))[0] / 100 : 1));
  }
  const ad = sel.property('ADBE Text Range Advanced');
  const based = num(ad, 'ADBE Text Range Type2'), index = num(ad, 'ADBE Text Range Units') === 2;
  const unit = (c) => (based === 3 ? c.word : based === 4 ? c.line : based === 2 ? c.solid : c.i);
  const n = Math.max(1, ...chars.filter((c) => c.ch !== ' ').map((c) => unit(c) + 1));
  const k = 100 / n, o = num(sel, 'ADBE Text Percent Offset');
  const s = index ? num(sel, 'ADBE Text Index Start') * k : num(sel, 'ADBE Text Percent Start') + o;
  const e = index ? num(sel, 'ADBE Text Index End') * k : num(sel, 'ADBE Text Percent End') + o;
  const amt = num(ad, 'ADBE Text Selector Max Amount') / 100, shape = num(ad, 'ADBE Text Range Shape'), sm = num(ad, 'ADBE Text Selector Smoothness');
  return chars.map((c) => (c.ch === ' ' ? 0 : amt * amountOf(shape, unit(c) * k, (unit(c) + 1) * k, s, e, sm)));
}

function glyphsAt(layer, t) {
  const tp = layer.property('ADBE Text Properties'), doc = tp.property('ADBE Text Document').valueAtTime(t, false), fs = doc.fontSize;
  const lead = doc.autoLeading ? fs * 1.2 : doc.leading, chars = [];
  let i = 0, word = -1, solid = 0;
  String(doc.text).split(/\r\n|\r|\n/).forEach((ln, line) => {
    let was = ' ';
    Array.from(ln).forEach((ch) => {
      if (ch !== ' ' && was === ' ') word++;
      was = ch;
      chars.push({ ch, i: i++, line, word: Math.max(0, word), solid: ch === ' ' ? solid : solid++, fill: doc.applyFill ? doc.fillColor : [1, 1, 1], op: 1, dx: 0, dy: 0, sx: 1, sy: 1, track: 0 });
    });
  });
  for (const A of tp.property('ADBE Text Animators')._children) {
    const am = animatorAmounts(A, chars, t);
    for (const p of A.property('ADBE Text Animator Properties')._children) {
      if (!p._shown) continue;
      const v = p.valueAtTime(t, false);
      chars.forEach((c, k) => {
        const a = am[k];
        if (p.matchName === 'ADBE Text Fill Color') c.fill = c.fill.map((x, j) => x + (v[j] - x) * Math.min(1, Math.abs(a)));
        else if (p.matchName === 'ADBE Text Opacity') c.op *= 1 + (v / 100 - 1) * Math.min(1, Math.abs(a));
        else if (p.matchName === 'ADBE Text Position 3D') { c.dx += v[0] * a; c.dy += v[1] * a; }
        else if (p.matchName === 'ADBE Text Scale 3D') { c.sx *= 1 + (v[0] / 100 - 1) * a; c.sy *= 1 + (v[1] / 100 - 1) * a; }
        else if (p.matchName === 'ADBE Text Tracking Amount') c.track += (v / 1000) * fs * a;
      });
    }
  }
  const po = tp.property('ADBE Text Path Options'), mask = po.property('ADBE Text Path').valueAtTime(t, false);
  const TP = mask ? require('../../extension/features/text/textPath') : null;
  const shape = mask ? layer.property('ADBE Mask Parade').property(mask).property('ADBE Mask Shape').valueAtTime(t, false) : null;
  const S = shape ? TP.samples(shape) : null;
  const lines = [...new Set(chars.map((c) => c.line))];
  for (const line of lines) {
    const row = chars.filter((c) => c.line === line), W = row.reduce((a, c) => a + adv(c.ch, fs) + c.track, 0);
    const J = doc.justification, x0 = J === 7415 ? -W / 2 : J === 7414 ? -W : 0;
    // Measured in After Effects 26.5.4x3 (Tool Check, 2026-12-23): a paragraph reads right-to-left unless a script gave it
    // a direction, so on a path "left" puts the text's END at the First Margin and the letters run off before the path's
    // start; "center" sits in the middle of the path and the First Margin moves it by all of itself; "right" ends at the
    // path's end (First Margin does nothing).
    let x = x0;
    if (shape) {
      const len = S[S.length - 1].d, first = po.property('ADBE Text First Margin').valueAtTime(t, false), last = po.property('ADBE Text Last Margin').valueAtTime(t, false);
      x = J === 7415 ? (len - W) / 2 + first : J === 7414 ? len - W + last : doc.direction === 1 ? first : first - W;
    }
    for (const c of row) {
      const w = adv(c.ch, fs);
      if (shape) { const p = TP.pointAt(shape, x + w / 2, S); c.at = [p.x, p.y]; c.ang = p.angle; } else { c.at = [x + w / 2, line * lead]; c.ang = 0; }
      c.w = w * 0.9; c.h = fs * CAP; x += w + c.track;
    }
  }
  return chars.filter((c) => c.ch !== ' ');
}

function at(glyphs, x, y) {
  for (const g of glyphs) {
    const px = x - g.at[0] - g.dx, py = y - g.at[1] - g.dy, u = px * Math.cos(g.ang) + py * Math.sin(g.ang), v = -px * Math.sin(g.ang) + py * Math.cos(g.ang);
    if (Math.abs(u) <= (g.w / 2) * g.sx && v <= 0 && v >= -g.h * g.sy) return [g.fill[0], g.fill[1], g.fill[2], g.op];
  }
  return [0, 0, 0, 0];
}
/** The pixels of a comp at time t, from its text layers only (top first): what a layer made of that comp shows. */
function compAt(comp, t) {
  const X = require('./ae-expr');
  const rows = comp._layers.filter((L) => L._measure && L.enabled).map((L) => ({ L, g: module.exports.glyphsAt(L, t) }));
  return (x, y) => {
    for (const { L, g } of rows) { const p = X.fromCompPt(L, [x, y], t), c = at(g, p[0], p[1]); if (c[3] > 0) return c; }
    return [0, 0, 0, 0];
  };
}
module.exports = { glyphsAt, at, compAt };
