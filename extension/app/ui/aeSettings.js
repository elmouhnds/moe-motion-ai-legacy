'use strict';
/**
 * The wheel's settings in After Effects: Tools, Look, Shortcut, More. The card and what it saves are quickSettings.js's; here is what its pages hold.
 * Every page is the wheel itself: it wears a tool, a look or a colour before it is chosen, and can be pressed the way the shortcut is.
 */
const { h, icon } = require('./dom');
const K = require('./quickLooks'), X = require('./ccControls'), T = require('./theme'), P = require('./pie'), A = require('./actions'), Q = require('./quickPie'), W = require('./host');
const QS = () => require('./quickSettings');
const TABS = [['slices', 'Tools'], ['look', 'Look'], ['open', 'Shortcut'], ['about', 'More']];

/* ---------- Tools: each selection drawn as After Effects' timeline and its tools draw it (quickCases.js asks for it) ---------- */
const NS = 'http://www.w3.org/2000/svg';
const bar = (x, y, w, c) => `<rect class="${c || 'v'}" x="${x}" y="${y}" width="${w}" height="4.500" rx="1.500"/>`, dia = (x, y) => `<path class="k" d="M${x} ${y - 4}l4 4-4 4-4-4z"/>`;
const DRAW = { none: '<rect class="e" x="4" y="3" width="24" height="16" rx="2.500"/>', layer: bar(3, 4, 26, 'o') + bar(7, 10, 20, 'n') + bar(3, 15.5, 26, 'o'), layers: bar(3, 3, 17, 'n') + bar(7, 9, 20, 'n') + bar(12, 15, 17, 'n'),
  text: '<path class="w" d="M10 6.500V4.500h12v2M16 4.500v13M13 17.500h6"/><path class="c" d="M3 4V2h2M27 2h2v2M29 18v2h-2M5 20H3v-2"/>', shapes: '<circle class="w" cx="11" cy="9" r="6"/><rect class="n" x="15" y="9" width="12" height="10" rx="2"/>',
  audio: '<path class="w" d="M4 9.500v3M8 6.500v9M12 3.500v15M16 7.500v7M20 4.500v13M24 7.500v7M28 9.500v3"/>', keys: '<path class="w" d="M7 16C16 16 15 6 25 6"/>' + dia(7, 16) + dia(25, 6) };
function pic(id) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 32 22'); s.setAttribute('class', 'qa-tl'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = DRAW[id] || DRAW.none; return s; }

