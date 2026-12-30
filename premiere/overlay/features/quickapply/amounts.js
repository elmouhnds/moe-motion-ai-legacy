'use strict';
/** The numbers of Premiere Pro's clips and effects, for the shared wheel and search (amountsBase.js = extension/features/quickapply/amounts.js). */
const B = require('./amountsBase'), C = require('../../core/pr/commands');
const spec = (o) => Object.freeze(Object.assign({ unit: '', min: 0, max: 100, per: 1, whole: false }, o, { low: o.low === undefined ? o.min || 0 : o.low }));
const VALUES = {}, EFFECTS = {};
Object.keys(C.VALUES).forEach((k) => { VALUES[k] = spec(Object.assign({ prop: k }, C.VALUES[k])); });
Object.keys(C.AMOUNTS).forEach((n) => { const [params, unit, from, top, max] = C.AMOUNTS[n]; EFFECTS[n] = spec({ fx: n, matchName: n, label: params[0], unit, from, top, max }); });
/** v1.44 the length of a transition; `ref` is which one. One spec for each, kept. */
const LONG = new Map(), long = (ref) => { if (!LONG.has(ref)) LONG.set(ref, spec(Object.assign({ ref }, C.LENGTH))); return LONG.get(ref); };
/** The spec of a slice's action or a search result (both carry `ref`), or null. */
function of(x) {
  const r = String((x && (x.ref || x.id)) || '');
  if (r.indexOf('val:') === 0) return VALUES[r.slice(4)] || null;
  if (r === 'ae:Cross Dissolve' || r.indexOf('tr:') === 0) return long(r);
  const n = r.indexOf('fx:') === 0 ? r.slice(r.lastIndexOf('|') + 1) : '';
  return n && Object.prototype.hasOwnProperty.call(EFFECTS, n) ? EFFECTS[n] : null;
}
module.exports = Object.assign({}, B, { VALUES, EFFECTS, EASES: {}, of });
