'use strict';
/**
 * Background Composer (v0.68, docs/features/LOOK_AND_FEEL.md): the Backgrounds page as one instrument instead of a
 * wall of tiles. The stage plays the real background (bgDraw → the same plan and motion maths as the expressions in
 * After Effects); Style · Motion · Colours sit under it, always visible; palettes are light colour strips (no canvas
 * each — only the stage animates), and picking one swaps the colours while keeping the style and motion you chose.
 * Fine-tune folds the rest; the library's sticky bar is the one Apply. Tiles stay the library's own (pins, Quick Bar
 * and Recent keep working).
 */
const { h, icon } = require('../dom');
const { defaults } = require('../../../core/schema');
const PAL = require('../../../features/design/palettes');
const BM = require('../../../features/design/bgMotion');
const widgets = require('../widgets');
const { bgFrame, BG_DEFAULTS, moves } = require('../bgDraw');

const TOOL = 'design.background';
const STYLES = [['linear', 'Linear', 'Two colours along a line'], ['radial', 'Radial', 'A glow from a point'], ['mesh', 'Mesh', 'Four colours blended — the richest'], ['solid', 'Flat', 'One colour']];
// tiles that ARE a designed look (style, colours, motion): picking one takes all of it; a plain palette swaps colours only
const fullLook = (t) => !!(t.user || t.ownLook || (t.tags || []).includes('Product') || (t.tags || []).includes('Signature'));

/**
 * v1.3 (the owner: "start on Drift"): a background starts moving — a palette that says nothing about motion opens with
 * Drift (a flat colour has nothing to move, and a designed look keeps its own). The library's Apply reads the same
 * start (section.startArgs), so what plays is what is applied. Pure, tested.
 */
function startArgs(tile) {
  const a = tile.args || {};
  return a.motion !== undefined || a.drift !== undefined || a.style === 'solid' ? a : Object.assign({}, a, { motion: 'drift' });
}

function argsOf(app, tile) {
  const tool = app.services.registry.get(TOOL);
  return Object.assign(defaults(tool.params || {}), app.state.get().args[TOOL] || startArgs(tile));
}

/** What picking a tile changes: a designed look takes all of it; a plain palette only the colours (pure, tested). */
function nextArgs(cur, tile) {
  return fullLook(tile) ? Object.assign({}, cur, tile.args) : Object.assign({}, cur, { palette: tile.args.palette, colors: tile.args.colors || '', paletteName: tile.args.paletteName || '' });
}

function pick(app, section, tile) {
  const lib = require('./library');
  const next = nextArgs(argsOf(app, tile), tile);
  app.state.set((s) => ({ args: Object.assign({}, s.args, { [TOOL]: next }) }));
  lib.setSt(app, section, { tile: tile.id, filled: tile.id });
}

function stage(app, a, ctx) {
  const comp = ctx && ctx.comp && ctx.comp.width ? { width: ctx.comp.width, height: ctx.comp.height } : { width: 1920, height: 1080 };
  const pal = PAL.resolve(a.palette, a.colors, a.paletteName) || PAL.byId('tomato');
  const canvas = h('canvas', { class: 'bgc-canvas', 'aria-label': `Preview: ${pal.name}`, 'data-key': `bgc-canvas|${[a.palette, a.colors, a.style, a.from, a.to, a.angle, a.spread, a.motion, a.colorMotion, a.loop, a.amount, a.colourAmount, comp.width, comp.height].join('|')}`, style: { aspectRatio: `${comp.width} / ${comp.height}` } });
  const t0 = Date.now();
  widgets.animated(canvas, (now) => { const { c, W, H } = widgets.prep(canvas); bgFrame(c, W, H, a, comp, now === null ? 0 : ((Date.now() - t0) / 1000) % Math.max(a.loop, 0.1), false); }, { still: !moves(a) });
  return h('div', { class: 'bgc-stage', 'data-key': 'bgc-stage' }, canvas,
    h('div', { class: 'bgc-badge' }, h('b', {}, pal.name), h('span', {}, `${comp.width}×${comp.height}${moves(a) ? ` · loops every ${a.loop}s` : ' · still'}`)),
    h('div', { class: 'bgc-swatches' }, pal.colors.map((hex, i) => h('button', {
      class: 'bgc-sw', style: { background: hex }, 'data-key': `bgc-sw-${i}`, title: `${hex} — click to copy`, 'aria-label': `Copy ${hex}`,
      onclick: () => { try { navigator.clipboard.writeText(hex).then(() => app.toast(`${hex} copied`, 1400, 'ok')); } catch (e) { app.toast(hex, 1600); } } }))));
}

