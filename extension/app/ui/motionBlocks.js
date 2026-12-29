'use strict';
/**
 * The Motion tab's richer blocks (v1.13 — the owner, on the live preview: "wiggle has many more features: four values
 * for more control and sometimes only two; a wiggle in one direction; a wiggle that blinks. Under it, Trim Paths with
 * every movement Trim Paths can make — the smartest and best. And a Delay like Cinema 4D's: layers that follow the
 * same motion with a delay once they are linked, with the delay in your hands").
 *
 * Each block is one square of the Mix (layoutControl.plan runs it through the executor like the others) and writes
 * only a registered tool's own args — the pure *Args functions below are tested against the schemas:
 *   Wiggle   expressions.quick — eight targets; 2 values (Frequency · Amount) or 4 with Detail (+ Octaves ·
 *            Roughness, After Effects' own wiggle(freq, amp, octaves, amp_mult)); Along an angle, One way; Blinker
 *            with its on-time; Flicker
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

/* ---------- Wiggle ---------- */
/** [id, label, preset (2 values), preset with Detail (4 values) or null, unit, max amount, short] */
const WIGGLE = [
  ['position', 'Position', 'wiggle', 'wiggleDetail', 'px', 200, 'Pos'],
  ['x', 'X only', 'wiggleX', 'wiggleXDetail', 'px', 200, 'X'],
  ['y', 'Y only', 'wiggleY', 'wiggleYDetail', 'px', 200, 'Y'],
  ['along', 'Along an angle', 'wiggleAlong', null, 'px', 200, 'Angle'],
  ['rotation', 'Rotation', 'wiggleRot', 'wiggleRotDetail', '°', 90, 'Rot'],
  ['scale', 'Scale', 'wiggleScale', 'wiggleScaleDetail', '%', 50, 'Scale'],
  ['blink', 'Blinker', 'blinkDuty', null, '', 0, 'Blink'],
  ['flicker', 'Flicker', 'flicker', null, '', 0, 'Flicker']
];
const WIGGLE_DEFAULTS = { on: false, target: 'position', freq: 2, amp: 30, detail: false, oct: 3, mult: 0.5, angle: 0, oneWay: false, rate: 2, onPct: 50, low: 0, min: 40, onTop: false };
const wiggleTarget = (w) => WIGGLE.find(([id]) => id === w.target) || WIGGLE[0];

/** Pure: the expressions.quick args for the Wiggle block's state. */
function wiggleArgs(w0) {
  const w = Object.assign({}, WIGGLE_DEFAULTS, w0);
  const [id, , plain, detail, , max] = wiggleTarget(w);
  if (id === 'blink') return { preset: 'blinkDuty', rate: w.rate, on: w.onPct, low: w.low };
  if (id === 'flicker') return { preset: 'flicker', rate: Math.max(1, Math.round(w.rate * 6)), min: w.min };
  const amp = Math.min(w.amp, max);
  const top = w.onTop ? { onTop: true } : {}; // v1.22: over the user's own expression
  if (id === 'along') return Object.assign({ preset: w.oneWay ? 'wiggleOneWay' : 'wiggleAlong', freq: w.freq, amp, angle: w.angle }, top);
  if (w.detail && detail) return Object.assign({ preset: detail, freq: w.freq, amp, oct: w.oct, mult: w.mult }, top);
  return Object.assign({ preset: plain, freq: w.freq, amp }, top);
}
/** Pure: the Mix line of the Wiggle block. */
function wiggleLabel(w0) {
  const w = Object.assign({}, WIGGLE_DEFAULTS, w0);
  const [id, , , detail, , max] = wiggleTarget(w);
  if (id === 'blink') return `Blinker ${w.rate}×/s · on ${w.onPct}%`;
  if (id === 'flicker') return `Flicker · min ${w.min}%`;
  // the same words as before v1.13 for Position / Rotation / Scale (History and F4 name the run by it)
  const name = { position: '', x: 'X ', y: 'Y ', along: `${w.oneWay ? 'One Way' : 'Along'} ${w.angle}° `, rotation: 'Rotation ', scale: 'Scale ' }[id];
  return `Wiggle ${name}${Math.min(w.amp, max)}${w.detail && detail ? ' · detail' : ''}`;
}

