'use strict';
/**
 * Control's pages (v0.72, docs/features/CONTROL_STYLE.md) — owner: "only one page? no more pages?"
 *
 * Move (the squares + the Mix, layoutControl.js) is joined by four pages, each made of the plugin's own tiles:
 *   Text     the text library's presets (In / Out, played on your own text), Typewriter, Counter
 *   Templates  v1.24 (the owner: one Templates page): every template, its settings under the picture, your own; then
 *            Shapes, Product UI and Brand
 *   Look     Styles, Glass (clear + thick), Zoom & Focus
 *   Deliver  composition guides and the social safe zones, with links to Deliver and Layout & Grid
 * A square here is a library tile (the same `tool` + `args` the library applies): click picks it (the hero plays it,
 * the bar under the page says what it will do — the tool's own card), double-click applies it now, right-click
 * opens its library page. Apply goes through `library.applyNow` → readiness → `app.runTool`, like everywhere else.
 */
const { h, icon } = require('./dom');
const studio = require('./studio/sections');

const PAGES = [
  { id: 'move', label: 'Animate', icon: 'motion', hint: 'Motion, timing and wiggle — the squares and the Mix' },
  { id: 'text', label: 'Text', icon: 'type', hint: 'Text animations played on your own words, Typewriter, Counter' },
  { id: 'design', label: 'Templates', icon: 'uiKit', hint: 'Ready titles, lower thirds and cards, built from real layers' },
  { id: 'look', label: 'Look', icon: 'sparkles', hint: 'Styles, glass, zoom and focus' },
  // v1.5 (the owner: "leave Looks and Styles separate — they will grow into kits for several design directions, like a
  // SaaS kit, an Apple kit, a Material 3 kit"): each is its own page in the MOE plugins and the main Control home
  { id: 'styles', label: 'Styles', icon: 'sparkles', hint: 'A finished look from After Effects\' own effects: shadows, glow, light sweep' },
  { id: 'looks', label: 'Looks', icon: 'glass', hint: 'Glass and material looks: clear, thick, frosted, liquid' },
  { id: 'deliver', label: 'Deliver', icon: 'deliver', hint: 'Guides, safe zones and export' }
];
const PAGE_KEY = 'cc-page';
const pageOf = (app) => { const p = app.services.store.get(PAGE_KEY, 'move'); return PAGES.some((x) => x.id === p) ? p : 'move'; };
/** Which page fits the selection (a dot on its tab — the page never switches by itself). */
const fitsPage = (kind) => (kind === 'text' ? 'text' : kind === 'none' ? 'design' : 'move');

const lib = () => require('./studio/library');
const tileOf = (secId, id) => { const sec = studio.byId(secId); return sec && (sec.tiles || []).find((t) => t.id === id); };
const tilesOf = (secId, filter) => { const sec = studio.byId(secId); return sec ? (sec.tiles || []).filter(filter || (() => true)) : []; };
const hasArabic = (t) => /[؀-ۿ]/.test(t || '');

/* ---------- items: one shape for every square on these pages ---------- */
/** A library tile as a page item. */
const tileItem = (secId, t) => ({ key: `${secId}/${t.id}`, label: t.label, section: studio.byId(secId), tile: t, page: secId });
/** A text preset as a page item (applied by text.animate, like the Text page). */
const textItem = (p, args) => ({ key: `text/${p.id}`, label: p.name, section: null, page: 'text', preset: p,
  tile: { id: `tp-${p.id}`, label: p.name, tool: 'text.animate', args: args || { presetId: p.id, duration: p.duration || 1 } } });
