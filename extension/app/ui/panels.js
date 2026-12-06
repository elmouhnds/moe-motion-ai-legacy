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
 * v1.1.2 (the owner chose it): ONE look for every panel, built on the MOE style — the first tab is MOE's own twirl-down
 * groups for the panel's job (`ae`: the layoutAE tabs it gathers, named with MOE's tab word), then the library pages.
 * No style choice in the panels (the full panel keeps Bento · Glass · MOE · Control); the Motion Control lives only
 * in the MOE Motion panel.
 */
const PANELS = {
  animate: { label: 'Animate', ae: ['ae-animate'], pages: [['ae-animate', 'Animate'], ['animate', 'Layer'], ['text', 'Text'], ['expressions', 'Expressions']] },
  mograph: { label: 'MoGraph', pages: [['layout', 'MoGraph']] },
  design: { label: 'Design', ae: ['ae-design', 'ae-comp'], pages: [['ae-design', 'Design'], ['templates', 'Templates'], ['productui', 'Product UI'], ['shapes', 'Shapes'], ['backgrounds', 'Backgrounds'], ['brand', 'Brand'], ['deliver', 'Guides & Deliver']] },
  look: { label: 'Look', ae: ['ae-effect'], pages: [['ae-effect', 'Look'], ['looks', 'Styles & Glass'], ['zoom', 'Zoom'], ['compositing', 'Key & Colour']] }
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
/** The panel's groups tab (MOE's twirl-down groups), or null. */
const groupsTab = (id) => (PANELS[id] && PANELS[id].ae ? PANELS[id].ae[0] : null);

module.exports = { PANELS, startPage, owns, groupsTab };
