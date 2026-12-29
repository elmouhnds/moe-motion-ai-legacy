'use strict';
/**
 * Entry's bar (v1.35, docs/features/ENTRY_COMPOSER.md): it knows what is on the layers.
 *   Apply     nothing of this page is on them yet: how many layers, and where it starts (the playhead)
 *   Applied   this very move is on them — Remove takes it off
 *   Update    the settings changed since: what changed; Update replaces it where it started (its own checkpoints go back,
 *             then the tool runs again — never a second copy); Reset puts the applied settings back on the page
 * A record belongs to one selection in one comp and lasts for the session. It is believed only while After Effects agrees:
 * coming back from After Effects reads the keys once (`confirm`), so a Ctrl+Z there is not called "Applied" here.
 * An exit made at another time than the entrance is a new move, not a change of it (and Alt+click always adds one).
 */
const { h, icon } = require('./dom');
const M = require('./entryModel');

const ON = new Map(); // comp + layers → [{ st, sig, at, cps, on, n, skipped }], the latest last
const layersOf = (s) => (s.ctx && s.ctx.layers) || [];
const keyOf = (s) => (s.ctx && s.ctx.comp && layersOf(s).length ? `${s.ctx.comp.id}#${layersOf(s).map((l) => l.id).sort((a, b) => a - b).join(',')}` : null);
const sigOf = (st, n) => JSON.stringify(M.runs(st, n));
const cpOf = (app, id) => app.services.executor.checkpoint(id);
/** The records of this selection still in force (one restored from History, or its checkpoint gone, is not). */
function recordsOf(app, s) {
  const k = keyOf(s), all = (k && ON.get(k)) || [], live = all.filter((d) => d.cps.every((id) => { const cp = cpOf(app, id); return cp && !cp.restored; }));
  if (k && live.length !== all.length) ON.set(k, live);
  return live;
}
/** The one the page is about: the same life; else the latest, unless this is an exit (entrance) placed somewhere else. */
function onNow(app, s, st) {
  const list = recordsOf(app, s), same = list.filter((d) => d.st.life === st.life).pop(), last = list[list.length - 1];
  if (same || !last) return same || null;
  const comp = s.ctx.comp, elsewhere = Math.abs(Number(comp.time || 0) - last.at) > 0.5 / (comp.frameRate || 25);
  return st.life !== 'both' && last.st.life !== 'both' && elsewhere ? null : last;
}
const drop = (s, d) => { const k = keyOf(s); if (k && ON.has(k)) ON.set(k, ON.get(k).filter((x) => x !== d)); };

/** What changed between the applied settings and the page's: [[name, from, to, unit]]. */
function changes(a, b, n) {
  const out = [], m = M.moveOf(b), add = (k, x, y, u) => { if (x !== y) out.push([k, x, y, u || '']); }, nm = (list, id) => (list.find((q) => q[0] === id) || [0, id])[1];
  const feel = (st) => (st.feel === 'custom' ? `Mine ${M.ownFeel(st).join('·')}` : nm(M.FEELS, st.feel)), onOff = (v) => (v ? 'on' : 'off'), order = (st) => (st.order === 'selection' ? 'Picked' : `${nm(M.ORDERS, st.order)}${st.order === 'random' ? ` ${st.seed}` : ''}`);
  add('Move', M.moveOf(a).label, m.label); add('', nm(M.LIVES, a.life), nm(M.LIVES, b.life));
  add('Duration', a.duration, b.duration, ' s');
  if (n > 1) { add('Stagger', a.stagger, b.stagger, ' s'); add('Order', order(a), order(b)); add('Spread', nm(M.SPREADS, a.spread), nm(M.SPREADS, b.spread)); }
  if (a.life === 'both' && b.life === 'both') add('Hold', a.hold, b.hold, ' s');
  if (a.move === b.move && m.amount) add(m.amount.label, M.amountOf(a, m), M.amountOf(b, m), m.amount.unit === 'px' ? ' px' : m.amount.unit);
  if (a.move === b.move && m.id === 'slide') add('From', nm(M.EDGES, a.side), nm(M.EDGES, b.side));
  add('Blur', Number(a.blur) || 0, Number(b.blur) || 0, ' px'); add('Feel', feel(a), feel(b));
  add('Fade', onOff(M.fadeOn(a, M.moveOf(a))), onOff(M.fadeOn(b, m))); add('Overshoot', onOff(M.overOn(a, M.moveOf(a))), onOff(M.overOn(b, m)));
  return out;
}
const short = (st) => { const m = M.moveOf(st); return `${m.label}${m.id === 'slide' ? ` from ${(M.EDGES.find(([id]) => id === st.side) || M.EDGES[0])[1]}` : ''} · ${(M.LIVES.find(([id]) => id === st.life) || M.LIVES[0])[1]}`; };
const fullArgs = (app, r) => { const tool = app.services.registry.get(r.tool); return Object.assign(require('../../core/schema').defaults((tool && tool.params) || {}), r.args); };

