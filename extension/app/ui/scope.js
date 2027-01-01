'use strict';
/**
 * Plugin scope (v1.12 — the owner: "every separate plugin has things that have nothing to do with what it holds").
 * One table says what belongs to each MOE plugin, and everything around a plugin's pages reads it: Search, the pie,
 * History, About, Diagnostics, Settings, the links on its pages. The full MOE Motion AI panel has no scope (null):
 * it keeps everything, as before.
 *
 *   tools   the registered tools the plugin runs — a tool belongs to exactly ONE plugin (tested), so a job has one home
 *   views   the pages it may open: its tabs plus the pages those tabs lead to (never another plugin's page)
 *   ai      the Claude features it has (Settings shows the key only where one exists)
 *   pie     its smart pie: eight slots per kind of selection (actions.profile), its own tools only
 *
 * v1.12 moves (the owner approved): Proximity + Bake → MoGraph; guides + safe zones → Design only; the Click → Look
 * only (with Zoom and the cursor); Typewriter → Text only; Style Kits stay in the full panel; Apply Effect / Preset
 * are MOE Quick's.
 */

const TOOLS = {
  animate: [
    'quick.animate', 'text.animate', 'text.title', 'text.removeAnimation', 'text.splitLayers', 'text.kashida', 'text.onPath', 'text.highlight', 'text.rotator', 'text.captionBox', 'text.karaoke', 'text.gradient', 'text.outlineDraw', 'text.fitFrame', 'text.echo', 'text.lineBars', 'text.caseClean', 'text.lens', 'quick.typewriter', 'quick.counter',
    'motion.easeCurve', 'motion.pasteEase', 'motion.smartEase', 'kit.interp', 'transform.anchor', 'transform.align',
    // v1.17 / v1.18: the Null family sits beside Anchor and Align in the Motion Control
    'quick.parentToNull', 'quick.releaseNull', 'quick.followPosition',
    'motion.stagger', 'quick.reverseKeys', 'quick.mirrorKeys', 'quick.selectSame', 'motion.retime', 'motion.copyMotion', 'motion.pasteMotion', 'motion.keysToPlayhead', 'motion.spaceKeys', 'motion.offsetKeys', 'motion.randomTiming',
    'markers.beats', 'kit.stare', 'kit.delay', 'quick.trimPaths', 'quick.depth', 'quick.wipe', 'quick.shake', 'reveal.matte', 'reveal.fx',
    'expressions.quick', 'expressions.apply', 'expressions.validate', 'expressions.inspect', 'expressions.remove', 'expressions.assist',
    // v1.47 the Director: how the advert is laid out and how it comes in; opened from the Assistant's window
    'director.look', 'director.apply'
  ],
  mograph: [
    'grid.build', 'grid.update', 'grid.items', 'grid.remove', 'grid.effector', 'grid.effectorControls', 'grid.effectorRemove',
    'grid.effectorFreeze', 'grid.tracer', 'grid.effectProperty', 'grid.controls', 'grid.colour', 'grid.trail', 'grid.placeInCells',
    'layout.carousel', 'proximity.apply', 'proximity.centerAnchor', 'proximity.remove', 'rig.bake'
  ],
  design: [
    'design.background', 'design.colorize', 'design.template', 'design.insertShape',
    'brand.applyColor', 'brand.applyFont', 'brand.extractPalette', 'brand.fromSource', 'brand.applyAll',
    'grid.guides', 'grid.guidePreset', 'adapt.resize', 'adapt.suggestLayout', 'scene.read', 'scene.measure'
  ],
  look: [
    'design.style', 'glass.apply', 'glass.look', 'glass.thick', 'glass.thickLook',
    'zoom.focus', 'zoom.follow', 'zoom.cursor', 'interact.click', 'interact.clickFx',
    'compositing.analyze', 'compositing.grade', 'compositing.lookAssist', 'compositing.matchColor', 'compositing.keySetup',
    'generate.greenPrompt', 'generate.importKey'
  ],
  // MOE Quick: After Effects' own items, plus the tools of the MOE plugins on this computer (reach / has below)
  quick: null
};
/* Tools every plugin keeps without showing them: Relink follows a renamed layer whatever page made the link. */
const SHARED = ['links.relink'];

const VIEWS = {
  animate: ['entry', 'cc-text', 'cc-move', 'animate', 'expressions', 'text', 'counter'],
  mograph: ['layout', 'layout-more'],
  design: ['backgrounds', 'cc-design', 'cc-deliver', 'templates', 'shapes', 'productui', 'brand', 'scene', 'deliver'],
  look: ['cc-styles', 'cc-looks', 'zoom', 'compositing'],
  quick: ['quick-home']
};
const EVERYWHERE = ['settings', 'history', 'diagnostics'];

