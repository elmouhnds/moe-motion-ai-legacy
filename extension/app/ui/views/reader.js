'use strict';
/**
 * On this layer (v0.67 Layer Reader, docs/features/SMART_LAYER.md; its own page since v1.24, ONE_STYLE.md): what MOE did
 * to the selected layers - edit a preset's numbers or take one item away. Read only on a click.
 */
const { h, icon } = require('../dom');

const selKey = (ctx) => ((ctx && ctx.layers) || []).map((l) => l.id).join(',');
/** One host call, on the user's click (or right after an edit / removal made here) — never a background poll. */
async function readLayers(app) {
  const ctx = app.state.get().ctx;
  if (!ctx || !ctx.comp || !(ctx.layers || []).length) return;
  const key = selKey(ctx);
  app.state.set({ reader: { key, busy: true } });
  try {
    const r = await app.services.host.call('rigs.find', { compId: ctx.comp.id, layers: ctx.layers.map((l) => l.id) });
    app.state.set({ reader: { key, layers: r.layers } });
  } catch (e) {
    app.state.set({ reader: { key, error: e.message || String(e) } });
  }
}
function editRow(app, row) {
  const lib = require('../studio/library'), sec = require('../studio/sections').byId('expressions'), tid = `x-${row.edit.preset}`;
  app.state.set((st) => ({ args: Object.assign({}, st.args, { 'expressions.quick': Object.assign({ preset: row.edit.preset }, row.edit.values) }) }));
  lib.setSt(app, sec, { tile: tid, filled: tid, open: true, filter: 'All', q: '' });
  app.go('expressions');
}
async function removeRow(app, layer, row) {
  await app.runTool('kit.removeRig', { layerId: layer.layerId, only: JSON.stringify(row.only) }, { label: `Remove ${row.label}` });
  await readLayers(app);
}
function readerBody(app) {
  const RD = require('../../../features/kit/reader');
  const s = app.state.get(), ctx = s.ctx;
  if (!ctx || !(ctx.layers || []).length) return h('div', { class: 'why rd-empty' }, 'Select a layer to see what MOE did to it.');
  const rd = s.reader && s.reader.key === selKey(ctx) ? s.reader : null;
  const head = h('div', { class: 'rd-head' },
    h('button', { class: 'btn sm', 'data-key': 'rd-read', disabled: !!(rd && rd.busy), title: 'Read the MOE expressions and effects on the selected layers (one quick read)', onclick: () => readLayers(app) },
      rd && rd.busy ? h('span', { class: 'spin' }) : icon('eye', 'sm'), rd && rd.layers ? 'Read again' : 'Read this layer'),
    rd && rd.layers ? h('span', { class: 'rd-sum' }, (() => { const n = rd.layers.reduce((k, l) => k + RD.describe(l).length, 0); return n ? `${n} MOE item${n === 1 ? '' : 's'}` : 'nothing from MOE'; })()) : h('span', { class: 'rd-sum dim' }, `${ctx.layers.length} layer${ctx.layers.length === 1 ? '' : 's'} selected`));
  if (!rd || rd.busy) return [head];
  if (rd.error) return [head, h('div', { class: 'tc-needs' }, icon('info', 'xs'), h('span', {}, rd.error))];
  return [head, rd.layers.map((L) => {
    const rows = RD.describe(L);
    return h('div', { class: 'rd-layer', 'data-key': `rd-l-${L.layerId}` },
      rd.layers.length > 1 ? h('div', { class: 'rd-lname' }, L.name) : null,
      rows.length ? rows.map((row) => h('div', { class: `rd-row ${row.off ? 'off' : ''}`, 'data-key': `rd-${L.layerId}-${row.key}` },
        icon(row.kind === 'effect' ? 'sliders' : 'expr', 'sm'),
        h('div', { class: 'rd-text' }, h('div', { class: 'rd-label' }, h('b', {}, row.label), h('span', { class: 'rd-on' }, row.on)), row.detail ? h('div', { class: 'rd-detail' }, row.detail) : null),
        row.edit ? h('button', { class: 'btn ghost sm', 'data-key': `rd-edit-${L.layerId}-${row.key}`, title: `Open ${row.label} with these numbers — Apply replaces it in place`, onclick: () => editRow(app, row) }, 'Edit') : null,
        h('button', { class: 'icon-btn', 'data-key': `rd-rm-${L.layerId}-${row.key}`, 'aria-label': `Remove ${row.label} from ${L.name}`, title: `Remove only ${row.label} (one Ctrl+Z brings it back)`, disabled: !!s.running, onclick: () => removeRow(app, L, row) }, icon('trash', 'sm'))))
        : h('div', { class: 'rd-none' }, `Nothing from MOE on ${L.name}.`));
  })];
}

const render = (app) => h('div', { class: 'view rd-page' }, h('div', { class: 'why' }, 'What MOE did to the selected layers. Change its numbers, or take one thing away and leave the rest.'), readerBody(app));

module.exports = { render, readLayers, readerBody };
