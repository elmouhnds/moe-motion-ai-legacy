'use strict';
/**
 * The Director (v1.47): one sitting with him, without any drawing. The window (app/ui/director.js) shows this state.
 *
 *   look -> judge -> (try the fixes on a copy, look again, correct once) -> the designer decides -> apply, in one step
 *
 * deps (given by the window, stubs in the tests):
 *   pictures(files, small)   the image files After Effects wrote -> [{ url, type, data, w, h }]
 *   contrast(model, pics, times)  { el: ratio } read from the pictures, or null
 *   away() / back()          has the person gone to After Effects / a promise for their return: it is never called while they work in it
 *   changed()                draw again
 * Nothing is kept on disk; closing After Effects forgets it. Every number shown (cost) is what the API said was used.
 */
const M = require('./model'), T = require('./talk'), { costOf } = require('../../core/ai/cost');
const WHY = {
  AI_NO_KEY: 'يحتاج المخرج إلى مفتاح Claude. أضفه من الإعدادات، والقياس يعمل من دونه.', AI_DISABLED: 'ميزات الذكاء الاصطناعي مغلقة في الإعدادات.', AI_BUDGET: 'وصلت إلى ميزانية الشهر التي حددتها في الإعدادات.', AI_AUTH: 'رُفض مفتاح Claude. راجعه في الإعدادات.',
  AI_NETWORK: 'لا يوجد اتصال بـ Claude الآن. القياس والأدوات الأخرى تعمل كما هي.', AI_RATE_LIMIT: 'وصلت إلى حد الاستخدام الآن. حاول بعد قليل.', AI_REFUSED: 'لم يقبل Claude هذا الطلب.', AI_TRUNCATED: 'انقطع الرد قبل نهايته. حاول مرة أخرى.', AI_BAD_JSON: 'لم يصل رد مفهوم. حاول مرة أخرى.',
  DIRECTOR_CHANGED: 'تغيّر الكومب منذ أن نظر إليه المخرج، فلم يُكتب شيء. اطلب رأيه من جديد.', COMP_CHANGED: 'فتحت كومبًا آخر. ارجع إلى الكومب نفسه ثم حاول.', DIRECTOR_EMPTY: 'هذا الكومب فارغ.', DIRECTOR_NOTHING: 'لا يمكن تنفيذ هذه التعديلات على هذه اللايرز.', DIRECTOR_NO_FRAMES: 'لم يُخرج After Effects أي صورة.', NO_FORMAT: 'لا يوجد في After Effects على هذا الجهاز قالب إخراج لصور JPEG أو PNG أو TIFF. أضف قالبًا منها من Edit > Templates > Output Module ثم حاول.', AWAY: 'ارجع إلى اللوحة ثم حاول.'
};
const said = (e) => (e && WHY[e.code]) || `لم تكتمل الخطوة: ${String((e && e.message) || e || '').slice(0, 220)}`;
const FRESH = () => ({ phase: 'idle', model: null, now: null, nowPics: [], next: null, nextPics: [], times: [], v: null, on: [], sel: -1, side: 'before', hold: null, run: 0, note: '', seen: '', sizes: {}, left: [], shown: '[]', usd: 0, calls: 0, talk: [], reply: '', said: '', applied: null, clips: {}, contrast: null, frames: [], at: 0 });

