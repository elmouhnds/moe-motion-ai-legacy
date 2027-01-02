'use strict';
/**
 * MOE Quick's own settings (v1.28, docs/features/QUICK_SETTINGS.md - the owner approved the preview): one card, the same where
 * the wheel is (the gear on the wheel) and in MOE Quick Home. Look, Shortcut, Slices, About; nothing of another plugin.
 *
 *   ui.quick   what is Quick's alone: { theme, accent, motion, glass }. The other plugins share ui.theme and never see it.
 *   ui.pie     the wheel: its look, its shortcut, its slices.
 *
 * The card is a solid surface with one outline, so the window is cut to it like to the wheel (main.js SHAPED). It is the
 * whole window's see-through that changes, by the helper that holds the shortcut (hotkeyWin.js "alpha"), never the page's.
 */
const { h, icon, morph, focusOwn } = require('./dom');
const K = require('./quickLooks'), X = require('./ccControls'), T = require('./theme'), P = require('./pie'), A = require('./actions'), Q = require('./quickPie');
const QL = require('../quickLauncher'), W = require('./host');
const HOME = () => require('./views/quickHome');

const MINE = W.settings ? W.settings() : null; // another program's own pages (premiere/overlay)
const TABS = MINE ? MINE.TABS : [['look', 'Look'], ['open', 'Shortcut'], ['slices', 'Slices'], ['about', 'About']];
/** [id, name, what it means, the panel's grey, the surface on it] */
const THEMES = [['auto', 'Auto', `As ${W.app}`, '#4a4a4a', '#1d1d1d'], ['black', 'Black', '', '#0b0b0b', '#1f1f1f'], ['dark', 'Dark', '', '#232323', '#383838'], ['midnight', 'Midnight', '', '#0f1524', '#27324d'], ['light', 'Light', '', '#f4f4f6', '#cfcfd6']];
const DEF = { theme: 'black', accent: 'moe', motion: 'calm', glass: 14 }, GLASS = 40, KEY = require('../../core/platform/hostWin').COMBOS[0];
const ME = `w${Math.random().toString(36).slice(2, 10)}`; // this page: it does not answer its own news
const PEEK = 1100, WAIT = 5000, OUT = 80; // OUT: how long what leaves takes to go (app.css qk-in)

let host = null, wait = false, ramp = null, tab = TABS[0][0], more = null, peek = 0, peekT = null, asked = 0;
const ui = (app) => app.services.settings.get().ui;
const pie = (app) => ui(app).pie || {};
/** Quick's own look, with only values it knows. */
function own(app) {
  const o = Object.assign({}, DEF, ui(app).quick || {}), g = Number(o.glass);
  return { theme: THEMES.some(([id]) => id === o.theme) ? o.theme : DEF.theme, accent: T.ACCENTS.some(([id]) => id === o.accent) ? o.accent : DEF.accent,
    motion: o.motion === 'reduced' ? 'reduced' : 'calm', glass: Number.isFinite(g) ? Math.max(0, Math.min(GLASS, Math.round(g))) : DEF.glass };
}
function wear(app) { const o = own(app); T.apply(Object.assign({}, ui(app), { theme: o.theme, accent: o.accent, motion: o.motion })); }
/** The wheel's window: as see-through as the user chose. The card itself is solid, but for the moment that shows a new number. */
function solid(app) { clearTimeout(ramp); ramp = null; if (app.quickAlpha) app.quickAlpha(alphaNow(app)); }
const alphaNow = (app) => (host && Date.now() >= peek ? 255 : require('../../core/platform/hotkeyWin').alphaFor(own(app).glass));
/** v1.54 from the wheel to the card and back the see-through changes in steps, not in one jump. */
function glide(app) {
  clearTimeout(ramp); ramp = null; if (!app.quickAlpha) return;
  const wheel = require('../../core/platform/hotkeyWin').alphaFor(own(app).glass), from = host ? wheel : 255, to = host ? 255 : wheel, N = own(app).motion === 'reduced' || from === to ? 1 : 6; let i = 0;
  const step = () => { ramp = null; i++; app.quickAlpha(Math.round(from + (to - from) * i / N)); if (i < N) ramp = setTimeout(step, 25); };
  step();
}

