'use strict';
/**
 * What MOE Quick Link does in Premiere Pro. Only Adobe's documented UXP API (developer.adobe.com/premiere-pro/uxp/ppro_reference): the class is
 * named beside each use. Every write is one transaction (one Ctrl+Z), made from objects read just before it, and read back after it.
 * No op takes a script or a name of anything in the project. `music` gives the path of the selected song and takes back the path of the ending
 * MOE Quick made of it (a .wav in a folder called MOE Music, nothing else).
 */
const MAX = 200;
const oops = (code, message) => Object.assign(new Error(message), { code });
const low = (s) => String(s || '').toLowerCase();
const num = (k) => { let v = k; for (let i = 0; i < 4 && v && typeof v === 'object' && 'value' in v; i++) v = v.value; return typeof v === 'number' ? v : NaN; };
/* Volume › Level is kept as a gain where 0 dB is 10^(-15/20) (top of the slider +15 dB = 1); Premiere shows dB. */
const toLevel = (db) => Math.pow(10, (db - 15) / 20);
/** Which component and parameter each number is. Match names are the same in every language; the parameter's name is read in English. */
const WHERE = { scale: { mn: /ADBE Motion$/, name: 'Motion', param: 'Scale' }, rotation: { mn: /ADBE Motion$/, name: 'Motion', param: 'Rotation' }, opacity: { mn: /ADBE Opacity$/, name: 'Opacity', param: 'Opacity' }, volume: { mn: /^$/, name: 'Volume', param: 'Level', level: true } };

/** Pure: at which edge each clip gets its transition. Several on a track: the cuts between them. One: the edge nearest the playhead. */
function edges(list, playhead) {
  const by = new Map(); list.forEach((x) => { if (!by.has(x.track)) by.set(x.track, []); by.get(x.track).push(x); });
  const out = [];
  by.forEach((l) => { l.sort((a, b) => a.start - b.start);
    if (l.length > 1) l.slice(1).forEach((x) => out.push(Object.assign({ atStart: true }, x)));
    else out.push(Object.assign({ atStart: Math.abs(playhead - l[0].start) < Math.abs(playhead - l[0].end) }, l[0])); });
  return out;
}

