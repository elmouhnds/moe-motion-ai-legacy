'use strict';
/**
 * MOE Quick's pictures in ONE style (proposal, docs in README.md). Every picture, whatever it shows, has the same four parts:
 *   the plate   one dark rounded screen, the same size and place
 *   the key     our diamond in two tones: the one hero of every effect (it replaces the photo, the star, the ball and the person)
 *   the track   a key that runs from "before" to "after" under the picture; the change happens while it runs, then it rests
 *   the colours the accent, its light tint, white and one grey. Only colour effects get more: one fixed set of four
 * What we cannot know has two shapes of its own: a preset from outside is a curve with its keys (drawn from its name), a tool from
 * outside is a module that clicks into its socket. The same name always gives the same drawing.
 */
const PI = Math.PI, TAU = PI * 2;
const clamp = (t) => Math.max(0, Math.min(1, t)), seg = (t, a, b) => clamp((t - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, k) => a + (b - a) * k;
const go = (t, a = 0.14, b = 0.6) => ease(seg(t, a, b));
const hex = (h) => { const m = /^#?([0-9a-f]{6})/i.exec(String(h).trim()) || [0, '888888']; return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)); };
const mix = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0')).join(''); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

/** The key: a diamond with soft corners, light on its left and shaded on its right, so that a turn, a flip and a mirror can be seen. */
function key(c, x, y, r, light, shade, a = 0) {
  const q = r * 0.86, w = r * 0.28, one = () => { c.beginPath(); c.moveTo(0, -q); c.lineTo(q, 0); c.lineTo(0, q); c.lineTo(-q, 0); c.closePath(); c.fill(); c.stroke(); };
  c.save(); c.translate(x, y); c.rotate(a); c.lineJoin = 'round'; c.lineWidth = w; c.fillStyle = c.strokeStyle = light; one();
  c.beginPath(); c.rect(0, -r * 1.3, r * 1.3, r * 2.6); c.clip(); c.fillStyle = c.strokeStyle = shade; one(); c.restore();
}
const SET = { coral: '#ff7a5c', gold: '#ffc95e', mint: '#3ecf9b' };
const full = (c, f) => { c.save(); rr(c, 4, 4, 84, 52, 6); c.clip(); f(); c.restore(); };
/** What the effects are shown on. The same names as in quickPictures.DRAW. */
const DRAW = {
  ground(c, A) { const g = c.createLinearGradient(4, 4, 88, 56); g.addColorStop(0, mix(A, '#ffffff', 0.14)); g.addColorStop(1, mix(A, '#0a0714', 0.38)); c.fillStyle = g; c.fillRect(4, 4, 84, 52); },
  full(c, A, T) { full(c, () => { DRAW.ground(c, A); key(c, 46, 30, 18, '#ffffff', mix('#ffffff', A, 0.32)); }); },
  card(c, A) { c.save(); rr(c, 21, 9, 50, 42, 7); c.clip(); const g = c.createLinearGradient(20, 10, 72, 50); g.addColorStop(0, mix(A, '#ffffff', 0.14)); g.addColorStop(1, mix(A, '#0a0714', 0.3)); c.fillStyle = g; c.fillRect(20, 8, 52, 44); key(c, 46, 30, 13, '#ffffff', mix('#ffffff', A, 0.32)); c.restore(); },
  // colour effects only: the same key in a small world of four colours, dark to light
  photo(c, A) {
    full(c, () => { const g = c.createLinearGradient(0, 4, 0, 56); g.addColorStop(0, mix(A, '#0a0714', 0.72)); g.addColorStop(1, mix(A, '#0a0714', 0.1)); c.fillStyle = g; c.fillRect(4, 4, 84, 52);
      c.fillStyle = SET.gold; c.beginPath(); c.arc(72, 17, 8, 0, 7); c.fill(); c.fillStyle = SET.mint; c.beginPath(); c.arc(76, 50, 17, 0, 7); c.fill();
      c.fillStyle = SET.coral; c.beginPath(); c.arc(25, 42, 9, 0, 7); c.fill(); key(c, 46, 29, 15, '#ffffff', mix('#ffffff', A, 0.32)); });
  },
  dull(c, A) { DRAW.photo(c, A); c.save(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(110,106,118,.6)'; c.fillRect(0, 0, 92, 60); c.restore(); },
  lines(c, A) { full(c, () => { DRAW.ground(c, A); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.3; for (let x = 14; x < 88; x += 10.6) { c.beginPath(); c.moveTo(x, 4); c.lineTo(x, 56); c.stroke(); } for (let y = 14.4; y < 56; y += 10.4) { c.beginPath(); c.moveTo(4, y); c.lineTo(88, y); c.stroke(); } key(c, 46, 30, 9, '#ffffff', mix('#ffffff', A, 0.32)); }); },
  word(c, A, T, G, w = 'Aa') { c.fillStyle = '#ffffff'; c.font = '800 38px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, 46, 32); },
  ball(c, A) { key(c, 46, 30, 17, mix(A, '#ffffff', 0.3), A); },
  person(c, A) { key(c, 46, 30, 18, '#ffffff', mix('#ffffff', A, 0.32)); },
  green(c, A) { full(c, () => { c.fillStyle = SET.mint; c.fillRect(4, 4, 84, 52); DRAW.person(c, A); }); },
  matte(c) { key(c, 46, 30, 21, '#ffffff', '#ffffff'); }
};

/* ---------- the plate, the track and the pen's colours: round every picture ---------- */
const X = 7, Y = 1, W = 78, H = 48, KY = 55;
function pen(d) {
  if (d.id0) return d.id0;
  const A = mix(d.A, d.A, 0), P = mix('#0c0a12', A, 0.2), light = mix(A, '#ffffff', 0.55);
  const n = Object.assign({}, d, { A, T: '#ffffff', G: mix(P, '#ffffff', 0.3), Y: light, O: light, B: P, P, R: mix(A, '#ffffff', 0.3) });
  n.star = (x, y, r, a, f) => { const w = /^#f{6}$/i.test(f); key(n.c, x, y, r * 0.95, w ? f : f === A ? n.R : f, w ? mix(f, A, 0.32) : f === A ? A : mix(f, P, 0.3), a); };
  n.dot = (x, y, r, f) => (r >= 5 && r <= 9 ? key(n.c, x, y, r * 1.15, f === A ? n.R : f, f === A ? A : mix(f, A, 0.3)) : d.dot(x, y, r, f));
  Object.defineProperty(d, 'id0', { value: n, enumerable: false });
  return n;
}
function frame(play, scene) {
  return (d0, t) => {
    const d = pen(d0), c = d.c; d.scene = !!scene;
    c.save(); rr(c, X, Y, W, H, 7); c.fillStyle = d.P; c.fill(); c.clip();
    c.save(); c.translate(X, Y); c.scale(W / 84, H / 52); c.translate(-4, -4); play(d, t); c.restore();
    const out = Math.max(seg(t, 0.94, 1), 1 - seg(t, 0, 0.04)); if (out > 0) { c.globalAlpha = out; c.fillStyle = d.P; c.fillRect(X, Y, W, H); }
    c.restore();
    const k = go(t, 0.12, 0.6), a = X + 5, b = X + W - 5, x = lerp(a, b, k);
    d.line([[a, KY], [b, KY]], d.dim || (d.dim = mix(d.P, d.G, 0.75)), 1.6); if (k > 0) d.line([[a, KY], [x, KY]], d.A, 1.6);
    [a, b].forEach((q) => key(c, q, KY, 2.4, d.G, d.G)); key(c, x, KY, 4.6, '#ffffff', mix('#ffffff', d.A, 0.32));
  };
}

/* ---------- from outside ---------- */
const seedOf = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0; return (i) => { let x = Math.imul(h ^ (i * 0x9e3779b1), 0x85ebca6b) >>> 0; x ^= x >>> 13; return ((Math.imul(x, 0xc2b2ae35) >>> 0) % 1000) / 1000; }; };
/** Two letters for a name: "Deep Glow" DG · "Saber" SA · "Sapphire S_Glow" SG */
const two = (s) => { const w = String(s).replace(/\.[a-z0-9]+$/i, '').replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^\p{L}\p{N}]+/u).filter(Boolean); const l = w.length > 1 ? [...w[0]][0] + [...w[1]][0] : [...(w[0] || '?')].slice(0, 2).join(''); return l.toUpperCase(); };
/** A preset from outside: its own curve, drawn through four keys. */
const outPreset = (name) => { const r = seedOf(name), P = [0, 1, 2, 3].map((i) => [16 + i * 20, 14 + 30 * r(i + 1)]), m = P.map((p) => p[1]), lo = Math.min(...m), hi = Math.max(...m); P.forEach((p) => { p[1] = 15 + 28 * (hi - lo < 1 ? 0.5 : (p[1] - lo) / (hi - lo)); });
  const at = (x) => { const i = Math.min(2, Math.max(0, Math.floor((x - 16) / 20))), k = clamp((x - P[i][0]) / 20); return lerp(P[i][1], P[i + 1][1], ease(k)); };
  return (d, t) => { const k = go(t, 0.12, 0.6), end = 16 + 60 * k, Q = []; for (let x = 16; x <= 76; x += 1.5) Q.push([x, at(x)]); d.line(Q, d.G, 1.6); const S = Q.filter((p) => p[0] <= end).concat([[end, at(end)]]);
    d.c.save(); d.c.globalAlpha = 0.28; d.c.fillStyle = d.A; d.c.beginPath(); d.c.moveTo(16, 60); S.forEach((p) => d.c.lineTo(p[0], p[1])); d.c.lineTo(end, 60); d.c.fill(); d.c.restore();
    if (k > 0) d.line(S, d.A, 2.6); P.forEach(([x, y]) => { const on = end >= x - 0.5, z = on ? 5.6 : 3.2; key(d.c, x, y, z, on ? '#ffffff' : d.G, on ? d.Y : d.G); }); }; };
/** A tool from outside: a module with its two letters that clicks into the socket. */
const outTool = (name) => { const w = two(name); return (d, t) => {
  const k = go(t, 0.12, 0.5), on = k === 1, x = lerp(-14, 26, k), c = d.c;
  c.save(); c.setLineDash([3.5, 3]); c.strokeStyle = on ? d.A : d.G; c.lineWidth = 1.5; rr(c, 24, 8, 44, 44, 8); c.stroke(); c.restore();
  [0, 1, 2].forEach((i) => { d.box(72, 17 + i * 11, 10, 4, 2, on ? d.A : d.G); }); [0, 1, 2].forEach((i) => d.box(10, 17 + i * 11, 10, 4, 2, on ? d.A : d.G));
  rr(c, x, 10, 40, 40, 6); c.fillStyle = on ? d.A : mix(d.A, d.P, 0.35); c.fill(); c.fillStyle = '#ffffff'; c.font = '800 19px "MOE Display", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, x + 20, 31);
}; };
module.exports = { DRAW, frame, key, outPreset, outTool, two, mix, SET, pen };
