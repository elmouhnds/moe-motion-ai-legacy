'use strict';
/**
 * MOE Quick: the eight of each selection (docs/features/QUICK_CASES.md). For every kind of selection a list with most of what is used on it, and the person's
 * own eight out of it (ui.pie.byKind: { text: [8 refs] }). What is not in a list is one search away. MOE Quick's own plugin for After Effects only (host.js cases, scope.quickAlone).
 */
const { h, icon, focusOwn } = require('./dom');
const A = require('./actions');
const Q = () => require('./quickPie'), HOME = () => require('./views/quickHome');
const HERE = typeof require('./host').cases === 'object' ? require('./host').cases : null; // another program's own lists (premiere/overlay)
const E = (n) => `e:${n}`; // an effect, by its English name; the rest are After Effects' menu names
const LAYER = ['Pre-compose...', 'Duplicate', 'Split Layer', 'Center Anchor Point in Layer Content', 'Fit to Comp', 'Fit to Comp Width', 'Fit to Comp Height', 'Center In View', 'Flip Horizontal', 'Flip Vertical', 'Reset', 'Null Object',
  'Motion Blur', '3D Layer', 'New Mask', 'Bring Layer to Front', 'Send Layer to Back', 'Solo', 'Lock', 'Hide Other Video', 'Add Marker', 'Remove All', 'Copy with Property Links', 'Layer Settings...'];
const TIME = ['Enable Time Remapping', 'Freeze Frame', 'Time-Reverse Layer', 'Time Stretch...', 'Trim Comp to Work Area'];
const LOOK = ['Gaussian Blur', 'Glow', 'Drop Shadow', 'Fill', 'Transform'].map(E);
const LISTS = HERE ? HERE.LISTS : {
  none: ['Solid...', 'Null Object', 'Adjustment Layer', 'Shape Layer', 'Text', 'Camera...', 'Light...', 'New Composition...', 'Import File...', 'New Folder', 'Paste', 'Select All', 'Unlock All Layers', 'Composition Settings...', 'Trim Comp to Work Area', 'Crop Comp to Region of Interest',
    'Add to Render Queue', 'Add to Adobe Media Encoder Queue...', 'Show Grid', 'Show Guides', 'Show Rulers', 'Save', 'Save As...', 'Increment and Save', 'Collect Files...', 'Reduce Project', 'Remove Unused Footage', 'Consolidate All Footage', 'Project Settings...', 'Scripts'],
  layer: LAYER.concat(TIME, ['Auto-trace...', 'Create Shapes from Vector Layer', 'Track Motion', 'Track Camera', 'Stabilize Motion', 'Scene Edit Detection...', 'Frame Mix', 'Auto-Orient...', 'Guide Layer', 'Open Layer', 'Open Layer Source', 'Reveal Layer Source in Project'], LOOK,
    ['Lumetri Color', 'Curves', 'Hue/Saturation', 'Tint', 'Motion Tile', 'Turbulent Displace', 'Corner Pin', 'Linear Wipe', 'Echo', 'Posterize Time'].map(E)),
  layers: ['Sequence Layers...'].concat(LAYER, TIME, ['Guide Layer', 'Auto-Orient...', 'Frame Mix', 'Copy', 'Cut', 'Deselect All'], LOOK, ['Lumetri Color', 'Curves', 'Tint', 'Motion Tile', 'Linear Wipe'].map(E)),
  text: ['Create Shapes from Text', 'Create Masks from Text', 'Convert To Editable Text'].concat(LAYER, ['Time-Reverse Layer', 'Convert Expression to Keyframes'], LOOK,
    ['Stroke', 'Gradient Ramp', '4-Color Gradient', 'Bevel Alpha', 'CC Light Sweep', 'Turbulent Displace', 'Wave Warp', 'Roughen Edges', 'Directional Blur', 'Linear Wipe', 'Echo', 'Tint'].map(E)),
  shapes: ['Group Shapes', 'Create Nulls From Paths'].concat(LAYER, ['Enable Time Remapping', 'Freeze Frame', 'Time-Reverse Layer', 'Auto-Orient...', 'Sequence Layers...', 'Copy'], LOOK,
    ['Gradient Ramp', '4-Color Gradient', 'Stroke', 'Roughen Edges', 'Turbulent Displace', 'Wave Warp', 'Bevel Alpha', 'Radial Wipe', 'Linear Wipe', 'CC RepeTile', 'Motion Tile', 'Echo'].map(E)),
  audio: ['Split Layer', 'Convert Audio to Keyframes', 'Add Marker', E('Stereo Mixer'), 'Duplicate', 'Time Stretch...', E('Bass & Treble'), 'Sequence Layers...', 'Enable Time Remapping', 'Time-Reverse Layer', E('Reverb'), E('Delay'), E('High-Low Pass'), E('Parametric EQ'), E('Backwards'),
    E('Flange & Chorus'), E('Modulator'), E('Tone'), 'Pre-compose...', 'Solo', 'Lock', 'Copy', 'Cut', 'Remove All', 'Trim Comp to Work Area', 'Layer Settings...', 'Open Layer', 'Open Layer Source', 'Reveal Layer Source in Project', 'Add to Adobe Media Encoder Queue...'],
  keys: ['Easy Ease', 'Easy Ease In', 'Easy Ease Out', 'Toggle Hold Keyframe', 'Time-Reverse Keyframes', 'Keyframe Velocity...', 'Keyframe Interpolation...', 'Rove Across Time', 'Convert Expression to Keyframes', 'Add Expression', 'Copy Expression Only', 'Copy with Property Links', 'Separate Dimensions',
    'Reveal Properties with Keyframes', 'Save Animation Preset...', 'Copy', 'Cut', 'Paste', 'Duplicate', 'Select All', 'Deselect All', 'Add Marker', 'Motion Blur', 'Frame Mix', 'Auto-Orient...', 'Trim Comp to Work Area', 'Pre-compose...', 'Null Object']
};
const CASES = HERE ? HERE.CASES : [['none', 'Nothing selected', 'cursor'], ['layer', 'One layer', 'square'], ['layers', 'Several layers', 'layers'], ['text', 'Text', 'type'], ['shapes', 'Shapes', 'shapes'], ['audio', 'Sound', 'lu-audio-waveform'], ['keys', 'Keyframes', 'ease']];
/** Several shapes hold what several layers hold (quickPie.SETS says the same eight for both). */
const fold = (k) => (k === 'shapesMany' ? 'layers' : k);
const bare = (n) => n.replace(/(\.\.\.|…)$/, '');
/** The ref of a name in a list. cat: what this After Effects says it has; what it lacks is not offered - but for the everyday commands, that
    the wheel offers always (quickPie.catalog: an After Effects in another language may know none of the names). */
