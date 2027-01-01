'use strict';
/**
 * Who needs this release? (docs/features/UPDATES.md, v1.23.1 — the owner: choose the plugins of every release)
 *
 * All six products are built from one source, and app/ui/scope.js says which plugin each tool belongs to. From the files
 * that changed this works out whose tools they reach — a SUGGESTION with its reasons; the owner decides.
 *   a feature file   → every registered tool in it or built on it (its requires, followed) → those tools' plugins
 *   a host file      → the ops it defines → the tools that declare them → their plugins
 *   a plugin's page  → that plugin (PAGES)
 *   anything shared  (shell, core, styles, fonts, installer…) → every product
 * The full MOE Motion holds every tool, so it is in every release; MOE Quick runs every tool from its search, so a tool's
 * change reaches it too.
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const EXT = path.join(ROOT, 'extension');
const SC = require('../extension/app/ui/scope');

const IDS = ['full', 'animate', 'mograph', 'design', 'look', 'quick'];
const PLUGINS = IDS.slice(1);

/** Interface files only one plugin shows (full = only the full panel). */
const PAGES = {
  animate: ['entryComposer', 'entryModel', 'entryStage', 'entryPics', 'entryBar', 'textPreview', 'textTitles', 'textToolsUi', 'motionBlocks', 'wiggleField', 'director', 'views/text', 'views/counter', 'views/expressions', 'views/kit', 'views/kitGraph'],
  mograph: ['mgControls', 'clonerPreview', 'gridPanel', 'studio/mographComposer'],
  design: ['bgDraw', 'paletteCard', 'studio/bgComposer', 'views/brand', 'views/shapes', 'views/scene', 'views/deliver'],
  look: ['lookComposer'],
  quick: ['quickPie', 'quickLooks', 'quickPictures', 'quickSettings', 'views/quickHome'],
  full: ['layouts', 'views/kits', 'views/favorites', 'views/reader']
};
/** Files no user of the plugins meets. */
const SILENT = /^(tests|docs|dev|tools|server|release-notes|\.github)\/|^[^/]+\.(md|json)$|^\.[a-z]|^extension\/features\/selftest\/|^extension\/core\/testbridge/;

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

let cache = null;
function graph() {
  if (cache) return cache;
  const TOOLS = require('../extension/features/index.js').TOOLS;
  const ids = new Set(TOOLS.map((t) => t.id));
  const users = new Map(), defines = new Map();
  for (const f of walk(path.join(EXT, 'features')).filter((x) => x.endsWith('.js'))) {
    const r = rel(f);
    if (r === 'extension/features/index.js' || SILENT.test(r)) continue;
    const src = fs.readFileSync(f, 'utf8');
    defines.set(r, [...src.matchAll(/\bid: '([a-z]+\.[A-Za-z]+)'/g)].map((m) => m[1]).filter((id) => ids.has(id)));
    for (const m of src.matchAll(/require\('(\.[^']+)'\)/g)) {
      let to; try { to = rel(require.resolve(path.resolve(path.dirname(f), m[1]))); } catch (e) { continue; }
      if (!users.has(to)) users.set(to, new Set());
      users.get(to).add(r);
    }
  }
  const byOp = new Map();
  for (const t of TOOLS) for (const op of (t.uses && t.uses.hostOps) || []) byOp.set(op, (byOp.get(op) || []).concat(t.id));
  cache = { users, defines, byOp };
  return cache;
}
/** Its plugin — and MOE Quick, whose search runs every tool (scope.js TOOLS.quick is null = all of them). */
const ownersOf = (toolId) => PLUGINS.filter((p) => !SC.TOOLS[p] || SC.TOOLS[p].includes(toolId));

/** One changed file → { ids, why } ; ids null = it reaches no user. */
function reach(file) {
  if (SILENT.test(file)) return { ids: null, why: 'nothing a user meets' };
  const page = /^extension\/app\/ui\/(.+)\.js$/.exec(file);
  if (page) for (const [id, list] of Object.entries(PAGES)) if (list.includes(page[1])) return { ids: [id], why: 'its own page' };
  const g = graph();
  const owners = (tools, why) => (tools.length ? { ids: [...new Set(tools.flatMap(ownersOf))], why: `${why}: ${tools.slice(0, 4).join(', ')}${tools.length > 4 ? ` +${tools.length - 4}` : ''}` } : null);
  if (/^extension\/features\/.*\.js$/.test(file)) {
    const seen = new Set([file]), queue = [file], tools = new Set();
    while (queue.length) { const f = queue.pop(); (g.defines.get(f) || []).forEach((t) => tools.add(t)); for (const u of g.users.get(f) || []) if (!seen.has(u)) { seen.add(u); queue.push(u); } }
    return owners([...tools], 'tools') || { ids: PLUGINS, why: 'shared by the tools' };
  }
  if (/^extension\/host\/ops\/.*\.jsx$/.test(file) && fs.existsSync(path.join(ROOT, file))) {
    const ops = [...fs.readFileSync(path.join(ROOT, file), 'utf8').matchAll(/ops\['([^']+)'\]\s*=/g)].map((m) => m[1]);
    return owners([...new Set(ops.flatMap((o) => g.byOp.get(o) || []))], 'its ops serve') || { ids: PLUGINS, why: 'shared by every plugin' };
  }
  return { ids: PLUGINS, why: 'shared by every plugin' };
}

/** Changed files → { ids (in IDS order), reasons: { id: [{ file, why }] }, silent: n }. */
function affected(files) {
  const reasons = {}; let silent = 0;
  for (const f of files) {
    const r = reach(f);
    if (!r.ids) { silent++; continue; }
    for (const id of r.ids) (reasons[id] = reasons[id] || []).push({ file: f, why: r.why });
  }
  if (Object.keys(reasons).length) reasons.full = reasons.full || [];
  return { ids: IDS.filter((id) => reasons[id]), reasons, silent };
}

/**
 * "animate, look" / "all" → ids. The full panel holds the paid plugins' tools, so it goes along with any of them; MOE Quick is a
 * free product of its own (the owner, 2026-12-27): "quick" alone is Quick alone, and nobody else's copy moves.
 */
function parse(text) {
  const want = String(text || '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!want.length) throw new Error(`Say who gets it: --for ${IDS.join(',')} (or all)`);
  const bad = want.filter((x) => x !== 'all' && !IDS.includes(x));
  if (bad.length) throw new Error(`Unknown: ${bad.join(', ')} — use ${IDS.join(', ')} or all`);
  const alone = want.every((x) => x === 'quick');
  return IDS.filter((id) => (id === 'full' && !alone) || want.includes('all') || want.includes(id));
}

module.exports = { IDS, PLUGINS, PAGES, affected, reach, parse, ownersOf };