/* A stand-in of the wiggle's FEEL for the stage: value noise summed over octaves the way wiggle sums them (each
   octave twice the frequency, Roughness × the amount). After Effects' own noise differs in detail — the stage says so. */
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
function noise1(t, s) { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return (hash(i, s) * 2 - 1) * (1 - u) + (hash(i + 1, s) * 2 - 1) * u; }
function wiggleFeel(w0, t, seed = 1) {
  const w = Object.assign({}, WIGGLE_DEFAULTS, w0);
  const oct = w.detail ? Math.max(1, Math.round(w.oct)) : 1;
  let v = 0, a = 1, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { v += noise1(t * w.freq * f, seed + i * 7) * a; norm += a; a *= w.detail ? w.mult : 0.5; f *= 2; }
  return v / Math.max(norm, 1e-6);
}
function drawWiggle(cv, w0, now) {
  const w = Object.assign({}, WIGGLE_DEFAULTS, w0);
  const { c, W: Wd, H } = W.prep(cv);
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8b6cff';
  const dim = getComputedStyle(document.documentElement).getPropertyValue('--line-strong').trim() || '#444';
  const t = (now || 0) / 1000;
  const [id] = wiggleTarget(w);
  c.strokeStyle = dim; c.lineWidth = 1; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(Wd, H / 2); c.stroke();
  const span = 3; // seconds across the stage
  // v1.37: the trace fades into its past and a light rides where it is now
  const nowX = Wd * 0.8, tail = c.createLinearGradient(0, 0, Wd, 0); let dot = H / 2;
  tail.addColorStop(0, 'transparent'); tail.addColorStop(0.72, acc); tail.addColorStop(1, acc);
  c.strokeStyle = tail; c.lineWidth = 2; c.beginPath();
  for (let x = 0; x <= nowX; x += 2) {
    const tt = (x / Wd) * span + t;
    let y;
    if (id === 'blink') y = -0.8 + 1.6 * (((tt * w.rate) % 1) < w.onPct / 100 ? 1 : w.low / 100);
    else if (id === 'flicker') { const st = Math.floor(tt * Math.max(1, w.rate * 6)); y = 0.8 - 1.6 * (1 - w.min / 100) * hash(st, 3); }
    else { y = wiggleFeel(w, tt); if (id === 'along' && w.oneWay) y = Math.abs(y); y *= 0.85; }
    const py = H / 2 - y * (H / 2 - 6);
    if (x) c.lineTo(x, py); else c.moveTo(x, py);
    dot = py;
  }
  c.stroke();
  glow(c, nowX, dot, acc);
}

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
/** A point of light (the pen, the wiggle's now). */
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
function head(key, ic, title, sub, on, tap, run) {
  return h('header', { class: 'mb-h' }, icon(ic, 'sm'), h('b', {}, title), h('span', { class: 'mb-sub' }, sub),
    run ? h('button', { class: 'btn ghost sm mb-run', 'data-key': `mb-run-${key}`, title: `Run ${title} now (only this)`, onclick: run }, icon('play', 'xs'), 'Run') : null,
    mixSwitch(key, on, title, tap));
}

