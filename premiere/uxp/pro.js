'use strict';
/**
 * The Pro commands in Premiere Pro (docs/features/QUICK_PRO.md; keyframes, L-Cut and music: smart.js). plan.js decides, this file reads the timeline, writes and reads back.
 * Only Adobe's documented classes: ComponentParam, SequenceEditor, VideoClipTrackItem, AudioClipTrackItem, Markers, Metadata.
 *
 *  - keyframes the person made are never touched: such a clip is left out and counted;
 *  - a keyframe's place is in the time of the clip's source (its in point first), which is why a clip with another speed is left out;
 *  - everything that can go in one transaction does, and the number of undo steps is said;
 *  - what is written is read back. If a Premiere needs the keyframes in a step of their own, they are written again in one.
 */
const P = require('./plan.js');
const MAX = 200, ALL = 3000, tick = (t) => (typeof t.ticksNumber === 'number' ? t.ticksNumber : Number(t.ticks)), n = (k, w = 'clip') => `${k} ${w}${k === 1 ? '' : 's'}`;
const pt = (v) => (Array.isArray(v) ? [Number(v[0]), Number(v[1])] : v && typeof v === 'object' && 'x' in v ? [Number(v.x), Number(v.y)] : null);

function createPro(ppro, H) {
  const { scene, commit, componentsOf, paramsOf, oops, num, low } = H, T = (x) => ppro.TickTime.createWithTicks(String(Math.round(x))), TYPE = () => ppro.Constants.TrackItemType.CLIP;
  const nothing = (m) => oops('NOTHING', m);

  /* ---------- reading ---------- */
  async function wrap(it, kind, track) { const [a, b, c] = await Promise.all([it.getStartTime(), it.getEndTime(), it.getInPoint()]); return { it, kind, track, start: tick(a), end: tick(b), in: tick(c) }; }
  async function tracks(seq, kind) {
    const video = kind === 'video', N = video ? await seq.getVideoTrackCount() : await seq.getAudioTrackCount(), out = [];
    for (let i = 0; i < N; i++) out.push(video ? await seq.getVideoTrack(i) : await seq.getAudioTrack(i));
    return out;
  }
  async function all(seq, kinds = ['video', 'audio']) {
    const out = [];
    for (const k of kinds) { const l = await tracks(seq, k); for (let i = 0; i < l.length; i++) { const items = l[i].getTrackItems(TYPE(), false); if (out.length + items.length > ALL) throw oops('TOO_MANY', `This sequence has more than ${ALL} clips`); out.push(...await Promise.all(items.map((x) => wrap(x, k, i)))); } }
    return out;
  }
  async function open() {
    const { project, seq } = await scene(), f = Number(await seq.getTimebase()), r = await seq.getFrameSize(), at = await seq.getPlayerPosition();
    if (!(f > 0)) throw oops('UNREAD', 'The frame rate of this sequence could not be read');
    return { project, seq, f, fps: 254016000000 / f, W: r.width, H: r.height, at: tick(at) };
  }
  async function chosen(seq, kind) {
    const s = await seq.getSelection(), items = (s && await s.getTrackItems()) || [], K = kind === 'video' ? ppro.VideoClipTrackItem : ppro.AudioClipTrackItem, l = items.filter((x) => x instanceof K);
    if (l.length > MAX) throw oops('TOO_MANY', `Select ${MAX} clips or fewer`);
    return (await Promise.all(l.map(async (x) => wrap(x, kind, await x.getTrackIndex())))).sort((a, b) => a.start - b.start || a.track - b.track);
  }
  async function video(S) { const l = await chosen(S.seq, 'video'); if (!l.length) throw nothing('Select a video clip first'); return l; }
  const len = (S, c) => Math.round((c.end - c.start) / S.f), frameOf = (S, c, t) => Math.round((t - c.start) / S.f);
  const nameOf = async (c) => { try { return String(await c.it.getName()); } catch (e) { return ''; } }; // compared here, never sent
  async function marks(S) { const l = (await ppro.Markers.getMarkers(S.seq)).getMarkers().map((m) => ({ m, at: tick(m.getStart()), name: String(m.getName() || '') })); return l.filter((x) => !/^MOE: /.test(x.name)); }

  /** The parameter of a component, by English names like the rest of MOE Quick Link. */
  const MOTION = [/ADBE Motion$/, 'Motion'], OPACITY = [/ADBE Opacity$/, 'Opacity'], VOLUME = [/^$/, 'Volume'];
  const WHERE = { scale: [MOTION, 'Scale'], pos: [MOTION, 'Position'], opacity: [OPACITY, 'Opacity'], level: [VOLUME, 'Level'] };
  async function param(it, where, name) {
    const l = (await componentsOf(it)).l;
    for (let i = l.length - 1; i >= 0; i--) { const m = await l[i].getMatchName(), hit = Array.isArray(where) ? where[0].test(m) || await l[i].getDisplayName() === where[1] : m === where; if (hit) { const p = paramsOf(l[i]).find((x) => x.displayName === name); if (p) return p; } }
    return null;
  }
  /** What a clip has now; null (and why) when it must be left alone. */
  async function base(c, what, why, keyed = true) {
    if (keyed) { let s = 1; try { s = Number(await c.it.getSpeed()); } catch (e) { /* not said */ } if (s && s !== 1 && s !== 100) { why.speed = (why.speed || 0) + 1; return null; } }
    const out = {};
    for (const w of what) {
      const p = await param(c.it, WHERE[w][0], WHERE[w][1]); if (!p) { why.none = (why.none || 0) + 1; return null; }
      if (p.isTimeVarying()) { why.keys = (why.keys || 0) + 1; return null; }
      const raw = await p.getStartValue(), v = w === 'pos' ? point(raw) : num(raw);
      if (w === 'pos' ? !v || !v.every(isFinite) : !isFinite(v)) { why.none = (why.none || 0) + 1; return null; }
      if (w === 'level' && !(v > 0 && v <= 1)) { why.none = (why.none || 0) + 1; return null; }
      out[w] = v;
    }
    return out;
  }
  const point = (raw) => { let v = raw; for (let i = 0; i < 3 && v && typeof v === 'object' && !pt(v); i++) v = v.value; return pt(v); };
  /** A place in the frame, whether this Premiere counts it in parts of the frame or in pixels. */
  const unit = (S, p) => (Math.max(Math.abs(p[0]), Math.abs(p[1])) > 10 ? [S.W, S.H] : [1, 1]);
  const said = (w) => [w.keys && `${w.keys} with its own keyframes left alone`, w.speed && `${w.speed} with another speed left alone`, w.none && `${w.none} could not be read`].filter(Boolean).join(' · ');
  const refuse = (w) => nothing(w.keys ? 'It has keyframes of its own, and they stay as they are' : w.speed ? 'Its speed was changed, so keyframes would land in the wrong place' : 'Its numbers could not be read');
  async function sizeOf(c) {
    const item = await c.it.getProjectItem(), text = item ? String(await ppro.Metadata.getProjectColumnsMetadata(item)) : ''; let v = '';
    try { const l = JSON.parse(text); v = String((l.find((x) => /VideoInfo$/i.test(x.ColumnID || '') || x.ColumnName === 'Video Info') || {}).ColumnValue || ''); } catch (e) { /* another shape: searched below */ }
    const m = /(\d{2,5})\s*x\s*(\d{2,5})(?:\s*\((\d+(?:\.\d+)?)\))?/.exec(v || text); if (!m) throw oops('UNREAD', 'The size of this clip’s picture could not be read');
    return [Number(m[1]) * (Number(m[3]) || 1), Number(m[2])];
  }

  /* ---------- writing ---------- */
  async function effectOf(name) { const F = ppro.VideoFilterFactory, m = Array.from(await F.getMatchNames()), i = Array.from(await F.getDisplayNames()).findIndex((x) => low(x) === low(name)); if (i < 0 || !m[i]) throw oops('NO_EFFECT', `This Premiere Pro has no effect called ${name}`); return m[i]; }
  /** The same clips after a transaction: what was read before it may not be used. */
  async function again(jobs) {
    const { seq } = await scene(), by = new Map(); for (const c of await all(seq, [...new Set(jobs.map((j) => j.c.kind))])) by.set(`${c.kind}${c.track}:${c.start}`, c);
    return jobs.map((j) => { const c = by.get(`${j.c.kind}${j.c.track}:${j.c.start}`); if (!c) throw oops('NOT_READ_BACK', 'A clip was not found again after the change'); return Object.assign({}, j, { c }); });
  }
  const made = (v) => (Array.isArray(v) ? new ppro.PointF(v[0], v[1]) : v);
  const near = (a, b) => { const x = Array.isArray(b) ? point(a) : num(a); return Array.isArray(b) ? !!x && x.every((v, i) => Math.abs(v - b[i]) <= Math.max(0.002, Math.abs(b[i]) * 0.002)) : Math.abs(x - b) <= Math.max(0.01, Math.abs(b) * 0.002); };
  /**
   * jobs: [{ c, fx: ['Gaussian Blur'], set: [{ on: 'scale' | [effect, parameter], v } or { on, keys, soft }] }]. Answers the undo steps.
   * before(): actions of the same first transaction (a copy, a removal).
   */
  async function write(S, name, jobs, frame = S.f) {
    let undo = 0; const mn = {};
    for (const x of new Set([].concat(...jobs.map((j) => j.fx || [])))) mn[x] = await effectOf(x);
    const late = (e) => { if (undo && !/Ctrl\+Z/.test(e.message)) e.message += `. Ctrl+Z takes back what was done (${undo} step${undo > 1 ? 's' : ''})`; return e; };
    try {
      if (Object.keys(mn).length) {
        const add = [];
        for (const j of jobs) for (const x of j.fx || []) {
          const c = await ppro.VideoFilterFactory.createComponent(mn[x]), have = paramsOf(c).map((p) => p.displayName); // its settings are read before anything is written
          if (j.set.some((s) => Array.isArray(s.on) && s.on[0] === x && !have.includes(s.on[1]))) throw oops('NO_PARAM', `This Premiere Pro names the settings of ${x} another way. Nothing was changed`);
          add.push({ ch: (await componentsOf(j.c.it)).ch, c });
        }
        commit(S.project, `${name}: effects`, () => add.map((a) => a.ch.createAppendComponentAction(a.c))); undo++;
      }
      const params = async () => { const out = []; for (const j of undo ? await again(jobs) : jobs) for (const s of j.set) { const p = Array.isArray(s.on) ? await param(j.c.it, mn[s.on[0]], s.on[1]) : await param(j.c.it, WHERE[s.on][0], WHERE[s.on][1]); if (!p) throw oops('NOT_READ_BACK', `${Array.isArray(s.on) ? s.on.join(' ') : WHERE[s.on][1]} was not found`); out.push({ p, s, c: j.c }); } return out; };
      const time = (x, f) => x.c.in + f * frame;
      const key = (x, [f, v]) => { const k = x.p.createKeyframe(made(v)); k.position = T(time(x, f)); if (x.s.soft) try { Promise.resolve(k.setTemporalInterpolationMode(ppro.Constants.InterpolationMode.BEZIER)).catch(() => {}); } catch (e) { /* straight, then */ } return x.p.createAddKeyframeAction(k); };
      let l = await params();
      commit(S.project, name, () => [].concat(...l.map((x) => (x.s.keys ? [x.p.createSetTimeVaryingAction(true)].concat(x.s.keys.map((k) => key(x, k))) : [x.p.createSetValueAction(x.p.createKeyframe(made(x.s.v)), true)])))); undo++;
      const look = async () => {
        l = await params(); const bad = { missing: [], extra: [], wrong: false };
        for (const x of l) {
          if (!x.s.keys) { if (x.p.isTimeVarying() || !near(await x.p.getStartValue(), x.s.v)) bad.wrong = true; continue; }
          const have = x.p.isTimeVarying() ? x.p.getKeyframeListAsTickTimes().map(tick) : [], want = x.s.keys.map(([f]) => time(x, f)), is = (a, b) => Math.abs(a - b) < frame / 2;
          x.s.keys.forEach((k, i) => { if (!have.some((h) => is(h, want[i]))) bad.missing.push([x, k]); });
          have.forEach((h) => { if (!want.some((w) => is(h, w))) bad.extra.push([x, h]); });
          if (!bad.missing.length) for (const i of new Set([0, x.s.keys.length >> 1, x.s.keys.length - 1])) if (!near(await x.p.getValueAtTime(T(want[i])), x.s.keys[i][1])) bad.missing.push([x, x.s.keys[i]]);
        }
        return bad;
      };
      let r = await look();
      if (r.missing.length || r.extra.length) { // this Premiere wanted the clock on first
        const on = new Set(r.missing.map(([x]) => x).filter((x) => !x.p.isTimeVarying()));
        if (on.size) { commit(S.project, `${name}: keyframes on`, () => [...on].map((x) => x.p.createSetTimeVaryingAction(true))); undo++; r = await look(); }
        if (r.missing.length || r.extra.length) { commit(S.project, `${name}: keyframes`, () => r.missing.map(([x, k]) => key(x, k)).concat(r.extra.map(([x, h]) => x.p.createRemoveKeyframeAction(T(h), true)))); undo++; r = await look(); }
      }
      if (r.missing.length || r.extra.length || r.wrong) throw oops('NOT_READ_BACK', 'Premiere Pro did not keep what was written');
      return undo;
    } catch (e) { throw late(e); }
  }
  const times = (keys, b) => keys.map(([f, k]) => [f, b * k]), moved = (keys, S, p) => { const u = unit(S, p); return keys.map(([f, [x, y]]) => [f, [p[0] + x * u[0], p[1] + y * u[1]]]); };
  const done = (k, undo, why, more) => ({ done: k, skipped: 0, undo, note: [`on ${n(k)}`, more, why && said(why)].filter(Boolean).join(' · ') });

  /** Moves and trims: what every clip must be afterwards, read back. want: [{ c, start, end }] */
  async function settled(jobs, undo) {
    const { seq } = await scene(), l = await all(seq), key = (k, t, s) => `${k}${t}:${Math.round(s)}`, by = new Map(l.map((c) => [key(c.kind, c.track, c.start), c]));
    for (const j of jobs) { const c = by.get(key(j.c.kind, j.c.track, j.start)); if (!c || Math.abs(c.end - j.end) > 2) throw oops('NOT_READ_BACK', `Premiere Pro did not put every clip where it was asked. Ctrl+Z takes it back${undo > 1 ? ` (${undo} steps)` : ''}`); }
    return l;
  }
  /** The cut nearest the playhead: on the tracks of what is selected, or on every picture track. */
  async function cutOf(S) {
    const sel = await chosen(S.seq, 'video'), on = new Set(sel.map((c) => c.track)), l = (await all(S.seq, ['video'])).filter((c) => !sel.length || on.has(c.track)), c = P.nearest(l, S.at);
    if (!c) throw nothing('There is no cut between two clips that touch'); return c;
  }
  async function atCut(S, name, fx, plan, sets) {
    const c = await cutOf(S), p = plan(len(S, c.a), len(S, c.b), S.fps); if (!p) throw nothing('The clips at this cut are too short');
    const why = {}, a = await base(c.a, ['scale', 'pos'], why), b = a && await base(c.b, ['scale', 'pos'], why); if (!a || !b) throw refuse(why);
    const undo = await write(S, name, [{ c: c.a, fx: [fx], set: sets(p.a, a) }, { c: c.b, fx: [fx], set: sets(p.b, b) }]);
    return { done: 2, skipped: 0, undo, note: 'at the nearest cut' };
  }

  const RUN = {
    async punch(S) {
      const l = await video(S), why = {}, jobs = [];
      if (l.length > 1) { // jump cuts: every second one is closer
        for (const [i, c] of l.entries()) if (i % 2) { const b = await base(c, ['scale'], why, false); if (b) jobs.push({ c, set: [{ on: 'scale', v: b.scale * 1.12 }] }); }
        if (!jobs.length) throw refuse(why); return done(jobs.length, await write(S, 'Punch In', jobs), why, 'every second one');
      }
      const c = l[0], f = frameOf(S, c, S.at); if (f < 0 || f >= len(S, c)) throw nothing('Put the playhead inside the selected clip');
      const b = await base(c, ['scale'], why, f > 0); if (!b) throw refuse(why);
      return Object.assign(done(1, await write(S, 'Punch In', [{ c, set: [f ? { on: 'scale', keys: times(P.punch(f), b.scale) } : { on: 'scale', v: b.scale * 1.12 }] }])), { note: 'from the playhead' });
    },
    async push(S) {
      const why = {}, jobs = []; let i = 0;
      for (const c of await video(S)) { if (len(S, c) < 6) continue; const b = await base(c, ['scale'], why); if (b) jobs.push({ c, set: [{ on: 'scale', soft: true, keys: times(P.push(len(S, c), S.fps, i++), b.scale) }] }); }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing('The clip is too short'); return done(jobs.length, await write(S, 'Slow Push', jobs), why);
    },
    zoom: (S) => atCut(S, 'Zoom Cut', 'Gaussian Blur', P.zoom, (p, b) => [{ on: 'scale', keys: times(p.scale, b.scale) }, { on: ['Gaussian Blur', 'Blurriness'], keys: p.blur }]),
    whip: (S) => atCut(S, 'Whip Cut', 'Directional Blur', P.whip, (p, b) => [{ on: 'scale', keys: times(p.scale, b.scale) }, { on: 'pos', keys: moved(p.x.map(([f, x]) => [f, [x, 0]]), S, b.pos) }, { on: ['Directional Blur', 'Direction'], v: 90 }, { on: ['Directional Blur', 'Blur Length'], keys: p.blur }]),
    async shake(S) {
      const why = {}, jobs = []; let away = 0;
      for (const c of await video(S)) { const f = frameOf(S, c, S.at), p = f >= 0 && f < len(S, c) ? P.shake(len(S, c), f, S.fps) : null; if (!p) { away++; continue; } const b = await base(c, ['scale', 'pos'], why); if (b) jobs.push({ c, set: [{ on: 'scale', keys: times(p.scale, b.scale) }, { on: 'pos', keys: moved(p.move, S, b.pos) }] }); }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing(away ? 'Put the playhead inside the selected clip, a little before its end' : 'Select a video clip first');
      return done(jobs.length, await write(S, 'Impact Shake', jobs), why);
    },
    async beat(S) {
      const m = (await marks(S)).map((x) => x.at); if (!m.length) throw nothing('Add markers on the beat first (M)');
      const why = {}, jobs = []; let hits = 0;
      for (const c of await video(S)) { const p = P.beat(len(S, c), m.filter((t) => t >= c.start && t < c.end).map((t) => frameOf(S, c, t)), S.fps); if (!p.n) continue; const b = await base(c, ['scale'], why); if (b) { hits += p.n; jobs.push({ c, set: [{ on: 'scale', keys: times(p.keys, b.scale) }] }); } }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing('There is no marker over the selected clip'); return done(jobs.length, await write(S, 'Beat Hit', jobs), why, n(hits, 'beat'));
    },
    async fade(S) {
      const l = (await chosen(S.seq, 'video')).concat(await chosen(S.seq, 'audio')); if (!l.length) throw nothing('Select a clip first');
      const why = {}, jobs = [];
      for (const c of l) { const k = P.fade(len(S, c), S.fps), on = c.kind === 'video' ? 'opacity' : 'level'; if (!k) continue; const b = await base(c, [on], why); if (b) jobs.push({ c, set: [{ on, keys: times(k, b[on]) }] }); }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing('The clip is too short'); const undo = await write(S, 'Fade In & Out', jobs), v = jobs.filter((j) => j.c.kind === 'video').length;
      return { done: jobs.length, skipped: 0, undo, note: [v && `picture of ${v}`, jobs.length - v && `sound of ${jobs.length - v}`, said(why)].filter(Boolean).join(' · ') };
    },
    async duck(S) {
      const music = await chosen(S.seq, 'audio'); if (!music.length) throw nothing('Select the music clip first');
      const quiet = new Set(), tr = await tracks(S.seq, 'audio'); for (let i = 0; i < tr.length; i++) if (await tr[i].isMuted()) quiet.add(i);
      const mine = new Set(music.map((c) => `${c.track}:${c.start}`)), talk = []; for (const c of await all(S.seq, ['audio'])) if (!mine.has(`${c.track}:${c.start}`) && !quiet.has(c.track) && !await c.it.isDisabled()) talk.push(c);
      const why = {}, jobs = []; let parts = 0;
      for (const c of music) { const p = P.duck(len(S, c), talk.filter((t) => t.start < c.end && t.end > c.start).map((t) => [frameOf(S, c, t.start), frameOf(S, c, t.end)]), S.fps); if (!p.n) continue; const b = await base(c, ['level'], why); if (b) { parts += p.n; jobs.push({ c, set: [{ on: 'level', keys: times(p.keys, b.level) }] }); } }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing('No other sound is over the selected music'); const undo = await write(S, 'Duck Music', jobs);
      return { done: jobs.length, skipped: 0, undo, note: [`12 dB lower in ${n(parts, 'place')}`, said(why)].filter(Boolean).join(' · ') };
    },
    async click(S) {
      const sel = await chosen(S.seq, 'audio'), pick = new Set(sel.map((c) => `${c.track}:${c.start}`)), l = await all(S.seq, ['audio']), by = new Map(l.map((c) => [`${c.track}:${c.start}`, c])), ends = new Map(), why = {}, jobs = []; let cuts = 0;
      for (const a of l) { const b = by.get(`${a.track}:${a.end}`); if (!b || (sel.length && !pick.has(`${a.track}:${a.start}`) && !pick.has(`${b.track}:${b.start}`))) continue;
        if (Math.abs(a.in + a.end - a.start - b.in) < 2 && await nameOf(a) === await nameOf(b)) continue; // the same sound goes on over the cut: nothing to hear
        cuts++; ends.set(a, Object.assign(ends.get(a) || {}, { tail: true })); ends.set(b, Object.assign(ends.get(b) || {}, { head: true })); }
      if (!cuts) throw nothing('No sound clips touch each other here'); if (ends.size > MAX) throw oops('TOO_MANY', `More than ${MAX} clips: select some of the sound first`);
      for (const [c, e] of ends) { const k = P.join(len(S, c), e.head, e.tail); if (!k) continue; const b = await base(c, ['level'], why); if (b) jobs.push({ c, set: [{ on: 'level', keys: times(k, b.level) }] }); }
      if (!jobs.length) throw Object.keys(why).length ? refuse(why) : nothing('The sound clips are too short'); const undo = await write(S, 'Clean Joins', jobs);
      return { done: jobs.length, skipped: 0, undo, note: [n(cuts, 'cut'), said(why)].filter(Boolean).join(' · ') };
    },
    async jcut(S) {
      const sel = await chosen(S.seq, 'audio'), on = new Set(sel.map((c) => c.track)), snd = (await all(S.seq, ['audio'])).filter((c) => !sel.length || on.has(c.track)), x = P.nearest(snd, S.at); if (!x) throw nothing('There is no cut in the sound between two clips that touch');
      const { a, b } = x, lead = Math.min(Math.round(S.fps * 0.4), Math.floor(len(S, a) / 3), Math.floor(b.in / S.f)); if (lead < 2) throw nothing('The next clip has no sound before its cut to bring in earlier');
      const sp = Number(await b.it.getSpeed()); if (sp && sp !== 1 && sp !== 100) throw refuse({ speed: 1 });
      const to = b.start - lead * S.f; let undo = 1;
      commit(S.project, 'J-Cut', () => [a.it.createSetEndAction(T(to)), b.it.createSetStartAction(T(to))]);
      const find = (l) => l.find((c) => c.kind === 'audio' && c.track === b.track && Math.abs(c.start - to) < 2), bIn = b.in - lead * S.f; let now = find(await settled([{ c: a, start: a.start, end: to }, { c: b, start: to, end: b.end }], undo));
      if (Math.abs(now.in - bIn) > S.f / 2) { // the edge moved and the sound with it: put the sound back in step with its picture
        commit(S.project, 'J-Cut: in step', () => [now.it.createSetInPointAction(T(bIn))]); undo++; now = find(await settled([{ c: b, start: to, end: b.end }], undo));
        if (Math.abs(now.in - bIn) > S.f / 2) throw oops('NOT_READ_BACK', `The sound is not in step with its picture. Ctrl+Z takes it back (${undo} steps)`);
      }
      return { done: 1, skipped: 0, undo, note: `the next sound comes ${lead} frames early` };
    },
    async gaps(S) {
      const l = await all(S.seq), g = P.gaps(l.map((c) => [c.start, c.end])).map(([a, b]) => [b - Math.floor((b - a) / S.f + 0.001) * S.f, b]).filter(([a, b]) => b > a); if (!l.length) throw nothing('The sequence is empty'); if (!g.length) throw nothing('There is no gap that is empty on every track');
      let cap = 0; try { cap = Number(await S.seq.getCaptionTrackCount()) || 0; } catch (e) { /* none, then */ } if (cap) throw oops('CAPTIONS', 'This sequence has captions, and plugins cannot move them. Nothing was changed');
      const jobs = l.map((c) => { const by = P.closes(g, c.start); return { c, by, start: c.start - by, end: c.end - by }; }), go = jobs.filter((j) => j.by).sort((a, b) => a.c.start - b.c.start), M = await ppro.Markers.getMarkers(S.seq), mk = M.getMarkers().map((m) => [m, tick(m.getStart())]).filter(([, t]) => P.closes(g, t));
      const joins = async () => { const { seq } = await scene(); return (await tracks(seq, 'video')).reduce((s, t) => s + t.getTrackItems(ppro.Constants.TrackItemType.TRANSITION, false).length, 0); }, before = await joins();
      commit(S.project, 'Close Gaps', () => go.map((j) => j.c.it.createMoveAction(T(-j.by))).concat(mk.map(([m, t]) => M.createMoveMarkerAction(m, T(t - P.closes(g, t))))));
      await settled(jobs, 1); if (await joins() < before) throw oops('NOT_READ_BACK', 'A transition was lost on the way. Ctrl+Z takes it back');
      return { done: go.length, skipped: 0, undo: 1, note: `${n(g.length, 'gap')} closed${mk.length ? ' · markers moved too' : ''}` };
    },
    async beatcut(S) {
      const l = await video(S), track = l[0].track; if (l.some((c) => c.track !== track)) throw nothing('Select clips on one track');
      const m = (await marks(S)).map((x) => Math.round(x.at / S.f) * S.f).filter((t) => t > l[0].start); if (!m.length) throw nothing('Add markers on the beat first (M), after the start of the first clip');
      const every = await all(S.seq), left = new Set(l.map((c) => c.start)), between = every.find((c) => c.kind === 'video' && c.track === track && !left.has(c.start) && c.start > l[0].start && c.start < l[l.length - 1].start); if (between) throw nothing('Select every clip from the first to the last');
      const p = P.onBeat(l, m), jobs = []; l.forEach((c, i) => { [c].concat(every.filter((a) => a.kind === 'audio' && a.start === c.start && a.end === c.end)).forEach((x) => jobs.push(Object.assign({ c: x }, p[i], { by: p[i].start - c.start, cut: p[i].end - p[i].start < c.end - c.start }))); });
      const hits = p.filter((x) => x.hit).length; if (!hits) throw nothing('The clips are shorter than the time to the next marker'); if (!jobs.some((j) => j.by || j.cut)) throw nothing('These clips are on the markers already');
      // first every clip is made shorter where it stands, then each goes left: nothing ever lies over another
      commit(S.project, 'Cut to Beat', () => jobs.filter((j) => j.cut).map((j) => j.c.it.createSetEndAction(T(j.c.start + j.end - j.start))).concat(jobs.filter((j) => j.by).map((j) => j.c.it.createMoveAction(T(j.by)))));
      await settled(jobs, 1); const short = l[p.findIndex((x) => !x.hit && !x.after)];
      return { done: hits, skipped: l.length - hits, undo: 1, note: `${hits} of ${n(l.length)} end on a marker${p.some((x) => !x.hit && !x.after) && short ? ' · the others are too short' : ''}` };
    },
    async fill(S) {
      const l = await video(S), every = await all(S.seq, ['video']), count = await S.seq.getVideoTrackCount(), why = {}, jobs = [], used = every.slice();
      for (const c of l) {
        const b = await base(c, ['scale'], why, false); if (!b) continue; const [w, h] = await sizeOf(c), s = b.scale / 100;
        if (w * s >= S.W * 0.995 && h * s >= S.H * 0.995 && Math.abs(w / h - S.W / S.H) < 0.01) { why.full = (why.full || 0) + 1; continue; }
        let t = c.track + 1; while (t < count && used.some((x) => x.track === t && x.start < c.end && x.end > c.start)) t++; if (t >= count) throw nothing('There is no free video track above this clip. Add one first');
        used.push({ track: t, start: c.start, end: c.end }); const whole = Math.min(S.W / w, S.H / h) * 100, raw = Math.abs(b.scale - 100) < 0.01 || (w * s >= S.W * 0.995 && h * s >= S.H * 0.995); // a framing of the person's own stays
        jobs.push({ c, to: t, top: raw && Math.abs(whole - b.scale) > 0.01 ? whole : null, back: P.cover(w, h, S.W, S.H) });
      }
      if (!jobs.length) throw why.full ? nothing('This clip fills the frame already') : refuse(why);
      const ed = ppro.SequenceEditor.getEditor(S.seq), snd = (await all(S.seq, ['audio'])).length;
      commit(S.project, 'Vertical Fill: the copy', () => jobs.map((j) => ed.createCloneTrackItemAction(j.c.it, ppro.TickTime.TIME_ZERO, j.to - j.c.track, 0, true, false)));
      const S2 = await open(), now = await all(S2.seq), at = (t, s) => now.find((c) => c.kind === 'video' && c.track === t && c.start === s);
      if (now.filter((c) => c.kind === 'audio').length !== snd || jobs.some((j) => !at(j.to, j.c.start) || !at(j.c.track, j.c.start))) throw oops('NOT_READ_BACK', 'Premiere Pro did not make the copy as asked. Ctrl+Z takes it back');
      let undo; try { undo = await write(S2, 'Vertical Fill', [].concat(...jobs.map((j) => [{ c: at(j.c.track, j.c.start), fx: ['Gaussian Blur'], set: [{ on: 'scale', v: j.back }, { on: ['Gaussian Blur', 'Blurriness'], v: 60 }] }].concat(j.top ? [{ c: at(j.to, j.c.start), set: [{ on: 'scale', v: j.top }] }] : [])))); } catch (e) { e.message += '. The copy is one more step'; throw e; }
      return done(jobs.length, undo + 1, why);
    },
    async split(S) {
      const l = (await video(S)).sort((a, b) => a.track - b.track); if (l.length < 2 || l.length > 4) throw nothing('Select 2, 3 or 4 clips, one above the other');
      if (new Set(l.map((c) => c.track)).size !== l.length || Math.max(...l.map((c) => c.start)) >= Math.min(...l.map((c) => c.end))) throw nothing('Put the clips on tracks one above the other, at the same time');
      const cell = P.cells(l.length, S.W, S.H), jobs = [];
      for (const [i, c] of l.entries()) { const why = {}, b = await base(c, ['scale', 'pos'], why, false); if (!b) throw refuse(why); const [w, h] = await sizeOf(c), f = P.fit(w, h, cell[i], S.W, S.H), u = unit(S, b.pos);
        jobs.push({ c, fx: ['Crop'], set: [{ on: 'scale', v: f.scale }, { on: 'pos', v: [f.pos[0] * u[0], f.pos[1] * u[1]] }, { on: ['Crop', 'Left'], v: f.cropX }, { on: ['Crop', 'Right'], v: f.cropX }, { on: ['Crop', 'Top'], v: f.cropY }, { on: ['Crop', 'Bottom'], v: f.cropY }] }); }
      return done(l.length, await write(S, 'Split Screen', jobs));
    },
    async pip(S) {
      const l = await video(S), c = l.slice().sort((a, b) => b.track - a.track)[0], why = {}, b = await base(c, ['scale', 'pos'], why, false); if (!b) throw refuse(why);
      const [w, h] = await sizeOf(c), u = unit(S, b.pos), p = P.pip(w, h, S.W, S.H, { scale: b.scale, pos: [b.pos[0] / u[0], b.pos[1] / u[1]] }), set = [{ on: 'scale', v: p.scale }, { on: 'pos', v: [p.pos[0] * u[0], p.pos[1] * u[1]] }];
      const has = (await Promise.all((await componentsOf(c.it)).l.map((x) => x.getDisplayName()))).some((x) => low(x) === 'drop shadow'), px = Math.min(S.W, S.H) / (p.scale / 100);
      const undo = await write(S, 'PiP Corner', [{ c, fx: has ? [] : ['Drop Shadow'], set: has ? set : set.concat([{ on: ['Drop Shadow', 'Distance'], v: Math.round(px * 0.008) }, { on: ['Drop Shadow', 'Softness'], v: Math.round(px * 0.03) }]) }]);
      return { done: 1, skipped: 0, undo, note: p.again ? 'in the next corner' : 'in the corner. Again: the next corner' };
    },
    async check(S) {
      const l = await all(S.seq); if (!l.length) throw nothing('The sequence is empty'); const off = await Promise.all(l.map((c) => c.it.isDisabled())), found = P.check(l.map((c, i) => ({ kind: c.kind, start: c.start, end: c.end, off: off[i] })), S.f), some = found.slice(0, 100);
      const M = await ppro.Markers.getMarkers(S.seq), old = M.getMarkers().filter((m) => /^MOE: /.test(String(m.getName() || ''))), kept = M.getMarkers().length - old.length;
      if (!found.length && !old.length) return { done: 0, skipped: 0, undo: 0, note: 'nothing found: no black gap, no very short clip, no clip that is off' };
      commit(S.project, 'Final Check', () => old.map((m) => M.createRemoveMarkerAction(m)).concat(some.map((x) => M.createAddMarkerAction(`MOE: ${x.what}`, ppro.Marker.MARKER_TYPE_COMMENT, T(x.at), ppro.TickTime.TIME_ZERO, x.what))));
      if ((await ppro.Markers.getMarkers((await scene()).seq)).getMarkers().length !== kept + some.length) throw oops('NOT_READ_BACK', 'Premiere Pro did not keep every marker. Ctrl+Z takes it back');
      const by = {}; found.forEach((x) => { by[x.what] = (by[x.what] || 0) + 1; }); return { done: found.length, skipped: 0, undo: 1, note: found.length ? `${Object.keys(by).map((k) => `${k}: ${by[k]}`).join(' · ')} · marked` : 'nothing found, and the old marks are gone' };
    }
  };
  const SM = require('./smart.js').createSmart(ppro, H, { T, tick, n, all, open, chosen, video, wrap, tracks, settled, write, param, base, VOLUME, point: pt, num, len });
  Object.assign(RUN, SM.RUN);
  return { ids: Object.keys(RUN), here: SM.here, cutHere: SM.cutHere, wrap, music: SM.music, async run(id) { if (!Object.prototype.hasOwnProperty.call(RUN, id)) throw oops('BAD_ARGS', 'Not a Pro command'); return RUN[id](await open()); } };
}
module.exports = { createPro };
