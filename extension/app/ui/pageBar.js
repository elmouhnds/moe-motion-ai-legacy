'use strict';
/**
 * The bar that knows what it put in the comp (v1.36, docs/features/PAGE_TOUCHES.md): Entry's bar (entryBar.js) for the pages
 * that run one tool: Text · Numbers · Backgrounds · Templates · Looks · Styles.
 *   Apply     nothing of this page is there yet
 *   Applied   this very thing is there — Remove takes it off
 *   Update    you changed something since: it says what, and Update replaces it: its own checkpoint goes back and the tool runs
 *             again at the time it was first put (`at`) on the layers it was put on — never a second copy, never an edit of
 *             what the tool wrote
 * A record is made only by a run from these pages and lasts for the session. It is believed only while After Effects agrees:
 * when the panel reads After Effects again, one read (`rigs.present`) looks for what the run made and drops what is gone.
 * What may stand side by side is its own SLOT: an In and an Out, a shadow and a glow. Two titles, or two shadows, replace.
 */
const { h, icon } = require('./dom');

/** The tools with a record: slot, whether it needs the selection (free = it makes its own layer), the params the label says. */
const TOOLS = {
  'text.title': { slot: () => 'title', id: ['titleId'] },
  'text.animate': { slot: (a, app) => { const lib = app.services.textLibrary, p = lib && lib.get(a.presetId); return `text-${p && p.kind === 'out' ? 'out' : 'in'}`; }, id: ['presetId'] },
  'quick.typewriter': { slot: () => 'words', id: [] },
  'quick.counter': { slot: () => 'words', id: [] },
  'design.background': { slot: () => 'background', free: true, id: ['palette', 'colors', 'paletteName'] },
  'design.template': { slot: () => 'template', free: true, id: ['template'] },
  'design.style': { slot: (a) => `style-${/Shadow$/.test(a.style) ? 'shadow' : a.style}`, id: ['style'] },
  'glass.thick': { slot: () => 'glass', id: ['look'] },
  'glass.apply': { slot: () => 'glass', id: ['look'] }
};
const handles = (tool) => !!TOOLS[tool];

const ON = new Map(); // comp id → [record], the latest last
const ids = (s) => ((s.ctx && s.ctx.layers) || []).map((l) => l.id);
const compOf = (s) => (s.ctx && s.ctx.comp) || null;
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const okOf = (r) => !!r && (r.status === 'success' || r.status === 'partial');

/** The records of this comp still in force (one restored from History, or whose checkpoint is gone, is not). */
function recordsOf(app, s) {
  const c = compOf(s), all = (c && ON.get(c.id)) || [];
  const live = all.filter((d) => { const cp = app.services.executor.checkpoint(d.cp); return cp && !cp.restored; });
  if (live.length !== all.length) ON.set(c.id, live);
  return live;
}
const drop = (d) => { const all = ON.get(d.comp); if (all) ON.set(d.comp, all.filter((x) => x !== d)); };
/**
 * Is this record what the page is about now?
 *   a background: the comp has one · a template: its layer is selected, or you are still where you put it · glass: its layer or
 *   one of the glass layers is selected · the rest: exactly the layers it was put on
 */
function fits(d, s) {
  const sel = ids(s), c = compOf(s);
  if (d.slot === 'background') return true;
  if (d.slot === 'template') return sel.some((x) => d.made.includes(x)) || (Math.abs(Number(c.time || 0) - d.at) <= 0.5 / (c.frameRate || 25) && same(sel, d.sel));
  if (d.slot === 'glass') return sel.length > 0 && sel.every((x) => d.sel.includes(x) || d.made.includes(x));
  return sel.length > 0 && same(sel, d.sel);
}
/** What a run depends on beyond its args: the client whose colours it takes. */
function sigOf(app, spec) {
  let a = spec.args;
  try { if (spec.tool === 'design.template') a = require('./studio/library').brandedArgs(app, a); } catch (_) { /* no client */ }
  return JSON.stringify([spec.tool, a]);
}
function onNow(app, s, spec) {
  if (!handles(spec.tool) || !compOf(s)) return null;
  const slot = TOOLS[spec.tool].slot(spec.args, app);
  return recordsOf(app, s).filter((d) => d.slot === slot && fits(d, s)).pop() || null;
}

