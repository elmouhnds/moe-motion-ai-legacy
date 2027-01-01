'use strict';
/**
 * MOE Quick Home (v1.12 — the owner: "where is the Q pie plugin?" and "a separate Q pie that installs on its own,
 * whose defaults are After Effects' own shortcuts, and smart ones"). Its page (Window › Extensions › MOE Quick Home):
 *   the wheel     the real one for the selection you pick (or the one you have), in the look you chose
 *   the slot      click a slice: what it does, its shortcut, what it needs; run it now; in My pie, change it
 *   the shortcut  and the way to the settings (v1.28, quickSettings.js: look, shortcut, slices, updates)
 * v1.26 My pie: what a slice holds is found with the wheel's own search (an effect and a preset too), and a slice
 * dragged on another changes places with it.
 * Nothing here calls the host except Run (a registered tool), the search's one read of After Effects' names after a
 * click.
 */
const { h, icon, focusOwn } = require('../dom');
const A = require('../actions');
const Q = require('../quickPie');
const SC = require('../scope');
const K = require('../quickLooks');
const SCRUB = require('../scrub'), W = require('../host');

const KINDS = W.KINDS, SOUND = ['audio', 'Sound'], each = (app) => W.cases && SC.quickAlone(app); // v1.50 docs/features/QUICK_CASES.md
const COMBOS = require('../../../core/platform/hostWin').COMBOS.map((id) => [id, require('../../../core/platform/hotkeyWin').COMBOS[id].label.split('+')]).concat([['off', ['Off']]]);
const KEY = 'quick-home';

const pieOf = (app) => Object.assign({ holdQ: true, rightHold: true, mine: [] }, app.services.settings.get().ui.pie || {});
const setPie = (app, patch) => { app.services.settings.update({ ui: { pie: Object.assign({}, pieOf(app), patch) } }); app.render(); };
const stOf = (app) => Object.assign({ kind: null, slot: null, pick: false }, app.state.get()[KEY] || {});
const setSt = (app, patch) => app.state.set((s) => ({ [KEY]: Object.assign({}, stOf(app), patch) }));
/** The kind of selection the stage shows: the one picked, or what is selected now. */
const kindOf = (app) => stOf(app).kind || fold(nowOf(app));
const nowOf = (app) => (Q.kindHere ? Q.kindHere(app, app.state.get().ctx) : A.profile(app.state.get().ctx));
const fold = (k) => (k === 'shapesMany' ? 'layers' : k);

/** Ready here: a tool of a MOE plugin that is not on this computer says where it is. */
function readyHere(app, a) {
  if (!a) return { ok: false, hint: 'empty slot' };
  const m = SC.missing(app, a);
  return m ? { ok: false, away: true, hint: `in ${m}` } : a.ready(app);
}
/** v1.28: its own eight, or yours. A wheel that was set to MOE's tools stays so until one of these is picked. */
const MODES = Q.MODES.filter(([id]) => id !== 'moe');

const eight = (pie) => Array.from({ length: 8 }, (_, i) => (pie.mine || [])[i] || null);

/* My pie: a slice dragged on another changes places with it. The click that ends a drag is not a click on the slice. */
let dragged = false;
function dragSlot(app, e, from) {
  dragged = false;
  if (e.button) return;
  const el = e.currentTarget, wheel = el.closest('.qh-pie'), all = () => [...wheel.querySelectorAll('.qh-slot')];
  const under = (m) => { const b = all().find((x) => { const r = x.getBoundingClientRect(); return x !== el && m.clientX >= r.left && m.clientX <= r.right && m.clientY >= r.top && m.clientY <= r.bottom; }); return b ? all().indexOf(b) : -1; };
  const paint = (over) => { wheel.classList.toggle('dragging', over !== null); el.classList.toggle('lifted', over !== null); all().forEach((b, k) => b.classList.toggle('drop', k === over)); };
  SCRUB.track(e, { el, both: true, v0: -1, back: null, per: 0, factor: () => 1, value: (_, m) => under(m),
    live: (over) => { dragged = true; paint(over); }, click() {},
    commit: (over) => { paint(null); if (over < 0) return; const m = eight(pieOf(app)); [m[from], m[over]] = [m[over], m[from]]; setSt(app, { slot: null, pick: false }); setPie(app, { mine: m }); } });
}

