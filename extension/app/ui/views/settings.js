'use strict';
const { h, icon } = require('../dom');
const theme = require('../theme');
const { PRICES } = require('../../../core/ai/cost');
const { SCOPES } = require('../../../core/permissions');

const SCOPE_LABEL = {
  read: 'Read project', 'modify.keyframes': 'Change keyframes', 'modify.layers': 'Change layers',
  'modify.expressions': 'Change expressions', 'modify.effects': 'Change effects', 'network.ai': 'Send context to Claude'
};

function seg(options, value, onPick) {
  return h('div', { class: 'seg' }, options.map(([v, l]) => h('button', { 'aria-pressed': String(v === value), onclick: () => onPick(v) }, l)));
}

function render(app) {
  const st = app.services.settings.get();
  const s = app.state.get();
  const key = s.keyStatus || {};
  const upd = (patch) => { app.services.settings.update(patch); app.render(); };
  const keyInput = h('input', { class: 'txt', type: 'password', 'aria-label': 'Claude API key', placeholder: key.stored ? '•••••••• saved' : 'sk-ant-…', autocomplete: 'off', spellcheck: 'false' });

  const updUi = (patch) => { app.services.settings.update({ ui: patch }); app.applyAppearance(); app.render(); };
  const hiddenSections = st.ui.hiddenSections || [];
  const studio = require('../studio/sections');
  const presets = app.services.presets.list();

  // v1.12 (app/ui/scope.js — the owner: "each plugin's settings: what belongs there, what is extra"): a MOE plugin
  // shows only what it uses — its updates, its look, its presets, a Claude key only where it has a Claude feature
  const SC = require('../scope'), P = SC.pluginOf(app);
  if (P) return pluginSettings(app, st, P, SC, keyInput, key);
  return h('div', { class: 'view' },
    require('../licenceSheet').row(app),
    updatesSection(app, st),
    h('div', { class: 'section-h' }, 'Appearance'),
    h('div', { class: 'set-group' },
      h('div', { class: 'field' }, h('label', {}, 'Theme'), seg(theme.THEMES, st.ui.theme || 'auto', (v) => updUi({ theme: v }))),
      h('div', { class: 'field' }, h('label', {}, 'Accent'), h('div', { class: 'accent-row', role: 'radiogroup', 'aria-label': 'Accent colour' },
        theme.ACCENTS.map(([id, label, hex]) => h('button', { class: `accent-sw ${(st.ui.accent || 'moe') === id ? 'on' : ''}`, role: 'radio', 'aria-checked': String((st.ui.accent || 'moe') === id), title: label, 'aria-label': label, style: { background: hex }, onclick: () => updUi({ accent: id }) })))),
      h('div', { class: 'field' }, h('label', {}, 'Motion'), seg([['calm', 'Calm'], ['full', 'Full'], ['reduced', 'Off']], st.ui.motion || 'calm', (v) => updUi({ motion: v }))),
      h('div', { class: 'field' }, h('label', {}, 'Headings'), seg([['display', 'Alexandria'], ['system', 'System']], st.ui.headings || 'display', (v) => updUi({ headings: v }))),
      h('div', { class: 'field' }, h('label', {}, 'Tiles'), seg([['auto', 'Auto'], ['comfortable', 'Large'], ['compact', 'Compact']], st.ui.tiles || 'auto', (v) => { app.services.settings.update({ ui: { tiles: v } }); app.applyDensity(); app.render(); })),
      h('div', { class: 'field' }, h('label', {}, 'Splash on start'), h('button', { class: 'toggle', role: 'switch', 'aria-label': 'Splash on start', 'aria-checked': String(st.ui.splash !== false), onclick: () => updUi({ splash: st.ui.splash === false }) }))),

    pieSection(app, st),

    h('div', { class: 'section-h' }, 'My Presets'),
    h('div', { class: 'set-group' },
      h('div', { class: 'why' }, `${presets.length} preset${presets.length === 1 ? '' : 's'} saved. Packs are plain JSON (format "moe-presets") — share them with your team.`),
      h('div', { class: 'actions', style: { marginTop: '6px' } },
        h('button', { class: 'btn', disabled: !presets.length, onclick: () => app.exportPresets() }, icon('download', 'sm'), 'Export pack'),
        h('button', { class: 'btn', onclick: () => app.importPresets() }, icon('import', 'sm'), 'Import pack'))),

    h('div', { class: 'section-h' }, 'Claude API'),
    h('div', { class: 'set-group' },
      h('div', { class: 'field' }, h('label', {}, 'AI features'), h('button', { class: 'toggle', role: 'switch', 'aria-label': 'AI features', 'aria-checked': String(st.ai.enabled), onclick: () => upd({ ai: { enabled: !st.ai.enabled } }) })),
      h('div', { class: 'field' }, h('label', {}, 'API key'), keyInput),
      h('div', { class: 'field' }, h('label', {}, ''), h('div', { class: 'actions', style: { marginTop: 0 } },
        h('button', { class: 'btn', onclick: () => app.saveKey(keyInput.value) }, 'Save key'),
        key.stored ? h('button', { class: 'btn ghost danger', onclick: () => app.clearKey() }, 'Remove') : null,
        h('span', { class: 'why' }, key.stored ? (key.protection === 'dpapi' ? 'Encrypted with Windows DPAPI' : `Stored (${key.protection}) — not encrypted`) : 'Not set'))),
      h('div', { class: 'field' }, h('label', {}, 'Model'), h('select', { onchange: (e) => upd({ ai: { model: e.target.value } }) },
        Object.entries(PRICES).map(([id, p]) => h('option', { value: id, selected: id === st.ai.model }, `${p.label} · $${p.input}/$${p.output} per MTok`)))),
      h('div', { class: 'field' }, h('label', {}, 'Effort'), seg([['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], st.ai.effort, (v) => upd({ ai: { effort: v } }))),
      h('div', { class: 'field' }, h('label', {}, 'Monthly budget'), h('div', { class: 'slider-row' },
        h('input', { class: 'num', type: 'number', 'aria-label': 'Monthly budget in US dollars', min: 0, step: 1, value: st.ai.monthlyBudgetUSD, onchange: (e) => upd({ ai: { monthlyBudgetUSD: Math.max(0, Number(e.target.value) || 0) } }) }),
        h('span', { class: 'why' }, `USD · 0 = no limit · used this month $${app.services.cost.month().usd.toFixed(3)}`)))),

    h('div', { class: 'section-h' }, 'Permissions'),
    h('div', { class: 'set-group' },
      SCOPES.filter((x) => x !== 'read').map((scope) => h('div', { class: 'field' }, h('label', { title: scope }, SCOPE_LABEL[scope]),
        seg([['allow', 'Allow'], ['confirm', 'Ask'], ['deny', 'Off']], st.permissions[scope], (v) => upd({ permissions: { [scope]: v } })))),
      h('div', { class: 'why' }, 'Copilot changes always ask for approval, whatever is set here.')),

    h('div', { class: 'section-h' }, 'Performance'),
    h('div', { class: 'set-group' },
      h('div', { class: 'field' }, h('label', {}, 'Max layers read'), h('input', { class: 'num', type: 'number', 'aria-label': 'Max layers read', min: 10, max: 2000, value: st.limits.maxLayers, onchange: (e) => upd({ limits: { maxLayers: Math.min(2000, Math.max(10, Number(e.target.value) || 200)) } }) })),
      h('div', { class: 'field' }, h('label', {}, 'Layout'), seg([['auto', 'Auto'], ['compact', 'Compact'], ['expanded', 'Expanded']], st.ui.density, (v) => { upd({ ui: { density: v } }); app.applyDensity(); }))),

    h('div', { class: 'section-h' }, 'Data'),
    h('dl', { class: 'kv' }, h('dt', {}, 'Folder'), h('dd', {}, app.services.store.dataDir)),
    h('div', { class: 'actions pad' }, h('button', { class: 'btn', onclick: () => app.go('diagnostics') }, 'Diagnostics'),
      h('button', { class: 'btn ghost', onclick: () => app.state.set({ modal: 'about' }) }, icon('info', 'sm'), 'About'),
      h('button', { class: 'btn ghost', onclick: () => app.state.set({ modal: 'whatsnew' }) }, icon('gift', 'sm'), "What's new")));
}
/** v1.12: a MOE plugin's Settings — Updates · Appearance · its pie gestures · its presets · Claude (only where used) · Data. */
function pluginSettings(app, st, P, SC, keyInput, key) {
  if (P === 'quick') return h('div', { class: 'view' }, require('../quickSettings').page(app)); // v1.28 docs/features/QUICK_SETTINGS.md
  const upd = (patch) => { app.services.settings.update(patch); app.render(); };
  const updUi = (patch) => { app.services.settings.update({ ui: patch }); app.applyAppearance(); app.render(); };
  const pie = Object.assign({ holdQ: true, rightHold: true }, st.ui.pie);
  const setPie = (patch) => upd({ ui: { pie: Object.assign({}, pie, patch) } });
  const mine = app.services.presets.list().filter((x) => SC.has(app, x.toolId || x.tool));
  return h('div', { class: 'view' },
    require('../licenceSheet').row(app),
    updatesSection(app, st),
    h('div', { class: 'section-h' }, 'Appearance'),
    h('div', { class: 'set-group' },
      h('div', { class: 'field' }, h('label', {}, 'Theme'), seg(theme.THEMES, st.ui.theme || 'auto', (v) => updUi({ theme: v }))),
      h('div', { class: 'field' }, h('label', {}, 'Accent'), h('div', { class: 'accent-row', role: 'radiogroup', 'aria-label': 'Accent colour' },
        theme.ACCENTS.map(([id, label, hex]) => h('button', { class: `accent-sw ${(st.ui.accent || 'moe') === id ? 'on' : ''}`, role: 'radio', 'aria-checked': String((st.ui.accent || 'moe') === id), title: label, 'aria-label': label, style: { background: hex }, onclick: () => updUi({ accent: id }) })))),
      h('div', { class: 'field', title: 'Previews play under the mouse (Calm), always (Full) or not at all (Off)' }, h('label', {}, 'Motion'), seg([['calm', 'Calm'], ['full', 'Full'], ['reduced', 'Off']], st.ui.motion || 'calm', (v) => updUi({ motion: v })))),
    [
      h('div', { class: 'section-h' }, 'Pie'),
      h('div', { class: 'set-group' },
        h('div', { class: 'field', title: 'Hold Q over this plugin, point toward a slice, release' }, h('label', {}, 'Hold Q'), h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(pie.holdQ !== false), 'aria-label': 'Open the pie with the Q key', onclick: () => setPie({ holdQ: pie.holdQ === false }) })),
        h('div', { class: 'field', title: 'Hold the right mouse button over this plugin' }, h('label', {}, 'Right hold'), h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(pie.rightHold !== false), 'aria-label': 'Open the pie by holding the right mouse button', onclick: () => setPie({ rightHold: pie.rightHold === false }) })),
        h('div', { class: 'why' }, `The pie here holds ${SC.NAMES[P]}'s own tools for what you selected. Its shortcut anywhere in After Effects, My pie and After Effects' own commands are in MOE Quick Home.`))],
    [
      h('div', { class: 'section-h' }, 'My Presets'),
      h('div', { class: 'set-group' },
        h('div', { class: 'why' }, `${mine.length} preset${mine.length === 1 ? '' : 's'} of ${SC.NAMES[P]} saved. Packs are plain JSON (format "moe-presets") — share them with your team.`),
        h('div', { class: 'actions', style: { marginTop: '6px' } },
          h('button', { class: 'btn', disabled: !mine.length, onclick: () => app.exportPresets() }, icon('download', 'sm'), 'Export pack'),
          h('button', { class: 'btn', onclick: () => app.importPresets() }, icon('import', 'sm'), 'Import pack')))],
    SC.hasAI(P) ? [
      h('div', { class: 'section-h' }, 'Claude'),
      h('div', { class: 'set-group' },
        h('div', { class: 'why', style: { marginBottom: '6px' } }, `Used here by: ${SC.AI[P].map((id) => (app.services.registry.get(id) || { name: id }).name).join(' · ')}. Everything else works with no key.`),
        h('div', { class: 'field' }, h('label', {}, 'AI features'), h('button', { class: 'toggle', role: 'switch', 'aria-label': 'AI features', 'aria-checked': String(st.ai.enabled), onclick: () => upd({ ai: { enabled: !st.ai.enabled } }) })),
        h('div', { class: 'field' }, h('label', {}, 'API key'), keyInput),
        h('div', { class: 'field' }, h('label', {}, ''), h('div', { class: 'actions', style: { marginTop: 0 } },
          h('button', { class: 'btn', onclick: () => app.saveKey(keyInput.value) }, 'Save key'),
          key.stored ? h('button', { class: 'btn ghost danger', onclick: () => app.clearKey() }, 'Remove') : null,
          h('span', { class: 'why' }, key.stored ? (key.protection === 'dpapi' ? 'Encrypted with Windows DPAPI' : `Stored (${key.protection}) — not encrypted`) : 'Not set'))),
        h('div', { class: 'field' }, h('label', {}, 'Monthly budget'), h('div', { class: 'slider-row' },
          h('input', { class: 'num', type: 'number', 'aria-label': 'Monthly budget in US dollars', min: 0, step: 1, value: st.ai.monthlyBudgetUSD, onchange: (e) => upd({ ai: { monthlyBudgetUSD: Math.max(0, Number(e.target.value) || 0) } }) }),
          h('span', { class: 'why' }, `USD · 0 = no limit · used this month $${app.services.cost.month().usd.toFixed(3)}`))))] : null,
    h('div', { class: 'section-h' }, 'Data'),
    h('dl', { class: 'kv' }, h('dt', {}, 'Folder'), h('dd', {}, app.services.store.dataDir)),
    h('div', { class: 'actions pad' }, h('button', { class: 'btn', onclick: () => app.go('diagnostics') }, 'Diagnostics'),
      h('button', { class: 'btn ghost', onclick: () => app.state.set({ modal: 'about' }) }, icon('info', 'sm'), 'About'),
      h('button', { class: 'btn ghost', onclick: () => app.state.set({ modal: 'whatsnew' }) }, icon('gift', 'sm'), "What's new")));
}

