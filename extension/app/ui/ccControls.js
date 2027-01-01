'use strict';
/**
 * Control's controls in more than one shape (v1.5 — the owner: "the buttons in the Control style should not only be
 * tall; give them more than one shape, each made for its button and its job").
 *
 * The shape follows what the number or choice IS:
 *   tall      the hero amount of a page (Duration) — Control's liquid square (layoutControl.sliderSquare)
 *   slider    every other number — the number big, under it a line whose handle is a keyframe (v1.24.6)
 *   dpad      a direction (where a slide comes from) — four arrows around the move
 *   switch    on / off that rides on a move (+ Fade, Overshoot) — a labelled pill switch
 *   curves    an ease — each chip draws ITS curve (zoom/math EASES → bezier), so you pick the shape, not a word
 *   patterns  a cascade order — each chip draws the order the tool will use (animatePlan.rankOf on a small grid)
 *   spreads   the cascade's gaps — each chip draws the starts animatePlan.startOffsets gives
 * Every number goes through scrub.js (drag, click sets the level, double-click resets, Shift / Ctrl, ↑ ↓, wheel while
 * focused, Esc cancels) — the Smart controls rule. Nothing here calls the host; a commit is the caller's.
 */
const { h, icon } = require('./dom');
const PLAN = require('../../features/quick/animatePlan');
const { EASES } = require('../../features/zoom/math');