/** The stage: the window's own wheel in its look, held still, for the selection you pick. */
function stage(app, s, pie, kind) {
  const st = stOf(app);
  const refs = Q.slotsHere(app, kind, pie);
  const mode = Q.modeHere(app, pie);
  const now = fold(nowOf(app));
  const look = K.idOf(pie), r = K.create(look, { hold: true }).r, acts = refs.map((x) => A.resolve(x)), rds = acts.map((a) => readyHere(app, a));
  const on = st.slot != null && acts[st.slot] ? st.slot : -1, open = look === 'fan' ? K.fanAt(on) : null;
  // "needs a layer" is only said for the selection you have; a tool that is not on this computer, always
  const off = acts.map((a, i) => !!a && !rds[i].ok && (kind === now || !!rds[i].away));
  const slots = acts.map((a, i) => {
    const [x, y] = K.polar(open ? open[i].at : i * 45, r);
    return h('button', {
      class: `pie-slot qh-slot ${a ? `fam-${K.famOf(a)}` : 'empty'} ${off[i] ? 'blocked' : ''} ${i === on ? 'hot' : ''} ${a && a.kbd ? 'has-kbd' : ''}`,
      'data-key': `qh-slot-${i}`, 'aria-pressed': String(st.slot === i), 'aria-label': a ? a.label : `Slot ${i + 1} is empty`,
      title: a ? `${i + 1} · ${a.label}${a.kbd ? ` · ${W.app}: ${a.kbd}` : ''}` : `Slot ${i + 1} is empty`,
      style: { left: `${(50 + x / K.BOX * 50).toFixed(2)}%`, top: `${(50 + y / K.BOX * 50).toFixed(2)}%` },
      onpointerdown: mode === 'mine' ? (e) => dragSlot(app, e, i) : undefined,
      onclick: () => { if (dragged) { dragged = false; return; } setSt(app, { slot: st.slot === i ? null : i, pick: false }); },
      ondblclick: (e) => { e.preventDefault(); if (a && rds[i].ok) a.run(app, e); }
    }, a ? icon(a.icon || 'bolt') : icon('plus'), h('span', { class: 'pie-l' }, a ? a.label : '—'), a && a.kbd ? h('span', { class: 'pie-kbd' }, a.kbd.split('+').join(' ')) : null);
  });
  const a = on >= 0 ? acts[on] : null, demo = a && look === 'screen' && !off[on] ? K.demoOf(a) : null;
  let screen = null; if (demo) { const pl = K.player(true); pl.el.setAttribute('data-fresh', ''); screen = pl; }
  if (screen) setTimeout(() => { if (screen.el.isConnected) screen.play(demo); }, 0); // drawn once it is on the page (its colours come from there)
  const centre = a ? [screen && screen.el, h('b', {}, a.label), h('span', {}, off[on] ? rds[on].hint : a.kbd ? a.kbd.split('+').join(' ') : `press ${on + 1}`)]
    : [icon('search', 'sm'), h('b', {}, mode === 'mine' ? 'My pie' : (kind === 'audio' ? SOUND[1] : A.CONTEXT_LABEL[kind] || 'Nothing selected')), h('span', {}, mode === 'ae' ? W.app : mode === 'moe' ? 'MOE' : 'the same eight')];
  return h('div', { class: 'qh-stage', 'data-key': 'qh-stage' },
    h('div', { class: 'qh-seg qh-mode', role: 'radiogroup', 'aria-label': 'What the wheel holds', 'data-key': 'qh-mode' }, MODES.map(([id, label, title]) => h('button', {
      class: 'qh-segb', role: 'radio', 'aria-checked': String(mode === id), 'data-key': `qh-mode-${id}`, title,
      onclick: () => { setSt(app, { slot: null, pick: false }); setPie(app, Object.assign({ qmode: id }, id === 'mine' && !(pie.mine || []).some(Boolean) ? { mine: Q.slotsForKind(kind, Object.assign({}, pie, { qmode: 'ae' })) } : {})); }
    }, label))),
    h('div', { class: `qh-pie qk-wheel look-${look} ${on >= 0 ? 'aiming' : ''} ${on >= 0 && off[on] ? 'no' : ''}`, 'data-key': 'qh-pie' },
      K.picture(look, on, on >= 0 && off[on]), h('div', { class: `qh-centre ${demo ? 'plays' : ''}`, 'data-key': 'qh-centre' }, centre), slots),
    mode === 'mine' ? null : h('div', { class: 'qh-kinds', role: 'radiogroup', 'aria-label': 'Show the wheel for', 'data-key': 'qh-kinds' }, (each(app) ? KINDS.slice(0, -1).concat([SOUND], KINDS.slice(-1)) : KINDS).map(([id, label]) => h('button', {
      class: `qh-kind ${kind === id ? 'on' : ''}`, role: 'radio', 'aria-checked': String(kind === id), 'data-key': `qh-k-${id}`,
      title: id === now ? `${label} — what you have selected now` : `What the wheel shows with ${label.toLowerCase()} selected`,
      onclick: () => setSt(app, { kind: id === now ? null : id, slot: null })
    }, label, id === now ? h('span', { class: 'ae-dot', 'aria-hidden': 'true' }) : null))));
}

