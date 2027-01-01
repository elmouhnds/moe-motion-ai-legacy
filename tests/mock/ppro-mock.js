'use strict';
/**
 * A strict stand-in for Premiere Pro's UXP module (premierepro) - only what Adobe's reference documents, and stricter than it has to be:
 *  - an action is made and run inside project.lockedAccess, once, by the transaction of the same project;
 *  - after a transaction every object read before it is stale and refuses; two calls never overlap an open transaction;
 *  - one executeTransaction is one undo step. It proves MOE's logic, never what Premiere Pro does.
 */
function createPpro({ video = [], audio = [], markers = [], selected = null, playhead = 0, frame = [1920, 1080], fps = 25, captions = 0, sequence = true, project = true, effects, transitions, level = 0.1778279, files = {}, projectPath = 'C:\\Work\\Film.prproj' } = {}) {
  const M = { epoch: 0, undo: [], locked: false, calls: [], quirks: {} };
  const TPS = 254016000000, tt = (s) => ({ seconds: s, ticksNumber: Math.round(s * TPS), ticks: String(Math.round(s * TPS)), __t: true }), sec = (x) => { if (!x || !x.__t) throw new Error('Illegal Parameter type: TickTime'); return x.ticksNumber / TPS; };
  class PointF { constructor(x, y) { if (typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) throw new Error('PointF'); this.x = x; this.y = y; } }
  const FX = effects || [['AE.ADBE Gaussian Blur 2', 'Gaussian Blur', [['Blurriness', 0], ['Blur Dimensions', 1]]], ['AE.ADBE Motion Blur', 'Directional Blur', [['Direction', 0], ['Blur Length', 0]]], ['AE.ADBE Drop Shadow', 'Drop Shadow', [['Opacity', 50], ['Distance', 5], ['Softness', 0]]], ['AE.ADBE Lumetri', 'Lumetri Color', [['Input LUT', 0]]], ['AE.ADBE Mosaic', 'Mosaic', [['Horizontal Blocks', 10], ['Vertical Blocks', 10], ['Sharp Colors', 0]]], ['PR.ADBE Crop', 'Crop', [['Left', 0], ['Top', 0], ['Right', 0], ['Bottom', 0]]]];
  const TR = transitions || ['AE.ADBE Cross Dissolve New', 'ADBE Dip To Black', 'AE.ADBE Impact Push', 'ADBE Wipe'];
  const fresh = (e) => { if (e !== M.epoch) throw new Error('Stale object: it was read before the last transaction'); };
  const comp = (mn, n, params) => ({ mn, n, params: params.map(([name, v]) => ({ name, v, keyed: false, keys: [] })) });
  let id = 0;
  const clip = (kind, c) => Object.assign({ id: ++id, kind, track: 0, start: 0, end: 5, in: 0, speed: 1, back: false, path: '', name: `clip ${id}`, info: '1920 x 1080 (1.0)', disabled: false, trans: [],
    comps: kind === 'video' ? [comp('AE.ADBE Opacity', 'Opacity', [['Opacity', 100], ['Blend Mode', 0]]), comp('AE.ADBE Motion', 'Motion', [['Position', [0.5, 0.5]], ['Scale', 100], ['Scale Width', 100], ['Rotation', 0]])] : [comp('Internal Volume Stereo', 'Volume', [['Bypass', 0], ['Level', level]])] }, c);
  const S = M.state = { clips: video.map((c) => clip('video', c)).concat(audio.map((c) => clip('audio', c))), markers: markers.map((t) => ({ n: '', at: tt(t) })), playhead };
  const sel = () => S.clips.filter((c) => (selected ? selected.includes(c.id) : true));
  M.select = (l) => { selected = l; };
  const action = (run) => { if (!M.locked) throw new Error('Actions are created inside lockedAccess'); return { __run: run, used: false, epoch: M.epoch }; };
  /* keyframes: in the time of the source; only on a parameter that varies over time; a value of the wrong kind is refused, like Premiere's "Illegal Parameter type" */
  const at = (p, t) => { const k = p.keys.slice().sort((a, b) => a.t - b.t); if (!k.length) return p.v; if (t <= k[0].t) return k[0].v; for (let i = 1; i < k.length; i++) if (t <= k[i].t) { const q = (t - k[i - 1].t) / (k[i].t - k[i - 1].t), l = (a, b) => a + (b - a) * q; return Array.isArray(k[i].v) ? k[i].v.map((v, j) => l(k[i - 1].v[j], v)) : l(k[i - 1].v, k[i].v); } return k[k.length - 1].v; };
  M.at = at;
  const MODES = [0, 4, 5]; // LINEAR, HOLD, BEZIER here: the numbers are not documented, so only the constants may be used
  const P = (p, e) => ({ get displayName() { return p.name; }, isTimeVarying() { fresh(e); return p.keyed; }, getStartValue: async () => { fresh(e); return { value: { value: M.quirks.wrongRead ? -1 : p.v } }; },
    createKeyframe(v) { fresh(e); if (Array.isArray(p.v) ? !(v instanceof PointF) : typeof v !== typeof p.v) throw new Error('Illegal Parameter type'); return { __v: v instanceof PointF ? [v.x, v.y] : v, position: null, m: 0, setTemporalInterpolationMode(m) { if (!MODES.includes(m)) throw new Error('mode'); if (!M.quirks.modeless) this.m = m; return Promise.resolve(true); } }; },
    getKeyframePtr(t) { fresh(e); const k = p.keys.find((x) => Math.abs(x.t - sec(t)) < 1e-6); if (!k) throw new Error('No keyframe there'); return { getTemporalInterpolationMode: async () => k.m || 0 }; },
    createSetInterpolationAtKeyframeAction(t, m, ui) { fresh(e); if (!MODES.includes(m) || typeof ui !== 'boolean') throw new Error('InterpolationMode'); const s = sec(t); return action(() => { const k = p.keys.find((x) => Math.abs(x.t - s) < 1e-6); if (!k) throw new Error('No keyframe there'); k.m = m; }); },
    createSetValueAction(k, safe) { fresh(e); if (p.keyed) throw new Error('Time varying'); if (safe !== true) throw new Error('inSafeForPlayback'); return action(() => { p.v = k.__v; }); },
    createSetTimeVaryingAction(on) { fresh(e); if (typeof on !== 'boolean') throw new Error('inTimeVarying'); return action(() => { if (!on && p.keys.length) p.v = M.quirks.firstStays ? p.keys[0].v : at(p, 0); p.keyed = on; p.since = M.epoch; p.keys = on && M.quirks.stray ? [{ t: 999, v: p.v }] : []; }); },
    createAddKeyframeAction(k) { fresh(e); const t = sec(k.position), v = k.__v; return action(() => { if (!p.keyed || (M.quirks.separate && p.since === M.epoch)) { p.v = v; return; } p.keys = p.keys.filter((x) => Math.abs(x.t - t) > 1e-6).concat([{ t, v, m: k.m }]); }); },
    createRemoveKeyframeAction(t, ui) { fresh(e); if (typeof ui !== 'boolean') throw new Error('UpdateUI'); const s = sec(t); return action(() => { p.keys = p.keys.filter((x) => Math.abs(x.t - s) > 1e-6); }); },
    getKeyframeListAsTickTimes() { fresh(e); return p.keys.map((x) => tt(x.t)); }, getValueAtTime: async (t) => { fresh(e); return { value: at(p, sec(t)) }; } });
  const C = (c, e) => ({ __c: c, getMatchName: async () => c.mn, getDisplayName: async () => c.n, getParamCount() { fresh(e); return c.params.length; }, getParam(i) { fresh(e); if (!c.params[i]) throw new Error('Param index'); return P(c.params[i], e); } });
  class Item {
    constructor(c) { this.__c = c; this.__e = M.epoch; }
    async getTrackIndex() { fresh(this.__e); return this.__c.track; } async getStartTime() { fresh(this.__e); return tt(this.__c.start); } async getEndTime() { fresh(this.__e); return tt(this.__c.end); }
    async getInPoint() { fresh(this.__e); return tt(this.__c.in); } async getSpeed() { return this.__c.speed; } async getName() { return this.__c.name; } async getProjectItem() { return { __p: this.__c }; } async isSpeedReversed() { return this.__c.back; }
    createMoveAction(d) { fresh(this.__e); const s = sec(d), c = this.__c; return action(() => { if (c.start + s < -1e-6) throw new Error('before 0'); M.edits.push('move'); c.start += s; c.end += s; }); }
    createSetEndAction(t) { fresh(this.__e); const s = sec(t), c = this.__c; return action(() => { M.edits.push('end'); c.end = s; }); }
    createSetStartAction(t) { fresh(this.__e); const s = sec(t), c = this.__c; return action(() => { M.edits.push('start'); if (!M.quirks.startKeepsIn) c.in += s - c.start; c.start = s; }); }
    createSetInPointAction(t) { fresh(this.__e); const s = sec(t), c = this.__c; return action(() => { c.in = s; }); }
    async isDisabled() { fresh(this.__e); return this.__c.disabled; }
    createSetDisabledAction(v) { fresh(this.__e); return action(() => { this.__c.disabled = v; }); }
    async getComponentChain() { fresh(this.__e); const c = this.__c, e = M.epoch; return { getComponentCount: () => c.comps.length, getComponentAtIndex: (i) => C(c.comps[i], e), createAppendComponentAction: (x) => { fresh(e); if (!x.__new) throw new Error('Not a component'); return action(() => { if (!M.quirks.noAppend) c.comps.push(x.__new); }); } }; }
  }
  class VideoClipTrackItem extends Item { createAddVideoTransitionAction(t, o) { fresh(this.__e); if (!t.__t || !o || typeof o.start !== 'boolean') throw new Error('Transition options'); return action(() => { this.__c.trans = this.__c.trans.filter((x) => x[1] !== o.start); this.__c.trans.push([t.__t, o.start].concat(o.secs === undefined ? [] : [M.quirks.shortTransition || o.secs])); }); } }
  class AudioClipTrackItem extends Item {}
  const item = (c) => (c.kind === 'video' ? new VideoClipTrackItem(c) : new AudioClipTrackItem(c));
  const seq = {
    getSelection: async () => ({ __s: sel(), __e: M.epoch, getTrackItems: async () => sel().map(item) }), getPlayerPosition: async () => tt(S.playhead),
    getTimebase: async () => String(TPS / fps), getFrameSize: async () => ({ width: frame[0], height: frame[1] }), getCaptionTrackCount: async () => captions,
    getVideoTrackCount: async () => 3, getAudioTrackCount: async () => 3,
    getVideoTrack: async (i) => track('video', i), getAudioTrack: async (i) => track('audio', i)
  };
  const track = (kind, i) => ({ isMuted: async () => kind === 'audio' && (M.muted || []).includes(i), getTrackItems(type, empty) { if (typeof empty !== 'boolean') throw new Error('includeEmptyTrackItems'); const l = S.clips.filter((c) => c.kind === kind && c.track === i); if (type === 1) return l.map(item);
    return l.flatMap((c) => c.trans.map(([, st, s = 1]) => ({ getStartTime: async () => tt((st ? c.start : c.end) - s / 2), getEndTime: async () => tt((st ? c.start : c.end) + s / 2) }))); } });
  /** After a transaction no clip may lie over another on its track, and none may have a negative length: Premiere would have cut something away. */
  M.edits = []; const whole = () => { S.clips.forEach((c) => { if (!(c.end > c.start) || c.in < -1e-6) throw new Error('A clip with no length or no source'); S.clips.forEach((d) => { if (d !== c && d.kind === c.kind && d.track === c.track && !M.quirks.over && M.edits.length && d.start < c.end - 1e-6 && d.end > c.start + 1e-6) throw new Error('Clips lie over each other'); }); }); };
  const proj = {
    getActiveSequence: async () => (sequence ? seq : null),
    path: projectPath, getRootItem: async () => root,
    async importFiles(l, quiet, bin, stills) { if (!Array.isArray(l) || quiet !== true || bin !== root || stills !== false) throw new Error('importFiles'); if (M.quirks.noImport) return false; l.forEach((p) => { M.bin.push({ __p: { path: p, name: p.split(/[\\/]/).pop(), long: M.long(p) } }); }); M.epoch++; return true; },
    lockedAccess(fn) { if (M.locked) throw new Error('Nested lock'); M.locked = true; try { fn(); } finally { M.locked = false; } },
    executeTransaction(fn, name) { if (!M.locked) throw new Error('executeTransaction inside lockedAccess'); const l = []; fn({ addAction(a) { if (!a.__run || a.used || a.epoch !== M.epoch) throw new Error('Bad action'); a.used = true; l.push(a); return true; } }); if (M.quirks.refuse) return false; l.forEach((a) => a.__run()); M.undo.push(name); M.epoch++; whole(); return true; }
  };
  M.bin = []; M.long = (p) => files[p] || 5; const root = { getItems: async () => [{ bin: true }].concat(M.bin) };
  const later = (v) => new Promise((ok) => setTimeout(() => ok(v), 1));
  M.api = {
    VideoClipTrackItem, AudioClipTrackItem,
    ClipProjectItem: { cast(i) { if (!i || !i.__p) throw new Error('Not a clip'); return { getMediaFilePath: async () => i.__p.path, getMedia: async () => ({ getDuration: () => { if (!M.quirks.media) throw new Error('getDuration is not a function'); return tt(M.quirks.media); } }) }; } },
    Project: { getActiveProject: () => later(project ? proj : null) },
    VideoFilterFactory: { getMatchNames: () => later(FX.map((f) => f[0])), getDisplayNames: () => later(FX.map((f) => f[1])), createComponent: async (mn) => { const f = FX.find((x) => x[0] === mn); if (!f) throw new Error('No such filter'); const c = comp(f[0], f[1], f[2]); return Object.assign(C(c, M.epoch), { __new: c }); } },
    TransitionFactory: { getVideoTransitionMatchNames: () => later(TR), createVideoTransition: async (mn) => { if (!TR.includes(mn)) throw new Error('No such transition'); return { __t: mn }; } },
    AddTransitionOptions: () => ({ setApplyToStart(v) { this.start = v; return this; }, setDuration(t) { this.secs = sec(t); return this; } }),
    SequenceEditor: { getEditor: () => ({ createOverwriteItemAction(i, t, v, a) { if (!i || !i.__p || ![v, a].every(Number.isInteger)) throw new Error('createOverwriteItemAction'); const s = sec(t); return action(() => { M.edits.push('overwrite'); S.clips.push(clip('audio', { track: a, start: s, end: s + i.__p.long + (M.quirks.longer || 0), path: i.__p.path })); }); },
      createCloneTrackItemAction(it, off, v, a, align, insert) { fresh(it.__e); sec(off); if (![v, a].every(Number.isInteger) || typeof align !== 'boolean' || typeof insert !== 'boolean') throw new Error('createCloneTrackItemAction'); const c = it.__c; return action(() => { M.edits.push('clone'); S.clips.push(Object.assign(JSON.parse(JSON.stringify(c)), { id: ++id, track: c.track + v })); }); }, createRemoveItemsAction(s, ripple, mt, shift) { if (!s || !s.__s || typeof ripple !== 'boolean' || mt !== 'any' || typeof shift !== 'boolean') throw new Error('createRemoveItemsAction'); return action(() => { S.clips = S.clips.filter((c) => !s.__s.includes(c)); S.ripple = ripple; }); } }) },
    Markers: { getMarkers: async () => ({ getMarkers: () => S.markers.map((x) => ({ __m: x, getStart: () => x.at, getName: () => x.n })), createRemoveMarkerAction: (m) => action(() => { S.markers = S.markers.filter((x) => x !== m.__m); }), createMoveMarkerAction: (m, t) => { sec(t); return action(() => { m.__m.at = t; }); }, createAddMarkerAction: (n, type, at, dur, com) => sec(at) >= 0 && sec(dur) === 0 && action(() => { S.markers.push({ n, type, at, dur, com }); }) }) },
    Marker: { MARKER_TYPE_COMMENT: 'Comment' }, PointF, TickTime: { TIME_ZERO: tt(0), createWithTicks: (s) => { if (typeof s !== 'string' || !/^-?\d+$/.test(s)) throw new Error('ticks'); return { seconds: Number(s) / TPS, ticksNumber: Number(s), ticks: s, __t: true }; } },
    Metadata: { getProjectColumnsMetadata: async (x) => JSON.stringify([{ ColumnID: 'Column.Intrinsic.Name', ColumnName: 'Name', ColumnValue: x.__p.name }, { ColumnID: 'Column.Intrinsic.VideoInfo', ColumnName: 'Video Info', ColumnValue: x.__p.info }]) },
    Constants: { InterpolationMode: { LINEAR: 0, HOLD: 4, BEZIER: 5 }, TrackItemType: { EMPTY: 0, CLIP: 1, TRANSITION: 2 }, MediaType: { ANY: 'any', VIDEO: 'video' }, SequenceEvent: { SELECTION_CHANGED: 'sel', ACTIVATED: 'act', CLOSED: 'cl' }, ProjectEvent: { ACTIVATED: 'pa' } },
    EventManager: { on: {}, addGlobalEventListener(n, f) { this.on[n] = f; } }
  };
  return M;
}
module.exports = { createPpro };
