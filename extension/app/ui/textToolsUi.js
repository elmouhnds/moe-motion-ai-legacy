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
  ['text.splitLayers', 'Split Text', 'split'], ['text.kashida', 'Kashida', 'kashida'], ['text.onPath', 'Text on Path', 'spline'], ['text.highlight', 'Highlight Word', 'highlighter'],
  // v1.16 (the owner chose all nine + one creative tool, MOE picked Text Lens)
  ['text.lens', 'Text Lens', 'search'], ['text.rotator', 'Word Rotator', 'refresh'], ['text.karaoke', 'Karaoke Words', 'wholeWord'], ['text.captionBox', 'Caption Box', 'square'],
  ['text.lineBars', 'Line Bars', 'lineBars'], ['text.gradient', 'Gradient Text', 'palette'], ['text.outlineDraw', 'Outline Draw', 'spline'], ['text.echo', 'Echo Stack', 'layers'],
  ['text.fitFrame', 'Fit to Frame', 'fitFrame'], ['text.caseClean', 'Case & Clean', 'type']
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
const items = (app) => TOOLS.filter(([id]) => app.services.registry.get(id)).map(([id, label, ic]) => ({ key: `tool/${id}`, label, section: null, page: 'text', textTool: id, toolIcon: ic, tile: { id: `tt-${id}`, label, tool: id, args: argsOf(app, id) } }));

