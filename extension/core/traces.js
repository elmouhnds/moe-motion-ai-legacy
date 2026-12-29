'use strict';
/**
 * What a run left in the comp (v1.38; from v1.37's pageBar.js): the page's bar asks After Effects whether it is still there
 * (`rigs.present`, read-only), and the Tool Check asks the same question in the same words, so what it proves is the bar's own.
 */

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

module.exports = { tracesOf, madeOf };
