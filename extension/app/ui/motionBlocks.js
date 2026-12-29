'use strict';
/**
 * The Motion tab's richer blocks (v1.13 — the owner, on the live preview: "wiggle has many more features: four values
 * for more control and sometimes only two; a wiggle in one direction; a wiggle that blinks. Under it, Trim Paths with
 * every movement Trim Paths can make — the smartest and best. And a Delay like Cinema 4D's: layers that follow the
 * same motion with a delay once they are linked, with the delay in your hands").
 *
 * Each block is one square of the Mix (layoutControl.plan runs it through the executor like the others) and writes
 * only a registered tool's own args — the pure *Args functions below are tested against the schemas:
 *   Wiggle   expressions.quick — its own file since v1.41 (wiggleField.js): limits by hand, ready feels, a part of the time
 *   Trim     quick.trimPaths — eight moves drawn from the tool's own plan (animatePlan.trim), from either end, one
 *            path at a time, staggered across layers
 *   Delay    kit.delay — Cinema 4D's Delay effector (Even · Blend · Spring): the first selected layer leads and the
 *            others follow it, each one more delayed; its stage plays delay.simulate, the same maths the expression
 *            mirrors (tested)
 * Nothing here calls the host; a stage plays under the mouse (Calm) like every other preview.
 */
const { h, icon } = require('./dom');
const X = require('./ccControls');
const W = require('./widgets');
const PLAN = require('../../features/quick/animatePlan');
const DL = require('../../features/kit/delay');
const WF = require('./wiggleField');