const SUB = {
  'text.splitLayers': (a) => `One layer per ${({ words: 'word', lines: 'line', letters: 'letter' })[a.by] || 'word'} · Arabic stays joined`,
  'text.kashida': () => 'The Arabic stretch · letters stay joined',
  'text.onPath': (a) => `${a.kind === 'mask' ? 'Your mask' : (TP.KINDS.find((k) => k.value === a.kind) || {}).label || 'Arc'} · After Effects lays every glyph`,
  'text.highlight': (a) => `Word ${a.word}${a.count > 1 ? `–${a.word + a.count - 1}` : ''} in a colour that pops in`,
  'text.lens': (a) => `A lens swells the letters · ${a.scale}% · ${({ sweep: 'sweeps once', pingpong: 'back & forth', still: 'parked' })[a.motion]}`,
  'text.rotator': (a) => `${a.words ? a.words.split(',').length : 'One per line'} words · ${(a.hold + a.trans).toFixed(1)} s each`,
  'text.karaoke': (a) => `${a.mode === 'one' ? 'The current word' : 'Every word so far'} lights · ${a.duration} s`,
  'text.captionBox': () => 'A box that follows the text, live',
  'text.lineBars': () => 'A bar behind each line, wiping in',
  'text.gradient': (a) => `${a.from} → ${a.to}${a.motion === 'flow' ? ' · flowing' : ''}`,
  'text.outlineDraw': (a) => `Drawn in ${a.duration} s${a.fill ? `, filled in ${a.fill} s` : ''}`,
  'text.echo': (a) => `${a.count} echoes · ${a.delay} s apart`,
  'text.fitFrame': (a) => `${a.width}% of the frame${a.center ? ' · centred' : ''}`,
  'text.caseClean': (a) => (({ upper: 'UPPER CASE', lower: 'lower case', title: 'Title Case', sentence: 'Sentence case', clean: 'Tidy spaces', rtl: 'Right-to-left', ltr: 'Left-to-right' })[a.mode] || a.mode)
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

/* the last drawn geometry a click on the stage reads (which word is under the pointer) */
const GEO = { words: [] };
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
    const out = KA.stretch(s, n, a.place, a.words);
    const full = KA.stretch(s, a.amount, a.place, a.words);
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
    const start = m.centre + (a.motion === 'none' || t === null ? 0 : PLAN.valueAt(m.keys, t % (a.duration + 0.5)));
    c.fillStyle = css('--text', '#eee'); c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.direction = 'ltr';
    let d = start;
    for (const ch of s) {
      const w = c.measureText(ch).width, P = TP.pointAt(sh, d + w / 2, Sm);
      c.save(); c.translate(P.x, P.y); if (a.perpendicular !== false) c.rotate(P.angle); c.fillText(ch, 0, 0); c.restore();
      d += w;
    }
    c.restore();
  },
  /* v1.16 Text Lens: the letters swell under a lens that crosses them (lens.at — the expression's own Gaussian) */
  'text.lens'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const s = text.split('\n').join(' ');
    const chars = Array.from(s), n = chars.filter((ch) => ch.trim()).length;
    const keys = P2.lens.keys(a), d = Math.max(0.1, a.duration || 2);
    const cpos = (t === null ? 45 : PLAN.valueAt(keys, a.motion === 'pingpong' ? (t % d) : Math.min(d, t % (d + 0.6)))) / 100;
    const fs = fitFont(c, css, s, Wd * 0.62, Hd * 0.22);
    c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.direction = 'ltr';
    // each letter's weight under the lens; its width grows with it + the tool's Tracking (the letters make room)
    let kk = 0;
    const ms = chars.map((ch) => (ch.trim() ? P2.lens.at(++kk, n, cpos, (a.width || 22) / 100) : 0));
    const trk = P2.lens.tracking(a.scale || 160) / 1000 * fs;
    const ws = chars.map((ch, i) => c.measureText(ch).width * (1 + ((a.scale || 160) / 100 - 1) * ms[i]) + trk * ms[i]), tot = ws.reduce((x, y) => x + y, 0);
    let x = (Wd - tot) / 2, k = 0;
    chars.forEach((ch, i) => {
      const w = ws[i]; const cx = x + w / 2; x += w;
      if (!ch.trim()) return;
      k++;
      const m = ms[i], sc = 1 + ((a.scale || 160) / 100 - 1) * m;
      c.save(); c.translate(cx, Hd * 0.6 - (a.lift || 0) * m * Hd / 300); c.scale(sc, sc);
      c.fillStyle = m > 0.05 && String(a.color).toUpperCase() !== '#FFFFFF' ? mix(css('--text', '#eeeeee'), a.color, m) : css('--text', '#eee');
      c.font = font(css, fs); c.fillText(ch, 0, 0); c.restore();
    });
    void k;
  },
  /* Word Rotator: the word on show and its slide, from the rotator's own maths (the expressions' code) */
  'text.rotator'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const words = P2.rotator.words('', a.words) .length ? P2.rotator.words('', a.words) : (SPL.ARABIC.test(text) ? ['حركة', 'لون', 'روح'] : ['videos', 'apps', 'brands']);
    const o = P2.rotator.opts(a, words, 0), tt = t === null ? (a.trans / 2 + a.hold / 2) : t % ((a.hold + a.trans) * words.length);
    const w = P2.rotator.word(o, tt), amt = P2.rotator.amount(o, tt) / 100, sg = P2.rotator.sign(o, tt);
    const fs = fitFont(c, css, words.reduce((x, y) => (x.length > y.length ? x : y)), Wd * 0.6, Hd * 0.28);
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.direction = SPL.ARABIC.test(w) ? 'rtl' : 'ltr';
    c.save(); c.beginPath(); c.rect(0, Hd * 0.2, Wd, Hd * 0.6); c.clip();
    c.globalAlpha = 1 - amt;
    if (a.style === 'blur' && amt > 0.02) c.filter = `blur(${(amt * 6).toFixed(1)}px)`;
    c.fillStyle = css('--accent', '#8052ff');
    c.font = font(css, fs, 750);
    c.fillText(w, Wd / 2, Hd / 2 + (a.style === 'slide' ? sg * amt * Hd * 0.3 : 0));
    c.restore();
  },
  /* Karaoke: the words light in turn on the tool's own linear timing */
  'text.karaoke'(c, Wd, Hd, t, a, text, css) {
    const words = SPL.pieces(text.split('\n').join(' '), 'words').map((p) => p.text), n = words.length;
    const d = Math.max(0.2, a.duration || 3), f = t === null ? 0.6 : Math.min(1, (t % (d + 0.8)) / d);
    const rtl = SPL.ARABIC.test(text);
    fitFont(c, css, words.join(' '), Wd * 0.8, Hd * 0.24);
    const sp = c.measureText(' ').width, ws = words.map((w) => c.measureText(w).width), tot = ws.reduce((x, y) => x + y, 0) + sp * (n - 1);
    let x = rtl ? (Wd + tot) / 2 : (Wd - tot) / 2;
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.direction = rtl ? 'rtl' : 'ltr';
    words.forEach((w, i) => {
      const cx = rtl ? x - ws[i] / 2 : x + ws[i] / 2; x += (rtl ? -1 : 1) * (ws[i] + sp);
      const centre = (i + 0.5) / n, lit = a.mode === 'one' ? (f * (1 - 1 / n) <= centre && centre <= f * (1 - 1 / n) + 1 / n) : centre <= f;
      c.fillStyle = lit ? a.color : css('--text', '#eee'); c.fillText(w, cx, Hd / 2);
    });
  },
  /* Caption Box: the box the expression draws (P2.box.at) around the text, popping in */
  'text.captionBox'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const lines = text.split('\n'), fs = fitFont(c, css, lines.reduce((x, y) => (x.length > y.length ? x : y)), Wd * 0.62, Hd * 0.2);
    const w = Math.max(...lines.map((l) => c.measureText(l).width)), h0 = fs * 1.25 * lines.length;
    const k = Hd / 300, b = P2.box.at({ left: Wd / 2 - w / 2, top: Hd / 2 - h0 / 2, width: w, height: h0 }, (a.pad || 24) * k);
    const pop = !a.pop || t === null ? 1 : Math.min(1, (t % 2.2) / Math.max(0.05, a.duration || 0.4));
    const e = 1 - Math.pow(1 - pop, 3);
    c.save(); c.translate(b.center[0], b.center[1]); c.scale(e, e); c.globalAlpha = (a.opacity || 100) / 100;
    c.fillStyle = a.color || '#FF5A3C'; rr(c, -b.size[0] / 2, -b.size[1] / 2, b.size[0], b.size[1], Math.min(b.size[1] / 2, (a.round || 0) * k)); c.fill(); c.restore();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = SPL.ARABIC.test(text) ? 'rtl' : 'ltr';
    lines.forEach((l, i) => c.fillText(l, Wd / 2, Hd / 2 + (i - (lines.length - 1) / 2) * fs * 1.25));
  },
  /* Line Bars: a bar per line (P2.bars), wiping in line after line from the line's start edge */
  'text.lineBars'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const lines = text.split('\n'), rtl = SPL.ARABIC.test(text);
    const fs = fitFont(c, css, lines.reduce((x, y) => (x.length > y.length ? x : y)), Wd * 0.6, Hd * 0.2), lh = fs * 1.5, k = Hd / 300;
    const boxes = lines.map((l, i) => { const w = c.measureText(l).width; return { box: [Wd / 2 - w / 2, Hd / 2 + (i - (lines.length - 1) / 2) * lh - fs * 0.6, w, fs * 1.2] }; });
    const B = P2.bars(boxes, { pad: (a.pad || 14) * k, rtl, duration: a.duration, stagger: a.stagger });
    B.rects.forEach((r, i) => {
      const tt = t === null ? 9 : (t % 2.6), s = PLAN.valueAt(B.keys[i], tt)[0] / 100;
      c.fillStyle = a.color || '#FF5A3C';
      const x0 = r.anchor[0], w = r.size[0] * s;
      rr(c, rtl ? x0 - w : x0, r.anchor[1] - r.size[1] / 2, w, r.size[1], Math.min(r.size[1] / 2, (a.round || 0) * k)); c.fill();
      if (s > 0.85) { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = rtl ? 'rtl' : 'ltr'; c.fillText(lines[i], Wd / 2, r.anchor[1]); }
    });
  },
  /* Gradient Text: colour B ramps over colour A across the letters (still, or flowing on the tool's own loop) */
  'text.gradient'(c, Wd, Hd, t, a, text, css) {
    const s = text.split('\n').join(' ');
    fitFont(c, css, s, Wd * 0.8, Hd * 0.26);
    const tot = c.measureText(s).width, x0 = (Wd - tot) / 2, flow = a.motion === 'flow' && t !== null ? Math.sin((t / Math.max(0.4, a.duration || 4)) * Math.PI * 2) * 0.35 : 0;
    const g = c.createLinearGradient(x0 - tot * flow, 0, x0 + tot * (1 - flow), 0);
    g.addColorStop(0, a.from || '#8052FF'); g.addColorStop(1, a.to || '#FF5A3C');
    c.fillStyle = g; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = SPL.ARABIC.test(s) ? 'rtl' : 'ltr';
    c.fillText(s, Wd / 2, Hd / 2);
  },
  /* Outline Draw: the letters drawn as a line, then filled in (the stroke's dash stands in for Trim Paths) */
  'text.outlineDraw'(c, Wd, Hd, t, a, text, css) {
    const s = text.split('\n')[0];
    fitFont(c, css, s, Wd * 0.8, Hd * 0.32);
    const d = Math.max(0.2, a.duration || 1.6), fl = a.fill || 0, tt = t === null ? d + fl + 0.1 : t % (d + fl + 1);
    const f = Math.min(1, tt / d);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = SPL.ARABIC.test(s) ? 'rtl' : 'ltr';
    c.setLineDash([Math.max(0.01, f * 900), 900]); c.strokeStyle = a.color || '#fff'; c.lineWidth = Math.max(0.8, (a.width || 2) * Hd / 300);
    c.strokeText(s, Wd / 2, Hd / 2); c.setLineDash([]);
    if (fl > 0 && tt > d) { c.globalAlpha = Math.min(1, (tt - d) / fl); c.fillStyle = css('--text', '#eee'); c.fillText(s, Wd / 2, Hd / 2); c.globalAlpha = 1; }
  },
  /* Echo Stack: copies under the text, each later (delay) and fainter (keep) — the source moves on a small loop */
  'text.echo'(c, Wd, Hd, t, a, text, css) {
    const s = text.split('\n')[0];
    fitFont(c, css, s, Wd * 0.7, Hd * 0.28);
    const tt = t === null ? 0.6 : t, pos = (u) => Math.sin(u * 2.2) * Wd * 0.08, k = Hd / 300;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = SPL.ARABIC.test(s) ? 'rtl' : 'ltr';
    for (let i = Math.min(12, a.count || 4); i >= 0; i--) {
      c.globalAlpha = i ? Math.pow((a.fade || 60) / 100, i) : 1;
      c.fillStyle = i ? (a.color || '#8052FF') : css('--text', '#eee');
      c.fillText(s, Wd / 2 + pos(tt - i * (a.delay || 0.08)) + i * (a.dx || 0) * k, Hd / 2 + i * (a.dy || 0) * k);
    }
    c.globalAlpha = 1;
  },
  /* Fit to Frame: the frame (its %), the text growing to fill it — P2.fit on the measured box */
  'text.fitFrame'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const s = text.split('\n')[0];
    c.font = font(css, 20); const w0 = c.measureText(s).width;
    const frame = { width: Wd * 0.86, height: Hd * 0.7 }, f = P2.fit({ left: 0, top: 0, width: w0, height: 26 }, frame, { width: a.width, mode: a.mode });
    const grow = t === null ? 1 : Math.min(1, (t % 2.4) / 1.2), e = 1 - Math.pow(1 - grow, 3), sc = 1 + (f.scale[0] / 100 - 1) * e;
    c.strokeStyle = css('--accent', '#8052ff'); c.setLineDash([4, 4]); c.strokeRect((Wd - frame.width) / 2, (Hd - frame.height) / 2, frame.width, frame.height); c.setLineDash([]);
    c.save(); c.translate(Wd / 2, Hd / 2); c.scale(sc, sc); c.fillStyle = css('--text', '#eee'); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = SPL.ARABIC.test(s) ? 'rtl' : 'ltr'; c.fillText(s, 0, 0); c.restore();
  },
  /* Case & Clean: before → after, the tool's own caseClean */
  'text.caseClean'(c, Wd, Hd, t, a, text, css) {
    const P2 = require('../../features/text/textPlans2');
    const s = SPL.ARABIC.test(text) ? 'make it MOVE  today' : text.split('\n').join(' ');
    const after = ['rtl', 'ltr'].includes(a.mode) ? s : P2.caseClean(s, a.mode);
    fitFont(c, css, s, Wd * 0.82, Hd * 0.15);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = css('--text-dim', '#999'); c.fillText(s, Wd / 2, Hd * 0.36);
    c.fillStyle = css('--accent', '#8052ff'); c.fillText('\u2193', Wd / 2, Hd * 0.5);
    c.fillStyle = css('--text', '#eee'); c.direction = a.mode === 'rtl' ? 'rtl' : 'ltr'; c.textAlign = a.mode === 'rtl' ? 'right' : a.mode === 'ltr' ? 'left' : 'center';
    c.fillText(after, a.mode === 'rtl' ? Wd * 0.9 : a.mode === 'ltr' ? Wd * 0.1 : Wd / 2, Hd * 0.66);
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
    GEO.words = []; GEO.W = Wd;
    words.forEach((w, i) => {
      const on = isOn(i);
      const cx = rtl ? x - ws[i] / 2 : x + ws[i] / 2;
      GEO.words.push([(cx - ws[i] / 2) / Wd, (cx + ws[i] / 2) / Wd]);
      x += (rtl ? -1 : 1) * (ws[i] + sp);
      c.save(); c.translate(cx, Hd / 2);
      if (on) c.scale(grow, grow);
      c.fillStyle = on ? mix(css('--text', '#eeeeee'), a.color || '#FF360F', e) : css('--text', '#eee');
      c.font = font(css, fs);
      c.fillText(w, 0, 0); c.restore();
    });
  }
};
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function rgbOf(col) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(col).trim());
  if (m) { const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const r = /rgba?\(([^)]+)\)/.exec(col);
  return r ? r[1].split(',').slice(0, 3).map((x) => Number(x) || 0) : [238, 238, 238];
}
function mix(a, b, t) { const A = rgbOf(a), B = rgbOf(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

/* ---------------- the options under the hero ---------------- */
const hintOf = (list) => (v, name) => (list.find((x) => x.value === v) || {}).hint || name;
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
    kids = [strip('place', KA.PLACES, a.place, 'Where in the word', { titleOf: hintOf(KA.PLACES) }), strip('words', KA.WORDS, a.words || 'all', 'Which words', { titleOf: hintOf(KA.WORDS) }), strip('style', KA.STYLES, a.style, 'Motion'),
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
  if (!kids.length) kids = genericTune(app, it, P, put);
  return h('div', { class: 'tt-tune txt-tune', 'data-key': `ttl-tune-${id}` }, kids);
}

/*
 * v1.16: the options of the new tools come from their own params (never a second list): menus as strips, numbers as one
 * deck of dials, switches as toggles, colours as the brand's dots + any colour, words as a text field — the same order
 * and look for every tool.
 */
function genericTune(app, it, P, put) {
  const a = it.tile.args, id = it.textTool, out = [];
  const keys = Object.keys(P).filter((k) => !P[k].hidden);
  const isColor = (k) => P[k].type === 'string' && /^#/.test(String(P[k].default || ''));
  keys.filter((k) => P[k].type === 'enum').forEach((k) => out.push(h('div', { class: 'txt-field', 'data-key': `ttl-f-${id}-${k}` }, h('span', { class: 'ccx-k' }, P[k].label), X.strip(`ttl-${id}-${k}`, P[k].options.map((o) => [o.value, o.label, null]), a[k], (v) => put({ [k]: v }), { label: P[k].label }))));
  keys.filter((k) => P[k].type === 'string' && !isColor(k)).forEach((k) => out.push(X.text(`ttl-${id}-${k}`, { label: P[k].label, value: a[k] || '', placeholder: P[k].description || '', commit: (v) => put({ [k]: String(v).slice(0, P[k].maxLength || 300) }) })));
  const nums = keys.filter((k) => P[k].type === 'number' || P[k].type === 'integer');
  for (let i = 0; i < nums.length; i += 4) {
    const row = nums.slice(i, i + 4);
    out.push(h('div', { class: 'en-deck', 'data-key': `ttl-deck-${id}-${i}`, style: { '--n': String(row.length) } }, row.map((k) => X.knob(`ttl-${id}-${k}`, { mini: true, label: P[k].label, unit: P[k].unit || '', value: a[k], min: P[k].min, max: P[k].max, step: P[k].step || 1, reset: P[k].default, title: `${P[k].description || P[k].label}\nDrag up / down · double-click: ${P[k].default}${P[k].unit || ''}`, commit: (v) => put({ [k]: P[k].type === 'integer' ? Math.round(v) : v }) }))));
  }
  const bools = keys.filter((k) => P[k].type === 'boolean');
  if (bools.length) out.push(h('div', { class: 'tt-row', 'data-key': `ttl-b-${id}` }, bools.map((k) => X.toggle(`ttl-${id}-${k}`, P[k].label, !!a[k], () => put({ [k]: !a[k] }), P[k].description || ''))));
  keys.filter(isColor).forEach((k) => {
    const dots = require('./textTitles').brandDots(app);
    out.push(h('div', { class: 'tt-row txt-colors', 'data-key': `ttl-c-${id}-${k}` }, h('span', { class: 'ccx-k' }, P[k].label),
      h('div', { class: 'tt-dots', role: 'radiogroup', 'aria-label': P[k].label }, dots.map((c) => h('button', { class: 'tt-dot', role: 'radio', 'aria-checked': String(String(a[k]).toUpperCase() === c), 'data-key': `ttl-dot-${id}-${k}-${c}`, title: `${P[k].label} ${c}`, 'aria-label': `${P[k].label} ${c}`, style: { '--sw': c }, onclick: () => put({ [k]: c }) })),
        h('label', { class: 'tt-swatch', 'data-key': `ttl-sw-${id}-${k}`, title: 'Any colour', style: { '--sw': a[k] } }, h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(a[k]) ? a[k] : '#ffffff', 'aria-label': P[k].label, 'data-fresh': '1', onchange: (e) => put({ [k]: e.target.value.toUpperCase() }) })))));
  });
  return out;
}