/* Claude features, by tool: Settings shows the key in a plugin only when one of these is on its pages. */
const AI = { animate: ['expressions.assist', 'director.look'], mograph: [], design: ['brand.fromSource', 'adapt.suggestLayout'], look: ['compositing.lookAssist', 'generate.greenPrompt'], quick: [] };

const NAMES = { animate: 'MOE Animate', mograph: 'MOE MoGraph', design: 'MOE Design', look: 'MOE Look', quick: 'MOE Quick' };

/* The smart pie per plugin — eight fixed directions per kind of selection (N, NE, E, SE, S, SW, W, NW; opposites face
   each other). Every ref is one of the plugin's own tools (tested). null = an empty slice. */
const PIE = {
  animate: {
    keys: ['tile:animate/easeSmooth', 'tile:animate/easeSnappy', 'quick:curveExpo', 'tile:expressions/x-loopCycle', 'quick:reverse', 'tile:expressions/x-loopPingPong', 'quick:curveBack', 'quick:k_stagger'],
    text: ['quick:typewriter', 'tile:animate/riseIn', 'tile:animate/inRL', 'quick:counter', 'tile:animate/fadeOut', 'quick:t_blurIn', 'quick:t_remove', 'tile:animate/popIn'],
    shapes: ['tile:animate/trimDraw', 'tile:animate/trimTravel', 'tile:animate/popIn', 'tile:expressions/x-wiggle', 'tile:animate/trimErase', 'tile:animate/trimBoth', 'tile:animate/spinIn', 'tile:animate/fadeIn'],
    shapesMany: ['tile:animate/trimDraw', 'tile:animate/cascadeIn', 'tile:animate/cascadeFade', 'tile:expressions/x-wiggle', 'tile:animate/trimErase', 'quick:k_stagger', 'tile:animate/riseFade', 'tile:animate/popIn'],
    layers: ['tile:animate/cascadeIn', 'tile:animate/riseIn', 'tile:animate/inRL', 'quick:k_stagger', 'tile:animate/cascadeFade', 'tile:animate/fadeOut', 'quick:alignV', 'tile:animate/fadeIn'],
    layer: ['tile:animate/fadeIn', 'tile:animate/popIn', 'tile:animate/inRL', 'tile:expressions/x-wiggle', 'tile:animate/fadeOut', 'quick:anchorB', 'tile:animate/depthIn', 'tile:animate/spinIn'],
    none: ['cmd:search', 'nav:animate', 'nav:text', 'nav:expressions', null, null, null, null]
  },
  mograph: {
    keys: ['tile:layout/trailEcho', 'tile:layout/trailGhost', 'tile:layout/trailSpin', 'tile:layout/efSpring', null, 'tile:layout/efInertia', 'tile:layout/efJelly', 'tile:layout/efBounce'],
    text: ['tile:layout/textWords', 'tile:layout/textLetters', 'tile:layout/grid', 'tile:layout/ring', null, 'tile:layout/spiral', 'tile:layout/wall', 'tile:layout/efWave'],
    shapes: ['tile:layout/cloneGrid', 'tile:layout/cloneRing', 'tile:layout/cloneSpiral', 'tile:layout/trailEcho', 'tile:layout/cloneRow', 'tile:layout/cloneGlobe', 'tile:layout/trailGhost', 'tile:layout/clonePoints'],
    shapesMany: ['tile:layout/grid', 'tile:layout/ring', 'tile:layout/spiral', 'tile:layout/efWave', 'tile:layout/fan', 'tile:layout/efPush', 'tile:layout/honey', 'tile:layout/efScatter'],
    layers: ['tile:layout/grid', 'tile:layout/ring', 'tile:layout/spiral', 'tile:layout/efWave', 'tile:layout/fan', 'tile:layout/efPush', 'tile:layout/honey', 'tile:layout/efScatter'],
    layer: ['tile:layout/cloneGrid', 'tile:layout/cloneRing', 'tile:layout/cloneSpiral', 'tile:layout/trailEcho', 'tile:layout/cloneRow', 'tile:layout/cloneGlobe', 'tile:layout/trailGhost', 'tile:layout/clonePoints'],
    none: ['cmd:search', 'nav:layout', null, null, null, null, null, null]
  },
  design: {
    keys: ['cmd:search', 'nav:backgrounds', 'nav:templates', 'nav:shapes', null, null, null, null],
    text: ['brand:apply', 'tile:templates/tpl-lowerThird', 'tile:layout/safe', 'tile:layout/gpTiktok', 'brand:applyComp', 'tile:templates/tpl-titleCard', 'tile:layout/g12', 'tile:layout/gpReels'],
    shapes: ['brand:apply', 'tile:layout/g12', 'tile:layout/safe', 'tile:layout/gpTiktok', 'brand:applyComp', 'tile:layout/thirds', 'nav:shapes', 'tile:layout/gpReels'],
    shapesMany: ['brand:apply', 'tile:layout/g12', 'tile:layout/safe', 'tile:layout/gpTiktok', 'brand:applyComp', 'tile:layout/thirds', 'nav:shapes', 'tile:layout/gpReels'],
    layers: ['brand:apply', 'tile:layout/g12', 'tile:layout/safe', 'tile:layout/gpTiktok', 'brand:applyComp', 'tile:layout/thirds', 'nav:templates', 'tile:layout/gpReels'],
    layer: ['brand:apply', 'tile:layout/g12', 'tile:layout/safe', 'tile:layout/gpTiktok', 'brand:applyComp', 'tile:layout/thirds', 'nav:templates', 'tile:layout/gpReels'],
    none: ['cmd:search', 'tile:backgrounds/bg-tomato', 'tile:templates/tpl-lowerThird', 'nav:shapes', 'nav:brand', 'tile:templates/tpl-titleCard', 'tile:layout/g12', 'tile:backgrounds/bg-midnight']
  },
  look: {
    keys: ['tile:zoom/punch', 'tile:zoom/smooth', 'tile:zoom/follow', 'tile:zoom/spot', null, null, null, null],
    text: ['tile:looks/style-softShadow', 'tile:looks/glass-frosted', 'tile:looks/style-glow', 'tile:zoom/punch', 'tile:looks/style-deepShadow', 'tile:looks/thick-glaze', 'tile:looks/style-lightSweep', 'tile:zoom/spot'],
    shapes: ['tile:looks/style-softShadow', 'tile:looks/glass-frosted', 'tile:looks/style-glow', 'tile:zoom/punch', 'tile:looks/style-deepShadow', 'tile:looks/thick-glaze', 'tile:looks/style-lightSweep', 'tile:zoom/spot'],
    shapesMany: ['tile:looks/style-softShadow', 'tile:looks/glass-frosted', 'tile:looks/style-glow', 'tile:zoom/clickLayers', 'tile:looks/style-deepShadow', 'tile:looks/thick-glaze', 'tile:looks/style-lightSweep', 'tile:zoom/cursorArrow'],
    layers: ['tile:looks/style-softShadow', 'tile:looks/glass-frosted', 'tile:looks/style-glow', 'tile:zoom/clickLayers', 'tile:looks/style-deepShadow', 'tile:looks/thick-glaze', 'tile:looks/style-lightSweep', 'tile:zoom/cursorArrow'],
    layer: ['tile:looks/style-softShadow', 'tile:looks/glass-frosted', 'tile:looks/style-glow', 'tile:zoom/punch', 'tile:looks/style-deepShadow', 'tile:looks/thick-glaze', 'tile:looks/style-lightSweep', 'tile:zoom/spot'],
    none: ['cmd:search', 'nav:zoom', 'nav:compositing', null, null, null, null, null]
  }
};