/** ctl: { set(key, patch), solo(key) } from layoutControl. */
function wiggleBlock(app, w0, ctl) {
  const w = Object.assign({}, WIGGLE_DEFAULTS, w0);
  const [id, , , detail, unit, max] = wiggleTarget(w);
  const set = (p) => ctl.set('wiggle', Object.assign({ on: true }, p));
  const cv = h('canvas', { class: 'mb-stage', 'data-key': `mb-wcv|${JSON.stringify([id, w.freq, w.detail, w.oct, w.mult, w.oneWay, w.rate, w.onPct, w.low, w.min])}`, 'aria-label': 'The wiggle’s feel' });
  W.animated(cv, (now) => drawWiggle(cv, w, now));
  const num = (k, o) => X.slider(`mb-w-${k}`, Object.assign({ commit: (v) => set({ [k]: v }) }, o));
  const nums = id === 'blink' ? [num('rate', { label: 'Rate', unit: '/s', value: w.rate, min: 0.1, max: 20, step: 0.1, reset: 2 }), num('onPct', { label: 'On', unit: '%', value: w.onPct, min: 1, max: 99, step: 1, reset: 50 }), num('low', { label: 'Off', unit: '%', value: w.low, min: 0, max: 100, step: 1, reset: 0 })]
    : id === 'flicker' ? [num('rate', { label: 'Speed', value: w.rate, min: 0.5, max: 10, step: 0.1, reset: 2 }), num('min', { label: 'Min', unit: '%', value: w.min, min: 0, max: 100, step: 1, reset: 40 })]
      : [num('freq', { label: 'Frequency', unit: '/s', value: w.freq, min: 0.1, max: 20, step: 0.1, reset: 2 }), num('amp', { label: 'Amount', unit, value: Math.min(w.amp, max), min: 0, max, step: 1, reset: 30 }),
        id === 'along' ? num('angle', { label: 'Angle', unit: '°', value: w.angle, min: -180, max: 180, step: 1, reset: 0 }) : null,
        w.detail && detail ? num('oct', { label: 'Octaves', value: w.oct, min: 1, max: 10, step: 1, reset: 3 }) : null,
        w.detail && detail ? num('mult', { label: 'Roughness', value: w.mult, min: 0, max: 1, step: 0.05, reset: 0.5 }) : null].filter(Boolean);
  // v1.22: when the selection cannot take it (a Mask Path has no numbers), the block says why before Apply
  const no = ctl.why ? ctl.why('wiggle') : '';
  return h('section', { class: `cc-sq cc-wide mb mb-wiggle ${w.on ? 'on' : ''} ${no ? 'cannot' : ''}`, 'data-key': 'mb-wiggle', 'aria-label': 'Wiggle' },
    head('wiggle', 'xWiggle', 'Wiggle', wiggleLabel(w).replace(/^Wiggle\s*/, ''), w.on, () => ctl.set('wiggle', { on: !w.on }), no ? null : () => ctl.solo('wiggle')),
    no ? h('p', { class: 'cc-why', role: 'note' }, no) : null,
    h('div', { class: 'mb-row' },
      h('div', { class: 'mb-stage-box mb-hov' }, cv, h('span', { class: 'mb-note' }, id === 'blink' || id === 'flicker' ? 'its rhythm' : 'its feel — After Effects’ own noise in the comp')),
      X.strip('mb-wt', WIGGLE.map(([tid, label, , , , , short]) => [tid, short, null]), id, (v) => set({ target: v }), { label: 'Wiggle what', cls: 'mb-targets', titleOf: (tid) => (WIGGLE.find((x) => x[0] === tid) || [])[1] })),
    h('div', { class: 'mb-nums', 'data-key': 'mb-w-nums' }, nums),
    h('div', { class: 'en-leds mb-leds' },
      detail ? led('detail', 'Detail', w.detail, () => set({ detail: !w.detail }), 'Four values: + Octaves (finer layers of noise) and Roughness (how strong each finer layer is) — After Effects’ wiggle(freq, amp, octaves, amp_mult)') : null,
      id === 'along' ? led('oneway', 'One way', w.oneWay, () => set({ oneWay: !w.oneWay }), 'Only to one side of where it is (the Angle) and back — never past its place') : null,
      id === 'blink' || id === 'flicker' ? null : led('ontop', 'On top of mine', w.onTop, () => set({ onTop: !w.onTop }), 'A property that already has your own expression keeps it, and the wiggle moves on top of it. Off: that property is left alone and named')));
}

function trimBlock(app, t0, n, ctl, shapes) {
  const t = Object.assign({}, TRIM_DEFAULTS, t0);
  const args = trimArgs(t, n);
  const set = (p) => ctl.set('trim', Object.assign({ on: true }, p));
  const cv = h('canvas', { class: 'mb-stage mb-trim-cv', 'data-key': `mb-tcv|${JSON.stringify(args)}`, 'aria-label': 'Trim Paths — the move the tool writes' });
  W.animated(cv, (now) => drawTrim(cv, args, now));
  const num = (k, o) => X.slider(`mb-t-${k}`, Object.assign({ commit: (v) => set({ [k]: v }) }, o));
  const nums = [num('duration', { label: 'Duration', unit: 's', value: t.duration, min: 0.1, max: 10, step: 0.05, reset: 1 }),
    t.mode === 'travel' ? num('lag', { label: 'Tail', unit: '%', value: t.lag, min: 0, max: 100, step: 1, reset: 35 }) : null,
    t.mode === 'drawErase' || t.mode === 'pingPong' ? num('hold', { label: 'Hold', unit: 's', value: t.hold, min: 0, max: 5, step: 0.05, reset: 0.5 }) : null,
    t.mode === 'loop' ? num('length', { label: 'Length', unit: '%', value: t.length, min: 1, max: 99, step: 1, reset: 25 }) : null,
    t.mode === 'loop' ? num('turns', { label: 'Turns', value: t.turns, min: 1, max: 20, step: 1, reset: 1 }) : null,
    n > 1 ? num('stagger', { label: 'Stagger', unit: 's', value: t.stagger, min: 0, max: 2, step: 0.01, reset: 0.1 }) : null].filter(Boolean);
  return h('section', { class: `cc-sq cc-wide mb mb-trim ${t.on ? 'on' : ''}`, 'data-key': 'mb-trim', 'aria-label': 'Trim Paths' },
    head('trim', 'trim', 'Trim Paths', shapes ? trimLabel(t).replace(/^Trim · /, '') : 'select shape layers', t.on, () => ctl.set('trim', { on: !t.on }), shapes ? () => ctl.solo('trim') : null),
    h('div', { class: 'mb-stage-box mb-hov' }, cv),
    X.strip('mb-tm', TRIM.map(([id, label]) => [id, label, trimGlyph(id, t.reverse)]), t.mode, (v) => set({ mode: v }), { label: 'Trim move', cls: 'mb-trim-modes', titleOf: (id, name) => `${name} — rest the mouse here to see it` }),
    h('div', { class: 'mb-nums', 'data-key': 'mb-t-nums' }, nums),
    h('div', { class: 'en-leds mb-leds' },
      led('reverse', 'Other end', t.reverse, () => set({ reverse: !t.reverse }), 'The same move from the other end of the path'),
      led('onebyone', 'One by one', t.oneByOne, () => set({ oneByOne: !t.oneByOne }), 'Each path of the layer draws after the one before (Trim Multiple Shapes: Individually)'),
      X.strip('mb-te', [['smooth', 'Smooth', null], ['snappy', 'Snappy', null], ['linear', 'Linear', null]], t.ease, (v) => set({ ease: v }), { label: 'Ease', cls: 'mb-ease' })));
}

