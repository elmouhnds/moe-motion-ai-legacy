'use strict';
/**
 * MoGraph Instrument (v1.10, docs/features/MOGRAPH_INSTRUMENT.md — the owner chose it after three rounds of live
 * prototypes: "build it in the panel, and make sure it works effectively, strongly and smartly in After Effects").
 * Control's page for the Layout & Grid section (Bento, Glass and MOE keep the library).
 *
 * It is NOT a second engine: every control writes `grid.build` / `grid.effector`'s own args (`argsFor`, pure, tested),
 * the stage draws with the engine's own maths (layouts.placeMorph + modifiers; the effector through grid/sim.js →
 * effectors.js), and Apply runs the tool through the executor (one Ctrl+Z). The effector's variants ARE the library's
 * tiles (same args), grouped by what they change.
 *
 *   Arrange · Clone   the layouts stand beside the stage (Alt-click a second one = Morph, previewed on the stage);
 *                     Grid: Columns (Arrange) / Columns × Rows (Clone) + Spacing / Row offset on the items;
 *                     Ring / Fan: the ring dial (arc, + clones); others: Clones. Build in is a light on the caption.
 *   Effect            WHAT changes beside the stage (Size · Show / Hide · Move · Turn · Rhythm · Tint), HOW under it
 *                     (the tiles); the falloff shape on the stage with its handles (outer ring = Size, inner = where
 *                     it is full — Softness); Invert · Sweep · Spring as lights; the amounts from 0; Wave / Spring
 *                     tuners when they are on. More (falloff curve, snap, clamp…) is the More Sliders tile.
 *   More              the rest of the section's tiles (Guides, Cells, Colours, Trails, Tracers, Text, Points…).
 */
const { h, icon } = require('../dom');
const W = require('../widgets');
const MG = require('../mgControls');
const S = require('../../../core/schema');
const L = require('../../../features/grid/layouts');
const GT = require('../../../features/grid/tools');
const SIM = require('../../../features/grid/sim');

const KEY = 'mograph';
const MODES = [['arrange', 'Arrange', 'Lay the selected layers out'], ['clone', 'Clone', 'Copies of the selected layer'], ['effect', 'Effect', 'Change a grid’s items near a null'], ['more', 'More', 'Guides, cells, colours, trails, tracers, text…']];
/** The layouts beside the stage: [id, label, grid.build mode, extra args]. */
const LAYOUTS = [['grid', 'Grid', 'rect', {}], ['ring', 'Ring', 'radial', { orient: '2' }], ['fan', 'Fan', 'radial', { orient: '2' }], ['spiral', 'Spiral', 'spiral', {}], ['phyllo', 'Sunflower', 'phyllo', {}], ['path', 'On a Path', 'path', {}], ['globe', 'Globe', 'sphere', {}]];
/** Effect by what it changes; the variants are the library's own effector tiles. */
const INTENTS = [
  { id: 'size', label: 'Size', icon: 'scaleUp', tiles: ['efPush', 'efShrink', 'efSpring', 'efJelly', 'efField'] },
  { id: 'show', label: 'Show / Hide', icon: 'eye', tiles: ['efReveal', 'efFlicker', 'efSawFade'] },
  { id: 'move', label: 'Move', icon: 'moveLR', tiles: ['efMagnet', 'efRepel', 'efGather', 'efScatter', 'efInertia', 'efBounce'] },
  { id: 'turn', label: 'Turn', icon: 'spin', tiles: ['efAim', 'efLook', 'efStep', 'efSnapTurn'] },
  { id: 'rhythm', label: 'Rhythm', icon: 'pulse', tiles: ['efWave', 'efRipple', 'efPulseSteps', 'efCascade', 'efBeat', 'efBeatWave'] },
  { id: 'tint', label: 'Tint', icon: 'palette', tiles: ['efTint'] }
];
const FALLOFFS = [['sphere', 'Sphere'], ['box', 'Box'], ['linear', 'Linear'], ['noise', 'Noise'], ['all', 'Everywhere']];
/** Library tiles the instrument covers (by id) and how a click on one elsewhere (search, pins, Recent) lands here. */
const ARRANGE_TILES = { grid: { layout: 'grid' }, honey: { layout: 'grid', rowOffset: 50 }, wall: { layout: 'grid', build: true }, ring: { layout: 'ring', arc: 360 }, fan: { layout: 'fan', arc: 120 }, spiral: { layout: 'spiral' }, galaxy: { layout: 'phyllo', build: true }, path: { layout: 'path' }, globe: { layout: 'globe' } };
const CLONE_TILES = { cloneGrid: { layout: 'grid', ccols: 5, crows: 5, build: true }, cloneRow: { layout: 'grid', ccols: 8, crows: 1 }, cloneRing: { layout: 'ring', n: 12, arc: 360 }, cloneSpiral: { layout: 'spiral', n: 24 }, cloneGlobe: { layout: 'globe', n: 50 } };
const COVERED = new Set([...Object.keys(ARRANGE_TILES), ...Object.keys(CLONE_TILES), ...INTENTS.flatMap((i) => i.tiles)]);
const CHANNELS = [['scale', 'Scale', -200, 200, '%', 'shrink', 'grow', 5, -100], ['moveX', 'Move X', -500, 500, ' px', '←', '→', 5], ['moveY', 'Move Y', -500, 500, ' px', '↑', '↓', 5], ['rotate', 'Rotate', -360, 360, '°', '↺', '↻', 5], ['fade', 'Fade', -100, 100, '%', 'show', 'hide', 5]];
const SWATCHES = ['#FFFFFF', '#FF6A4D', '#FFB829', '#35D07F', '#38BDF8', '#8052FF'];
const DEFAULTS = { mode: 'arrange', layout: 'grid', cols: 0, ccols: 5, crows: 4, spacingX: 0, spacingY: 0, rowOffset: 0, arc: 360, n: 24, build: false, buildOrder: '3', buildStyle: '4', buildDuration: 1.5,
  morphTo: null, morph: 50, animateMorph: false, intent: 'size', tile: 'efPush', fx: {}, seen: null };