/* ---------- Look: the person's own wheel, wearing what the mouse is on; a click keeps it ---------- */
let trying = null, lit = 1;
const wearing = (app) => { const o = QS().own(app); return Object.assign({ look: K.idOf(app.services.settings.get().ui.pie || {}) }, o, trying || {}); };
function tryOn(app, p) { const now = JSON.stringify(trying); trying = p; if (JSON.stringify(p) === now) return; const o = wearing(app); T.apply(Object.assign({}, app.services.settings.get().ui, { theme: o.theme, accent: o.accent, motion: o.motion })); app.render(); }
function stage(app, o) {
  const refs = Q.slotsHere(app, Q.kindHere(app, app.state.get().ctx), app.services.settings.get().ui.pie || {}), acts = refs.map((r) => r && A.resolve(r));
  const L = K.create(o.look, { hold: o.motion === 'reduced' }), svg = document.createElementNS(NS, 'svg'), k = 62 / K.BOX;
  svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.setAttribute('class', `pie-pic look-${o.look}`); svg.append(...L.nodes());
  const tags = acts.map((a, i) => { const [x, y] = K.polar(i * 45, (L.byDirection ? 105 : L.r) * k); return h('i', { class: `qa-i ${a ? `fam-${K.famOf(a)}` : ''}`, style: { left: `${x}px`, top: `${y}px` } }, icon(a ? a.icon || 'bolt' : 'plus', 'sm')); });
  if (L.onPlace) L.onPlace((i, x, y) => { tags[i].style.left = `${x * k}px`; tags[i].style.top = `${y * k}px`; });
  const say = h('div', { class: 'qa-say' });
  const aim = (i) => { lit = i; tags.forEach((t, n) => t.classList.toggle('on', n === i)); say.textContent = ''; if (o.look !== 'screen') { say.appendChild(icon('search', 'sm')); } L.aim(i, false, acts[i], o.look === 'screen' ? say : null); };
  const wheel = h('div', { class: `qa-w qk-wheel look-${o.look}`, style: { opacity: String(1 - o.glass / 100) }, onpointermove: (e) => { const b = wheel.getBoundingClientRect(), x = e.clientX - b.left - 62, y = e.clientY - b.top - 62, i = (Math.round(Math.atan2(x, -y) * 4 / Math.PI) + 8) % 8; if (L.move) L.move(x / k, y / k); if (i !== lit) aim(i); } }, svg, say, tags);
  let over = false; wheel.addEventListener('pointerenter', () => { over = true; }); wheel.addEventListener('pointerleave', () => { over = false; });
  setTimeout(() => { aim(lit); if (o.motion === 'reduced') return; const t = setInterval(() => { if (!wheel.isConnected) { clearInterval(t); L.stop && L.stop(); } else if (!over) aim((lit + 1) % 8); }, 1500); }, 0);
  return h('div', { class: 'qa-stage', 'data-fresh': '', 'data-key': 'qa-stage', 'aria-hidden': 'true' }, h('div', { class: 'qa-line' }, [0, 1, 2].map((i) => h('div', {}, h('i', {}), h('b', { style: { left: `${30 + i * 12}%` } }), h('b', { style: { left: `${62 + i * 9}%` } })))), wheel);
}
function look(app) {
  const S = QS(), o = wearing(app), own = S.own(app), at = K.idOf(app.services.settings.get().ui.pie || {}), off = () => tryOn(app, null), keep = (f) => () => { trying = null; f(); };
  const dots = (key, name, list, cur) => h('div', { class: 'qs-dots', role: 'radiogroup', 'aria-label': name, onpointerleave: off }, list.map(([id, label, back]) => h('button', { class: key === 'theme' ? 'qs-th' : 'qs-ac', role: 'radio', 'aria-checked': String(cur === id), 'aria-label': label, title: label, 'data-key': `qs-${key[0]}-${id}`, onpointerenter: () => tryOn(app, { [key]: id }), onclick: keep(() => S.set(app, { [key]: id })) }, h('i', { style: { background: back } }))));
  const nameOf = (l, id) => (l.find((x) => x[0] === id) || l[0])[1].replace('MOE ', '');
  return [
    h('div', { class: 'qa-look' }, stage(app, o),
      h('div', { class: 'qa-list', role: 'radiogroup', 'aria-label': 'Look of the wheel', onpointerleave: off }, K.LOOKS.map(([id, label, hint]) => h('button', { role: 'radio', 'aria-checked': String(at === id), 'data-key': `qs-l-${id}`, title: hint, onpointerenter: () => tryOn(app, { look: id }), onclick: keep(() => S.setPie(app, { look: id })) }, h('span', {}, label), at === id ? icon('check', 'sm') : null)))),
    S.row('Theme', dots('theme', 'Theme', S.THEMES.map(([id, label, , a, b]) => [id, label, `linear-gradient(135deg, ${a} 50%, ${b} 50%)`]), own.theme), h('b', { class: 'qs-v' }, nameOf(S.THEMES, o.theme))),
    S.row('Colour', dots('accent', 'Colour', T.ACCENTS.map(([id, label, hex]) => [id, label.replace('MOE ', ''), hex]), own.accent)),
    X.slider('qs-glass', { label: 'See-through', unit: '%', value: own.glass, min: 0, max: S.GLASS, step: 1, reset: S.DEF.glass, title: `How much of ${W.app} shows through the wheel`,
      live: (v) => { const w = document.querySelector('.qs:not(.gone) .qa-w'); if (w) w.style.opacity = String(1 - v / 100); }, commit: (v) => S.set(app, { glass: Math.round(v) }) })
  ];
}

