'use strict';
/**
 * v1.45 (docs/features/QUICK_SMART.md - the owner approved the five): where the person stands (on a cut, on a keyframe), L-Cut, the eight
 * keyframe commands, and an ending put after a song. Adobe's reference: ComponentParam, Keyframe, SequenceEditor, Project.importFiles,
 * ClipProjectItem. It names no way to know which keyframes are selected, so a keyframe command is for all of the picture's keyframes.
 *
 * The one place a person's own keyframes are changed, because that is what was asked. Everything is read before the first write, a clip
 * that cannot be read is left out and counted, and what is written is read back: places, values and how each keyframe moves.
 */
const P = require('./plan.js');
const FILE = /[\\/]MOE Music[\\/][^\\/]+\.wav$/i, WALK = 1500, KEYS = 2000;

function createSmart(ppro, H, X) {
  const { scene, commit, componentsOf, paramsOf, oops } = H, { T, tick, n, all, open, chosen, video, wrap, tracks, settled, write, param, base, VOLUME, point, num, len } = X;
  const nothing = (m) => oops('NOTHING', m), MODE = () => ppro.Constants.InterpolationMode;

  /* ---------- where the person stands: asked as the wheel opens, so as little as will do ---------- */
  async function cutHere(seq, at, f, sel) {
    const near = (t) => Math.abs(t - at) <= f * 1.01; let on = null;
    if (sel.length) { on = new Set(sel.filter((c) => near(c.start) || near(c.end)).map((c) => c.track)); if (!on.size) return null; }
    const tr = await tracks(seq, 'video'), l = []; let count = 0;
    for (let i = 0; i < tr.length; i++) { if (on && !on.has(i)) continue; const items = tr[i].getTrackItems(ppro.Constants.TrackItemType.CLIP, false); count += items.length; if (count > WALK) return null; l.push(...await Promise.all(items.map((x) => wrap(x, 'video', i)))); }
    const c = P.nearest(l, at); return c && c.d <= f * 1.01 ? c : null;
  }
  async function here(seq, p) {
    if (!p.video.length && p.audio.length) return {};
    const f = Number(await seq.getTimebase()), at = tick(await seq.getPlayerPosition()); if (!(f > 0) || p.video.length > 50) return {};
    const sel = await Promise.all(p.video.map(async (x) => wrap(x, 'video', await x.getTrackIndex())));
    if (await cutHere(seq, at, f, sel)) return { cut: true };
    for (const c of sel) { if (at < c.start - f || at > c.end) continue; const t = c.in + at - c.start;
      for (const x of (await componentsOf(c.it)).l) for (const q of paramsOf(x)) { let k = []; try { k = q.isTimeVarying() ? q.getKeyframeListAsTickTimes() : []; } catch (e) { /* a parameter with no keyframes */ } if (k.some((z) => Math.abs(tick(z) - t) < f * 0.75)) return { keys: true }; } }
    return {};
  }

  /* ---------- keyframes ---------- */
  const valueOf = (raw) => { let v = raw; for (let i = 0; i < 3 && v && typeof v === 'object' && !point(v) && 'value' in v; i++) v = v.value; const q = point(v); return q && q.every(isFinite) ? q : (typeof v === 'number' && isFinite(v)) || typeof v === 'boolean' ? v : null; };
  const same = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((v, i) => Math.abs(a[i] - v) <= Math.max(0.002, Math.abs(v) * 0.002)) : typeof b === 'number' ? Math.abs(a - b) <= Math.max(0.01, Math.abs(b) * 0.002) : a === b);
  /** Every keyframe of the picture: [{ c, sets: [{ ci, pi, name, keys: [{ t, v, m }] }] }] */
  async function animated(S, why) {
    const out = []; let some = 0, count = 0;
    for (const c of await video(S)) {
      const sets = []; let lost = false;
      for (const [ci, x] of (await componentsOf(c.it)).l.entries()) for (const [pi, p] of paramsOf(x).entries()) {
        let t = []; try { t = p.isTimeVarying() ? p.getKeyframeListAsTickTimes().map(tick).sort((a, b) => a - b) : []; } catch (e) { /* none */ } if (!t.length) continue;
        some++; count += t.length; if (count > KEYS) throw oops('TOO_MANY', `More than ${KEYS} keyframes: select fewer clips`); const keys = [];
        for (const at of t) { let v = null, m; try { v = valueOf(await p.getValueAtTime(T(at))); m = Number(await p.getKeyframePtr(T(at)).getTemporalInterpolationMode()); } catch (e) { /* counted below */ } if (v === null || !isFinite(m)) { lost = true; break; } keys.push({ t: at, v, m }); }
        sets.push({ ci, pi, name: p.displayName, keys });
      }
      if (!sets.length) continue; if (lost) { why.none = (why.none || 0) + 1; continue; }
      let sp = 1; try { sp = Number(await c.it.getSpeed()); } catch (e) { /* not said */ } if (sp && sp !== 1 && sp !== 100) { why.speed = (why.speed || 0) + 1; continue; }
      out.push({ c, sets, first: Math.min(...sets.map((s) => s.keys[0].t)), last: Math.max(...sets.map((s) => s.keys[s.keys.length - 1].t)), end: c.in + (c.end - c.start) - S.f });
    }
    if (!some) throw nothing('This clip has no keyframes'); if (!out.length) throw nothing(why.speed ? 'Its speed was changed, so its keyframes cannot be placed' : 'These keyframes hold something that cannot be read, so nothing was changed');
    return out;
  }
  const said = (w) => [w.speed && `${w.speed} with another speed left alone`, w.none && `${w.none} could not be read`].filter(Boolean);
  /** The same parameters after a transaction. */
  async function again(jobs) {
    const l = await all((await scene()).seq, ['video']), out = [];
    for (const j of jobs) { const c = l.find((x) => x.track === j.c.track && x.start === j.c.start); if (!c) throw oops('NOT_READ_BACK', 'A clip was not found again after the change'); const cs = (await componentsOf(c.it)).l; for (const s of j.sets) { const p = cs[s.ci] && paramsOf(cs[s.ci])[s.pi]; if (!p || p.displayName !== s.name) throw oops('NOT_READ_BACK', `${s.name} was not found again`); out.push({ p, s }); } }
    return out;
  }
  /** jobs: sets with `want`, what each parameter must hold afterwards. One transaction; a second only where Premiere did not keep it. */
  async function rekey(S, name, jobs) {
    const eps = S.f / 100, made = (v) => (Array.isArray(v) ? new ppro.PointF(v[0], v[1]) : v), at = (l, t) => l.find((k) => Math.abs(k.t - t) <= eps); let undo = 0;
    const put = (p, k) => { const q = p.createKeyframe(made(k.v)); q.position = T(k.t); try { Promise.resolve(q.setTemporalInterpolationMode(k.m)).catch(() => {}); } catch (e) { /* set again below */ } return p.createAddKeyframeAction(q); };
    const how = (p, k) => p.createSetInterpolationAtKeyframeAction(T(k.t), k.m, true);
    const change = (l) => [].concat(...l.map(({ p, s, have }) => [].concat(
      s.want.filter((k) => { const h = at(have, k.t); return !h || !same(h.v, k.v); }).map((k) => put(p, k)),
      s.want.filter((k) => { const h = at(have, k.t); return h && same(h.v, k.v) && h.m !== k.m; }).map((k) => how(p, k)),
      have.filter((h) => !at(s.want, h.t)).map((h) => p.createRemoveKeyframeAction(T(h.t), true)))));
    const look = async () => { const l = await again(jobs); let bad = false;
      for (const x of l) { x.have = []; for (const t of x.p.isTimeVarying() ? x.p.getKeyframeListAsTickTimes().map(tick) : []) x.have.push({ t, v: valueOf(await x.p.getValueAtTime(T(t))), m: Number(await x.p.getKeyframePtr(T(t)).getTemporalInterpolationMode()) });
        if (x.have.length !== x.s.want.length || x.s.want.some((k) => { const h = at(x.have, k.t); return !h || !same(h.v, k.v) || h.m !== k.m; })) bad = true; }
      return { l, bad }; };
    let r = await look(); if (!r.bad) throw nothing('They are like that already');
    for (let i = 0; i < 3 && r.bad; i++) { const l = r.l; commit(S.project, i ? `${name}: again` : name, () => change(l)); undo++; r = await look(); }
    if (r.bad) throw oops('NOT_READ_BACK', `Premiere Pro did not keep the keyframes as asked. Ctrl+Z takes it back${undo > 1 ? ` (${undo} steps)` : ''}`);
    return undo;
  }
  const answer = (jobs, undo, why, more) => ({ done: jobs.length, skipped: 0, undo, note: [more || n(jobs.reduce((s, j) => s + j.sets.reduce((q, x) => q + x.keys.length, 0), 0), 'keyframe'), ...said(why)].join(' · ') });
  const mode = (name, key) => async (S) => { const why = {}, jobs = await animated(S, why); jobs.forEach((j) => j.sets.forEach((s) => { s.want = s.keys.map((k) => ({ t: k.t, v: k.v, m: MODE()[key] })); })); return answer(jobs, await rekey(S, name, jobs), why); };
  /** plan(job, set) -> the keyframes, or null where there is no room; every clip that has none is left out. */
  const moved = (name, plan, none, more) => async (S) => {
    const why = {}, l = await animated(S, why), jobs = l.filter((j) => { j.sets.forEach((s) => { s.want = plan(S, j, s); }); j.sets = j.sets.filter((s) => s.want); return j.sets.length; }); if (!jobs.length) throw nothing(none);
    const eased = jobs.some((j) => j.sets.some((s) => s.keys.some((k) => k.m === MODE().BEZIER))); return answer(jobs, await rekey(S, name, jobs), why, more + (eased && name !== 'Overshoot' ? ' · eases are Premiere’s own again' : ''));
  };
  const KEY = {
    kease: mode('Smooth Keys', 'BEZIER'), klin: mode('Linear Keys', 'LINEAR'), khold: mode('Hold Keys', 'HOLD'),
    kback: moved('Reverse Keys', (S, j, s) => P.keysBack(s.keys, j.first, j.last), 'One keyframe has no other way round', 'the other way round'),
    kfill: moved('Stretch Keys', (S, j, s) => (Math.abs(j.last - j.end) < S.f / 2 ? null : P.keysFill(s.keys, j.first, j.last, j.end, S.f)), 'They reach the clip’s end already, or there is no room for them', 'to the clip’s end'),
    kloop: moved('Loop Keys', (S, j, s) => P.keysLoop(s.keys, j.first, j.last, j.end, S.f, j.sets.every((x) => same(x.keys[x.keys.length - 1].v, x.keys[0].v))), 'There is no room after the last keyframe', 'again until the clip’s end'),
    kover: moved('Overshoot', (S, j, s) => (s.name === 'Opacity' ? null : P.keysOver(s.keys, j.end, S.f, S.fps, MODE().BEZIER)), 'Leave some time after a move for it to settle in', 'a little too far, then it settles'),
    async kdel(S) {
      const why = {}, jobs = await animated(S, why); for (const j of jobs) { if (S.at < j.c.start || S.at >= j.c.end) throw nothing('Put the playhead inside the selected clip'); const cs = (await componentsOf(j.c.it)).l, t = T(j.c.in + S.at - j.c.start); for (const s of j.sets) s.v = valueOf(await paramsOf(cs[s.ci])[s.pi].getValueAtTime(t)); }
      const l = await again(jobs); commit(S.project, 'Remove Keys', () => l.map((x) => x.p.createSetTimeVaryingAction(false))); let undo = 1;
      const bad = async () => { const o = []; for (const x of await again(jobs)) if (x.p.isTimeVarying() || !same(valueOf(await x.p.getStartValue()), x.s.v)) o.push(x); return o; };
      let b = await bad(); if (b.length && !b.some((x) => x.p.isTimeVarying())) { commit(S.project, 'Remove Keys: the look at the playhead', () => b.map((x) => x.p.createSetValueAction(x.p.createKeyframe(Array.isArray(x.s.v) ? new ppro.PointF(...x.s.v) : x.s.v), true))); undo++; b = await bad(); }
      if (b.length) throw oops('NOT_READ_BACK', `Premiere Pro did not keep the look at the playhead. Ctrl+Z takes it back${undo > 1 ? ` (${undo} steps)` : ''}`);
      return answer(jobs, undo, why, 'the look at the playhead stays');
    }
  };

  /* ---------- L-Cut: J-Cut's mirror (pro.js) ---------- */
  async function lcut(S) {
    const sel = await chosen(S.seq, 'audio'), on = new Set(sel.map((c) => c.track)), x = P.nearest((await all(S.seq, ['audio'])).filter((c) => !sel.length || on.has(c.track)), S.at); if (!x) throw nothing('There is no cut in the sound between two clips that touch');
    const { a, b } = x; let most = Infinity; try { most = Math.floor((tick(await (await ppro.ClipProjectItem.cast(await a.it.getProjectItem()).getMedia()).getDuration()) - a.in - (a.end - a.start)) / S.f); } catch (e) { /* Premiere 26.5: before it, what Premiere made is read back */ }
    const lag = Math.min(Math.round(S.fps * 0.4), Math.floor(len(S, b) / 3), most); if (lag < 2) throw nothing(most < 2 ? 'This clip has no sound after its cut to go on with' : 'The next clip is too short');
    for (const c of [a, b]) { const sp = Number(await c.it.getSpeed()); if (sp && sp !== 1 && sp !== 100) throw nothing('Its speed was changed, so the sound would go out of step'); }
    const to = b.start + lag * S.f, bIn = b.in + lag * S.f; let undo = 1; const find = (l) => l.find((c) => c.kind === 'audio' && c.track === b.track && Math.abs(c.start - to) < 2);
    commit(S.project, 'L-Cut', () => [b.it.createSetStartAction(T(to)), a.it.createSetEndAction(T(to))]);
    let now = find(await settled([{ c: a, start: a.start, end: to }, { c: b, start: to, end: b.end }], undo));
    if (Math.abs(now.in - bIn) > S.f / 2) { commit(S.project, 'L-Cut: in step', () => [now.it.createSetInPointAction(T(bIn))]); undo++; now = find(await settled([{ c: b, start: to, end: b.end }], undo)); if (Math.abs(now.in - bIn) > S.f / 2) throw oops('NOT_READ_BACK', `The sound is not in step with its picture. Ctrl+Z takes it back (${undo} steps)`); }
    return { done: 1, skipped: 0, undo, note: `this sound goes on ${lag} frames` };
  }

  /* ---------- music: the file is read and the ending is made by MOE Quick (core/pr/music.js), never here ---------- */
  const SEC = 254016000000, free = (l, c, a, b) => !l.some((x) => x.track === c.track && x.start !== c.start && x.start < b - 2 && x.end > a + 2);
  async function song({ fit }) {
    const S = await open(), l = await chosen(S.seq, 'audio'); if (l.length !== 1) throw nothing(l.length ? 'Select one music clip' : 'Select the music clip first'); const c = l[0];
    const sp = Number(await c.it.getSpeed()); let back = false; try { back = !!(await c.it.isSpeedReversed()); } catch (e) { /* not said */ } if ((sp && sp !== 1 && sp !== 100) || back) throw nothing('Its speed was changed, so an ending cannot join it');
    let want = S.at > c.start + 2 * S.f && S.at < c.end - 2 * S.f ? S.at : c.end;
    if (fit) { const v = []; for (const x of await all(S.seq, ['video'])) if (!await x.it.isDisabled()) v.push(x.end); if (!v.length) throw nothing('There is no picture to fit it to'); want = Math.max(...v); if (want <= c.start) throw nothing('The picture ends before this music starts'); if (Math.abs(want - c.end) < S.f / 2) throw nothing('It ends with the picture already'); }
    if (!free(await all(S.seq, ['audio']), c, c.end, want)) throw nothing('Another clip is after the music on its track');
    let path = ''; try { path = String(await ppro.ClipProjectItem.cast(await c.it.getProjectItem()).getMediaFilePath() || ''); } catch (e) { /* no file */ } if (!path) throw oops('UNREAD', 'This clip has no sound file of its own');
    return { path, project: String(S.project.path || ''), track: c.track, start: c.start, in: c.in / SEC, length: (c.end - c.start) / SEC, want: (want - c.start) / SEC, frame: S.f / SEC };
  }
  /** cut, want: seconds from the clip's start, on frames */
  async function finish({ path, track, start, cut, want }) {
    if (!FILE.test(String(path)) || ![track, start, cut, want].every((v) => typeof v === 'number' && isFinite(v)) || !(cut > 0 && want > cut)) throw oops('BAD_ARGS', 'Not an ending');
    let S = await open(); const find = async () => (await chosen(S.seq, 'audio')).find((c) => c.track === track && c.start === start); let c = await find(); if (!c) throw nothing('The selection changed. Select the music again');
    const A = start + Math.round(cut * SEC / S.f) * S.f, Z = start + Math.round(want * SEC / S.f) * S.f; if (A >= c.end || !free(await all(S.seq, ['audio']), c, A, Z)) throw nothing('The timeline changed. Try again');
    let level = null; const p = await param(c.it, VOLUME, 'Level'); if (p) try { level = p.isTimeVarying() ? num(await p.getValueAtTime(T(c.in + A - start))) : num(await p.getStartValue()); } catch (e) { /* as it comes */ }
    const slash = (s) => String(s).replace(/\\/g, '/').replace(/^\/\/\?\//, '').toLowerCase(), item = async () => { for (const i of (await (await S.project.getRootItem()).getItems()).reverse()) { try { if (slash(await ppro.ClipProjectItem.cast(i).getMediaFilePath()) === slash(path)) return i; } catch (e) { /* a bin */ } } return null; };
    if (!await S.project.importFiles([path], true, await S.project.getRootItem(), false)) throw oops('NO_IMPORT', 'Premiere Pro did not take the new sound file. The timeline is as it was');
    const late = (e) => { e.message += '. The new sound file is in the project: it can be deleted'; return e; };
    try {
      S = await open(); c = await find(); const i = await item(); if (!i || !c) throw oops('NO_IMPORT', 'The new sound file was not found in the project');
      const ed = ppro.SequenceEditor.getEditor(S.seq), others = (await all(S.seq)).filter((x) => !(x.kind === 'audio' && x.track === track && x.start === start)); let undo = 1;
      commit(S.project, 'Ending', () => [c.it.createSetEndAction(T(A)), ed.createOverwriteItemAction(i, T(A), 0, track)]);
      const l = await settled([{ c, start, end: A }].concat(others.map((x) => ({ c: x, start: x.start, end: x.end }))), undo), now = l.find((x) => x.kind === 'audio' && x.track === track && Math.abs(x.start - A) < 2);
      if (!now || Math.abs(now.end - Z) > S.f * 1.01 || l.length !== others.length + 2) throw oops('NOT_READ_BACK', 'Premiere Pro did not put the ending where it was asked. Ctrl+Z takes it back');
      const q = level > 0 ? await param(now.it, VOLUME, 'Level') : null, has = q ? num(await q.getStartValue()) : NaN; // as loud as the song: its Volume, which is all Adobe lets a plugin read
      if (q && isFinite(has) && Math.abs(has - level) > 0.0005) undo += await write(await open(), 'Ending: volume', [{ c: now, set: [{ on: 'level', v: level }] }]);
      return { done: 1, skipped: 0, undo };
    } catch (e) { throw late(e); }
  }
  return { here, cutHere, RUN: Object.assign({ lcut }, KEY), music: (a) => (a && a.step === 'song' ? song(a) : a && a.step === 'finish' ? finish(a) : Promise.reject(oops('BAD_ARGS', 'Not a step'))) };
}
module.exports = { createSmart };