const section = () => require('./sections').byId('layout');
const tileById = (id) => section().tiles.find((t) => t.id === id) || null;
const intentOf = (tileId) => INTENTS.find((i) => i.tiles.includes(tileId)) || INTENTS[0];
function stateOf(app) {
  let saved = null;
  try { saved = app.services.store.get(KEY, null); } catch (_) { saved = null; }
  return Object.assign({}, DEFAULTS, saved || {}, { fx: Object.assign({}, (saved && saved.fx) || {}) });
}
function setSt(app, patch) {
  try { app.services.store.set(KEY, Object.assign(stateOf(app), patch)); } catch (_) { /* preview without a store */ }
  app.render();
}

/**
 * The tool and args the page will run (pure, tested): Arrange / Clone → grid.build, Effect → grid.effector (the
 * variant tile's args + your changes). Every value is one the tool's schema accepts.
 */
function argsFor(st) {
  if (st.mode === 'effect') {
    const t = tileById(st.tile) || tileById('efPush');
    return { tool: 'grid.effector', label: t.label, args: Object.assign({}, t.args, st.fx) };
  }
  const lay = LAYOUTS.find((x) => x[0] === st.layout) || LAYOUTS[0];
  const clone = st.mode === 'clone', grid = lay[0] === 'grid', ring = lay[2] === 'radial';
  const a = Object.assign({ mode: lay[2], order: '1' }, lay[3], {
    clones: clone ? (grid ? st.ccols * st.crows : st.n) : 0,
    columns: grid ? (clone ? st.ccols : st.cols) : 0,
    spacingX: grid ? st.spacingX : 0, spacingY: grid ? st.spacingY : 0, rowOffset: grid ? st.rowOffset : 0,
    animateIn: !!st.build, buildOrder: st.buildOrder, buildStyle: st.buildStyle, buildDuration: st.buildDuration,
    morphTo: st.morphTo && st.morphTo !== st.layout ? (LAYOUTS.find((x) => x[0] === st.morphTo) || [0, 0, 'none'])[2] : 'none',
    animateMorph: !!(st.morphTo && st.animateMorph)
  });
  if (ring) a.arc = st.arc;
  else if (a.morphTo === 'radial') a.arc = st.morphTo === 'fan' ? 120 : 360; // v1.37: morphing into a Fan opened into a full ring
  return { tool: 'grid.build', label: `${clone ? 'Clone' : ''} ${lay[1]}`.trim(), args: a };
}
const fullArgs = (app, r) => { const tool = app.services.registry.get(r.tool); return Object.assign(S.defaults((tool && tool.params) || {}), r.args); };

/** A library tile chosen elsewhere (search, pins, Recent) lands on the instrument (pure, tested). */
function adopt(st, tileId) {
  if (ARRANGE_TILES[tileId]) return Object.assign({}, st, { mode: 'arrange', build: false, rowOffset: 0 }, ARRANGE_TILES[tileId], { seen: tileId });
  if (CLONE_TILES[tileId]) return Object.assign({}, st, { mode: 'clone', build: false }, CLONE_TILES[tileId], { seen: tileId });
  if (INTENTS.some((i) => i.tiles.includes(tileId))) return Object.assign({}, st, { mode: 'effect', intent: intentOf(tileId).id, tile: tileId, fx: {}, seen: tileId });
  return Object.assign({}, st, { mode: 'more', seen: tileId });
}