/** What changed since it was put there: [[name, from, to]] in the tool's own words. */
function changes(app, d, spec) {
  const out = [];
  if (d.label !== spec.label) out.push(['', d.label, spec.label]);
  if (d.tool !== spec.tool) return out;
  const P = (app.services.registry.get(spec.tool) || {}).params || {}, skip = d.label !== spec.label ? TOOLS[spec.tool].id : [];
  const say = (k, v) => {
    const p = P[k] || {}, o = (p.options || []).find((x) => (x && x.value !== undefined ? x.value : x) === v);
    if (v === undefined || v === null || v === '') return p.type === 'string' ? 'empty' : 'its own';
    if (typeof v === 'boolean') return v ? 'on' : 'off';
    if (typeof v === 'number') return `${Math.round(v * 1000) / 1000}${p.unit ? (/^[%°×]$/.test(p.unit) ? p.unit : ` ${p.unit}`) : ''}`;
    return o && o.label ? o.label : String(v);
  };
  Object.keys(Object.assign({}, d.args, spec.args)).forEach((k) => { if (!skip.includes(k) && !eq(d.args[k], spec.args[k]) && !(P[k] && P[k].showIf && !P[k].showIf(spec.args) && !P[k].showIf(d.args))) out.push([(P[k] || {}).label || k, say(k, d.args[k]), say(k, spec.args[k])]); });
  return out;
}

/** The bar's state: { mode: 'no' | 'go' | 'is' | 'up', d, ch }. */
function look(app, s, spec, rd) {
  // Update and Remove work on the layers of the record, so a page whose glass layer is selected is not "blocked"
  const d = s.ctx ? onNow(app, s, spec) : null;
  if (!d) return { mode: rd.ok ? 'go' : 'no', d: null, ch: [] };
  if (d.sig === sigOf(app, spec)) return { mode: 'is', d, ch: [] };
  return rd.ok || (rd.kind !== 'input' && !same(ids(s), d.sel)) ? { mode: 'up', d, ch: changes(app, d, spec) } : { mode: 'no', d, ch: [] };
}
const where = (d) => (TOOLS[d.tool].free ? 'In the comp' : `On ${d.sel.length} layer${d.sel.length === 1 ? '' : 's'}`);
const VERB = { is: ['check', 'Applied'], up: ['refresh', 'Update'], go: ['play', 'Apply'], no: ['play', 'Apply'] };
const tipOf = (v, spec, rd) => (v.mode === 'no' ? rd.hint : v.mode === 'is' ? `It is ${where(v.d).toLowerCase()}. Change anything and this becomes Update` : v.mode === 'up' ? `Takes off the one that is there and puts this in its place, at ${v.d.at.toFixed(2)} s` : `Apply ${spec.label} · one Ctrl+Z`) + (v.d && TOOLS[spec.tool].free ? ' · Alt+click: adds another one' : '');
/** The line under the name: what changed, or where it is. */
function lineOf(v) {
  if (v.mode === 'is') return where(v.d);
  const c = v.ch[0];
  return c ? [h('span', { class: 'ab-c' }, c[0] ? `${c[0]} ` : '', `${c[1]} → `, h('b', {}, c[2])), v.ch.length > 1 ? h('span', { class: 'ab-c' }, `+${v.ch.length - 1} more`) : null] : 'Changed';
}
const allChanges = (v) => v.ch.map((c) => `${c[0] ? `${c[0]}: ` : ''}${c[1]} → ${c[2]}`).join('\n');
const removeBtn = (app, s, v, key) => (v.d ? h('button', { class: 'ab-u', 'data-key': `${key}-off`, disabled: !!s.running, title: `Takes it off again${v.mode === 'up' ? ' (the one that is there now)' : ''}`, onclick: () => takeOff(app, v.d) }, 'Remove') : null);
const applyInner = (v) => [h('span', { class: 'ab-i', 'aria-hidden': 'true' }, icon(VERB[v.mode][0], 'sm')), VERB[v.mode][1]];

