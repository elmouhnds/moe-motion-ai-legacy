'use strict';
/**
 * The layer between MOE's host code (extension/host, written for ExtendScript) and After Effects' UXP API
 * (docs/features/UXP_TEST.md). The .jsx files run unchanged: this gives them the names ExtendScript has as globals.
 *
 * Read in Adobe's reference (github.com/AdobeDocs/uxp-after-effects, 2026-12-17): require("aftereffects").app, the
 * same objects and members, classes and enums on the module (aftereffects.ImportOptions, .ParametricMeshType), and
 * beginUndoGroup / endUndoGroup. NOT in it: File, Folder, $, PropertyValueType, AutoOrientType, BlendingMode.
 * Reported by another project on After Effects (Beta) 27.1 build 71, not seen by MOE: a layer's constructor is named
 * "bound TextLayer", and new KeyframeEase(speed, influence) stores influence x 100. Both are handled only when they
 * are really there.
 */

const LAYERS = ['AVLayer', 'TextLayer', 'ShapeLayer', 'CameraLayer', 'LightLayer', 'ThreeDModelLayer', 'ParametricMeshLayer'];
const nameOf = (o) => { try { return String(o.constructor.name).replace(/^bound /, ''); } catch (_) { return ''; } };
const has = (o, k) => { try { return !!o && o[k] !== undefined; } catch (_) { return false; } };
const DUCK = {
  CompItem: (o) => has(o, 'numLayers') && has(o, 'frameRate') && typeof o.layer === 'function',
  AVLayer: (o) => LAYERS.includes(nameOf(o)) && !['CameraLayer', 'LightLayer'].includes(nameOf(o)),
  SolidSource: (o) => nameOf(o) === 'SolidSource' || (nameOf(o) !== 'FileSource' && has(o, 'color') && !has(o, 'file'))
};

const CLASSES = ['CompItem', 'SolidSource', 'FileSource', 'AVLayer', 'TextLayer', 'ShapeLayer', 'CameraLayer', 'LightLayer'];
const MAKERS = ['Shape', 'MarkerValue', 'ImportOptions'];
const ENUMS = ['KeyframeInterpolationType', 'PropertyValueType', 'PropertyType', 'ParagraphJustification', 'ParagraphDirection', 'ComposerEngine',
  'CTScript', 'BlendingMode', 'MaskMode', 'TrackMatteType', 'AutoOrientType', 'ImportAsType', 'PurgeTarget', 'RQItemStatus', 'ToolType', 'PREFType'];
/** Every name the host files get as an argument (tools/build-uxp.js writes the wrapper with this list). */
const NAMES = ['$', 'app', 'File', 'Folder', 'KeyframeEase', ...CLASSES, ...MAKERS, ...ENUMS];

/** `x instanceof CompItem` in the host files: the module's own class when it answers, what the object is otherwise. */
function classFor(ae, name) {
  const real = ae[name];
  const C = function () { throw new Error(`${name} cannot be made by a script`); };
  Object.defineProperty(C, Symbol.hasInstance, { value: (o) => {
    if (o === null || typeof o !== 'object' && typeof o !== 'function') return false;
    try { if (typeof real === 'function' && o instanceof real) return true; } catch (_) { /* not a class here */ }
    return DUCK[name] ? DUCK[name](o) : nameOf(o) === name;
  } });
  return C;
}

/** new KeyframeEase(speed, influence) that reads back as asked. */
function easeFor(ae, notes) {
  return function KeyframeEase(speed, influence) {
    const near = (k) => Math.abs(k.influence - influence) < 1e-3;
    let k = new ae.KeyframeEase(speed, influence);
    if (near(k)) return k;
    notes.add(`KeyframeEase(${speed}, ${influence}) read back influence ${k.influence}`);
    try { k.influence = influence; if (near(k)) return k; } catch (_) { /* read only */ }
    k = new ae.KeyframeEase(speed, influence / 100);
    if (near(k)) return k;
    throw new Error(`After Effects does not keep an influence of ${influence} (it answers ${k.influence})`);
  };
}