let library = null;
function one(x, cat) {
  if (HERE) return x;
  if (!library) library = new Set(require('./quickPictures').COMMANDS.map((c) => c[0]));
  if (x.slice(0, 2) !== 'e:') return cat && library.has(x) && !cat.has.has(bare(x)) ? null : `ae:${x}`;
  const n = x.slice(2), m = [].concat(require('./quickPictures').MATCH[n] || []), id = cat ? m.find((y) => cat.fx.has(y)) : m[0];
  return id ? `fx:${id}|${n}` : null;
}
let known = null;
function catOf(app) {
  if (HERE) return null;
  try { const d = require('./quickSearch').catalogOf(app).data; if (!d) return null;
    if (!known || known.d !== d) known = { d, has: new Set((d.commands || []).map(bare)), fx: new Set((d.effects || []).map((e) => e.m)) };
    return known;
  } catch (_) { return null; }
}
/** Every tool offered for this selection, MOE Quick's own eight first. */
function listOf(kind, own, cat) { return [...new Set((own || []).concat((LISTS[kind] || LISTS.none).map((x) => one(x, cat))).filter(Boolean))]; }
/** Only sound is selected: layers that have audio and no picture (AVLayer.hasAudio / hasVideo). */
const isSound = (ctx) => { const l = (ctx && ctx.layers) || []; return !!l.length && l.every((x) => x.sound === true); };
const sound = () => LISTS.audio.slice(0, 8).map((x) => one(x));
/** The person's own eight for this selection, or null. */
function ownOf(kind, pie) { const l = ((pie || {}).byKind || {})[fold(kind)]; return Array.isArray(l) && l.some((r) => typeof r === 'string' && r) ? Array.from({ length: 8 }, (_, i) => (typeof l[i] === 'string' && l[i]) || null) : null; }