/** v1.16: which side of the Text tab is open (Animate or Tools — Numbers is its own page, the Counter) */
const TEXT_SIDE = 'cc-text-side';
function textSide(app) { try { return app.services.store.get(TEXT_SIDE, 'anim') === 'tools' ? 'tools' : 'anim'; } catch (_) { return 'anim'; } }
/** A Quick Bar tool as a page item. */
function quickItem(id) {
  const a = require('./quickbar').ACTIONS.find((x) => x.id === id);
  return a ? { key: `quick/${id}`, label: a.label.replace(/\s*\(.*\)\s*$/, ''), section: null, page: 'text', icon: a.icon, tile: { id: `q-${id}`, label: a.label.replace(/\s*\(.*\)\s*$/, ''), tool: a.tool, args: a.args || {} } } : null;
}

/** The items each page shows, in groups (pure enough to test: it reads only the library and the text presets). */
function groupsFor(app, page, s, o = {}) {
  // v1.3: a plugin can leave out a group another of its tabs already is (MOE Design: Backgrounds)
  const SC = require('./scope'), P = SC.pluginOf(app);
  return rawGroups(app, page, s).filter((g) => !(o.skip || []).includes(g.id)).map((g) => (g.items ? Object.assign({}, g, { items: g.items.filter((it) => oneClick(app, it)) }) : g))
    .map((g) => (P ? scopeGroup(SC, P, g) : g)).filter(Boolean);
}
/** v1.12 (app/ui/scope.js): inside a MOE plugin a group keeps only that plugin's tools and pages. */
function scopeGroup(SC, P, g) {
  const out = Object.assign({}, g);
  if (out.more && !SC.opens(P, out.more)) out.more = null;
  if (out.links) out.links = out.links.filter(([id]) => SC.opens(P, id));
  if (out.big && !SC.opens(P, out.big[0])) return null;
  if (out.items) out.items = out.items.filter((it) => !it.tile || SC.hasTool(P, it.tile.tool)).map((it) => (it.page && !SC.opens(P, it.page) ? Object.assign({}, it, { page: null }) : it));
  if ((out.links && !out.links.length) || (out.items && !out.items.length && !out.big)) return null;
  return out;
}
/** A square is one click only when its tile needs no setup (a layer to pick, a file): those stay on their library page (All ›). */
function oneClick(app, it) {
  if (it.tile.needsInput) return false;
  const tool = app.services.registry.get(it.tile.tool);
  if (!tool) return false;
  const S = require('../../core/schema');
  return S.validateArgs(tool.params || {}, Object.assign(S.defaults(tool.params || {}), it.tile.args || {})).ok;
}
function rawGroups(app, page, s) {
  if (page === 'text') {
    /* v1.16 (the owner chose the prototype): the Text tab has three sides — Animate · Tools · Numbers (layoutPanel.
       textSwitch). Animate: In · Out · Titles as big choices, the squares compact, three to a row, by family. Tools:
       one toolbar of every text tool (Typewriter first), each with its preview and its own options. */
    const TT = require('./textTitles');
    if (textSide(app) === 'tools') {
      const typeItem = (it) => (it ? Object.assign({}, it, { toolIcon: 'typewriter', tile: Object.assign({}, it.tile, { args: TT.typeArgs(app) }) }) : null);
      return [{ id: 'tx-tools', label: 'Text tools', toolbar: true, items: ['typewriter'].map(quickItem).map(typeItem).filter(Boolean).concat(require('./textToolsUi').items(app)) }];
    }
    const kind = (s.ccText && s.ccText.kind) || 'title';
    const all = kind === 'title'
      ? require('../../features/text/titles').TITLES.map((T) => Object.assign(TT.titleItem(app, T), { family: T.family }))
      : (app.services.textLibrary ? app.services.textLibrary.all() : []).filter((p) => !p.previewOnly && p.kind === kind).map((p) => Object.assign(textItem(p, TT.presetArgs(app, p)), { family: p.group === 'Signature' ? 'Signature' : p.group }));
    const fams = ['All'].concat([...new Set(all.map((x) => x.family).filter(Boolean))]);
    const fam = fams.includes((s.ccText && s.ccText.fam) || 'All') ? ((s.ccText && s.ccText.fam) || 'All') : 'All';
    return [{ id: 'tx', label: kind === 'in' ? 'Text in' : kind === 'out' ? 'Text out' : 'Titles', families: fams, fam, compact: true, items: all.filter((x) => fam === 'All' || x.family === fam), more: kind === 'title' ? null : 'text' }];
  }
  if (page === 'design') {
    return [
      { id: 'tpl', label: 'Templates', items: tilesOf('templates').map((t) => tileItem('templates', t)) },
      { id: 'mine', label: 'My templates', items: lib().userTiles(app, studio.byId('templates')).map((t) => tileItem('templates', t)) },
      { id: 'mk', label: 'Make', links: [['kits', 'Style Kits'], ['shapes', 'Shapes & Icons'], ['productui', 'Product UI'], ['brand', 'Brand']] }
    ].filter((g) => !g.items || g.items.length);
  }
  if (page === 'look') {
    return [
      { id: 'st', label: 'Styles', items: tilesOf('looks', (t) => t.tool === 'design.style').map((t) => tileItem('looks', t)), more: 'looks' },
      { id: 'gl', label: 'Glass', items: tilesOf('looks', (t) => t.tool !== 'design.style').map((t) => tileItem('looks', t)), more: 'looks' },
      { id: 'zm', label: 'Zoom & Focus', items: tilesOf('zoom').map((t) => tileItem('zoom', t)), more: 'zoom' },
      { id: 'lk', label: 'Finish', links: [['compositing', 'Compositing'], ['expressions', 'Expressions']] }
    ];
  }
  if (page === 'styles') {
    return [{ id: 'st', label: 'Styles', items: tilesOf('looks', (t) => t.tool === 'design.style').map((t) => tileItem('looks', t)), more: 'looks' }];
  }
  if (page === 'looks') {
    return [
      { id: 'gl-thick', label: 'Thick glass', items: tilesOf('looks', (t) => t.tool !== 'design.style' && /^thick-/.test(t.id)).map((t) => tileItem('looks', t)), more: 'looks' },
      { id: 'gl', label: 'Glass', items: tilesOf('looks', (t) => t.tool !== 'design.style' && !/^thick-/.test(t.id)).map((t) => tileItem('looks', t)), more: 'looks' }
    ];
  }
  if (page === 'deliver') {
    const ids = ['gpCenter', 'thirds', 'gpGolden', 'g12', 'gpTv', 'safe', 'gpClear'];
    const social = ['gpTiktok', 'gpReels', 'gpShorts', 'gpStories'];
    const pick = (list) => list.map((id) => tileOf('layout', id)).filter(Boolean).map((t) => tileItem('layout', t));
    return [
      { id: 'so', label: 'Social safe zones', items: pick(social), more: 'layout' },
      { id: 'gd', label: 'Composition guides', items: pick(ids), more: 'layout' },
      { id: 'ex', label: 'Export & layout', links: [['scene', 'Scene Check'], ['deliver', 'Deliver'], ['layout', 'Layout & Grid']] }
    ];
  }
  return [];
}

