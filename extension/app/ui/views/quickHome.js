'use strict';
/**
 * MOE Quick Home (v1.12 — the owner: "where is the Q pie plugin?" and "a separate Q pie that installs on its own,
 * whose defaults are After Effects' own shortcuts, and smart ones").
 *
 * MOE Quick was only a floating window that closed when you clicked away, with its settings spread over the other
 * plugins. This is its page (Window › Extensions › MOE Quick Home): an instrument like the other plugins —
 *   the stage    the real pie for the selection you pick (or the one you have), drawn from the same slots the window
 *                shows (quickPie.slotsFor) — every After Effects command with its own shortcut
 *   the slot     click a slice: what it does, its shortcut, what it needs; run it now; in My pie, change it
 *   open it      the global shortcut as key caps, where it opens, Bare / Hold Q / Right hold as lights, and one slider:
 *                Tap ↔ Hold (how short a press keeps the pie open)
 * Nothing here calls the host except Run (a registered tool) and the shortcut helper's own start / stop.
 */
const { h, icon } = require('../dom');
const A = require('../actions');
const Q = require('../quickPie');
const X = require('../ccControls');
const P = require('../pie');
const SC = require('../scope');

const KINDS = [['keys', 'Keys'], ['layer', 'Layer'], ['layers', 'Layers'], ['text', 'Text'], ['shapes', 'Shapes'], ['none', 'Nothing']];
const COMBOS = [['ctrl+shift+space', ['Ctrl', 'Shift', 'Space']], ['ctrl+alt+space', ['Ctrl', 'Alt', 'Space']], ['ctrl+alt+q', ['Ctrl', 'Alt', 'Q']], ['off', ['Off']]];
const KEY = 'quick-home';

const pieOf = (app) => Object.assign({ holdQ: true, rightHold: true, mine: [] }, app.services.settings.get().ui.pie || {});
const setPie = (app, patch) => { app.services.settings.update({ ui: { pie: Object.assign({}, pieOf(app), patch) } }); app.render(); };
const stOf = (app) => Object.assign({ kind: null, slot: null }, app.state.get()[KEY] || {});
const setSt = (app, patch) => app.state.set((s) => ({ [KEY]: Object.assign({}, stOf(app), patch) }));
/** The kind of selection the stage shows: the one picked, or what is selected now. */
const kindOf = (app) => stOf(app).kind || fold(A.profile(app.state.get().ctx));
const fold = (k) => (k === 'shapesMany' ? 'layers' : k);

/** Ready here: a tool of a MOE plugin that is not on this computer says where it is. */
function readyHere(app, a) {
  if (!a) return { ok: false, hint: 'empty slot' };
  const m = SC.missing(app, a);
  return m ? { ok: false, away: true, hint: `in ${m}` } : a.ready(app);
}
/** The MOE set needs a MOE plugin beside Quick. */
const modesHere = (app) => { const r = SC.reach(app); return Q.MODES.filter(([id]) => id !== 'moe' || !r || r.length); };

/** The stage: the real pie, drawn still, slots at their eight directions. */
function stage(app, s, pie, kind) {
  const st = stOf(app);
  const refs = Q.slotsHere(app, kind, pie);
  const mode = Q.modeHere(app, pie);
  const now = fold(A.profile(s.ctx));
  // v1.25: the window's own wheel, chip for chip. In a narrow panel the chips narrow with it, on an oval (css .qh-slot)
  const slots = refs.map((r, i) => {
    const a = A.resolve(r);
    const ang = (i * 45 - 90) * Math.PI / 180;
    const rd = readyHere(app, a);
    return h('button', {
      class: `pie-slot qh-slot ${a ? '' : 'empty'} ${a && !rd.ok && (kind === now || rd.away) ? 'blocked' : ''} ${a && a.kbd ? 'has-kbd' : ''}`,
      'data-key': `qh-slot-${i}`, 'aria-pressed': String(st.slot === i),
      title: a ? `${i + 1} · ${a.label}${a.kbd ? ` · After Effects: ${a.kbd}` : ''}` : `Slot ${i + 1} is empty`,
      style: { left: `calc(50% + ${Math.cos(ang).toFixed(4)} * min(${P.R_BARE}px, 37.5%))`, top: `calc(50% + ${(P.R_BARE * Math.sin(ang)).toFixed(1)}px)` },
      onclick: () => setSt(app, { slot: st.slot === i ? null : i }),
      ondblclick: (e) => { e.preventDefault(); if (a && rd.ok) a.run(app, e); }
    }, a ? icon(a.icon || 'bolt') : icon('plus'), h('span', { class: 'pie-l' }, a ? a.label : '—'), a && a.kbd ? h('span', { class: 'pie-kbd' }, a.kbd.split('+').join(' ')) : null);
  });
  return h('div', { class: 'en-stage qh-stage', 'data-key': 'qh-stage' },
    h('div', { class: 'en-life qh-mode', role: 'radiogroup', 'aria-label': 'What the pie holds', 'data-key': 'qh-mode' }, modesHere(app).map(([id, label, title]) => h('button', {
      class: 'en-life-b', role: 'radio', 'aria-checked': String(mode === id), 'data-key': `qh-mode-${id}`, title,
      onclick: () => setPie(app, Object.assign({ qmode: id }, id === 'mine' && !(pie.mine || []).some(Boolean) ? { mine: Q.slotsForKind(kind, Object.assign({}, pie, { qmode: 'ae' })) } : {}))
    }, label))),
    h('div', { class: 'qh-pie', 'data-key': 'qh-pie' },
      h('div', { class: 'qh-centre', 'data-key': 'qh-centre' }, icon('search', 'sm'), h('b', {}, mode === 'mine' ? 'My pie' : (A.CONTEXT_LABEL[kind] || 'Nothing selected')),
        h('span', {}, mode === 'ae' ? 'After Effects' : mode === 'moe' ? 'MOE' : 'the same eight'), kind === now && mode !== 'mine' ? h('span', { class: 'qh-now' }, 'your selection') : null),
      slots),
    mode === 'mine' ? null : h('div', { class: 'qh-kinds', role: 'radiogroup', 'aria-label': 'Show the pie for', 'data-key': 'qh-kinds' }, KINDS.map(([id, label]) => h('button', {
      class: `qh-kind ${kind === id ? 'on' : ''}`, role: 'radio', 'aria-checked': String(kind === id), 'data-key': `qh-k-${id}`,
      title: id === now ? `${label} — what you have selected now` : `What the pie shows with ${label.toLowerCase()} selected`,
      onclick: () => setSt(app, { kind: id === now ? null : id, slot: null })
    }, label, id === now ? h('span', { class: 'ae-dot', 'aria-hidden': 'true' }) : null))));
}