/* ---------- Shortcut: the keys, and a wheel to rehearse on: nothing is run, nothing is changed ---------- */
let pad = null;
function padOf(app) {
  const o = QS().own(app), look = K.idOf(app.services.settings.get().ui.pie || {}), key = JSON.stringify([o, look, P.tapMs(app)]); if (pad && pad.key === key && pad.el.isConnected) return h('div', { 'data-keep': '', 'data-key': pad.id });
  const refs = Q.slotsHere(app, Q.kindHere(app, app.state.get().ctx), app.services.settings.get().ui.pie || {}), acts = refs.map((r) => r && A.resolve(r)), L = K.create(look, { hold: o.motion === 'reduced' }), svg = document.createElementNS(NS, 'svg'), k = 50 / K.BOX;
  svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.setAttribute('class', `pie-pic look-${look}`); svg.append(...L.nodes());
  const tags = acts.map((a, i) => { const [x, y] = K.polar(i * 45, (L.byDirection ? 105 : L.r) * k); return h('i', { class: `qa-i ${a ? `fam-${K.famOf(a)}` : ''}`, style: { left: `${x}px`, top: `${y}px` } }, icon(a ? a.icon || 'bolt' : 'plus', 'sm')); });
  if (L.onPlace) L.onPlace((i, x, y) => { tags[i].style.left = `${x * k}px`; tags[i].style.top = `${y * k}px`; });
  const wheel = h('div', { class: `qa-w qa-big qk-wheel look-${look}` }, svg, tags), title = h('b', {}), line = h('small', {}), id = `qa-pad-${Date.now()}`;
  const FIRST = ['Try it here', 'Press short, then press and hold'], say = (t, l) => { title.textContent = t; line.textContent = l; }; say(...FIRST);
  let at = -1, state = 'off', t0 = 0, timer = null; const on = (s) => { state = s; el.classList.toggle('open', s !== 'off'); };
  const aim = (i) => { if (i === at) return; at = i; tags.forEach((t, n) => t.classList.toggle('on', n === i)); L.aim(i, false, null, null); if (state === 'hold') say(i >= 0 ? label(i) : 'Held', i >= 0 ? 'Let go and it runs' : 'Now move to a button'); else if (state === 'open') say(i >= 0 ? label(i) : 'It stays open', i >= 0 ? 'Click and it runs' : 'Click a button when you like'); };
  const label = (i) => (acts[i] ? acts[i].label : 'Empty'), sl = (e) => { const b = wheel.getBoundingClientRect(), x = e.clientX - b.left - 50, y = e.clientY - b.top - 50, d = Math.hypot(x, y); return d < 17 || d > 62 ? -1 : (Math.round(Math.atan2(x, -y) * 4 / Math.PI) + 8) % 8; };
  const end = (i) => { const n = label(i); aim(-1); on('off'); say(n, 'That is how it runs'); };
  const el = h('div', { class: 'qa-pad', role: 'button', tabindex: '0', 'aria-label': 'Try the shortcut here', 'data-fresh': '', 'data-key': id,
    onpointermove: (e) => { if (state === 'open') aim(sl(e)); },
    onpointerdown: (e) => {
      if (e.button) return; e.preventDefault(); const i = sl(e); if (state === 'open') { if (i >= 0 && acts[i]) end(i); else { aim(-1); on('off'); say(...FIRST); } return; }
      t0 = Date.now(); on('press'); at = -2; aim(-1); say('Pressed', 'Let go now: it stays open'); timer = setTimeout(() => { on('hold'); at = -2; aim(-1); }, P.tapMs(app));
      const move = (m) => { if (state === 'hold') aim(sl(m)); }, up = (u) => { clearTimeout(timer); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('blur', up);
        if (state === 'hold') { const n = u.type === 'blur' ? -1 : sl(u); if (n >= 0 && acts[n]) end(n); else { aim(-1); on('off'); say(`Held for ${Date.now() - t0} ms`, 'Move to a button, then let go'); } } else { on('open'); at = -2; aim(-1); } };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('blur', up);
    } }, wheel, h('div', { role: 'status' }, title, line));
  pad = { key, id, el }; return el;
}
function open(app) {
  const S = QS(), p = app.services.settings.get().ui.pie || {}, C = require('./views/quickHome').COMBOS, key = p.globalKey || C[0][0], k = S.keyState(app);
  return [
    h('div', { class: 'qa-keys', role: 'radiogroup', 'aria-label': 'Shortcut' }, C.map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(key === id), 'data-key': `qs-c-${id}`, onclick: () => S.useKey(app, id) }, id === 'off' ? 'No shortcut' : t.map((c) => h('kbd', {}, c))))),
    h('p', { class: `qa-st ${k.off ? '' : k.on && !k.bad ? 'ok' : k.bad ? 'warn' : ''}`, role: 'status', 'data-key': 'qs-key-say' }, k.off ? 'Open it from Window › Extensions › MOE Quick' : k.say || (k.on ? `Ready. Press it anywhere in ${W.app}` : 'One moment…')),
    padOf(app),
    X.slider('qs-tap', { label: 'Longer than this is a hold', unit: 'ms', value: P.tapMs(app), min: P.TAP.min, max: P.TAP.max, step: 10, reset: P.TAP.def, title: 'Raise it if the wheel closes when you only meant to tap', commit: (v) => S.setPie(app, { tapMs: Math.round(v / 10) * 10 }) })
  ];
}

