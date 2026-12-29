'use strict';
/**
 * v1.22 (docs/features/EDGE_CASES.md — the owner: "cover the far scenarios, so the tools are very smart"):
 * which quick expression makes sense on which KIND of property — known before anything is written.
 *
 * Found by running every preset on a Mask Path: all of them said "active". The After Effects expression reference
 * (Property › loopIn) lists what looping cannot do: "properties that can't be expressed by simple numeric values …
 * the Source Text property, path shape properties". And a number returned on a two-value property (Blinker on
 * Position) is an error, or puts the layer at 0, 0.
 *
 * Pure: a preset id + a valueType → '' (fits) or the reason, in words, with what to do instead.
 */
const MULTI = new Set(['TwoD', 'ThreeD', 'TwoD_SPATIAL', 'ThreeD_SPATIAL']);
const NUMERIC = new Set(['OneD', 'COLOR', ...MULTI]);
const NAMES = { SHAPE: 'a path', TEXT_DOCUMENT: 'text', COLOR: 'a colour' };

/** They only choose WHEN the property is read, so they work on anything that can be keyed. */
const TIME = new Set(['loopCycle', 'loopPingPong', 'loopInOut', 'posterize', 'cascade', 'markerTrigger']);
/** They return (or multiply down to) one number: a rotation, an opacity. */
const ONE = { opacity: ['blink', 'blinkDuty', 'flicker', 'autoFade', 'breathe', 'markerInOut'], rotation: ['timeRotate', 'pendulum', 'swing', 'clock', 'faceMotion', 'zoneTurn'] };
/** They read value[0] / value[1]: they need two values or more, and those are pixels or percent, not a colour. */
const TWO = { position: ['float', 'orbit', 'drift', 'scatter', 'slideIn', 'wiggleAlong', 'wiggleOneWay', 'zone'], scale: ['squash', 'zoneSize', 'wiggleScale', 'wiggleScaleDetail'] };
const TARGET = { opacity: 'Opacity', rotation: 'Rotation', position: 'Position', scale: 'Scale' };
const groupOf = (map, id) => Object.keys(map).find((k) => map[k].includes(id)) || null;

/** '' when the preset fits this property, else why not and what to do. `label` = the preset's name. */
function why(id, valueType, label) {
  if (!valueType) return '';
  const what = NAMES[valueType] || 'not a number';
  if (!NUMERIC.has(valueType)) {
    if (TIME.has(id)) return NAMES[valueType] ? '' : `${label} does not work on this kind of property`;
    if (id === 'loopOffset') return `it is ${what}, and ${what} cannot keep adding up — use Cycle or Ping-Pong`;
    return `it is ${what}, and ${label} needs numbers — select the layer itself, or loop ${what} with Cycle / Ping-Pong`;
  }
  const one = groupOf(ONE, id), two = groupOf(TWO, id);
  if (one && valueType !== 'OneD') return `${label} is made for ${TARGET[one]} — select the layer, or its ${TARGET[one]}`;
  if (two && !MULTI.has(valueType)) return `${label} is made for ${TARGET[two]} — select the layer, or its ${TARGET[two]}`;
  if (valueType === 'COLOR' && /^wiggle[XY]/.test(id)) return `${label} moves one axis, and a colour has none — use Wiggle`;
  return '';
}

/** loopOut / loopIn do not exist for these: the same loop, by reading the property at another time. */
const readsTime = (valueType) => valueType === 'SHAPE' || valueType === 'TEXT_DOCUMENT';
const LOOPS = {
  loopCycle: '(time <= b || L <= 0) ? value : thisProperty.valueAtTime(a + (time - b) % L);',
  loopPingPong: 'var x = (time - b) % (2 * L); (time <= b || L <= 0) ? value : thisProperty.valueAtTime(x <= L ? b - x : a + x - L);',
  loopInOut: '(L <= 0 || (time >= a && time <= b)) ? value : thisProperty.valueAtTime(time > b ? a + (time - b) % L : b - (a - time) % L);'
};
const HEAD = 'var n = thisProperty.numKeys, a = n > 0 ? thisProperty.key(1).time : 0, b = n > 0 ? thisProperty.key(n).time : 0, L = b - a;\n';
const timeLoop = (id) => (LOOPS[id] ? HEAD + LOOPS[id] : null);

/** The reference the tests compare the loops with: the time a looped property is read at. */
function loopTime(id, t, a, b) {
  const L = b - a;
  if (L <= 0) return t;
  if (id === 'loopCycle') return t <= b ? t : a + (t - b) % L;
  if (id === 'loopPingPong') { if (t <= b) return t; const x = (t - b) % (2 * L); return x <= L ? b - x : a + x - L; }
  if (id === 'loopInOut') return t > b ? a + (t - b) % L : t < a ? b - (a - t) % L : t;
  return t;
}

module.exports = { why, readsTime, timeLoop, loopTime, TIME, ONE, TWO };
