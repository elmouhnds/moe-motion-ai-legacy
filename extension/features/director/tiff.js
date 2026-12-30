'use strict';
/**
 * The Director (v1.47): After Effects' own output templates have a TIFF sequence and often no JPEG or PNG one, and the panel's browser
 * does not read TIFF. This reads what After Effects writes: RGB or RGBA, 8 or 16 bits, in strips, plain, PackBits or LZW. Pure.
 * decode(bytes) -> { w, h, data: Uint8ClampedArray RGBA }
 */
const bad = (m) => { throw new Error(`This TIFF cannot be read: ${m}`); };
function packBits(src) { const out = []; for (let i = 0; i < src.length;) { const n = src[i++]; if (n < 128) { for (let k = 0; k <= n && i < src.length; k++) out.push(src[i++]); } else if (n > 128) { const v = src[i++]; for (let k = 0; k < 257 - n; k++) out.push(v); } } return Uint8Array.from(out); }
function lzw(src, size) {
  const out = new Uint8Array(size), start = new Int32Array(4097), len = new Int32Array(4097); let o = 0, bits = 9, next = 258, at = 0, prev = -1, held = 0, have = 0;
  for (;;) {
    while (have < bits) { if (at >= src.length) return out; held = ((held << 8) | src[at++]) & 0xffffff; have += 8; } const c = (held >> (have - bits)) & ((1 << bits) - 1); have -= bits;
    if (c === 257) return out; if (c === 256) { bits = 9; next = 258; prev = -1; continue; }
    const s = o; // an entry is a place in what is already written, one byte longer than the code before it
    if (c < 256) out[o++] = c; else if (c < next || (c === next && prev >= 0)) { const from = c < next ? start[c] : prev, n = c < next ? len[c] : s - prev + 1; for (let k = 0; k < n && o < size; k++) out[o++] = out[from + k]; } else bad('LZW');
    if (prev >= 0 && next < 4096) { start[next] = prev; len[next] = s - prev + 1; next++; } prev = s; if (o >= size) return out;
    bits = next >= 2047 ? 12 : next >= 1023 ? 11 : next >= 511 ? 10 : 9;
  }
}
function decode(u) {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength), le = u[0] === 0x49, n2 = (p) => v.getUint16(p, le), n4 = (p) => v.getUint32(p, le); if (u.length < 8 || (u[0] !== 0x49 && u[0] !== 0x4d) || n2(2) !== 42) bad('not a TIFF');
  const ifd = n4(4), tag = {}; for (let i = 0; i < n2(ifd); i++) { const p = ifd + 2 + i * 12, type = n2(p + 2), count = n4(p + 4), size = type === 3 ? 2 : type === 4 ? 4 : type === 1 ? 1 : 0; if (!size || count > 200000) continue; const q = count * size > 4 ? n4(p + 8) : p + 8; tag[n2(p)] = Array.from({ length: count }, (_, k) => (size === 2 ? n2(q + k * 2) : size === 4 ? n4(q + k * 4) : u[q + k])); }
  const one = (t, d) => (tag[t] ? tag[t][0] : d), w = one(256, 0), h = one(257, 0), spp = one(277, 1), bps = one(258, 1), comp = one(259, 1), rows = Math.min(one(278, h), h), flat = one(284, 1) === 2, at = tag[273], cnt = tag[279]; if (!w || !h || w * h > 4e7 || !at || !cnt) bad('no picture'); if (one(262, 2) !== 2 || spp < 3 || (bps !== 8 && bps !== 16)) bad(`${spp} × ${bps} bits`); if (![1, 5, 32773].includes(comp)) bad(`compression ${comp}`);
  const B = bps / 8, per = flat ? 1 : spp, line = w * per * B, out = new Uint8ClampedArray(w * h * 4).fill(255), hi = B === 2 && le ? 1 : 0, each = Math.ceil(h / rows);
  at.forEach((p, s) => {
    const plane = flat ? Math.floor(s / each) : 0, y0 = (flat ? s % each : s) * rows, nr = Math.min(rows, h - y0); if (plane > 3 || nr <= 0) return; const raw = u.subarray(p, p + cnt[s]), d = comp === 1 ? raw : comp === 5 ? lzw(raw, line * nr) : packBits(raw);
    if (one(317, 1) === 2) { if (B !== 1) bad('predictor'); for (let y = 0; y < nr; y++) for (let x = per; x < line; x++) d[y * line + x] = (d[y * line + x] + d[y * line + x - per]) & 255; }
    for (let y = 0; y < nr; y++) for (let x = 0; x < w; x++) for (let c = 0; c < Math.min(per, 4); c++) out[((y0 + y) * w + x) * 4 + (flat ? plane : c)] = d[y * line + (x * per + c) * B + hi];
  });
  return { w, h, data: out };
}
module.exports = { decode };