function bar(app, s) {
  const st = M.stateOf(app), n = layersOf(s).length, rs = M.runs(st, n), args = fullArgs(app, rs[0]);
  const rd = require('./studio/library').readiness(app, { id: 'entry', label: rs[0].label, tool: rs[0].tool, args });
  const d = rd.ok ? onNow(app, s, st) : null, same = !!d && d.sig === sigOf(st, n), ch = d && !same ? changes(d.st, st, n) : [], mode = !rd.ok ? 'no' : same ? 'is' : d ? 'up' : 'go';
  const what = `${n} layer${n === 1 ? '' : 's'}`, names = rs.map((r) => r.label).join(' → ');
  let warn = null, sub = null;
  if (mode === 'go' && s.ctx) { try { const c = require('../../core/toolcard').card(app.services.registry.get(rs[0].tool), args, s.ctx, app.services); warn = (c.warnings && c.warnings[0]) || null; } catch (_) { warn = null; } }
  if (mode === 'no') sub = rd.hint;
  else if (mode === 'is') sub = d.on < d.n ? `On ${d.on} of ${what}` : `On ${what}`;
  else if (mode === 'go') sub = warn || `${what} · starts at ${Number((s.ctx && s.ctx.comp && s.ctx.comp.time) || 0).toFixed(2)} s`;
  const say = (c) => `${c[0] ? `${c[0]} ` : ''}${c[1]} → ${c[2]}${c[3]}`;
  const one = ch[0], diff = one ? [h('span', { class: 'ab-c' }, one[0] ? `${one[0]} ` : '', `${one[1]} → `, h('b', {}, `${one[2]}${one[3]}`)), ch.length > 1 ? h('span', { class: 'ab-c' }, `+${ch.length - 1} more`) : null] : null;
  const add = ' · Alt+click: adds it at the playhead as another move', tip = mode === 'no' ? rd.hint : mode === 'is' ? `It is on the layers. Change anything and this becomes Update${add}` : mode === 'up' ? `Replaces what is on the layers with this, where it started: ${d.at.toFixed(2)} s (Enter)${add}` : `${names} (Enter)`;
  return h('div', { class: `cc-mix cc-pick ab m-${mode} ${rd.ok ? '' : 'blocked'}`, 'data-key': 'en-bar', role: 'region', 'aria-label': 'Entry' },
    h('div', { class: 'cc-mix-row' },
      h('span', { class: 'ab-t', role: 'status', title: ch.length ? ch.map(say).join('\n') : mode === 'is' && d.skipped.length ? `Left out: ${d.skipped.join(', ')}` : sub || '' },
        h('b', {}, mode === 'up' ? [`${ch.length || 1} change${ch.length > 1 ? 's' : ''}`, h('span', { class: 'ab-w' }, ' to update')] : short(st)), h('span', { class: `ab-s ${warn ? 'warn' : ''}` }, sub || diff)),
      d ? h('button', { class: 'ab-u', 'data-key': 'en-undo', disabled: !!s.running, title: mode === 'up' ? 'Puts the settings that are on the layers back on this page' : 'Takes it off the layers', onclick: () => (mode === 'up' ? M.setSt(app, d.st) : takeOff(app)) }, mode === 'up' ? 'Reset' : 'Remove') : null,
      h('button', { class: 'btn primary cc-apply', 'data-key': 'en-apply', disabled: !!(!rd.ok || s.running), title: tip, onclick: (e) => apply(app, { add: !!(e && e.altKey) }) },
        h('span', { class: 'ab-i', 'aria-hidden': 'true' }, icon(mode === 'is' ? 'check' : mode === 'up' ? 'refresh' : 'play', 'sm')), mode === 'is' ? 'Applied' : mode === 'up' ? 'Update' : 'Apply')));
}