/** The whole bar of a page. o: { key, btn, aria, cls, rd, line, full, warn, spec, run({ add }) }: `run` is the page's own Apply. */
function bar(app, s, o) {
  const v = look(app, s, o.spec, o.rd), n = v.ch.length;
  return h('div', { class: `cc-mix cc-pick ab m-${v.mode} ${o.cls || ''} ${v.mode === 'no' ? 'blocked' : ''}`, 'data-key': o.key, role: 'region', 'aria-label': o.aria },
    h('div', { class: 'cc-mix-row' },
      h('span', { class: 'ab-t', role: 'status', title: v.mode === 'up' ? allChanges(v) : v.mode === 'is' ? where(v.d) : o.full || o.line || '' },
        h('b', {}, v.mode === 'up' ? [`${n || 1} change${n > 1 ? 's' : ''}`, h('span', { class: 'ab-w' }, ' to update')] : o.spec.label),
        h('span', { class: `ab-s ${o.warn && v.mode === 'go' ? 'warn' : ''}` }, v.mode === 'is' || v.mode === 'up' ? lineOf(v) : o.line || '')),
      removeBtn(app, s, v, o.btn),
      h('button', { class: 'btn primary cc-apply', 'data-key': o.btn, disabled: !!(v.mode === 'no' || s.running), title: tipOf(v, o.spec, o.rd), onclick: (e) => o.run({ add: !!(e && e.altKey) }) }, applyInner(v))));
}

const setSel = (app, comp, layerIds) => app.services.host.call('layers.setSelection', { items: [{ compId: comp, layerIds, mode: 'set' }] });
/** Put the comp back to before record d, with the layers it was put on selected again. */
async function back(app, d) {
  const r = await app.services.executor.restore(d.cp);
  if (!r.ok) return r;
  if (!TOOLS[d.tool].free && d.sel.length) { await app.refreshContext(true); if (!same(ids(app.state.get()), d.sel)) await setSel(app, d.comp, d.sel); }
  await app.refreshContext(true);
  return { ok: true };
}
async function takeOff(app, d) {
  if (app.state.get().running) return null;
  await confirm(app);
  if (!recordsOf(app, app.state.get()).includes(d)) { app.toast('It is not there any more: it was undone or deleted in After Effects', 3600, 'warn'); app.render(); return null; }
  const ex = app.services.executor, go = () => back(app, d), r = ex.batch ? await ex.batch(`MOE: Remove ${d.label}`, go) : await go();
  drop(d);
  if (r && r.ok) app.toast(`${d.label} taken off`, 2200, 'ok'); else app.toast(`Could not take it off: ${((r && r.errors) || ['not run']).join(' · ')}`, 5000, 'warn');
  app.render();
  return r;
}

/** What the run left in the comp, for `rigs.present`. */
function tracesOf(tool, r, data) {
  const q = r.result || {}, out = [];
  if (tool === 'design.background') out.push({ layerId: data.layerId });
  else if (tool === 'design.template') (data.container ? [data.container.layerId] : data.layerIds || []).forEach((id) => out.push({ layerId: id }));
  else if (data.setups) data.setups.forEach((x) => x.made.forEach((id) => out.push({ layerId: id })));
  else if (data.fx) {
    ((q.fx && q.fx.layers) || []).forEach((L) => L.items.forEach((i) => out.push(Object.assign({ layerId: L.layerId, effect: i.key }, tool === 'design.style' ? { params: i.params.filter((p) => typeof p.after === 'number').map((p) => ({ index: p.index, value: p.after })) } : {}))));
    ((q.keys && q.keys.items) || []).forEach((k) => out.push({ layerId: k.address.layerId, address: k.address, keys: k.written.map((w) => ({ t: w.t, v: w.value })) }));
  } else (data.items || []).forEach((i) => out.push({ layerId: i.layerId, animator: i.name }));
  return out.slice(0, 80);
}
const madeOf = (data) => (data.setups ? data.setups.flatMap((x) => x.made) : data.container ? [data.container.layerId] : data.layerId ? [data.layerId] : data.layerIds || []);

