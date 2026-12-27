'use strict';
/* MOE Quick's own settings: the same card in the wheel's window and in its docked page. Nothing of another plugin. */
const { h, icon, morph } = require('./dom');
const K = require('./quickLooks'), X = require('./ccControls'), T = require('./theme'), P = require('./pie'), A = require('./actions'), Q = require('./quickPie');
const HOME = () => require('./views/quickHome');
const TABS = [['look', 'Look'], ['open', 'Shortcut'], ['slices', 'Slices'], ['about', 'About']];
const THEMES = [['auto', 'Auto', 'As After Effects', '#4a4a4a', '#1d1d1d'], ['black', 'Black', '', '#0b0b0b', '#1f1f1f'], ['dark', 'Dark', '', '#232323', '#383838'], ['midnight', 'Midnight', '', '#0f1524', '#27324d'], ['light', 'Light', '', '#f4f4f6', '#cfcfd6']];
const COMBOS = [['ctrl+shift+space', 'Ctrl Shift Space'], ['ctrl+alt+space', 'Ctrl Alt Space'], ['ctrl+alt+q', 'Ctrl Alt Q'], ['off', 'Off']];
const DEF = { theme: 'black', accent: 'moe', motion: 'calm', glass: 14 };
let host = null, tab = 'look', more = null, checked = 0, peek = 0;
const ui = (app) => app.services.settings.get().ui;
const own = (app) => Object.assign({}, DEF, ui(app).quick || {});
function wear(app) { const o = own(app); T.apply(Object.assign({}, ui(app), { theme: o.theme, accent: o.accent, motion: o.motion })); document.documentElement.style.setProperty('--qs-a', String(1 - o.glass / 100)); }
const set = (app, p) => { app.services.settings.update({ ui: { quick: Object.assign(own(app), p) } }); wear(app); app.render(); };
const pie = (app) => ui(app).pie || {};
const setPie = (app, p) => { app.services.settings.update({ ui: { pie: Object.assign({}, pie(app), p) } }); app.render(); };
const row = (name, ...c) => h('div', { class: 'qs-row' }, h('span', { class: 'qs-n' }, name), ...c);
const sw = (key, name, sub, on, tap) => h('button', { class: 'qs-sw', role: 'switch', 'aria-checked': String(on), 'data-key': `qs-${key}`, onclick: tap }, h('span', {}, name, sub ? h('small', {}, sub) : null), h('i', { 'aria-hidden': 'true' }));
const seg = (key, name, list, cur, pick) => h('div', { class: 'qs-seg', role: 'radiogroup', 'aria-label': name, 'data-key': `qs-${key}` }, list.map(([id, label]) => h('button', { role: 'radio', 'aria-checked': String(id === cur), 'data-key': `qs-${key}-${id}`, onclick: () => pick(id) }, label)));

