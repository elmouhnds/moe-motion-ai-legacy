'use strict';
/**
 * MOE Quick's pictures, second round: "Your layer" (proposal, docs in README.md).
 *   the hero     the layer the person has selected: its kind (text, shape, footage), its first letters, its label colour
 *   the lens     the picture fills the whole middle of the wheel, not a small screen inside it
 *   the ring     time: it starts at the slice you point at and closes when the change is done
 * A preset from outside sends the layer along a path drawn from the preset's name; a tool from outside docks on the layer with its
 * two letters. The picture reads only what the panel already knows; it never calls After Effects.
 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, k) => a + (b - a) * k;
const go = (t, a = 0.12, b = 0.6) => ease(seg(t, a, b));
const hex = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(String(h).trim()) || [0, '888888']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const SET = { coral: '#ff6f59', gold: '#ffc24d', mint: '#35c795' };
/** Two letters for a name: "Deep Glow" DG · "Saber" SA */
const two = (s) => { const w = String(s).replace(/\.[a-z0-9]+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean); const l = w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || '?')].slice(0, 2).join(''); return l.toUpperCase(); };

/* ---------- the hero ---------- */
const LAYERS = [{ kind: 'text', name: 'Title', col: '#a566e0' }, { kind: 'shape', name: 'Card 1', col: '#ee8f35' }, { kind: 'photo', name: 'Photo', col: '#2fa7b5' }, { kind: 'shape', name: 'Card 3', col: '#dd4f69' }];
let now = LAYERS[1];
const hero = (h) => { if (h) now = h; return now; };
const AR = /[\u0600-\u06ff]/;
const letters = () => { if (AR.test(now.name)) return now.name.trim().split(/\s+/)[0]; const w = [...String(now.name).trim().split(/\s+/)[0]]; return w.length <= 5 ? w.join('') : w.slice(0, 2).join(''); };
const roomy = (c, w, px) => { c.font = `800 ${px}px "MOE Display", sans-serif`; return c.measureText(w).width; };
/** The layer itself, r = half its height. light / shade: its two sides, so that a turn and a flip are seen. */
function key(c, x, y, r, light, shade, a = 0) {
  c.save(); c.translate(x, y); c.rotate(a);
  if (r < 7.2) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); c.fillStyle = light; c.fill(); } // small = a keyframe, whatever the layer
  else if (now.kind === 'text') {
    const w = r < 9 ? [...letters()][0] : letters(), px = r * 1.75, q = Math.min(1, r * 3.1 / roomy(c, w, px)); c.scale(q, q); roomy(c, w, px); c.textAlign = 'center'; c.textBaseline = 'middle';
    const g = c.createLinearGradient(0, -r * 0.7, 0, r * 0.7); g.addColorStop(0.35, light); g.addColorStop(1, shade); c.fillStyle = g; c.fillText(w, 0, r * 0.08);
  } else if (now.kind === 'photo') {
    const w = r * 1.22, h = r * 0.92; rr(c, -w, -h, w * 2, h * 2, r * 0.2); c.fillStyle = light; c.fill(); const m = r * 0.14; rr(c, -w + m, -h + m, (w - m) * 2, (h - m) * 2, r * 0.1); c.clip();
    c.fillStyle = mix(shade, '#000000', 0.18); c.fillRect(-w, -h, w * 2, h * 2); c.fillStyle = light; c.beginPath(); c.arc(w * 0.42, -h * 0.35, r * 0.2, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-w, h); c.lineTo(-w * 0.35, -h * 0.25); c.lineTo(w * 0.15, h * 0.4); c.lineTo(w * 0.45, h * 0.1); c.lineTo(w, h); c.fill();
  } else {
    const q = r * 0.86; rr(c, -q, -q, q * 2, q * 2, q * 0.42); c.fillStyle = light; c.fill(); c.clip(); c.fillStyle = shade; c.beginPath(); c.moveTo(q, -q); c.lineTo(q, q); c.lineTo(-q, q); c.fill();
  }
  c.restore();
}
const white = (c, A, x, y, r) => key(c, x, y, r, '#ffffff', mix('#ffffff', A, 0.38));
const own = (c, A, x, y, r) => key(c, x, y, r, mix(A, '#ffffff', 0.22), mix(A, '#120a20', 0.2));
const ground = (c, A) => { const g = c.createLinearGradient(14, 0, 78, 60); g.addColorStop(0, mix(A, '#ffffff', 0.12)); g.addColorStop(1, mix(A, '#140a24', 0.42)); c.fillStyle = g; c.fillRect(0, 0, 92, 60); };
const HY = 28;
/** What the effects are shown on. The same names as in quickPictures.DRAW; the ground runs to the very edge of the lens. */
const DRAW = {
  ground,
  full(c, A) { ground(c, A); white(c, A, 46, HY, 15); },
  card(c, A) { if (now.kind === 'shape') { own(c, A, 46, HY, 21); white(c, A, 46, HY, 9); } else if (now.kind === 'photo') own(c, A, 46, HY, 20); else { rr(c, 18, 11, 56, 34, 7); c.fillStyle = A; c.save(); c.fill(); c.clip(); const g = c.createLinearGradient(18, 11, 74, 45); g.addColorStop(0, mix(A, '#ffffff', 0.16)); g.addColorStop(1, mix(A, '#140a24', 0.3)); c.fillStyle = g; c.fillRect(18, 11, 56, 34); white(c, A, 46, HY, 10); c.restore(); } },
  photo(c, A) { const g = c.createLinearGradient(20, 0, 72, 60); g.addColorStop(0, mix(A, '#140a24', 0.55)); g.addColorStop(1, mix(A, '#ffffff', 0.1)); c.fillStyle = g; c.fillRect(0, 0, 92, 60);
    c.fillStyle = SET.gold; c.beginPath(); c.arc(64, 12, 9, 0, 7); c.fill(); c.fillStyle = SET.mint; c.beginPath(); c.arc(70, 47, 14, 0, 7); c.fill(); c.fillStyle = SET.coral; c.beginPath(); c.arc(25, 43, 11, 0, 7); c.fill(); white(c, A, 46, HY, 13); },
  dull(c, A) { DRAW.photo(c, A); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(110,106,118,.62)'; c.fillRect(0, 0, 92, 60); c.restore(); },
  lines(c, A) { ground(c, A); c.strokeStyle = 'rgba(255,255,255,.72)'; c.lineWidth = 1; for (let x = 6; x < 92; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 60); c.stroke(); } for (let y = 4; y < 60; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(92, y); c.stroke(); } white(c, A, 46, HY, 11); },
  word(c, A, T, G, w) { const s = w || (now.kind === 'text' ? letters() : 'Aa'); const px = Math.min(36, 36 * 60 / roomy(c, s, 36)); roomy(c, s, px); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, 46, 31); },
  ball(c, A) { own(c, A, 46, HY, 16); },
  person(c, A) { white(c, A, 46, HY, 16); },
  green(c, A) { c.fillStyle = '#28b765'; c.fillRect(0, 0, 92, 60); white(c, A, 46, HY, 16); },
  matte(c) { key(c, 46, HY, 18, '#ffffff', '#ffffff'); }
};
/** The samples that are a whole picture: these fill the lens. */
const WHOLE = ['full', 'photo', 'dull', 'lines', 'green'];