const save = (app, patch) => { app.services.settings.update({ ui: patch }); wear(app); QL.changed(app.env.cs, ME); app.render(); };
const set = (app, p) => save(app, { quick: Object.assign(own(app), p) });
const setPie = (app, p) => save(app, { pie: Object.assign({}, pie(app), p) });
function renew(app) {
  asked = Date.now(); QL.renew(app, app.env.cs);
  setTimeout(() => app.render(), WAIT + 50);
}

/* ---------- the parts ---------- */
const row = (name, ...c) => h('div', { class: 'qs-row' }, h('span', { class: 'qs-n' }, name), ...c);
const sw = (key, name, sub, on, tap) => h('button', { class: 'qs-sw', role: 'switch', 'aria-checked': String(on), 'data-key': `qs-${key}`, onclick: tap }, h('span', {}, name, sub ? h('small', {}, sub) : null), h('i', { 'aria-hidden': 'true' }));
const seg = (key, name, list, cur, pick) => h('div', { class: 'qs-seg', role: 'radiogroup', 'aria-label': name, 'data-key': `qs-${key}` }, list.map(([id, label]) => h('button', { role: 'radio', 'aria-checked': String(id === cur), 'data-key': `qs-${key}-${id}`, onclick: () => pick(id) }, label)));

function look(app) {
  const o = own(app), at = K.idOf(pie(app));
  return [
    h('div', { class: 'qs-looks', role: 'radiogroup', 'aria-label': 'Look of the wheel', 'data-key': 'qs-looks' }, K.LOOKS.map(([id, label, hint]) => h('button', { class: 'qh-look', role: 'radio', 'aria-checked': String(at === id), 'data-key': `qs-l-${id}`, title: hint, onclick: () => setPie(app, { look: id }) },
      h('span', { class: `qk-wheel look-${id} aiming` }, K.picture(id, 1), id === 'screen' ? h('i', { class: 'qh-tv' }, icon('play', 'xs')) : null), h('span', { class: 'qh-look-n' }, label)))),
    row('Theme', h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': 'Theme' }, THEMES.map(([id, label, hint, a, b]) => h('button', { class: 'qs-th', role: 'radio', 'aria-checked': String(o.theme === id), 'aria-label': label, title: hint ? `${label}: ${hint}` : label, 'data-key': `qs-t-${id}`, onclick: () => set(app, { theme: id }) }, h('i', { style: { background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` } })))), h('b', { class: 'qs-v' }, THEMES.find((x) => x[0] === o.theme)[1])),
    row('Colour', h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': 'Colour' }, T.ACCENTS.map(([id, label, hex]) => h('button', { class: 'qs-ac', role: 'radio', 'aria-checked': String(o.accent === id), 'aria-label': label.replace('MOE ', ''), title: label.replace('MOE ', ''), 'data-key': `qs-a-${id}`, onclick: () => set(app, { accent: id }) }, h('i', { style: { background: hex } }))))),
    X.slider('qs-glass', { label: 'See-through', unit: '%', value: o.glass, min: 0, max: GLASS, step: 1, reset: DEF.glass, title: `How much of ${W.app} shows through the wheel`,
      commit: (v) => { peek = Date.now() + PEEK; clearTimeout(peekT); peekT = setTimeout(() => solid(app), PEEK + 20); set(app, { glass: Math.round(v) }); solid(app); } }),
    sw('motion', 'Animation', '', o.motion !== 'reduced', () => set(app, { motion: o.motion === 'reduced' ? 'calm' : 'reduced' }))
  ];
}

/** What is really known of the shortcut: this page's own helper, or what the panel that holds it wrote down. */
function keyState(app) {
  const key = pie(app).globalKey || KEY;
  if (key === 'off') return { off: true };
  let q = app.quickKey ? Object.assign({ combo: key }, app.quickKey) : null;
  if (!q) { try { const c = app.services.store.get(QL.CLAIM_KEY, null); q = c && Date.now() - c.at < QL.CLAIM_MS ? app.services.store.get(QL.KEY_STATE, null) : null; } catch (_) { q = null; } }
  if (q && q.combo === key && q.on) return { on: true, bad: !!q.refused, say: q.refused && Date.now() - (q.at || Date.now()) < 60000 ? `${q.refused.replace(/\+/g, ' ')} is used by another program. This one still works.` : null };
  if (Date.now() - asked < WAIT) return { say: 'One moment…' };
  if (q && q.combo === key) return { bad: true, say: /taken by another/.test(q.reason) ? 'Another program uses this one. Pick another.' : `Not listening: ${q.reason}` };
  if (app.env.mode === 'panel') return { bad: true, say: 'Not listening yet' };
  return { bad: true, say: W.listens };
}
const useKey = (app, id) => { asked = Date.now(); setPie(app, { globalKey: id }); renew(app); };
function opens(app) {
  const p = pie(app), key = p.globalKey || KEY, where = p.globalTarget || 'window', C = HOME().COMBOS, caps = (C.find(([id]) => id === key) || C[0])[1], k = keyState(app);
  return [
    h('div', { class: 'qs-key', 'data-key': 'qs-key' }, k.off ? h('span', { class: 'qs-off' }, 'No shortcut. Open it from Window › Extensions › MOE Quick') : [caps.map((c) => h('kbd', {}, c)), k.on ? h('span', { class: 'qs-on' }, 'Ready') : null]),
    k.say ? h('p', { class: `qs-p ${k.bad ? 'warn' : ''}`, role: 'status', 'data-key': 'qs-key-say' }, k.say) : null,
    h('div', { class: 'qs-chips', role: 'radiogroup', 'aria-label': 'Shortcut' }, C.map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(key === id), 'data-key': `qs-c-${id}`, onclick: () => useKey(app, id) }, t.join(' ')))),
    W.inPanel === false ? null : row('Opens', seg('where', 'Opens', [['window', 'At the mouse'], ['panel', 'In its panel']], where, (v) => setPie(app, { globalTarget: v }))),
    X.slider('qs-tap', { label: 'A quick press keeps it open', unit: 'ms', value: P.tapMs(app), min: P.TAP.min, max: P.TAP.max, step: 10, reset: P.TAP.def, title: 'Shorter than this is a press: the wheel stays. Longer is a hold: let go on a slice to run it', commit: (v) => setPie(app, { tapMs: Math.round(v / 10) * 10 }) })
  ];
}

