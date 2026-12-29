'use strict';
/** Command search (Ctrl+K or /): tools, saved tools, and navigation. */
const { h, icon, clear } = require('./dom');

function commands(app) {
  // Navigation comes from the sidebar's own section list, so it never drifts from it (v0.6.5).
  const studio = require('./studio/sections');
  const nav = [
    ...studio.SECTIONS.map((x) => [x.id, x.label, `Go to ${x.label}`, x.icon]),
    ...studio.UTILITY.map(([id, label, ic]) => [id, label, `Go to ${label}`, ic]),
    ['diagnostics', 'Diagnostics', 'Host connection, logs and report', 'pulse']
  ].map(([id, name, desc, ic]) => ({ kind: 'nav', id, name, desc, icon: ic, ws: 'go', run: () => app.go(id) }));
  const extra = [
    { kind: 'cmd', id: 'refresh', name: 'Refresh selection', desc: 'Re-read the After Effects selection', icon: 'refresh', ws: 'cmd', run: () => app.refreshContext(true) },
    { kind: 'cmd', id: 'copilot', name: 'Copilot', desc: 'Describe a change in words', icon: 'spark', ws: 'ai', run: () => app.openCopilot() }
  ];
  return { nav, extra };
}

/** Library presets and text presets as search results (v0.7): Enter applies, Shift+Enter opens. */
function presetItemsAll(app) {
  const studio = require('./studio/sections');
  const out = [];
  for (const sec of studio.SECTIONS.filter((x) => x.kind === 'library')) {
    for (const t of sec.tiles) {
      const open = () => {
        const [page, tile] = require('./studio/library').homeOf(app, sec, t); // a plugin may show it on another page
        app.state.set((st) => ({ studio: Object.assign({}, st.studio, { [page]: Object.assign({}, (st.studio || {})[page], { tab: 'library', filter: 'All', q: '', tile, filled: null }) }) }));
        app.go(page);
      };
      out.push({ kind: 'preset', id: `${sec.id}:${t.id}`, tool: t.tool, name: t.label, desc: `${sec.label} preset${t.tags.length ? ` · ${t.tags.join(', ')}` : ''}`, icon: sec.icon, ws: sec.label, open, run: () => { open(); return require('./studio/library').applyNow(app, t, sec); } });
    }
  }
  const lib = app.services.textLibrary;
  if (lib) {
    const { defaults } = require('../../core/schema');
    for (const p of lib.all()) {
      const open = () => { app.state.set((st) => ({ textLib: Object.assign({ kind: 'all', group: 'All', sample: 'en' }, st.textLib, { selected: p.id }) })); app.go('text'); };
      out.push({ kind: 'preset', id: `text:${p.id}`, tool: 'text.animate', name: p.name, desc: `Text preset · ${p.kind.toUpperCase()} · ${p.group}`, icon: 'type', ws: 'Text', open,
        run: async () => {
          open();
          const tool = app.services.registry.get('text.animate');
          const r = await app.runTool('text.animate', Object.assign(defaults(tool.params || {}), { presetId: p.id, duration: p.duration || 1 }), { label: `Text · ${p.name}` });
          if (r) app.toast(r.status === 'success' ? (r.summary || p.name) : `${p.name}: ${(r.errors || r.reasons || [r.status]).join(' · ')}`, 3500, r.status === 'success' ? 'ok' : 'warn');
        } });
    }
  }
  return out;
}

/** v0.44 (FIND_FAST): every one-click button (Quick actions: Select Text, Flip H, Bake…) is findable by its name. */
function actionItemsAll(app) {
  const A = require('./actions');
  const BAR = require('../../features/quick/bar');
  return BAR.ACTIONS.map((x) => [x, A.resolve(`quick:${x.id}`)]).filter(([, a]) => a).map(([x, a]) => ({ kind: 'action', id: `act-${a.id}`, tool: a.tool, name: a.label, desc: `${x.group === 'Kit' ? 'Motion Kit' : x.group} · one click`, icon: a.icon, ws: x.group === 'Kit' ? 'kit' : String(x.group).toLowerCase(),
    run: () => { const rd = a.ready(app); if (!rd.ok && !a.nav) app.toast(`${a.label}: ${rd.hint}`, 4500, 'warn'); else a.run(app); } }));
}

/** v0.78: every recipe (built-in and yours) is findable by its name. */
function recipeItemsAll(app) {
  const A = require('./actions');
  return require('./kitRun').allRefs(app).map((r) => [r, A.resolve(r.ref)]).filter(([, a]) => a).map(([r, a]) => ({ kind: 'action', id: `rec-${r.ref}`, name: a.label, desc: `${r.kit} recipe · ${a.hint} · one click, one undo per step`, icon: a.icon, ws: 'Style Kits',
    run: () => { const rd = a.ready(app); if (!rd.ok) app.toast(`${a.label} needs ${rd.hint} — nothing was changed`, 5000, 'warn'); else a.run(app); } }));
}

/* v1.12 (app/ui/scope.js): a MOE plugin finds only its own tools, presets and pages — the full panel finds all. */
function inScope(app, items) {
  const S = require('./scope');
  const P = S.pluginOf(app);
  if (!P) return items;
  return items.filter((x) => {
    if (x.kind === 'nav') return S.opens(P, x.id);
    if (x.kind === 'tool') return S.has(app, x.id) && !S.SHARED.includes(x.id);
    if (x.kind === 'cmd') return x.id === 'refresh';
    if (x.kind === 'recipe') return !!x.tool && S.has(app, x.tool);
    if (x.kind === 'action' && /^rec-/.test(x.id)) return false; // Style Kit recipes live in the full panel
    return !x.tool || S.has(app, x.tool);
  });
}