/** Every item on a page (for the picked one and tests). */
const itemsOf = (app, page, s, o) => groupsFor(app, page, s, o).reduce((all, g) => all.concat(g.items || []), []);

/** The item picked on a page (or the first one). */
function pickedOf(app, page, s, o) {
  const items = itemsOf(app, page, s, o);
  const key = ((s.ccPick || {})[page]) || null;
  return items.find((x) => x.key === key) || items[0] || null;
}
const pick = (app, page, it) => {
  app.state.set((x) => ({ ccPick: Object.assign({}, x.ccPick, { [page]: it.key }) }));
  if (page === 'design') { lib().fill(app, it.tile); lib().setSt(app, it.section, { tile: it.tile.id, filled: it.tile.id }); }
};
/** v1.24 Templates: the picked template with the words, colours and times you set under the picture. */
function argsOf(app, page, it) {
  const tool = app.services.registry.get(it.tile.tool), base = Object.assign(require('../../core/schema').defaults((tool && tool.params) || {}), it.tile.args || {});
  if (page !== 'design' || !it.section) return base;
  const mine = lib().stateOf(app, it.section).filled === it.tile.id ? app.state.get().args[it.tile.tool] : null;
  return Object.assign(base, mine || {});
}
const specOf = (app, page, it) => ({ tool: it.tile.tool, args: argsOf(app, page, it), label: it.label });
/** v1.36: a text animation, a title and a template go through the bar that knows what is there (pageBar.js); a run that is not
    ready, and every other tool, as before. */
