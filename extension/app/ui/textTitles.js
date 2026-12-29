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
    if (big && !cv.closest('.try')) playhead(t / built.timing.end, now !== null);
  });
}

/** v1.37: the line that runs over In · Hold · Out in the timeline, on the stage's own clock (it rests with the stage). */
function playhead(u, on) {
  const p = document.querySelector('.tl-bar .tl-now'); if (!p) return;
  p.style.left = `${Math.round(Math.max(0, Math.min(1, u)) * 1000) / 10}%`; p.style.opacity = on && u >= 0 && u <= 1 ? '1' : '0';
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

/** The deck under the hero for a picked title: timing nums, then the accent sweep and how it leaves. */
/*
 * v1.16 (the owner chose the prototype): the timing is ONE timeline — In | Hold | Out. Drag a border to move time between
 * two parts, drag up / down inside In or Out for its ease (the curve is drawn in the part), ⇥ makes the Hold run to the
 * layer's end. Every drag goes through scrub.track (one commit at the end — DRAG_ENGINE.md); the bar is drawn live
 * on a data-fresh element while dragging.
 */
const EASE_CURVE = (ease, out) => {
  const p = 1 + 7 * Math.max(0, Math.min(100, ease)) / 100;
  let d = '';
  for (let i = 0; i <= 20; i++) { const u = i / 20, e = u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 * (1 - u), p), y = out ? 1 - e : e; d += `${i ? 'L' : 'M'}${(u * 100).toFixed(1)},${((1 - y) * 100).toFixed(1)}`; }
  return d;
};
function timeline(o) {
  // o: { key, now (the stage's playhead runs over it), parts: [{ id, label, t, ease? }], pin?: { on, onTap }, commit(patch), hint }
  const total = o.parts.reduce((a, p) => a + Math.max(0.05, p.t), 0);
  const SVGNS = 'http://www.w3.org/2000/svg';
  const bar = h('div', { class: 'tl-bar', 'data-key': `tl-${o.key}`, 'data-fresh': '1', role: 'group', 'aria-label': 'Timing' });
  const draw = (parts) => {
    const tot = parts.reduce((a, p) => a + Math.max(0.05, p.t), 0);
    bar.textContent = '';
    let x = 0;
    parts.forEach((p, i) => {
      const w = Math.max(0.05, p.t) / tot * 100;
      const seg = document.createElement('div');
      seg.className = `tl-seg tl-${p.id}`;
      seg.style.left = `${x}%`; seg.style.width = `${w}%`;
      if (p.ease !== undefined) {
        const sv = document.createElementNS(SVGNS, 'svg'); sv.setAttribute('viewBox', '0 0 100 100'); sv.setAttribute('preserveAspectRatio', 'none');
        const pa = document.createElementNS(SVGNS, 'path'); pa.setAttribute('d', EASE_CURVE(p.ease, p.id === 'out')); pa.setAttribute('vector-effect', 'non-scaling-stroke');
        sv.appendChild(pa); seg.appendChild(sv);
        seg.title = `${p.label}: drag up / down for its ease (${Math.round(p.ease)} %)`;
        seg.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; startEase(e, i, seg); });
      }
      const lab = document.createElement('span'); lab.textContent = p.text || `${p.label} ${p.t.toFixed(2)}`; seg.appendChild(lab);
      bar.appendChild(seg);
      x += w;
      if (i < parts.length - 1 || o.single) {
        const hd = document.createElement('div'); hd.className = 'tl-hdl'; hd.style.left = `${x}%`;
        hd.title = o.single ? 'Drag: how long it takes' : `Drag: between ${p.label} and ${parts[i + 1].label}`;
        hd.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; startEdge(e, i); });
        bar.appendChild(hd);
      }
    });
    if (o.pin) {
      const pb = document.createElement('button'); pb.className = `tl-pin ${o.pin.on ? 'on' : ''}`; pb.type = 'button'; pb.textContent = '⇥';
      pb.setAttribute('aria-pressed', String(!!o.pin.on)); pb.title = o.pin.on ? 'The Hold runs to the layer\'s end — click: a set Hold' : 'Click: the Hold runs to the layer\'s end';
      pb.addEventListener('click', o.pin.onTap);
      bar.appendChild(pb);
    }
    if (o.now) { const p = document.createElement('i'); p.className = 'tl-now'; bar.appendChild(p); }
  };
  const SC = () => require('./scrub');
  function startEdge(e, i) {
    e.preventDefault();
    const parts = o.parts.map((p) => Object.assign({}, p)), w = bar.getBoundingClientRect().width || 300;
    const a0 = parts[i].t, b0 = o.single ? 0 : parts[i + 1].t;
    SC().track(e, { el: bar, marks: [bar], v0: a0, vert: false, per: total / w, factor: (m) => (m.shiftKey ? 4 : (m.ctrlKey || m.metaKey) ? 0.25 : 1),
      value: (v) => Math.round(Math.max(0.1, o.single ? Math.min(30, v) : Math.min(a0 + b0 - (parts[i + 1].min || 0), v)) * 100) / 100,
      live: (v) => { parts[i].t = v; if (!o.single) parts[i + 1].t = Math.max(parts[i + 1].min || 0, a0 + b0 - v); draw(parts); },
      commit: (v) => o.commit(o.single ? { [parts[i].id]: v } : { [parts[i].id]: v, [parts[i + 1].id]: Math.round(Math.max(parts[i + 1].min || 0, a0 + b0 - v) * 100) / 100 }),
      click: () => {} });
  }
  function startEase(e, i, seg) {
    const parts = o.parts.map((p) => Object.assign({}, p));
    SC().track(e, { el: seg, marks: [seg], v0: parts[i].ease, vert: true, per: 0.8, factor: (m) => (m.shiftKey ? 4 : 1),
      value: (v) => Math.round(Math.max(0, Math.min(100, v))),
      live: (v) => { parts[i].ease = v; draw(parts); },
      commit: (v) => o.commit({ [`${parts[i].id}Ease`]: v }),
      click: () => {} });
  }
  draw(o.parts);
  return h('div', { class: 'blk tl-blk', 'data-key': `tlb-${o.key}` }, h('div', { class: 'tl-k' }, h('span', {}, o.hint), h('b', {}, o.total || `${total.toFixed(2)} s`)), bar);
}

