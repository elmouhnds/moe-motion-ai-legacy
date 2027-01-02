'use strict';
/**
 * The wheel's settings in Premiere Pro (docs/features/QUICK_PREMIERE.md): Tools, Look, Shortcut, More. The card, its frame and what it saves are quickSettings.js's;
 * here is what its pages hold. Every page shows the thing itself: the wheel of a state, the wheel in a look, a press.
 */
const { h, icon } = require('./dom');
const K = require('./quickLooks'), X = require('./ccControls'), T = require('./theme'), P = require('./pie'), A = require('./actions'), Q = require('./quickPie'), W = require('./host');
const QS = () => require('./quickSettings');
const TABS = [['slices', 'Tools'], ['look', 'Look'], ['open', 'Shortcut'], ['about', 'More']];

/* ---------- Tools: each state drawn as Premiere's timeline draws it (quickCases.js asks for it) ---------- */
const NS = 'http://www.w3.org/2000/svg';
const DRAW = (() => {
  const v = (x, w) => `<rect class="v" x="${x}" y="3" width="${w}" height="7" rx="2"/>`, a = (x, w) => `<rect class="a" x="${x}" y="12" width="${w}" height="7" rx="2"/>`, e = '<path class="e" d="M3 6.500h26M3 15.500h26"/>', head = '<path class="p" d="M16 1v20"/>';
  return { none: e, clip: v(6, 20) + a(6, 20), clips: [2, 12, 22].map((x) => v(x, 8) + a(x, 8)).join(''), picture: '<path class="e" d="M3 15.500h26"/>' + v(4, 24), sound: '<path class="e" d="M3 6.500h26"/>' + a(4, 24),
    cut: v(2, 13) + a(2, 13) + v(17, 13) + a(17, 13) + head, keys: '<rect class="v o" x="3" y="6" width="26" height="10" rx="2.500"/><path class="k" d="M16 6.500l4.500 4.500-4.500 4.500-4.500-4.500z"/>' };
})();
function pic(id) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 32 22'); s.setAttribute('class', 'ps-tl'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = DRAW[id] || DRAW.none; return s; }