const perCase = (app) => W.cases && require('./scope').quickAlone(app);
function slices(app) {
  if (perCase(app)) return require('./quickCases').page(app, pie(app), setPie); // v1.50 docs/features/QUICK_CASES.md
  const H = HOME(), p = pie(app), mine = Q.modeHere(app, p) === 'mine', st = H.stOf(app), refs = Q.slotsHere(app, W.first, p);
  const to = (m) => { H.setSt(app, { slot: null, pick: false }); setPie(app, Object.assign({ qmode: m }, m === 'mine' && !(p.mine || []).some(Boolean) ? { mine: Q.slotsForKind(W.first, Object.assign({}, p, { qmode: 'ae' })) } : {})); };
  if (mine && st.pick && st.slot != null) return [h('div', { class: 'qs-pick-h' }, h('button', { class: 'qs-ib', title: 'Back to the eight', 'aria-label': 'Back to the eight', 'data-key': 'qs-pb', onclick: () => H.setSt(app, { pick: false }) }, icon('chevronLeft', 'sm')), h('b', {}, `Slice ${st.slot + 1}`)), H.picker(app, st, refs[st.slot])];
  return [
    seg('mode', 'What the wheel holds', [['ae', 'Fits the selection'], ['mine', 'My eight']], mine ? 'mine' : 'ae', to),
    h('div', { class: 'qs-eight' }, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
      const a = A.resolve(refs[i]), c = [h('i', {}, String(i + 1)), icon(a ? a.icon || 'bolt' : 'plus', 'sm'), h('span', {}, a ? a.label : 'Empty')];
      return mine ? h('button', { 'data-key': `qs-s-${i}`, title: `Change slice ${i + 1}`, onclick: () => H.pickFor(app, i) }, c) : h('div', { 'data-key': `qs-s-${i}` }, c);
    })),
    h('p', { class: 'qs-p' }, mine ? 'Click one to change it. The wheel keeps these eight whatever is selected.' : W.eight)
  ];
}