/*
 * v1.16 (the owner chose the prototype): some numbers are set ON the preview — the hand is already there (SMART_CONTROLS).
 * A drag goes through scrub.track (one commit at the end); a click picks (Highlight: the word under the pointer).
 */
const DRAGS = {
  'text.kashida': { key: 'amount', vert: false, per: -0.06, min: 0.5, max: 20, hint: 'drag ← on the word: stretch' },
  'text.onPath': { key: 'bend', vert: true, per: 0.7, min: 0, max: 100, hint: 'drag ↕ on the path: bend' },
  'text.highlight': { key: 'pop', vert: true, per: 0.4, min: 100, max: 160, hint: 'tap a word · drag ↕ on it: pop', click: 'word' },
  'text.lens': { key: 'scale', vert: true, per: 1, min: 100, max: 300, hint: 'drag ↕ on the text: swell' },
  'text.captionBox': { key: 'pad', vert: false, per: 0.3, min: 0, max: 200, hint: 'drag ↔ on the box: padding' },
  'text.echo': { key: 'delay', vert: false, per: 0.002, min: 0, max: 2, hint: 'drag ↔ on the text: delay' }
};
function stageDrag(app, it) {
  const D = DRAGS[it.textTool];
  if (!D) return null;
  const a = it.tile.args;
  return {
    hint: D.hint,
    start(e, el) {
      const r = el.getBoundingClientRect();
      require('./scrub').track(e, { el, marks: [el], v0: a[D.key], vert: D.vert, per: D.per, factor: (m) => (m.shiftKey ? 4 : (m.ctrlKey || m.metaKey) ? 0.25 : 1),
        value: (v) => Math.round(Math.max(D.min, Math.min(D.max, v)) * 100) / 100,
        live: (v) => { const b = el.querySelector('.cc-stage-val'); if (b) b.textContent = `${v}`; },
        commit: (v) => set(app, it.textTool, { [D.key]: v }),
        click: () => {
          if (D.click !== 'word' || !GEO.words.length) return;
          const x = (e.clientX - r.left) / Math.max(1, r.width);
          const i = GEO.words.findIndex(([x0, x1]) => x >= x0 - 0.01 && x <= x1 + 0.01);
          if (i >= 0) set(app, it.textTool, { word: i + 1 });
        } });
    }
  };
}

module.exports = { items, argsOf, canvasFor, tune, sub, stageDrag, TOOLS, KEY, ARABIC_SAMPLE };