/** The picked slot: what it is, its shortcut, what it needs; Run; in My pie, what to put there. */
function slotCard(app, s, pie, kind) {
  const st = stOf(app);
  if (st.slot == null) return h('div', { class: 'qh-hint', 'data-key': 'qh-card' }, 'Click a slice to see it · double-click runs it on your selection');
  const mode = Q.modeHere(app, pie);
  const refs = Q.slotsHere(app, kind, pie);
  const a = A.resolve(refs[st.slot]);
  const rd = readyHere(app, a);
  const keys = a && a.kbd ? a.kbd.split('+') : [];
  const groups = mode === 'mine' ? pickerGroups(app, refs[st.slot]) : null;
  return h('div', { class: 'qh-card', 'data-key': 'qh-card' },
    h('div', { class: 'qh-card-h' }, a ? icon(a.icon || 'bolt', 'sm') : icon('plus', 'sm'), h('b', {}, a ? a.label : `Slot ${st.slot + 1} is empty`),
      h('span', { class: 'qh-dir' }, ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'][st.slot], ' · key ', String(st.slot + 1))),
    a ? h('div', { class: 'qh-card-l' }, keys.length ? [h('span', { class: 'qh-caps' }, keys.map((k) => h('kbd', {}, k))), h('span', {}, 'in After Effects')]
      : h('span', {}, a.where === 'After Effects' ? 'No default shortcut in After Effects — the pie is the shortcut' : `${a.where}${a.hint ? ` · ${a.hint}` : ''}`)) : null,
    h('div', { class: 'qh-card-a' },
      a ? h('button', { class: 'btn primary sm', 'data-key': 'qh-run', disabled: !rd.ok, title: rd.ok ? `Run ${a.label} on your selection` : `Needs: ${rd.hint}`, onclick: (e) => a.run(app, e) }, icon('play', 'xs'), rd.ok ? 'Run now' : rd.hint) : null,
      mode === 'mine' ? h('select', { 'aria-label': `Slot ${st.slot + 1}`, 'data-key': 'qh-pick', onchange: (e) => { const mine = Array.from({ length: 8 }, (_, i) => (pie.mine || [])[i] || null); mine[st.slot] = e.target.value || null; setPie(app, { mine }); } },
        h('option', { value: '', selected: !refs[st.slot] }, '— empty —'),
        groups.map(([g, items]) => h('optgroup', { label: g }, items.map((c) => h('option', { value: c.ref, selected: c.ref === refs[st.slot] }, c.label)))))
        : h('button', { class: 'btn ghost sm', 'data-key': 'qh-copy', title: 'Start My pie from these eight', onclick: () => setPie(app, { qmode: 'mine', mine: refs.slice() }) }, icon('copy', 'xs'), 'Make it mine')));
}
/** What a slot of My pie may hold: After Effects' commands and what runs here (a slot keeps what it already holds). */
function pickerGroups(app, held) {
  const r = app ? SC.reach(app) : null;
  const moe = A.catalog().filter((c) => !/^(cmd:copilot|kit:|recipe)/.test(c.ref) && (!r || c.ref === held || (r.length && !SC.missing(app, A.resolve(c.ref)))));
  const by = new Map();
  for (const c of Q.catalog().concat(moe)) { if (!by.has(c.group)) by.set(c.group, []); by.get(c.group).push(c); }
  return [...by.entries()];
}

/** How it opens: the shortcut as key caps, where, the three lights, and the tap time. */
function openIt(app, pie) {
  const key = pie.globalKey || 'ctrl+shift+space';
  const where = pie.globalTarget || 'window';
  const q = app.quickKey;
  const led = (k, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': `qh-led-${k}`, disabled: !!why, title: why || title, onclick: tap }, label);
  return h('section', { class: 'qh-open', 'data-key': 'qh-open', 'aria-label': 'Open it' },
    h('div', { class: 'cc-cap' }, 'Anywhere in After Effects'),
    h('div', { class: 'qh-combos', role: 'radiogroup', 'aria-label': 'Shortcut', 'data-key': 'qh-combos' }, COMBOS.map(([id, caps]) => h('button', {
      class: `qh-combo ${key === id ? 'on' : ''}`, role: 'radio', 'aria-checked': String(key === id), 'data-key': `qh-c-${id}`,
      title: id === 'off' ? 'No global shortcut — hold Q over a MOE plugin instead' : `Press ${caps.join('+')} over the timeline or the viewer`,
      onclick: () => { setPie(app, { globalKey: id }); if (app.applyQuickKey) app.applyQuickKey(); }
    }, caps.map((c) => h('kbd', {}, c))))),
    h('div', { class: 'qh-state', 'data-key': 'qh-state' }, q ? (q.on ? [icon('check', 'xs'), ` Listening: ${q.label}`] : [icon('x', 'xs'), ` Not listening: ${q.reason}`]) : 'Windows only · After Effects must be in front'),
    h('div', { class: 'qh-row' },
      h('div', { class: 'en-life qh-where', role: 'radiogroup', 'aria-label': 'Opens', 'data-key': 'qh-where' }, [['window', 'Own window', 'A small window with the pie, over the timeline or the viewer'], ['panel', 'In the panel', 'No second window: the pie opens where MOE Quick Home is docked']].map(([id, label, title]) => h('button', {
        class: 'en-life-b', role: 'radio', 'aria-checked': String(where === id), 'data-key': `qh-w-${id}`, title, onclick: () => setPie(app, { globalTarget: id }) }, label))),
      X.slider('qh-tap', { label: 'Tap', unit: 'ms', value: Number.isFinite(Number(pie.tapMs)) ? Number(pie.tapMs) : P.TAP.def, min: P.TAP.min, max: P.TAP.max, step: 10, reset: P.TAP.def,
        commit: (v) => setPie(app, { tapMs: Math.round(v / 10) * 10 }) })),
    h('div', { class: 'en-leds qh-leds', 'data-key': 'qh-leds' },
      led('bare', 'Bare', pie.bare !== false, () => setPie(app, { bare: pie.bare === false }), 'Only the wheel and its search over After Effects — no frame, no title bar', where !== 'window' ? 'Only for its own window' : null),
      led('holdq', 'Hold Q', pie.holdQ !== false, () => setPie(app, { holdQ: pie.holdQ === false }), 'Hold Q over a MOE plugin, point, release'),
      led('right', 'Right hold', pie.rightHold !== false, () => setPie(app, { rightHold: pie.rightHold === false }), 'Hold the right mouse button over a MOE plugin')),
    h('div', { class: 'qh-why' }, 'Tap: a press shorter than this keeps the pie open to type or click; longer is a hold — release on a slice to run it.'));
}

/** The MOE plugins on this computer: Quick runs their tools too (docs/features/QUICK_REACH.md). */
function works(app) {
  const r = SC.reach(app), on = r || SC.PAID;
  return h('section', { class: 'qh-works', 'data-key': 'qh-works', 'aria-label': 'Works with' },
    h('div', { class: 'cc-cap' }, 'Runs your plugins'),
    h('div', { class: 'qh-pl' }, SC.PAID.map((p) => h('span', { class: `qh-p ${on.includes(p) ? 'on' : ''}`, 'data-key': `qh-p-${p}`, title: on.includes(p) ? `${SC.NAMES[p]}: its tools are in Quick's search and wheel` : `${SC.NAMES[p]} is not on this computer` },
      on.includes(p) ? icon('check', 'xs') : null, SC.NAMES[p].replace('MOE ', '')))),
    h('div', { class: 'qh-why' }, on.length ? 'Search, MOE and My pie also run the tools of the plugins with a check.' : 'Quick finds After Effects\' effects, presets and commands. Add a MOE plugin and its tools appear here too.'));
}

function render(app) {
  const s = app.state.get();
  const pie = pieOf(app);
  const kind = Q.modeHere(app, pie) === 'mine' ? 'none' : kindOf(app);
  return h('div', { class: 'view cc-page qh', 'data-key': 'qh' },
    h('div', { class: 'qh-top' }, h('div', { class: 'qh-l' }, stage(app, s, pie, kind), slotCard(app, s, pie, kind)), h('div', { class: 'qh-l' }, openIt(app, pie), works(app))));
}

module.exports = { render, KINDS, COMBOS, KEY, kindOf, pickerGroups };
