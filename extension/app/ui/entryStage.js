'use strict';
/**
 * Entry's stage and feel (v1.35, docs/features/ENTRY_COMPOSER.md — the owner approved it from live previews): one clock,
 * two drawings. The stage plays the tool's own keys (entryModel.itemAt = animatePlan) on the page's settings, on a choice
 * being tried under the mouse, or on what the hand is pulling; the feel is the same keys as one big curve with two handles.
 *
 *   try     rest the mouse on a choice (120 ms): the stage plays it and names it; leaving puts yours back at rest;
 *           choosing keeps the loop running — never a jump
 *   pull    drag a layer from where it should come from: the move, its side and its number follow the hand
 *   feel    drag a handle: your own influences; landing on a named feel takes its name
 *
 * It draws only while something plays (idle = no frames), only while this panel has the focus, and Reduced motion holds
 * the finished pose. Never a host call.
 */
const W = require('./widgets');
const M = require('./entryModel');
const PLAN = require('../../features/quick/animatePlan');
const { EASES } = require('../../features/zoom/math');
const { ownsFocus } = require('./dom');

const TRY_AFTER = 120, KEPT_FOR = 1300, FRAME = 15;
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const root = () => document.documentElement;
const reduced = () => root().getAttribute('data-motion') === 'reduced' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const by = (key) => document.querySelector(`[data-key="${key}"]`);

let CUR = null; // what the page holds: { app, st, n, N, comp, text, names, sig }
let TRY = null; // { patch, name } under the mouse
let LIVE = null; // the patch under the hand
let KEPT = ''; // the name just chosen
let CV = null, T0 = 0, over = false, keep = false, raf = 0, last = 0, G = null, tryT = 0, keptT = 0;

const shown = () => Object.assign({}, CUR.st, TRY ? TRY.patch : null, LIVE);
const nameOf = (st) => { const m = M.moveOf(st); return m.id === 'slide' ? `From ${(M.EDGES.find(([q]) => q === st.side) || M.EDGES[0])[1]}` : m.label; };
const badge = () => (LIVE ? ['', '', ''] : TRY ? ['trying', 'Preview', TRY.name] : KEPT ? ['kept', '✓', KEPT] : ['', '', '']);

/* ---------- the clock ---------- */
function kick() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick); }
function replay() { T0 = now(); kick(); }
function tick(t) {
  raf = 0;
  if (!CV || !CV.isConnected || !CUR) return;
  if (t - last < FRAME) { kick(); return; }
  last = t;
  const st = shown(), loop = (M.span(st, CUR.N) + 0.6) * 1000;
  const run = !LIVE && !reduced() && ownsFocus() && (over || !!TRY || t - T0 < loop);
  draw(run ? Math.max(0, t - T0) / 1000 : null, st);
  if (run) kick();
}

/* ---------- trying and keeping ---------- */
/** The stage says which one it plays: a choice being tried, one just kept, or (nothing) yours. */
function mark() {
  const el = by('en-stage'); if (!el || !CUR) return;
  const [cls, a, b] = badge(), q = by('en-badge'), st = shown();
  el.classList.toggle('trying', cls === 'trying'); el.classList.toggle('kept', cls === 'kept');
  if (q && cls) { q.children[0].textContent = a; q.children[1].textContent = b; } // empty: it fades with its words
  const nm = by('en-name'), tm = by('en-time');
  if (nm) nm.textContent = nameOf(st); if (tm) tm.textContent = timeOf(st, CUR.N);
}
const timeOf = (st, N) => `${(M.LIVES.find(([id]) => id === st.life) || M.LIVES[0])[1]} · ${M.span(st, N).toFixed(2)} s`;
/** The handlers that make a choice try itself on the stage. patch() is read when it starts. */
function tryOn(name, patch) {
  return {
    onpointerenter: (e) => { if (e && e.pointerType === 'touch') return; clearTimeout(tryT); tryT = setTimeout(() => { TRY = { patch: patch(), name }; mark(); replay(); }, TRY_AFTER); },
    onpointerleave: () => { clearTimeout(tryT); if (TRY) { TRY = null; T0 = -1e9; mark(); kick(); } }
  };
}
/** A choice was made: `name` is said on the stage; one that was playing goes on without starting again. */
function choose(app, patch, name) {
  clearTimeout(tryT);
  if (TRY && TRY.name === name) keep = true;
  TRY = null;
  if (name) { KEPT = name; clearTimeout(keptT); keptT = setTimeout(() => { KEPT = ''; mark(); }, KEPT_FOR); }
  roll.from();
  M.setSt(app, patch); mark();
}