/** The plugin this panel is (an id of NAMES), or null for the full MOE Motion AI panel. */
function pluginOf(app) {
  const env = app && app.env;
  if (!env) return null;
  if (env.mode === 'quick' || env.mode === 'quick-home') return 'quick';
  return env.mode === 'panel' && NAMES[env.panel] ? env.panel : null;
}

/*
 * v1.25 (docs/features/QUICK_REACH.md - the owner: MOE Quick is free, the other plugins are not). Installed on its own,
 * Quick is all of After Effects. Each MOE plugin on this computer adds its own tools to Quick's search and wheel; the
 * full MOE Motion AI adds everything. The Quick window that comes WITH the full panel is part of it and keeps everything.
 */
const PAID = ['animate', 'mograph', 'design', 'look'];
const FULL = 'tv.madtomato.moe.motionai', QUICK = 'tv.madtomato.moe.quick';
const bundleOf = (p) => `tv.madtomato.moe.${p}`;
/** What Quick itself runs, and what only takes MOE's own work away or repairs it. */
/* v1.43 the Pro side of the wheel (docs/features/QUICK_PRO.md): MOE Quick's own, so they run in Quick alone. */
const PRO = ['silky', 'push', 'ramp', 'tight', 'dup', 'matte', 'seq', 'check', 'freeze', 'loop', 'depth', 'cover', 'scenes', 'colour', 'time', 'render', 'goTo'].map((x) => `pro.${x}`);
const QUICKS = ['quick.applyEffect', 'quick.applyPreset', 'quick.runCommand', 'quick.setValue', 'quick.easeKeys', 'kit.trash', 'kit.removeRig'].concat(PRO, SHARED);
const seen = new WeakMap();

