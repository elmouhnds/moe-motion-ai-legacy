'use strict';
/**
 * MOE artwork: the logo mark and the empty states. Pure SVG strings, drawn with theme tokens (var(--accent), var(--text-2)…)
 * so they follow dark / midnight / light and every accent colour.
 */

const A = 'var(--accent)';
const T2 = 'var(--text-2)';
const T3 = 'var(--text-3)';
const LN = 'var(--line-strong)';
const SOFT = 'var(--accent-soft)';

/** Logo mark: rounded tile, accent gradient, motion "M" with a keyframe diamond. */
/* The MOE mark from moemotion.com (owner identity, v1.1): one folded stroke making an "M", violet on black. */
const MARK_PATH = 'M155.45,159.3c-2.13,0-4.24-.75-5.92-2.22l-77.04-67.24L15.75,154.2c-2.61,2.96-6.84,3.88-10.44,2.26-3.6-1.62-5.72-5.39-5.24-9.31L14.07,33.59c.41-3.31,2.61-6.12,5.72-7.3,3.11-1.19,6.62-.56,9.13,1.63l41.91,36.58L125,3.05c2.3-2.6,5.88-3.66,9.22-2.7,3.34.95,5.83,3.74,6.4,7.17l23.7,141.3c.63,3.75-1.17,7.49-4.49,9.34-1.37.77-2.88,1.14-4.39,1.14ZM84.4,76.33l58.02,50.64-16.41-97.84-41.61,47.2ZM29.86,52.62l-8.37,67.84,37.44-42.47-29.07-25.37Z';
function logo(size = 28) {
  return `<svg class="moe-logo" width="${size}" height="${size}" viewBox="-4 -6.5 172.45 172.3" aria-hidden="true"><path d="${MARK_PATH}" style="fill:var(--accent)"/></svg>`;
}

const wrap = (w, h, body, cls = '') => `<svg class="moe-art ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${body}</svg>`;

/* ---------- empty states ---------- */
const EMPTY = {
  box: () => wrap(120, 72, `<path d="M30 28l30-14 30 14-30 14z" fill="${SOFT}" stroke="${A}" stroke-width="1.6"/><path d="M30 28v24l30 14 30-14V28M60 42v24" fill="none" stroke="${T3}" stroke-width="1.6"/>`, 'empty-art'),
  star: () => wrap(120, 72, `<path d="M60 10l7.6 15.4 17 2.5-12.3 12 2.9 16.9L60 48.8l-15.2 8 2.9-16.9-12.3-12 17-2.5z" fill="${SOFT}" stroke="${A}" stroke-width="2" stroke-linejoin="round"/><path d="M28 64h64" stroke="${LN}" stroke-dasharray="3 4"/>`, 'empty-art'),
  clock: () => wrap(120, 72, `<circle cx="60" cy="36" r="24" fill="${SOFT}" stroke="${A}" stroke-width="2"/><path d="M60 22v14l9 6" stroke="${T2}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`, 'empty-art'),
  comp: () => wrap(120, 72, `<rect x="24" y="14" width="72" height="44" rx="6" fill="none" stroke="${T3}" stroke-width="1.6" stroke-dasharray="4 4"/><path d="M54 30l14 6-14 6z" fill="${A}"/>`, 'empty-art'),
  search: () => wrap(120, 72, `<circle cx="54" cy="32" r="16" fill="${SOFT}" stroke="${A}" stroke-width="2"/><path d="M66 44l14 14" stroke="${T2}" stroke-width="4" stroke-linecap="round"/>`, 'empty-art')
};

function empty(kind) { return (EMPTY[kind] || EMPTY.box)(); }

module.exports = { MARK_PATH, logo, empty, EMPTY };