function apply(app, it, page, o) {
  const PB = require('./pageBar'), spec = specOf(app, page, it), s = app.state.get();
  if (PB.handles(spec.tool) && ['go', 'is', 'up'].includes(PB.look(app, s, spec, lib().readiness(app, it.tile, spec.args)).mode)) return PB.apply(app, spec, o);
  return lib().applyNow(app, it.tile, it.section, page === 'design' ? spec.args : undefined);
}
/** v1.24: the settings of the picked template, in a fold under its picture (its library page had them; there is one page now). */
const TPL_OPEN = 'cc-tpl-open';
function templateTune(app, it) {
  const store = app.services.store, open = !!store.get(TPL_OPEN, false), L = lib(), tool = app.services.registry.get(it.tile.tool);
  return h('section', { class: `cc-group cc-tpl-set ${open ? 'open' : ''}`, 'data-key': 'cc-tpl-set', 'aria-label': 'Template settings' },
    h('div', { class: 'cc-cap cc-cap-row' },
      h('button', { class: 'cc-tpl-fold', 'data-key': 'cc-tpl-fold', 'aria-expanded': String(open), title: open ? 'Close the settings' : 'Its words, colours, size and time', onclick: () => { store.set(TPL_OPEN, !open); if (L.stateOf(app, it.section).filled !== it.tile.id) { L.fill(app, it.tile); L.setSt(app, it.section, { tile: it.tile.id, filled: it.tile.id }); } else app.render(); } }, icon('chev', 'xs'), 'Text and settings'),
      open ? h('button', { class: 'icon-btn', 'data-key': 'cc-tpl-save', title: 'Save these settings as my template', 'aria-label': 'Save as my template', onclick: () => L.saveAsPreset(app, it.section, it.tile) }, icon('save', 'sm')) : null,
      open && it.tile.user ? h('button', { class: 'icon-btn', 'data-key': 'cc-tpl-del', title: 'Delete this template of mine', 'aria-label': 'Delete my template', onclick: () => L.removePreset(app, it.section, it.tile) }, icon('trash', 'sm')) : null),
    open ? require('./toolBlock').renderTool(app, tool, { openByDefault: true, bare: true, fixed: Object.keys(it.tile.args || {}) }) : null);
}

/* ---------- squares ---------- */
/** v0.75 (owner rule): a text-animation preview always plays a two-word phrase — "MOE Motion" (Arabic text selected:
    "مو موشن") — so a move by words, lines or letters reads clearly in every square. */
