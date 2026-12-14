'use strict';
/**
 * v1.14 Titles (docs/features/TEXT_TITLES.md) — a text title's whole life in one run: In · Hold · Out.
 *
 * Made from the owner's twelve "Text Motion Preset" .ffx files (2026-12-10). Those presets drive every animator from
 * slider expressions (Reveal Time · Hold Time · Exit Time · Motion Ease · Color Spread · Position Offset …) that read
 * `time` from the comp's start. MOE keeps their design and writes it the MOE way:
 *   - real keyframes on the comp's frame grid (editable in the Graph Editor), timed from the playhead or the layer's
 *     In point — never from the comp's 0 s;
 *   - the Hold can run to the layer's Out point, so the title fills its layer;
 *   - the user's own fill colour stays (the presets painted every letter white with a "Color 01" animator);
 *   - an accent sweep (the presets' Color 02 + Color Spread) is optional, in the brand's accent when a client is active;
 *   - controls that the presets read but did not ship (Scale Max, Tracking, Blur in some files) are real values here;
 *   - per-character 3D moves (Rotation X, Z depth) are drawn in 2D (Scale Y squash, Scale zoom), so a 2D comp stays 2D.
 * Preset 05 (Typewriter with a cursor) became the Typewriter tool (features/quick/typewriterPlan.js).
 *
 * Everything here is pure: `build()` gives the host spec of every animator (the tool writes it), `frameAt()` is the
 * same maths for the previews and the tests.
 *
 * Every animator is one Range Selector with ONE keyed property:
 *   track 'offset' — Offset keyed (the stagger, like text.animate);
 *   track 'amount' — Advanced › Amount keyed 100 → 0 % (In) / 0 → 100 % (Out): the whole line drifts as one
 *                    (the presets' "In 02" / "Out 02" position expressions, which are linear in the amount).
 */

/* Motion Ease 0…100 (the presets' power p = 1 + 7·e/100) → the influence of a speed-0 After Effects key that draws the
   same curve. Fitted numerically (tests/titles.test.js measures the error: ≤ 0.06 of the move at every e). */
const EASE_FIT = [[0, 0.1], [10, 34.8], [20, 54.8], [30, 67.5], [40, 75.7], [50, 81.3], [60, 85.4], [70, 88.5], [80, 90.6], [90, 92.5], [100, 94.2]];

function influenceFor(ease) {
  const e = Math.max(0, Math.min(100, Number(ease) || 0));
  for (let i = 1; i < EASE_FIT.length; i++) {
    const [e1, v1] = EASE_FIT[i], [e0, v0] = EASE_FIT[i - 1];
    if (e <= e1) return v0 + (v1 - v0) * (e - e0) / (e1 - e0);
  }
  return EASE_FIT[EASE_FIT.length - 1][1];
}
/** The presets' own curve (reference for the fit test). */
function powerEase(u, ease) {
  const p = 1 + 7 * Math.max(0, Math.min(100, ease)) / 100;
  return u < 0.5 ? 0.5 * Math.pow(2 * u, p) : 1 - 0.5 * Math.pow(2 * (1 - u), p);
}

const UNIT = { chars: 2, words: 3, lines: 4 };
const NAMES = { in: 'MOE In', inDrift: 'MOE In Drift', out: 'MOE Out', outDrift: 'MOE Out Drift', accent: 'MOE Accent' };
const ALL_NAMES = Object.values(NAMES);

/*
 * A title: unit · timing { reveal, hold, exit, ease } · in / out: lists of animators.
 * An animator: { role, track, props (hidden state), shape, smoothness, easeHigh, randomize, reverse, delay, keys? }
 *   offset track: In 0 → 100 (shape 1) or −100 → 100 (ramp); Out −100 → 0 (or 100 → 0 with reverse / ramp).
 *   `lead` (a fraction): an In offset that reaches `lead` of the way at half the reveal (the first words, then the rest).
 *   `delay` (s) / `delayFrames`: starts that much later (the presets' 0.1 s drop, their two-frame echo).
 *   `stretch`: the drift runs this × the reveal (the presets' 1.2 ×).
 */