/* ---------- the stages ---------- */
function layoutStage(app, st, s, r) {
  const ctx = s.ctx || {}, comp = ctx.comp && ctx.comp.width ? ctx.comp : { width: 1920, height: 1080 };
  const items = (ctx.layers || []).filter((l) => !GT.GRID_NAME.test(l.name) && !['camera', 'light'].includes(l.type));
  const n = st.mode === 'clone' ? Math.max(1, r.args.clones) : Math.max(items.length, 2) < 3 ? 8 : items.length;
  const maxW = Math.min(Math.max(...items.map((l) => l.width || 160), 160), comp.width / 3, 220), maxH = Math.min(Math.max(...items.map((l) => l.height || 160), 160), comp.height / 3, 220);
  const auto = L.autoParams({ n, maxW, maxH, compW: comp.width, compH: comp.height });
  // the tool's own defaults first (Stagger, Build style…): the maths reads every parameter
  const full = fullArgs(app, r);
  const p = GT.resolveParams(full, auto);
  const sig = JSON.stringify([r.args, n, comp.width, comp.height, st.morph]);
  const cv = h('canvas', { class: 'mg-stage-cv', 'data-key': `mg-stage|${sig}`, 'aria-label': 'Preview of the layout', style: { aspectRatio: `${comp.width} / ${comp.height}` } });
  const from = app.glideFrom || 0; // v1.37: a layout you are trying — the squares travel to it from the one you have, by the grid's own Morph
  W.animated(cv, (now) => {
    const { c, W: Wd, H } = W.prep(cv);
    const morph = from && now !== null ? 100 * (1 - Math.pow(1 - Math.max(0, Math.min(1, (performance.now() - from - 120) / 620)), 4)) : st.morph;
    const k = Math.min(Wd / comp.width, H / comp.height), ox = Wd / 2, oy = H / 2;
    const css = (q, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(q).trim() : '') || fb;
    const bd = r.args.animateIn ? r.args.buildDuration : 0, cycle = 0.4 + bd + 1.2;
    const t = now === null ? cycle : (now / 1000) % cycle;
    const build = r.args.animateIn ? Math.min(100, Math.max(0, (t - 0.4) / Math.max(bd, 0.1) * 100)) : 100;
    let path = null;
    if (r.args.mode === 'path' || r.args.morphTo === 'path') {
      const pts = (u) => [comp.width * (0.1 + 0.8 * u), comp.height * (0.5 - 0.3 * Math.sin(u * Math.PI))];
      path = { point: (u) => { const q = pts(u); return [q[0] - comp.width / 2, q[1] - comp.height / 2]; }, tangent: (u) => { const a = pts(u), b = pts(Math.min(1, u + 0.01)); return [b[0] - a[0], b[1] - a[1]]; } };
    }
    const pp = Object.assign({}, p, { build, path, morph: r.args.morphTo !== 'none' ? morph : 0 });
    const pts = L.placeMorph(pp, n).map((it) => Object.assign(it, { m: L.modifiers(pp, it, n) }));
    const is3D = r.args.mode === 'sphere' || r.args.morphTo === 'sphere';
    if (is3D) pts.sort((a, b) => a.z - b.z);
    const cw = Math.max(6, Math.min(auto.spacingX / 1.3, maxW)), ch = Math.max(6, Math.min(auto.spacingY / 1.3, maxH));
    const acc = css('--accent', '#8052ff'), ink = css('--text-2', '#ccc');
    for (const it of pts) {
      const depth = is3D ? (it.z / Math.max(p.radius, 1) + 1) / 2 : 1, sc = it.m.scale * (is3D ? 0.55 + 0.45 * (1 - depth) : 1);
      c.save(); c.translate(ox + (it.x + it.m.dx) * k, oy + (it.y + it.m.dy) * k); c.rotate((it.m.rot * Math.PI) / 180);
      c.globalAlpha = Math.max(0, Math.min(1, it.m.opacity)) * (is3D ? 0.35 + 0.65 * (1 - depth) : 1);
      c.fillStyle = it.i === 0 ? acc : ink; c.fillRect(-cw * k * sc / 2, -ch * k * sc / 2, cw * k * sc, ch * k * sc); c.restore();
    }
  });
  return { cv, n, items: items.length };
}