/* ---------- Pie menu (v0.8) ---------- */
const SLOT_NAMES = ['1 · N', '2 · NE', '3 · E', '4 · SE', '5 · S', '6 · SW', '7 · W', '8 · NW'];
function pieSection(app, st) {
  const LOOKS = require('../quickLooks');
const actions = require('../actions');
  const pie = Object.assign({ mode: 'smart', mine: [], holdQ: true, rightHold: true }, st.ui.pie);
  const setPie = (patch) => { app.services.settings.update({ ui: { pie: Object.assign({}, pie, patch) } }); app.render(); };
  const cat = actions.catalog();
  const groups = [...new Set(cat.map((c) => c.group))];
  const mine = Array.from({ length: 8 }, (_, i) => pie.mine[i] || '');
  return [
    h('div', { class: 'section-h' }, 'Pie menu'),
    h('div', { class: 'set-group' },
      h('div', { class: 'why', style: { marginBottom: '6px' } }, 'Hold Q (or the right mouse button) over the panel, point toward an action and release. Tap Q to keep it open; 1–8 choose. Type in the centre to search MOE and After Effects — effects, animation presets, menu commands; Enter runs, Ctrl+Enter puts an effect on a new adjustment layer. ✕ or Esc cancels — nothing is forced.'),
      h('div', { class: 'field' }, h('label', {}, 'Anywhere in AE'), h('select', { 'aria-label': 'Shortcut that opens MOE Quick from anywhere in After Effects', onchange: (e) => { setPie({ globalKey: e.target.value }); if (app.applyQuickKey) app.applyQuickKey(); } },
        [['ctrl+alt+space', 'Ctrl+Alt+Space'], ['ctrl+shift+space', 'Ctrl+Shift+Space'], ['ctrl+alt+q', 'Ctrl+Alt+Q'], ['off', 'Off']].map(([v, l]) => h('option', { value: v, selected: (pie.globalKey || 'ctrl+shift+space') === v }, l)))),
      h('div', { class: 'why', style: { margin: '-2px 0 6px 84px' } }, `Opens MOE Quick — the pie and its search in a small window — over the timeline or the viewer, without clicking the panel (Windows; keep MOE Motion AI open somewhere). ${app.quickKey ? (app.quickKey.on ? `Listening: ${app.quickKey.label}.` : `Not listening: ${app.quickKey.reason}.`) : ''} Also: Window › Extensions › MOE Quick.`),
      h('div', { class: 'field' }, h('label', {}, 'Opens'), seg([['window', 'Own window'], ['panel', 'In the panel']], pie.globalTarget || 'window', (v) => setPie({ globalTarget: v }))),
      h('div', { class: 'why', style: { margin: '-2px 0 6px 84px' } }, (pie.globalTarget || 'window') === 'window'
        ? 'Own window: a small window with the pie in it, over the timeline or the viewer — wherever you are working. After Effects draws its frame, and a see-through one is not something CEP offers.'
        : 'In the panel: no second window at all — nothing to open, nothing to wait for — but it appears where MOE Motion AI is docked, and After Effects keeps the keyboard: pick with the mouse, or click the panel once for the search and 1–8.'),
      (pie.globalTarget || 'window') === 'window' ? [
        // v1.26.1: the full panel has MOE Quick's window too, and no Quick Home to choose its look in
        h('div', { class: 'field' }, h('label', {}, 'Look'), h('select', { 'data-key': 'set-pie-look', 'aria-label': 'Look of MOE Quick’s wheel', onchange: (e) => setPie({ look: e.target.value }) },
          LOOKS.LOOKS.map(([v, l]) => h('option', { value: v, selected: LOOKS.idOf(pie) === v }, l)))),
        h('div', { class: 'why', style: { margin: '-2px 0 6px 84px' } }, `${(LOOKS.LOOKS.find(([v]) => v === LOOKS.idOf(pie)) || [])[2]}.`),
        h('div', { class: 'field' }, h('label', {}, 'Bare'), h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(pie.bare !== false), 'aria-label': 'Show the pie with no window around it', onclick: () => { setPie({ bare: pie.bare === false }); if (app.applyQuickKey) app.applyQuickKey(); } })),
        h('div', { class: 'why', style: { margin: '-2px 0 6px 84px' } }, pie.bare !== false
          ? 'Bare: no frame, no title bar, no background — only the wheel, the search and its results, over whatever you are looking at. Turn it off to get an ordinary window back.'
          : 'Off: an ordinary window with its title bar, which you can drag and close like any other.')
      ] : null,
      h('div', { class: 'field' }, h('label', {}, 'Slices'), seg([['smart', 'Smart'], ['mine', 'My pie']], pie.mode, (v) => setPie({ mode: v }))),
      h('div', { class: 'why', style: { margin: '-2px 0 6px 84px' } }, pie.mode === 'smart' ? 'Smart: the eight actions follow what is selected — keyframes, text, shapes, one layer, several layers or nothing.' : 'My pie: the same eight actions every time, in the order below.'),
      h('div', { class: 'field' }, h('label', {}, 'Hold Q'), h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(pie.holdQ !== false), 'aria-label': 'Open the pie with the Q key', onclick: () => setPie({ holdQ: pie.holdQ === false }) })),
      h('div', { class: 'field' }, h('label', {}, 'Right hold'), h('button', { class: 'toggle', role: 'switch', 'aria-checked': String(pie.rightHold !== false), 'aria-label': 'Open the pie by holding the right mouse button', onclick: () => setPie({ rightHold: pie.rightHold === false }) })),
      pie.mode === 'mine' ? [
        h('div', { class: 'pie-slots' }, mine.map((ref, i) => h('label', {}, h('span', {}, SLOT_NAMES[i]),
          h('select', { 'aria-label': `Pie slot ${i + 1}`, onchange: (e) => { const next = mine.slice(); next[i] = e.target.value; setPie({ mine: next }); } },
            h('option', { value: '', selected: !ref }, '— empty —'),
            // v1.26: what the slice holds and this list does not (an effect or a preset chosen in MOE Quick Home)
            ref && !cat.some((c) => c.ref === ref) ? h('option', { value: ref, selected: true }, (actions.resolve(ref) || { label: ref }).label) : null,
            groups.map((g) => h('optgroup', { label: g }, cat.filter((c) => c.group === g).map((c) => h('option', { value: c.ref, selected: c.ref === ref }, c.label)))))))),
        h('div', { class: 'actions', style: { marginTop: '8px' } },
          h('button', { class: 'btn ghost', title: 'Copy the smart slices for the current selection into My pie', onclick: () => setPie({ mine: actions.slotsFor(app.state.get().ctx, { mode: 'smart' }) }) }, icon('wand', 'sm'), 'Start from the smart set'),
          h('button', { class: 'btn ghost', onclick: () => { const r = document.querySelector('.hdr-pie'); const b = r ? r.getBoundingClientRect() : { left: 200, width: 0, bottom: 100 }; app.openPie(b.left + b.width / 2, b.bottom + 140); } }, icon('pie', 'sm'), 'Try it'))] : null)];
}

