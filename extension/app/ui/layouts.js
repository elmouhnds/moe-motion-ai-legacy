'use strict';
/**
 * The panel's one style: Control (v1.24, the owner - docs/features/ONE_STYLE.md). Bento, Glass and MOE went the way of the
 * styles retired before them: a panel that had one opens in Control. This file is what surrounds a page: the header, the
 * sidebar (its menus and the whole Quick Bar) and its pop-over.
 */
const { h, icon } = require('./dom');
const art = require('./art');
const AE = require('./layoutParts');

/** The panel's style (the class the CSS hangs on), and the ones a saved setting may still name. */
const STYLE = 'control';
const RETIRED = ['ae', 'studio', 'hub', 'bar', 'workspace', 'apple', 'bento', 'glass', 'moe'];

/* ---------- pieces ---------- */
/** v1.24.2: this read `update.info`, gone since v1.23 - with an update waiting, the full panel could not draw at all. */
function updateChip(app, s) {
  const items = (s.update || {}).phase === 'available' ? s.update.items || [] : [], x = items.find((i) => i.product === app.services.updater.product) || items[0];
  return x ? h('button', { class: 'hdr-update', title: `Update ${x.name} to ${x.update.version}`, onclick: () => app.go('settings') }, icon('download', 'sm'), h('span', { class: 'label' }, x.update.version)) : null;
}
function header(app, title, extra, menuBtn) {
  const s = app.state.get();
  const seen = app.services.settings.get().ui.seenVersion === app.services.version;
  if (menuBtn) {
    // Classic: like any AE panel — title, then the ≡ panel menu (What's new, shortcuts, pie, settings…)
    if (!seen) menuBtn.classList.add('dot');
    return h('div', { class: 'hdr lay-hdr ae-hdr' },
      h('button', { class: 'lay-logo', title: `MOE Motion AI ${app.services.version} — About`, 'aria-label': 'About MOE Motion AI', onclick: () => app.state.set({ modal: 'about' }), html: art.logo(18) }),
      h('div', { class: 'title' }, title), extra || null, h('span', { class: 'spacer' }),
      updateChip(app, s),
      h('button', { class: 'icon-btn', title: 'History (undo MOE changes)', 'aria-label': 'History', 'aria-pressed': String(s.view === 'history'), onclick: () => app.go('history') }, icon('history', 'sm')),
      menuBtn);
  }
  return h('div', { class: 'hdr lay-hdr' },
    h('button', { class: 'lay-logo', title: `MOE Motion AI ${app.services.version} — About`, 'aria-label': 'About MOE Motion AI', onclick: () => app.state.set({ modal: 'about' }), html: art.logo(18) }),
    h('div', { class: 'title' }, title),
    extra || null,
    h('span', { class: 'spacer' }),
    updateChip(app, s),
    h('button', { class: `icon-btn hdr-new ${seen ? '' : 'dot'}`, title: "What's new", 'aria-label': "What's new", onclick: () => app.state.set({ modal: 'whatsnew' }) }, icon('gift', 'sm')),
    h('button', { class: 'icon-btn', title: 'History', 'aria-label': 'History', 'aria-pressed': String(s.view === 'history'), onclick: () => app.go('history') }, icon('history', 'sm')),
    h('button', { class: `icon-btn ${(s.update || {}).phase === 'available' ? 'has-dot' : ''}`, title: 'Settings', 'aria-label': 'Settings', 'aria-pressed': String(s.view === 'settings'), onclick: () => app.go('settings') }, icon('gear', 'sm')),
    h('button', { class: 'icon-btn hdr-pie', title: 'Pie menu (hold Q, or hold the right mouse button)', 'aria-label': 'Pie menu', onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); app.openPie(r.left + r.width / 2, r.bottom + 120, { mode: 'click' }); } }, icon('pie', 'sm')),
    h('button', { class: 'search-btn', title: 'Search tools (Ctrl+K)', 'aria-label': 'Search tools', onclick: () => require('./palette').open(app) }, icon('search', 'sm'), h('span', { class: 'label' }, 'Search'), h('span', { class: 'kbd' }, 'Ctrl K')));
}
/* ---------- MOE: the sidebar's menus ---------- */
/*
 * v0.45 (docs/features/NO_REPEATS.md): ten menus "by object" were the tabs again (each tab already has its tools,
 * a ▾ quick menu and the selection dot) — removed.
 * v0.46 (docs/features/SIDEBAR_MENUS.md, owner: "menus as important as Select deserve to sit under it"): a sidebar
 * menu is ONE job a motion designer does many times a day from any tab, with variants that read as labelled rows
 * (never a whole tab). In the order of the work: pick the layers → link them → animate in / out → keep them alive.
 * Each row is a family side by side (Fade: In · Out), so opposites never sit apart.
 */
