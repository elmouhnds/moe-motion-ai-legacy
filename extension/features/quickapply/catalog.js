'use strict';
/**
 * Quick Apply catalogue (v1.0, docs/features/QUICK_APPLY.md): what the pie's centre can search in After Effects itself.
 * Three read-only host calls, kept in memory and on the disk (v1.25); `refresh()` reads again.
 *   effects   app.effects (displayName, matchName, category)
 *   presets   .ffx files under After Effects' Presets and the user's User Presets folders
 *   commands  menu names below that THIS After Effects answers with an id (findMenuCommandId) — nothing invented:
 *             a name After Effects does not know is simply not offered.
 */

/* Everyday menu commands, by the exact English name in After Effects' menus (both "..." and "…" spellings are asked;
   only the one After Effects knows comes back). */
const MENU = [
  'Pre-compose...', 'Trim Comp to Work Area', 'Crop Comp to Region of Interest', 'Composition Settings...', 'Add to Render Queue',
  'Add to Adobe Media Encoder Queue...', 'Sequence Layers...', 'Split Layer', 'Lift Work Area', 'Extract Work Area', 'Freeze Frame',
  'Enable Time Remapping', 'Time-Reverse Layer', 'Time-Reverse Keyframes', 'Easy Ease', 'Easy Ease In', 'Easy Ease Out',
  'Toggle Hold Keyframe', 'Convert Expression to Keyframes', 'Convert Audio to Keyframes', 'Center Anchor Point in Layer Content',
  'Fit to Comp', 'Fit to Comp Width', 'Fit to Comp Height', 'Create Shapes from Vector Layer', 'Create Shapes from Text',
  'Create Masks from Text', 'Auto-trace...', 'Duplicate', 'Select All', 'Deselect All', 'Open Layer', 'Open Layer Source',
  'Reveal Layer Source in Project', 'Reveal in Project', 'Reduce Project', 'Remove Unused Footage', 'Consolidate All Footage',
  'Collect Files...', 'Track Camera', 'Track Motion', 'Stabilize Motion', 'Solid...', 'Null Object', 'Adjustment Layer',
  'Shape Layer', 'Camera...', 'Light...', 'Text', 'Increment and Save', 'Save', 'Scripts',
  // v1.29 (docs/features/QUICK_PICTURES.md)
  'Flip Horizontal', 'Flip Vertical', 'Center In View', 'Bring Layer to Front', 'Send Layer to Back', 'New Mask', 'Copy', 'Cut', 'Paste', 'Copy Expression Only',
  'Copy with Property Links', 'Remove All', 'New Composition...', 'Time Stretch...', 'Keyframe Velocity...',
  // v1.36
  'Import File...', 'New Folder', 'Project Settings...', 'Save As...', 'Layer Settings...', 'Reveal in Explorer', '3D Layer',
  'Guide Layer', 'Motion Blur', 'Frame Mix', 'Lock', 'Unlock All Layers', 'Solo', 'Hide Other Video',
  'Reset', 'Auto-Orient...', 'Add Marker', 'Scene Edit Detection...', 'Add Expression', 'Separate Dimensions', 'Keyframe Interpolation...',
  'Rove Across Time', 'Save Animation Preset...', 'Reveal Properties with Keyframes', 'Group Shapes', 'Create Nulls From Paths', 'Convert To Editable Text', 'Show Grid',
  'Show Guides', 'Show Rulers'
];
const ASKED = [...new Set(MENU.flatMap((n) => (/\.\.\.$/.test(n) ? [n, n.replace(/\.\.\.$/, '…')] : [n])))];

/* v1.25 (docs/features/QUICK_REACH.md): a new read replaces the saved one when it is older than this - often enough for a
   preset saved a moment ago, rarely enough that After Effects is not asked every time MOE Quick opens */
const FRESH = 10 * 60e3;
const list = (x, keys) => (Array.isArray(x) ? x.filter((o) => o && keys.every((k) => typeof o[k] === 'string')) : []);

/**
 * v1.25: `saved` = { read(), write(data) }, the last catalogue on this computer for this After Effects. With it the search
 * is ready on the first letter; the read that follows replaces it. A read that brought no effects changes nothing.
 */
function createCatalog(host, { saved = null, now = Date.now } = {}) {
  let data = null, loading = null, looked = false;
  function kept() {
    if (data || looked || !saved) return data;
    looked = true;
    let d = null; try { d = saved.read(); } catch (e) { /* optional */ }
    if (d && Array.isArray(d.effects) && d.effects.length) {
      data = { effects: list(d.effects, ['n', 'm', 'c']), presets: list(d.presets, ['n', 'p', 'c']), roots: d.roots || [], truncated: !!d.truncated,
        commands: (d.commands || []).filter((c) => typeof c === 'string'), errors: [], at: d.asked === ASKED.length ? Number(d.at) || 0 : 0, saved: true }; // a list that asked for fewer commands is read again
    }
    return data;
  }
  async function load() {
    const [fx, pr, cm] = await Promise.all([
      host.call('catalog.effects', {}).catch((e) => ({ effects: [], error: e.message })),
      host.call('catalog.presets', {}, { timeoutMs: 60000 }).catch((e) => ({ presets: null, roots: [], error: e.message })),
      host.call('catalog.commands', { names: ASKED }).catch((e) => ({ commands: null, error: e.message }))
    ]);
    const old = kept();
    const effects = (fx.effects || []).filter((e) => e.c && !/^_|obsolete/i.test(e.c));
    const errors = [fx.error, pr.error, cm.error].filter(Boolean);
    if (!effects.length && old) return old; // After Effects was busy: what is known stays
    data = {
      effects,
      presets: pr.presets || (old ? old.presets : []), roots: pr.roots || [], truncated: !!pr.truncated,
      commands: cm.commands ? cm.commands.map((c) => c.name) : (old ? old.commands : []),
      errors, asked: ASKED.length, at: errors.length ? 0 : now()
    };
    if (saved && effects.length && !errors.length) { try { saved.write(data); } catch (e) { /* optional */ } }
    return data;
  }
  const read = () => { if (!loading) loading = load().finally(() => { loading = null; }); return loading; };
  return {
    get data() { return kept(); },
    ready: () => !!kept(),
    /** The catalogue: the one in memory while it is fresh, else a new read (concurrent callers share it). */
    async get() { const d = kept(); return d && now() - d.at < FRESH ? d : read(); },
    async refresh() { return read(); }
  };
}

/** Pure: catalogue → search items { kind, id, name, desc, icon } (the pie centre ranks them with MOE's own items). */
function items(cat) {
  if (!cat) return [];
  const out = [];
  for (const e of cat.effects) out.push({ kind: 'ae-effect', id: `fx:${e.m}`, name: e.n, desc: `Effect · ${e.c}`, icon: 'wand', matchName: e.m });
  for (const p of cat.presets) out.push({ kind: 'ae-preset', id: `ffx:${p.p}`, name: p.n, desc: `Animation preset · ${p.c}`, icon: 'bolt', path: p.p });
  for (const c of cat.commands) out.push({ kind: 'ae-command', id: `cmd:${c}`, name: c.replace(/(\.\.\.|…)$/, ''), desc: 'After Effects menu command', icon: 'menu', command: c });
  return out;
}

module.exports = { createCatalog, FRESH, items, MENU, ASKED };