const TEXT_SAMPLE = { en: 'MOE Motion', ar: 'مو موشن' };
function sampleText(s) {
  return ((s.ctx && s.ctx.layers) || []).some((l) => l.type === 'text' && hasArabic(l.text)) ? TEXT_SAMPLE.ar : TEXT_SAMPLE.en;
}
/** The preview an item plays: the library's own thumb, a text preset on your text, or a Quick tool's icon. */
function thumbOf(app, it, s, big) {
  // v1.13.2: the phrase follows the preset's unit — two words by letters, two lines by words, three lines by lines
  if (it.preset) return require('./textPreview').previewCanvas(it.preset, require('../../features/text/samples').sampleFor(it.preset, sampleText(s) === TEXT_SAMPLE.ar));
  // v1.14: a title plays its whole life; the Typewriter types with its cursor — both the tools' own plans
  const SM = require('../../features/text/samples');
  const ar = sampleText(s) === TEXT_SAMPLE.ar;
  if (it.titleT) return require('./textTitles').titleCanvas(it.titleT, SM.sampleFor({ basedOn: it.titleT.unit === 'chars' ? 1 : 3 }, ar), it.tile.args, big);
  if (it.key === 'quick/typewriter') return require('./textTitles').typeCanvas(SM.sampleFor({ basedOn: 3 }, ar), it.tile.args, big);
  if (it.textTool) return require('./textToolsUi').canvasFor(it, it.textTool === 'text.splitLayers' && it.tile.args.by === 'lines' ? SM.sampleFor({ basedOn: 4 }, ar) : SM.sampleFor({ basedOn: it.textTool === 'text.onPath' ? 1 : 3 }, ar), big);
  if (it.icon && !it.tile.thumb) return h('div', { class: 'st-thumb icon' }, icon(it.icon, big ? 'lg' : ''));
  // v0.73: a background, big, is the real background (the palette card's still frame) — not colour bars
  if (big && it.tile.tool === 'design.background') {
    const PC = require('./paletteCard');
    const args = PC.cardArgs(it.tile, s.args && s.args['design.background'], require('./studio/bgComposer').fullLook(it.tile));
    const widgets = require('./widgets');
    const canvas = h('canvas', { class: 'st-thumb big', 'aria-hidden': 'true', 'data-key': `cc-bghero|${it.key}|${args.style}|${args.palette}` });
    return widgets.animated(canvas, () => { const { c, W, H } = widgets.prep(canvas); require('./bgDraw').bgFrame(c, W, H, args, { width: 1600, height: 900 }, 0, false); }, { still: true });
  }
  const L = lib();
  if (big && it.tile.tool === 'design.template') return L.thumbEl(L.tileThumb(app, it.tile), 'big', L.brandedArgs(app, argsOf(app, 'design', it))); // your words and colours
  return L.thumbEl(L.tileThumb(app, it.tile), big ? 'big' : '');
}
function itemSquare(app, s, page, it, on, o) {
  const latinOnly = it.preset && !it.preset.arabicSafe && ((s.ctx && s.ctx.layers) || []).some((l) => hasArabic(l.text));
  return h('button', {
    class: `cc-sq cc-item ${on ? 'on' : ''} ${o && o.small ? 'small' : ''}`, 'data-key': `cc-i-${it.key}`, 'aria-pressed': String(on),
    title: `${it.label}${latinOnly ? ' — letter by letter: Arabic letters would come apart (pick an ع preset)' : ''}\nClick: pick · double-click: apply now${it.page && studio.byId(it.page) ? ' · right-click: its library' : ''}`,
    onclick: () => pick(app, page, it), ondblclick: (e) => { e.preventDefault(); pick(app, page, it); apply(app, it, page); },
    oncontextmenu: it.page && studio.byId(it.page) ? (e) => { e.preventDefault(); app.go(it.page); } : undefined
  }, h('span', { class: 'cc-item-thumb' }, thumbOf(app, it, s)), h('span', { class: 'cc-item-name' }, it.label),
  (it.preset && it.preset.arabicSafe) || (it.titleT && it.titleT.arabicSafe) ? h('span', { class: 'cc-item-badge', title: 'By words / lines — keeps Arabic letters joined' }, 'ع') : null,
  latinOnly ? h('span', { class: 'cc-item-badge warn', title: 'Letter by letter — not for Arabic' }, 'Aa') : null);
}
function linkSquare(app, id, label) {
  const sec = studio.byId(id);
  return h('button', { class: 'cc-sq cc-link', 'data-key': `cc-ln-${id}`, title: `Open ${label}`, onclick: () => app.go(id) }, icon(sec ? sec.icon : ({ counter: 'counter' })[id] || 'chev', ''), h('span', {}, label), icon('chev', 'xs cc-link-chev'));
}