function look(app) {
  const o = own(app), at = K.idOf(pie(app));
  return [
    h('div', { class: 'qs-looks', role: 'radiogroup', 'aria-label': 'Look of the wheel', 'data-key': 'qs-looks' }, K.LOOKS.map(([id, label, hint]) => h('button', { class: 'qh-look', role: 'radio', 'aria-checked': String(at === id), 'data-key': `qs-l-${id}`, title: hint, onclick: () => setPie(app, { look: id }) },
      h('span', { class: `qk-wheel look-${id} aiming` }, K.picture(id, 1), id === 'screen' ? h('i', { class: 'qh-tv' }, icon('play', 'xs')) : null), h('span', { class: 'qh-look-n' }, label)))),
    row('Theme', h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': 'Theme' }, THEMES.map(([id, label, hint, a, b]) => h('button', { class: `qs-th ${id}`, role: 'radio', 'aria-checked': String(o.theme === id), 'aria-label': label, title: hint ? `${label}: ${hint}` : label, 'data-key': `qs-t-${id}`, onclick: () => set(app, { theme: id }) }, h('i', { style: { background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` } })))), h('b', { class: 'qs-v' }, THEMES.find((x) => x[0] === o.theme)[1])),
    row('Colour', h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': 'Colour' }, T.ACCENTS.map(([id, label, hex]) => h('button', { class: 'qs-ac', role: 'radio', 'aria-checked': String(o.accent === id), 'aria-label': label.replace('MOE ', ''), title: label.replace('MOE ', ''), 'data-key': `qs-a-${id}`, onclick: () => set(app, { accent: id }) }, h('i', { style: { background: hex } }))))),
    X.slider('qs-glass', { label: 'See-through', unit: '%', value: o.glass, min: 0, max: 40, step: 1, reset: DEF.glass, title: 'How much of After Effects shows through the wheel', commit: (v) => { peek = Date.now() + 1100; set(app, { glass: Math.round(v) }); setTimeout(() => app.render(), 1150); } }),
    sw('motion', 'Animation', '', o.motion !== 'reduced', () => set(app, { motion: o.motion === 'reduced' ? 'calm' : 'reduced' }))
  ];
}
function opens(app) {
  const p = pie(app), key = p.globalKey || 'ctrl+shift+space', where = p.globalTarget || 'window', caps = COMBOS.find((c) => c[0] === key)[1];
  return [
    h('div', { class: 'qs-key', 'data-key': 'qs-key' }, key === 'off' ? h('span', { class: 'qs-off' }, 'No shortcut. Open it from Window › Extensions › MOE Quick') : [caps.split(' ').map((c) => h('kbd', {}, c)), h('span', { class: 'qs-on' }, 'Ready')]),
    h('div', { class: 'qs-chips', role: 'radiogroup', 'aria-label': 'Shortcut' }, COMBOS.map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(key === id), 'data-key': `qs-c-${id}`, onclick: () => { setPie(app, { globalKey: id }); if (app.applyQuickKey) app.applyQuickKey(); } }, t))),
    row('Opens', seg('where', 'Opens', [['window', 'At the mouse'], ['panel', 'In its panel']], where, (v) => setPie(app, { globalTarget: v }))),
    X.slider('qs-tap', { label: 'A quick press keeps it open', unit: 'ms', value: Number(p.tapMs) || P.TAP.def, min: P.TAP.min, max: P.TAP.max, step: 10, reset: P.TAP.def, title: 'Shorter than this is a press: the wheel stays. Longer is a hold: let go on a slice to run it', commit: (v) => setPie(app, { tapMs: Math.round(v / 10) * 10 }) })
  ];
}
function slices(app) {
  const H = HOME(), p = pie(app), mine = Q.modeHere(app, p) === 'mine', st = H.stOf(app), refs = Q.slotsHere(app, 'layer', p);
  const to = (m) => { H.setSt(app, { slot: null, pick: false }); setPie(app, Object.assign({ qmode: m }, m === 'mine' && !(p.mine || []).some(Boolean) ? { mine: Q.slotsForKind('layer', Object.assign({}, p, { qmode: 'ae' })) } : {})); };
  if (mine && st.pick && st.slot != null) return [h('div', { class: 'qs-pick-h' }, h('button', { class: 'qs-ib', 'aria-label': 'Back to the eight', 'data-key': 'qs-pb', onclick: () => H.setSt(app, { pick: false }) }, icon('chevronLeft', 'sm')), h('b', {}, `Slice ${st.slot + 1}`)), H.picker(app, st, refs[st.slot])];
  return [
    seg('mode', 'What the wheel holds', [['ae', 'Fits the selection'], ['mine', 'My eight']], mine ? 'mine' : 'ae', to),
    h('div', { class: `qs-eight ${mine ? 'mine' : ''}` }, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = A.resolve(refs[i]), c = [h('i', {}, String(i + 1)), icon(a ? a.icon || 'bolt' : 'plus', 'sm'), h('span', {}, a ? a.label : 'Empty')];
      return mine ? h('button', { 'data-key': `qs-s-${i}`, title: `Change slice ${i + 1}`, onclick: () => H.setSt(app, { slot: i, pick: true }) }, c) : h('div', { 'data-key': `qs-s-${i}` }, c); })),
    h('p', { class: 'qs-p' }, mine ? 'Click one to change it. The wheel keeps these eight whatever is selected.' : 'These eight are for one layer. Keyframes, text and shapes get their own.')
  ];
}
function about(app) {
  const items = [['new', "What's new", 'gift', ['The wheel appears at once, with nothing black behind it', 'Type a name and a number: blur 40', 'Pull a slice outward for its number']], ['send', 'Send a problem', 'send', ['A new email opens, with the problem written in it']], ['reset', 'Reset these settings', 'restore', null]];
  return [
    h('div', { class: 'qs-ver' }, h('span', { class: `qk-wheel look-${K.idOf(pie(app))} aiming` }, K.picture(K.idOf(pie(app)), 1)), h('div', {}, h('b', {}, 'MOE Quick'), h('span', {}, `Version ${app.services.version}`))),
    h('button', { class: 'qs-upd', 'data-key': 'qs-upd', onclick: () => { checked = 1; app.render(); setTimeout(() => { checked = 2; app.render(); }, 900); } }, icon(checked === 2 ? 'check' : 'refresh', 'sm'), checked === 1 ? 'Checking…' : checked === 2 ? 'You have the newest version' : 'Check for an update'),
    h('div', { class: 'qs-list' }, items.map(([id, t, ic, body]) => [h('button', { 'data-key': `qs-i-${id}`, 'aria-expanded': body ? String(more === id) : null, onclick: () => { if (body) { more = more === id ? null : id; app.render(); return; } more = null; app.services.settings.update({ ui: { quick: Object.assign({}, DEF) } }); wear(app); setPie(app, { look: 'screen', globalKey: 'ctrl+shift+space', globalTarget: 'window', tapMs: P.TAP.def, qmode: 'ae' }); tab = 'look'; app.render(); } }, icon(ic, 'sm'), t),
      body && more === id ? h('ul', { 'data-key': `qs-b-${id}` }, body.map((x) => h('li', {}, x))) : null]))
  ];
}
const BODY = { look, open: opens, slices, about };
function card(app, page) {
  return h('div', { class: `qs ${page ? 'page' : ''} ${Date.now() < peek ? 'peek' : ''}`, role: 'dialog', 'aria-label': 'MOE Quick settings', 'data-key': 'qs' },
    h('div', { class: 'qs-h' },
      page ? null : h('button', { class: 'qs-ib', title: 'Back to the wheel', 'aria-label': 'Back to the wheel', 'data-key': 'qs-back', onclick: () => back(app) }, icon('chevronLeft', 'sm')),
      h('div', { class: 'qs-tabs', role: 'tablist' }, TABS.map(([id, t]) => h('button', { role: 'tab', 'aria-selected': String(tab === id), 'data-key': `qs-tab-${id}`, onclick: () => { tab = id; app.render(); } }, t))),
      page ? null : h('button', { class: 'qs-ib', title: 'Close (Esc)', 'aria-label': 'Close', 'data-key': 'qs-x', onclick: () => shut(app) }, icon('x', 'sm'))),
    h('div', { class: 'qs-b', 'data-key': `qs-b-${tab}` }, BODY[tab](app)));
}
const onKey = (e) => { if (e.key === 'Escape' && host) { e.preventDefault(); shut(host.app); } };
function open(app, t) { if (t) tab = t; if (host) host.el.remove(); wear(app); const el = card(app); document.body.appendChild(el); host = { el, app }; document.addEventListener('keydown', onKey, true); if (app.quickShape) app.quickShape(); }
function gone() { if (host) host.el.remove(); host = null; document.removeEventListener('keydown', onKey, true); }
function back(app) { gone(); app.quickSheet = false; app.showQuick(); }
function shut(app) { gone(); app.quickSheet = false; if (app.closeQuick) app.closeQuick(); }
/** After a change: the same card, drawn again in place. */
function draw(app) { if (!host) return; const n = card(app); morph(host.el, n); if (app.quickShape) app.quickShape(); }
module.exports = { open, draw, wear, page: (app) => card(app, true), isOpen: () => !!host, tab: (t) => { tab = t; } };