/* ---------- the numbers count to their new place ---------- */
const roll = {
  was: null, stop: null,
  boxes: () => [...document.querySelectorAll('[data-key="en-deck"] .ky')],
  from() { if (roll.stop) roll.stop(); roll.was = roll.boxes().map((b) => [b.getAttribute('data-key'), parseFloat(b.style.getPropertyValue('--p')) || 0, Number(b.querySelector('input').value)]); },
  play() {
    const was = roll.was; roll.was = null;
    if (!was || reduced() || typeof requestAnimationFrame !== 'function') return;
    const go = roll.boxes().map((b) => {
      const o = was.find((q) => q[0] === b.getAttribute('data-key')), i = b.querySelector('input'), to = Number(i.value), p = parseFloat(b.style.getPropertyValue('--p')) || 0;
      return o && (o[2] !== to || Math.abs(o[1] - p) > 0.05) ? { b, i, a: o[2], to, p0: o[1], p, dec: (String(to).split('.')[1] || '').length } : null;
    }).filter(Boolean);
    if (!go.length) return;
    let id = 0; const t0 = now();
    const put = (g, k) => { g.i.value = k < 1 ? (g.a + (g.to - g.a) * k).toFixed(g.dec) : String(g.to); g.b.style.setProperty('--p', `${Math.round((g.p0 + (g.p - g.p0) * k) * 10) / 10}%`); };
    // a press or a key ends it at the real numbers first: a drag never starts from a number still counting
    const stop = () => { cancelAnimationFrame(id); window.removeEventListener('pointerdown', stop, true); window.removeEventListener('keydown', stop, true); roll.stop = null; go.forEach((g) => { if (g.i.isConnected) put(g, 1); g.b.classList.remove('chg'); }); };
    const step = () => { const u = Math.min(1, (now() - t0) / 420); if (u >= 1) { stop(); return; } go.forEach((g) => { if (g.i.isConnected && document.activeElement !== g.i) put(g, 1 - Math.pow(1 - u, 3)); }); id = requestAnimationFrame(step); };
    window.addEventListener('pointerdown', stop, true); window.addEventListener('keydown', stop, true);
    roll.stop = stop; go.forEach((g) => g.b.classList.add('chg')); step();
  }
};