const SVGNS = 'http://www.w3.org/2000/svg';
const numWidth = (v) => Math.round(String(v).split('').reduce((w, ch) => w + (/[0-9]/.test(ch) ? 0.62 : 0.32), 0.12) * 100) / 100;
/** An inline SVG (strings only — morph-safe). */
const svg = (w, hgt, body, cls) => h('span', { class: `ccx-svg ${cls || ''}`, 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" xmlns="${SVGNS}">${body}</svg>` });

function number(key, o) {
  return h('input', { class: 'ccx-val', 'data-fk': `ccx-v-${key}`, type: 'text', inputmode: 'decimal', value: String(o.value), style: { width: `${numWidth(o.value)}em` }, 'aria-label': `${o.label}${o.unit ? ` (${o.unit})` : ''}`, disabled: !!o.disabled });
}

/**
 * Where a value sits on its line: the everyday value (the default) lands near the middle of the travel, as on a mixer,
 * instead of being stuck at its start. A range through zero stays even. Used by the drag, the click and the drawing.
 */
function curveOf(min, max, reset) {
  const d = (reset - min) / (max - min);
  if (min < 0 && max > 0) return 1;
  if (d > 0) return d < 0.4 ? Math.min(4, Math.log(d) / Math.log(0.42)) : 1;
  return max - min >= 100 ? 1.8 : 1;
}

/** That place as a CSS percentage. */
const placeOf = (v, min, max, reset) => `${Math.round(Math.pow(Math.max(0, Math.min(1, (v - min) / (max - min))), 1 / curveOf(min, max, reset)) * 1000) / 10}%`;

/**
 * The slider (the owner chose it: docs/features/KEYFRAME_SLIDER.md): the number is the big thing, under it a thin line, and
 * its handle is a keyframe. Every number of the panel's pages is this one control. o: { label, unit, value, min, max, step,
 * reset, note (a small word beside the name), title, disabled (why), disabledShort, commit }.
 * v1.35 `fine: (v) => 'small words'` (Entry; v1.37 every page, its words in numberWords.js): the same line and key with a ruler that rises around
 * the key, a dot at `reset` (the value made for this move), the value in small words (frames), and while you drag a ghost of the
 * key where you started with how far you went.
 */
function slider(key, o0) {
  // v1.37: every number of a page has its small words (numberWords.js); Entry brings its own
  const o = o0.fine ? o0 : Object.assign({}, o0, { fine: o0.disabled ? () => '' : require('./numberWords').wordsOf(key, o0.unit) });
  const curve = curveOf(o.min, o.max, o.reset), two = o.min < 0 && o.max > 0, at = (v) => placeOf(v, o.min, o.max, o.reset);
  const own = (v) => o.reset !== undefined && Math.abs(Number(v) - o.reset) > 1e-9; // not at its default: the number says so
  const input = number(key, o), note = o.disabled ? o.disabledShort : o.note, tip = [o.title || o.label];
  tip.push(`Drag left / right${o.reset !== undefined ? ` · double-click: ${o.reset}${o.unit ? ` ${o.unit}` : ''}` : ''} · Shift: bigger steps · Ctrl: fine · click the number to type`);
  const fine = !!o.fine, dec = (String(o.step).split('.')[1] || '').length, mark = (cls) => h('i', { class: cls });
  const box = h('div', { class: `ky ${fine ? 'fine' : ''} ${two ? 'two' : ''} ${own(o.value) ? 'own' : ''} ${o.disabled ? 'off' : ''}`, 'data-key': `ccx-n-${key}`, style: Object.assign({ '--p': at(o.value), '--z': at(0) }, fine ? { '--g': at(o.value), '--d': at(o.reset) } : {}), title: o.disabled || tip.join('\n') },
    h('span', { class: 'ky-n' }, o.label, note ? h('i', {}, ` ${note}`) : null),
    h('span', { class: 'ky-v' }, input, o.unit ? h('span', { class: 'ky-u', 'aria-hidden': 'true' }, o.unit) : null),
    h('span', { class: 'ky-r', 'data-groove': '1', 'aria-hidden': 'true' }, fine ? [mark('ky-q'), mark('ky-w'), mark('ky-d'), mark('ky-g')] : null, mark('ky-t'), mark('ky-f'), mark('ky-k')),
    fine ? h('span', { class: 'ky-e', 'aria-hidden': 'true' }, o.fine(o.value)) : null);
  const put = (v) => o.commit(Math.max(o.min, Math.min(o.max, v)));
  require('./scrub').attach(input, { axis: 'x', curve, surface: o.disabled ? null : box, reset: o.reset, min: o.min, max: o.max, step: o.step, fill: box, commit: (v) => o.commit(v),
    live: (v) => { if (o.live) o.live(v); input.style.width = `${numWidth(v)}em`; const b = input.closest('.ky'); if (!b) return; b.classList[own(v) ? 'add' : 'remove']('own');
      const q = fine && b.querySelector('.ky-e'); if (q) { const d = v - o.value, moved = Math.abs(d) > 1e-9; b.classList[moved ? 'add' : 'remove']('moved'); q.textContent = moved ? `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(dec)}` : o.fine(v); } } });
  input.addEventListener('change', (e) => { const v = Number(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) put(v); });
  return box;
}

/** Four arrows around the move: where it comes from. items: [[id, label, icon, arrow]] with arrow up / down / left / right. */
function dpad(key, label, items, cur, onPick, centre) {
  const at = (pos) => { const it = items.find((x) => x[3] === pos); return it ? h('button', { class: `ccx-pad-b p-${pos}`, role: 'radio', 'aria-checked': String(it[0] === cur), 'data-key': `ccx-pad-${key}-${it[0]}`, title: `From the ${it[1].toLowerCase()}`, 'aria-label': `From the ${it[1].toLowerCase()}`, onclick: () => onPick(it[0]) }, icon('chev', 'sm')) : null; };
  return h('div', { class: 'cc-sq ccx-pad', role: 'radiogroup', 'aria-label': label, 'data-key': `ccx-pad-${key}` },
    at('up'), at('left'), h('span', { class: 'ccx-pad-c', 'aria-hidden': 'true' }, centre || null), at('right'), at('down'),
    h('span', { class: 'ccx-pad-l' }, label, h('b', {}, ` ${(items.find((x) => x[0] === cur) || items[0])[1]}`)));
}

/** A labelled on / off pill. */
function toggle(key, label, on, onTap, title, disabled) {
  return h('button', { class: `ccx-switch ${on && !disabled ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !disabled), 'data-key': `ccx-sw-${key}`, disabled: !!disabled, title: disabled || title, onclick: onTap },
    h('span', { class: 'ccx-switch-t', 'aria-hidden': 'true' }, h('i', {})), h('span', {}, label));
}

/** A row of chips that each draw what they mean. items: [[id, label, svgEl]] */
function drawnChips(key, label, items, cur, onPick, o = {}) {
  return h('div', { class: `ccx-row ${label ? '' : 'bare'}`, 'data-key': `ccx-row-${key}` },
    label ? h('span', { class: 'ccx-k' }, label) : null,
    h('div', { class: 'ccx-chips', role: 'radiogroup', 'aria-label': label || key }, items.map(([id, name, pic]) => h('button', {
      class: 'ccx-chip', role: 'radio', 'aria-checked': String(id === cur), 'data-key': `ccx-${key}-${id}`, title: name, disabled: !!o.disabled, onclick: () => onPick(id)
    }, pic, h('span', {}, name)))), o.extra || null);
}

/** The curve an ease writes (influence out of the first key, in of the last), drawn — `linear` is the straight line. */
function curvePic(name) {
  const e = EASES[name];
  const x1 = e ? e.out / 100 : 0.33, x2 = e ? 1 - e.in / 100 : 0.67, y1 = e ? 0 : 0.33, y2 = e ? 1 : 0.67;
  const W = 28, H = 16, P = 2, X = (v) => (P + v * (W - 2 * P)).toFixed(1), Y = (v) => (H - P - v * (H - 2 * P)).toFixed(1);
  return svg(W, H, `<path d="M${X(0)} ${Y(0)} C ${X(x1)} ${Y(y1)}, ${X(x2)} ${Y(y2)}, ${X(1)} ${Y(1)}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>`, 'ccx-curve');
}

/** The order the tool uses, drawn on a 3 × 2 grid: the brightest moves first. */
const PAD_BOXES = [0, 1, 2, 3, 4, 5].map((i) => { const c = i % 3, r = Math.floor(i / 3); return [c * 10, r * 10, c * 10 + 6, r * 10 + 6]; });
function orderPic(order, seed) {
  const rank = PLAN.rankOf(6, order, PAD_BOXES, seed || 1);
  return svg(28, 16, PAD_BOXES.map((b, i) => `<rect x="${b[0] + 2}" y="${b[1] + 2}" width="6" height="6" rx="1.5" fill="currentColor" opacity="${(1 - rank[i] / 6.5).toFixed(2)}"/>`).join(''), 'ccx-order');
}

/** The cascade's starts, drawn: one tick per layer where it starts (animatePlan.startOffsets). */
function spreadPic(spread) {
  const st = PLAN.startOffsets([0, 1, 2, 3, 4], { stagger: 1, spread });
  return svg(28, 16, st.map((t, i) => `<rect x="${(2 + t * 5.5).toFixed(1)}" y="${2 + i * 2.6}" width="6" height="2" rx="1" fill="currentColor"/>`).join(''), 'ccx-spread');
}

/** An open number (no range): drag sideways on it, or type — for values like From / To that have no natural end. */
function field(key, o) {
  const input = h('input', { class: 'ccx-fval', 'data-fk': `ccx-f-${key}`, type: 'text', inputmode: 'decimal', value: String(o.value), 'aria-label': o.label });
  const box = h('label', { class: 'cc-sq ccx-field', 'data-key': `ccx-f-${key}`, title: o.title || `${o.label}: drag sideways or type` }, h('span', { class: 'ccx-name' }, o.label), input);
  require('./scrub').attach(input, { step: o.step || 1, min: o.min, max: o.max, live: () => {}, commit: (v) => o.commit(v) });
  input.addEventListener('change', (e) => { const v = Number(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) o.commit(Math.max(o.min === undefined ? -Infinity : o.min, Math.min(o.max === undefined ? Infinity : o.max, v))); });
  return box;
}
/** A short text (prefix / suffix). */
function text(key, o) {
  const input = h('input', { class: 'ccx-tval', 'data-fk': `ccx-t-${key}`, type: 'text', value: String(o.value || ''), maxlength: String(o.max || 12), placeholder: o.placeholder || '', 'aria-label': o.label });
  input.addEventListener('change', (e) => o.commit(String(e.target.value).slice(0, o.max || 12)));
  return h('label', { class: 'cc-sq ccx-field ccx-text', 'data-key': `ccx-t-${key}`, title: o.title || o.label }, h('span', { class: 'ccx-name' }, o.label), input);
}
/** A chip picture that is a sample of the real output (a word, not a drawing). */
const samplePic = (txt, cls) => h('span', { class: `ccx-sample ${cls || ''}`, 'aria-hidden': 'true', dir: 'auto' }, txt);

/**
 * v1.8 (the owner: "buttons designed with deep study — size, shape, room, no big gaps"): a STRIP is one control made of
 * equal cells with hairline dividers (no gaps), each cell a picture + a word; the picked cell is tinted with an accent
 * underline. o.attrs(id, name): more attributes / handlers for a cell (Entry's try-on). o.iconOnly: pictures only (the name is the cell's title and the module header says the picked one).
 */
function strip(key, items, cur, onPick, o = {}) {
  return h('div', { class: `ccx-strip ${o.iconOnly ? 'icons' : ''} ${o.cls || ''}`, role: 'radiogroup', 'aria-label': o.label || key, 'data-key': `ccx-strip-${key}`, style: { '--n': String(items.length) } },
    items.map(([id, name, pic]) => h('button', Object.assign({ class: 'ccx-cell', role: 'radio', 'aria-checked': String(id === cur), 'aria-label': name, title: o.titleOf ? o.titleOf(id, name) : name, 'data-key': `ccx-${key}-${id}`, disabled: !!o.disabled, onclick: () => onPick(id) }, o.attrs ? o.attrs(id, name) : null),
      pic || null, o.iconOnly ? null : h('span', { class: 'ccx-cell-t' }, name))));
}
/** v1.8: a module — one card: a header (its name, and on the right a value or a small control) and tight rows. */
function card(id, title, right, kids, cls) {
  return h('section', { class: `ccx-mod ${cls || ''}`, 'aria-label': title, 'data-key': `ccx-mod-${id}` },
    h('header', { class: 'ccx-mod-h' }, h('span', { class: 'ccx-mod-t' }, title), right ? h('span', { class: 'ccx-mod-r' }, right) : null),
    h('div', { class: 'ccx-mod-b' }, kids));
}

module.exports = { strip, card, slider, curveOf, placeOf, dpad, toggle, drawnChips, curvePic, orderPic, spreadPic, field, text, samplePic, PAD_BOXES };