function createSession(services, deps) {
  const E = { id: 'comp', goal: 'sell', text: '', away: false, desks: { comp: FRESH(), own: FRESH() } }, d0 = () => E.desks.comp;
  /** The panel may write to After Effects only while the person is in it: an answer that arrives later waits for them to come back. */
  const here = async (d, run) => { if (!deps.away()) return; E.away = true; upd(); await deps.back(); E.away = false; guard(d, run); upd(); };
  const upd = () => deps.changed(), pick = (d, only) => (d.v ? d.v.issues : []).filter((x, i) => (only === undefined ? d.on[i] : only(x, i))).flatMap((x) => x.fix || []);
  const wantOf = (d) => JSON.stringify(pick(d));
  /** Every call follows the person's own press; what he suggests is written with origin 'agent' (apply). */
  async function tool(id, args, o) {
    const r = await services.executor.run(id, args, Object.assign({ origin: 'user', approved: true }, o)); if (r.status === 'success' || r.status === 'partial') return r;
    throw Object.assign(new Error((r.errors || []).join('; ') || r.status), { code: r.code });
  }
  async function ask(d, kind, pics, text) {
    if ((services.settings.get().permissions || {})['network.ai'] === 'deny') throw Object.assign(new Error('off'), { code: 'AI_DISABLED' });
    const r = await services.ai.createJSON(T.request(kind, pics, text)); d.calls++; if (r.usage) d.usd += costOf(services.settings.get().ai.model, r.usage, services.settings.get().ai.priceOverrides); return r.data;
  }
  /** One step of a run; a run that was stopped or replaced goes no further and touches nothing. */
  const guard = (d, run) => { if (d.run !== run) throw Object.assign(new Error('stopped'), { code: 'STOPPED' }); };
  const start = (d, patch) => { Object.assign(d, { note: '', reply: '' }, patch); d.run++; upd(); return d.run; };
  const end = (d, run, e, phase) => { if (d.run !== run) return; d.phase = phase; if (e.code !== 'STOPPED') d.note = said(e); if (e.code === 'DIRECTOR_CHANGED') d.stale = true; upd(); };
  const found = (d, m) => M.gauge(m, d.contrast && m === d.model ? d.contrast : null);

  /** Free and local: read the open comp and measure it. */
  async function read() {
    const d = d0(); if (!['idle', 'done'].includes(d.phase)) return; const run = start(d, Object.assign(FRESH(), { run: d.run, phase: 'read', applied: d.applied }));
    try { const r = await tool('director.look', { mode: 'read' }); guard(d, run); d.model = r.result.base; d.phase = 'idle'; upd(); } catch (e) { end(d, run, e, 'idle'); }
  }
  /** The fixes on a copy: its pictures and its measured boxes. */
  async function tryOut(d, run) {
    const want = wantOf(d); await here(d, run); if (want === '[]') { d.next = d.model; d.nextPics = d.nowPics; d.shown = want; d.left = []; return; }
    const r = (await tool('director.look', { mode: 'try', fixes: want, sig: d.model.sig })).result; guard(d, run); const pics = await deps.pictures(r.pictures.files); guard(d, run);
    Object.assign(d, { next: r.next, nextPics: pics, sizes: r.sizes, left: r.left, shown: want }); delete d.clips.after;
  }
  async function direct() {
    const d = E.desks[E.id], goal = E.goal; if (!['idle', 'done'].includes(d.phase)) return;
    if (E.id === 'own') {
      const run = start(d, { phase: 'judge', v: null, sel: -1, usd: 0, calls: 0 });
      try { const v = T.own(await ask(d, 'own', d.frames, T.ASK.own(d.frames.map((f) => f.t), goal, d.video)), d.frames.length); guard(d, run); if (!v) throw Object.assign(new Error('empty'), { code: 'AI_BAD_JSON' }); d.v = v; d.phase = 'done'; d.sel = v.issues.length ? 0 : -1; if (d.sel === 0) d.at = v.issues[0].frame - 1; upd(); } catch (e) { end(d, run, e, 'idle'); }
      return;
    }
    const run = start(d, Object.assign(FRESH(), { run: d.run, model: d.model, phase: 'look' }));
    try {
      const r = (await tool('director.look', { mode: 'look' })).result; guard(d, run); d.model = r.base; if (d.model.note) { d.phase = 'idle'; upd(); return; }
      d.times = r.times; d.nowPics = await deps.pictures(r.pictures.files); guard(d, run); d.contrast = deps.contrast ? await deps.contrast(d.model, d.nowPics, d.times) : null; d.phase = 'judge'; upd();
      const v = T.first(await ask(d, 'first', d.nowPics, T.ASK.first(d.model, d.times, found(d, d.model), goal)), d.model); guard(d, run); if (!v) throw Object.assign(new Error('empty'), { code: 'AI_BAD_JSON' });
      d.v = v; d.on = v.issues.map((x) => x.fix.length > 0); d.sel = v.issues.length ? 0 : -1; if (d.sel === 0) d.hold = v.issues[0].t; if (!pick(d).length) { d.phase = 'done'; upd(); return; } d.phase = 'second'; upd();
    } catch (e) { end(d, run, e, 'idle'); return; }
    try {
      await tryOut(d, run); upd(); const s = T.second(await ask(d, 'second', d.nextPics, T.ASK.second(d.next, d.times, found(d, d.next), d.v.issues.map((x, i) => ({ n: i + 1, title: x.title, why: x.why })))), d.next, d.v.issues.length); guard(d, run); if (!s) throw new Error('empty');
      s.adjust.forEach((a) => { d.v.issues.push({ title: 'تصحيح بعد النظرة الثانية', why: '', kind: d.v.issues[a.of].kind, el: a.fix[0].el, t: d.v.issues[a.of].t, fix: a.fix, of: a.of }); d.on.push(!!d.on[a.of]); }); if (s.adjust.length) await tryOut(d, run); d.v.again = { say: s.say, n: s.adjust.length, solved: s.solved }; d.phase = 'done'; upd();
    } catch (e) { if (d.run !== run) return; d.v.again = { fail: true }; end(d, run, e, 'done'); }
  }
  /** One more thing, in the designer's words, on top of what is on screen. */
  async function more() {
    const d = d0(), q = E.text.trim(); if (!q || d.phase !== 'done' || E.id !== 'comp') return; E.text = ''; const run = start(d, { phase: 'more', said: q });
    try {
      if (d.shown !== wantOf(d) || !d.next) await tryOut(d, run); const a = T.more(await ask(d, 'more', d.nextPics, T.ASK.more(d.next, d.times, found(d, d.next), d.talk.slice(-6), q)), d.next); guard(d, run); if (!a) throw Object.assign(new Error('empty'), { code: 'AI_BAD_JSON' });
      d.talk.push({ designer: q }, { you: a.say }); if (!a.fix.length) { d.reply = a.say; d.phase = 'done'; upd(); return; }
      d.v.issues.push({ title: a.title || 'طلبك', why: a.say, kind: 'layout', el: a.fix[0].el, t: d.next.comp.dur, fix: a.fix, mine: q }); d.on.push(true); d.sel = d.v.issues.length - 1; await tryOut(d, run); Object.assign(d, { phase: 'done', side: 'after', hold: d.times[d.times.length - 1] }); upd();
    } catch (e) { end(d, run, e, 'done'); }
  }
  /** Show again what is really chosen now (after switching a fix on or off). */
  async function refresh() { const d = d0(); if (d.phase !== 'done') return; const run = start(d, { phase: 'again' }); try { await tryOut(d, run); d.phase = 'done'; d.side = 'after'; upd(); } catch (e) { end(d, run, e, 'done'); } }
  /** A short light clip of the side on screen, rendered on request. */
  async function clip() {
    const d = d0(), side = d.side; if (d.clips[side] || !['idle', 'done'].includes(d.phase) || !d.model) return; const back = d.phase, run = start(d, { phase: 'clip' });
    try { const r = (await tool('director.look', { mode: 'clip', fixes: side === 'after' ? d.shown : '[]', sig: d.model.sig })).result; guard(d, run); d.clips[side] = { pics: await deps.pictures(r.pictures.files, true), fps: r.pictures.fps }; guard(d, run); d.phase = back; d.hold = null; upd(); } catch (e) { end(d, run, e, back); }
  }
  function toggle(i) { const d = d0(), x = d.v.issues[i]; d.on[i] = !d.on[i]; d.v.issues.forEach((q, k) => { if (q.of === i) d.on[k] = d.on[i]; }); if (x) upd(); }
  /** The designer's yes: every chosen fix, in one step on the open comp. */
  async function apply() {
    const d = d0(), want = pick(d), n = d.on.filter((x, i) => x && d.v.issues[i].of === undefined).length; if (!want.length || d.phase !== 'done') return; const run = start(d, { phase: 'apply' });
    try {
      const r = await tool('director.apply', { fixes: JSON.stringify(want), sizes: JSON.stringify(d.shown === JSON.stringify(want) ? d.sizes : {}), sig: d.model.sig }, { origin: 'agent', approved: true }); if (d.run !== run) return;
      d.applied = { n, id: r.checkpointId, left: r.result.left, sure: r.status === 'success', keep: { v: d.v, on: d.on, model: d.model, now: d.nowPics, next: d.next, nextPics: d.nextPics, times: d.times, sizes: d.sizes, shown: d.shown, clips: d.clips, contrast: d.contrast, usd: d.usd, calls: d.calls } };
      const pics = d.shown === JSON.stringify(want) ? d.nextPics : []; Object.assign(d, { phase: 'idle', v: null, on: [], sel: -1, side: 'before', nowPics: pics, next: null, nextPics: [], clips: d.clips.after && pics.length ? { before: d.clips.after } : {}, contrast: null, hold: null, model: r.result.next }); upd(); // what After Effects now holds, as measured in the same step: reading again would put a step of its own before Ctrl+Z
    } catch (e) { end(d, run, e, d.v ? 'done' : 'idle'); }
  }
  async function undo() {
    const d = d0(), a = d.applied; if (!a || d.phase !== 'idle') return; const run = start(d, { phase: 'undo' }); const r = await services.executor.restore(a.id);
    if (!r.ok) { end(d, run, new Error((r.errors || []).join('; ')), 'idle'); return; }
    const k = a.keep; Object.assign(d, { applied: null, phase: 'done', v: k.v, on: k.on, model: k.model, nowPics: k.now, next: k.next, nextPics: k.nextPics, times: k.times, sizes: k.sizes, shown: k.shown, clips: k.clips, contrast: k.contrast, usd: k.usd, calls: k.calls, side: 'after', sel: 0 }); upd();
  }
  function stop() { const d = E.desks[E.id]; d.run++; services.executor.stop(); E.away = false; if (d.v && ['second', 'more', 'again', 'clip'].includes(d.phase)) { d.phase = 'done'; if (!d.v.again) d.v.again = { fail: true }; } else d.phase = 'idle'; upd(); }
  function drop() { const d = E.desks[E.id]; Object.assign(d, { v: null, on: [], sel: -1, side: 'before', next: null, nextPics: [], reply: '', note: '', hold: null }); upd(); }
  /** Pictures of an advert from outside: advice only. */
  function own(frames, video, note) { const d = E.desks.own; Object.assign(d, FRESH(), { run: d.run + 1, frames: frames || [], video: !!video, note: note || '' }); upd(); }
  const left = (d) => (d.next && d.shown === wantOf(d) ? found(d, d.next) : []);
  return { E, desk: () => E.desks[E.id], read, direct, more, refresh, clip, toggle, apply, undo, stop, drop, own, found, left, stale: (d) => !!d.v && d.shown !== wantOf(d), pick, wantOf };
}
module.exports = { createSession, WHY, FRESH };
