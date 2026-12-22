'use strict';
/**
 * MOE plugins (docs/features/PANELS_EDITION.md — the owner, 2026-12-06 / 07): the same tools, cut into small plugins a
 * user installs and docks only when the work needs them. Each plugin is ONE job, its OWN installer and extension
 * (tools/edition.js); the full MOE Motion AI panel stays a separate product.
 *
 *   Animate — v1.3 (the owner: "merge Motion and Animate"); v1.17 (the owner): Motion first — the Motion Control, loop,
 *             wiggle, key jobs, Null — then Entry (the composer: preview + duration, amount, cascade…) · Text · Reveals ·
 *             Expressions
 *   MoGraph — Layout & Grid: Cloner, Effectors, Fields, Trails, Tracer, Bake
 *   Design  — v1.3: opens on the animated Backgrounds (the composer, its live stage) · Templates (v1.24, one place) ·
 *             Deliver
 *   Look    — v1.5: Styles · Looks (separate, the owner) · Zoom · Key & Colour
 *   Quick   — the pie and its search, over After Effects: mode 'quick' (its own plugin)
 *
 * v1.2 (the owner): every plugin is in the CONTROL style (docs/features/CONTROL_STYLE.md). A tab is a Control page
 * (`cc-<page>`), the Entry composer (`entry`) or a library page of the full panel (never a copy of a tool); anything
 * else opens with a way back to the plugin's first tab.
 *   control  'full' — the Motion Control stays open (the graph for keys) on the cc-move tab
 *   noMove   the cc-move tab leaves out Control's Move squares (the Entry composer is that job)
 *   skip     Control page groups another tab already is
 */
const PANELS = {
  animate: { label: 'Animate', control: 'full', noMove: true, libs: [], tabs: [['cc-move', 'Motion', 'easeCurve'], ['entry', 'Entry', 'fadeIn'], ['cc-text', 'Text', 'type'], ['animate', 'Reveals', 'presets'], ['expressions', 'Expressions', 'expr']] },
  mograph: { label: 'MoGraph', tabs: [['layout', 'MoGraph', 'grid']] },
  design: { label: 'Design', skip: ['bg'], tabs: [['backgrounds', 'Backgrounds', 'background'], ['cc-design', 'Templates', 'uiKit'], ['cc-deliver', 'Deliver', 'deliver']] },
  // v1.5 (the owner): Styles and Looks stay separate pages — each grows into kits for several design directions
  look: { label: 'Look', tabs: [['cc-styles', 'Styles', 'sparkles'], ['cc-looks', 'Looks', 'glass'], ['zoom', 'Zoom', 'zoom'], ['compositing', 'Key & Colour', 'grade']] },
  // v1.12 (the owner): MOE Quick installs on its own and has a home — its pie, After Effects' shortcuts, its settings
  quick: { label: 'Quick', tabs: [['quick-home', 'MOE Quick', 'pie']] }
};
/**
 * v1.4 (the owner: "design the main plugin's interface in the Control style"): the full MOE Motion AI panel in Control
 * is every plugin at once — the same tabs, the same pages, the same composers (one place per tool, nothing twice). Its
 * Motion tab keeps the Libraries row (every page of the full panel, one click); the rest stays in the sidebar.
 */
const FULL = { id: 'full', label: 'Control', control: 'full', noMove: true, skip: ['bg'],
  tabs: [['cc-move', 'Motion', 'easeCurve'], ['entry', 'Entry', 'fadeIn'], ['cc-text', 'Text', 'type'], ['layout', 'MoGraph', 'grid'],
    ['backgrounds', 'Backgrounds', 'background'], ['cc-design', 'Templates', 'uiKit'], ['cc-styles', 'Styles', 'sparkles'], ['cc-looks', 'Looks', 'glass'], ['cc-deliver', 'Deliver', 'deliver']] };
const FULL_TAB_KEY = 'cc-tab';
/** The full panel's remembered tab (the first when none or unknown). */
const fullTab = (app) => { let t = null; try { t = app.services.store.get(FULL_TAB_KEY, null); } catch (_) { t = null; } return FULL.tabs.some(([id]) => id === t) ? t : FULL.tabs[0][0]; };

/** Full-panel views a tab may be that are not library sections (v1.6: the Number Counter composer). */
const VIEWS = ['counter', 'quick-home']; // v1.12: MOE Quick Home (the standalone Q pie's own page)

/** v1.13.2 (the owner: "show the two pages in step"): a page that is the other side of a tab — the Number Counter is
    the Text tab's Numbers side (a Text · Numbers switch on both), so its tab stays lit and no extra tab opens.
    v1.24 (the owner): the text library is that tab's fourth side, My presets. */
const TAB_OF = { counter: 'cc-text', text: 'cc-text' };

/** Pages a plugin draws itself (not a full-panel view). */
const OWN = ['entry'];

/** A Control page id ('move', 'text', …) for a `cc-` tab, or null for a library page. */
const ccPage = (view) => (/^cc-/.test(view || '') ? view.slice(3) : null);
const isOwn = (view) => OWN.includes(view) || !!ccPage(view);

/** The page a plugin opens on: its first tab. */
function startPage(id) {
  const P = PANELS[id];
  return P ? P.tabs[0][0] : null;
}

const owns = (id, view) => !!(PANELS[id] && PANELS[id].tabs.some(([p]) => p === view));

module.exports = { TAB_OF, VIEWS, PANELS, FULL, FULL_TAB_KEY, fullTab, OWN, startPage, owns, ccPage, isOwn };