/* ---------- About ---------- */
/** One button that is also the answer; what an update holds is said before it is pressed. */
function update(app) {
  const u = app.state.get().update || { phase: 'idle' }, items = u.items || [], up = app.services.updater, dev = up.installInfo().kind === 'dev-link';
  const busy = /^(checking|downloading|installing)$/.test(u.phase), check = () => app.checkUpdates(true);
  const mine = items.find((x) => x.product === up.product) || items[0];
  const [ic, text, go, note] = {
    checking: ['refresh', 'Checking…'],
    current: ['check', 'You have the newest version', check],
    none: ['check', 'Nothing newer has been published', check],
    available: ['download', items.length === 1 ? `Update to ${mine && mine.update.version}` : 'Update', () => app.updateNow(), items.length && `${items.map((x) => `${x.name} ${x.update.version}`).join(' · ')}. ${items.every((x) => up.canLive(x)) ? `A few seconds, ${W.app} stays open.` : `It installs when you close ${W.app}.`}`],
    downloading: ['download', `Downloading… ${Math.round((u.progress || 0) * 100)} %`],
    installing: ['download', 'Installing…'],
    scheduled: ['check', `Ready: close ${W.app} to install it`, check],
    error: ['refresh', 'Try again', () => (items.length ? app.updateNow() : check()), u.error]
  }[u.phase] || ['refresh', 'Check for an update', check];
  return [h('button', { class: 'qs-upd', 'data-key': 'qs-upd', disabled: busy || dev, title: dev ? 'This copy follows the repository' : null, onclick: go }, icon(ic, 'sm'), h('span', { role: 'status' }, text)),
    note ? h('p', { class: `qs-p ${u.phase === 'error' ? 'warn' : ''}`, 'data-key': 'qs-upd-n' }, note) : null];
}
/** What the person writes, in an email of their own (docs/features/SEND_PROBLEM.md): nothing is sent from here. */
function problem(app) {
  const PB = require('./problem'), R = require('../../core/report'), st = PB.st;
  if (st.phase === 'opened') return [h('p', {}, st.whole ? 'Press Send in your email: the report is written in it.' : 'The report is copied: paste it in the email (Ctrl V), then send it.'), h('p', {}, 'No email? Write to ', h('b', { class: 'qs-sel' }, R.TO)),
    h('button', { class: 'qs-do', 'data-key': 'qs-pb-g', onclick: () => PB.send(app, 'gmail') }, 'Open in Gmail')];
  return [h('textarea', { rows: '3', dir: 'auto', maxlength: '2000', placeholder: 'What happened? Arabic or English', 'aria-label': 'What happened', 'data-fk': 'qs-pb-note', oninput: (e) => { st.note = e.target.value; } }, st.note),
    h('p', {}, `In the email: your words and the versions of MOE, ${W.app} and the system. You read it, and you send it.`),
    st.error ? h('p', { class: 'warn', role: 'alert' }, `${st.error}. Try Gmail, or write to ${R.TO}`) : null,
    h('div', { class: 'qs-two' }, h('button', { class: 'qs-do', 'data-key': 'qs-pb-s', onclick: () => PB.send(app, 'app') }, 'Open the email'), h('button', { class: 'qs-do', 'data-key': 'qs-pb-g', onclick: () => PB.send(app, 'gmail') }, 'Gmail'))];
}
function reset(app) {
  more = null; if (!MINE) tab = 'look';
  save(app, { quick: Object.assign({}, DEF), pie: Object.assign({}, pie(app), { look: 'screen', globalKey: KEY, globalTarget: 'window', tapMs: P.TAP.def, qmode: 'ae' }) });
  solid(app); renew(app);
}
function about(app) {
  const up = app.services.settings.get().updates || {}, at = K.idOf(pie(app));
  const news = () => h('ul', {}, require('./chrome').PLUGIN_NEWS.quick.slice(0, 4).map(([, t, d]) => h('li', {}, h('b', {}, t), ` ${d}`)));
  const items = [['new', "What's new", 'gift', news], ['send', 'Send a problem', 'mail', () => problem(app)], ...(W.more ? W.more(app) : []), ['reset', 'Reset these settings', 'restore', null]];
  const tap = (id, body) => { if (!body) { reset(app); return; } more = more === id ? null : id; if (id === 'send' && more) require('./problem').fresh({ kind: 'note' }); app.render(); };
  return [
    h('div', { class: 'qs-ver' }, h('span', { class: `qk-wheel look-${at} aiming` }, K.picture(at, 1)), h('div', {}, h('b', {}, 'MOE Quick'), h('span', {}, `Version ${app.services.version}`))),
    update(app),
    typeof up.trial === 'boolean' ? sw('trial', 'Trial versions', up.trial ? 'They install by themselves' : 'Released versions only', up.trial, () => { app.services.settings.update({ updates: { trial: !up.trial } }); app.render(); }) : null,
    h('div', { class: 'qs-list' }, items.map(([id, t, ic, body]) => [
      h('button', { 'data-key': `qs-i-${id}`, title: body ? null : 'Look, shortcut and opening as they came. My eight stays.', 'aria-expanded': body ? String(more === id) : null, onclick: () => tap(id, body) }, icon(ic, 'sm'), t),
      body && more === id ? h('div', { class: 'qs-in', 'data-key': `qs-b-${id}` }, body()) : null]))
  ];
}