const ROW = (label, refs, short) => [label, refs, short];
const MENUS = [
  // v0.44 (FIND_FAST): Select - the Selector's everyday filters, one click each (Shift / Alt; the rest on its page)
  { id: 'Select', icon: 'cursor', title: 'every filter, one click (Shift adds, Alt removes)', keys: true, rows: [
    ROW('Type', ['quick:selText', 'quick:selShape', 'quick:selSolid', 'quick:selNull', 'quick:selPrecomp', 'quick:selFootage', 'quick:selAdjust', 'quick:selCamLight'], ['Text', 'Shapes', 'Solids', 'Nulls', 'Pre-Comps', 'Footage', 'Adjustment', 'Cam & Light']),
    ROW('Same', ['quick:selSameType', 'quick:selSameSource', 'quick:selSameLabel', 'quick:selSameName'], ['Type', 'Source', 'Label', 'Name']),
    ROW('Comp', ['quick:selAll', 'quick:selInvert', 'quick:selNone', 'quick:selBack'], ['All', 'Invert', 'None', 'Back'])], open: [['select', 'Search, labels, comps, project']] },
  { id: 'Parent & Link', icon: 'link', title: 'parent to a null or as a chain, follow with delay or stare', rows: [
    ROW('Parent', ['quick:parentNull', 'quick:k_parent'], ['To Null', 'Chain']),
    ROW('Follow', ['quick:k_delay', 'quick:k_stare'], ['Delay', 'Stare'])], open: [] },
  { id: 'In / Out', icon: 'fadeIn', title: 'the everyday entrances and exits, In and Out side by side, and Draw On', rows: [
    ROW('Fade', ['tile:animate/fadeIn', 'tile:animate/fadeOut'], ['In', 'Out']),
    ROW('Pop', ['tile:animate/popIn', 'tile:animate/popOut'], ['In', 'Out']),
    ROW('Slide', ['tile:animate/inRL', 'tile:animate/inBT', 'tile:animate/outRL', 'tile:animate/outTB'], ['In ←', 'In ↑', 'Out ←', 'Out ↓']),
    ROW('Spin', ['tile:animate/spinIn', 'tile:animate/spinOut'], ['In', 'Out']),
    ROW('Draw', ['tile:animate/trimDraw', 'tile:animate/trimErase', 'tile:animate/trimTravel', 'tile:animate/trimBoth'], ['On', 'Erase', 'Travel', 'Both'])], open: [['animate', 'All motion presets']] },
  { id: 'Loop', icon: 'repeat', title: 'loop the keys, or keep a layer alive (wiggle, float, pendulum, pulse)', rows: [
    ROW('Loop', ['tile:expressions/x-loopCycle', 'tile:expressions/x-loopPingPong', 'tile:expressions/x-loopOffset', 'tile:expressions/x-loopInOut'], ['Cycle', 'Ping-Pong', 'Offset', 'In + Out']),
    ROW('Idle', ['tile:expressions/x-wiggle', 'tile:expressions/x-float', 'tile:expressions/x-pendulum', 'tile:expressions/x-pulse'], ['Wiggle', 'Float', 'Pendulum', 'Pulse'])], open: [['expressions', 'All expressions']] },
  // v0.53 (owner: "a list like Guides — the famous guides and the social-media safe zones"): set up every new comp
  { id: 'Guides', icon: 'guides', title: 'composition lines, broadcast safe, the safe zones of TikTok / Reels / Shorts / Stories', rows: [
    ROW('Lines', ['tile:layout/gpCenter', 'tile:layout/thirds', 'tile:layout/gpGolden', 'tile:layout/g12'], ['Centre', 'Thirds', 'Golden', '12 Col']),
    ROW('Safe', ['tile:layout/gpTv', 'tile:layout/safe', 'tile:layout/gpClear'], ['TV Safe', 'Margins', 'Clear']),
    ROW('Social', ['tile:layout/gpTiktok', 'tile:layout/gpReels', 'tile:layout/gpShorts', 'tile:layout/gpStories'], ['TikTok', 'Reels', 'Shorts', 'Stories'])], open: [['layout', 'All guides & grids']] }
];
MENUS.forEach((m) => { m.refs = m.rows.flatMap((rw) => rw[1]); });
function menuPopover(app, st) {
  const m = MENUS.find((x) => x.id === st.id);
  if (!m) return null;
  const close = () => app.state.set({ layMenu: null });
  return h('div', { class: 'overlay qb-overlay', onmousedown: (e) => { if (e.target.classList.contains('overlay')) close(); } },
    h('div', { class: 'lay-drop', role: 'menu', 'aria-label': `${m.id} tools`, style: Object.assign({ top: `${st.top}px`, maxWidth: `${Math.min(440, st.maxW)}px` }, st.right != null ? { right: `${st.right}px` } : { left: `${st.left}px` }), onclick: (e) => { if (e.target.closest && e.target.closest('button')) close(); } },
      h('div', { class: 'lay-rows' }, m.rows.map((rw) => AE.subRow(app, rw))),
      m.keys ? h('div', { class: 'lay-drop-keys' }, AE.keysHint()) : null,
      m.open.length ? h('div', { class: 'lay-drop-open' }, m.open.map(([id, label]) => h('button', { class: 'btn ghost sm', 'data-key': `o-${id}`, onclick: () => app.go(id) }, icon('chev', 'xs'), label))) : null));
}