const T = (o) => Object.assign({ unit: 'words', reveal: 1.2, hold: 1, exit: 0.8, ease: 55, spread: 60, arabicSafe: true }, o);
const TITLES = [
  T({ id: 'glide', family: 'Slide', name: 'Glide', from: 1, hint: 'Words slide in from the right while the line glides; they leave to the left', reveal: 1, hold: 1, exit: 1, ease: 65,
    in: [{ role: 'in', track: 'offset', props: { position: [350, 0, 0], opacity: 0 } }, { role: 'inDrift', track: 'amount', props: { position: [350, 0, 0] } }],
    out: [{ role: 'out', track: 'offset', props: { position: [-350, 0, 0], opacity: 0 } }, { role: 'outDrift', track: 'amount', props: { position: [-350, 0, 0] } }] }),
  T({ id: 'rise', family: 'Slide', name: 'Rise', from: 2, hint: 'Words rise into place and lift away', reveal: 1.2, hold: 1, exit: 0.7, ease: 55,
    in: [{ role: 'in', track: 'offset', props: { position: [0, 100, 0], opacity: 0 } }, { role: 'inDrift', track: 'amount', props: { position: [0, -24, 0] } }],
    out: [{ role: 'out', track: 'offset', smoothness: 65, props: { position: [0, -100, 0], opacity: 0 } }] }),
  T({ id: 'lead', family: 'Slide', name: 'Lead In', from: 3, hint: 'The first words arrive, then the rest follow', reveal: 1.4, hold: 1, exit: 1, ease: 50,
    in: [{ role: 'in', track: 'offset', lead: 0.4, props: { position: [0, 100, 0], opacity: 0 } }],
    out: [{ role: 'out', track: 'offset', props: { position: [-300, 0, 0], opacity: 0 } }] }),
  T({ id: 'zoom', family: 'Scale', name: 'Zoom Words', from: 4, hint: 'Each word settles from big and loose to its size', reveal: 1.2, hold: 1, exit: 1, ease: 55,
    in: [{ role: 'in', track: 'offset', props: { scale: [200, 200, 100], opacity: 0, tracking: -18, blur: [12, 12] } }],
    out: [{ role: 'out', track: 'offset', props: { scale: [0, 0, 100], opacity: 0, tracking: -18 } }] }),
  T({ id: 'flip', family: 'Scale', name: 'Flip Up', from: 6, hint: 'Words flip up from a squash and fold away', reveal: 1.4, hold: 1, exit: 0.8, ease: 55,
    in: [{ role: 'in', track: 'offset', props: { position: [0, 100, 0], scale: [100, 0, 100], opacity: 0 } }],
    out: [{ role: 'out', track: 'offset', props: { position: [0, -100, 0], scale: [100, 0, 100], opacity: 0 } }] }),
  T({ id: 'lift', family: 'Letters', name: 'Lift', from: 7, unit: 'chars', arabicSafe: false, hint: 'Letters rise with a soft echo and drop away', reveal: 1.5, hold: 1, exit: 0.7, ease: 55,
    in: [{ role: 'in', track: 'offset', props: { position: [0, 150, 0], opacity: 0, tracking: -20 } }, { role: 'inDrift', track: 'offset', delayFrames: 2, props: { position: [0, -75, 0] } }],
    out: [{ role: 'out', track: 'offset', smoothness: 75, props: { position: [0, 105, 0], opacity: 0 } }] }),
  T({ id: 'wave', family: 'Letters', name: 'Wave Rise', from: 8, unit: 'chars', arabicSafe: false, hint: 'A soft ramp of letters rolls up; words sink away', reveal: 1.2, hold: 1, exit: 0.8, ease: 55,
    in: [{ role: 'in', track: 'offset', shape: 2, easeHigh: 100, props: { position: [0, 160, 0], opacity: 0, tracking: -12 } }],
    out: [{ role: 'out', track: 'offset', unit: 'words', reverse: true, props: { position: [0, 84, 0], opacity: 0 } }] }),
  T({ id: 'pop', family: 'Letters', name: 'Pop Letters', from: 9, unit: 'chars', arabicSafe: false, hint: 'Letters pop open on a ramp; they close up in a blink', reveal: 1.4, hold: 1, exit: 0.7, ease: 35,
    in: [{ role: 'in', track: 'offset', shape: 2, easeHigh: 100, props: { scale: [0, 0, 100], opacity: 0, tracking: 30 } }],
    out: [{ role: 'out', track: 'offset', smoothness: 0, props: { opacity: 0, tracking: -15 } }] }),
  T({ id: 'jitter', family: 'Letters', name: 'Jitter Drop', from: 10, unit: 'chars', arabicSafe: false, hint: 'Letters drop in, each at its own jitter, and settle', reveal: 1, hold: 1, exit: 0.7, ease: 55,
    in: [{ role: 'inDrift', track: 'amount', stretch: 1.2, delay: 0.1, wiggly: { wigglesPerSecond: 4, correlation: 50, seed: 5 }, props: { position: [0, 150, 0] } }, { role: 'in', track: 'offset', props: { scale: [0, 0, 100] } }],
    out: [{ role: 'out', track: 'offset', smoothness: 0, props: { opacity: 0, tracking: -15 } }] }),
  T({ id: 'blurslide', family: 'Blur', name: 'Blur Slide', from: 11, hint: 'Words slide out of a blur; they sink away', reveal: 1.4, hold: 1, exit: 0.8, ease: 55,
    in: [{ role: 'in', track: 'offset', props: { position: [-300, 0, 0], opacity: 0, tracking: -20, blur: [20, 20] } }],
    out: [{ role: 'out', track: 'offset', reverse: true, props: { position: [0, 100, 0], opacity: 0 } }] }),
  T({ id: 'burst', family: 'Blur', name: 'Depth Burst', from: 12, unit: 'chars', arabicSafe: false, hint: 'The line rushes in from close; letters sharpen in random order', reveal: 1.2, hold: 1, exit: 1, ease: 50,
    in: [{ role: 'inDrift', track: 'amount', props: { scale: [400, 400, 100] } }, { role: 'in', track: 'offset', shape: 2, easeHigh: 100, randomize: 1, props: { opacity: 0, blur: [25, 25] } }],
    out: [{ role: 'outDrift', track: 'amount', props: { scale: [20, 20, 100] } }, { role: 'out', track: 'offset', shape: 2, easeHigh: 100, randomize: 1, reverse: true, props: { opacity: 0, blur: [25, 25] } }] })
];