/* one effector simulation for the page, kept across renders (a setting change must not lose the null's path) */
let shared = null;
const secs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
function effectStage(app, st, r) {
  const args = r.args;
  if (!shared) { shared = { sim: SIM.createSim({ args }), key: '' }; shared.sim.reset(secs()); }
  let box = shared; // v1.37: an effector you are only trying plays in its own simulation — yours is not touched
  if (app.trying) { box = { sim: SIM.createSim({ args }), key: '' }; box.sim.reset(secs()); }
  const sim = box.sim, key = JSON.stringify(args);
  if (key !== box.key) { const sw = !!args.sweep !== !!JSON.parse(box.key || '{}').sweep; sim.setArgs(args); if (sw || !box.key) sim.reset(secs()); box.key = key; }
  const cv = h('canvas', { class: 'mg-stage-cv fx', 'data-key': 'mg-fx-cv', 'data-fresh': '', role: 'img', 'aria-label': 'Live preview: drag the null; drag the rings to size the falloff' });
  let view = { k: 1, ox: 0, oy: 0 }, grab = null, draft = null;
  const V = () => Object.assign({}, sim.values, draft || {});
  const fo = () => Math.round(V().falloff); // 1 sphere · 2 linear · 3 box · 4 all · 5 noise · 6 image
  const draw = () => {
    const { c, W: Wd, H } = W.prep(cv);
    const t = secs(), v = V(), ext = sim.extent, pad = Math.max(ext * 0.2, 40);
    const mx = Math.max(...sim.items.map((p) => Math.abs(p[0]))), my = Math.max(...sim.items.map((p) => Math.abs(p[1])));
    const k = Math.min(Wd / (2 * (mx + pad)), H / (2 * (my + pad))); view = { k, ox: Wd / 2, oy: H / 2 };
    const X = (x) => view.ox + x * k, Y = (y) => view.oy + y * k;
    const css = (q, fb) => (typeof getComputedStyle === 'function' ? getComputedStyle(cv).getPropertyValue(q).trim() : '') || fb;
    const acc = css('--accent', '#8052ff'), ink = css('--text-2', '#ccc'), hi = css('--text', '#fff');
    const ep = sim.effectorAt(t), f = fo();
    // where it acts: a soft field (inside — or outside when inverted)
    if (f !== 4) { const step = 7; c.fillStyle = acc; for (let py = 0; py < H; py += step) for (let px = 0; px < Wd; px += step) { const w = sim.weightAt(t, (px + step / 2 - view.ox) / k, (py + step / 2 - view.oy) / k); if (w > 0.02) { c.globalAlpha = Math.min(1, w) * 0.2; c.fillRect(px, py, step, step); } } c.globalAlpha = 1; }
    const tint = (args.colour || '#FFFFFF').replace('#', ''), tc = [0, 2, 4].map((i) => parseInt(tint.slice(i, i + 2), 16) || 255);
    const base = [204, 204, 204], cell = Math.max(10, Math.min(46, ext * 0.11)) * k * 2.2;
    for (const it of sim.frame(t)) {
      const s = Math.max(0, it.scale); c.save(); c.translate(X(it.x), Y(it.y)); c.rotate(it.rot * Math.PI / 180); c.globalAlpha = Math.min(Math.max(it.op, 0), 1);
      c.fillStyle = it.tint > 0 ? `rgb(${base.map((b, i) => Math.round(b + (tc[i] - b) * it.tint)).join(',')})` : ink;
      if (Math.round(v.type) === 6) { const w = cell * 0.5 * s; c.beginPath(); c.moveTo(w * 0.7, 0); c.lineTo(-w * 0.5, -w * 0.45); c.lineTo(-w * 0.25, 0); c.lineTo(-w * 0.5, w * 0.45); c.closePath(); c.fill(); }
      else c.fillRect(-cell * 0.25 * s, -cell * 0.25 * s, cell * 0.5 * s, cell * 0.5 * s);
      c.restore();
    }
    c.globalAlpha = 1;
    // the falloff's handles: the outer ring is Size, the inner one is where it is full (Softness)
    const size = v.size, inner = size * (1 - Math.min(Math.max(v.softness / 100, 0), 1));
    c.lineWidth = 1.5; c.strokeStyle = acc;
    if (f === 1 || f === 3) {
      const ring = (rad, dash, on) => { c.setLineDash(dash ? [4, 4] : []); c.lineWidth = on ? 2.5 : 1.5; if (f === 1) { c.beginPath(); c.arc(X(ep[0]), Y(ep[1]), rad * k, 0, Math.PI * 2); c.stroke(); } else c.strokeRect(X(ep[0] - rad), Y(ep[1] - rad), 2 * rad * k, 2 * rad * k); };
      ring(size, true, grab === 'size'); ring(inner, false, grab === 'soft'); c.setLineDash([]);
      c.fillStyle = acc; [[size, grab === 'size'], [inner, grab === 'soft']].forEach(([rad, on]) => { c.beginPath(); c.arc(X(ep[0] + rad), Y(ep[1]), on ? 6 : 4.5, 0, Math.PI * 2); c.fill(); });
    }
    if (f === 2) { c.setLineDash([4, 4]); [ep[0] - size / 2, ep[0] + size / 2].forEach((x) => { c.beginPath(); c.moveTo(X(x), 6); c.lineTo(X(x), H - 6); c.stroke(); }); c.setLineDash([]); c.fillStyle = acc; c.beginPath(); c.arc(X(ep[0] + size / 2), Y(ep[1]), grab === 'size' ? 6 : 4.5, 0, Math.PI * 2); c.fill(); }
    // the null
    c.strokeStyle = hi; c.lineWidth = 2; c.beginPath(); c.arc(X(ep[0]), Y(ep[1]), 6, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.moveTo(X(ep[0]) - 10, Y(ep[1])); c.lineTo(X(ep[0]) + 10, Y(ep[1])); c.moveTo(X(ep[0]), Y(ep[1]) - 10); c.lineTo(X(ep[0]), Y(ep[1]) + 10); c.stroke();
    if (Math.round(v.type) === 7) { const b = SIM.beat(t); c.fillStyle = css('--line-strong', '#444'); c.fillRect(8, H - 10, 60, 4); c.fillStyle = acc; c.fillRect(8, H - 10, 60 * b, 4); }
  };
  const toSim = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - view.ox) / view.k, (e.clientY - b.top - view.oy) / view.k]; };
  const which = (e) => {
    const p = toSim(e), v = V(), ep = sim.effectorAt(secs()), f = fo(), tol = 9 / view.k;
    const size = v.size, inner = size * (1 - Math.min(Math.max(v.softness / 100, 0), 1));
    if ((f === 1 || f === 3) && Math.hypot(p[0] - ep[0] - size, p[1] - ep[1]) < tol * 1.3) return 'size';
    if ((f === 1 || f === 3) && Math.hypot(p[0] - ep[0] - inner, p[1] - ep[1]) < tol * 1.3) return 'soft';
    if (f === 2 && Math.abs(p[0] - ep[0] - size / 2) < tol) return 'size';
    if (f === 1) { const d = Math.hypot(p[0] - ep[0], p[1] - ep[1]); if (Math.abs(d - size) < tol) return 'size'; if (Math.abs(d - inner) < tol) return 'soft'; }
    return 'null';
  };
  const bub = { el: null };
  cv.addEventListener('pointermove', (m) => { if (m.buttons) return; const g = which(m); cv.style.cursor = g === 'null' ? 'move' : 'ew-resize'; });
  cv.addEventListener('pointerdown', (e) => {
    if (e.button) return; e.preventDefault(); grab = which(e);
    if (grab === 'null') {
      const p = toSim(e); sim.grab(secs(), p[0], p[1]);
      require('../scrub').track(e, { el: cv, v0: 0, per: 0, both: true, factor: () => 1, marks: [cv], value: (v, m) => { const q = toSim(m); sim.drag(secs(), q[0], q[1]); return 0; }, live: () => {}, commit: () => { sim.release(secs()); grab = null; }, click: () => { sim.release(secs()); grab = null; } });
      return;
    }
    const ep = sim.effectorAt(secs()), v0 = V();
    require('../scrub').track(e, { el: cv, v0: 0, per: 0, both: true, factor: () => 1, marks: [cv],
      value: (v, m) => {
        const q = toSim(m), d = fo() === 2 ? Math.abs(q[0] - ep[0]) * 2 : fo() === 3 ? Math.max(Math.abs(q[0] - ep[0]), Math.abs(q[1] - ep[1])) : Math.hypot(q[0] - ep[0], q[1] - ep[1]);
        if (grab === 'size') { const sz = Math.max(10, Math.round(d)); draft = { size: sz }; show(m, `Size ${sz} px`); return sz; }
        const soft = Math.round(Math.min(100, Math.max(0, (1 - d / Math.max(v0.size, 1)) * 100))); draft = { softness: soft }; show(m, `Softness ${soft}%`); return soft;
      },
      live: () => {}, commit: (v) => { const g = grab; grab = null; hide(); draft = null; setSt(app, { fx: Object.assign({}, st.fx, g === 'size' ? { size: v } : { softness: v }) }); },
      click: () => { grab = null; draft = null; } });
  });
  const wrap = h('div', { class: 'mg-fr' }, cv);
  const show = (m, txt) => { const host = cv.parentNode || wrap; if (!bub.el || bub.el.parentNode !== host) { bub.el = h('span', { class: 'mg-bub' }); host.appendChild(bub.el); } const b = host.getBoundingClientRect(); bub.el.style.left = `${m.clientX - b.left}px`; bub.el.style.top = `${m.clientY - b.top}px`; bub.el.textContent = txt; bub.el.classList.add('on'); };
  const hide = () => { if (bub.el) bub.el.classList.remove('on'); };
  require('../scrub').guard(cv, () => !!sim.dragging, () => sim.release(secs()));
  W.animated(cv, () => draw());
  return wrap;
}

