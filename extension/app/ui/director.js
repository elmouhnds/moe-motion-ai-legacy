'use strict';
/**
 * The Director's window (v1.47, docs/features/DIRECTOR.md). It draws features/director/session.js and nothing else: what is on the
 * stage are After Effects' own pictures of this comp, before and after the fixes; pins, bars and numbers come from the measured model.
 * Opening it reads the comp once (the person's own click). Claude is asked only by a press, and nothing is written before "Apply".
 */
const { h, icon, ownsFocus } = require('./dom');
const M = require('../../features/director/model'), T = require('../../features/director/talk'), SEE = require('../../features/director/see');
const { createSession } = require('../../features/director/session');
const { clamp, r1 } = M, INK = ['#ff8a75', '#ffc95c', '#8accff', '#cdb4ff', '#9fe3b4', '#ffa9cf'], TIMED = ['timing', 'motion'];
const count = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : `${n} ${n <= 10 ? few : many}`), now = () => performance.now();
let S = null, APP = null, raf = 0, play = null, stampId = 0; const pic = new Map(), stamp = new WeakMap();

/* ---------- pictures ---------- */
const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const loaded = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('A picture could not be read')); i.src = src; });
/** Drawn at most 1280 wide, kept as pixels for measuring and as JPEG for Claude. */
function still(src, w, hh, t) { const k = Math.min(1, 1280 / Math.max(w, hh)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k)); const g = c.getContext('2d'); g.drawImage(src, 0, 0, c.width, c.height); return { img: c, w: c.width, h: c.height, t: t || 0, type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.88).split(',')[1], id: ++stampId }; }
/** A TIFF, which this browser does not open: decoded here (features/director/tiff.js), then kept as a small JPEG. */
async function tiff(f) { const t = require('../../features/director/tiff').decode(APP.services.platform.fs.readBytes(f)), c = document.createElement('canvas'); c.width = t.w; c.height = t.h; c.getContext('2d').putImageData(new ImageData(t.data, t.w, t.h), 0, 0); return loaded(c.toDataURL('image/jpeg', 0.92)); }
async function pictures(files, small) {
  const read = async (f) => (/\.tiff?$/i.test(f) ? tiff(f) : loaded(`data:image/${/\.png$/i.test(f) ? 'png' : 'jpeg'};base64,${b64(APP.services.platform.fs.readBytes(f))}`)), out = [];
  for (const f of files) { const i = await read(f); out.push(small ? { img: i, w: i.naturalWidth, h: i.naturalHeight, id: ++stampId } : still(i, i.naturalWidth, i.naturalHeight)); } return out;
}
const pixels = (p) => ({ w: p.w, h: p.h, get data() { return this.d || (this.d = p.img.getContext('2d').getImageData(0, 0, p.w, p.h).data); } });
function session(app) {
  APP = app; if (S && S.services === app.services) return S;
  S = createSession(app.services, {
    pictures, contrast: async (m, pics, ts) => SEE.contrast(m, pics.map(pixels), ts), changed: () => app.scheduleRender(),
    away: () => !ownsFocus(), back: () => new Promise((ok) => { const go = () => { window.removeEventListener('focus', go); ok(); }; window.addEventListener('focus', go); })
  }); S.services = app.services; return S;
}
async function load(app, files) {
  const L = Array.from(files || []), vid = L.find((f) => /^video\//.test(f.type)), out = []; if (!L.length) return; S.own([], false, vid ? 'أقرأ الفيديو…' : '');
  try {
    if (vid) {
      const v = document.createElement('video'), url = URL.createObjectURL(vid); v.muted = true; v.playsInline = true; v.preload = 'auto';
      const on = (e) => new Promise((ok, no) => { const tm = setTimeout(() => no(new Error('slow')), 12000); v.addEventListener(e, () => { clearTimeout(tm); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(tm); no(new Error('video')); }, { once: true }); });
      try { const m = on('loadeddata'); v.src = url; await m; const D = v.duration; if (!Number.isFinite(D) || !v.videoWidth) throw new Error('video'); for (const p of [0.02, 0.08, 0.18, 0.32, 0.48, 0.64, 0.82, 0.97]) { const s = on('seeked'); v.currentTime = D * p; await s; out.push(still(v, v.videoWidth, v.videoHeight, r1(D * p))); } } finally { URL.revokeObjectURL(url); }
    } else for (const f of L.filter((q) => /^image\/(png|jpeg|webp|gif)$/.test(q.type)).slice(0, 8)) { const b = await createImageBitmap(f); out.push(still(b, b.width, b.height)); }
    if (!out.length) throw new Error('none'); S.own(out, !!vid);
  } catch (e) { S.own([], false, vid ? 'تعذّرت قراءة هذا الفيديو هنا. ارفع صورًا من الإعلان بدلًا منه.' : 'تعذّرت قراءة هذا الملف. ارفع صورة PNG أو JPG.'); }
}

/* ---------- drawing ---------- */
const reduced = () => document.documentElement.getAttribute('data-motion') === 'reduced' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = (key, style, q, cls = '') => { pic.set(key, q); return h('canvas', { class: `ey-cv ${cls}`, 'data-ey': key, 'data-key': `ey-${key}`, style, 'aria-hidden': 'true' }); };
const picsOf = (d) => (S.E.id === 'own' ? d.frames : d.side === 'after' && d.nextPics.length ? d.nextPics : d.nowPics);
const at = (d) => { if (S.E.id === 'own') return clamp(d.at || 0, 0, Math.max(0, d.frames.length - 1)); if (d.hold === null || !d.times.length) return Math.max(0, picsOf(d).length - 1); let k = 0; d.times.forEach((t, i) => { if (Math.abs(t - d.hold) < Math.abs(d.times[k] - d.hold)) k = i; }); return k; };
function tick() {
  raf = 0; const box = document.querySelector('.ey'); if (!box) { play = null; return; } raf = requestAnimationFrame(tick); const d = S.desk(); box.classList.toggle('held', !ownsFocus());
  if (play) { const c = d.clips[play.side]; if (!c || play.side !== d.side || S.E.id === 'own') play = null; else if (ownsFocus()) { const t = now(); play.t += Math.min(0.2, (t - play.last) / 1000); play.last = t; } else play.last = now(); }
  document.querySelectorAll('.ey [data-ey]').forEach((c) => {
    const q = pic.get(c.getAttribute('data-ey')); if (!q) return; const k = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * k), hh = Math.round(c.clientHeight * k); if (!w || !hh) return; let p = q.p;
    if (q.live) { if (play) { const L = d.clips[play.side]; p = L.pics[Math.floor(play.t * L.fps) % L.pics.length]; const y = document.querySelector('.ey-head'); if (y) y.style.left = `${(play.t % (L.pics.length / L.fps)) / d.model.comp.dur * 100}%`; } else p = picsOf(d)[at(d)]; }
    if (!p) return; const sig = `${p.id}|${w}|${hh}|${q.box || ''}`; if (stamp.get(c) === sig) return; stamp.set(c, sig); if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
    const b = q.box ? [q.box[0] / 100 * p.w, q.box[1] / 100 * p.h, q.box[2] / 100 * p.w, q.box[3] / 100 * p.h] : [0, 0, p.w, p.h]; c.getContext('2d').drawImage(p.img, b[0], b[1], b[2], b[3], 0, 0, w, hh);
  });
}