const ACCENT = '#FF360F'; // the presets' Color 02 (255, 54.53, 15)

function byId(id) { return TITLES.find((t) => t.id === id) || null; }

function hexRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const r3 = (x) => Math.round(x * 1000) / 1000;

/**
 * The host spec of every animator, keys relative to the title's start.
 * opts: { reveal, hold, exit (0 = no Out), ease, distance (%), accent (bool), accentColor (#hex), spread, arabic (bool), fd }
 * → { animators: [{ name, role, spec }], timing: { reveal, hold, exit, end }, unit, switchedToWords }
 */
function build(title, opts = {}) {
  const reveal = Math.max(0.05, opts.reveal === undefined ? title.reveal : Number(opts.reveal));
  const hold = Math.max(0, opts.hold === undefined ? title.hold : Number(opts.hold));
  const exit = Math.max(0, opts.exit === undefined ? title.exit : Number(opts.exit));
  const ease = opts.ease === undefined ? title.ease : Number(opts.ease);
  const dist = (opts.distance === undefined ? 100 : Number(opts.distance)) / 100;
  const fd = opts.fd || 1 / 30;
  const inf = r3(influenceFor(ease));
  const switched = !!(opts.arabic && !title.arabicSafe);
  const unitOf = (a) => (switched ? 3 : UNIT[a.unit || title.unit]);
  const t0Out = reveal + hold;
  const end = t0Out + exit;
  const k = (t, v, inI = inf, outI = inf) => ({ t: r3(t), v, inInfl: inI, outInfl: outI });

  function propsOf(a) {
    const out = [];
    const P = a.props;
    if (P.position) out.push({ matchName: 'ADBE Text Position 3D', value: P.position.map((c) => r3(c * dist)) });
    if (P.scale) out.push({ matchName: 'ADBE Text Scale 3D', value: P.scale.slice() });
    if (P.opacity !== undefined) out.push({ matchName: 'ADBE Text Opacity', value: P.opacity });
    if (P.blur) out.push({ matchName: 'ADBE Text Blur', value: P.blur.slice() });
    if (P.tracking !== undefined) out.push({ matchName: 'ADBE Text Tracking Amount', value: r3(P.tracking * dist) });
    if (P.fill) out.push({ matchName: 'ADBE Text Fill Color', value: P.fill.slice() });
    return out;
  }

  function one(a, kind) {
    const isIn = kind === 'in';
    const delay = (a.delay || 0) + (a.delayFrames || 0) * fd;
    const t0 = isIn ? delay : t0Out + delay;
    const len = (isIn ? reveal : exit) * (a.stretch || 1);
    const shape = a.shape || 1;
    const adv = { units: 1, basedOn: unitOf(a), mode: 1, amount: 100, shape, smoothness: a.smoothness === undefined ? 100 : a.smoothness, easeHigh: a.easeHigh || 0, easeLow: 0, randomize: a.randomize || 0 };
    let track;
    if (a.track === 'amount') {
      track = { on: 'advanced', matchName: 'ADBE Text Selector Max Amount', list: isIn ? [k(t0, 100), k(t0 + len, 0)] : [k(t0, 0), k(t0 + len, 100)] };
    } else if (isIn) {
      const from = shape === 1 ? 0 : -100;
      track = { on: 'selector', matchName: 'ADBE Text Percent Offset', list: a.lead
        ? [k(t0, from), k(t0 + len / 2, r3(from + (100 - from) * a.lead)), k(t0 + len, 100)]
        : [k(t0, from), k(t0 + len, 100)] };
    } else {
      // Out: the hidden state comes in. Square: −100 → 0 (from the first unit); `reverse`: 100 → 0 (from the last).
      // A ramp-up Out runs 100 → −100 (the presets' Out 02).
      const pair = shape === 1 ? (a.reverse ? [100, 0] : [-100, 0]) : [100, -100];
      track = { on: 'selector', matchName: 'ADBE Text Percent Offset', list: [k(t0, pair[0]), k(t0 + len, pair[1])] };
    }
    const offsetAtRest = a.track === 'amount' ? 0 : track.list[0].v;
    return {
      name: NAMES[a.role], role: a.role, kind,
      spec: {
        selector: { start: 0, end: 100, offset: offsetAtRest, advanced: adv },
        props: propsOf(a),
        wiggly: a.wiggly ? { mode: 3, minAmount: -100, maxAmount: 100, wigglesPerSecond: a.wiggly.wigglesPerSecond, correlation: a.wiggly.correlation, lockDimensions: 0, seed: a.wiggly.seed } : null,
        keys: track
      }
    };
  }

  const animators = title.in.map((a) => one(a, 'in'));
  if (exit > 0) title.out.forEach((a) => animators.push(one(a, 'out')));
  if (opts.accent) {
    const spread = Math.max(-100, Math.min(100, opts.spread === undefined ? title.spread : Number(opts.spread)));
    const rgb = hexRgb(opts.accentColor) || hexRgb(ACCENT);
    const tIn = Math.min(reveal * 1.1, t0Out);
    const list = [k(0, -100), k(tIn, spread)];
    if (exit > 0) list.push(k(t0Out, spread), k(end, 100));
    animators.push({ name: NAMES.accent, role: 'accent', kind: 'accent',
      spec: { selector: { start: 0, end: 100, offset: -100, advanced: { units: 1, basedOn: switched ? 3 : UNIT[title.unit], mode: 1, amount: 100, shape: 2, smoothness: 100, easeHigh: 100, easeLow: 0, randomize: 0 } },
        props: [{ matchName: 'ADBE Text Fill Color', value: [r3(rgb[0]), r3(rgb[1]), r3(rgb[2]), 1] }], wiggly: null,
        keys: { on: 'selector', matchName: 'ADBE Text Percent Offset', list } } });
  }
  return { animators, timing: { reveal, hold, exit, end: r3(end), ease, influence: inf }, unit: switched ? 'words' : title.unit, switchedToWords: switched };
}