/** Apply, or Update in place. o.add (Alt): a tool that makes its own layer makes another one. */
async function apply(app, spec, o = {}) {
  const T = TOOLS[spec.tool], add = !!o.add && !!(T && T.free), say = (r) => (r ? (r.errors || r.reasons || [r.status]).join(' · ') : 'not run');
  if (app.state.get().running) return null;
  if (T && !add && onNow(app, app.state.get(), spec)) await confirm(app); // undone in After Effects a moment ago: then this is a plain Apply
  const s = app.state.get(), prev = add ? null : onNow(app, s, spec), comp = compOf(s), sig = sigOf(app, spec);
  if (prev && prev.sig === sig) return { status: 'success', summary: `${spec.label} is there already`, already: true };
  const at = prev ? prev.at : comp ? Number(comp.time || 0) : 0, sel = prev ? prev.sel : ids(s);
  const go = async () => {
    if (prev) {
      const b = await back(app, prev);
      drop(prev);
      if (!b.ok) { app.toast(`Cannot go back to before it (${(b.errors || []).join(' · ')}). Nothing new was added`, 5000, 'warn'); return null; }
    }
    return app.runTool(spec.tool, spec.args, Object.assign({ label: spec.label }, prev ? { at } : {}));
  };
  const ex = app.services.executor, r = prev && ex.batch ? await ex.batch(`MOE: Update ${spec.label}`, go) : await go();
  if (!r) return r;
  if (!okOf(r)) { app.toast(`${spec.label}: ${say(r)}${prev ? '. The one before was taken off; Ctrl+Z brings it back' : ''}`, 5000, 'err'); app.render(); return r; }
  const cp = T && comp && r.checkpointId ? ex.checkpoint(r.checkpointId) : null;
  if (cp) {
    const d = { slot: T.slot(spec.args, app), comp: comp.id, tool: spec.tool, args: JSON.parse(JSON.stringify(spec.args)), label: spec.label, sig, at, sel, made: madeOf(cp.data), cp: cp.id, there: tracesOf(spec.tool, r, cp.data) };
    ON.set(comp.id, (ON.get(comp.id) || []).concat(d).slice(-24));
    app.state.set({ tune: null }); // this bar tunes it: the strip under the header would be a second place for the same numbers
  }
  app.toast(r.summary || spec.label, 2600, r.status === 'partial' ? 'warn' : 'ok');
  app.render();
  return r;
}

/**
 * Is it all still there? One read-only call when After Effects was read again and this comp has records: what a Ctrl+Z, a
 * delete or a change by hand took away may not be called "Applied" here. Refused while After Effects has the focus (AWAY).
 */
async function confirm(app) {
  const s = app.state.get(), ex = app.services.executor;
  if (!compOf(s) || ex.running || confirm.busy) return;
  const list = recordsOf(app, s).filter((d) => d.there.length);
  if (!list.length) return;
  confirm.busy = true; let gone = 0;
  try {
    const got = (await app.services.host.call('rigs.present', { compId: compOf(s).id, items: list.flatMap((d) => d.there) })).there;
    let i = 0;
    list.forEach((d) => { const all = got.slice(i, i + d.there.length).every(Boolean); i += d.there.length; if (!all) { drop(d); gone++; } });
  } catch (e) { if (e.code !== 'AWAY' && e.code !== 'TIMEOUT' && app.services.logger) app.services.logger.warn('ui', 'could not check what is applied', { message: e.message }); } finally { confirm.busy = false; }
  if (gone) app.render();
}

module.exports = { TOOLS, handles, look, bar, apply, takeOff, confirm, onNow, changes, recordsOf, lineOf, tipOf, allChanges, removeBtn, applyInner, forget: () => ON.clear() };
