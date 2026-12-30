'use strict';
/** The Director (v1.47): what is read from a picture itself. Pure: pixels are { w, h, data } (RGBA). */
const { clamp, r1, rgbOf } = require('./model');
const lin = (v) => { const q = v / 255; return q <= 0.03928 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4); };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
/** The light around a box (a thin ring just outside the letters), as a middle value; null when there is too little to read. */
function around(px, box) {
  const m = Math.max(2, (box[3] - box[1]) * 0.18), a = [box[0] - m, box[1] - m, box[2] + m, box[3] + m], L = [], step = Math.max(1, Math.round((a[2] - a[0]) / 90));
  for (let y = Math.round(a[1]); y <= a[3]; y += step) for (let x = Math.round(a[0]); x <= a[2]; x += step) {
    if (x < 0 || y < 0 || x >= px.w || y >= px.h || (x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3])) continue;
    const i = (y * px.w + x) * 4; L.push(lum(px.data[i], px.data[i + 1], px.data[i + 2]));
  }
  if (L.length < 12) return null; L.sort((p, q) => p - q); return L[Math.floor(L.length / 2)];
}
/** { el: ratio } for every text whose colour is known, in the first picture where it stands still. */
function contrast(model, pics, times) {
  const out = {}; model.els.forEach((e) => {
    if (e.kind !== 'text' || !e.color || e.off) return; const i = times.findIndex((t) => t >= e.rest - model.comp.fd / 2 && t < e.out); if (i < 0 || !pics[i]) return;
    const p = pics[i], k = p.w / model.comp.w, b = e.box.map((v) => v * k), L = around(p, b); if (L === null) return;
    const c = rgbOf(e.color).map((v) => v * 255), t = lum(c[0], c[1], c[2]); out[e.el] = r1((Math.max(L, t) + 0.05) / (Math.min(L, t) + 0.05));
  }); return out;
}
/** A close look at one box: a window in % of the frame, the same size before and after, wide enough to see what is around it. */
function crops(a, b, comp) {
  const s = (q) => [q[2] - q[0], q[3] - q[1]], A = s(a), B = s(b), w = clamp(Math.max(A[0], B[0], A[1] * 1.5, B[1] * 1.5) * 1.35, comp.w * 0.34, comp.w), h = Math.min(w / 1.5, comp.h), ww = Math.min(comp.w, h * 1.5);
  const at = (q) => [clamp((q[0] + q[2] - ww) / 2, 0, comp.w - ww) / comp.w * 100, clamp((q[1] + q[3] - h) / 2, 0, comp.h - h) / comp.h * 100, ww / comp.w * 100, h / comp.h * 100]; return { a: at(a), b: at(b), ratio: ww / h };
}
module.exports = { contrast, crops, around, lum };