function delayBlock(app, d0, n, names, ctl) {
  const d = Object.assign({}, DELAY_DEFAULTS, d0);
  const set = (p) => ctl.set('delay', Object.assign({ on: true }, p));
  const cv = h('canvas', { class: 'mb-stage', 'data-key': `mb-dcv|${JSON.stringify([d.mode, d.frames, d.strength, d.stiffness, d.damping, n])}`, 'aria-label': 'The leader and its followers — Cinema 4D’s Delay maths' });
  W.animated(cv, (now) => drawDelay(cv, d, n, now));
  const num = (k, o) => X.slider(`mb-d-${k}`, Object.assign({ commit: (v) => set({ [k]: v }) }, o));
  const nums = [num('frames', { label: 'Delay', unit: 'fr', value: d.frames, min: 0, max: 60, step: 1, reset: 3 }),
    d.mode === 'spring' ? num('stiffness', { label: 'Stiffness', value: d.stiffness, min: 1, max: 1000, step: 1, reset: 140 }) : num('strength', { label: 'Strength', unit: '%', value: d.strength, min: 0, max: 99, step: 1, reset: 70 }),
    d.mode === 'spring' ? num('damping', { label: 'Damping', value: d.damping, min: 0.1, max: 60, step: 0.1, reset: 9 }) : null].filter(Boolean);
  const who = n > 1 ? `${names[0] || 'the first selected'} leads · ${n - 1} follow${n - 1 === 1 ? 's' : ''}` : 'one layer: its own keys lag';
  return h('section', { class: `cc-sq cc-wide mb mb-delay ${d.on ? 'on' : ''}`, 'data-key': 'mb-delay', 'aria-label': 'Delay' },
    head('delay', 'stagger', 'Delay', who, d.on, () => ctl.set('delay', { on: !d.on }), () => ctl.solo('delay')),
    h('div', { class: 'mb-stage-box mb-hov' }, cv, h('span', { class: 'mb-note' }, 'the leader on top — the rest follow, each one later')),
    h('div', { class: 'en-life mb-dmode', role: 'radiogroup', 'aria-label': 'Delay mode', 'data-key': 'mb-dmode' }, DELAY.map(([id, label]) => h('button', {
      class: 'en-life-b', role: 'radio', 'aria-checked': String(d.mode === id), 'data-key': `mb-dm-${id}`,
      title: id === 'even' ? 'Even: follows at an even speed' : id === 'blend' ? 'Blend: quick at first, then settles slowly' : 'Spring: overshoots and settles', onclick: () => set({ mode: id }) }, label))),
    h('div', { class: 'mb-nums', 'data-key': 'mb-d-nums' }, nums),
    h('div', { class: 'en-leds mb-leds' },
      led('dpos', 'Position', d.position, () => set({ position: !d.position }), 'Delay the position'),
      led('drot', 'Rotation', d.rotation, () => set({ rotation: !d.rotation }), 'Delay the rotation'),
      led('dscale', 'Scale', d.scale, () => set({ scale: !d.scale }), 'Delay the scale'),
      led('dfield', 'Field', d.field, () => set({ field: !d.field }), 'A null "MOE Delay Field": full delay inside its radius, none beyond — move it to sweep the delay across the layers')));
}

module.exports = { WIGGLE, WIGGLE_DEFAULTS, wiggleArgs, wiggleLabel, wiggleFeel, TRIM, TRIM_DEFAULTS, trimArgs, trimLabel, trimAt, DELAY, DELAY_DEFAULTS, delayArgs, delayLabel, leaderAt, wiggleBlock, trimBlock, delayBlock };