/** v1.16: a tint track — the gradient from the text's colour to the accent, the marker where the sweep rests. */
function tintTrack(app, T, a) {
  return X.slider('tt-spread', { label: 'Tint', unit: '%', value: a.spread, min: -100, max: 100, step: 1, reset: T.spread, disabled: a.accent ? '' : 'Turn the accent sweep on', disabledShort: 'off', title: 'Where the sweep rests during the Hold — drag left: more words stay in the accent', commit: (v) => tuneTitle(app, T, { spread: v }) });
}

/** The brand's colours first (the active client), then MOE's accent pair — one tap each. */
function brandDots(app) {
  const out = [];
  try {
    const brand = require('../../features/brand/kit').activeBrand(app.services.store, app.services.brands);
    const r = brand ? require('../../features/brand/applyAll').brandRoles(brand) : null;
    if (r) ['accent', 'primary', 'secondary'].forEach((k) => { if (r[k] && r[k].hex && !out.includes(r[k].hex.toUpperCase())) out.push(r[k].hex.toUpperCase()); });
  } catch (_) { /* no client */ }
  ['#FF360F', '#FFB547', '#3ECF8E', '#2F9BFF', '#8052FF'].forEach((c) => { if (out.length < 6 && !out.includes(c)) out.push(c); });
  return out;
}

function titleTune(app, s, it) {
  const T = it.titleT;
  const a = it.tile.args;
  const pinned = a.out && a.until === 'layer';
  const parts = a.out
    ? [{ id: 'reveal', label: 'In', t: a.reveal, ease: a.ease }, { id: 'hold', label: 'Hold', t: a.hold, min: 0, text: pinned ? 'Hold → layer end' : `Hold ${a.hold.toFixed(2)}` }, { id: 'exit', label: 'Out', t: a.exit, ease: a.ease }]
    : [{ id: 'reveal', label: 'In', t: a.reveal, ease: a.ease }];
  const tl = timeline({ key: `title-${T.id}`, now: true, parts, single: !a.out, hint: 'Drag the borders · drag up / down in In or Out: ease',
    total: a.out ? `${a.reveal.toFixed(2)} · ${pinned ? 'to end' : a.hold.toFixed(2)} · ${a.exit.toFixed(2)} s · ease ${a.ease}` : `${a.reveal.toFixed(2)} s · ease ${a.ease}`,
    pin: a.out ? { on: pinned, onTap: () => put(app, KEY_T, { until: pinned ? 'hold' : 'layer' }) } : null,
    commit: (patch) => { const p = {}; Object.keys(patch).forEach((k) => { if (/Ease$/.test(k)) p.ease = patch[k]; else p[k] = patch[k]; }); tuneTitle(app, T, p); } });
  const dots = h('div', { class: 'tt-dots', role: 'radiogroup', 'aria-label': 'Accent colour', 'data-key': 'tt-dots' }, brandDots(app).map((c) => h('button', { class: 'tt-dot', role: 'radio', 'aria-checked': String(a.accent && a.accentColor.toUpperCase() === c), 'data-key': `tt-dot-${c}`, title: `Accent ${c}`, 'aria-label': `Accent ${c}`, style: { '--sw': c }, onclick: () => put(app, KEY_T, { accentColor: c, accent: !(a.accent && a.accentColor.toUpperCase() === c) }) })),
    h('label', { class: 'tt-swatch', 'data-key': 'tt-swatch', title: 'Any colour', style: { '--sw': a.accentColor } }, h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(a.accentColor) ? a.accentColor : TL.ACCENT, 'aria-label': 'Accent colour', 'data-fresh': '1', onchange: (e) => put(app, KEY_T, { accentColor: e.target.value.toUpperCase(), accent: true }) })));
  const sweep = h('div', { class: 'blk tt-sweep', 'data-key': 'tt-sweep', role: 'group', 'aria-label': 'Accent sweep' },
    h('div', { class: 'tl-k' }, h('span', {}, 'Accent sweep — tap a colour'), h('b', {}, a.accent ? `${a.accentColor} · tint ${a.spread}%` : 'off')),
    h('div', { class: 'tt-row' }, dots, h('div', { class: `tt-tint ${a.accent ? '' : 'off'}`, style: { '--sw': a.accentColor } }, tintTrack(app, T, a))),
    h('div', { class: 'tt-row' }, X.toggle('tt-out', 'Out', a.out, () => put(app, KEY_T, { out: !a.out }), 'Off: it comes in and stays')));
  return h('div', { class: 'tt-tune', 'data-key': 'tt-tune' }, tl, sweep);
}