/** v1.8: a page's one big way into its own composer (the Number Counter): a sample of what it makes, its name, what it does. */
function bigLink(app, [id, label, sub]) {
  const sample = id === 'counter' ? require('../../features/quick/counterFormat').format(50000, { currency: 'sar' }) : '';
  return h('button', { class: 'cc-sq cc-big', 'data-key': `cc-big-${id}`, title: `Open ${label}`, onclick: () => app.go(id) },
    sample ? h('span', { class: 'cc-big-sample', 'aria-hidden': 'true' }, sample) : null,
    h('span', { class: 'cc-big-t' }, h('b', {}, label), h('span', {}, sub)), icon('chev', 'sm cc-big-chev'));
}

/** The hero: the picked item, big, with its name. */
function hero(app, s, page, it) {
  if (!it) return null;
  const drag = page === 'text' ? stageDragOf(app, it) : null;
  return h('div', { class: 'cc-sq cc-hero cc-page-hero', 'data-key': `cc-ph-${page}` },
    drag ? h('div', { class: 'cc-stage-drag', 'data-key': `cc-sd-${it.key}`, title: `${drag.hint}\nDouble-click: apply now`, onpointerdown: (e) => { if (e.button === 0) drag.start(e, e.currentTarget); }, ondblclick: (e) => { e.preventDefault(); apply(app, it, page); } }, h('span', { class: 'cc-stage-hint' }, drag.hint, h('b', { class: 'cc-stage-val' }, ''))) : null,
    h('button', { class: 'cc-hero-hit', 'data-key': `cc-ph-hit-${page}`, title: `${it.label}\nDouble-click: apply now`, ondblclick: (e) => { e.preventDefault(); apply(app, it, page); } },
      h('span', { class: 'cc-hero-art' }, thumbOf(app, it, s, true)),
      h('span', { class: 'cc-hero-cap' }, h('span', { class: 'cc-hero-name' }, it.label), h('span', { class: 'cc-hero-sub' }, it.section ? it.section.label : page === 'text' ? (it.preset ? `${it.preset.kind === 'out' ? 'Out' : 'In'} · ${it.preset.duration || 1} s${it.preset.arabicSafe ? ' · Arabic-safe' : ''}` : it.titleT ? require('./textTitles').sub(it.titleT, it.tile.args) : it.key === 'quick/typewriter' ? 'Types the text · Arabic stays joined' : it.textTool ? require('./textToolsUi').sub(it) : 'Text') : ''))));
}

/** v1.16: the number a drag on the Text page's preview sets — a tool's own (textToolsUi DRAGS) or the distance of a move. */
function stageDragOf(app, it) {
  if (it.textTool) return require('./textToolsUi').stageDrag(app, it);
  if (!it.preset && !it.titleT) return null;
  const TT = require('./textTitles'), a = it.tile.args;
  const save = (v) => {
    if (it.titleT) { const all = app.services.store.get(TT.KEY_T, {}) || {}; const tune = Object.assign({}, all.tune || {}); tune[it.titleT.id] = Object.assign({}, tune[it.titleT.id] || {}, { distance: v }); app.services.store.set(TT.KEY_T, Object.assign(all, { tune })); }
    else { const all = app.services.store.get(TT.KEY_A, {}) || {}; all[it.preset.id] = Object.assign({}, all[it.preset.id] || {}, { distance: v }); app.services.store.set(TT.KEY_A, all); }
    app.render();
  };
  return { hint: 'drag ↔ on the text: distance', start(e, el) {
    require('./scrub').track(e, { el, marks: [el], v0: a.distance === undefined ? 100 : a.distance, vert: false, per: 0.6, factor: (m) => (m.shiftKey ? 4 : (m.ctrlKey || m.metaKey) ? 0.25 : 1),
      value: (v) => Math.round(Math.max(0, Math.min(300, v))), live: (v) => { const b = el.querySelector('.cc-stage-val'); if (b) b.textContent = ` ${v}%`; }, commit: save, click: () => {} });
  } };
}

