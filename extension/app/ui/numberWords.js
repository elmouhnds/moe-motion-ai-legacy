'use strict';
/**
 * The value in small words (v1.37, docs/features/PAGE_TOUCHES.md — the owner approved them from a live preview): under every
 * number of a page, what it means for THIS number: frames for a time, "gritty" for octaves, "frosted" for a frost.
 * Used by ccControls.slider for every slider that does not bring its own words (`fine`). Pure, except the comp's frame rate,
 * which the shell sets when After Effects is read (`setRate`): a time is counted in the frames of the comp you have open.
 */
let FPS = 25;
const setRate = (v) => { const n = Number(v); if (n > 0 && n < 1000) FPS = n; };
const rate = () => FPS;

const I = Infinity, of = (list) => (v) => list.find(([m]) => v <= m)[1];
const frames = (v) => `${Math.round(v * FPS)} f`, each = (v) => (v > 0 ? `every ${Math.max(1, Math.round(FPS / v))} f` : 'still');
const ARROWS = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'], arrow = (deg) => ARROWS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
const alive = of([[0, 'still'], [25, 'calm'], [60, 'alive'], [I, 'strong']]);

/** One line per number: ccControls' own key → its words. */
const WORDS = {
  // Motion: Wiggle · Trim Paths · Delay
  'wf-freq': of([[0.8, 'slow'], [3, 'calm'], [8, 'busy'], [I, 'shaky']]), 'wf-rough': of([[0.04, 'smooth'], [0.44, 'a little grain'], [0.74, 'alive'], [I, 'rough']]), 'wf-amp': (v) => (v > 0 ? `± ${Math.round(v)}` : 'still'),
  'wf-zangle': arrow, 'wf-lightRate': each, 'wf-dark': (v) => (v <= 0 ? 'off' : v >= 100 ? 'no change' : ''),
  'mb-t-lag': of([[15, 'short tail'], [50, 'tail'], [I, 'long tail']]), 'mb-t-length': () => 'of the path', 'mb-t-turns': (v) => `${v}× round`,
  'mb-d-frames': (v) => `${(v / FPS).toFixed(2)} s`, 'mb-d-stiffness': of([[60, 'loose'], [220, 'springy'], [I, 'tight']]), 'mb-d-damping': of([[6, 'bouncy'], [16, 'settles'], [I, 'no bounce']]), 'mb-d-strength': of([[40, 'light'], [80, 'follows'], [I, 'heavy']]),
  // Text and Numbers
  'tt-spread': of([[-60, 'start'], [-10, 'before the middle'], [10, 'middle'], [60, 'past the middle'], [I, 'whole text']]),
  'tw-rhythm': of([[10, 'machine'], [55, 'a person'], [I, 'thinking']]), 'tw-blink': (v) => (v > 0 ? each(v) : 'solid'),
  'cn-dec': (v) => (1).toFixed(Math.min(6, Math.max(0, Math.round(v)))), 'cn-pad': (v) => (v ? String(7).padStart(Math.min(12, Math.round(v)), '0') : ''),
  // Backgrounds
  'bgx-amount': alive, 'bgx-colourAmount': alive, 'bgx-angle': arrow, 'bgx-spread': of([[60, 'tight'], [130, 'even'], [I, 'wide']]), 'bgx-grain': of([[0, ''], [4, 'film'], [12, 'grainy'], [I, 'heavy']]),
  // Looks and Styles
  'lk-refractionAmount': of([[0, 'flat'], [30, 'a hint'], [70, 'bends'], [100, 'strong'], [I, 'extreme']]), 'lk-bevelAmount': of([[8, 'thin edge'], [24, 'soft edge'], [I, 'thick edge']]),
  'lk-frostAmount': of([[0, 'clear'], [10, 'misty'], [25, 'frosted'], [I, 'milky']]), 'lk-dispersionAmount': of([[0, 'none'], [12, 'a hint'], [35, 'rainbow edge'], [I, 'strong']]),
  'lk-distance': of([[6, 'on the page'], [24, 'lifted'], [60, 'floating'], [I, 'far']]), 'lk-softness': of([[15, 'crisp'], [80, 'soft'], [I, 'very soft']]),
  'lk-direction': (v) => arrow(v - 90), // the shadow's Direction counts from the top, clockwise
  'st-amount': (v) => (v < 0.8 ? 'tight' : v <= 1.2 ? 'its own size' : 'big and soft')
};
const none = () => '';
/** The words of one slider: its own, frames for any time, else nothing (the ruler alone). */
const wordsOf = (key, unit) => WORDS[key] || (unit === 's' ? frames : none);

module.exports = { WORDS, wordsOf, setRate, rate, frames };