/** v1.16: an In / Out preset gets the same timeline, one part, and its distance on the stage. */
const KEY_A = 'cc-text-anim';
function presetArgs(app, p) { const all = get(app, KEY_A); return Object.assign({ presetId: p.id, duration: p.duration || 1 }, all[p.id] || {}); }
function presetTune(app, s, it) {
  const p = it.preset, a = it.tile.args;
  const save = (patch) => { const all = get(app, KEY_A); all[p.id] = Object.assign({}, all[p.id] || {}, patch); put(app, KEY_A, all); };
  return h('div', { class: 'tt-tune', 'data-key': 'tp-tune' },
    timeline({ key: `preset-${p.id}`, single: true, parts: [{ id: 'duration', label: p.kind === 'out' ? 'Out' : 'In', t: a.duration || p.duration || 1 }], hint: 'Drag the end: how long it takes · drag ↔ on the preview: distance', total: `${(a.duration || p.duration || 1).toFixed(2)} s · distance ${a.distance === undefined ? 100 : a.distance}%`, commit: (patch) => save(patch) }));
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
  const num = (key, o) => X.slider(`tw-${key}`, o);
  const cursor = X.strip('tw-cursor', CUR.map(([id, g]) => [id, id === 'none' ? 'No cursor' : `Cursor ${g}`, h('span', { class: 'tw-glyph', 'aria-hidden': 'true' }, g)]), a.cursor, (v) => set({ cursor: v }), { label: 'Cursor', iconOnly: true, cls: 'tw-cursors' });
  const deck = h('div', { class: 'en-deck tw-deck', 'data-key': 'tw-deck', role: 'group', 'aria-label': 'Typing' },
    num('dur', { label: 'Typing', unit: 's', value: a.duration, min: 0.1, max: 30, step: 0.1, reset: 1.5, title: 'How long it takes to type the whole text', commit: (v) => set({ duration: v }) }),
    num('rhythm', { label: 'Rhythm', unit: '%', value: a.rhythm, min: 0, max: 100, step: 1, reset: 40, title: '0 = even · higher = a person\'s typing: pauses after spaces and . , ! ?', commit: (v) => set({ rhythm: v }) }),
    num('blink', { label: 'Blink', unit: '/s', value: a.blink, min: 0, max: 6, step: 0.5, reset: 2, disabled: a.cursor === 'none' ? 'No cursor' : '', disabledShort: 'off', title: 'Blinks per second while it waits (0 = solid)', commit: (v) => set({ blink: v }) }),
    num('hold', { label: 'Hold', unit: 's', value: a.hold, min: 0, max: 30, step: 0.1, reset: 1, disabled: a.exit === 'backspace' ? '' : 'Stays — no delete', disabledShort: 'stays', title: 'How long it stays before it is deleted', commit: (v) => set({ hold: v }) }));
  const then = h('div', { class: 'tt-row', 'data-key': 'tw-then' },
    X.toggle('tw-keep', 'Keep cursor', a.keep && a.cursor !== 'none', () => set({ keep: !a.keep }), 'The cursor stays and blinks after the text is typed', a.cursor === 'none' ? 'No cursor' : ''),
    X.toggle('tw-del', 'Delete after', a.exit === 'backspace', () => set({ exit: a.exit === 'backspace' ? 'none' : 'backspace' }), 'After the Hold it is deleted again, letter by letter'),
    X.strip('tw-pace', [['linear', 'Even', null], ['smooth', 'Ease', null]], a.ease, (v) => set({ ease: v }), { label: 'Pace' }));
  return h('div', { class: 'tt-tune tw-tune', 'data-key': 'tw-tune' }, cursor, deck, then);
}

module.exports = { titleItem, titleArgs, titleCanvas, titleTune, sub, typeArgs, typeCanvas, typeTune, presetArgs, presetTune, timeline, brandDots, KEY_T, KEY_W, KEY_A };
