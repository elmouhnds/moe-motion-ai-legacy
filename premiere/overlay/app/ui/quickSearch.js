'use strict';
/** The search in Premiere Pro: its commands, its effects and transitions as this Premiere lists them, and the clips' own numbers. */
const RK = require('./quickRank'), AM = require('../../features/quickapply/amounts'), C = require('../../core/pr/commands'), R = require('../../core/pr/run'), W = require('./host');
const USED = 'quick-used', LIST = 'pr-list', KEEP = 200;
const EVERYDAY = ['Lumetri Color', 'Gaussian Blur', 'Add Edit', 'Cross Dissolve', 'Opacity'];

/** "AE.ADBE Dip To Black" -> "Dip To Black": Premiere gives a transition's match name only. */
const pretty = (m) => String(m).replace(/^(AE|PR)\./, '').replace(/^ADBE\s+/, '').replace(/\s+New$/, '').trim();
/** The list read from Premiere, kept on the disk. Checked: names only. */
function clean(d) {
  const t = (v) => typeof v === 'string' && v.length > 0 && v.length < 200 && v.indexOf('|') < 0;
  return { version: String((d && d.version) || ''), effects: ((d && d.effects) || []).filter((x) => x && t(x.m) && t(x.n)).slice(0, 5000), transitions: ((d && d.transitions) || []).filter(t).slice(0, 2000) };
}
const CATS = new WeakMap();
function catalogOf(app) {
  let c = CATS.get(app); if (c) return c;
  let data = clean(null), asked = null, fresh = false;
  try { data = clean(app.services.store.get(LIST, null)); } catch (_) { /* read again */ }
  const L = app.services.link;
  c = {
    get data() { return data; }, get stamp() { return data; },
    /** false only while a list is really being read */
    ready: () => data.effects.length > 0 || !asked,
    get() {
      if (fresh) return Promise.resolve();
      if (!asked) asked = L.join().then(() => (L.linked ? L.call('lists') : null)).then((d) => { if (!d) return; const n = clean(Object.assign({}, d, { version: L.version })); if (n.effects.length) { data = n; fresh = true; try { app.services.store.set(LIST, n); } catch (_) { /* this time only */ } } }).finally(() => { asked = null; });
      return asked;
    }
  };
  CATS.set(app, c); return c;
}

const BUILT = new WeakMap();
/** Everything there is, as search items. */
function aeItems(app) {
  const d = catalogOf(app).data, own = R.keysOf(app), key = JSON.stringify(own), had = BUILT.get(app);
  if (had && had.d === d && had.key === key) return had.items;
  const fx = d.effects.length ? d.effects.map((e) => [e.m, e.n]) : C.EFFECTS.map(([n]) => ['', n]);
  const tr = d.transitions.length ? d.transitions.map((m) => [m, pretty(m)]) : C.TRANSITIONS.map((n) => ['', n]);
  const items = [].concat(
    require('./pro').items(),
    C.COMMANDS.map((c) => ({ ref: `ae:${c[0]}`, name: C.base(c[0]), kind: 'ae-command', icon: c[3], tag: C.keyFor(c[0], own).split('+').join(' ') || 'No shortcut', desc: `${c[1]} ${c[7]}`, command: c[0], soon: !c[6] })),
    Object.keys(C.VALUES).map((k) => ({ ref: `val:${k}`, name: C.VALUES[k].name, kind: 'ae-value', icon: C.VALUES[k].icon, tag: 'Clip value', desc: '' })),
    fx.map(([m, n]) => ({ ref: `fx:${m}|${n}`, name: n, kind: 'ae-effect', icon: 'wand', tag: C.CATEGORY.get(n) || 'Effect', desc: '' })),
    tr.filter(([, n]) => n !== 'Cross Dissolve').map(([m, n]) => ({ ref: `tr:${m}|${n}`, name: n, kind: 'ae-preset', icon: 'grade', tag: 'Transition', desc: 'video transition' }))
  ).map((x) => Object.assign({ id: x.ref }, x));
  BUILT.set(app, { d, key, items });
  return items;
}

const usedOf = (app) => { try { return app.services.store.get(USED, {}) || {}; } catch (_) { return {}; } };
function noteUse(app, id, name) {
  try {
    const u = Object.assign({}, usedOf(app)); u[id] = { n: ((u[id] || {}).n || 0) + 1, at: Date.now(), name };
    Object.keys(u).sort((a, b) => u[b].at - u[a].at).slice(KEEP).forEach((k) => delete u[k]);
    app.services.store.set(USED, u);
  } catch (_) { /* the order only */ }
}
const runnable = (app, x) => Object.assign({}, x, { run: () => { noteUse(app, x.id, x.name); return R.run(app, x.ref, x.name); } });
/** v1.40 "cut" stays the cut everybody means: a Pro command comes first only when its own name is being typed. */
function results(app, q) {
  const w = low(q), l = RK.rank(aeItems(app), C.words(q), { used: usedOf(app) }), late = (x) => x.kind === 'ae-pro' && !(w.length > 3 && low(x.name).indexOf(w) === 0);
  return l.filter((x) => !late(x)).concat(l.filter(late)).map((x) => runnable(app, x));
}

/** "blur 40": what those words name, each with that number. */
function numbers(app, q) {
  const p = AM.parse(q); if (!p || p.value === undefined) return [];
  const u = usedOf(app), vals = aeItems(app).filter((x) => x.kind === 'ae-value' && AM.of(x).words.some((w) => w === low(p.words) || w === low(p.words).replace(/^ال/, '') || (low(p.words).length > 1 && w.indexOf(low(p.words)) === 0)));
  const seen = new Set(vals.map((x) => x.id)), rest = results(app, p.words).filter((x) => AM.of(x) && !seen.has(x.id)).sort((a, b) => ((u[b.id] || {}).n || 0) - ((u[a.id] || {}).n || 0));
  return vals.concat(rest).map((x) => { const s = AM.of(x), v = AM.clamp(s, p.value), shown = AM.show(s, v);
    return Object.assign({}, x, { amount: v, spec: s, shown, tag: s.label === x.name ? 'Clip value' : s.label, label: `${x.name} ${shown}`, run: () => { noteUse(app, x.id, x.name); return R.run(app, x.ref, `${x.name} ${shown}`, v); } }); });
}
const low = (s) => String(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').trim();
/** A pulled slice. */
function runAmount(app, s, name, v) {
  const held = s.ref ? s.ref : s.prop ? `val:${s.prop}` : (aeItems(app).find((x) => x.kind === 'ae-effect' && x.name === s.fx) || {}).ref || `fx:|${s.fx}`;
  return R.run(app, held, `${name} ${AM.show(s, v)}`, v);
}
function lately(app, n = 5) {
  const u = usedOf(app), by = new Map(aeItems(app).map((x) => [x.id, x])), l = Object.keys(u).sort((a, b) => u[b].at - u[a].at).map((id) => by.get(id)).filter(Boolean).slice(0, n);
  return (l.length ? l : EVERYDAY.map((x) => aeItems(app).find((i) => i.name === x)).filter(Boolean)).map((x) => runnable(app, x));
}
module.exports = { rank: RK.rank, results, numbers, lately, catalogOf, aeItems, usedOf, noteUse, runAmount, pretty, clean, USED, W };
