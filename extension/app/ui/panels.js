'use strict';
/**
 * MOE plugins (docs/features/PANELS_EDITION.md — the owner, 2026-12-06 / 07): the same tools, cut into small plugins a
 * user installs and docks only when the work needs them. Each plugin is ONE job, its OWN installer and extension
 * (tools/edition.js); the full MOE Motion AI panel stays a separate product.
 *
 *   Motion  — Control's Animate page: Move / Add squares, the Mix, and the Motion Control always open (graph for keys)
 *   Animate — Text (Control's Text page) · Layer presets · Expressions
 *   MoGraph — Layout & Grid: Cloner, Effectors, Fields, Trails, Tracer, Bake
 *   Design  — Control's Design and Deliver pages (backgrounds, templates, guides, safe zones) with their libraries
 *   Look    — Control's Look page (styles, glass, zoom & focus)
 *   Quick   — the pie and its search, over After Effects: mode 'quick' (its own plugin)
 *
 * v1.2 (the owner): the style of every plugin is CONTROL (docs/features/CONTROL_STYLE.md) — its head, page tabs,
 * squares and the bar that says what will happen and applies it. A tab is a Control page (`cc-<page>`) or a library
 * page of the full panel (never a copy of a tool); anything else opens with a way back to the plugin's first tab.
 */
const PANELS = {
  motion: { label: 'Motion', control: 'full', libs: [], tabs: [['cc-move', 'Motion', 'motion']] },
  animate: { label: 'Animate', tabs: [['cc-text', 'Text', 'type'], ['animate', 'Layer', 'motion'], ['expressions', 'Expressions', 'expr']] },
  mograph: { label: 'MoGraph', tabs: [['layout', 'MoGraph', 'grid']] },
  design: { label: 'Design', tabs: [['cc-design', 'Design', 'palette'], ['cc-deliver', 'Deliver', 'gTiktok']] },
  look: { label: 'Look', tabs: [['cc-look', 'Look', 'sparkles']] }
};

/** A Control page id ('move', 'text', …) for a `cc-` tab, or null for a library page. */
const ccPage = (view) => (/^cc-/.test(view || '') ? view.slice(3) : null);

/** The page a plugin opens on: its first tab. */
function startPage(id) {
  const P = PANELS[id];
  return P ? P.tabs[0][0] : null;
}

const owns = (id, view) => !!(PANELS[id] && PANELS[id].tabs.some(([p]) => p === view));

module.exports = { PANELS, startPage, owns, ccPage };