/** v1.16 the Text tab's big choice: In · Out · Titles (the owner: "the switch was a tiny thing in a corner") */
function textKinds(app, s) {
  const cur = (s.ccText && s.ccText.kind) || 'title';
  return h('div', { class: 'tx-kinds', role: 'radiogroup', 'aria-label': 'In, out or a whole title', 'data-key': 'tx-kinds' }, [['in', 'In', 'Text animations that bring text in'], ['out', 'Out', 'Text animations that take text out'], ['title', 'Titles · In + Out', 'A whole title: it comes in, holds and leaves']].map(([id, l, title]) => h('button', {
    class: 'tx-kind', role: 'radio', 'aria-checked': String(cur === id), 'data-key': `cc-tk-${id}`, title, onclick: () => app.state.set({ ccText: { kind: id, fam: 'All' } }) }, l)));
}
/** v1.16 Tools: every text tool in one toolbar, an icon and a name each */
function toolbar(app, s, page, g, it) {
  return h('div', { class: 'tx-toolbar', role: 'radiogroup', 'aria-label': 'Text tools', 'data-key': 'tx-toolbar' }, g.items.map((x) => h('button', {
    class: 'tx-tool', role: 'radio', 'aria-checked': String(!!(it && it.key === x.key)), 'data-key': `cc-i-${x.key}`, title: `${x.label}\nClick: pick · double-click: apply now`,
    onclick: () => pick(app, page, x), ondblclick: (e) => { e.preventDefault(); pick(app, page, x); apply(app, x); } }, icon(x.toolIcon || x.icon || 'type', 'sm'), h('span', {}, x.label))));
}
/** v1.16 a family filter: one line of chips */
function families(app, s, g) {
  return h('div', { class: 'tx-fams', role: 'radiogroup', 'aria-label': 'Family', 'data-key': `tx-fams-${g.id}` }, g.families.map((f) => h('button', {
    class: 'tx-fam', role: 'radio', 'aria-checked': String(g.fam === f), 'data-key': `tx-fam-${f}`, onclick: () => app.state.set((x) => ({ ccText: Object.assign({}, x.ccText, { fam: f }) })) }, f)));
}

/** A page's content: the hero, then its groups. */
function render(app, s, page, o) {
  const it = pickedOf(app, page, s, o);
  const groups = groupsFor(app, page, s, o);
  const TT = page === 'text' && it ? require('./textTitles') : null;
  const tune = TT ? (it.titleT ? TT.titleTune(app, s, it) : it.preset ? TT.presetTune(app, s, it) : it.key === 'quick/typewriter' ? TT.typeTune(app, s, it) : it.textTool ? require('./textToolsUi').tune(app, s, it) : null) : null;
  if (page === 'text') {
    // v1.16: Animate — the big choice, the preview, its options, then the squares by family; Tools — the toolbar first
    const bar = groups.find((g) => g.toolbar);
    return [bar ? toolbar(app, s, page, bar, it) : textKinds(app, s), hero(app, s, page, it), tune, groups.filter((g) => !g.toolbar).map((g) => h('section', { class: 'cc-group tx-group', 'data-key': `cc-g-${g.id}`, 'aria-label': g.label },
      h('div', { class: 'cc-cap cc-cap-row' }, h('span', {}, g.label), g.more ? h('button', { class: 'cc-more', 'data-key': `cc-more-${g.id}`, title: 'All text presets', onclick: () => app.go(g.more) }, 'All', icon('chev', 'xs')) : null),
      g.families && g.families.length > 2 ? families(app, s, g) : null,
      h('div', { class: 'cc-items compact' }, g.items.map((x) => itemSquare(app, s, page, x, it && it.key === x.key, { small: true })))))];
  }
  return [hero(app, s, page, it), page === 'design' && it ? templateTune(app, it) : tune, groups.map((g) => h('section', { class: 'cc-group', 'data-key': `cc-g-${g.id}`, 'aria-label': g.label },
    h('div', { class: 'cc-cap cc-cap-row' }, h('span', {}, g.label),
      g.switcher === 'text' ? h('div', { class: 'cc-seg cc-seg-mini three', role: 'radiogroup', 'aria-label': 'In, out or a whole title' }, [['in', 'In'], ['out', 'Out'], ['title', 'Titles']].map(([id, l]) => h('button', { class: 'cc-segb', role: 'radio', 'data-key': `cc-tk-${id}`, title: { in: 'Text animations that bring text in', out: 'Text animations that take text out', title: 'A whole title: it comes in, holds and leaves — one Motion Ease, an optional accent sweep' }[id], 'aria-checked': String(((s.ccText && s.ccText.kind) || 'in') === id), onclick: () => app.state.set({ ccText: { kind: id } }) }, l))) : null,
      g.more ? h('button', { class: 'cc-more', 'data-key': `cc-more-${g.id}`, title: `All in ${(studio.byId(g.more) || {}).label || g.more}`, onclick: () => app.go(g.more) }, 'All', icon('chev', 'xs')) : null),
    g.big ? bigLink(app, g.big)
      : g.links ? h('div', { class: 'cc-links' }, g.links.map(([id, label]) => linkSquare(app, id, label)))
        : h('div', { class: `cc-items ${g.small ? 'small' : ''}` }, g.items.map((x) => itemSquare(app, s, page, x, it && it.key === x.key, g)))))];
}