/* ---------- More ---------- */
let more = null, before = null;
function about(app) {
  const S = QS(), set = app.services.settings.get(), up = set.updates || {}, changes = JSON.stringify([S.own(app), set.ui.pie]);
  if (before && before.now !== changes) before = null; // something was chosen since: there is nothing to put back
  const news = () => h('ul', {}, require('./chrome').PLUGIN_NEWS.quick.slice(0, 4).map(([, t, d]) => h('li', {}, h('b', {}, t), ` ${d}`)));
  const tips = () => h('ul', {}, [['Right-click a button', 'puts another tool there'], ['Just type', 'searches every tool, effect and preset'], ['Hold the shortcut', 'move, let go, and it runs'], ['Drag a button here', 'swaps it with another']].map(([t, d]) => h('li', {}, h('b', {}, t), ` ${d}`)));
  const items = [['tips', 'Quick moves', 'Four things that save a click', 'bolt', tips], ['new', 'What’s new', '', 'gift', news], ['send', 'Send a problem', 'In an email of your own', 'mail', () => S.problem(app)]];
  const tap = (id) => { more = more === id ? null : id; if (id === 'send' && more) require('./problem').fresh({ kind: 'note' }); app.render(); };
  const reset = () => { if (before) { const b = before; before = null; S.save(app, b.was); S.renew(app); return; }
    const was = { quick: S.own(app), pie: Object.assign({}, set.ui.pie) }; S.reset(app); const n = app.services.settings.get().ui; before = { was, now: JSON.stringify([S.own(app), n.pie]) }; app.render(); };
  const line = (ic, t, d) => [icon(ic, 'sm'), h('span', {}, t, d ? h('small', {}, d) : null)];
  return [
    h('div', { class: 'qa-ver' }, h('div', {}, h('b', {}, 'MOE Quick'), h('span', {}, `Version ${app.services.version}`)), h('div', { class: 'qa-up' }, S.update(app))),
    h('div', { class: 'qs-list qa-more' }, items.map(([id, t, d, ic, body]) => [
      h('button', { 'data-key': `qs-i-${id}`, 'aria-expanded': String(more === id), onclick: () => tap(id) }, line(ic, t, d), icon(more === id ? 'chevronDown' : 'chevronRight', 'sm')),
      more === id ? h('div', { class: 'qs-in', 'data-key': `qs-b-${id}` }, body()) : null]),
    h('button', { 'data-key': 'qs-i-reset', onclick: reset }, before ? line('undo', 'Put my settings back', 'The look and the shortcut are as they came') : line('restore', 'Reset look and shortcut', 'Your tools stay as they are'))),
    S.sw('where', 'Open at the mouse', (set.ui.pie || {}).globalTarget === 'panel' ? 'Now it opens in its panel' : '', (set.ui.pie || {}).globalTarget !== 'panel', () => S.setPie(app, { globalTarget: (set.ui.pie || {}).globalTarget === 'panel' ? 'window' : 'panel' })),
    S.sw('motion', 'Animation', '', S.own(app).motion !== 'reduced', () => S.set(app, { motion: S.own(app).motion === 'reduced' ? 'calm' : 'reduced' })),
    typeof up.trial === 'boolean' ? S.sw('trial', 'Trial versions', up.trial ? 'They install by themselves' : 'Released versions only', up.trial, () => { app.services.settings.update({ updates: { trial: !up.trial } }); app.render(); }) : null
  ];
}
/** The card was left: nothing is being tried any more. */
function left() { trying = null; more = null; before = null; pad = null; }
/* ---------- the tools of one button: every tool is its own picture; the wheel on top wears the one the mouse is on ---------- */
function mini(app, eight, slot) {
  const look = K.idOf(app.services.settings.get().ui.pie || {}), L = K.create(look, { hold: true }), svg = document.createElementNS(NS, 'svg'), k = 42 / K.BOX;
  svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.setAttribute('class', `pie-pic look-${look}`); svg.append(...L.nodes());
  const face = (t, a) => { t.className = `qa-i ${a ? `fam-${K.famOf(a)}` : ''} ${t === tags[slot] ? 'on' : ''}`; t.replaceChildren(icon(a ? a.icon || 'bolt' : 'plus', 'sm')); };
  const tags = eight.map((r, i) => { const [x, y] = K.polar(i * 45, (L.byDirection ? 105 : L.r) * k); return h('i', { class: 'qa-i', style: { left: `${x}px`, top: `${y}px` } }); });
  if (L.onPlace) L.onPlace((i, x, y) => { tags[i].style.left = `${x * k}px`; tags[i].style.top = `${y * k}px`; });
  eight.forEach((r, i) => face(tags[i], r && A.resolve(r))); setTimeout(() => L.aim(slot, false, null, null), 0);
  return { el: h('div', { 'data-fresh': '', class: `qa-w qa-m qk-wheel look-${look}`, 'aria-hidden': 'true' }, svg, tags), wear: (a) => face(tags[slot], a) };
}
/** Still pictures, each drawn once and a few at a time: a page of them never holds the wheel up. */
const shots = new Map(); let queue = [], busy = null;
function still(app, r, a) {
  const o = QS().own(app), key = [r, o.theme, o.accent].join(), img = h('span', { class: 'qa-p', 'data-p': key }), d = K.demoOf(a);
  if (!d) { img.appendChild(icon(a.icon || 'bolt')); return img; }
  if (shots.has(key)) img.appendChild(h('img', { src: shots.get(key), alt: '' })); else { queue = queue.filter((x) => x.key !== key); queue.push({ key, d }); if (!busy) busy = setTimeout(draw, 0); }
  return img;
}
function draw() {
  const until = Date.now() + 7; while (queue.length && Date.now() < until) { const { key, d } = queue.shift(); if (!shots.has(key)) { const p = require('./quickLight').player(true); p.play(d); shots.set(key, p.el.toDataURL()); } document.querySelectorAll('.qa-p').forEach((e) => { if (e.getAttribute('data-p') === key && !e.querySelector('img')) e.appendChild(h('img', { src: shots.get(key), alt: '' })); }); }
  busy = queue.length ? setTimeout(draw, 12) : null;
}
module.exports = { mini, still, TABS, BODY: { look, open, about }, pic, left };