function results(app, q) {
  return allResults(app, q, (list) => inScope(app, list));
}

function allResults(app, q, keep = (x) => x) {
  const { nav: nav0, extra: extra0 } = commands(app);
  const nav = keep(nav0), extra = keep(extra0);
  const actionItems = (a) => keep(actionItemsAll(a)), recipeItems = (a) => keep(recipeItemsAll(a)), presetItems = (a) => keep(presetItemsAll(a));
  // Arabic: the same words the assistant understands ("حدد كل التكستات" → select · text) — every word must match
  if (/[\u0600-\u06FF]/.test(String(q || ''))) {
    const kws = require('./workflow').keywordsOf(q);
    if (!kws.length) return [];
    const pool = [...actionItems(app), ...recipeItems(app), ...presetItems(app), ...keep(app.services.registry.search('').map((t) => ({ kind: 'tool', id: t.id, name: t.name, desc: t.description, icon: t.icon, ws: t.category, run: () => app.openTool(t) }))), ...nav];
    const hits = (x) => { const tx = `${x.name} ${x.desc}`.toLowerCase(); return kws.filter((k) => tx.includes(k)).length; };
    const nameHits = (x) => kws.filter((k) => x.name.toLowerCase().includes(k)).length;
    return pool.map((x, i) => ({ x, i, h: hits(x), n: nameHits(x) })).filter((o) => o.h === kws.length || o.n >= Math.min(2, kws.length))
      .sort((a, b) => b.n - a.n || (a.x.kind === 'action' ? -1 : 0) - (b.x.kind === 'action' ? -1 : 0) || a.i - b.i).map((o) => o.x).slice(0, 40);
  }
  const tools = keep(app.services.registry.search(q).map((t) => ({ kind: 'tool', id: t.id, tool: t.id, name: t.name, desc: t.description, icon: t.icon, ws: t.category, run: () => app.openTool(t) })));
  const recipes = keep(app.services.recipes.list().filter((r) => !q || r.name.toLowerCase().includes(q.toLowerCase())).map((r) => ({ kind: 'recipe', id: r.id, name: r.name, desc: r.description || 'Saved tool', icon: 'tools', ws: 'saved', run: () => { app.go('tools'); app.toggleTool(r.id, true); } })));
  const ql = String(q || '').trim().toLowerCase();
  const match = (x) => !ql || `${x.name} ${x.desc}`.toLowerCase().includes(ql);
  if (!ql) return [...tools, ...recipes, ...extra, ...nav].slice(0, 40);
  // With a query: presets too, best matches first (name starts with > name contains > description).
  const score = (x) => { const n = x.name.toLowerCase(); return n === ql ? 4 : n.startsWith(ql) ? 3 : n.includes(ql) ? 2 : 1; };
  const all = [...actionItems(app).filter(match), ...recipeItems(app).filter(match), ...presetItems(app).filter(match), ...tools, ...recipes, ...extra.filter(match), ...nav.filter(match)];
  return all.map((x, i) => ({ x, i, s: score(x) })).sort((a, b) => b.s - a.s || a.i - b.i).map((o) => o.x).slice(0, 40);
}

function open(app) {
  let sel = 0;
  let items = results(app, '');
  const list = h('div', { class: 'pal-list', role: 'listbox' });
  const input = h('input', { placeholder: 'Search tools, presets and sections…', 'aria-label': 'Search tools and commands', spellcheck: 'false' });
  const foot = h('div', { class: 'pal-foot' }, h('span', {}, h('b', {}, 'Enter'), ' apply / open'), h('span', {}, h('b', {}, 'Shift+Enter'), ' open only'), h('span', {}, h('b', {}, 'Esc'), ' close'));
  const overlay = h('div', { class: 'overlay', onmousedown: (e) => { if (e.target === overlay) close(); } }, h('div', { class: 'palette' }, input, list, foot));
  function draw() {
    clear(list);
    if (!items.length) list.appendChild(h('div', { class: 'empty' }, 'No matches'));
    items.forEach((it, i) => list.appendChild(h('div', { class: 'pal-item', role: 'option', 'aria-selected': String(i === sel), onmouseenter: () => mark(i), onclick: (e) => choose(i, e.shiftKey) },
      icon(it.icon || 'tools', 'sm'), h('span', { class: 'pn' }, it.name), h('span', { class: 'pd' }, it.desc), it.kind === 'preset' || it.kind === 'action' ? h('span', { class: 'pal-apply' }, icon('play', 'xs'), 'apply') : null, h('span', { class: 'ws' }, it.ws))));
    const cur = list.children[sel];
    if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }
  // Hover only moves the highlight. Redrawing the list here replaced the row under the
  // pointer between mouse-down and mouse-up, so mouse clicks on results were lost (v0.6.5).
  function mark(i) {
    sel = i;
    [...list.children].forEach((el, k) => el.setAttribute('aria-selected', String(k === sel)));
  }
  function choose(i, openOnly) { const it = items[i]; close(); if (it) (openOnly && it.open ? it.open : it.run)(); }
  function close() { overlay.remove(); app.paletteOpen = false; }
  input.addEventListener('input', () => { items = results(app, input.value); sel = 0; draw(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel, e.shiftKey); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
  document.body.appendChild(overlay);
  app.paletteOpen = true;
  draw();
  input.focus();
}

module.exports = { actionItems: actionItemsAll, open, results, inScope };