/* ---------- Updates ---------- */
const KIND = {
  installer: ['Installed with the MOE installer', 'Updates replace this copy in place.'],
  'dev-link': ['Developer link (install-dev.ps1)', 'This copy follows the repository — update with git pull. The installer will unlink it.'],
  manual: ['Manual copy', 'Run the MOE installer once: it replaces manual copies so updates stay in one place.'],
  unknown: ['Preview / unknown', '']
};

/** v1.23.1: each plugin has its own news. The same words are shown once; different words say whose they are. */
function notesOf(items, mine) {
  const by = new Map();
  for (const x of [mine, ...items.filter((i) => i !== mine)]) if (x.update.notes) by.set(x.update.notes, (by.get(x.update.notes) || []).concat(x.name));
  if (!by.size) return null;
  return h('div', { class: 'upd-notes' }, [...by].map(([t, names]) => [by.size > 1 ? h('p', { class: 'upd-whose' }, names.join(' · ')) : null, t.slice(0, 1600).split('\n').map((l) => h('p', { dir: 'auto' }, l || '\u00a0'))]));
}

/** What the update is and where it stands — the same card in Settings and in the window that offers it. */
function updateCard(app, o = {}) {
  const u = app.state.get().update || { phase: 'idle' };
  const items = u.items || [];
  const pct = Math.round((u.progress || 0) * 100);
  const size = items.reduce((n, x) => n + x.update.size, 0);
  const mine = items.find((x) => x.product === app.services.updater.product) || items[0];
  const now = items.length > 0 && items.every((x) => app.services.updater.canLive(x)); // v1.24.9: with After Effects open
  const list = () => h('ul', { class: 'upd-items' }, items.map((x) => h('li', { 'data-key': x.product }, h('b', {}, x.name), h('span', { class: 'upd-ver' }, `${x.from} → ${x.update.version}`))));
  switch (u.phase) {
    case 'checking': return h('div', { class: 'upd-status' }, h('span', { class: 'spin' }), 'Checking…');
    case 'current': return h('div', { class: 'upd-status ok' }, icon('check', 'sm'), `You have the latest version (${app.services.version}).`);
    case 'none': return h('div', { class: 'upd-status' }, icon('info', 'sm'), 'No release has been published yet.');
    case 'available': return h('div', { class: 'upd-card' },
      list(),
      notesOf(items, mine),
      h('div', { class: 'why' }, `${(size / 1048576).toFixed(1)} MB · ${now ? 'takes a few seconds, After Effects stays open' : 'installs when you close After Effects'} · settings, presets and clients stay`),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', 'data-key': 'upd-go', onclick: () => app.updateNow() }, icon('download', 'sm'), 'Update'),
        o.window ? h('button', { class: 'btn ghost', 'data-key': 'upd-later', onclick: () => app.updateLater() }, 'Later') : null));
    case 'downloading': return h('div', { class: 'upd-card' }, h('div', { class: 'upd-h' }, h('span', { class: 'spin' }), h('b', {}, pct < 100 ? `Downloading… ${pct}%` : 'Downloaded. It installs when the panel is not in use.')), h('div', { class: 'upd-bar' }, h('span', { style: { width: `${pct}%` } })));
    case 'installing': return h('div', { class: 'upd-status' }, h('span', { class: 'spin' }), 'Installing…');
    case 'scheduled': return h('div', { class: 'upd-card' }, h('div', { class: 'upd-h ok' }, icon('check', 'sm'), h('b', {}, 'Ready — close After Effects when it suits you')),
      items.length ? list() : null,
      h('div', { class: 'why' }, 'The update installs by itself a few seconds after After Effects closes. Open it again and you have the new version.'));
    case 'error': return h('div', { class: 'upd-card' }, h('div', { class: 'upd-status err' }, icon('x', 'sm'), u.error),
      h('div', { class: 'actions' }, h('button', { class: 'btn', onclick: () => (items.length ? app.updateNow() : app.checkUpdates(true)) }, icon('refresh', 'sm'), 'Try again')));
    default: return null;
  }
}