/** Put the layers back to before record d: its checkpoints, the last run first. */
async function back(app, d) {
  for (const id of d.cps.slice().reverse()) { const r = await app.services.executor.restore(id); if (!r.ok) return r; }
  await app.refreshContext(true);
  return { ok: true };
}
async function takeOff(app) {
  const s = app.state.get(), d = onNow(app, s, M.stateOf(app));
  if (!d || s.running) return null;
  const ex = app.services.executor, go = async () => back(app, d), r = ex.batch && d.cps.length > 1 ? await ex.batch('MOE: Remove the entry', go) : await go();
  drop(s, d);
  if (r && r.ok) app.toast('Taken off the layers', 2200, 'ok'); else app.toast(`Could not take it off: ${((r && r.errors) || ['not run']).join(' · ')}`, 5000, 'warn');
  app.render();
  return r;
}

/** Apply or Update: Quick Animate once (twice for In + Out, one batch); stops at the first that does not succeed, said. */
async function apply(app, o = {}) {
  const s = app.state.get();
  if (s.running) return null;
  const st = JSON.parse(JSON.stringify(M.stateOf(app))), n = layersOf(s).length, sig = sigOf(st, n), cur = onNow(app, s, st);
  if (cur && !o.add) { await confirm(app); } // undone in After Effects a moment ago: then this is a plain Apply
  const prev = o.add ? null : onNow(app, app.state.get(), st);
  if (prev && prev.sig === sig) return true; // it is on the layers already
  const rs = M.runs(st, n, prev ? prev.at : undefined), done = [], cps = [], on = new Set(); let at = null, skipped = [];
  const go = async () => {
    if (prev) {
      const b = await back(app, prev);
      if (!b.ok) { app.toast(`Cannot go back to before it (${(b.errors || []).join(' · ')}). Nothing new was added`, 5000, 'warn'); drop(s, prev); return false; }
      drop(s, prev);
    }
    for (const r of rs) {
      const res = await app.runTool(r.tool, fullArgs(app, r), { label: r.label });
      const ok = res && (res.status === 'success' || res.status === 'partial');
      if (!ok) { app.toast(`${r.label}: ${res ? (res.errors || res.reasons || [res.status]).join(' · ') : 'not run'}${prev && !done.length ? '. The one before was taken off; Ctrl+Z brings it back' : ''}${done.length ? `. Done before it: ${done.join(', ')} (Ctrl+Z undoes it)` : ''}`, 6000, 'err'); return false; }
      done.push(r.label); if (res.checkpointId) cps.push(res.checkpointId);
      const q = res.result || {}; if (at === null && Number.isFinite(q.at)) at = q.at;
      ((q.keys && q.keys.items) || []).forEach((it) => on.add(it.address.layerId)); skipped = skipped.concat(q.skipped || []);
    }
    return true;
  };
  const ex = app.services.executor;
  const ok = ex && ex.batch && (rs.length > 1 || prev) ? await ex.batch(`MOE: ${prev ? 'Update ' : ''}${rs.map((r) => r.label).join(' + ')}`, go) : await go();
  if (ok) {
    const k = keyOf(s);
    if (k && cps.length === rs.length && at !== null) {
      ON.set(k, (ON.get(k) || []).concat({ st, sig, at, cps, on: on.size, n, skipped: [...new Set(skipped)] }).slice(-6));
      if (ON.size > 30) ON.delete(ON.keys().next().value);
      app.state.set({ tune: null }); // this bar tunes it: the strip under the header would be a second place for the same numbers
    }
    app.toast(done.join(' · '), 2600, 'ok'); app.render();
  }
  return ok;
}

/**
 * Is it still there? One read-only call when the panel read After Effects again and this selection has a record: a key that
 * is gone (Ctrl+Z, deleted, moved by hand) means the bar may not say "Applied". Refused while After Effects has the focus.
 */
async function confirm(app) {
  const s = app.state.get(), ex = app.services.executor;
  if (!s.ctx || !s.ctx.comp || ex.running || confirm.busy) return;
  const list = recordsOf(app, s); if (!list.length) return;
  confirm.busy = true; let gone = 0;
  try {
    for (const d of list) {
      const items = d.cps.flatMap((id) => (cpOf(app, id).data.items || [])).filter((it) => (it.address.matchNames || [])[0] === 'ADBE Transform Group').slice(0, 60);
      let there = true;
      try {
        const got = (await app.services.host.call('keys.snapshot', { compId: s.ctx.comp.id, items: items.map((it) => ({ address: it.address })) })).items;
        there = items.every((it, i) => (it.times || []).every((t) => got[i].snapshot.some((q) => Math.abs(q.t - t) < 0.0005)));
      } catch (e) { if (e.code === 'AWAY' || e.code === 'TIMEOUT') return; there = false; }
      if (!there) { drop(s, d); gone++; }
    }
  } finally { confirm.busy = false; }
  if (gone) app.render();
}

module.exports = { bar, apply, takeOff, confirm, changes, onNow };