let railDrag = null;
/** The sidebar: the menus, then every Quick Bar shortcut - icons only, so the page stays wide (names in tooltips). */
function rail(app, s) {
  const qb = require('./quickbar');
  const openMenu = (m, el) => {
    if (s.layMenu && s.layMenu.id === m.id) { app.state.set({ layMenu: null }); return; }
    const r = el.getBoundingClientRect(), box = qb.fixedBox(el.closest('.app') || document.body);
    const left = Math.round(r.right - box.left + 4);
    app.state.set({ layMenu: { id: m.id, top: Math.max(4, Math.min(Math.round(r.top - box.top), Math.round(box.height - 260))), left, right: null, maxW: Math.max(220, Math.round(box.width - left - 6)) } });
  };
  const menuBtn = (m) => h('button', {
    class: 'rail-btn', 'data-key': `rm-${m.id === 'Select' ? 'Select' : m.id.replace(/[^A-Za-z]+/g, '')}`, 'aria-label': `${m.id} menu`, 'aria-haspopup': 'true', 'aria-expanded': String(!!(s.layMenu && s.layMenu.id === m.id)),
    title: `${m.id} — ${m.title}`, onclick: (e) => openMenu(m, e.currentTarget)
  }, icon(m.icon, 'sm'), h('span', { class: 'rail-more', 'aria-hidden': 'true' }, '›'));
  // v0.26: drag a shortcut onto another to reorder the Quick Bar (saved; same order everywhere)
  const moveTo = (id, beforeId) => { const ids = qb.barIds(app).filter((x) => x !== id); const at = ids.indexOf(beforeId); ids.splice(at < 0 ? ids.length : at, 0, id); app.services.store.set('quick-bar', ids); app.render(); };
  const shortcut = (a) => h('button', {
    class: 'rail-btn', 'data-key': `rq-${a.id}`, 'aria-label': a.label, title: `${a.label}${a.mods ? `\n${require('../../features/quick/bar').modsHint(a)}` : ''}\nRight-click: options · drag to reorder`, disabled: !!s.running, draggable: 'true',
    ondragstart: (e) => { railDrag = a.id; try { e.dataTransfer.setData('text/plain', a.id); e.dataTransfer.effectAllowed = 'move'; } catch (_) { /* old CEP */ } },
    ondragover: (e) => { if (railDrag && railDrag !== a.id) { e.preventDefault(); e.currentTarget.classList.add('drop-before'); } },
    ondragleave: (e) => e.currentTarget.classList.remove('drop-before'),
    ondrop: (e) => { e.preventDefault(); e.currentTarget.classList.remove('drop-before'); const id = railDrag; railDrag = null; if (id && id !== a.id) moveTo(id, a.id); },
    ondragend: () => { railDrag = null; },
    onclick: (e) => (e.altKey && !a.mods ? qb.openOptions(app, a) : qb.run(app, a, e)), oncontextmenu: (e) => { e.preventDefault(); qb.openOptions(app, a); }
  }, icon(a.icon || 'bolt', 'sm'));
  // v0.82 (LAYOUT_PLAN.md): the shortcuts read as groups — a thin line after the ten Everyday slots, and where one
  // kind of shortcut ends and the next begins (the bar is in YOUR order)
  const out = []; let last = null;
  qb.barIds(app).map(qb.byId).filter(Boolean).forEach((a, i) => {
    if (i === 10 || (i > 10 && a.group !== last)) out.push(h('div', { class: 'rail-sep rail-gsep', 'data-key': i === 10 ? 'rg-sep-more' : `rg-sep-${i}`, 'aria-hidden': 'true' }));
    last = a.group;
    out.push(shortcut(a));
  });
  return h('nav', { class: 'moe-rail', 'data-key': 'moe-rail', 'aria-label': 'Shortcuts' },
    MENUS.map(menuBtn),
    h('div', { class: 'rail-sep', 'aria-hidden': 'true' }),
    out,
    h('button', { class: 'rail-btn rail-edit', 'data-key': 'rail-edit', 'aria-label': 'Customize shortcuts', title: 'Add, remove or reorder shortcuts (Quick Bar editor)', onclick: () => app.go('quick') }, icon('edit', 'sm')));
}

/** The full panel's parts: { top[], title, titleExtra, content, bottom, side, overlay, header }. */
function build(app, s, body) {
  const parts = require('./layoutControl').build(app, s, body);
  parts.side = rail(app, s);
  parts.overlay = s.layMenu ? menuPopover(app, s.layMenu) : parts.overlay;
  parts.header = header(app, parts.title, parts.titleExtra, parts.menuBtn);
  return parts;
}

module.exports = { STYLE, RETIRED, build, MENUS, rail };