function updatesSection(app, st) {
  const u = app.state.get().update || { phase: 'idle' };
  const info = app.services.updater.installInfo();
  const [kindLabel, kindNote] = KIND[info.kind] || KIND.unknown;
  const up = st.updates || {};
  const busy = u.phase === 'checking' || u.phase === 'downloading' || u.phase === 'installing';
  return h('div', {},
    h('div', { class: 'section-h' }, 'Updates'),
    h('div', { class: 'set-group' },
      h('div', { class: 'field' }, h('label', {}, 'Installed'), h('div', { class: 'upd-installed' }, h('b', {}, `${(() => { const SC = require('../scope'), P = SC.pluginOf(app); return P ? SC.NAMES[P] : 'MOE Motion AI'; })()} ${app.services.version}`), h('span', { class: 'why' }, kindLabel))),
      kindNote ? h('div', { class: 'why' }, kindNote) : null,
      h('div', { class: 'field' }, h('label', {}, 'Check on start'), h('button', { class: 'toggle', role: 'switch', 'aria-label': 'Check on start', 'aria-checked': String(up.autoCheck !== false), title: `New releases come from ${app.services.updater.server.replace(/^https:\/\/|\/$/g, '')}`, onclick: () => { app.services.settings.update({ updates: { autoCheck: up.autoCheck === false } }); app.render(); } }),
        up.lastCheck ? h('span', { class: 'why' }, `last checked ${new Date(up.lastCheck).toLocaleString()}`) : null),
      typeof up.trial === 'boolean' ? h('div', { class: 'field', 'data-key': 'upd-trial' }, h('label', {}, 'Trial versions'), h('button', { class: 'toggle', role: 'switch', 'aria-label': 'Trial versions', 'aria-checked': String(up.trial), title: 'New trial versions download and install by themselves', onclick: () => { app.services.settings.update({ updates: { trial: !up.trial } }); app.render(); } })) : null,
      typeof up.trial === 'boolean' ? h('div', { class: 'why', 'data-key': 'upd-trial-why' }, up.trial ? 'New trials install by themselves while you are not using the panel. After Effects stays open.' : 'Off: this computer gets released versions only.') : null,
      h('div', { class: 'actions', style: { marginTop: '6px' } },
        h('button', { class: 'btn', disabled: busy || info.kind === 'dev-link', onclick: () => app.checkUpdates(true) }, icon('refresh', 'sm'), 'Check now'),
        h('button', { class: 'btn ghost', disabled: info.kind === 'dev-link', onclick: () => app.installFromFile() }, icon('import', 'sm'), 'Install from file…')),
      updateCard(app)));
}

module.exports = { render, updatesSection, updateCard, notesOf };