/** The bar under a page: what the picked item will do (its tool's card), and Apply. */
function pickBar(app, s, page, o) {
  const it = pickedOf(app, page, s, o);
  if (!it) return null;
  const L = lib();
  const tool = app.services.registry.get(it.tile.tool);
  const args = argsOf(app, page, it);
  const rd = L.readiness(app, it.tile, args);
  let line = rd.ok ? null : rd.hint, warn = false;
  if (!line && tool && s.ctx) {
    try { const c = require('../../core/toolcard').card(tool, args, s.ctx, app.services); warn = !!(c.warnings && c.warnings[0]); line = (c.warnings && c.warnings[0]) || (c.target ? `on ${c.target}` : null) || c.purpose || null; } catch (e) { line = null; }
  }
  // a description may be shortened (its full text is the tooltip) — never a name (NO_CUT_NAMES)
  const full = line;
  if (line && line.length > 90) line = `${line.slice(0, 88).replace(/\s+\S*$/, '')}…`;
  return require('./pageBar').bar(app, s, { key: `cc-pick-${page}`, btn: 'cc-pick-apply', aria: 'Picked', spec: { tool: it.tile.tool, args, label: it.label }, rd, line, full, warn, run: (o) => apply(app, it, page, o) });
}

/** The page tabs under the head. */
function tabs(app, s, kind) {
  const cur = pageOf(app);
  const fit = fitsPage(kind);
  return h('nav', { class: 'cc-pages', 'data-key': 'cc-pages', role: 'tablist', 'aria-label': 'Control pages' }, PAGES.map((p, i) => h('button', {
    class: `cc-tab ${cur === p.id ? 'on' : ''}`, role: 'tab', 'data-key': `cc-tab-${p.id}`, 'aria-selected': String(cur === p.id),
    title: `${p.hint}${fit === p.id && cur !== p.id ? ' — fits what you selected' : ''} · Ctrl+${i + 1}`,
    onclick: () => { app.services.store.set(PAGE_KEY, p.id); app.render(); }
  }, icon(p.icon, 'sm'), h('span', {}, p.label), fit === p.id && cur !== p.id ? h('span', { class: 'ae-dot', 'aria-hidden': 'true' }) : null)));
}

module.exports = { TEXT_SIDE, textSide, TEXT_SAMPLE, sampleText, PAGES, PAGE_KEY, pageOf, fitsPage, groupsFor, itemsOf, pickedOf, argsOf, render, pickBar, tabs };