/* ---------- Look: the person's own wheel, wearing what the mouse is on; a click keeps it ---------- */
let trying = null, lit = 1;
const wearing = (app) => { const o = QS().own(app); return Object.assign({ look: K.idOf(app.services.settings.get().ui.pie || {}) }, o, trying || {}); };
function tryOn(app, p) { const now = JSON.stringify(trying); trying = p; if (JSON.stringify(p) === now) return; const o = wearing(app); T.apply(Object.assign({}, app.services.settings.get().ui, { theme: o.theme, accent: o.accent, motion: o.motion })); app.render(); }
function stage(app, o) {
  const refs = Q.slotsHere(app, Q.kindHere(app, app.state.get().ctx), app.services.settings.get().ui.pie || {}), acts = refs.map((r) => r && A.resolve(r));
  const L = K.create(o.look, { hold: o.motion === 'reduced' }), svg = document.createElementNS(NS, 'svg'), k = 62 / K.BOX;
  svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.setAttribute('class', `pie-pic look-${o.look}`); svg.append(...L.nodes());
  const tags = acts.map((a, i) => { const [x, y] = K.polar(i * 45, (L.byDirection ? 105 : L.r) * k); return h('i', { class: `ps-i ${a ? `fam-${K.famOf(a)}` : ''}`, style: { left: `${x}px`, top: `${y}px` } }, icon(a ? a.icon || 'bolt' : 'plus', 'sm')); });
  if (L.onPlace) L.onPlace((i, x, y) => { tags[i].style.left = `${x * k}px`; tags[i].style.top = `${y * k}px`; });
  const say = h('div', { class: 'ps-say' });
  const aim = (i) => { lit = i; tags.forEach((t, n) => t.classList.toggle('on', n === i)); say.textContent = ''; if (o.look !== 'screen') { say.appendChild(icon('search', 'sm')); } L.aim(i, false, acts[i], o.look === 'screen' ? say : null); };
  const wheel = h('div', { class: `ps-w qk-wheel look-${o.look}`, style: { opacity: String(1 - o.glass / 100) }, onpointermove: (e) => { const b = wheel.getBoundingClientRect(), x = e.clientX - b.left - 62, y = e.clientY - b.top - 62, i = (Math.round(Math.atan2(x, -y) * 4 / Math.PI) + 8) % 8; if (L.move) L.move(x / k, y / k); if (i !== lit) aim(i); } }, svg, say, tags);
  setTimeout(() => aim(lit), 0);
  return h('div', { class: 'ps-stage', 'data-fresh': '', 'data-key': 'ps-stage', 'aria-hidden': 'true' }, h('div', { class: 'ps-seq' }, ['v', 'v s', 'a', 'a s'].map((c) => h('div', {}, [0, 1, 2].map(() => h('i', { class: c }))))), wheel);
}
function look(app) {
  const S = QS(), o = wearing(app), own = S.own(app), at = K.idOf(app.services.settings.get().ui.pie || {}), off = () => tryOn(app, null), keep = (f) => () => { trying = null; f(); };
  const dots = (key, name, list, cur) => h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': name, onpointerleave: off }, list.map(([id, label, back]) => h('button', { class: key === 'theme' ? 'qs-th' : 'qs-ac', role: 'radio', 'aria-checked': String(cur === id), 'aria-label': label, title: label, 'data-key': `qs-${key[0]}-${id}`, onpointerenter: () => tryOn(app, { [key]: id }), onclick: keep(() => S.set(app, { [key]: id })) }, h('i', { style: { background: back } }))));
  const nameOf = (l, id) => (l.find((x) => x[0] === id) || l[0])[1].replace('MOE ', '');
  return [
    h('div', { class: 'ps-look' }, stage(app, o),
      h('div', { class: 'ps-list', role: 'radiogroup', 'aria-label': 'Look of the wheel', onpointerleave: off }, K.LOOKS.map(([id, label, hint]) => h('button', { role: 'radio', 'aria-checked': String(at === id), 'data-key': `qs-l-${id}`, title: hint, onpointerenter: () => tryOn(app, { look: id }), onclick: keep(() => S.setPie(app, { look: id })) }, h('span', {}, label), at === id ? icon('check', 'sm') : null)))),
    S.row('Theme', dots('theme', 'Theme', S.THEMES.map(([id, label, , a, b]) => [id, label, `linear-gradient(135deg, ${a} 50%, ${b} 50%)`]), own.theme), h('b', { class: 'qs-v' }, nameOf(S.THEMES, o.theme))),
    S.row('Colour', dots('accent', 'Colour', T.ACCENTS.map(([id, label, hex]) => [id, label.replace('MOE ', ''), hex]), own.accent)),
    X.slider('qs-glass', { label: 'See-through', unit: '%', value: own.glass, min: 0, max: S.GLASS, step: 1, reset: S.DEF.glass, title: `How much of ${W.app} shows through the wheel`,
      live: (v) => { const w = document.querySelector('.qs:not(.gone) .ps-w'); if (w) w.style.opacity = String(1 - v / 100); }, commit: (v) => S.set(app, { glass: Math.round(v) }) })
  ];
}

/* ---------- Shortcut: the keys, and a place to feel what a tap and a hold are ---------- */
let said = null, downAt = 0, timer = null;
function press(app, on) {
  const ms = P.tapMs(app);
  if (on) { if (downAt) return; downAt = Date.now(); said = { hold: false }; clearTimeout(timer); timer = setTimeout(() => { said = { hold: true }; app.render(); }, ms); app.render(); return; }
  if (!downAt) return; clearTimeout(timer); const t = Date.now() - downAt; downAt = 0; said = { hold: t >= ms, ms: t }; app.render();
}
function open(app) {
  const S = QS(), p = app.services.settings.get().ui.pie || {}, C = require('./views/quickHome').COMBOS, key = p.globalKey || C[0][0], k = S.keyState(app), ms = P.tapMs(app);
  const card = (hold, name, line) => h('span', { class: said && said.hold === hold ? 'on' : '' }, h('b', {}, name), h('small', {}, line));
  return [
    h('div', { class: 'ps-keys', role: 'radiogroup', 'aria-label': 'Shortcut' }, C.map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(key === id), 'data-key': `qs-c-${id}`, onclick: () => S.useKey(app, id) }, id === 'off' ? 'No shortcut' : t.map((c) => h('kbd', {}, c))))),
    h('p', { class: `ps-st ${k.off ? '' : k.on && !k.bad ? 'ok' : k.bad ? 'warn' : ''}`, role: 'status', 'data-key': 'qs-key-say' }, k.off ? 'Open it from Window › Extensions › MOE Quick' : k.say || (k.on ? `Ready. Press it anywhere in ${W.app}` : 'One moment…')),
    h('button', { class: 'ps-try', 'data-key': 'ps-try', title: 'Press here the way you press the shortcut',
      onpointerdown: (e) => { if (e.button) return; press(app, true); const up = () => { window.removeEventListener('pointerup', up); window.removeEventListener('blur', up); press(app, false); }; window.addEventListener('pointerup', up); window.addEventListener('blur', up); },
      onkeydown: (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) press(app, true); }, onkeyup: (e) => { if (e.key === ' ' || e.key === 'Enter') press(app, false); } },
      h('em', { role: 'status' }, said && said.ms ? `You pressed for ${said.ms} ms` : 'Try it here: press short, then long'), card(false, 'Tap', 'The wheel stays open'), card(true, 'Hold', 'Let go to run a slice')),
    X.slider('qs-tap', { label: 'Longer than this is a hold', unit: 'ms', value: ms, min: P.TAP.min, max: P.TAP.max, step: 10, reset: P.TAP.def, title: 'Raise it if the wheel closes when you only meant to tap', commit: (v) => S.setPie(app, { tapMs: Math.round(v / 10) * 10 }) })
  ];
}

