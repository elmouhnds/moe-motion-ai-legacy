'use strict';
/**
 * The pie's centre search (v1.0, docs/features/QUICK_APPLY.md — the owner: "like FX Console: type what you want —
 * tools, effects, presets, anything in After Effects — instead of looking for it").
 * One list from two sources, ranked together:
 *   - MOE: everything Ctrl+K finds (tools, presets, one-click actions, recipes, sections) — palette.results;
 *   - After Effects: its effects, its animation presets and its everyday menu commands — features/quickapply/catalog.
 * After Effects items run through registered tools (quick.applyEffect / applyPreset / runCommand).
 */
const CAT = require('../../features/quickapply/catalog');
const RK = require('./quickRank');
const SC = require('./scope');

/* What this person ran from the search, on this computer only: { id: { n, at } }, the last 200. */
const USED = 'quick-used', KEEP = 200;
const usedOf = (app) => { try { return app.services.store.get(USED, null) || {}; } catch (_) { return {}; } };
function noteUse(app, id) {
  try {
    const u = usedOf(app); u[id] = { n: ((u[id] || {}).n || 0) + 1, at: Date.now() };
    const ids = Object.keys(u);
    if (ids.length > KEEP) ids.sort((a, b) => u[a].at - u[b].at).slice(0, ids.length - KEEP).forEach((k) => { delete u[k]; });
    app.services.store.set(USED, u);
  } catch (_) { /* optional */ }
}

/** The catalogue of After Effects (shared by the panel). One is kept on the disk for each After Effects (2025, 2026...). */
function catalogOf(app) {
  if (!app.services.quickCatalog) {
    let ae = ''; try { ae = String(app.env.cs.getHostEnvironment().appVersion).split('.')[0].replace(/\D/g, ''); } catch (_) { /* preview */ }
    const doc = `quick-catalog${ae ? `-${ae}` : ''}`, store = app.services.store;
    app.services.quickCatalog = CAT.createCatalog(app.services.host, { saved: { read: () => store.get(doc, null), write: (d) => store.set(doc, d) } });
  }
  return app.services.quickCatalog;
}

/** The After Effects items as runnable results. mods: { adjustment } → an effect goes on a new adjustment layer. */
const BUILT = new WeakMap(); // catalogue → its items: built once, not on every key
function aeItems(app) {
  const cat = catalogOf(app).data;
  if (!cat) return [];
  if (!BUILT.has(cat)) {
    const keys = new Map(require('./quickPie').COMMANDS.map((c) => [c[0].replace(/(\.\.\.|…)$/, ''), c[2]]));
    BUILT.set(cat, CAT.items(cat).map((it) => Object.assign(it, {
      ws: it.kind === 'ae-effect' ? 'Effect' : it.kind === 'ae-preset' ? 'Preset' : 'Menu',
      // on the row's right: the shortcut that does it without Quick, or where After Effects keeps it
      tag: it.kind === 'ae-effect' ? it.desc.replace('Effect · ', '') : it.kind === 'ae-preset' ? 'Preset' : (keys.get(it.name) || '').split('+').join(' ') || 'Menu'
    })));
  }
  return BUILT.get(cat);
}

async function runAe(app, it, mods) {
  let r;
  if (it.kind === 'ae-effect') r = await app.runTool('quick.applyEffect', { matchName: it.matchName, effectName: it.name, target: mods.adjustment ? 'adjustment' : 'layers' }, { label: it.name });
  else if (it.kind === 'ae-preset') r = await app.runTool('quick.applyPreset', { path: it.path, presetName: it.name }, { label: it.name });
  else r = await app.runTool('quick.runCommand', { command: it.command }, { label: it.name });
  if (r) {
    const ok = r.status === 'success' || r.status === 'partial';
    app.toast(ok ? (r.summary || it.name) : `${it.name}: ${(r.errors || r.reasons || [r.status]).join(' · ')}`, ok ? 2600 : 5000, ok ? 'ok' : 'warn');
  }
  return r;
}

/** MOE's own results for the query (the Ctrl+K list), as the same shape. In MOE Quick: the one-click ones that are here. */
function moeItems(app, q) {
  const quick = SC.pluginOf(app) === 'quick', here = SC.reach(app);
  if (here && !here.length) return [];
  let l = []; try { l = require('./palette').results(app, q); } catch (e) { return []; }
  if (quick) l = l.filter((x) => !/^(nav|cmd|tool)$/.test(x.kind) && (!here || x.tool)); // a page cannot open in this window
  return l.map((x) => Object.assign({}, x, { tag: (x.tool && SC.NAMES[SC.homeOf(x.tool)]) || x.ws || 'MOE' }));
}

/** Everything for a query, ranked together. In MOE Quick After Effects' items come first among equals, in a panel MOE's. */
function results(app, q) {
  const moe = moeItems(app, q), once = new Set();
  const list = RK.rank(aeItems(app).concat(moe), q, { used: usedOf(app), moe: SC.pluginOf(app) !== 'quick' })
    .filter((x) => { const k = `${x.name}|${x.tag}`; return !once.has(k) && !!once.add(k); });
  // Arabic: palette.results already matched by meaning; keep its list when the word rank finds nothing
  return (list.length ? list : moe.slice(0, 40)).map((x) => Object.assign({}, x, {
    run: (mods) => { noteUse(app, x.id); return x.kind.slice(0, 3) === 'ae-' ? runAe(app, x, mods || {}) : x.run(); }
  }));
}

module.exports = { rank: RK.rank, results, catalogOf, aeItems, runAe, noteUse, usedOf, USED, KEEP };