/* ---------- the card ---------- */
const BODY = Object.assign({ look, open: opens, slices, about }, MINE && MINE.BODY);
function card(app, page) {
  return h('div', { class: `qs ${page ? 'page' : wait ? 'wait' : ''}`, role: page ? null : 'dialog', 'aria-label': 'MOE Quick settings', 'data-key': 'qs', oncontextmenu: (e) => { if (!page) e.preventDefault(); } },
    h('div', { class: 'qs-h' },
      page ? null : h('button', { class: 'qs-ib', title: 'Back to the wheel', 'aria-label': 'Back to the wheel', 'data-key': 'qs-back', onclick: () => { if (tab === 'slices' && perCase(app) && require('./quickCases').back(app)) return; toWheel(app); } }, icon('chevronLeft', 'sm')),
      h('div', { class: 'qs-tabs', role: 'tablist' }, MINE && !page ? h('i', { class: 'qs-pill', 'data-key': 'qs-pill', 'aria-hidden': 'true', style: { left: `${pill[0]}px`, width: `${pill[1]}px` } }) : null, TABS.map(([id, t]) => h('button', { role: 'tab', 'aria-selected': String(tab === id), 'data-key': `qs-tab-${id}`, onclick: () => { if (id === 'slices' && perCase(app)) require('./quickCases').top(); tab = id; app.render(); } }, t))),
      page ? null : h('button', { class: 'qs-ib', title: 'Close (Esc)', 'aria-label': 'Close', 'data-key': 'qs-x', onclick: () => shut(app) }, icon('x', 'sm'))),
    h('div', { class: 'qs-b', 'data-key': `qs-body-${tab}` }, BODY[tab](app)));
}
const toWheel = (app, keep) => { drop(app); if (keep) keep(); app.showQuick({ still: true, soft: true }); glide(app); };
/* Premiere's pages (the owner: smooth from page to page): the mark under the tabs slides to the one that was chosen, and the page comes from that side; a slice's tools
   come from the right, as what is further in. Only what has just been drawn moves, and it moves once. */
