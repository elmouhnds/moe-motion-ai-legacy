'use strict';
/** Premiere's own pictures for the wheel's screen (the pen is quickLooks.player: 92 x 60, t runs 0..1). An effect of a name the library knows is drawn there. */
const E = (t) => t * t * (3 - 2 * t), G = (t, a, b) => E(Math.max(0, Math.min(1, (t - a) / (b - a))));
const wave = (d, x, y, w, h, c) => { for (let i = 0; i < w / 4; i++) { const a = h * (0.25 + 0.75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6))); d.box(x + i * 4, y - a / 2, 2.4, a, 1.2, c); } };
const PICS = {
  'ae:Add Edit': (d, t) => { const k = G(t, 0.42, 0.62); d.box(8 - 3 * k, 26, 37, 18, 4, d.A); d.box(47 + 3 * k, 26, 37, 18, 4, k ? d.T : d.A); if (k < 1) d.box(44, 26, 4, 18, 0, k > 0.2 ? 'rgba(0,0,0,0)' : d.A); const y = 8 + 40 * G(t, 0.12, 0.42); d.line([[46, 8], [46, Math.min(54, y + 6)]], d.Y, 2); },
  'ae:Ripple Delete': (d, t) => { const g = G(t, 0.15, 0.35), k = G(t, 0.42, 0.7); d.box(6, 22, 24, 18, 4, d.G); if (g < 1) d.box(32 + 13 * g, 22 + 9 * g, 26 * (1 - g), 18 * (1 - g), 4, d.A); d.box(60 - 28 * k, 22, 26, 18, 4, d.T); },
  'ae:Clear': (d, t) => { const g = G(t, 0.2, 0.45); d.box(6, 22, 24, 18, 4, d.G); if (g < 1) d.box(32 + 13 * g, 22 + 9 * g, 26 * (1 - g), 18 * (1 - g), 4, d.A); else d.rect(33, 23, 24, 16, d.G, 1); d.box(60, 22, 26, 18, 4, d.T); },
  'ae:Enable': (d, t) => { const on = t < 0.35 || t > 0.75; d.box(10, 20, 72, 20, 4, on ? d.A : d.G); d.dot(22, 30, 4, on ? d.T : d.B || '#333'); },
  'ae:Speed/Duration...': (d, t) => { const k = G(t, 0.2, 0.6); d.box(8, 36, 76, 10, 3, d.G); d.box(8, 36, 76 - 38 * k, 10, 3, d.A); [0, 1, 2].forEach((i) => d.arrow(26 + i * 18, 18, 1, (t * 5 * (1 + k)) % 3 >= i ? d.T : d.G)); },
  'ae:Nest...': (d, t) => { const k = G(t, 0.2, 0.6); [0, 1, 2].forEach((i) => d.box(10 + i * 12 * (1 - k), 8 + i * 16 * (1 - k) + 14 * k, 44 + 28 * k, 13 + 4 * k, 4, k > 0.98 ? d.O : [d.A, d.T, d.G][i])); },
  'ae:Cross Dissolve': (d, t) => { const k = G(t, 0.2, 0.75); d.c.save(); d.c.globalAlpha = 1 - k; d.box(12, 8, 68, 34, 5, d.A); d.c.globalAlpha = k; d.box(12, 8, 68, 34, 5, d.Y); d.c.restore(); d.box(12, 48, 68, 4, 2, d.G); d.box(12, 48, Math.max(4, 68 * k), 4, 2, d.T); },
  'ae:Constant Power': (d, t) => { const k = t; const L = (f, c) => d.line(Array.from({ length: 15 }, (_, i) => [8 + i * 5.4, 50 - 38 * f(i / 14)]), c, 2.4); L((x) => Math.cos(x * 1.571), d.A); L((x) => Math.sin(x * 1.571), d.Y); d.line([[8 + 76 * k, 6], [8 + 76 * k, 54]], d.T, 1.5); },
  'ae:Audio Gain...': (d, t) => wave(d, 8, 30, 76, 14 + 32 * G(t, 0.2, 0.65), d.A),
  'val:volume': (d, t) => { const y = 42 - 24 * G(t, 0.2, 0.65); wave(d, 8, 30, 76, 12 + (42 - y), d.G); d.line([[8, y], [84, y]], d.A, 2.6); d.dot(46, y, 4, d.T); },
  'ae:Unlink': (d, t) => { const k = G(t, 0.3, 0.6); d.box(12 - 4 * k, 10, 60, 14, 4, d.A); d.box(20 + 4 * k, 36, 60, 14, 4, d.O); if (k < 0.5) d.line([[46, 24], [46, 36]], d.T, 2.5); },
  'ae:Group': (d, t) => { const k = G(t, 0.3, 0.6); d.box(14, 16, 28, 12, 3, d.A); d.box(34, 34, 40, 12, 3, d.T); if (k) d.rect(46 - 40 * k, 30 - 24 * k, 80 * k, 48 * k, d.Y, 1.8); },
  'ae:Add Marker': (d, t) => { const y = 8 + 14 * G(t, 0.1, 0.4); d.box(8, 34, 76, 14, 4, d.G); d.dot(46, y, 7, d.O); d.line([[46, y], [46, t > 0.4 ? 48 : y + 8]], d.O, 2); },
  'ae:Mark Clip': (d, t) => { const k = G(t, 0.2, 0.6); d.box(22, 26, 48, 16, 4, d.A); d.line([[22 - 14 * (1 - k), 12], [22 - 14 * (1 - k), 50]], d.T, 2.5); d.line([[70 + 14 * (1 - k), 12], [70 + 14 * (1 - k), 50]], d.T, 2.5); },
  'ae:Match Frame': (d, t) => { const k = G(t, 0.2, 0.65); d.box(8, 40, 76, 10, 3, d.G); d.rect(8 + 44 * (1 - k), 8, 32, 24, d.G, 1.5); d.box(52, 8, 32, 24, 3, d.A); if (k > 0) d.box(52 - 44 * k, 8, 32, 24, 3, d.A); },
  'ae:Render In to Out': (d, t) => { const k = G(t, 0.05, 0.8); d.box(8, 30, 76, 16, 4, d.G); d.box(8, 20, 76, 4, 1, '#d9534f'); d.box(8, 20, Math.max(2, 76 * k), 4, 1, d.O); d.line([[8 + 76 * k, 12], [8 + 76 * k, 52]], d.T, 1.8); },
  'ae:Export Frame...': (d, t) => { const f = t > 0.35 && t < 0.45; d.box(14, 8, 64, 40, 5, f ? '#ffffff' : d.G); if (t > 0.45) d.box(30 + 14 * G(t, 0.45, 0.7), 18 + 14 * G(t, 0.45, 0.7), 36, 24, 3, d.A); },
  'val:opacity': (d, t) => { d.c.save(); d.c.globalAlpha = 1 - 0.75 * Math.sin(Math.PI * t); d.box(16, 8, 60, 44, 6, d.A); d.c.restore(); d.rect(16, 8, 60, 44, d.G, 1); },
  'val:scale': (d, t) => { const s = 0.5 + 0.5 * Math.sin(Math.PI * t); d.box(46 - 34 * s, 30 - 22 * s, 68 * s, 44 * s, 5, d.A); d.rect(12, 8, 68, 44, d.G, 1); },
  'val:rotation': (d, t) => { d.c.save(); d.c.translate(46, 30); d.c.rotate(Math.PI * G(t, 0.15, 0.75)); d.box(-20, -13, 40, 26, 4, d.A); d.dot(13, -7, 3, d.T); d.c.restore(); },
  'ae:Paste Attributes...': (d, t) => { const k = G(t, 0.25, 0.6); d.box(8, 10, 34, 20, 4, d.A); d.box(50, 30, 34, 20, 4, k > 0.95 ? d.A : d.G); [0, 1].forEach((i) => d.dot(18 + 42 * k + i * 12, 20 + 20 * k, 3.4, d.T)); },
  'ae:Paste Insert': (d, t) => { const k = G(t, 0.25, 0.55); d.box(6, 30, 30, 18, 4, d.G); d.box(38 + 30 * k, 30, 18, 18, 4, d.G); d.box(38, 6 + 24 * k, 28, 18, 4, d.A); },
  'ae:Mark In': (d, t) => { const x = 78 - 50 * G(t, 0.15, 0.6); d.box(8, 26, 76, 16, 4, d.G); d.box(x, 26, 84 - x, 16, 3, d.A); d.line([[x + 6, 12], [x, 12], [x, 50], [x + 6, 50]], d.T, 2.5); },
  'ae:Mark Out': (d, t) => { const x = 14 + 50 * G(t, 0.15, 0.6); d.box(8, 26, 76, 16, 4, d.G); d.box(8, 26, x - 8, 16, 3, d.A); d.line([[x - 6, 12], [x, 12], [x, 50], [x - 6, 50]], d.T, 2.5); },
  'ae:Select All': (d, t) => { [[8, 10, 30], [42, 10, 42], [8, 34, 46], [58, 34, 26]].forEach(([x, y, w], i) => { const on = t > 0.2 + i * 0.12; d.box(x, y, w, 16, 3, on ? d.A : d.G); if (on) d.rect(x - 1.5, y - 1.5, w + 3, 19, d.T, 1.2); }); },
  'ae:Snap': (d, t) => { const k = G(t, 0.3, 0.42); d.box(8, 26, 34, 18, 4, d.G); d.box(56 - 14 * k, 26, 34, 18, 4, d.A); if (k > 0.98) d.line([[42, 12], [42, 54]], d.Y, 2); },
  'ae:Export Media...': (d, t) => { const k = G(t, 0.1, 0.7); d.rect(26, 6, 40, 26, d.G, 1.5); d.arrow(46, 19 + 4 * Math.sin(t * 12), 1, d.T); d.box(12, 42, 68, 8, 4, d.G); d.box(12, 42, Math.max(6, 68 * k), 8, 4, k > 0.98 ? d.O : d.A); },
  'ae:New Sequence...': (d, t) => { [0, 1, 2].forEach((i) => { const k = G(t, 0.1 + i * 0.15, 0.35 + i * 0.15); if (k > 0.02) d.box(8, 10 + i * 15, 76 * k, 11, 3, i === 1 ? d.A : d.G); }); d.line([[30, 4], [30, 56]], d.T, 1.6); },
  'ae:Import...': (d, t) => { const k = G(t, 0.2, 0.6); d.box(16, 26, 60, 26, 5, d.G); d.box(30, 2 + 26 * k, 32, 20, 3, d.A); d.box(16, 38, 60, 14, 5, d.G); }
};
/* Premiere's effects whose names After Effects does not have */
const HALF = (y) => (d, t) => { const k = Math.cos(Math.PI * G(t, 0.2, 0.7)); d.c.save(); d.c.translate(46, 30); d.c.scale(y ? 1 : k || 0.01, y ? k || 0.01 : 1); d.box(-30, -20, 60, 40, 4, d.A); d.dot(-16, -8, 6, d.T); d.c.restore(); };
const FX = {
  'Warp Stabilizer': (d, t) => { const s = 7 * (1 - G(t, 0.35, 0.6)), x = Math.sin(t * 60) * s, y = Math.cos(t * 47) * s; d.rect(12, 8, 68, 44, d.G, 1); d.box(20 + x, 14 + y, 52, 32, 4, d.A); d.dot(46 + x, 30 + y, 5, d.T); },
  Crop: (d, t) => { const k = 14 * G(t, 0.2, 0.6); d.box(12, 8, 68, 44, 3, d.G); d.box(12 + k, 8, 68 - 2 * k, 44, 2, d.A); d.line([[12 + k, 4], [12 + k, 56]], d.T, 1.6); d.line([[80 - k, 4], [80 - k, 56]], d.T, 1.6); },
  'Ultra Key': (d, t) => { d.c.save(); d.c.globalAlpha = 1 - G(t, 0.25, 0.65); d.box(12, 8, 68, 44, 4, '#35b34a'); d.c.restore(); d.rect(12, 8, 68, 44, d.G, 1); d.dot(46, 24, 8, d.T); d.box(33, 34, 26, 18, 7, d.A); },
  'Luma Key': (d, t) => { const k = G(t, 0.25, 0.65); for (let i = 0; i < 6; i++) { d.c.save(); d.c.globalAlpha = i < 3 ? 1 - k : 1; d.box(12 + i * 11.4, 12, 10, 36, 2, `rgb(${i * 45 + 20},${i * 45 + 20},${i * 45 + 25})`); d.c.restore(); } },
  'Edge Feather': (d, t) => { const k = G(t, 0.2, 0.65); for (let i = 6; i >= 0; i--) { const e = i * 2.2 * k; d.c.save(); d.c.globalAlpha = i ? 0.16 : 1; d.box(22 - 0 + (6 - i) * 1.4 * k - e / 2, 14 + (6 - i) * 1.4 * k - e / 2, 48 - (6 - i) * 2.8 * k + e, 32 - (6 - i) * 2.8 * k + e, 4 + e / 2, d.A); d.c.restore(); } },
  'Horizontal Flip': HALF(false), 'Vertical Flip': HALF(true),
  'Camera Blur': (d, t) => { const r = 5 + 11 * G(t, 0.2, 0.7); [[26, 22], [48, 38], [68, 20]].forEach(([x, y], i) => { d.c.save(); d.c.globalAlpha = 1 - 0.045 * r; d.dot(x, y, r, [d.A, d.T, d.Y][i]); d.c.restore(); }); }
};
const DIP = (c) => (d, t) => { d.box(12, 8, 68, 44, 5, t < 0.5 ? d.A : d.Y); d.c.save(); d.c.globalAlpha = Math.sin(Math.PI * t); d.box(12, 8, 68, 44, 5, c); d.c.restore(); };
/* the new clip comes in from the right, over the old one or with it */
const MOVE = (both) => (d, t) => { const k = G(t, 0.2, 0.75); d.c.save(); d.c.beginPath(); d.c.rect(12, 8, 68, 44); d.c.clip(); d.box(12 - (both ? 68 * k : 0), 8, 68, 44, 3, d.A); d.box(80 - 68 * k, 8, 68, 44, 3, d.Y); d.c.restore(); };
const WIPE = (d, t) => { const k = G(t, 0.2, 0.75); d.box(12, 8, 68, 44, 3, d.A); if (k > 0.02) d.box(12, 8, 68 * k, 44, 3, d.Y); d.line([[12 + 68 * k, 6], [12 + 68 * k, 54]], d.T, 1.5); };
const ZOOM = (d, t) => { const k = Math.sin(Math.PI * t); d.c.save(); d.c.beginPath(); d.c.rect(12, 8, 68, 44); d.c.clip(); d.box(12 - 60 * k, 8 - 40 * k, 68 + 120 * k, 44 + 80 * k, 5, t < 0.5 ? d.A : d.Y); d.rect(34 - 30 * k, 22 - 20 * k, 24 + 60 * k, 16 + 40 * k, d.T, 1.6); d.c.restore(); };
const IRIS = (d, t) => { const k = G(t, 0.2, 0.75); d.c.save(); d.c.beginPath(); d.c.rect(12, 8, 68, 44); d.c.clip(); d.box(12, 8, 68, 44, 3, d.A); if (k > 0.02) d.dot(46, 30, 42 * k, d.Y); d.c.restore(); };
const TRANS = [[/dip.*black/i, DIP('#000')], [/dip.*white/i, DIP('#fff')], [/dissolve|morph|fade/i, PICS['ae:Cross Dissolve']], [/push/i, MOVE(true)], [/slide|cover|whip/i, MOVE(false)], [/zoom/i, ZOOM], [/iris/i, IRIS], [/wipe|clock|gradient|split/i, WIPE]];
const MIN = { 'Add Edit to All Tracks': 'Add Edit', Lift: 'Clear', Extract: 'Ripple Delete', Ungroup: 'Group' };
function of(id) {
  const s = String(id || '');
  if (Object.prototype.hasOwnProperty.call(PICS, s)) return PICS[s];
  if (s.indexOf('fx:') === 0) { const n = s.slice(s.lastIndexOf('|') + 1); return Object.prototype.hasOwnProperty.call(FX, n) ? FX[n] : null; }
  if (s.indexOf('tr:') === 0) { const t = TRANS.find(([re]) => re.test(s)); return t ? t[1] : WIPE; }
  if (s.indexOf('ae:') === 0 && MIN[s.slice(3)]) return PICS[`ae:${MIN[s.slice(3)]}`];
  return null;
}
module.exports = { of, PICS, FX };
