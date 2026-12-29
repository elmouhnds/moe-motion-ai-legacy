'use strict';
/**
 * Entry's pictures (v1.35): each one says what its button does, from the same maths the tool writes with
 * (animatePlan.rankOf / startOffsets / influenceOf). Strings only, so the shell can morph them in place.
 */
const { h } = require('./dom');
const PLAN = require('../../features/quick/animatePlan');
const { PAD_BOXES } = require('./ccControls');

const S = (w, hh, body, cls) => h('span', { class: `en-svg ${cls || ''}`, 'aria-hidden': 'true', html: `<svg viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" xmlns="http://www.w3.org/2000/svg">${body}</svg>` });
const box = (x, y, s, rot) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s > 8 ? 2.6 : 2}" fill="currentColor"${rot ? ` transform="rotate(${rot} ${x + s / 2} ${y + s / 2})"` : ''}/>`;
const ring = (x, s, o) => `<rect x="${x}" y="${x}" width="${s}" height="${s}" rx="3" fill="none" stroke="currentColor" stroke-width="1.4" opacity="${o}"/>`;
const line = (d, o, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const mover = (q) => `<g class="m">${q}</g>`; // the part that acts out the move under the mouse (styles.css en-i-*)
const MOVE = {
  slide: () => mover(box(1.5, 7, 11)) + line('M16 8v9', 0.6) + line('M19.7 9v7', 0.36) + line('M23.4 10v5', 0.18),
  rise: () => mover(box(7, 1.5, 11)) + line('M8 16h9', 0.6) + line('M9 19.7h7', 0.36) + line('M10 23.4h5', 0.18),
  fade: () => mover([0.14, 0.3, 0.55, 0.8, 1].map((o, i) => `<rect x="${(4 + i * 3.6).toFixed(1)}" y="4.5" width="2.4" height="16" rx="1.2" fill="currentColor" opacity="${o}"/>`).join('')),
  pop: () => ring(2.7, 19.6, 0.24) + ring(6.2, 12.6, 0.5) + mover(box(9.5, 9.5, 6)),
  zoom: () => line('M3 8.5V5a2 2 0 0 1 2-2h3.5M16.5 3H20a2 2 0 0 1 2 2v3.5M22 16.5V20a2 2 0 0 1-2 2h-3.5M8.5 22H5a2 2 0 0 1-2-2v-3.5', 0.45, 1.5) + mover(box(8, 8, 9)),
  spin: () => line('M21.7 16.6a10 10 0 1 1 .4-7', 0.45, 1.5) + line('M22.8 5.2V10H18', 0.45, 1.5) + mover(box(8, 8, 9, 14))
};
const movePic = (id) => S(25, 25, MOVE[id](), `ic ic-${id}`);

/** Six layers: the biggest, brightest dot moves first. */
function orderPic(order, seed) {
  const rank = PLAN.rankOf(6, order, PAD_BOXES, seed || 1);
  return S(40, 24, PAD_BOXES.map((b, i) => `<circle cx="${8 + (i % 3) * 12}" cy="${6 + Math.floor(i / 3) * 12}" r="${(4.6 - rank[i] * 0.66).toFixed(2)}" fill="currentColor" opacity="${(1 - rank[i] * 0.13).toFixed(2)}"/>`).join(''), 'pic-order');
}
/** Five starts on a line, as keyframes. */
function spreadPic(spread) {
  const at = PLAN.startOffsets([0, 1, 2, 3, 4], { stagger: 1, spread });
  return S(64, 24, line('M4 12H60', 0.22, 1.4) + at.map((t) => `<path d="M${(7 + t * 12.5).toFixed(1)} 7.2l4.8 4.8-4.8 4.8-4.8-4.8z" fill="currentColor"/>`).join(''), 'pic-spread');
}
/** A feel: its curve between two keyframes. e = { out, in } in %, null = linear. */
function feelPic(e) {
  const x1 = e ? e.out / 100 : 0.33, x2 = e ? 1 - e.in / 100 : 0.67, y1 = e ? 0 : 0.33, y2 = e ? 1 : 0.67;
  const PX = (v) => (6 + v * 44).toFixed(1), PY = (v) => (26 - v * 20).toFixed(1), k = (x, y) => `<path d="M${x} ${(y - 3.2).toFixed(1)}l3.2 3.2-3.2 3.2-3.2-3.2z" fill="currentColor"/>`;
  return S(56, 32, `<path d="M${PX(0)} ${PY(0)}C${PX(x1)} ${PY(y1)} ${PX(x2)} ${PY(y2)} ${PX(1)} ${PY(1)}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>${k(6, 26)}${k(50, 6)}`, 'pic-feel');
}
/** A ready take as a strobe of its real keys: one dot every equal slice of time, so the spacing IS the ease. */
function strobe(args) {
  const keys = PLAN.animate(Object.assign({}, args, { kind: 'scale', away: 0, dir: 'in' }), { scale: [100, 100] }).keys;
  return S(84, 14, Array.from({ length: 9 }, (_, i) => { const p = PLAN.valueAt(keys, (i / 8) * args.duration)[0] / 100; return `<circle cx="${(6 + p * 66).toFixed(1)}" cy="7" r="${i === 8 ? 4.4 : 3}" fill="currentColor" opacity="${i === 8 ? 1 : (0.14 + i * 0.05).toFixed(2)}"/>`; }).join(''), 'pic-strobe');
}
module.exports = { movePic, orderPic, spreadPic, feelPic, strobe };