let pill = [0, 0], been = null;
const spot = () => [tab, tab === 'slices' && perCase(host.app) ? require('./quickCases').where() : 0];
function arrive() {
  if (!MINE || !host) return;
  const el = host.el, t = el.querySelector('.qs-tabs [aria-selected=true]'), m = el.querySelector('.qs-pill'), now = spot(), was = been; been = now;
  if (t && m) { pill = [t.offsetLeft, t.offsetWidth]; m.style.left = `${pill[0]}px`; m.style.width = `${pill[1]}px`; }
  if (!was || now.join() === was.join() || document.documentElement.getAttribute('data-motion') === 'reduced' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const at = (x) => TABS.findIndex(([id]) => id === x[0]) * 2 + x[1], b = el.querySelector('.qs-b'), dx = at(now) > at(was) ? 18 : -18;
  if (b && b.animate) b.animate([{ opacity: 0.02, transform: `translateX(${dx}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
}
/** The window is only this card now: Esc closes it, and the panel's own keys (the pie on Q, search on /) wait. */
function onKey(e) {
  if (!host) return;
  const el = e.target, typing = /^(INPUT|TEXTAREA)$/.test((el && el.tagName) || '');
  if (e.key === 'Escape') {
    if (tab === 'slices' && perCase(host.app) && document.documentElement.className.indexOf('moe-scrub') < 0 && require('./quickCases').back(host.app)) { e.preventDefault(); e.stopPropagation(); return; }
    if (document.documentElement.className.indexOf('moe-scrub') >= 0 || (typing && (el.closest('.qh-pick') || (el.classList.contains('qc-q') && el.value)))) return; // a drag and the search take their own Esc
    e.preventDefault(); e.stopPropagation(); shut(host.app); return;
  }
  const keep = typing ? !(e.ctrlKey && /^(k| )$/i.test(e.key)) && e.key !== 'F4' : (e.ctrlKey ? /^[ac]$/i : /^(Tab|Enter| |Shift|Arrow(Up|Down|Left|Right)|Home|End)$/).test(e.key);
  if (!keep) { e.preventDefault(); e.stopPropagation(); }
}
/** Where the wheel was (app.quickSheet keeps the window open: shell.js showQuick). */
function open(app, t, i) { // i: the slice that was right-clicked on the wheel
  if (t) tab = t;
  if (W.cases) require('./quickCases').start(null, i, i >= 0 ? (keep) => toWheel(app, keep) : null);
  if (host) host.el.remove(); else document.addEventListener('keydown', onKey, true);
  app.quickSheet = true; peek = 0; wear(app);
  const old = app.quickShape ? document.querySelector('.pie-ov.gone') : null; wait = !!old;
  const el = card(app); document.querySelectorAll('.qs.gone').forEach((x) => x.remove()); document.body.appendChild(el); host = { el, app }; been = null; arrive();
  glide(app);
  /* the card is larger than the wheel: the window grows to it once it is painted, never before (its corners would be black).
     v1.28.2 (the owner's recording: the card, cut to the wheel's circle, for a fifth of a second): the wheel stays on top of the
     card until the window has the card's outline, and goes then.
     v1.54 (the owner: a glitch on the way in and back): the two were drawn on each other. The wheel goes into the card's plain ground first, the window is cut while
     nothing is written on it, and then the card's own words come. Without animation the wheel stands until the cut, and the whole card is there. */
  if (!app.quickShape) return;
  if (old) { old.classList.add('over'); requestAnimationFrame(() => old.classList.add('fade')); }
  const since = Date.now();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const off = () => setTimeout(() => { if (old) old.remove(); if (!host || host.el !== el) return; wait = false; el.classList.remove('wait'); }, Math.max(0, OUT + 20 - (Date.now() - since)));
    if (!host || host.el !== el || !app.quickShape) { off(); return; }
    const p = app.quickHeard ? app.quickHeard(300) : Promise.resolve(); app.quickShape(); p.then(() => setTimeout(off, 40));
  }));
}
/** The card stays painted for a moment under what comes next, out of the window's shape (pie.js cleanup says why). */
function drop(app) {
  app.quickSheet = false; clearTimeout(peekT); peek = 0; if (!host) return; if (MINE) { MINE.left(); wear(app); }
  const el = host.el; host = null; wait = false; document.removeEventListener('keydown', onKey, true);
  if (app.quickShape) { el.classList.remove('wait'); el.classList.add('gone'); setTimeout(() => el.remove(), 220); } else el.remove();
}
function shut(app) { drop(app); if (app.quickHide) app.quickHide(); if (app.quickShape) app.quickShape(); if (app.closeQuick) app.closeQuick(); }
/** After a change: the same card, drawn again in place. */
function draw(app) {
  if (!host) return;
  // a field is a new element after every drawing: what is being typed stays, with its caret
  const a = document.activeElement, fk = a && host.el.contains(a) && a.getAttribute('data-fk'), was = fk ? [a.value, a.selectionStart, a.selectionEnd] : null;
  morph(host.el, card(app)); arrive();
  const n = fk && [...host.el.querySelectorAll('[data-fk]')].find((x) => x.getAttribute('data-fk') === fk);
  if (n && n !== a) { if (n.tagName === 'TEXTAREA') n.value = was[0]; focusOwn(n, { preventScroll: true }); try { n.setSelectionRange(was[1], was[2]); } catch (_) { /* not a text field */ } }
  if (app.quickShape) app.quickShape();
}

module.exports = { row, sw, set, setPie, save, renew, reset, update, problem, useKey, DEF, GLASS, THEMES, ME, own, wear, solid, keyState, open, drop, shut, draw, page: (app) => card(app, true), isOpen: () => !!host, tab: (t) => { tab = t; } };