/* ---------- pieces ---------- */
const btn = (key, text, go, cls = '', x = {}) => h('button', Object.assign({ class: `ey-b ${cls}`, 'data-key': key, onclick: go }, x), text);
const real = (d) => d.v.issues.map((x, i) => [x, i]).filter((q) => q[0].of === undefined), whole = (d, i) => d.v.issues[i].fix.concat(...d.v.issues.filter((q) => q.of === i).map((q) => q.fix));
const seen = (d) => (d.side === 'after' && d.next ? d.next : d.model), working = (d) => !['idle', 'done'].includes(d.phase);
function show(d, i) { play = null; d.sel = i; const x = d.v.issues[i]; if (S.E.id === 'own') { d.at = x.frame - 1; return; } d.side = x.mine && d.nextPics.length ? 'after' : 'before'; d.hold = x.t; }
function tabs(app) { const E = S.E; return h('div', { class: 'ey-tabs', role: 'tablist', 'aria-label': 'ما ينظر إليه المخرج' }, [['comp', 'الكومب المفتوح'], ['own', 'صور أو فيديو']].map(([id, t]) => h('button', { class: id === E.id ? 'on' : '', role: 'tab', 'aria-selected': String(id === E.id), 'data-key': `ey-tab-${id}`, onclick: () => { play = null; E.id = id; app.render(); } }, working(E.desks[id]) ? h('i', { class: 'ey-dot' }) : icon(id === 'own' ? 'upload' : 'layers', 'xs'), t))); }
/** Before the first picture: where things stand, drawn from the measurement and said to be only that. */
function sketch(d) { const c = d.model.comp, P = (v, a) => `${v / a * 100}%`; return h('div', { class: 'ey-sketch', 'aria-hidden': 'true' }, d.model.els.filter((e) => !e.bg && !e.off).slice().reverse().map((e) => h('i', { class: e.kind === 'text' ? 't' : '', style: { left: P(e.box[0], c.w), top: P(e.box[1], c.h), width: P(e.w, c.w), height: P(e.h, c.h) } })), h('span', {}, 'مخطط من القياس')); }
function stage(app, d) {
  const own = S.E.id === 'own', P = picsOf(d), p = P[at(d)], R = p ? p.w / p.h : d.model.comp.w / d.model.comp.h, H = R < 1.3 ? 262 : 226, x = own && d.v && d.sel >= 0 ? d.v.issues[d.sel] : null, used = [];
  const spot = (q) => { if (own) return q.box && q.frame - 1 === at(d) ? [q.box[0] + q.box[2] / 2, q.box[1] + q.box[3] / 2] : null; const e = M.get(seen(d), q.el); return e && !e.off ? [e.x / d.model.comp.w * 100, e.y / d.model.comp.h * 100] : null; };
  const pins = d.v && !play && (own || d.side === 'before') ? real(d).map(([q, i], n) => { const s = spot(q); if (!s) return null; let y = clamp(s[1], 7, 90); while (used.some((u) => Math.abs(u[0] - s[0]) < 9 && Math.abs(u[1] - y) < 14) && y < 104) y += 14; used.push([s[0], y]); return h('button', { class: `ey-pin ${d.sel === i ? 'on' : ''}`, 'data-key': `ey-pin-${i}`, style: { left: `${clamp(s[0], 5, 95)}%`, top: `${Math.min(y, 92)}%`, '--i': INK[i % 6] }, title: q.title, 'aria-label': `المشكلة ${n + 1}: ${q.title}`, onclick: () => { show(d, i); app.render(); } }, String(n + 1)); }) : null;
  return h('div', { class: 'ey-stage' }, h('div', { class: 'ey-fit', 'data-key': `ey-fit-${S.E.id}`, style: { aspectRatio: String(R), maxWidth: `${Math.round(H * R)}px` } }, p ? cv('stage', {}, { live: 1 }) : sketch(d), x && x.box && x.frame - 1 === at(d) ? h('i', { class: 'ey-ring', style: { left: `${x.box[0]}%`, top: `${x.box[1]}%`, width: `${x.box[2]}%`, height: `${x.box[3]}%`, '--i': INK[d.sel % 6] } }) : null, ['look', 'judge'].includes(d.phase) ? h('i', { class: 'ey-beam', 'data-key': 'ey-beam' }) : null, pins));
}
/** The pictures he looks at, in order; the play button asks After Effects for a short light clip of the side on screen. */
function film(app, d) {
  const own = S.E.id === 'own', P = picsOf(d), k = at(d); if (!P.length) return null;
  const strip = h('div', { class: `ey-film ${own ? 'own' : ''}`, dir: 'ltr', 'data-key': 'ey-film' }, P.map((p, i) => h('button', { class: !play && k === i ? 'on' : '', 'data-key': `ey-f-${i}`, title: own && !d.video ? `الصورة ${i + 1}` : `${r1(own ? p.t : d.times[i])} ث`, 'aria-label': `الصورة ${i + 1}`, onclick: () => { play = null; if (own) d.at = i; else d.hold = d.times[i]; app.render(); } }, cv(`f${i}`, { aspectRatio: `${p.w} / ${p.h}` }, { p }))), play ? h('b', { class: 'ey-head', 'data-key': 'ey-head' }) : null);
  if (own) return strip; const busy = working(d), has = !!d.clips[d.side];
  const go = async () => { if (play) { play = null; app.render(); return; } const side = d.side; if (!d.clips[side]) await S.clip(); if (d.clips[side] && d.side === side) { play = { side, t: 0, last: now() }; app.render(); } };
  return h('div', { class: 'ey-time' }, h('button', { class: 'ey-play', 'data-key': 'ey-play', disabled: busy && !play, 'aria-label': play ? 'إيقاف' : 'تشغيل', title: play ? 'إيقاف' : has ? 'تشغيل' : 'تشغيل: يُخرج After Effects مقطعًا خفيفًا أولًا', onclick: go }, d.phase === 'clip' ? h('i', { class: 'ey-dot' }) : icon(play ? 'pause' : 'play', 'sm')), strip, h('span', { class: 'ey-sec', dir: 'rtl' }, d.phase === 'clip' ? 'يُخرج After Effects المقطع…' : play ? `${r1(d.model.comp.dur)} ث` : `${r1(d.times[k])} من ${r1(d.model.comp.dur)} ث`));
}
const sides = (app, d) => (S.E.id === 'comp' && d.v && d.nextPics.length && d.nextPics !== d.nowPics ? h('div', { class: 'ey-sides', role: 'group', 'aria-label': 'قبل وبعد' }, [['before', 'قبل'], ['after', 'بعد']].map(([v, t]) => h('button', { class: d.side === v ? 'on' : '', 'aria-pressed': String(d.side === v), 'data-key': `ey-s-${v}`, onclick: () => { const was = !!play; d.side = v; d.hold = null; play = was && d.clips[v] ? { side: v, t: 0, last: now() } : null; app.render(); } }, t))) : null);
/** When each element comes in: the old time as a line, the new one as a bar. */
function bars(a, b, color) {
  const own = b.els.filter((e) => !e.bg && !e.off), moved = own.filter((e) => { const o = M.get(a, e.el); return Math.abs(o.m.at - e.m.at) > 0.02 || Math.abs(o.m.dur - e.m.dur) > 0.04; }), L = moved.concat(own.filter((e) => !moved.includes(e))).slice(0, 9), top = Math.max(1.2, ...L.map((e) => e.m.at + e.m.dur), ...L.map((e) => { const o = M.get(a, e.el); return o.m.at + o.m.dur; })), P = (v) => `${v / top * 100}%`;
  return h('div', { class: 'ey-bars', dir: 'ltr', style: { '--i': color } }, L.sort((p, q) => p.m.at - q.m.at).map((e) => { const o = M.get(a, e.el); return h('div', {}, h('span', { dir: 'auto', title: M.short(o) }, M.short(o)), h('div', {}, h('i', { class: 'was', style: { left: P(o.m.at), width: P(o.m.dur) } }), h('i', { style: { left: P(e.m.at), width: P(e.m.dur) } }))); }), h('p', { dir: 'rtl' }, h('i', { class: 'was' }), 'قبل', h('i', {}), 'بعد', h('em', { dir: 'ltr' }, `0 → ${r1(top)}s`)));
}
function proof(d, x, i, only) {
  if (TIMED.includes(x.kind)) return bars(d.model, only, INK[i % 6]); if (!d.nextPics.length || !d.next) return null;
  const full = [0, 0, d.model.comp.w, d.model.comp.h], a = M.get(d.model, x.el), b = M.get(d.next, x.el), Q = SEE.crops(a ? a.box : full, b ? b.box : full, d.model.comp), k = d.times.length - 1, box = { aspectRatio: String(Q.ratio) };
  return h('div', { class: 'ey-two' }, h('div', {}, cv(`a${i}`, box, { p: d.nowPics[k], box: Q.a }), h('span', {}, 'قبل')), h('div', {}, cv(`b${i}`, box, { p: d.nextPics[k], box: Q.b }), h('span', {}, 'بعد')));
}
function chips(d, x, only) {
  const timed = TIMED.includes(x.kind), L = M.diff(d.model, only).filter((q) => !(timed && /يدخل|مدة|شكل/.test(q.what))), by = {}; if (!L.length) return null; L.forEach((q) => { (by[q.el] = by[q.el] || []).push(q); });
  return h('ul', { class: 'ey-ch' }, Object.keys(by).map((el) => h('li', {}, h('b', { dir: 'auto' }, by[el][0].name), h('span', {}, by[el].map((q) => h('em', {}, q.what, q.y !== undefined ? [' ', h('u', { dir: 'auto' }, String(q.x)), ' ← ', h('u', { class: 'n', dir: 'auto' }, String(q.y))] : null))))));
}
function card(app, d, x, i, n) {
  const open = d.sel === i, own = S.E.id === 'own', only = open && !own && x.fix.length ? M.edit(d.model, whole(d, i), d.sizes) : null, f = own ? d.frames[x.frame - 1] : null;
  return h('section', { class: `ey-c ${open ? 'open' : ''} ${own || !x.fix.length || d.on[i] ? '' : 'off'}`, 'data-key': `ey-c-${i}`, style: { '--i': INK[i % 6] } }, h('div', { class: 'ey-ct' }, h('button', { class: 'ey-o', 'data-key': `ey-o-${i}`, 'aria-expanded': String(open), onclick: () => { if (open) d.sel = -1; else show(d, i); app.render(); const c = document.querySelector('.ey-c.open'); if (c) c.scrollIntoView({ block: 'nearest' }); } }, h('i', {}, String(n)), h('span', {}, h('b', {}, x.title), h('em', {}, x.mine ? 'طلبك' : own ? `الصورة ${x.frame}` : T.KIND[x.kind]))),
    own || !x.fix.length ? null : h('button', { class: `ey-sw ${d.on[i] ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!d.on[i]), 'data-key': `ey-sw-${i}`, disabled: d.phase !== 'done', 'aria-label': `تنفيذ: ${x.title}`, title: d.on[i] ? 'يُنفَّذ' : 'لا يُنفَّذ', onclick: () => S.toggle(i) }, h('i', {}))),
  open ? h('div', { class: 'ey-cb' }, h('p', {}, x.why), own ? [x.box && f ? cv(`own-c${i}`, { aspectRatio: String(x.box[2] * f.w / (x.box[3] * f.h)), maxHeight: '150px', width: 'auto', maxWidth: '100%' }, { p: f, box: x.box }, 'solo') : null, x.do ? h('p', { class: 'ey-do' }, h('b', {}, 'الحل'), x.do) : null] : only ? [proof(d, x, i, only), chips(d, x, only)] : h('p', { class: 'ey-dim' }, 'هذه نصيحة. لا تسمح هذه اللايرز بتنفيذها من هنا.')) : null);
}
const STEP = (on, done, text, sub) => h('li', { class: done ? 'ok' : on ? 'now' : '' }, h('i', {}, done ? icon('check', 'xs') : null), h('span', {}, h('b', {}, text), sub ? h('em', {}, sub) : null));
const usd = (v) => `${v < 0.01 ? 'أقل من 0.01' : v.toFixed(2)}$`, keyed = (app) => { const k = app.state.get().keyStatus; return !k || k.stored !== false; };
const picker = (app, text, cls) => h('label', { class: `ey-b ${cls}`, 'data-key': 'ey-pick', 'data-fresh': '1' }, h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,video/mp4,video/webm', multiple: true, 'data-key': 'ey-file', class: 'ey-file', onchange: (e) => load(app, e.target.files) }), text);

/* ---------- screens ---------- */
const goals = (app) => h('div', { class: 'ey-goal' }, h('span', {}, 'هدف الإعلان'), h('div', { role: 'group', 'aria-label': 'هدف الإعلان' }, Object.keys(T.GOAL).map((g) => h('button', { class: S.E.goal === g ? 'on' : '', 'aria-pressed': String(S.E.goal === g), 'data-key': `ey-g-${g}`, onclick: () => { S.E.goal = g; app.render(); } }, T.GOAL[g][0]))));
function idle(app, d) {
  if (S.E.id === 'own') return h('div', { class: 'ey-mid', 'data-key': 'ey-idle-own' }, goals(app), h('p', { class: 'ey-dim' }, 'الصور وحدها بلا لايرز، لذلك يحكم المخرج ويقترح، ولا ينفّذ. تُرسل الصور إلى Claude عند ضغط الزر فقط.'));
  const g = S.found(d, d.model), a = d.applied; return h('div', { class: 'ey-mid', 'data-key': 'ey-idle' }, a ? h('div', { class: 'ey-okline' }, icon('check', 'sm'), h('span', {}, `طُبّق ${count(a.n, 'تعديل واحد', 'تعديلان', 'تعديلات', 'تعديلًا')} على الكومب.${a.sure ? '' : ' راجع النتيجة بعينك: القياس بعد التطبيق وجد فرقًا.'}`), btn('ey-undo', 'تراجع', () => S.undo())) : null, a && a.left.length ? h('p', { class: 'ey-left' }, `لم يُنفَّذ: ${a.left.map((l) => `${l.name} (${l.why})`).join('، ')}`) : null,
    d.model.note === 'inside' ? h('p', { class: 'ey-dim' }, 'كل شيء هنا داخل بري-كومب واحد. افتح البري-كومب نفسه ثم اطلب رأيه، حتى يستطيع التنفيذ على اللايرز.') : goals(app), h('h3', {}, 'ما يقوله القياس وحده', h('em', {}, 'مجاني، بلا Claude')), g.length ? h('ul', { class: 'ey-g' }, g.map((x) => h('li', {}, x.text))) : h('p', { class: 'ey-dim' }, 'الأرقام كلها سليمة. لكن القياس لا يعرف إن كان التصميم جميلًا أو مقنعًا.'), d.model.skipped ? h('p', { class: 'ey-dim' }, `يقرأ المخرج أول ${M.LIMITS.els} عنصرًا فقط، وترك ${d.model.skipped}.`) : null);
}
function busy(d) { const s = d.phase === 'look' ? 0 : 1; return h('div', { class: 'ey-mid', 'data-key': 'ey-busy' }, h('ol', { class: 'ey-steps', 'aria-live': 'polite' }, S.E.id === 'own' ? null : STEP(s === 0, s > 0, 'يأخذ صور الكومب', s === 0 ? 'يُخرج After Effects ثماني صور، ولا يتغير شيء في الكومب' : ''), STEP(s === 1, false, 'يحكم على التصميم والحركة', s === 1 ? 'قد يستغرق حتى دقيقتين' : ''), S.E.id === 'own' ? null : STEP(false, false, 'يجرّب الحل على نسخة مؤقتة ثم ينظر إلى نتيجته'))); }
function answer(app, d) {
  const v = d.v, own = S.E.id === 'own', L = real(d), left = own || d.phase !== 'done' ? [] : S.left(d), now1 = { second: 'يجرّب الحل على نسخة مؤقتة وينظر إلى نتيجته قبل أن يسلّمها', more: `ينفّذ: ${d.said}`, again: 'يحدّث صور «بعد»', apply: 'يطبّق التعديلات على الكومب' }[d.phase];
  return h('div', { class: 'ey-mid', 'data-key': 'ey-ans' }, v.verdict ? h('h2', {}, v.verdict) : null, L.length ? h('div', { class: 'ey-list' }, L.map(([x, i], n) => card(app, d, x, i, n + 1))) : h('div', { class: 'ey-okline' }, icon('check', 'sm'), h('span', {}, 'لا يرى المخرج مشكلة تستحق التعديل.')), v.good ? h('p', { class: 'ey-good' }, h('b', {}, 'يبقى كما هو: '), v.good) : null, now1 ? h('p', { class: 'ey-now', role: 'status' }, h('i', { class: 'ey-dot' }), now1) : null, d.reply ? h('p', { class: 'ey-reply' }, d.reply) : null,
    own || !L.length ? null : h('div', { class: 'ey-again' }, v.again ? (v.again.fail ? h('p', {}, 'لم تكتمل النظرة الثانية. راجع النتيجة بعينك.') : [h('b', {}, 'النظرة الثانية', h('em', {}, v.again.n ? `صحّح ${count(v.again.n, 'شيئًا واحدًا', 'شيئين', 'أشياء', 'شيئًا')} في نتيجته` : 'لم يغيّر شيئًا')), h('p', {}, v.again.say)]) : null, d.phase === 'done' && S.stale(d) ? h('p', { class: 'ey-stale' }, h('span', {}, 'صور «بعد» لا تطابق اختيارك الآن.'), btn('ey-fresh', 'حدّثها', () => { play = null; S.refresh(); }, 'sm')) : null, left.length ? h('p', { class: 'ey-left' }, `ما زال القياس يجد: ${left.map((x) => x.text).slice(0, 2).join('، ')}`) : null, d.left.length ? h('p', { class: 'ey-left' }, `لا يمكن تنفيذه هنا: ${d.left.map((l) => `${l.name} (${l.why})`).join('، ')}`) : null),
    d.calls ? h('p', { class: 'ey-cost' }, `تكلفة هذه المراجعة على مفتاحك: ${usd(d.usd)}`) : null);
}
function foot(app, d) {
  const own = S.E.id === 'own', note = S.E.away ? h('p', { class: 'ey-note', role: 'status' }, 'الرد وصل. اضغط داخل اللوحة ليكمل، حتى لا يقاطع عملك في After Effects.') : d.note ? h('p', { class: 'ey-note', role: 'status' }, d.note) : null, stop = () => { play = null; S.stop(); }, F = (...x) => h('div', { class: 'ey-foot', 'data-key': 'ey-foot' }, note, ...x);
  if (d.phase === 'look' || d.phase === 'judge') return F(btn('ey-stop', 'إيقاف', stop, 'wide')); if (own && !d.frames.length) return F(picker(app, 'اختر صورًا أو فيديو', 'go wide'));
  const key = btn('ey-key', 'أضف مفتاح Claude', () => { app.closeCopilot(); app.go('settings'); }, 'go wide');
  if (!d.v) { const m = d.model, can = own || (m && !m.note), wait = working(d); return F(!keyed(app) ? key : own || m ? btn('ey-go', wait ? 'لحظة…' : d.applied ? 'انظر مرة أخرى' : own ? 'احكم على إعلاني' : 'اطلب رأي المخرج', () => { play = null; S.direct(); }, 'go wide', { disabled: !can || wait }) : btn('ey-read', wait ? 'يقرأ الكومب…' : 'اقرأ الكومب المفتوح', () => S.read(), 'go wide', { disabled: wait }), h('div', { class: 'ey-sub' }, own ? picker(app, 'ملفات أخرى', 'txt') : h('span', {}, !keyed(app) ? 'القياس يعمل من دون مفتاح' : `حوالي 0.20$ على مفتاحك، ولا يتغير شيء قبل موافقتك`))); }
  if (own) return F(h('div', { class: 'ey-row' }, btn('ey-go', 'احكم مرة أخرى', () => S.direct(), 'go'), picker(app, 'ملفات أخرى', '')));
  const n = real(d).filter((q) => d.on[q[1]] && q[0].fix.length).length, wait = d.phase !== 'done', i = h('input', { class: 'ey-in', dir: 'auto', 'data-fk': 'ey-in', value: S.E.text, maxlength: '400', placeholder: 'اطلب تعديلًا من المخرج', 'aria-label': 'اطلب تعديلًا من المخرج', disabled: wait });
  i.addEventListener('input', () => { S.E.text = i.value; }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); S.more(); } });
  return F(h('div', { class: 'ey-ask' }, i, h('button', { class: 'ey-send', 'data-key': 'ey-send', 'aria-label': 'إرسال', title: 'إرسال', disabled: wait, onclick: () => S.more() }, icon('send', 'sm'))), h('div', { class: 'ey-row' }, btn('ey-apply', d.phase === 'apply' ? 'يطبّق…' : n ? `طبّق ${count(n, 'تعديلًا واحدًا', 'تعديلين', 'تعديلات', 'تعديلًا')}` : 'لا شيء للتطبيق', () => { play = null; S.apply(); }, 'go', { disabled: wait || !n, title: 'خطوة واحدة على الكومب، وتراجع واحد يعيدها' }), wait ? (d.phase === 'apply' ? null : btn('ey-stop', 'إيقاف', stop)) : btn('ey-x', 'تجاهل', () => { play = null; S.drop(); })));
}
function sheet(app) {
  session(app); if (!raf) raf = requestAnimationFrame(tick); const d = S.desk(), own = S.E.id === 'own', bare = own ? !d.frames.length : !d.model || !d.model.els.length; pic.clear();
  return h('div', { class: `ey ${reduced() ? 'calm' : ''}`, role: 'dialog', 'aria-label': 'المخرج', 'data-key': 'ey', dir: 'rtl' }, h('div', { class: 'ey-h' }, h('b', {}, 'المخرج'), h('span', { dir: 'auto' }, own || !d.model ? '' : d.model.comp.name), h('button', { class: 'icon-btn', 'data-key': 'ey-again-read', title: 'اقرأ الكومب المفتوح من جديد', 'aria-label': 'اقرأ الكومب المفتوح من جديد', disabled: own || working(d), onclick: () => { play = null; S.read(); } }, icon('refresh', 'sm')), h('button', { class: 'icon-btn', 'data-key': 'ey-close', title: 'إغلاق (Esc)', 'aria-label': 'إغلاق', onclick: () => app.closeCopilot() }, icon('x', 'sm'))), tabs(app),
    bare ? h('div', { class: 'ey-empty', 'data-key': 'ey-empty' }, h('b', {}, own ? 'إعلان من خارج After Effects' : d.phase === 'read' ? 'يقرأ الكومب…' : 'لا يوجد ما ينظر إليه بعد'), h('p', {}, own ? 'حتى 8 صور من الإعلان، أو فيديو واحد يأخذ منه 8 لقطات.' : 'افتح كومب الإعلان في After Effects ثم اقرأه.')) : [stage(app, d), h('div', { class: 'ey-bar', 'data-key': 'ey-bar' }, film(app, d), sides(app, d))], d.v ? answer(app, d) : ['look', 'judge'].includes(d.phase) ? busy(d) : bare && !own ? h('div', { class: 'ey-mid', 'data-key': 'ey-none' }) : idle(app, d), foot(app, d));
}
/** Opened by the person's own click: one read of the comp, free. An answer that is on screen stays. */
function open(app) { session(app); app.state.set((s) => ({ copilot: Object.assign({}, s.copilot, { open: true, director: true }) })); const d = S.E.desks.comp; if (d.phase === 'idle' && !d.applied) S.read(); if (app.loadKeyStatus) app.loadKeyStatus(); }
module.exports = { sheet, open, session, load, pictures, stateOf: () => S };
