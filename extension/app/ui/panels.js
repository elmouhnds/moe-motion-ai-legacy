'use strict';
/**
 * MOE Panels edition (docs/features/PANELS_EDITION.md — the owner, 2026-12-06): the same tools, cut into small panels a
 * user docks only when the work needs them. Each panel is one job; the full MOE Motion AI panel stays optional.
 *
 *   Motion  — the Motion Kit panel as it is (ease, anchor, align, keys, stagger, loop): mode 'kit'
 *   Animate — Animate In / Out + Text + Expressions (tabs Layer · Text · Expressions)
 *   MoGraph — Layout & Grid: Cloner, Effectors, Fields, Trails, Tracer, Bake
 *   Design  — Templates, Product UI, Shapes & Icons, Backgrounds, Brand, Guides & Deliver
 *   Look    — Looks & Glass (styles, reveals), Zoom & Focus, Compositing (key & colour)
 *   Quick   — the pie and its search, over After Effects: mode 'quick'
 * Pages are the full panel's own pages (no second copy of any tool). A page a panel does not own (Settings, a
 * result's "open") is shown as a temporary tab with a way back.
 */
const PANELS = {
  animate: { label: 'Animate', pages: [['animate', 'Layer'], ['text', 'Text'], ['expressions', 'Expressions']] },
  mograph: { label: 'MoGraph', pages: [['layout', 'MoGraph']] },
  design: { label: 'Design', pages: [['templates', 'Templates'], ['productui', 'Product UI'], ['shapes', 'Shapes'], ['backgrounds', 'Backgrounds'], ['brand', 'Brand'], ['deliver', 'Guides & Deliver']] },
  look: { label: 'Look', pages: [['looks', 'Looks'], ['zoom', 'Zoom'], ['compositing', 'Key & Colour']] }
};

/** The page a panel opens on: Animate follows the selection (text selected → Text), the others their first page. */
function startPage(id, ctx) {
  const P = PANELS[id];
  if (!P) return null;
  if (id === 'animate') {
    const layers = (ctx && ctx.layers) || [];
    if (layers.length && layers.every((l) => l.type === 'text')) return 'text';
  }
  return P.pages[0][0];
}

const owns = (id, view) => !!(PANELS[id] && PANELS[id].pages.some(([p]) => p === view));

module.exports = { PANELS, startPage, owns };