function seg(label, items, cur, onPick, keyPrefix, disabled) {
  return h('div', { class: 'bgc-row' },
    h('span', { class: 'bgc-k' }, label),
    h('div', { class: 'bgc-chips', role: 'radiogroup', 'aria-label': label }, items.map(([id, name, hint]) => h('button', {
      class: 'bgc-chip', role: 'radio', 'aria-checked': String(id === cur), 'data-key': `${keyPrefix}-${id}`, title: hint || name, disabled: !!disabled, onclick: () => onPick(id) }, name))));
}

function render(app, section) {
  // v1.9.2 (the owner: "the Backgrounds page the same way" as Entry and the Counter) — the Instrument is Control's page;
  // Bento, Glass and MOE keep their composer (Glass changes only with pictures the owner approved)
  if (require('../layouts').layoutOf(app) === 'control' || (app.env && app.env.mode === 'panel')) return renderInstrument(app, section);
  const lib = require('./library');
  const s = app.state.get();
  const st = lib.stateOf(app, section);
  const mine = lib.userTiles(app, section);
  const all = section.tiles.concat(mine);
  const q = (st.q || '').toLowerCase();
  const tiles = all.filter((t) => (q ? true : st.filter === 'All' || t.tags.includes(st.filter)) && (!q || t.label.toLowerCase().includes(q) || t.tags.some((g) => g.toLowerCase().includes(q))));
  const tile = all.find((t) => t.id === st.tile) || section.tiles[0];
  const tool = app.services.registry.get(TOOL);
  const a = Object.assign({}, BG_DEFAULTS, argsOf(app, tile));
  if (a.drift && (!a.motion || a.motion === 'none')) a.motion = 'drift';
  const set = (patch) => app.state.set((x) => ({ args: Object.assign({}, x.args, { [TOOL]: Object.assign({}, argsOf(app, tile), patch, patch.motion ? { drift: false } : {}) }) }));
  const flat = a.style === 'solid';
  const fine = !!(s.bgcFine);

  const controls = h('div', { class: 'bgc-controls' },
    seg('Style', STYLES, a.style, (v) => set({ style: v }), 'bgc-style'),
    seg('Motion', BM.POINT_MOTIONS.map((m) => [m.id, m.label, m.hint]), a.motion, (v) => set({ motion: v }), 'motion', flat),
    seg('Colours', BM.COLOR_MOTIONS.map((m) => [m.id, m.label, m.hint]), a.colorMotion, (v) => set({ colorMotion: v }), 'colorMotion', flat),
    flat ? h('div', { class: 'bgc-hint' }, 'A flat colour has nothing to move — pick Linear, Radial or Mesh to animate it.') : null);

  const actions = h('div', { class: 'bgc-actions' },
    h('button', { class: 'btn sm', 'data-key': 'bgc-colorize', title: 'Colour the selected layers with this palette', onclick: () => app.runTool('design.colorize', Object.assign(defaults(app.services.registry.get('design.colorize').params), { palette: (PAL.resolve(a.palette, a.colors, a.paletteName) || PAL.byId('tomato')).id }), { label: 'Colorize' }).then((r) => r && app.toast(r.summary || r.status, 2600, r.status === 'success' ? 'ok' : 'err')) }, icon('palette', 'sm'), 'Colorize selection'),
    h('button', { class: 'btn ghost sm', 'data-key': 'bgc-client', title: 'Save this palette as a client in Brand', onclick: () => lib.saveAsClient(app, PAL.resolve(a.palette, a.colors, a.paletteName) || PAL.byId('tomato')) }, icon('brand', 'sm'), 'Save as client'),
    h('span', { class: 'spacer' }),
    h('button', { class: `btn ghost sm ${fine ? 'on' : ''}`, 'data-key': 'bgc-fine', 'aria-expanded': String(fine), title: 'Angle, spread, grain, loop, how far it moves', onclick: () => app.state.set({ bgcFine: !fine }) }, icon('sliders', 'sm'), 'Fine-tune'));

  // v0.73 (owner: "the colours are shown badly"): each palette is a still frame of the real background in YOUR look
  // (a designed look ✦ shows its own), with its colours fanned out — paletteCard.js
  const PC = require('../paletteCard');
  const cell = (t) => {
    const pal = PAL.resolve(t.args.palette, t.args.colors, t.args.paletteName);
    const on = t.id === tile.id;
    return PC.card({ key: t.id, cls: 'bgc-pal', label: t.label, args: PC.cardArgs(t, a, fullLook(t)), colors: pal ? pal.colors : [], on, look: fullLook(t),
      title: `${t.label}${fullLook(t) ? ' — a complete look (style + motion)' : ' — swaps the colours, keeps your style and motion'} · double-click: apply now`,
      onclick: () => pick(app, section, t), ondblclick: () => { pick(app, section, t); lib.applyNow(app, t, section, Object.assign({}, argsOf(app, t))); } });
  };

  return h('div', { class: 'view studio-sec bgc' },
    stage(app, a, s.ctx),
    controls,
    actions,
    fine ? h('div', { class: 'bgc-fine', 'data-key': 'bgc-fine-body' }, require('../toolBlock').renderTool(app, tool, { openByDefault: true, bare: true, hide: ['palette', 'style', 'motion', 'colorMotion'], noBody: true })) : null,
    h('div', { class: 'bgc-lib-h' }, h('span', { class: 'bgc-k' }, 'Palettes'), h('span', { class: 'bgc-n' }, String(tiles.length)), h('span', { class: 'spacer' }),
      h('input', { class: 'txt bgc-search', 'data-fk': `st-q-${section.id}`, placeholder: `Search ${all.length}…`, value: st.q || '', 'aria-label': 'Search palettes', oninput: (e) => { lib.setSt(app, section, { q: e.target.value }); } })),
    lib.filterRow(app, section, all, st, mine),
    h('div', { class: 'bgc-grid' }, tiles.map(cell)),
    lib.actionBar(app, section, tile, tool));
}