/* ---------- Trim Paths ---------- */
const TRIM = [['draw', 'Draw on'], ['erase', 'Erase'], ['travel', 'Travel'], ['drawErase', 'Draw + erase'], ['center', 'From centre'], ['toCenter', 'To centre'], ['pingPong', 'Ping-pong'], ['loop', 'Loop']];
const TRIM_DEFAULTS = { on: false, mode: 'draw', duration: 1, reverse: false, oneByOne: false, stagger: 0.1, lag: 35, hold: 0.5, length: 25, turns: 1, ease: 'smooth' };
/** Pure: the quick.trimPaths args for the Trim block's state (stagger only with two or more layers). */
function trimArgs(t0, n) {
  const t = Object.assign({}, TRIM_DEFAULTS, t0);
  const a = { mode: t.mode, duration: t.duration, ease: t.ease, reverse: !!t.reverse, oneByOne: !!t.oneByOne, stagger: n > 1 ? t.stagger : 0 };
  if (t.mode === 'travel') a.lag = t.lag;
  if (t.mode === 'drawErase' || t.mode === 'pingPong') a.hold = t.hold;
  if (t.mode === 'loop') { a.length = t.length; a.turns = Math.max(1, Math.round(t.turns)); }
  return a;
}
const trimLabel = (t0) => { const t = Object.assign({}, TRIM_DEFAULTS, t0); return `Trim · ${(TRIM.find(([id]) => id === t.mode) || TRIM[0])[1]}${t.reverse ? ' · reversed' : ''}${t.oneByOne ? ' · one by one' : ''}`; };
/** Start / End / Offset (0–1, 0–1, turns) at time t of the plan — what the stage and the glyphs draw. */
function trimAt(args, t) {
  const pl = PLAN.trim(args);
  const end = PLAN.endOf(pl.start, pl.end, pl.offset) || 1;
  const lt = ((t % (end + 0.6)) + end + 0.6) % (end + 0.6);
  return { a: pl.start ? PLAN.valueAt(pl.start, lt) / 100 : 0, b: pl.end ? PLAN.valueAt(pl.end, lt) / 100 : 1, o: pl.offset ? PLAN.valueAt(pl.offset, lt) / 360 : 0, end };
}
/* the path the stage draws: one stroke, or three when "one path at a time" (each drawn after the one before) */
const pathPts = (W0, H0, k, n) => { const out = []; for (let i = 0; i <= 64; i++) { const u = i / 64; out.push([W0 * (0.1 + 0.8 * u), H0 * (0.5 + (n > 1 ? (k - 1) * 0.26 : 0) - 0.24 * Math.sin(u * Math.PI * 1.6))]); } return out; };
function strokeSeg(c, pts, a, b) {
  if (b <= a) return;
  const N = pts.length - 1;
  c.beginPath();
  let started = false;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    if (u < a || u > b) continue;
    if (!started) { c.moveTo(pts[i][0], pts[i][1]); started = true; } else c.lineTo(pts[i][0], pts[i][1]);
  }
  c.stroke();
}
/** A point of light (the pen). */
function glow(c, x, y, acc) {
  c.save();
  const g = c.createRadialGradient(x, y, 0, x, y, 20); g.addColorStop(0, acc); g.addColorStop(1, 'transparent');
  c.globalAlpha = 0.6; c.fillStyle = g; c.fillRect(x - 20, y - 20, 40, 40);
  c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); c.restore();
}
function drawTrimFrame(c, Wd, H, args, t, acc, dim, small) {
  const n = args.oneByOne ? 3 : 1;
  const v = trimAt(args, t);
  for (let k = 0; k < n; k++) {
    const pts = pathPts(Wd, H, k, n);
    c.strokeStyle = dim; c.lineWidth = 1; strokeSeg(c, pts, 0, 1);
    // one by one (After Effects' Individually): the paths share the 0–100 % range in order
    let a = v.a, b = v.b;
    if (n > 1) { a = Math.min(1, Math.max(0, v.a * n - k)); b = Math.min(1, Math.max(0, v.b * n - k)); }
    c.strokeStyle = acc; c.lineWidth = small ? (n > 1 ? 1.4 : 2) : (n > 1 ? 2.2 : 3); c.lineCap = 'round';
    if (v.o) { // Offset slides the segment round the path (wraps)
      const o = ((v.o % 1) + 1) % 1;
      const A = a + o, B = b + o;
      strokeSeg(c, pts, Math.min(A, 1), Math.min(B, 1));
      if (B > 1) strokeSeg(c, pts, 0, B - 1);
    } else strokeSeg(c, pts, a, b);
    if (!small && b > a + 0.005) { const o = v.o ? ((v.o % 1) + 1) % 1 : 0, q = pts[Math.round(((b + o - 1e-6) % 1) * (pts.length - 1))]; glow(c, q[0], q[1], acc); } // v1.37: the pen
  }
}
function drawTrim(cv, args, now) {
  const { c, W: Wd, H } = W.prep(cv);
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8b6cff';
  const dim = getComputedStyle(document.documentElement).getPropertyValue('--line-strong').trim() || '#444';
  const end = trimAt(args, 0).end;
  drawTrimFrame(c, Wd, H, args, now == null ? end * 0.55 : now / 1000, acc, dim);
}
/** A mode's glyph: its own plan at 55 % of the way — a still of the real move. */
/**
 * v1.13.1 (the owner: "a light preview of each move that plays only while I rest on it — not by itself"): each move's
 * cell holds a small canvas of its own plan. Still, it shows the move at 55 % of the way; under the mouse it plays
 * (widgets.animated, the 'mb-hov' host — Calm). Settings › Motion › Full plays them all; Off keeps them still.
 */
function trimGlyph(mode, reverse) {
  const args = { mode, duration: 1, reverse };
  const cv = h('canvas', { class: 'mb-tgc', 'data-key': `mb-tg-${mode}${reverse ? '-r' : ''}`, 'aria-hidden': 'true' });
  W.animated(cv, (now) => {
    const { c, W: Wd, H } = W.prep(cv);
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8b6cff';
    const dim = getComputedStyle(document.documentElement).getPropertyValue('--line-strong').trim() || '#444';
    drawTrimFrame(c, Wd, H, args, now == null ? trimAt(args, 0).end * 0.55 : now / 1000, acc, dim, true);
  });
  return cv;
}