/**
 * Start the host files. ae = require("aftereffects"); files = { 'lib/util.jsx': function (...NAMES) {...} } in load
 * order; version = MOE's. → { dispatch(op, argsJson) → json, missing: [names After Effects does not have], notes }
 */
function startHost(ae, files, { version, os = 'UXP' }) {
  const missing = [], notes = new Set(), G = {};
  const noFiles = (n) => { const F = function () { const e = new Error(`${n} is not in this UXP test`); e.moeCode = 'NOT_IN_UXP'; throw e; }; Object.defineProperty(F, Symbol.hasInstance, { value: () => false }); return F; };
  const env = { $: { global: G, os, version: 'UXP' }, app: ae.app, File: noFiles('File'), Folder: noFiles('Folder'), KeyframeEase: easeFor(ae, notes) };
  for (const n of CLASSES) env[n] = classFor(ae, n);
  for (const n of MAKERS) { if (typeof ae[n] !== 'function') missing.push(n); env[n] = ae[n]; }
  for (const n of ENUMS) { if (!ae[n]) missing.push(n); env[n] = ae[n]; }
  if (typeof ae.KeyframeEase !== 'function') missing.push('KeyframeEase');
  G.MOE = { version, ops: {} };
  for (const [name, fn] of Object.entries(files)) {
    try { fn.apply(null, NAMES.map((n) => env[n])); } catch (e) { throw new Error(`host/${name}: ${e.message}`); }
    // lib/json.jsx reads with eval (ExtendScript has no JSON); UXP has JSON and forbids eval
    if (name === 'lib/json.jsx') G.MOE.json.parse = (t) => JSON.parse(String(t));
  }
  function dispatch(op, argsJson) {
    const MOE = G.MOE, started = Date.now();
    let out;
    try {
      if (!Object.prototype.hasOwnProperty.call(MOE.ops, op)) MOE.util.fail('UNKNOWN_OP', `Unknown host operation: ${op}`);
      MOE.undoDepth = 0;
      out = { ok: true, op, data: MOE.ops[op].run(argsJson ? JSON.parse(argsJson) : {}) };
    } catch (e) {
      // the first stack line says where: this is a test build, its reports are how the gaps are found
      out = { ok: false, op, error: { code: e.moeCode || 'HOST_EXCEPTION', message: String(e.message || e), line: e.moeCode ? null : String(e.stack || '').split('\n').slice(1, 3).join(' < ').trim().slice(0, 240) } };
    }
    out.ms = Date.now() - started;
    return MOE.json.stringify(out);
  }
  return { dispatch, missing, notes };
}

const STR = '("(?:[^"\\\\]|\\\\.)*")';
const DISPATCH = new RegExp(`^\\(typeof MOE_dispatch==="function"\\)\\?MOE_dispatch\\(${STR},${STR}\\):"MOE_NOT_LOADED"$`);
/** The panel's evalScript for core/host/bridge.js: it knows the bridge's two sentences and runs nothing else. */
function evalScriptFor(start) {
  let host = null;
  const evalScript = (script, cb) => {
    setTimeout(() => {
      let r;
      try {
        const m = DISPATCH.exec(script);
        if (m) r = host ? host.dispatch(JSON.parse(m[1]), JSON.parse(m[2])) : 'MOE_NOT_LOADED';
        else if (script.includes('$.global.MOE_ROOT=')) { try { host = start(); evalScript.host = host; r = 'MOE_HOST_READY UXP'; } catch (e) { r = `MOE_HOST_INIT_ERROR ${e.message}`; } }
        else r = 'EvalScript error.';
      } catch (_) { r = 'EvalScript error.'; }
      cb(r);
    }, 0);
  };
  return evalScript;
}

module.exports = { NAMES, startHost, evalScriptFor };