/* ---------- colours: the tokens, read once per theme and accent ---------- */
let CSS = { k: '', v: null };
const hex = (s) => { const m = /^#([0-9a-f]{6})$/i.exec(String(s).trim()); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : [128, 82, 255]; };
const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
function colours() {
  const k = [root().getAttribute('data-theme'), root().getAttribute('data-accent')].join('|');
  if (CSS.k === k && CSS.v && CSS.v.cv === CV) return CSS.v;
  const cs = getComputedStyle(CV), g = (n, fb) => (cs.getPropertyValue(n) || '').trim() || fb, acc = hex(g('--accent', '#8052ff'));
  CSS = { k, v: { cv: CV, light: root().getAttribute('data-theme') === 'light', acc, a: mix(acc, [255, 255, 255], 0.24), b: mix(acc, [0, 0, 0], 0.12), accent: mix(acc, acc, 0), hover: g('--accent-hover', '#9069ff'), ink1: g('--accent-ink', '#fff'),
    c: g('--st-c', '#3a3a45'), d: g('--st-d', '#27272f'), ink2: g('--st-ink', '#c9c9d2'), edge: g('--st-edge', 'rgba(255,255,255,.12)'), line: g('--st-line', 'rgba(255,255,255,.72)'), gap: g('--st-gap', '#0b0b0d'), pill: g('--st-pill', '#fff'), pillInk: g('--st-pill-ink', '#111'),
    text: g('--text', '#fff'), text2: g('--text-2', '#b0b0b0'), text3: g('--text-3', '#999'), rule: g('--line-strong', '#444'), font: cs.fontFamily || 'sans-serif', display: g('--display', 'sans-serif') } };
  return CSS.v;
}
const rgba = (c, a) => `rgba(${c.join(',')},${a})`;
const round = (c, x, y, w, hh, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const key = (c, x, y, s) => { c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s, y); c.lineTo(x, y + s); c.lineTo(x - s, y); c.closePath(); };
const REST = { dx: 0, dy: 0, o: 100, s: 1, r: 0, b: 0 };

/* ---------- the stage ---------- */
/** time: seconds since it started, or null = the still pose (everything in place; an exit's start). */
function draw(time, st) {
  const { c, W: Wd, H: Hd } = W.prep(CV), { N, comp, names, text } = CUR, col = colours();
  const rs = M.runs(st, N), boxes = M.layoutItems(N, comp), rank = PLAN.rankOf(N, N > 1 ? st.order : 'selection', boxes, st.seed), starts = rs.map((r) => PLAN.startOffsets(rank, r.args));
  const total = M.span(st, N), rest = TRY ? 1.7 : 0.9, loop = total + rest;
  const t = time === null ? (st.life === 'out' ? 0 : total) : time % loop, still = time === null && st.life === 'both';
  const fadeEnd = time === null ? 1 : Math.min(1, (loop - t) / 0.3); // the loop's end is a breath, not a cut
  const k = Math.min(Wd / comp.width, Hd / comp.height), fx = (Wd - comp.width * k) / 2, fy = (Hd - comp.height * k) / 2;
  const poseAt = (r, i, tt) => M.itemAt(rs[r].args, boxes[i], comp, tt);
  const card = (i, p, alpha, ghost) => {
    const b = boxes[i], w = (b[2] - b[0]) * k, hh = (b[3] - b[1]) * k, first = rank[i] === 0, r = Math.min(12, hh * 0.3);
    c.save(); c.globalAlpha = Math.max(0, Math.min(1, (p.o / 100) * alpha));
    if (p.b > 0.2) c.filter = `blur(${(p.b * k).toFixed(1)}px)`;
    c.translate(fx + ((b[0] + b[2]) / 2 + p.dx) * k, fy + ((b[1] + b[3]) / 2 + p.dy) * k); c.rotate((p.r * Math.PI) / 180); c.scale(p.s, p.s);
    if (text) { c.fillStyle = first ? col.a : col.ink2; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.max(9, hh * 0.6)}px ${col.display}`; c.fillText(text, 0, 0, w); c.restore(); return; }
    const g = c.createLinearGradient(0, -hh / 2, 0, hh / 2); g.addColorStop(0, first ? col.a : col.c); g.addColorStop(1, first ? col.b : col.d);
    if (!ghost) { c.shadowColor = first ? rgba(col.acc, 0.9) : 'rgba(0,0,0,.5)'; c.shadowBlur = first ? 26 : 12; c.shadowOffsetY = first ? 0 : 4; }
    round(c, -w / 2, -hh / 2, w, hh, r); c.fillStyle = g; c.fill(); c.shadowColor = 'transparent';
    round(c, -w / 2 + 0.5, -hh / 2 + 0.5, w - 1, hh - 1, r); c.strokeStyle = first ? 'rgba(255,255,255,.22)' : col.edge; c.lineWidth = 1; c.stroke();
    if (!ghost) {
      c.font = `600 ${Math.max(8, Math.min(12, hh * 0.36))}px ${col.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = first ? col.ink1 : col.ink2;
      let s = names[i]; const wide = (q) => (c.measureText(q) || {}).width > w - 12;
      if (wide(s)) { while (s.length > 1 && wide(`${s}…`)) s = s.slice(0, -1); s = `${s.trim()}…`; }
      c.fillText(s, 0, 0.5);
    }
    c.restore();
  };
  c.save(); c.beginPath(); c.rect(fx, fy, comp.width * k, comp.height * k); c.clip();
  // where it comes from: the first layer's start, its path and a keyframe — the thing you pull
  const i0 = Math.max(0, rank.indexOf(0)), b0 = boxes[i0], far = poseAt(0, i0, st.life === 'out' ? 1e6 : 0), cx = fx + ((b0[0] + b0[2]) / 2) * k, cy = fy + ((b0[1] + b0[3]) / 2) * k, w0 = (b0[2] - b0[0]) * k, h0 = (b0[3] - b0[1]) * k;
  G = { k, fx, fy, cx, cy, w0, h0, W: comp.width * k, H: comp.height * k };
  const mv = M.moveOf(st).id, moves = mv === 'slide' || mv === 'rise', turnR = Math.max(8, Math.min(w0 / 2 + 12, G.H / 2 - 14)), turn = (far.r * Math.PI) / 180, strong = over || !!LIVE;
  let hx = cx, hy = cy;
  if (moves) { hx = Math.max(fx + 12, Math.min(fx + G.W - 12, cx + far.dx * k)); hy = Math.max(fy + 12, Math.min(fy + G.H - 12, cy + far.dy * k)); }
  else if (mv === 'pop' || mv === 'zoom') { hx = cx + (w0 / 2) * far.s; hy = cy + (h0 / 2) * far.s; }
  else if (mv === 'spin') { hx = cx + Math.cos(turn) * turnR; hy = cy + Math.sin(turn) * turnR; }
  for (let i = N - 1; i >= 0; i--) {
    let p = null, trail = null;
    for (let r = still ? 0 : rs.length - 1; r >= 0; r--) if (r === 0 || t >= starts[r][i]) { const tt = still ? 1e6 : t - starts[r][i]; p = poseAt(r, i, tt); if (i === i0 && time !== null && tt > 0 && tt < rs[r].args.duration * 1.15) trail = (q) => poseAt(r, i, Math.max(0, tt - q * 0.022)); break; }
    if (LIVE && i === i0) p = poseAt(0, i, st.life === 'out' ? 0 : 1e6);
    if (trail) for (let q = 5; q > 0; q--) card(i, trail(q), 0.07 * (6 - q), true);
    if (!LIVE && time !== null && !text) card(i, REST, 0.13, true); // its place stays on the stage while it moves: nothing flashes
    card(i, p, LIVE && i !== i0 ? 0.35 : st.life === 'in' ? fadeEnd : 1);
  }
  if (mv !== 'fade' && (strong || Math.abs(far.s) > 0.3)) {
    c.globalAlpha = strong ? 1 : 0.45; c.strokeStyle = col.line; c.lineWidth = 1.2; c.setLineDash([3, 4]);
    c.beginPath();
    if (mv === 'spin') { const full = Math.abs(far.r) >= 360; c.arc(cx, cy, turnR, full ? 0 : Math.min(0, turn), full ? Math.PI * 2 : Math.max(0, turn)); }
    else if (moves) { c.moveTo(cx, cy); c.lineTo(hx, hy); }
    c.stroke();
    c.save(); c.translate(cx + (moves ? far.dx * k : 0), cy + (moves ? far.dy * k : 0)); if (mv === 'spin') c.rotate(turn);
    const fs = Math.max(0.02, far.s); c.scale(fs, fs); c.lineWidth = 1.2 / Math.max(0.05, fs); round(c, -w0 / 2, -h0 / 2, w0, h0, Math.min(12, h0 * 0.3)); c.stroke(); c.restore();
    c.setLineDash([]); c.globalAlpha = strong ? 1 : 0.75; key(c, hx, hy, 6.5); c.fillStyle = col.gap; c.fill(); key(c, hx, hy, 5); c.fillStyle = col.line; c.fill();
  }
  c.restore();
  graph(st, rs[0].args, time === null ? null : t - starts[0][i0]);
  if (LIVE && !LIVE.cust) {
    const say = said(st); c.font = `600 12px ${col.font}`; const w = ((c.measureText(say) || {}).width || 0) + 20;
    round(c, 10, Hd - 34, w, 24, 12); c.fillStyle = col.pill; c.fill(); c.fillStyle = col.pillInk; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(say, 20, Hd - 21.5);
  }
}
function said(st) {
  const m = M.moveOf(st), a = M.amountOf(st, m);
  if (m.id === 'slide') return `${nameOf(st)} · ${a ? `${a} px` : 'off-screen'}`;
  if (m.id === 'rise') return `Rise · ${a} px`;
  if (m.id === 'spin') return `Spin · ${a}°`;
  return m.id === 'fade' ? 'Fade' : `${m.label} from ${a}%`;
}

/** Pull a layer from where it should come from: the move, the side and the amount follow the hand. A click plays it. */
function grab(app, e) {
  if (e.button || !G || !CUR) return;
  const g = G, box = CV.getBoundingClientRect(), st = CUR.st, mv = M.moveOf(st).id, rad = (m) => Math.atan2(m.clientY - box.top - g.cy, m.clientX - box.left - g.cx);
  let ang = 0, prev = rad(e); const start = M.amountOf(st, M.MOVES.find((q) => q.id === 'spin'));
  const am = (id, v) => Object.assign({}, st.amounts, { [id]: v });
  const patchOf = (m) => {
    const x = m.clientX - box.left, y = m.clientY - box.top, dx = (x - g.cx) / g.k, dy = (y - g.cy) / g.k;
    if (mv === 'spin') { const n = rad(m); let d = n - prev; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; prev = n; ang -= (d * 180) / Math.PI; return { amounts: am('spin', Math.max(5, Math.min(1080, Math.round((start + ang) / 5) * 5))) }; }
    if (mv === 'pop' || mv === 'zoom') { const s = Math.max(Math.abs(x - g.cx) / (g.w0 / 2), Math.abs(y - g.cy) / (g.h0 / 2)) * 100, id = s > 100 ? 'zoom' : 'pop'; return { move: id, amounts: am(id, Math.round((id === 'zoom' ? Math.max(105, Math.min(400, s)) : Math.min(95, s)) / 5) * 5), over: id === 'pop' ? st.over : false }; }
    const ver = Math.abs(dy) > Math.abs(dx), d = Math.round(Math.abs(ver ? dy : dx) / 10) * 10, edge = x < g.fx + 10 || x > g.fx + g.W - 10 || y < g.fy + 10 || y > g.fy + g.H - 10, fade = mv === 'fade' ? true : st.fade;
    if (ver && dy > 0 && !edge && mv !== 'slide') return { move: 'rise', amounts: am('rise', Math.max(10, Math.min(1000, d))), fade };
    return { move: 'slide', side: ver ? (dy > 0 ? 'B' : 'T') : dx > 0 ? 'R' : 'L', amounts: am('slide', edge ? 0 : Math.max(10, Math.min(2000, d))), fade };
  };
  require('./scrub').track(e, { el: CV, both: true, v0: null, per: 1, factor: () => 1, value: (_v, m) => patchOf(m), marks: [CV], click: replay,
    live: (p) => { LIVE = p; kick(); if (p) follow(p); else app.render(); }, commit: (p) => { LIVE = null; if (p) M.setSt(app, p); replay(); } });
}
/** The page follows the hand before the release: the name, the lit move, and the move's number on its line. */
function follow(p) {
  const st = shown(), m = M.moveOf(st); mark();
  M.MOVES.forEach((x) => { const el = by(`ccx-mv-${x.id}`); if (el) el.setAttribute('aria-checked', String(x.id === m.id)); });
  const el = by('ccx-n-en-amt');
  if (!el || !m.amount || (p.move && p.move !== CUR.st.move)) return;
  const v = p.amounts[m.id], i = el.querySelector('input'); if (i) { i.value = String(v); i.style.width = 'auto'; i.size = Math.max(1, String(v).length); }
  el.style.setProperty('--p', require('./ccControls').placeOf(v, m.amount.min, m.amount.max, M.madeFor(CUR.st, CUR.n, CUR.comp).amount));
}

/* ---------- the feel: one clear curve ---------- */
/** What a feel does, in words. */
function words(e) {
  if (!e) return 'Same speed all the way';
  const a = e.out < 20 ? 'Fast start' : e.out < 45 ? 'Easy start' : 'Slow start', b = e.in > 92 ? 'very long landing' : e.in > 65 ? 'soft landing' : e.in > 40 ? 'gentle stop' : 'quick stop';
  return `${a}, ${b}`;
}
let GR = null, GC = { k: '', cv: null };
/** The tool's own keys as a curve: a dot for every frame, the two handles, and a light that runs with the first layer. */
function graph(st, args, tl) {
  const cv = by('en-graph'); if (!cv) return;
  const { c, W: Wd, H: Hd } = W.prep(cv), col = colours(), L = 16, R = Wd - 16, T = 34, B = Hd - 14, top = 1 + (args.overshoot ? 0.09 : 0);
  const X = (u) => L + u * (R - L), Y = (q) => B - (q / top) * (B - T);
  const keysOf = (a) => PLAN.animate(Object.assign({}, args, a, { kind: 'scale', away: 0, dir: 'in' }), { scale: [100, 100] }).keys, valOf = (k, u) => PLAN.valueAt(k, u * args.duration)[0] / 100;
  const keys = keysOf({}), e = PLAN.influenceOf(args.ease, args), seg = args.overshoot ? [0.72, 0.28] : [1, 1], trying = !!(TRY && TRY.patch.feel && !(LIVE && LIVE.cust));
  const a = [X(0), Y(0)], z = [X(1), Y(1)], ho = e ? [X((e.out / 100) * seg[0]), a[1]] : [X(0.33 * seg[0]), a[1]], hn = e ? [X(1 - (e.in / 100) * seg[1]), z[1]] : [X(1 - 0.33 * seg[1]), z[1]];
  GR = { L, R, seg, ho, hn };
  const light = () => { if (tl === null || tl < 0 || tl > args.duration) return; const u = tl / args.duration, x = X(u), y = Y(valOf(keys, u)); c.globalAlpha = 0.28; c.fillStyle = col.light ? col.accent : '#fff'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = col.light ? col.text : '#fff'; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); };
  const sig = [cv.width, cv.height, CSS.k, args.ease, args.overshoot, args.duration, e && e.out, e && e.in, trying, trying ? [CUR.st.feel, CUR.st.cust] : '', CUR.comp.frameRate].join();
  if (GC.k === sig && GC.cv) { c.drawImage(GC.cv, 0, 0, Wd, Hd); light(); return; } // the still part is drawn once
  const path = (k) => { c.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, y = Y(valOf(k, u)); if (i) c.lineTo(X(u), y); else c.moveTo(X(u), y); } };
  c.strokeStyle = col.rule; c.lineWidth = 1; c.globalAlpha = 0.55; c.beginPath(); [B, Y(1)].forEach((y) => { c.moveTo(L, Math.round(y) + 0.5); c.lineTo(R, Math.round(y) + 0.5); }); c.stroke();
  // yours stays behind, thin, while another one is being tried
  if (trying) { const own = M.ownFeel(CUR.st); c.globalAlpha = 0.6; c.strokeStyle = col.text3; c.setLineDash([3, 4]); path(keysOf({ ease: CUR.st.feel, easeOut: own[0], easeIn: own[1] })); c.stroke(); c.setLineDash([]); }
  c.globalAlpha = 1; path(keys); c.lineTo(R, B); c.lineTo(L, B); c.closePath();
  const g = c.createLinearGradient(0, T, 0, B); g.addColorStop(0, rgba(col.acc, col.light ? 0.26 : 0.36)); g.addColorStop(1, rgba(col.acc, 0)); c.fillStyle = g; c.fill();
  const lg = c.createLinearGradient(L, 0, R, 0); lg.addColorStop(0, col.accent); lg.addColorStop(1, col.hover);
  c.strokeStyle = lg; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = col.light ? 'transparent' : rgba(col.acc, 0.7); c.shadowBlur = 9; path(keys); c.stroke(); c.shadowBlur = 0; c.shadowColor = 'transparent';
  const fr = Math.round(args.duration * CUR.comp.frameRate);
  if (fr > 1 && fr <= 45) { c.fillStyle = col.light ? '#fff' : 'rgba(255,255,255,.9)'; for (let i = 1; i < fr; i++) { const u = i / fr; c.beginPath(); c.arc(X(u), Y(valOf(keys, u)), 1.3, 0, 7); c.fill(); } }
  if (!trying) {
    c.strokeStyle = col.text; c.globalAlpha = 0.75; c.lineWidth = 1.4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(ho[0], ho[1]); c.moveTo(z[0], z[1]); c.lineTo(hn[0], hn[1]); c.stroke(); c.globalAlpha = 1;
    [ho, hn].forEach((q) => { c.beginPath(); c.arc(q[0], q[1], 5, 0, 7); c.fillStyle = col.light ? '#fff' : '#17171c'; c.fill(); c.lineWidth = 2; c.strokeStyle = col.hover; c.stroke(); });
  }
  [a, z].forEach((q) => { key(c, q[0], q[1], 6); c.fillStyle = col.text; c.fill(); });
  c.font = `500 11px ${col.font}`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = col.text2; c.fillText(words(e), L - 4, 13); const room = R - L - c.measureText(words(e)).width;
  if (e && !(room < 70)) { c.textAlign = 'right'; c.fillStyle = col.text3; c.fillText(`${Math.round(e.out)}%  ·  ${Math.round(e.in)}%`, R + 4, 13); }
  const o = GC.cv || document.createElement('canvas'), oc = o.getContext('2d'); o.width = cv.width; o.height = cv.height;
  if (oc && cv.width) { oc.drawImage(cv, 0, 0); GC = { k: sig, cv: o }; }
  light();
}
/** The feel [out, in] sits on: a named one within 3 %, or yours. */
function feelAt(own) {
  const near = Object.keys(EASES).find((k) => Math.abs(EASES[k].out - own[0]) < 3 && Math.abs(EASES[k].in - own[1]) < 3);
  return near ? { feel: near } : { feel: 'custom', cust: own };
}
/** Pull a handle: your own feel. A click plays it. */
function pullFeel(app, ev) {
  const cv = by('en-graph'); if (ev.button || !GR || !cv || !CUR) return;
  const b = cv.getBoundingClientRect(), x0 = ev.clientX - b.left, e = M.feelOf(CUR.st) || { out: 33, in: 33 }, D = GR, base = [Math.round(e.out), Math.round(e.in)];
  const out = Math.abs(x0 - D.ho[0]) === Math.abs(x0 - D.hn[0]) ? ev.clientY - b.top > b.height / 2 : Math.abs(x0 - D.ho[0]) < Math.abs(x0 - D.hn[0]);
  const val = (m) => { const u = (m.clientX - b.left - D.L) / (D.R - D.L), q = Math.max(1, Math.min(100, Math.round((out ? u / D.seg[0] : (1 - u) / D.seg[1]) * 100))); return feelAt(out ? [q, base[1]] : [base[0], q]); };
  require('./scrub').track(ev, { el: cv, both: true, v0: null, per: 1, factor: () => 1, value: (_v, m) => val(m), marks: [cv], click: replay,
    live: (p) => { LIVE = p ? Object.assign({ cust: CUR.st.cust || base }, p) : null; kick(); if (!p) { app.render(); return; } M.FEELS.concat([['custom']]).forEach(([id]) => { const el = by(`ccx-feel-${id}`); if (el) el.setAttribute('aria-checked', String(id === p.feel)); }); },
    commit: (p) => { LIVE = null; if (p) M.setSt(app, p); replay(); } });
}

/** The page rendered: `next` is what it shows. A changed setting plays once; the same one goes on. */
function show(next) {
  const fresh = !CUR || CUR.sig !== next.sig; CUR = next;
  if (CV && !CV.isConnected) { TRY = null; over = false; clearTimeout(tryT); } // the page was left with a choice still under the mouse
  setTimeout(() => {
    CV = by('en-canvas'); if (!CV) return;
    if (fresh && !keep && !LIVE) replay(); else kick();
    keep = false; roll.play();
    if (typeof requestAnimationFrame !== 'function') draw(null, shown());
  }, 0);
}
const hover = { onpointerenter: () => { over = true; replay(); }, onpointerleave: () => { over = false; kick(); } };

module.exports = { show, tryOn, choose, grab, pullFeel, hover, badge, nameOf, timeOf, words, feelAt, playing: () => !!raf, geometry: () => ({ stage: G, graph: GR }) };