/** The picked slot: what it is, its shortcut, what it needs; Run; in My pie, what to put there. */
function slotCard(app, s, pie, kind) {
  const st = stOf(app);
  const mode = Q.modeHere(app, pie);
  if (st.slot == null) return h('div', { class: 'qh-tip', 'data-key': 'qh-card' }, mode === 'mine' ? 'Click a slice to change it. Drag it on another to swap them.' : 'Click a slice to see it. Double-click runs it.', h('br'), 'In the wheel: type a name and a number, blur 40. A slice with three dots can be pulled outward for its number.');
  const refs = Q.slotsHere(app, kind, pie);
  const a = A.resolve(refs[st.slot]);
  const rd = readyHere(app, a);
  const keys = a && a.kbd ? a.kbd.split('+') : [], am = a && require('../../../features/quickapply/amounts').of(a);
  return h('div', { class: 'qh-card', 'data-key': 'qh-card' },
    h('div', { class: 'qh-card-h' }, a ? icon(a.icon || 'bolt', 'sm') : icon('plus', 'sm'), h('b', {}, a ? a.label : `Slot ${st.slot + 1} is empty`),
      h('span', { class: 'qh-dir' }, ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][st.slot], ' · key ', String(st.slot + 1))),
    a ? h('div', { class: 'qh-card-l' }, keys.length ? [h('span', { class: 'qh-caps' }, keys.map((k) => h('kbd', {}, k))), h('span', {}, `in ${W.app}`)]
      : h('span', {}, a.where === W.app ? (/^ae:/.test(a.id) ? `No default shortcut in ${W.app} — the wheel is the shortcut` : `${a.hint} · on the selected ${W.MANY}`) : `${a.where}${a.hint ? ` · ${a.hint}` : ''}`)) : null,
    am && !am.colour ? h('div', { class: 'qh-card-l' }, h('span', {}, `In the wheel, pull it outward to set its ${am.label}`)) : null,
    h('div', { class: 'qh-card-a' },
      a ? h('button', { class: 'btn primary sm', 'data-key': 'qh-run', disabled: !rd.ok, title: rd.ok ? `Run ${a.label} on your selection` : `Needs: ${rd.hint}`, onclick: (e) => a.run(app, e) }, icon('play', 'xs'), rd.ok ? 'Run now' : rd.hint) : null,
      mode === 'mine' ? h('button', { class: `btn sm ${a ? '' : 'primary'}`, 'data-key': 'qh-change', 'aria-expanded': String(!!st.pick), onclick: () => { typed = ''; wantFocus = true; setSt(app, { pick: !st.pick }); } }, icon('search', 'xs'), a ? 'Change' : 'Choose')
        : each(app) ? h('button', { class: 'btn sm', 'data-key': 'qh-change', title: 'Pick another tool for this selection', onclick: () => { require('../quickCases').start(kind, st.slot); require('../quickSettings').tab('slices'); app.go('settings'); } }, icon('search', 'xs'), 'Change')
        : h('button', { class: 'btn ghost sm', 'data-key': 'qh-copy', title: 'Start My pie from these eight', onclick: () => { setSt(app, { slot: null, pick: false }); setPie(app, { qmode: 'mine', mine: refs.slice() }); } }, icon('copy', 'xs'), 'Make it mine')),
    mode === 'mine' && st.pick ? picker(app, st, refs[st.slot]) : null);
}