function createOps(ppro) {
  const T = () => ppro.Constants;
  async function scene(must = true) {
    const project = await ppro.Project.getActiveProject(); if (!project) { if (must) throw oops('NO_PROJECT', 'Open a project first'); return {}; }
    const seq = await project.getActiveSequence(); if (!seq) { if (must) throw oops('NO_SEQUENCE', 'Open a sequence first'); return { project }; }
    return { project, seq };
  }
  async function picked(seq) {
    const sel = await seq.getSelection(), items = (sel && await sel.getTrackItems()) || []; // TrackItemSelection
    return { sel, video: items.filter((x) => x instanceof ppro.VideoClipTrackItem), audio: items.filter((x) => x instanceof ppro.AudioClipTrackItem) };
  }
  async function some(seq, kind) {
    const p = await picked(seq), l = kind === 'video' ? p.video : kind === 'audio' ? p.audio : p.video.concat(p.audio);
    if (!l.length) throw oops('NOTHING', kind === 'audio' ? 'Select an audio clip first' : kind === 'video' ? 'Select a video clip first' : 'Select a clip first');
    if (l.length > MAX) throw oops('TOO_MANY', `Select ${MAX} clips or fewer`);
    return { list: l, sel: p.sel };
  }
  /** The selected clips as they are now: what was read before a transaction may not be used after it. */
  const again = async (kind) => { const { seq } = await scene(); return (await some(seq, kind)).list; };
  const close = (v, want) => Math.abs(v - want) <= Math.max(0.01, Math.abs(want) * 0.001);
  /** Project.lockedAccess + executeTransaction: actions are made and run while the project cannot change. */
  function commit(project, name, make) {
    let ok = false, err = null;
    project.lockedAccess(() => { try { const l = make(); ok = project.executeTransaction((c) => { l.forEach((a) => c.addAction(a)); }, `MOE Quick: ${name}`); } catch (e) { err = e; } });
    if (err) throw err;
    if (!ok) throw oops('REFUSED', 'Premiere Pro refused the change');
  }
  const componentsOf = async (item) => { const ch = await item.getComponentChain(), n = ch.getComponentCount(), l = []; for (let i = 0; i < n; i++) l.push(ch.getComponentAtIndex(i)); return { ch, l }; };
  const paramsOf = (c) => { const l = []; for (let i = 0, n = c.getParamCount(); i < n; i++) l.push(c.getParam(i)); return l; };
  async function paramOf(item, w) {
    for (const c of (await componentsOf(item)).l) {
      const m = await c.getMatchName(), n = await c.getDisplayName();
      if (w.mn.test(m) || n === w.name) { const p = paramsOf(c).find((x) => x.displayName === w.param); if (p) return p; }
    }
    return null;
  }

  const OPS = {
    /** here: also on a cut, on a keyframe - asked as the wheel opens. A Premiere that cannot say it has the usual wheel. */
    async read({ here } = {}) { const { project, seq } = await scene(false); if (!seq) return { project: !!project, sequence: false, video: 0, audio: 0 }; const p = await picked(seq); let h = {}; if (here) try { h = await pro.here(seq, p); } catch (e) { /* the usual wheel */ } return Object.assign({ project: true, sequence: true, video: p.video.length, audio: p.audio.length, link: true }, h); },
    /** VideoFilterFactory gives both lists in one order; TransitionFactory gives match names only. */
    async lists() {
      const F = ppro.VideoFilterFactory, m = Array.from(await F.getMatchNames()), n = Array.from(await F.getDisplayNames());
      return { effects: m.map((x, i) => ({ m: String(x), n: String(m.length === n.length ? n[i] : x) })), transitions: Array.from(await ppro.TransitionFactory.getVideoTransitionMatchNames()).map(String) };
    },
    async value({ prop, value }) {
      const w = Object.prototype.hasOwnProperty.call(WHERE, prop) ? WHERE[prop] : null; if (!w || typeof value !== 'number' || !isFinite(value)) throw oops('BAD_ARGS', 'Not a number of a clip');
      const { project, seq } = await scene(), { list } = await some(seq, w.level ? 'audio' : 'video'), want = w.level ? toLevel(value) : value, go = []; let keyed = 0, none = 0;
      for (const it of list) {
        const p = await paramOf(it, w); if (!p) { none++; continue; }
        if (p.isTimeVarying()) { keyed++; continue; }
        if (w.level) { const now = num(await p.getStartValue()); if (!(now >= 0 && now <= 1)) throw oops('UNREAD', 'This Premiere Pro keeps the volume another way, so nothing was changed'); }
        go.push(p);
      }
      if (!go.length) throw oops('NOTHING', keyed ? `${w.param} has keyframes on ${keyed === 1 ? 'this clip' : 'these clips'}. Change it in Effect Controls` : `${w.param} was not found on ${none === 1 ? 'this clip' : 'these clips'}`);
      commit(project, w.param, () => go.map((p) => p.createSetValueAction(p.createKeyframe(want), true))); // ComponentParam
      for (const it of await again(w.level ? 'audio' : 'video')) { const p = await paramOf(it, w); if (!p || p.isTimeVarying()) continue;
        const v = num(await p.getStartValue()); if (!close(v, want)) throw oops('NOT_READ_BACK', `Premiere Pro reads ${v} instead of ${want}. Ctrl+Z takes it back`); }
      return { done: go.length, skipped: keyed + none, undo: 1 };
    },
    async effect({ matchName, name, params, value }) {
      const F = ppro.VideoFilterFactory, m = Array.from(await F.getMatchNames()); let mn = m.includes(matchName) ? matchName : null;
      if (!mn && name) { const i = Array.from(await F.getDisplayNames()).findIndex((x) => low(x) === low(name)); mn = i >= 0 ? m[i] : null; }
      if (!mn) throw oops('NO_EFFECT', `This Premiere Pro has no effect called ${name || matchName}`);
      const { project, seq } = await scene(), { list } = await some(seq, 'video'), add = [];
      for (const it of list) { const { ch, l } = await componentsOf(it); add.push({ it, ch, n: l.length, c: await F.createComponent(mn) }); }
      commit(project, name || mn, () => add.map((a) => a.ch.createAppendComponentAction(a.c))); // VideoComponentChain
      const now = [], after = await again('video');
      for (let i = 0; i < add.length; i++) { const a = add[i]; if (!after[i]) throw oops('NOT_READ_BACK', 'The selection changed before the effect was read back');
        const { l } = await componentsOf(after[i]); const c = l[l.length - 1]; if (l.length !== a.n + 1 || await c.getMatchName() !== mn) throw oops('NOT_READ_BACK', 'Premiere Pro did not add it to every clip. Ctrl+Z takes it back'); now.push(c); }
      if (value === null || value === undefined || !params || !params.length) return { done: list.length, skipped: 0, undo: 1 };
      const set = []; now.forEach((c) => paramsOf(c).forEach((p) => { if (params.includes(p.displayName)) set.push(p); }));
      if (!set.length) return { done: list.length, skipped: 0, undo: 1, missing: true };
      commit(project, `${name || mn} ${value}`, () => set.map((p) => p.createSetValueAction(p.createKeyframe(value), true)));
      for (const it of await again('video')) { const { l } = await componentsOf(it), c = l[l.length - 1];
        for (const p of paramsOf(c)) if (params.includes(p.displayName)) { const v = num(await p.getStartValue()); if (!close(v, value)) throw oops('NOT_READ_BACK', `The effect is on, but its number reads ${v} instead of ${value}`); } }
      return { done: list.length, skipped: 0, undo: 2 };
    },
    /** frames (v1.44): how long, or Premiere's own default length when it is not given. cut (v1.45): only on the cut where the playhead stands. */
    async transition({ matchName, name, frames, cut }) {
      const long = frames !== undefined && frames !== null; if (long && !(Number.isInteger(frames) && frames >= 1 && frames <= 1000)) throw oops('BAD_ARGS', 'Not a length in frames');
      const F = ppro.TransitionFactory, all = Array.from(await F.getVideoTransitionMatchNames()).map(String), bare = (x) => low(x).replace(/^(ae|pr)\./, '').replace(/^adbe\s+/, '').replace(/\s+new$/, '').trim();
      const mn = all.includes(matchName) ? matchName : all.find((x) => bare(x) === low(name)); if (!mn) throw oops('NO_TRANSITION', `This Premiere Pro has no transition called ${name || matchName}`);
      const { project, seq } = await scene(), P1 = cut ? (await picked(seq)).video : null, list = P1 && P1.length < 2 ? [] : (await some(seq, 'video')).list, at = [];
      for (const it of list) at.push({ it, track: await it.getTrackIndex(), start: (await it.getStartTime()).seconds, end: (await it.getEndTime()).seconds });
      const go = list.length ? edges(at, (await seq.getPlayerPosition()).seconds) : [await standing(seq, P1)], tick = long ? Number(await seq.getTimebase()) : 0; if (long && !(tick > 0)) throw oops('UNREAD', 'The frame rate of this sequence was not read, so nothing was changed');
      for (const e of go) { e.t = await F.createVideoTransition(mn); e.o = ppro.AddTransitionOptions(); e.o.setApplyToStart(e.atStart); if (long) e.o.setDuration(ppro.TickTime.createWithTicks(String(Math.round(frames * tick)))); } // AddTransitionOptions, TickTime
      commit(project, name || mn, () => go.map((e) => e.it.createAddVideoTransitionAction(e.t, e.o))); // VideoClipTrackItem
      let seen = 0, asked = true; const made = new Set();
      try { const now = (await scene()).seq; for (const e of go) { const tr = await now.getVideoTrack(e.track), l = tr.getTrackItems(T().TrackItemType.TRANSITION, false), x = e.atStart ? e.start : e.end;
        for (const i of l) { const s = await i.getStartTime(), n = await i.getEndTime(); if (s.seconds - 0.05 <= x && x <= n.seconds + 0.05) { seen++; if (long) made.add(Math.round((n.ticksNumber - s.ticksNumber) / tick)); break; } } } } catch (e) { asked = false; }
      const other = Array.from(made).filter((n) => n !== frames).sort((a, b) => a - b); // Premiere makes it shorter where the clip has no more frames
      return Object.assign({ done: go.length, skipped: 0, undo: 1, confirmed: asked && seen === go.length }, other.length ? { made: other } : {});
    },
    /** Like Premiere's own Enable: any clip that is on, all go off; all off, all go on. */
    async enable() {
      const { project, seq } = await scene(), { list } = await some(seq), off = await Promise.all(list.map((x) => x.isDisabled())), enabled = off.every(Boolean);
      commit(project, enabled ? 'Enable' : 'Disable', () => list.map((x) => x.createSetDisabledAction(!enabled)));
      for (const x of await again()) if (await x.isDisabled() !== !enabled) throw oops('NOT_READ_BACK', 'Premiere Pro did not change every clip');
      const v = list.filter((x) => x instanceof ppro.VideoClipTrackItem).length; return { done: v || list.length, skipped: 0, undo: 1, enabled };
    },
    async remove({ ripple }) {
      const { project, seq } = await scene(), { list, sel } = await some(seq), ed = ppro.SequenceEditor.getEditor(seq);
      const count = async () => { const { seq } = await scene(); let n = 0; for (let i = 0, m = await seq.getVideoTrackCount(); i < m; i++) n += (await seq.getVideoTrack(i)).getTrackItems(T().TrackItemType.CLIP, false).length; for (let i = 0, m = await seq.getAudioTrackCount(); i < m; i++) n += (await seq.getAudioTrack(i)).getTrackItems(T().TrackItemType.CLIP, false).length; return n; };
      const before = await count(), v = list.filter((x) => x instanceof ppro.VideoClipTrackItem).length;
      commit(project, ripple ? 'Ripple Delete' : 'Delete', () => [ed.createRemoveItemsAction(sel, ripple === true, T().MediaType.ANY, false)]); // SequenceEditor
      return { done: v || list.length, skipped: 0, undo: 1, confirmed: await count() <= before - list.length };
    },
    async marker() {
      const { project, seq } = await scene(), at = await seq.getPlayerPosition(), M = await ppro.Markers.getMarkers(seq), n = M.getMarkers().length;
      commit(project, 'Marker', () => [M.createAddMarkerAction('', ppro.Marker.MARKER_TYPE_COMMENT, at, ppro.TickTime.TIME_ZERO, '')]); // Markers
      if ((await ppro.Markers.getMarkers(seq)).getMarkers().length !== n + 1) throw oops('NOT_READ_BACK', 'Premiere Pro did not add the marker');
      return { done: 1, skipped: 0, undo: 1 };
    },
    /** v1.40 the sixteen Pro commands (pro.js) */
    pro: ({ id }) => pro.run(id),
    /** v1.45 a song's file and place, and its ending put after it (smart.js) */
    music: (a) => pro.music(a)
  };
  /** The cut under the playhead, as the start of its second clip. */
  async function standing(seq, sel) {
    const w = await Promise.all(sel.map(async (x) => pro.wrap(x, 'video', await x.getTrackIndex()))), p = await seq.getPlayerPosition(), c = await pro.cutHere(seq, typeof p.ticksNumber === 'number' ? p.ticksNumber : Number(p.ticks), Number(await seq.getTimebase()), w);
    if (!c) throw oops('NOTHING', 'The playhead is not on a cut any more'); return { it: c.b.it, track: c.b.track, start: (await c.b.it.getStartTime()).seconds, end: (await c.b.it.getEndTime()).seconds, atStart: true };
  }
  const pro = require('./pro.js').createPro(ppro, { scene, commit, componentsOf, paramsOf, oops, num, low });
  return { run: (op, args) => (Object.prototype.hasOwnProperty.call(OPS, op) ? OPS[op](args || {}) : Promise.reject(oops('UNKNOWN_OP', String(op)))), names: Object.keys(OPS) };
}
module.exports = { createOps, edges, toLevel };