/* ---------- More ---------- */
let more = null, before = null;
function about(app) {
  const S = QS(), set = app.services.settings.get(), up = set.updates || {}, changes = JSON.stringify([S.own(app), set.ui.pie]);
  if (before && before.now !== changes) before = null; // something was chosen since: there is nothing to put back
  const news = () => h('ul', {}, require('./chrome').PLUGIN_NEWS.quick.slice(0, 4).map(([, t, d]) => h('li', {}, h('b', {}, t), ` ${d}`)));
  const items = [['keys', 'Premiere’s shortcuts', 'The keys the wheel presses for you', 'menu', () => require('./prKeys').list(app)], ['new', 'What’s new', '', 'gift', news], ['send', 'Send a problem', 'In an email of your own', 'mail', () => S.problem(app)]];
  const tap = (id) => { more = more === id ? null : id; if (id === 'send' && more) require('./problem').fresh({ kind: 'note' }); app.render(); };
  const reset = () => { if (before) { const b = before; before = null; S.save(app, b.was); S.renew(app); return; }
    const was = { quick: S.own(app), pie: Object.assign({}, set.ui.pie) }; S.reset(app); const n = app.services.settings.get().ui; before = { was, now: JSON.stringify([S.own(app), n.pie]) }; app.render(); };
  const line = (ic, t, d) => [icon(ic, 'sm'), h('span', {}, t, d ? h('small', {}, d) : null)];
  return [
    h('div', { class: 'ps-ver' }, h('div', {}, h('b', {}, 'MOE Quick'), h('span', {}, `Version ${app.services.version}`)), h('div', { class: 'ps-up' }, S.update(app))),
    h('div', { class: 'qs-list ps-more' }, items.map(([id, t, d, ic, body]) => [
      h('button', { 'data-key': `qs-i-${id}`, 'aria-expanded': String(more === id), onclick: () => tap(id) }, line(ic, t, d), icon(more === id ? 'chevronDown' : 'chevronRight', 'sm')),
      more === id ? h('div', { class: 'qs-in', 'data-key': `qs-b-${id}` }, body()) : null]),
    h('button', { 'data-key': 'qs-i-reset', onclick: reset }, before ? line('undo', 'Put my settings back', 'The look and the shortcut are as they came') : line('restore', 'Reset look and shortcut', 'Your tools stay as they are'))),
    S.sw('motion', 'Animation', '', S.own(app).motion !== 'reduced', () => S.set(app, { motion: S.own(app).motion === 'reduced' ? 'calm' : 'reduced' })),
    typeof up.trial === 'boolean' ? S.sw('trial', 'Trial versions', up.trial ? 'They install by themselves' : 'Released versions only', up.trial, () => { app.services.settings.update({ updates: { trial: !up.trial } }); app.render(); }) : null
  ];
}
/** The card was left: nothing is being tried any more. */
function left() { trying = null; said = null; more = null; before = null; clearTimeout(timer); downAt = 0; }
module.exports = { TABS, BODY: { look, open, about }, pic, left };