/* ---------- the page ---------- */
const led = (key, label, on, tap, title, why) => h('button', { class: `en-led ${on && !why ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on && !why), 'data-key': `mg-led-${key}`, disabled: !!why, title: why || title, onclick: tap }, label);
function modeSeg(app, st) {
  return h('div', { class: 'en-life mg-modes', role: 'radiogroup', 'aria-label': 'Mode', 'data-key': 'mg-modes' }, MODES.map(([id, label, title]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(st.mode === id), 'data-key': `mg-mode-${id}`, title, onclick: () => setSt(app, { mode: id }) }, label)));
}

function render(app, sec) {
  const lib = require('./library');
  const s = app.state.get();
  let st = stateOf(app);
  // a tile chosen elsewhere (search, pins, Recent) lands here
  const lst = lib.stateOf(app, sec);
  if (lst.tile && lst.tile !== st.seen && st.seen !== null) { st = adopt(st, lst.tile); try { app.services.store.set(KEY, st); } catch (_) { /* */ } }
  else if (st.seen === null) { st.seen = lst.tile; try { app.services.store.set(KEY, st); } catch (_) { /* */ } }
  if (st.mode === 'more') return renderMore(app, sec, st);
  const r = argsFor(st);
  const fx = st.mode === 'effect';
  const X = require('../ccControls');

  // the column beside the stage
  const col = fx
    ? X.strip('mg-intent', INTENTS.map((i) => [i.id, i.label, icon(i.icon, 'sm')]), st.intent, (v) => { const it = INTENTS.find((x) => x.id === v); setSt(app, { intent: v, tile: it.tiles[0], fx: {} }); }, { label: 'What it changes', cls: 'en-moves mg-col' })
    : h('div', { class: 'ccx-strip en-moves mg-col', role: 'radiogroup', 'aria-label': 'Layout', 'data-key': 'ccx-strip-mg-layout', style: { '--n': String(LAYOUTS.length) } }, LAYOUTS.map(([id, label]) => h('button', {
      class: `ccx-cell ${st.morphTo === id ? 'mto' : ''}`, role: 'radio', 'aria-checked': String(st.layout === id), 'aria-label': label, 'data-key': `ccx-mg-layout-${id}`,
      title: `${label} — Alt-click: morph into it`, onclick: (e) => {
        if (e && e.altKey) setSt(app, { morphTo: st.morphTo === id || id === st.layout ? null : id, morph: 50 });
        else setSt(app, Object.assign({ layout: id, morphTo: st.morphTo === id ? null : st.morphTo }, id === 'fan' ? { arc: 120 } : id === 'ring' ? { arc: 360 } : {}));
      } }, h('span', { class: `mg-lg mg-lg-${id}`, 'aria-hidden': 'true', html: layoutGlyph(id) }), h('span', { class: 'ccx-cell-t' }, label), st.morphTo === id ? h('em', { class: 'mg-mto', title: 'morphs into this' }, '→') : null)));

  // the stage
  let stageEl, capText;
  if (fx) {
    stageEl = effectStage(app, st, r);
    const f = r.args.falloff;
    capText = [tileById(st.tile).label, f === 'all' ? 'every item' : `${r.args.invert ? 'outside' : 'inside'} the ${(FALLOFFS.find(([id]) => id === f) || [0, f])[1].toLowerCase()}${r.args.sweep ? ' · sweeps across' : ''}`];
  } else {
    const ls = layoutStage(app, st, s, r);
    stageEl = h('div', { class: 'mg-fr' }, ls.cv);
    capText = [(LAYOUTS.find((x) => x[0] === st.layout) || LAYOUTS[0])[1], st.mode === 'clone' ? `${ls.n} copies of the selected layer` : ls.items > 1 ? `your ${ls.items} layers` : 'a preview of 8 — select layers'];
    if (r.args.morphTo !== 'none') {
      const mb = h('div', { class: 'mg-morph', 'data-key': 'mg-morph', 'data-fresh': '', title: 'Morph — drag to preview the blend (the grid null’s Morph slider)' },
        h('span', {}, (LAYOUTS.find((x) => x[0] === st.layout) || LAYOUTS[0])[1]), h('i', { style: { '--m': `${st.morph}%` } }), h('span', {}, (LAYOUTS.find((x) => x[0] === st.morphTo) || LAYOUTS[0])[1]));
      mb.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); const bar = mb.querySelector('i'); require('../scrub').track(e, { el: mb, v0: st.morph, per: 0, factor: () => 1, marks: [mb], value: (v, m) => { const b = bar.getBoundingClientRect(); return Math.round(Math.min(1, Math.max(0, (m.clientX - b.left) / b.width)) * 100); }, live: (v) => bar.style.setProperty('--m', `${v}%`), commit: (v) => setSt(app, { morph: v }), click: () => {} }); });
      stageEl.appendChild(mb);
    }
  }
  if (fx) stageEl.appendChild(h('div', { class: 'en-life mg-falloff', role: 'radiogroup', 'aria-label': 'Falloff', 'data-key': 'mg-falloff' }, FALLOFFS.map(([id, label]) => h('button', {
    class: 'en-life-b', role: 'radio', 'aria-checked': String(r.args.falloff === id), 'data-key': `mg-falloff-${id}`, 'aria-label': `Falloff: ${label}`, title: `Falloff: ${label}`, onclick: () => setSt(app, { fx: Object.assign({}, st.fx, { falloff: id }) }), html: falloffGlyph(id) }))));
  stageEl.appendChild(modeSeg(app, st));
  const a = r.args;
  const lights = fx ? [
    a.falloff !== 'all' ? led('invert', '⇄ Invert', !!a.invert, () => setSt(app, { fx: Object.assign({}, st.fx, { invert: !a.invert }) }), 'Act outside the falloff instead of inside') : null,
    a.falloff !== 'all' && a.falloff !== 'noise' ? led('sweep', 'Sweep', !!a.sweep, () => setSt(app, { fx: Object.assign({}, st.fx, { sweep: !a.sweep }) }), 'Keyframe the null travelling across the grid') : null,
    st.intent !== 'tint' ? led('spring', 'Spring', (a.spring || 0) > 0, () => setSt(app, { fx: Object.assign({}, st.fx, { spring: (a.spring || 0) > 0 ? 0 : 100 }) }), 'The items overshoot and settle (a damped spring)') : null
  ] : [led('build', 'Build in', !!st.build, () => setSt(app, { build: !st.build }), 'The grid builds on from the playhead'), st.morphTo ? led('amorph', 'Animate morph', !!st.animateMorph, () => setSt(app, { animateMorph: !st.animateMorph }), 'Keyframe the Morph 0 → 100') : null];
  const stage = h('div', { class: 'cc-sq en-stage mg-stage', 'data-key': 'mg-stage' }, h('div', { class: 'en-frame', 'data-key': 'mg-frame' }, stageEl),
    h('div', { class: 'en-stage-cap', 'data-key': 'mg-cap' }, h('span', { class: 'en-cap-t' }, h('b', {}, capText[0]), h('span', {}, capText[1])), h('span', { class: 'en-leds' }, lights)));

  // under the stage, by priority
  const under = [];
  if (fx) {
    const it = INTENTS.find((x) => x.id === st.intent) || INTENTS[0];
    under.push(X.strip('mg-variant', it.tiles.map((id) => [id, tileById(id).label, null]), st.tile, (v) => setSt(app, { tile: v, fx: {} }), { label: 'How', cls: 'mg-variants' }));
    const attract = a.moveMode === 'attract';
    const chans = CHANNELS.filter(([k]) => (a[k] || 0) !== 0 || st.fx[k] !== undefined).filter(([k]) => !(attract && k === 'moveY'));
    if (chans.length) under.push(h('div', { class: 'mg-bars', 'data-key': 'mg-bars' }, chans.map(([k, label, min, max, unit, lo, hi, step, floor]) =>
      MG.strength(k, { label: attract && k === 'moveX' ? 'Pull' : label, min, max, unit, lo: attract && k === 'moveX' ? 'push away' : lo, hi: attract && k === 'moveX' ? 'pull in' : hi, step, floor, value: a[k] || 0, reset: 0, commit: (v) => setSt(app, { fx: Object.assign({}, st.fx, { [k]: v }) }) }))));
    if (st.intent === 'tint') under.push(h('div', { class: 'mg-bars', 'data-key': 'mg-tint' },
      h('div', { class: 'mg-chips', role: 'radiogroup', 'aria-label': 'Colour' }, SWATCHES.map((c) => h('button', { class: 'mg-sw', role: 'radio', 'aria-checked': String(String(a.colour).toUpperCase() === c), 'data-key': `mg-sw-${c.slice(1)}`, style: { background: c }, title: c, 'aria-label': `Colour ${c}`, onclick: () => setSt(app, { fx: Object.assign({}, st.fx, { colour: c }) }) }))),
      MG.strength('colourMix', { label: 'Mix', min: 0, max: 100, unit: '%', step: 5, value: a.colourMix || 0, reset: 100, commit: (v) => setSt(app, { fx: Object.assign({}, st.fx, { colourMix: v }) }) })));
    if (a.type === 'random' || a.type === 'noise') under.push(h('button', { class: 'mg-chip mg-seed', 'data-key': 'mg-seed', title: 'Another random mix (Seed)', onclick: () => setSt(app, { fx: Object.assign({}, st.fx, { seed: ((a.seed || 1) % 9999) + 1 }) }) }, icon('refresh', 'sm'), `Another mix · ${a.seed || 1}`));
    if (a.type === 'wave') under.push(MG.wave({ shape: a.waveShape || 'sine', length: a.waveLength || 6, speed: a.waveSpeed === undefined ? 0.5 : a.waveSpeed, commit: (p) => setSt(app, { fx: Object.assign({}, st.fx, p) }) }));
    if ((a.spring || 0) > 0) under.push(MG.spring({ frequency: a.frequency === undefined ? 2.5 : a.frequency, decay: a.decay === undefined ? 5 : a.decay, commit: (f, d) => setSt(app, { fx: Object.assign({}, st.fx, { frequency: f, decay: d }) }) }));
    under.push(h('div', { class: 'mg-hint' }, 'Select the MOE Grid (its null or an item). Falloff curve, snap, clamp, any property: More › More Sliders after it is made.'));
  } else if (st.layout === 'grid') {
    under.push(st.mode === 'clone'
      ? MG.clones({ cols: st.ccols, rows: st.crows, commit: (c, rr) => setSt(app, { ccols: c, crows: rr }) })
      : MG.columns({ n: Math.max(2, ((s.ctx && s.ctx.layers) || []).filter((l) => !GT.GRID_NAME.test(l.name)).length || 8), cols: st.cols, commit: (v) => setSt(app, { cols: v }) }));
    under.push(MG.spacing({ sx: st.spacingX, sy: st.spacingY, rowOffset: st.rowOffset, commit: (p) => setSt(app, p) }));
  } else if (st.layout === 'ring' || st.layout === 'fan') {
    under.push(MG.ring({ arc: st.arc, n: st.n, cloning: st.mode === 'clone', commit: (arc, n) => setSt(app, { arc, n }) }));
  } else if (st.mode === 'clone') {
    under.push(h('div', { class: 'en-deck', 'data-key': 'mg-deck' }, X.slider('mg-n', { label: 'Clones', unit: '', value: st.n, min: 1, max: 200, step: 1, reset: 24, title: 'How many copies', commit: (v) => setSt(app, { n: v }) })));
  } else under.push(h('div', { class: 'mg-hint' }, st.layout === 'path' ? 'Select the layers and a shape or masked layer: they follow its path.' : 'It places your layers on the shape — nothing to set first. Radius, Order and Orient: More › Grid Sliders after it is made.'));
  if (!fx && st.build) {
    under.push(h('div', { class: 'mg-ctl', 'data-key': 'mg-build' },
      h('div', { class: 'mg-k' }, h('b', {}, 'Build in'), h('span', { class: 'mg-v' }, `${st.buildDuration} s`), h('span', { class: 'mg-r' }, L.BUILD_STYLES[Number(st.buildStyle) - 1] || '')),
      X.strip('mg-border', L.BUILD_ORDERS.map((o, i) => [String(i + 1), o, X.orderPic(['selection', 'reverse', 'center', 'edges', 'random'][i], 1)]), st.buildOrder, (v) => setSt(app, { buildOrder: v }), { label: 'Build order', iconOnly: true, titleOf: (id, name) => `Build order: ${name}` }),
      X.strip('mg-bstyle', L.BUILD_STYLES.map((o, i) => [String(i + 1), o, null]), st.buildStyle, (v) => setSt(app, { buildStyle: v }), { label: 'Build style', cls: 'mg-small' }),
      MG.strength('buildDuration', { label: 'Build time', min: 0, max: 6, unit: ' s', step: 0.1, value: st.buildDuration, reset: 1.5, floor: 0.1, commit: (v) => setSt(app, { buildDuration: Math.max(0.1, v) }) })));
  }
  if (!fx && !st.morphTo) under.push(h('div', { class: 'mg-hint' }, 'Alt-click a second layout beside the stage to morph into it.'));

  return h('div', { class: 'view studio-sec mg', 'data-key': 'mg' },
    h('div', { class: 'en en19', 'data-key': 'mg-en' },
      h('div', { class: 'en-l', 'data-key': 'mg-l' }, h('div', { class: 'en-top', 'data-key': 'mg-top' }, stage, col)),
      h('div', { class: 'en-r', 'data-key': 'mg-r' }, under)));
}

/** More: the section's other tiles (Guides, Cells, Colours, Trails, Tracers, Text, Points, Sliders) — the library as it was. */
function moreSection(sec, plugin) {
  let tiles = sec.tiles.filter((t) => !COVERED.has(t.id));
  let tools = sec.tools || null;
  /* v1.12 (the owner approved): in MOE MoGraph, Proximity (layers that react to a moving point) and Bake (a rig
     becomes keys) live here — they are rigs on many layers, MoGraph's job. Their tiles are the Motion library's own. */
  if (plugin === 'mograph') {
    const prox = require('./sections').byId('animate').tiles.filter((t) => /^proximity\./.test(t.tool));
    tiles = tiles.concat(prox);
    const base = tools;
    tools = (t) => (base ? base(t) : false) || /^proximity\./.test(t.id) || t.id === 'rig.bake';
  }
  const modes = [['Clone', 'Clone', 'Colours, text, points, trails, tracers, Grid Sliders'], ['Effectors', 'Effectors', 'Image fields, More Sliders'], ['3D', 'Carousel', 'A 3D carousel of the selected layers'], ['Proximity', 'Proximity', 'Layers react to a moving point'], ['Guides', 'Guides', 'Guides and safe areas on the comp'], ['Cells', 'Cells', 'Fit layers into split-screen cells']]
    .filter(([m]) => tiles.some((t) => t.tags.includes(m)));
  return Object.assign({}, sec, { id: 'layout-more', moreOf: 'layout', tiles, modes, tools });
}
function renderMore(app, sec, st) {
  const lib = require('./library');
  return h('div', { class: 'view mg mg-more', 'data-key': 'mg-more' }, h('div', { class: 'mg-more-top', 'data-key': 'mg-more-top' }, modeSeg(app, st)), lib.render(app, moreSection(sec, require('../scope').pluginOf(app))));
}

function bar(app, s, st, r) {
  const lib = require('./library');
  const args = fullArgs(app, r);
  const rd = lib.readiness(app, { id: 'mograph', label: r.label, tool: r.tool, args });
  let line = rd.ok ? null : rd.hint;
  if (!line && s.ctx) { try { const c = require('../../../core/toolcard').card(app.services.registry.get(r.tool), args, s.ctx, app.services); line = (c.warnings && c.warnings[0]) || (c.target ? `on ${c.target}` : null); } catch (_) { line = null; } }
  const verb = 'Apply'; // v1.24: one word for it on every page
  return h('div', { class: `cc-mix cc-pick ${rd.ok ? '' : 'blocked'}`, 'data-key': 'mg-bar', role: 'region', 'aria-label': 'MoGraph' },
    h('div', { class: 'cc-mix-row' }, h('span', { class: 'cc-mix-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'cc-mix-t', title: line || '' }, h('b', {}, r.label), line ? ` · ${line}` : ''),
      h('button', { class: 'btn primary cc-apply', 'data-key': 'mg-apply', disabled: !!(!rd.ok || s.running), title: rd.ok ? `${verb} — one Ctrl+Z` : rd.hint, onclick: () => apply(app) }, icon('play', 'sm'), verb)));
}
/** The page's Apply bar, under the page like every other one (v1.24) — More has its library's own. */
function bottomBar(app, s) { const st = stateOf(app); return st.mode === 'more' ? null : bar(app, s, st, argsFor(st)); }
async function apply(app) {
  const s = app.state.get();
  if (s.running) return null;
  const r = argsFor(stateOf(app));
  const res = await app.runTool(r.tool, fullArgs(app, r), { label: r.label });
  if (res) app.toast(res.status === 'success' || res.status === 'partial' ? (res.summary || r.label) : `${r.label}: ${(res.errors || res.reasons || [res.status]).join(' · ')}`, 3000, res.status === 'success' ? 'ok' : 'err');
  return res;
}

/* small pictures: each layout drawn with the engine's own placement; each falloff its shape */
function layoutGlyph(id) {
  const lay = LAYOUTS.find((x) => x[0] === id) || LAYOUTS[0], n = id === 'grid' ? 9 : 10;
  let pts;
  try {
    const p = GT.resolveParams(Object.assign({ mode: lay[2], order: '1' }, lay[3], { arc: id === 'fan' ? 140 : 360, columns: 3 }), L.autoParams({ n, maxW: 60, maxH: 60, compW: 200, compH: 160 }));
    pts = L.place(Object.assign({}, p, { build: 100, path: { point: (u) => [-80 + 160 * u, -40 * Math.sin(u * Math.PI)], tangent: () => [1, 0] } }), n).map((it) => [it.x, it.y]);
  } catch (_) { pts = []; }
  const mx = Math.max(1, ...pts.map((q) => Math.abs(q[0]))), my = Math.max(1, ...pts.map((q) => Math.abs(q[1]))), k = Math.min(8 / mx, 6 / my);
  return `<svg width="20" height="16" viewBox="0 0 20 16">${pts.map((q) => `<circle cx="${(10 + q[0] * k).toFixed(1)}" cy="${(8 + q[1] * k).toFixed(1)}" r="1.3" fill="currentColor"/>`).join('')}</svg>`;
}
function falloffGlyph(id) {
  const g = { sphere: '<circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5"/>', box: '<rect x="2.5" y="2.5" width="11" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/>', linear: '<path d="M5 2v12M11 2v12" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2"/>', noise: '<path d="M2 9c2-4 4 2 6-2s4 2 6-2" fill="none" stroke="currentColor" stroke-width="1.5"/>', all: '<rect x="2" y="2" width="12" height="12" rx="2" fill="currentColor" opacity=".5"/>' }[id];
  return `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">${g}</svg>`;
}

/** For tests: forget the shared simulation. */
function resetShared() { shared = null; }

module.exports = { render, bottomBar, argsFor, adopt, stateOf, moreSection, apply, resetShared, KEY, MODES, LAYOUTS, INTENTS, FALLOFFS, COVERED, DEFAULTS };