/* ---------- the page (quickSettings.js, Slices): the wheel itself, and the tools of the slice that was clicked ---------- */
let kase = null, slot = -1, find = '', moved = false, group = 'all', past = [], pl = null, lit = -1, seen = null, wheelOf = null, built = 0, home = null; // home: the page was opened from the wheel, for one slice; that is where it goes back to
/** Where the page opens: on what is selected, or on the slice that was asked for. */
function start(kind, i, from) { home = from || null; kase = kind ? fold(kind) : null; slot = Number.isInteger(i) && i >= 0 && i < 8 ? i : -1; find = ''; group = 'all'; past = []; lit = -1; seen = null; }
/** Any effect, preset or command by name: the wheel's own search. */
function found(app, q) {
  const C = require('./quickSearch').catalogOf(app); if (!C.ready()) C.get().then(() => app.render()).catch(() => { /* the commands are here all the same */ });
  const same = {}; if (!HERE) Object.values(LISTS).forEach((l) => l.forEach((x) => { const r = one(x); if (r && r.slice(0, 3) === 'fx:') same[r.split('|')[0]] = r; })); // an effect of a list is that one in the search too
  return [...new Set(HOME().pickItems(app, q, null).map((x) => same[String(x.ref).split('|')[0]] || x.ref))].filter((r) => r && A.resolve(r));
}
const GROUPS = [['all', 'All'], ['place', HERE ? 'Clip' : 'Layer'], ['key', 'Keys'], ['time', 'Time'], ['make', 'New'], ['fx', 'Effects']];
const SCALE = 0.755; // the wheel of this page, of the wheel it stands for
const groupOf = (r) => (/^(fx|pr|tr):/.test(r) ? 'fx' : require('./quickLooks').famOf(A.resolve(r)));
/** One picture at a time, in the element that asks for it. */
function play(el, a) {
  const K = require('./quickLooks'), d = a && K.demoOf(a); if (pl) { pl.stop(); pl.el.remove(); pl = null; }
  if (!el || !d) return false;
  pl = require('./quickLight').player(K.still()); el.appendChild(pl.el); const me = pl; if (el.isConnected) pl.play(d); else setTimeout(() => { if (pl === me) pl.play(d); }, 30); return true;
}
/** The tab itself: the wheel of the same selection. */
function top() { home = null; slot = -1; find = ''; play(null); }
/** Esc on the tools goes back to the wheel. */
function back(app) { if (find) { find = ''; app.render(); return true; } if (slot < 0) return false; slot = -1; play(null); if (home) { home(); return true; } app.render(); return true; }
function page(app, pie, setPie) {
  const MY = require('./host').settings ? require('./host').settings() : {}, PIC = MY.pic || null; // the states as its timeline draws them
  const P = Q(), K = require('./quickLooks'), all = P.modeOf(pie) === 'mine', k = kase || fold(P.kindHere(app, app.state.get().ctx)), mine = pie.byKind || {};
  const own = P.slotsForKind(k, { qmode: 'ae' }), eight = P.slotsHere(app, k, pie), name = (CASES.find(([id]) => id === k) || CASES[0])[1];
  const write = (p) => { past.push({ k, slot, pie: { qmode: pie.qmode, mine: pie.mine, byKind: Object.assign({}, mine, { [k]: mine[k] || null }) } }); if (past.length > 30) past.shift(); setPie(app, p); };
  const set = (l) => write(all ? { mine: l } : { qmode: 'ae', byKind: Object.assign({}, mine, { [k]: l && l.join() !== own.join() ? l : null }) });
  const undo = () => { const was = past.pop(); if (!was) return; kase = was.k; slot = -1; play(null); setPie(app, was.pie); };
  const head = all ? h('div', { class: 'qc-h' }, h('b', {}, 'Every selection'), h('span', {}), h('button', { 'data-key': 'qc-each', title: 'The wheel changes with what is selected. Your eight are kept', onclick: () => { slot = -1; setPie(app, { qmode: 'ae' }); } }, 'Fit each one'))
    : h('div', { class: 'qc-k', role: 'radiogroup', 'aria-label': 'When this is selected' }, CASES.map(([id, t, ic]) => h('button', { role: 'radio', 'aria-checked': String(id === k), 'aria-label': t, title: ownOf(id, pie) ? `${t}: your own eight` : t, 'data-key': `qc-k-${id}`, onclick: () => { kase = id; slot = -1; find = ''; group = 'all'; play(null); app.render(); }, onpointerenter: () => { if (PIC && wheelOf) wheelOf.name(t); }, onpointerleave: () => { if (PIC && wheelOf) wheelOf.name(); } }, PIC ? PIC(id) : icon(ic, 'sm'), id === k ? h('span', {}, PIC ? (require('./host').KINDS.find((x) => x[0] === id) || [id, t])[1] : t) : null, ownOf(id, pie) ? h('u', {}) : null)));
  if (slot >= 0) return tools();

  /* ---------- the wheel: click a slice to change it, drag it on another to swap them ---------- */
  // another render (a selection read, a colour) leaves the wheel that is on the screen: the slice under the mouse stays lit, a drag goes on
  const sig = JSON.stringify([k, pie, app.services.settings.get().ui.quick]), corners = () => [
    past.length ? h('button', { class: 'qc-c l', 'data-key': 'qc-undo', title: 'Take back the last change', onclick: undo }, icon('undo', 'sm'), 'Undo') : h('i', { 'data-key': 'qc-no-undo' }),
    !all && ownOf(k, pie) ? h('button', { class: 'qc-c r', 'data-key': 'qc-reset', title: `Back to MOE Quick’s eight for this selection: ${name}`, onclick: () => set(null) }, 'Reset') : null];
  if (wheelOf && wheelOf.sig === sig && wheelOf.el.isConnected) return [head, h('div', { class: 'qc-stage' }, h('div', { 'data-keep': '', 'data-key': wheelOf.key }), corners())];
  const key = `qc-w-${++built}`, L = K.create(K.idOf(pie)), svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.setAttribute('class', `pie-pic look-${K.idOf(pie)}`); svg.setAttribute('aria-hidden', 'true'); svg.append(...L.nodes());
  const at = (i, r) => K.polar(i * 45, r), say = h('div', { class: 'qc-say' }), hint = (t) => { say.textContent = ''; say.appendChild(PIC ? h('span', { class: 'ps-hint' }, t || all ? h('b', {}, t || 'Always these') : null, t ? null : h('small', {}, 'Click: change'), t ? null : h('small', {}, 'Drag: swap')) : h('span', {}, 'Click a slice to change it')); };
  const tags = eight.map((r, i) => { const a = r && A.resolve(r), [x, y] = at(i, (L.byDirection ? 105 : L.r) * SCALE);
    return h('button', { class: `qc-s ${a ? `fam-${K.famOf(a)}` : 'empty'}`, 'data-key': `qc-8-${i}`, style: { left: `${x.toFixed(1)}px`, top: `${y.toFixed(1)}px` }, title: a ? `${i + 1} · ${a.label}. Click to change it, or drag it on another slice` : `Slice ${i + 1} is empty. Click to fill it`, 'aria-label': `Slice ${i + 1}, ${a ? a.label : 'empty'}`,
      onclick: (e) => { if (!e.detail) openAt(i); }, onfocus: () => aim(i) }, icon(a ? a.icon || 'bolt' : 'plus', 'sm'), h('span', {}, a ? a.label : 'Add')); });
  let held = -1;
  const openAt = (i) => { slot = i; find = ''; group = 'all'; seen = null; L.stop && L.stop(); play(null); app.render(); };
  const aim = (i) => { if (i === lit) return; lit = i; tags.forEach((t, n) => t.classList.toggle('on', n === i)); const r = eight[held >= 0 ? held : i], a = i >= 0 && r && A.resolve(r); L.aim(i, false, null, null);
    if (i < 0) { play(null); hint(); return; } say.textContent = ''; if (!play(say, a)) say.appendChild(h('span', {}, a ? a.label : 'Empty')); };
  const over = (e) => { const b = wheel.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y); return d < 41 || d > 126 ? -1 : (Math.round(Math.atan2(x, -y) * 4 / Math.PI) + 8) % 8; };
  const wheel = h('div', { class: `qc-w qk-wheel look-${K.idOf(pie)}`, 'data-fresh': '', 'data-key': key,
    onpointermove: (e) => { if (!moved) aim(over(e)); }, onpointerleave: () => { if (!moved) aim(-1); },
    onpointerdown: (e) => {
      const from = over(e); if (e.button || from < 0) return; const tag = tags[from];
      require('./scrub').track(e, { el: wheel, both: true, v0: -1, back: null, per: 0, factor: () => 1,
        value: (_, m) => { tag.style.transition = 'none'; tag.style.transform = `translate(${m.clientX - e.clientX}px,${m.clientY - e.clientY}px)`; return over(m); },
        live: (n) => { moved = true; held = from; tag.classList.add('up'); aim(n); tags.forEach((t, i) => { if (i !== from) t.style.transform = i === n ? `translate(${parseFloat(tag.style.left) - parseFloat(t.style.left)}px,${parseFloat(tag.style.top) - parseFloat(t.style.top)}px)` : ''; }); }, click: () => openAt(from),
        commit: (n) => { moved = false; lit = -1; wheelOf = null; if (n === null || n < 0 || n === from) { app.render(); return; } const l = eight.slice(); [l[from], l[n]] = [l[n], l[from]]; set(l); } });
    } }, svg, say, tags);
  if (L.onPlace) L.onPlace((i, x, y) => { tags[i].style.left = `${(x * SCALE).toFixed(1)}px`; tags[i].style.top = `${(y * SCALE).toFixed(1)}px`; }); // the Fan moves its slices
  hint(); lit = -1; wheelOf = { sig, key, el: wheel, name: hint };
  return [head, h('div', { class: 'qc-stage' }, wheel, corners())];

  /* ---------- the tools of one slice: what each one does is played before it is chosen ---------- */
  function tools() {
    const now = eight[slot] && A.resolve(eight[slot]), q = find.trim(), list = listOf(k, own, catOf(app)), has = new Set(list.map(groupOf));
    const hits = q ? found(app, q) : list.filter((r) => group === 'all' || groupOf(r) === group);
    if (PIC && !q) hits.sort((x, y) => (eight.includes(x) ? 1 : 0) - (eight.includes(y) ? 1 : 0)); // what is not on the wheel yet comes first
    const put = (r) => { const l = eight.slice(), n = r ? l.indexOf(r) : -1; if (n === slot) { back(app); return; } if (n >= 0) l[n] = l[slot]; l[slot] = r; find = ''; slot = -1; play(null); if (home) home(() => set(l)); else set(l); };
    const small = MY.mini && MY.mini(app, eight, slot), pic = small ? small.el : h('div', { class: 'qc-pic' }), tile = (r) => [...document.querySelectorAll('.qa-t')].find((x) => x.getAttribute('data-key') === `qc-t-${r}`), title = h('b', {}), sub = h('small', {});
    const show = (a, r) => { seen = r || null; title.textContent = a ? a.label : 'Empty'; sub.textContent = !a ? 'Pick a tool for it' : now && a.id === now.id ? `On ${MY.mini ? 'button' : 'slice'} ${slot + 1} now` : now ? `Instead of ${now.label}` : `For ${MY.mini ? 'button' : 'slice'} ${slot + 1}`; if (small) { small.wear(a); const t = r && tile(r), p = t && t.querySelector('.qa-p'); document.querySelectorAll('.qa-t.live').forEach((x) => x.classList.remove('live')); if (play(p || null, p ? a : null)) t.classList.add('live'); } else if (!play(pic, a)) { pic.textContent = ''; pic.appendChild(icon(a ? a.icon || 'bolt' : 'plus')); } else { const i = pic.querySelector('.svg-i'); if (i) i.remove(); } };
    const cell = (r) => { const a = A.resolve(r), i = eight.indexOf(r); if (a && small) return h('button', { class: 'qa-t', 'data-key': `qc-t-${r}`, title: a.kbd ? `${a.label} · ${a.kbd}` : a.label, 'aria-pressed': String(i === slot), onpointermove: () => { if (seen !== r || !pl) show(a, r); }, onfocus: () => { if (seen !== r || !pl) show(a, r); }, onclick: () => put(r) }, MY.still(app, r, a), h('span', { class: 'qa-n' }, a.label), i >= 0 ? h('i', { title: i === slot ? 'On this button' : `On button ${i + 1}: they change places` }, String(i + 1)) : null);
      return a && h('button', { class: `qc-t fam-${K.famOf(a)}`, 'data-key': `qc-t-${r}`, title: a.kbd ? `${a.label} · ${a.kbd}` : a.label, 'aria-pressed': String(i === slot), onpointerenter: () => show(a, r), onfocus: () => show(a, r), onclick: () => put(r) }, icon(a.icon || 'bolt', 'sm'), h('span', {}, a.label), i >= 0 ? h('i', { title: i === slot ? 'On this slice' : `On slice ${i + 1}: they change places` }, String(i + 1)) : null); };
    const input = h('input', { type: 'text', class: 'qc-q', 'data-fk': 'qc-q', 'data-key': 'qc-q', placeholder: MY.mini ? 'Search everything' : 'Search every tool and effect', 'aria-label': 'Search every tool and effect', spellcheck: 'false', value: find });
    input.addEventListener('input', () => { find = input.value; app.render(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && q && hits[0]) { e.preventDefault(); put(hits[0]); } });
    const was = document.activeElement; // the page is drawn again on every key: the typing stays where it was
    if (was && was.getAttribute && was.getAttribute('data-key') === 'qc-q') { const c = was.selectionStart; Promise.resolve().then(() => { if (!input.isConnected || document.activeElement === input) return; focusOwn(input, { preventScroll: true }); try { input.setSelectionRange(c, c); } catch (_) { /* gone */ } }); }
    if (seen && hits.includes(seen)) show(A.resolve(seen), seen); else show(q && hits[0] ? A.resolve(hits[0]) : now);
    if (small) return [
      h('div', { class: 'qa-top', 'data-key': 'qc-top' }, pic, h('div', {}, h('div', { class: 'qa-l', 'data-fresh': '' }, h('div', { class: 'qc-n', role: 'status' }, title, sub), now && eight.filter(Boolean).length > 1 ? h('button', { class: 'qc-x', 'data-key': 'qc-empty', title: 'Leave this button empty', onclick: () => put(null) }, 'Remove') : null), input)),
      q ? null : h('div', { class: 'qc-f', role: 'radiogroup', 'aria-label': 'Kind of tool' }, GROUPS.filter(([id]) => id === 'all' || has.has(id)).map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(group === id), 'data-key': `qc-f-${id}`, onclick: () => { group = id; app.render(); } }, t))),
      h('div', { class: 'qc-g qa-g', 'data-key': `qc-g-${k}-${q ? 'q' : group}`, onpointerleave: () => show(now) }, hits.map(cell), !hits.length ? h('p', { class: 'qs-p' }, `Nothing is called “${q}”`) : null)];
    return [
      h('div', { class: 'qc-top', 'data-fresh': '', 'data-key': 'qc-top' }, h('button', { class: 'qs-ib', 'data-key': 'qc-back', title: 'Back to the wheel (Esc)', 'aria-label': 'Back to the wheel', onclick: () => back(app) }, icon('chevronLeft', 'sm')), pic, h('div', { class: 'qc-n', role: 'status' }, title, sub),
        now && eight.filter(Boolean).length > 1 ? h('button', { class: 'qc-x', 'data-key': 'qc-empty', title: 'Leave this slice empty', onclick: () => put(null) }, 'Remove') : null),
      input,
      q ? null : h('div', { class: 'qc-f', role: 'radiogroup', 'aria-label': 'Kind of tool' }, GROUPS.filter(([id]) => id === 'all' || has.has(id)).map(([id, t]) => h('button', { role: 'radio', 'aria-checked': String(group === id), 'data-key': `qc-f-${id}`, onclick: () => { group = id; app.render(); } }, t))),
      h('div', { class: 'qc-g', 'data-key': `qc-g-${k}-${q ? 'q' : group}`, onpointerleave: () => show(now) }, hits.map(cell), !hits.length ? h('p', { class: 'qs-p' }, `Nothing is called “${q}”`) : null)
    ];
  }
}
module.exports = { where: () => (slot < 0 ? 0 : 1), CASES, LISTS, listOf, isSound, sound, one, fold, ownOf, start, page, back, top };