/* ---------- v1.9.2 the Instrument (Control) ----------
 * The same build as Entry and the Counter — each control lives on what it changes:
 *   the STAGE plays the real background; on a linear one a dial in its middle IS the angle (drag it round — the arrow
 *     points from colour A to colour B); its caption names the palette and carries its colours (click: copy the hex)
 *   the MOTIONS stand as a column beside it, each a dot doing that motion under the mouse
 *   under it, big: the STYLE (each cell painted with your palette) and how the COLOURS move
 *   one deck of dials — only the ones this look uses (Loop · Movement · Colour change · Angle · Spread · Grain); the two
 *   colours of a linear / radial as two rows of swatches; then the palettes, the one Apply.
 */
const angleOf = (cx, cy, x, y) => Math.round(((Math.atan2(y - cy, x - cx) * 180 / Math.PI) + 360) % 360);

/** A swatch painted like the style (CSS gradients from the palette) — every cell shows the look it makes. */
function stylePaint(style, cols, a) {
  const c = (i) => cols[Math.max(0, Math.min(cols.length - 1, i))] || '#888';
  if (style === 'solid') return c(a.from);
  if (style === 'radial') return `radial-gradient(circle at 50% 50%, ${c(a.from)} 0%, ${c(a.to)} 85%)`;
  if (style === 'mesh') return `radial-gradient(circle at 15% 20%, ${c(0)} 0%, transparent 60%), radial-gradient(circle at 85% 15%, ${c(1)} 0%, transparent 60%), radial-gradient(circle at 20% 85%, ${c(2)} 0%, transparent 60%), radial-gradient(circle at 85% 85%, ${c(3)} 0%, transparent 60%), ${c(0)}`;
  return `linear-gradient(${(a.angle || 0) + 90}deg, ${c(a.from)}, ${c(a.to)})`;
}