/* ---------- what a slice of My pie holds: the wheel's own search ---------- */
let typed = '', wantFocus = false;
const FIRST = W.FIRST;
/** Everything a slice may hold, as search items: After Effects' commands, effects and presets, and MOE's tools here. */
function pickItems(app, q, held) {
  const QS = require('../quickSearch'), RK = require('../quickRank');
  const own = pickerGroups(app, held).reduce((l, [g, items]) => l.concat(items.map((c) => {
    const ae = g === W.app, cut = ae ? c.label.indexOf(' · ') : -1;
    return { id: c.ref, ref: c.ref, name: cut > 0 ? c.label.slice(0, cut) : c.label, tag: ae ? (cut > 0 ? c.label.slice(cut + 3).split('+').join(' ') : 'Menu') : g, kind: ae ? 'ae-command' : 'moe', desc: '' };
  })), []);
  const have = new Set(own.filter((x) => x.kind === 'ae-command').map((x) => x.ref.slice(3).replace(/(\.\.\.|…)$/, '')));
  const all = own.concat(QS.aeItems(app).filter((x) => x.kind !== 'ae-command' || !have.has(x.name)).map((x) => Object.assign({}, x, { ref: Q.refOf(x) })));
  return q.trim() ? RK.rank(all, q, { moe: false }).slice(0, 8) : FIRST.map((n) => all.find((x) => x.name === n)).filter(Boolean);
}
const PIC = { 'ae-effect': ['fx', 'wand'], 'ae-preset': ['preset', 'presets'], 'ae-command': ['cmd', 'menu'], moe: ['moe', 'bolt'] };
/** Open the search for slice i, empty and ready to type in. */
function pickFor(app, i) { typed = ''; wantFocus = true; setSt(app, { slot: i, pick: true }); }
function picker(app, st, held) {
  const QS = require('../quickSearch'), cat = QS.catalogOf(app);
  const put = (ref) => { const mine = eight(pieOf(app)); mine[st.slot] = ref; setSt(app, { pick: false }); setPie(app, { mine }); };
  const list = h('div', { class: 'qh-pick-l', role: 'listbox', 'aria-label': 'Results' });
  const input = h('input', { type: 'text', class: 'qh-pick-q', 'data-key': 'qh-pick', placeholder: 'An effect, a preset or a command', spellcheck: 'false', 'aria-label': 'Search what to put on this slice', value: typed });
  let found = [];
  const draw = () => {
    found = pickItems(app, input.value, held);
    list.replaceChildren(...found.map((x, i) => h('button', { class: `qh-pick-i ${i ? '' : 'first'}`, role: 'option', 'aria-selected': String(!i), onclick: () => put(x.ref) },
      h('span', { class: `pie-kind k-${(PIC[x.kind] || PIC.moe)[0]}` }, icon((PIC[x.kind] || PIC.moe)[1], 'xs')), h('b', {}, x.name), h('span', {}, x.tag))));
    if (!found.length) list.append(h('div', { class: 'qh-why' }, `Nothing is called “${input.value.trim()}”`));
    if (!cat.ready()) list.append(h('div', { class: 'qh-why' }, `Reading ${W.reading}…`));
  };
  input.addEventListener('input', () => { typed = input.value; draw(); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && found[0]) put(found[0].ref); if (e.key === 'Escape') { e.stopPropagation(); setSt(app, { pick: false }); } });
  if (!cat.ready()) cat.get().then(() => { if (input.isConnected) draw(); }).catch(() => { /* the commands and MOE's tools are here all the same */ });
  draw();
  const was = document.activeElement; // a redraw of the page keeps the typing where it was
  if (wantFocus || (was && was.getAttribute && was.getAttribute('data-key') === 'qh-pick')) { wantFocus = false; setTimeout(() => focusOwn(input, { preventScroll: true }), 0); }
  return h('div', { class: 'qh-pick', 'data-fresh': '', 'data-key': 'qh-picker' }, h('div', { class: 'qh-pick-h' }, icon('search', 'sm'), input), list,
    held ? h('button', { class: 'btn ghost sm', 'data-key': 'qh-empty', onclick: () => put(null) }, icon('x', 'xs'), 'Leave it empty') : null);
}
/** What a slot of My pie may hold: After Effects' commands and what runs here (a slot keeps what it already holds). */
function pickerGroups(app, held) {
  const r = app ? SC.reach(app) : null;
  const moe = A.catalog().filter((c) => !/^(cmd:copilot|kit:|recipe)/.test(c.ref) && (!r || c.ref === held || (r.length && !SC.missing(app, A.resolve(c.ref)))));
  const by = new Map();
  for (const c of Q.catalog(app).concat(moe)) { if (!by.has(c.group)) by.set(c.group, []); by.get(c.group).push(c); }
  return [...by.entries()];
}

function render(app) {
  const s = app.state.get(), pie = pieOf(app), kind = Q.modeHere(app, pie) === 'mine' ? 'none' : kindOf(app), key = pie.globalKey || 'ctrl+shift+space';
  return h('div', { class: 'view cc-page qh', 'data-key': 'qh' }, h('div', { class: 'qh-l' }, stage(app, s, pie, kind), slotCard(app, s, pie, kind),
    h('button', { class: 'qh-key', 'data-key': 'qh-key', title: 'Look, shortcut, slices and updates', onclick: () => { require('../quickSettings').tab('open'); app.go('settings'); } },
      h('span', { class: 'qh-caps' }, (COMBOS.find(([id]) => id === key) || COMBOS[0])[1].map((c) => h('kbd', {}, c))), h('span', {}, 'Settings'))));
}

module.exports = { picker, pickFor, stOf, setSt, render, KINDS, COMBOS, KEY, kindOf, pickerGroups, pickItems };
