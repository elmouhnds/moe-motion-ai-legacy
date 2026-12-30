'use strict';
/**
 * The pie's centre search (v1.0, docs/features/QUICK_APPLY.md — the owner: "like FX Console: type what you want —
 * tools, effects, presets, anything in After Effects — instead of looking for it").
 * One list from two sources, ranked together:
 *   - MOE: everything Ctrl+K finds (tools, presets, one-click actions, recipes, sections) — palette.results;
 *   - After Effects: its effects, its animation presets and its everyday menu commands — features/quickapply/catalog.
 * After Effects items run through registered tools (quick.applyEffect / applyPreset / runCommand).
 * v1.27: a name with a number ("blur 40", "opacity 50", "fill #ff5a3c") sets it - docs/features/QUICK_NUMBERS.md.
 */
const CAT = require('../../features/quickapply/catalog');
const AM = require('../../features/quickapply/amounts');
const RK = require('./quickRank');
const SC = require('./scope');

/* What this person ran from the search, on this computer only: { id: { n, at, name } }, the last 200. */
const USED = 'quick-used', KEEP = 200;
const usedOf = (app) => { try { return app.services.store.get(USED, null) || {}; } catch (_) { return {}; } };
function noteUse(app, id, name) {
  try {
    const u = usedOf(app); u[id] = { n: ((u[id] || {}).n || 0) + 1, at: Date.now(), name: name || (u[id] || {}).name };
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
  // v1.43 the Pro commands are MOE Quick's own: docs/features/QUICK_PRO.md
  const pro = SC.quickAlone(app) ? require('./pro').items() : [];
  if (!cat) return pro;
  if (!BUILT.has(cat)) {
    const keys = new Map(require('./quickPie').COMMANDS.map((c) => [c[0].replace(/(\.\.\.|…)$/, ''), c[2]]));
    BUILT.set(cat, CAT.items(cat).map((it) => Object.assign(it, {
      ws: it.kind === 'ae-effect' ? 'Effect' : it.kind === 'ae-preset' ? 'Preset' : 'Menu',
      // on the row's right: the shortcut that does it without Quick, or where After Effects keeps it
      tag: it.kind === 'ae-effect' ? it.desc.replace('Effect · ', '') : it.kind === 'ae-preset' ? 'Preset' : (keys.get(it.name) || '').split('+').join(' ') || 'Menu'
    })));
  }
  return pro.concat(BUILT.get(cat));
}

async function runAe(app, it, mods) {
  if (it.kind === 'ae-pro') return require('./pro').resolve(it.ref).run(app);
  let r;
  if (it.kind === 'ae-effect') r = await app.runTool('quick.applyEffect', { matchName: it.matchName, effectName: it.name, target: mods.adjustment ? 'adjustment' : 'layers' }, { label: it.name });
  else if (it.kind === 'ae-preset') r = await app.runTool('quick.applyPreset', { path: it.path, presetName: it.name }, { label: it.name });
  else r = await app.runTool('quick.runCommand', { command: it.command }, { label: it.name });
  return said(app, r, it.name);
}
/** The answer after a run. */
function said(app, r, name) {
  if (r) {
    const ok = r.status === 'success' || r.status === 'partial';
    if (ok) landed(app, r.result || {});
    app.toast(ok ? (r.summary || name) : `${name}: ${(r.errors || r.reasons || [r.status]).join(' · ')}`, ok ? 2600 : 5000, ok ? 'ok' : 'warn');
  }
  return r;
}
/** MOE Quick's answer says on how many layers it really landed (some may be left out), and whether as keyframes. */
function landed(app, r) {
  const p = app.quickPicked, done = r.set || (r.target === 'layers' ? r.added : null);
  if (!p || !done || !done.length) return;
  const all = done.length + (r.skipped || []).length, keys = done.filter((x) => x.key).length;
  p.on = `on ${done.length}${all > done.length ? ` of ${all}` : ''} layer${all > 1 ? 's' : ''}${keys ? (keys === 1 && done.length === 1 ? ', as a key' : ', with keys') : ''}`;
}

/** v1.27: do it with this number (or colour): the same tool from the search and from a pulled slice. */
async function runAmount(app, spec, name, v, mods) {
  const t = AM.run(spec, v, { name, adjustment: !!(mods && mods.adjustment) }), label = `${name} ${AM.show(spec, v)}`;
  return said(app, await app.runTool(t.id, t.args, { label }), label);
}

/** "blur 40": what those words name, each with that number, ready to run. [] = no number typed, or nothing that takes one. */
function numbers(app, q) {
  const p = AM.parse(q);
  if (!p) return [];
  // of several that fit ("blur"), what this person used, then what starts with the words, then the usual one: the table's order
  const table = Object.keys(AM.EFFECTS), used = usedOf(app), w = p.words.toLowerCase();
  const rank = (x) => [used[x.id] ? -used[x.id].n : 0, String(x.name).toLowerCase().startsWith(w) ? 0 : 1, x.matchName ? table.indexOf(x.matchName) : 0];
  const found = results(app, p.words).filter((x) => AM.of(x)).map((x) => [rank(x), x]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1] || a[0][2] - b[0][2]).map((x) => x[1]), out = [];
  const item = (x, spec, v) => { const shown = AM.show(spec, v); return Object.assign({}, x, { amount: v, spec, shown, colour: spec.colour ? v : '', tag: spec.label === x.name ? '' : spec.label, label: `${x.name} ${shown}`,
    run: (mods) => { if (!spec.prop) noteUse(app, x.id, x.name); return runAmount(app, spec, x.name, v, mods); } }); };
  if (p.colour || p.partial !== undefined) {
    found.forEach((x) => { const s = AM.of(x); if (s && s.colour) out.push(p.colour ? item(x, s, p.colour) : Object.assign({}, x, { amount: p.partial, pending: true, shown: p.partial, tag: '3 or 6 digits' })); });
    if (out.length || p.value === undefined) return out;
  }
  AM.valuesFor(p.words).forEach((s) => out.push(item({ id: `value:${s.prop}`, kind: 'ae-value', name: s.name, icon: s.icon, hit: [], desc: '' }, s, AM.clamp(s, p.value))));
  found.forEach((x) => { const s = AM.of(x); if (s && !s.colour) out.push(item(x, s, AM.clamp(s, p.value))); });
  return out;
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
  // a Pro command found by its words comes after what is really called that
  const w = String(q).trim().toLowerCase(), late = (x) => x.kind === 'ae-pro' && !(w.length > 3 && x.name.toLowerCase().indexOf(w) === 0);
  if (list.some(late)) return list.filter((x) => !late(x)).concat(list.filter(late)).map((x) => runnable(app, x));
  // Arabic: palette.results already matched by meaning; keep its list when the word rank finds nothing
  return (list.length ? list : moe.slice(0, 40)).map((x) => runnable(app, x));
}
const isAe = (x) => String(x.kind).slice(0, 3) === 'ae-';
const runnable = (app, x) => Object.assign({}, x, { run: (mods) => { noteUse(app, x.id, x.name); return isAe(x) ? runAe(app, x, mods || {}) : x.run(); } });

/** v1.26: what this person ran last from the search, newest first; before the first use, what everybody starts with.
    A tool that is not here any more (a preset that was deleted, a plugin that was removed) is left out. */
function lately(app, n = 5) {
  const u = usedOf(app), ae = new Map(aeItems(app).map((x) => [x.id, x])), out = [];
  for (const id of Object.keys(u).sort((a, b) => u[b].at - u[a].at)) {
    if (out.length === n) break;
    // a MOE item is found again by its name (its run is made by the search); one saved before v1.26 has no name
    const x = ae.get(id) || (u[id].name ? moeItems(app, u[id].name).find((m) => m.id === id) : null);
    if (x) out.push(x);
  }
  if (!out.length) { const by = new Map(aeItems(app).map((x) => [x.name, x])); for (const k of RK.COMMON.keys()) if (by.has(k) && out.length < n) out.push(by.get(k)); }
  return out.map((x) => runnable(app, x));
}

module.exports = { rank: RK.rank, results, lately, catalogOf, aeItems, runAe, noteUse, usedOf, USED, KEEP, numbers, runAmount, said };