/* ---------- Delay (Cinema 4D) ---------- */
const DELAY = [['even', 'Even'], ['blend', 'Blend'], ['spring', 'Spring']];
const DELAY_DEFAULTS = { on: false, mode: 'spring', frames: 3, strength: 70, stiffness: 140, damping: 9, position: true, rotation: true, scale: true, field: false };
/** Pure: the kit.delay args (two or more layers: the first leads, the rest follow — C4D's linked Delay). */
function delayArgs(d0, n) {
  const d = Object.assign({}, DELAY_DEFAULTS, d0);
  const a = { mode: d.mode, target: n > 1 ? 'follow' : 'own', frames: d.frames, position: !!d.position, rotation: !!d.rotation, scale: !!d.scale, field: !!d.field };
  if (d.mode === 'spring') { a.stiffness = d.stiffness; a.damping = d.damping; } else a.strength = d.strength;
  return a;
}
const delayLabel = (d0, n) => { const d = Object.assign({}, DELAY_DEFAULTS, d0); return `Delay · ${(DELAY.find(([id]) => id === d.mode) || DELAY[0])[1]}${n > 1 ? ` · ${n - 1} follow${n - 1 === 1 ? 's' : ''} by ${d.frames} fr` : ''}`; };
/* the leader's move on the stage: across and back, eased, with a hold — then the followers run delay.simulate */
const leaderAt = (t) => { const p = ((t % 3) + 3) % 3; const e = (u) => (u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u)); return p < 1.5 ? e(p / 0.9) : 1 - e((p - 1.5) / 0.9); };
function drawDelay(cv, d0, n, now) {
  const d = Object.assign({}, DELAY_DEFAULTS, d0);
  const { c, W: Wd, H } = W.prep(cv);
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8b6cff';
  const fg = getComputedStyle(document.documentElement).getPropertyValue('--text-2').trim() || '#bbb';
  const t = now == null ? 1.0 : now / 1000;
  const rows = Math.max(2, Math.min(5, n || 4));
  const o = { fd: 1 / 25, frames: d.frames, strength: d.strength, stiffness: d.stiffness, damping: d.damping };
  for (let r = 0; r < rows; r++) {
    const at = (tt) => (r === 0 ? leaderAt(tt) : DL.simulate(d.mode, leaderAt, tt, Object.assign({}, o, { order: r })));
    const x = Wd * 0.14 + at(t) * Wd * 0.72, y = H * (0.34 + 0.54 * (r / Math.max(1, rows - 1)));
    c.fillStyle = r === 0 ? acc : fg;
    if (now != null) for (let q = 7; q > 0; q--) { c.globalAlpha = 0.05 * (8 - q); c.beginPath(); c.arc(Wd * 0.14 + at(t - q * 0.035) * Wd * 0.72, y, 6 - q * 0.45, 0, Math.PI * 2); c.fill(); } // v1.37: where it just was
    c.globalAlpha = r === 0 ? 1 : 1 - r * 0.14;
    c.beginPath(); c.arc(x, y, r === 0 ? 7 : 6, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

/* ---------- the blocks (Motion tab) ---------- */
const led = (key, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': `mb-led-${key}`, disabled: !!why, title: why || title, onclick: tap }, label);
const mixSwitch = (key, on, name, tap) => h('button', { class: `cc-mini-switch ${on ? 'on' : ''}`, 'data-key': `mb-on-${key}`, role: 'switch', 'aria-checked': String(!!on), 'aria-label': `${name} in the Mix`, title: on ? 'In the Mix — click to take it out' : `Add ${name} to the Mix`, onclick: tap }, h('i', {}));
function head(key, ic, title, sub, on, tap, run, f) {
  return h('header', { class: 'mb-h' },
    h('button', { class: 'mb-hit', 'data-key': `mb-hit-${key}`, 'aria-expanded': String(f.open), title: `${sub}\nClick: ${f.open ? 'close' : 'open'} ${title}`, onclick: f.toggle }, icon(ic, 'sm'), h('b', {}, title), h('span', { class: 'mb-sub' }, sub), icon('chev', 'xs')),
    run && f.open ? h('button', { class: 'btn ghost sm mb-run', 'data-key': `mb-run-${key}`, title: `Run ${title} now (only this)`, onclick: run }, icon('play', 'xs'), 'Run') : null,
    mixSwitch(key, on, title, tap));
}

/**
 * v1.41 (docs/features/WIGGLE_FIELD.md - the owner approved it on a live preview): Trim Paths, Wiggle and Delay are one
 * line each until you need one; opening one closes the other. What you left open stays; Wiggle is open the first time.
 */
const OPEN_KEY = 'mb-open';
let opened = { id: '', at: 0 };
function fold(app, id, has) {
  const kept = app.services.store.get(OPEN_KEY, null), cur = kept === '' || has.includes(kept) ? kept : 'wiggle', open = cur === id;
  const fresh = open && opened.id === id && Date.now() - opened.at < 300;
  return { open, cls: `mb-fold ${open ? 'mb-open' : ''} ${fresh ? 'mb-in' : ''}`, toggle: (e) => {
    const line = e.currentTarget.closest('.mb'), key = line.getAttribute('data-key'), y0 = line.getBoundingClientRect().top;
    app.services.store.set(OPEN_KEY, open ? '' : id); opened = { id: open ? '' : id, at: Date.now() };
    app.render();
    // the line you pressed stays under your hand, and what it opened comes into view
    const el = Array.from(document.querySelectorAll('.mb')).find((x) => x.getAttribute('data-key') === key); if (!el) return;
    let sc = el.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
    if (!sc) return;
    sc.scrollTop += el.getBoundingClientRect().top - y0;
    if (!open) { const b = el.getBoundingClientRect(), v = sc.getBoundingClientRect(), over = b.bottom + 8 - v.bottom; if (over > 0) sc.scrollTop += Math.min(over, Math.max(0, b.top - v.top - 8)); }
  } };
}

/** ctl: { set(key, patch), solo(key), why(key), ctx, has } from layoutControl. */
const wiggleBlock = (app, w0, ctl) => WF.wiggleBlock(app, w0, ctl, { head, led, fold: fold(app, 'wiggle', ctl.has) });

function trimBlock(app, t0, n, ctl, shapes) {
  const f = fold(app, 'trim', ctl.has);
  const t = Object.assign({}, TRIM_DEFAULTS, t0);
  const args = trimArgs(t, n);
  const set = (p) => ctl.set('trim', Object.assign({ on: true }, p));
  const box = (body) => h('section', { class: `cc-sq cc-wide mb mb-trim ${t.on ? 'on' : ''} ${f.cls}`, 'data-key': 'mb-trim', 'aria-label': 'Trim Paths' }, head('trim', 'trim', 'Trim Paths', shapes ? trimLabel(t).replace(/^Trim · /, '') : 'select shape layers', t.on, () => ctl.set('trim', { on: !t.on }), shapes ? () => ctl.solo('trim') : null, f), body);
  if (!f.open) return box(null);
  const cv = h('canvas', { class: 'mb-stage mb-trim-cv', 'data-key': `mb-tcv|${JSON.stringify(args)}`, 'aria-label': 'Trim Paths — the move the tool writes' });
  W.animated(cv, (now) => drawTrim(cv, args, now));
  const num = (k, o) => X.slider(`mb-t-${k}`, Object.assign({ commit: (v) => set({ [k]: v }) }, o));
  const nums = [num('duration', { label: 'Duration', unit: 's', value: t.duration, min: 0.1, max: 10, step: 0.05, reset: 1 }),
    t.mode === 'travel' ? num('lag', { label: 'Tail', unit: '%', value: t.lag, min: 0, max: 100, step: 1, reset: 35 }) : null,
    t.mode === 'drawErase' || t.mode === 'pingPong' ? num('hold', { label: 'Hold', unit: 's', value: t.hold, min: 0, max: 5, step: 0.05, reset: 0.5 }) : null,
    t.mode === 'loop' ? num('length', { label: 'Length', unit: '%', value: t.length, min: 1, max: 99, step: 1, reset: 25 }) : null,
    t.mode === 'loop' ? num('turns', { label: 'Turns', value: t.turns, min: 1, max: 20, step: 1, reset: 1 }) : null,
    n > 1 ? num('stagger', { label: 'Stagger', unit: 's', value: t.stagger, min: 0, max: 2, step: 0.01, reset: 0.1 }) : null].filter(Boolean);
  return box([
    h('div', { class: 'mb-stage-box mb-hov' }, cv),
    X.strip('mb-tm', TRIM.map(([id, label]) => [id, label, trimGlyph(id, t.reverse)]), t.mode, (v) => set({ mode: v }), { label: 'Trim move', cls: 'mb-trim-modes', titleOf: (id, name) => `${name} — rest the mouse here to see it` }),
    h('div', { class: 'mb-nums', 'data-key': 'mb-t-nums' }, nums),
    h('div', { class: 'en-leds mb-leds' },
      led('reverse', 'Other end', t.reverse, () => set({ reverse: !t.reverse }), 'The same move from the other end of the path'),
      led('onebyone', 'One by one', t.oneByOne, () => set({ oneByOne: !t.oneByOne }), 'Each path of the layer draws after the one before (Trim Multiple Shapes: Individually)'),
      X.strip('mb-te', [['smooth', 'Smooth', null], ['snappy', 'Snappy', null], ['linear', 'Linear', null]], t.ease, (v) => set({ ease: v }), { label: 'Ease', cls: 'mb-ease' }))
  ]);
}

function delayBlock(app, d0, n, names, ctl) {
  const f = fold(app, 'delay', ctl.has);
  const d = Object.assign({}, DELAY_DEFAULTS, d0);
  const set = (p) => ctl.set('delay', Object.assign({ on: true }, p));
  const who = n > 1 ? `${names[0] || 'the first selected'} leads · ${n - 1} follow${n - 1 === 1 ? 's' : ''}` : 'one layer: its own keys lag';
  const box = (body) => h('section', { class: `cc-sq cc-wide mb mb-delay ${d.on ? 'on' : ''} ${f.cls}`, 'data-key': 'mb-delay', 'aria-label': 'Delay' }, head('delay', 'stagger', 'Delay', who, d.on, () => ctl.set('delay', { on: !d.on }), () => ctl.solo('delay'), f), body);
  if (!f.open) return box(null);
  const cv = h('canvas', { class: 'mb-stage', 'data-key': `mb-dcv|${JSON.stringify([d.mode, d.frames, d.strength, d.stiffness, d.damping, n])}`, 'aria-label': 'The leader and its followers — Cinema 4D’s Delay maths' });
  W.animated(cv, (now) => drawDelay(cv, d, n, now));
  const num = (k, o) => X.slider(`mb-d-${k}`, Object.assign({ commit: (v) => set({ [k]: v }) }, o));
  const nums = [num('frames', { label: 'Delay', unit: 'fr', value: d.frames, min: 0, max: 60, step: 1, reset: 3 }),
    d.mode === 'spring' ? num('stiffness', { label: 'Stiffness', value: d.stiffness, min: 1, max: 1000, step: 1, reset: 140 }) : num('strength', { label: 'Strength', unit: '%', value: d.strength, min: 0, max: 99, step: 1, reset: 70 }),
    d.mode === 'spring' ? num('damping', { label: 'Damping', value: d.damping, min: 0.1, max: 60, step: 0.1, reset: 9 }) : null].filter(Boolean);
  return box([
    h('div', { class: 'mb-stage-box mb-hov' }, cv, h('span', { class: 'mb-note' }, 'the leader on top — the rest follow, each one later')),
    h('div', { class: 'en-life mb-dmode', role: 'radiogroup', 'aria-label': 'Delay mode', 'data-key': 'mb-dmode' }, DELAY.map(([id, label]) => h('button', {
      class: 'en-life-b', role: 'radio', 'aria-checked': String(d.mode === id), 'data-key': `mb-dm-${id}`,
      title: id === 'even' ? 'Even: follows at an even speed' : id === 'blend' ? 'Blend: quick at first, then settles slowly' : 'Spring: overshoots and settles', onclick: () => set({ mode: id }) }, label))),
    h('div', { class: 'mb-nums', 'data-key': 'mb-d-nums' }, nums),
    h('div', { class: 'en-leds mb-leds' },
      led('dpos', 'Position', d.position, () => set({ position: !d.position }), 'Delay the position'),
      led('drot', 'Rotation', d.rotation, () => set({ rotation: !d.rotation }), 'Delay the rotation'),
      led('dscale', 'Scale', d.scale, () => set({ scale: !d.scale }), 'Delay the scale'),
      led('dfield', 'Field', d.field, () => set({ field: !d.field }), 'A null "MOE Delay Field": full delay inside its radius, none beyond — move it to sweep the delay across the layers'))
  ]);
}

module.exports = { WIGGLE_DEFAULTS: WF.DEFAULTS, wiggleArgs: WF.wiggleArgs, wiggleLabel: WF.wiggleLabel, TRIM, TRIM_DEFAULTS, trimArgs, trimLabel, trimAt, DELAY, DELAY_DEFAULTS, delayArgs, delayLabel, leaderAt, OPEN_KEY, wiggleBlock, trimBlock, delayBlock };