/** The bundle ids of the MOE products here: After Effects' own list of extensions + the folders beside this one. */
function bundlesHere(app) {
  const out = new Set(), cs = app.env && app.env.cs, sv = app.services || {}, sys = sv.platform && sv.platform.system;
  try { cs.getExtensions(PAID.map((p) => `${bundleOf(p)}.panel`).concat(`${FULL}.panel`)).forEach((x) => out.add(String(x.id).replace(/\.[a-z]+$/, ''))); } catch (_) { /* no list: the folders */ }
  // a plugin installed while After Effects is open is on the disk before After Effects lists it
  try { sys.siblings(sv.rootPath).filter((x) => x.linked || x.install).forEach((x) => out.add(x.bundle)); } catch (_) { /* preview */ }
  return out;
}

/** v1.28 (docs/features/QUICK_SETTINGS.md) MOE Quick as its own plugin - not the Quick window that comes with the full panel. */
function quickAlone(app) {
  if (pluginOf(app) !== 'quick') return false;
  if (app.env.mode === 'panel') return true; // MOE Quick Home exists only in the plugin
  let own = ''; try { own = app.env.cs.getExtensionID(); } catch (_) { /* preview */ }
  return ((app.services || {}).updater || {}).product === QUICK || String(own).indexOf(`${QUICK}.`) === 0;
}

/** Whose tools MOE Quick may run here: null = every tool, else the ids of the installed plugins ([] = none). */
function reach(app) {
  if (pluginOf(app) !== 'quick') return null;
  let own = ''; try { own = app.env.cs.getExtensionID(); } catch (_) { /* preview */ }
  const product = ((app.services || {}).updater || {}).product;
  if (product !== QUICK && String(own).indexOf(`${QUICK}.`) !== 0) return null;
  const c = seen.get(app);
  if (c && Date.now() - c.at < 5000) return c.v;
  const b = bundlesHere(app), v = b.has(FULL) ? null : PAID.filter((p) => b.has(bundleOf(p)));
  seen.set(app, { at: Date.now(), v });
  return v;
}

/** May this tool run here? A plugin: its own tools. MOE Quick: After Effects' items + the installed plugins' tools. */
function has(app, toolId) {
  const r = reach(app);
  if (!r) return hasTool(pluginOf(app), toolId);
  return QUICKS.includes(toolId) || r.includes(homeOf(toolId));
}

/** Where an action (actions.resolve) lives when it cannot run here: 'MOE Look' / 'the full panel'; '' = it runs here. */
function missing(app, a) {
  if (!a || !reach(app) || String(a.id).indexOf('ae:') === 0) return '';
  const tool = a.tool || (/^brand:/.test(a.id) ? 'brand.applyAll' : '');
  if (tool) return has(app, tool) ? '' : NAMES[homeOf(tool)] || 'the full panel';
  return a.recipe || a.nav ? 'the full panel' : '';
}

/** The executor asks this before every run (core/executor.js): '' = go on, else the reason in words. */
function refuses(app, toolId) {
  return has(app, toolId) || !reach(app) ? '' : `This tool is in ${NAMES[homeOf(toolId)] || 'the full MOE Motion AI'}, which is not on this computer`;
}

/** Does this tool belong here? (always true in the full panel; MOE Quick asks has(), which knows what is installed) */
function hasTool(plugin, toolId) {
  if (!plugin || !TOOLS[plugin]) return true;
  return TOOLS[plugin].includes(toolId) || SHARED.includes(toolId);
}

/** May this page open here? */
function opens(plugin, view) {
  if (!plugin) return true;
  return EVERYWHERE.includes(view) || (VIEWS[plugin] || []).includes(view);
}

/** Which plugin a tool / page belongs to (for "this is in MOE Design"), or null. */
function homeOf(toolOrView) {
  for (const p of Object.keys(TOOLS)) if ((TOOLS[p] || []).includes(toolOrView) || (VIEWS[p] || []).includes(toolOrView)) return p;
  return null;
}

/** Has this plugin a Claude feature? */
const hasAI = (plugin) => !plugin || (AI[plugin] || []).length > 0;

/** The smart pie's eight slots for this plugin and kind of selection, or null when the plugin has none (full / Quick). */
function pieSet(plugin, kind) {
  const p = PIE[plugin];
  return p ? (p[kind] || p.none).slice() : null;
}

/** A tool list filtered to the plugin (the registry's list, History, the Tile Test …). */
function filterTools(plugin, list, idOf = (x) => x.id) {
  return plugin && TOOLS[plugin] ? list.filter((x) => hasTool(plugin, idOf(x))) : list;
}

module.exports = { PAID, quickAlone, reach, has, missing, refuses, TOOLS, SHARED, VIEWS, EVERYWHERE, AI, NAMES, PIE, pluginOf, hasTool, opens, homeOf, hasAI, pieSet, filterTools };