function renderInstrument(app, section) {
  const lib = require('./library');
  const X = require('../ccControls');
  const s = app.state.get();
  const st = lib.stateOf(app, section);
  const mine = lib.userTiles(app, section);
  const all = section.tiles.concat(mine);
  const q = (st.q || '').toLowerCase();
  const tiles = all.filter((t) => (q ? true : st.filter === 'All' || t.tags.includes(st.filter)) && (!q || t.label.toLowerCase().includes(q) || t.tags.some((g) => g.toLowerCase().includes(q))));
  const tile = all.find((t) => t.id === st.tile) || section.tiles[0];
  const tool = app.services.registry.get(TOOL);
  const a = Object.assign({}, BG_DEFAULTS, argsOf(app, tile));
  if (a.drift && (!a.motion || a.motion === 'none')) a.motion = 'drift';
  const set = (patch) => app.state.set((x) => ({ args: Object.assign({}, x.args, { [TOOL]: Object.assign({}, argsOf(app, tile), patch, patch.motion ? { drift: false } : {}) }) }));
  const flat = a.style === 'solid';
  const pal = PAL.resolve(a.palette, a.colors, a.paletteName) || PAL.byId('tomato');
  const cols = pal.colors;
  const moving = !flat && ((a.motion && a.motion !== 'none') || (a.colorMotion && a.colorMotion !== 'none'));
  const fine = !!(s.bgcFine);

  // the stage — the real background, with the angle dial on a linear one
  const comp = s.ctx && s.ctx.comp && s.ctx.comp.width ? { width: s.ctx.comp.width, height: s.ctx.comp.height } : { width: 1920, height: 1080 };
  const canvas = h('canvas', { class: 'bgc-canvas en-canvas', 'aria-label': `Preview: ${pal.name}`, 'data-key': `bgc-canvas|${[a.palette, a.colors, a.style, a.from, a.to, a.angle, a.spread, a.motion, a.colorMotion, a.loop, a.amount, a.colourAmount, comp.width, comp.height].join('|')}`, style: { aspectRatio: `${comp.width} / ${comp.height}` } });
  const t0 = Date.now();
  widgets.animated(canvas, (now) => { const { c, W, H } = widgets.prep(canvas); bgFrame(c, W, H, a, comp, now === null ? 0 : ((Date.now() - t0) / 1000) % Math.max(a.loop, 0.1), false); }, { still: !moves(a) });
  const dial = a.style === 'linear' ? h('button', {
    class: 'bgx-angle', 'data-key': 'bgx-angle', style: { '--ang': `${a.angle}deg`, '--ca': cols[a.from] || '#888', '--cb': cols[a.to] || '#888' },
    'aria-label': `Angle ${a.angle}°`, title: `Angle ${a.angle}° — drag it round (the arrow points from colour A to colour B) · double-click: 135°`,
    ondblclick: () => set({ angle: 135 }),
    onpointerdown: (e) => {
      if (e.button) return;
      e.preventDefault();
      const el = e.currentTarget, r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const S = require('../scrub');
      S.track(e, { el, marks: [el], v0: a.angle, vert: false, per: 0, factor: () => 1,
        value: (v, m) => { const d = angleOf(cx, cy, m.clientX, m.clientY); return m.shiftKey ? Math.round(d / 15) * 15 : d; },
        live: (v) => { el.style.setProperty('--ang', `${v}deg`); el.setAttribute('aria-label', `Angle ${v}°`); },
        commit: (v) => set({ angle: v }), click: () => {} });
    } }, h('i', { class: 'bgx-angle-a' }), h('b', {}, `${a.angle}°`)) : null;
  const swatches = h('span', { class: 'bgx-sws', 'data-key': 'bgx-sws' }, cols.map((hex, i) => h('button', {
    class: 'bgx-sw', style: { background: hex }, 'data-key': `bgc-sw-${i}`, title: `${hex} — click to copy`, 'aria-label': `Copy ${hex}`,
    onclick: () => { try { navigator.clipboard.writeText(hex).then(() => app.toast(`${hex} copied`, 1400, 'ok')); } catch (e) { app.toast(hex, 1600); } } })));
  const stage = h('div', { class: 'cc-sq en-stage bgx-stage', 'data-key': 'bgx-stage' },
    h('div', { class: 'en-frame', 'data-key': 'bgx-frame' }, canvas, dial),
    h('div', { class: 'en-stage-cap', 'data-key': 'bgx-cap' },
      h('span', { class: 'en-cap-t' }, h('b', {}, pal.name), h('span', {}, `${comp.width}×${comp.height} · ${moving ? `loops every ${a.loop} s` : 'still'}`)), swatches));

  // the motions: a column beside the stage
  const motions = X.strip('bgx-motion', BM.POINT_MOTIONS.map((m) => [m.id, m.label, h('span', { class: `en-gl bgx-mg bgx-mg-${m.id}`, 'aria-hidden': 'true' }, h('i', {}))]), a.motion, (v) => set({ motion: v }),
    { label: 'Motion', cls: 'en-moves bgx-motions', disabled: flat, titleOf: (id, name) => (flat ? 'A flat colour has nothing to move — pick Linear, Radial or Mesh' : `${name} — ${BM.pointMotion(id).hint}`) });

  // under the stage, big: the style (painted with your palette) and how the colours move
  const styles = h('div', { class: 'en-casc bgx-styles', 'data-key': 'bgx-styles', role: 'group', 'aria-label': 'Style' },
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Style ', h('b', {}, (STYLES.find(([id]) => id === a.style) || STYLES[0])[1])),
      X.strip('bgc-style', STYLES.map(([id, label]) => [id, label, h('span', { class: 'bgx-paint', style: { background: stylePaint(id, cols, a) }, 'aria-hidden': 'true' })]), a.style, (v) => set({ style: v }), { label: 'Style', titleOf: (id, name) => `${name} — ${(STYLES.find(([x]) => x === id) || [])[2] || ''}` })),
    h('div', { class: 'en-casc-g' }, h('span', { class: 'en-casc-k' }, 'Colours ', h('b', {}, BM.colorMotion(a.colorMotion).label)),
      X.strip('bgx-colour', BM.COLOR_MOTIONS.map((m) => [m.id, m.label, h('span', { class: `bgx-dots bgx-dots-${m.id}`, 'aria-hidden': 'true' }, cols.slice(0, 3).map((hex) => h('i', { style: { background: hex } })))]), a.colorMotion, (v) => set({ colorMotion: v }),
        { label: 'Colours', disabled: flat, titleOf: (id, name) => `${name} — ${BM.colorMotion(id).hint}` })));

  // the dials this look uses (Controls on demand): the tool's own showIf decides
  const P = tool.params;
  const knob = (k, label, o) => X.knob(`bgx-${k}`, Object.assign({ mini: true, label, unit: P[k].unit || '', value: a[k], min: P[k].min, max: P[k].max, step: P[k].step || 1, reset: P[k].default,
    title: `${P[k].description || label}\nDrag up / down · double-click: ${P[k].default}${P[k].unit || ''}`, commit: (v) => set({ [k]: v }) }, o || {}));
  const showing = (k) => !P[k].showIf || P[k].showIf(a);
  const dials = [
    showing('loop') && moving ? knob('loop', 'Loop') : null,
    showing('amount') ? knob('amount', 'Movement') : null,
    showing('colourAmount') ? knob('colourAmount', 'Colours') : null,
    showing('angle') ? knob('angle', 'Angle', { unit: '°' }) : null,
    showing('spread') ? knob('spread', 'Spread') : null,
    knob('grain', 'Grain', { sub: a.grain ? null : 'off' })
  ].filter(Boolean);
  const deck = h('div', { class: 'en-deck', 'data-key': 'bgx-deck', role: 'group', 'aria-label': 'Amounts', style: { '--n': String(dials.length) } }, dials);

  // the colours a linear / radial uses: two rows of the palette's swatches (a flat one uses one)
  const pickRow = (k, label) => h('div', { class: 'bgx-pick', 'data-key': `bgx-pick-${k}` }, h('span', { class: 'en-casc-k' }, label),
    h('div', { class: 'bgx-pick-row', role: 'radiogroup', 'aria-label': label }, cols.map((hex, i) => h('button', {
      class: 'bgx-pick-b', role: 'radio', 'aria-checked': String(a[k] === i), 'data-key': `bgx-${k}-${i}`, style: { background: hex }, title: `${label}: ${hex}`, 'aria-label': `${label}: ${hex}`, onclick: () => set({ [k]: i }) }))));
  const colours = a.style === 'mesh' ? null : h('div', { class: 'en-casc bgx-colours', 'data-key': 'bgx-colours', role: 'group', 'aria-label': 'Colours' },
    pickRow('from', flat ? 'Colour' : 'Colour A'), flat ? null : pickRow('to', 'Colour B'));

  const actions = h('div', { class: 'bgc-actions bgx-actions' },
    h('button', { class: 'btn sm', 'data-key': 'bgc-colorize', title: 'Colorize selection: colour the selected layers with this palette', onclick: () => app.runTool('design.colorize', Object.assign(defaults(app.services.registry.get('design.colorize').params), { palette: pal.id }), { label: 'Colorize' }).then((r) => r && app.toast(r.summary || r.status, 2600, r.status === 'success' ? 'ok' : 'err')) }, icon('palette', 'sm'), 'Colorize'),
    h('button', { class: 'btn ghost sm', 'data-key': 'bgc-client', title: 'Save this palette as a client in Brand', onclick: () => lib.saveAsClient(app, pal) }, icon('brand', 'sm'), 'Save as client'),
    h('span', { class: 'spacer' }),
    h('button', { class: `btn ghost sm ${fine ? 'on' : ''}`, 'data-key': 'bgc-fine', 'aria-expanded': String(fine), title: 'Your own colours, the layer name', onclick: () => app.state.set({ bgcFine: !fine }) }, icon('sliders', 'sm'), 'More'));

  const PC = require('../paletteCard');
  const cell = (t) => {
    const p = PAL.resolve(t.args.palette, t.args.colors, t.args.paletteName);
    return PC.card({ key: t.id, cls: 'bgc-pal', label: t.label, args: PC.cardArgs(t, a, fullLook(t)), colors: p ? p.colors : [], on: t.id === tile.id, look: fullLook(t),
      title: `${t.label}${fullLook(t) ? ' — a complete look (style + motion)' : ' — swaps the colours, keeps your style and motion'} · double-click: apply now`,
      onclick: () => pick(app, section, t), ondblclick: () => { pick(app, section, t); lib.applyNow(app, t, section, Object.assign({}, argsOf(app, t))); } });
  };

  return h('div', { class: 'view studio-sec bgc bgx', 'data-key': 'bgx' },
    h('div', { class: 'en en19', 'data-key': 'bgx-en' },
      h('div', { class: 'en-l', 'data-key': 'bgx-l' }, h('div', { class: 'en-top', 'data-key': 'bgx-top' }, stage, motions), styles),
      h('div', { class: 'en-r', 'data-key': 'bgx-r' }, deck, colours, actions)),
    fine ? h('div', { class: 'bgc-fine', 'data-key': 'bgc-fine-body' }, require('../toolBlock').renderTool(app, tool, { openByDefault: true, bare: true, hide: ['palette', 'style', 'motion', 'colorMotion', 'from', 'to', 'angle', 'spread', 'grain', 'loop', 'amount', 'colourAmount'], noBody: true })) : null,
    h('div', { class: 'bgc-lib-h' }, h('span', { class: 'bgc-k' }, 'Palettes'), h('span', { class: 'bgc-n' }, String(tiles.length)), h('span', { class: 'spacer' }),
      h('input', { class: 'txt bgc-search', 'data-fk': `st-q-${section.id}`, placeholder: `Search ${all.length}…`, value: st.q || '', 'aria-label': 'Search palettes', oninput: (e) => { lib.setSt(app, section, { q: e.target.value }); } })),
    lib.filterRow(app, section, all, st, mine),
    h('div', { class: 'bgc-grid' }, tiles.map(cell)),
    lib.actionBar(app, section, tile, tool));
}

module.exports = { render, renderInstrument, fullLook, nextArgs, startArgs, stylePaint, angleOf, STYLES };