/* ---------- the pen's colours: the layer's own, its light, white, one grey ---------- */
function pen(d) {
  const A = now.col, P = mix('#0e0c14', A, 0.13), n = Object.assign({}, d, { A, T: '#ffffff', G: mix(P, '#ffffff', 0.27), Y: mix(A, '#ffffff', 0.55), O: mix(A, '#ffffff', 0.55), B: P, P, accent: d.A, H: `${now.kind}|${now.name}` });
  const it = (x, y, r, a, f) => (f === A ? key(n.c, x, y, r, mix(A, '#ffffff', 0.22), mix(A, '#120a20', 0.2), a) : key(n.c, x, y, r, f, /^#f{6}$/i.test(f) ? mix(f, A, 0.38) : mix(f, P, 0.25), a));
  // the word a text preset moves: the layer's own first letters, one by one (Arabic stays joined: the word moves as one)
  n.glyphs = () => { const s = now.kind === 'text' ? letters() : 'Text', w = AR.test(s) ? [s] : [...s], px = Math.min(30, 30 * 68 / d.wide(s, 30)), W = w.map((x) => d.wide(x, px)), sum = W.reduce((a, b) => a + b, 0); let x = 46 - sum / 2; return { s, w, px, X: W.map((q) => { x += q; return x - q / 2; }) }; };
  // the layer's own outline, drawn on as far as k
  n.contour = (k, w, f) => { const c = n.c; c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = f; c.lineWidth = w; c.setLineDash([150 * k, 400]); if (now.kind === 'text') { const s = letters(), px = 26 * Math.min(1, 46 / roomy(c, s, 26)); roomy(c, s, px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(s, 46, HY + 1.2); } else { const a = now.kind === 'photo' ? 18.3 : 13, b = now.kind === 'photo' ? 13.8 : 13; rr(c, 46 - a, HY - b, a * 2, b * 2, 5); c.stroke(); } c.restore(); };
  // a layer's bar says its name
  n.box = (x, y, w, h, r, f) => { d.box(x, y, w, h, r, f); if (f !== A || h < 9 || h > 14 || w < 44) return; const c = n.c; c.save(); rr(c, x, y, w, h, 1); c.clip(); roomy(c, now.name, h * 0.62); c.fillStyle = 'rgba(255,255,255,.95)'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(now.name, x + 5, y + h / 2 + 0.4); c.restore(); };
  n.star = (x, y, r, a, f) => it(x, y, r * 0.88, a, f);
  n.dot = (x, y, r, f) => (r >= 5 && r <= 9 && now.kind !== 'text' ? it(x, y, r * 1.1, 0, f) : d.dot(x, y, r, f));
  return n;
}

/* ---------- the lens: 104 x 104 on the wheel ---------- */
const LOOP = 2500, S = 3;
/** play(demo, from): demo = { f, scene, wide }; from = the angle of the slice, 0 at the top. at(t) draws one moment. */
function lens(base) {
  const cv = base.el; cv.classList.add('lens'); cv.width = cv.height = 104 * S; let raw = null, d = null, who = null, demo = null, from = 0, id = 0, t0 = 0;
  const cover = new Map();
  const ready = () => { raw = raw || base.pen(); if (raw && who !== now) { who = now; d = pen(raw); } return raw; };
  const draw = (t) => {
    if (!ready()) return; const c = d.c, f = demo.f; d.scene = !!demo.scene;
    let whole = cover.get(f); if (whole === undefined) { d.used = new Set(); c.save(); try { f(d, 0.3); } catch (e) { /* drawn again below */ } c.restore(); whole = !!demo.fills || WHOLE.some((n) => d.used.has(n)); d.used = null; cover.set(f, whole); }
    c.setTransform(S, 0, 0, S, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, 104, 104); c.save(); c.beginPath(); c.arc(52, 52, 46, 0, 7); c.clip();
    const g = c.createRadialGradient(52, 34, 4, 52, 46, 52); g.addColorStop(0, mix(d.P, d.A, 0.26)); g.addColorStop(1, d.P); c.fillStyle = g; c.fillRect(0, 0, 104, 104);
    const z = whole ? 1.66 : 1.05; c.save(); c.translate(52, whole ? 52 : 45); c.scale(z, z); c.translate(-46, whole ? -30 : -29); f(d, t); c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
    const s = c.createLinearGradient(0, 70, 0, 98); s.addColorStop(0, 'rgba(8,7,12,0)'); s.addColorStop(0.55, 'rgba(8,7,12,.82)'); s.addColorStop(1, 'rgba(8,7,12,.94)'); c.fillStyle = s; c.fillRect(0, 70, 104, 34);
    const out = Math.max(seg(t, 0.95, 1), 1 - seg(t, 0, 0.03)); if (out > 0) { c.globalAlpha = out * 0.9; c.fillStyle = d.P; c.fillRect(0, 0, 104, 104); }
    c.restore();
    const k = go(t), a0 = from * PI / 180 - PI / 2, a1 = a0 + TAU * k; c.lineCap = 'round'; c.lineWidth = 3; c.strokeStyle = mix(d.P, '#ffffff', 0.14); c.beginPath(); c.arc(52, 52, 49.2, 0, 7); c.stroke();
    c.strokeStyle = d.accent; if (k > 0) { c.beginPath(); c.arc(52, 52, 49.2, a0, a1); c.stroke(); } c.fillStyle = '#ffffff'; if (k < 1) { c.beginPath(); c.arc(52 + 49.2 * Math.cos(a1), 52 + 49.2 * Math.sin(a1), 2.6, 0, 7); c.fill(); }
  };
  const tick = () => { if (!demo || !cv.isConnected) { id = 0; return; } draw(((performance.now() - t0) % LOOP) / LOOP); id = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(id); id = 0; };
  return { el: cv, stop, at(x, t, a = 0) { demo = x; from = a; draw(t); }, play(x, a = 0, hold = false) { stop(); demo = x; from = a; t0 = performance.now(); if (hold) { requestAnimationFrame(() => draw(0.8)); return; } tick(); if (!id) id = requestAnimationFrame(tick); } };
}

/* ---------- from outside ---------- */
const seedOf = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return (i) => { let x = Math.imul(h ^ (i * 0x9e3779b1), 0x85ebca6b) >>> 0; x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) >>> 0) % 1000) / 1000; }; };
/** A preset from outside: the layer rides a path with four keys. The path comes from the preset's name. */
const outPreset = (name) => {
  const r = seedOf(name), P = [0, 1, 2, 3].map((i) => [14 + i * 21.3, 8 + 34 * r(i + 1)]), m = P.map((p) => p[1]), lo = Math.min(...m), hi = Math.max(...m); P.forEach((p) => { p[1] = 10 + 28 * (hi - lo < 1 ? 0.5 : (p[1] - lo) / (hi - lo)); });
  const at = (q) => { const u = clamp(q) * 3, i = Math.min(2, Math.floor(u)), k = u - i; return [lerp(P[i][0], P[i + 1][0], k), lerp(P[i][1], P[i + 1][1], ease(k))]; };
  return (d, t) => { const k = go(t), L = Array.from({ length: 49 }, (_, i) => at(i / 48)), [x, y] = at(k); d.line(L, d.G, 1.4); const D = L.filter((_, i) => i / 48 <= k).concat([[x, y]]); if (k > 0) d.line(D, d.A, 2.4);
    P.forEach(([a, b], i) => { const on = k >= i / 3 - 0.001; d.dia(a, b, on ? '#ffffff' : d.G, on ? 4.6 : 3.2); }); [3, 2, 1].forEach((i) => { const [a, b] = at(k - i * 0.05), v = Math.sin(PI * k); if (v < 0.05) return; d.c.save(); d.c.globalAlpha = 0.16 * v; own(d.c, d.A, a, b, 11); d.c.restore(); }); own(d.c, d.A, x, y, 11); };
};
/** A tool from outside: a badge with its two letters docks on the layer, and the layer lights up. */
const outTool = (name) => { const w = two(name); return (d, t) => {
  const c = d.c, k = go(t, 0.12, 0.5), p = seg(t, 0.5, 0.75), x = lerp(104, 64, k), y = lerp(-12, 17, k);
  if (p > 0 && p < 1) { c.save(); c.globalAlpha = 1 - p; c.strokeStyle = d.Y; c.lineWidth = 2; c.beginPath(); c.arc(44, 30, 17 + 24 * ease(p), 0, 7); c.stroke(); c.restore(); }
  c.save(); if (k === 1) { c.shadowColor = d.A; c.shadowBlur = 36; } own(c, d.A, 43, 31, 17); c.restore();
  c.save(); c.beginPath(); c.arc(x, y, 13.5, 0, 7); c.fillStyle = d.P; c.fill(); c.beginPath(); c.arc(x, y, 11.5, 0, 7); c.fillStyle = '#ffffff'; c.fill(); c.fillStyle = mix(d.A, '#120a20', 0.55); c.font = '800 11px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, x, y + 0.6); c.restore();
}; };
/** Pictures that make a whole image of their own. */
const FILLS = ['Gradient Ramp', '4-Color Gradient', 'Fractal Noise', 'Turbulent Noise', 'Cell Pattern', 'Fractal', 'Checkerboard', 'Invert', 'Solid Composite', 'CC Split', 'CC Split 2', 'CC Rainfall', 'CC Snowfall', 'CC Drizzle', 'Lens Flare', 'CC Light Rays', 'CC Light Burst 2.5', 'Camera Lens Blur', 'CC Hair', 'Backgrounds'];
const fills = (n) => FILLS.includes(n) || /background/i.test(n);
module.exports = { fills, DRAW, LAYERS, hero, key, lens, outPreset, outTool, two, mix, SET, LOOP };