/* ---------------- the same maths for previews and tests ---------------- */
const sim = require('./preview');

/** A key track's value at time t (speed-0 bezier keys, like After Effects with these influences). */
function trackAt(list, t) {
  if (t <= list[0].t) return list[0].v;
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i];
    if (t <= b.t) return b.t === a.t ? b.v : a.v + (b.v - a.v) * sim.bezierEase((t - a.t) / (b.t - a.t), a.outInfl, b.inInfl);
  }
  return list[list.length - 1].v;
}

/* a frozen-in-time stand-in for the Wiggly Selector (After Effects' noise is its own): a per-unit −1…1 that moves */
function wig(i, t, w) {
  const f = w.wigglesPerSecond || 0;
  const v = Math.sin((i + 1) * 127.1 + (w.seed || 0) * 17 + Math.floor(t * f * 2) * 0.73) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
}

/**
 * Every unit's look at time t: [{ text, space, dx, dy, sx, sy, op, blur, track, accent }].
 * Position, blur and tracking add up over animators; scale and opacity multiply (After Effects' animators stack).
 */
function frameAt(built, text, t) {
  const first = built.animators[0];
  const basedOn = first ? first.spec.selector.advanced.basedOn : 3;
  const all = sim.units(text, basedOn);
  const counted = all.filter((u) => u.kind !== 'space');
  const n = Math.max(1, counted.length);
  const looks = all.map((u) => ({ text: u.t, space: u.kind === 'space', dx: 0, dy: 0, sx: 1, sy: 1, op: 1, blur: 0, track: 0, accent: 0 }));
  for (const A of built.animators) {
    const adv = A.spec.selector.advanced;
    const tr = A.spec.keys;
    const v = trackAt(tr.list, t);
    const offset = tr.on === 'selector' ? v : A.spec.selector.offset;
    const amountK = tr.on === 'advanced' ? v / 100 : 1;
    const ord = adv.randomize ? orderOf(n) : null;
    // a different unit split for this animator (e.g. an Out by words after an In by letters): map by position
    const own = adv.basedOn === basedOn ? null : sim.units(text, adv.basedOn).filter((u) => u.kind !== 'space');
    let k = 0;
    looks.forEach((L, li) => {
      if (L.space) return;
      let a;
      if (own) {
        const frac = (k + 0.5) / n;
        const j = Math.min(own.length - 1, Math.floor(frac * own.length));
        a = sim.amountAt(adv, j, own.length, offset, null);
      } else a = sim.amountAt(adv, k, n, offset, ord);
      a *= amountK;
      if (A.spec.wiggly) a *= wig(k, t, A.spec.wiggly);
      k++;
      for (const p of A.spec.props) {
        const val = p.value;
        if (p.matchName === 'ADBE Text Position 3D') { L.dx += val[0] * a; L.dy += val[1] * a; }
        else if (p.matchName === 'ADBE Text Scale 3D') { L.sx *= 1 + (val[0] / 100 - 1) * Math.abs(a); L.sy *= 1 + (val[1] / 100 - 1) * Math.abs(a); }
        else if (p.matchName === 'ADBE Text Opacity') L.op *= 1 + (val / 100 - 1) * Math.min(1, Math.abs(a));
        else if (p.matchName === 'ADBE Text Blur') L.blur += Math.max(val[0], val[1]) * Math.abs(a);
        else if (p.matchName === 'ADBE Text Tracking Amount') L.track += val * a;
        else if (p.matchName === 'ADBE Text Fill Color') L.accent = Math.max(L.accent, Math.min(1, Math.abs(a)));
      }
      looks[li] = L;
    });
  }
  return looks;
}

function orderOf(n, seed = 7) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

module.exports = { TITLES, NAMES, ALL_NAMES, ACCENT, EASE_FIT, influenceFor, powerEase, byId, build, frameAt, trackAt, hexRgb };
