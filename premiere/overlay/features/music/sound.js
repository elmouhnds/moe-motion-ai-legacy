'use strict';
/**
 * The endings of a song (v1.45, docs/features/QUICK_SMART.md - the owner heard them and approved the eight). Pure: a song is
 * { sr, ch: [Float32Array, ...] }, times are seconds of its file.
 *   read(song)                       the beat, the loudness of five bands, and where the music really ends
 *   end(song, map, { from, want }, id)  { ch, at, join, note } - ch is only what is new: from `at` to `want`, and until `join` it is the song itself
 * null: this ending cannot be made there.
 */
const HOP = 256, B = 5, IDS = ['real', 'ring', 'echo', 'tape', 'beat', 'under', 'hold', 'soft'];
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seeded = (q) => () => { q = (Math.imul(q, 1664525) + 1013904223) >>> 0; return q / 4294967296; };

/** One pass over the samples and nothing kept but one row for every 256 of them: a quarter of an hour fits. */
function read(s) {
  const sr = s.sr, C = s.ch.length, n = Math.floor(s.ch[0].length / HOP), fps = sr / HOP, a = [150, 500, 1600, 5000].map((f) => 1 - Math.exp(-2 * Math.PI * f / sr)), y = [0, 0, 0, 0];
  const f = new Float32Array(n * B), rise = new Float32Array(n), rms = new Float32Array(n), e = [0, 0, 0, 0, 0]; let peak = 0;
  for (let k = 0; k < n; k++) {
    let all = 0; e.fill(0);
    for (let i = k * HOP, z = i + HOP; i < z; i++) {
      let m = 0; for (let c = 0; c < C; c++) m += s.ch[c][i]; m /= C; all += m * m; let low = 0;
      for (let b = 0; b < 4; b++) { y[b] += a[b] * (m - y[b]); const v = y[b] - low; e[b] += v * v; low = y[b]; }
      e[4] += (m - low) * (m - low);
    }
    rms[k] = Math.sqrt(all / HOP); if (rms[k] > peak) peak = rms[k];
    for (let b = 0; b < B; b++) { f[k * B + b] = Math.log10(1e-6 + e[b] / HOP); if (k) rise[k] += Math.max(0, f[k * B + b] - f[(k - 1) * B + b]); }
  }
  if (!(peak > 0.0005)) return null; // silence
  let last = n - 1; while (last > 0 && rms[last] < peak * 0.006) last--;
  // how well the rises repeat, 70 to 180 a minute, a little in favour of the middle
  const mean = rise.reduce((p, q) => p + q, 0) / n, r = rise.map((v) => v - mean); let best = null;
  for (let bpm = 70; bpm <= 180; bpm += 0.25) { const p = fps * 60 / bpm; let c = 0, w = 0; for (const mul of [1, 2, 4]) for (let k = 0; k + p * mul + 1 < n; k++) { const x = k + p * mul, i = x | 0; c += r[k] * lerp(r[i], r[i + 1], x - i); w++; } c = c / Math.max(1, w) * Math.exp(-0.5 * (Math.log2(bpm / 115) / 0.9) ** 2); if (!best || c > best.c) best = { c, p, bpm }; }
  // over some minutes a hundredth of a beat adds up: the exact length is where a comb over the whole song hits most
  let top = -1, ph = 0, per = best.p; const comb = (p, o) => { let v = 0, c = 0; for (let x = o; x < last; x += p, c++) { const i = Math.round(x); v += Math.max(rise[i] || 0, rise[i + 1] || 0); } return v / Math.max(1, c); };
  for (let d = -12; d <= 12; d++) { const p = best.p * (1 + d * 0.00025); for (let o = 0; o < p; o += 1) { const v = comb(p, o); if (v > top + 1e-9) { top = v; ph = o; per = p; } } }
  return { sr, fps, n, f, rise, rms, peak, beat: per / fps, phase: ph / fps, bpm: 60 * fps / per, end: (last + 1) / fps };
}
const beatNear = (M, t, down) => { const k = (t - M.phase) / M.beat; return M.phase + (down ? Math.floor(k + 1e-6) : Math.round(k)) * M.beat; };
/** How alike the music is around two times (0..1): the shape of the five bands over two beats each side. */
function alike(M, a, b) {
  const w = Math.round(M.beat * 2 * M.fps), A = Math.round(a * M.fps), Z = Math.round(b * M.fps); if (Math.min(A, Z) - w < 0 || Math.max(A, Z) + w >= M.n) return -1;
  let d = 0; for (let k = -w; k < w; k++) for (let i = 0; i < B; i++) d += Math.abs(M.f[(A + k) * B + i] - M.f[(Z + k) * B + i]); return 1 / (1 + 2 * d / (2 * w * B));
}
/** The best beat to leave the song on and come back to it for its own ending. Whole beats are taken out, or played again. */
function join(M, from, want) {
  const need = M.end - want, k0 = Math.round(need / M.beat); let best = null;
  if (Math.abs(need) < M.beat / 2) return { from: Math.max(from, M.end - M.beat * 2), k: 0, v: 1 };
  for (const k of [k0, k0 - 1, k0 + 1]) {
    if (!k) continue; const D = k * M.beat, hi = (D > 0 ? M.end - D : M.end) - M.beat * 6, lo = Math.max(from + M.beat * 4, D < 0 ? -D + M.beat * 3 : 0);
    for (let t = beatNear(M, hi, true); t > lo; t -= M.beat) { const v = alike(M, t, t + D); if (v < 0) continue; const s = v - 0.03 * Math.abs(k - need / M.beat) - 0.0004 * (hi - t); if (!best || s > best.s) best = { from: t, k, s, v }; }
  }
  return best;
}
/** A room: sparse noise that dies away, darker as it does. The same every time. */
function room(x, sr, sec, seed) {
  const o = new Float32Array(x.length + Math.round(sr * sec)), rnd = seeded(seed), taps = Math.round(sec * 900);
  for (let t = 0; t < taps; t++) { const at = (t + rnd()) / taps * sec, g = (rnd() < 0.5 ? -1 : 1) * Math.pow(10, -3 * at / sec), d = Math.round(at * sr), a = 1 - Math.exp(-2 * Math.PI * (700 + 6500 * Math.exp(-3 * at / sec)) / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); if (d + i < o.length) o[d + i] += y * g; } }
  return o;
}
const loud = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += (x[i] || 0) ** 2; return Math.sqrt(e / Math.max(1, b - a)); };

function end(s, M, { from = 0, want }, id) {
  const sr = s.sr, S = (t) => Math.round(t * sr), src = s.ch, len = src[0].length, N = S(want), long = want - from;
  if (!M || !(long > M.beat * 8) || !IDS.includes(id)) return null;
  if (id !== 'real' && len < N) return null; // these need the song to go on until there
  /** What is new starts at sample a; a little more than a beat of the song itself goes before it. o[i - z] is sample i of the file. */
  let z = 0, out = null;
  const open = (a) => { z = Math.max(S(from), a - S(M.beat * 1.25 + 0.06)); out = src.map((c) => { const o = new Float32Array(N - z); o.set(c.subarray(z, Math.min(N, len))); return o; }); };
  const fade = (o, a, b, pow = 1) => { a -= z; b -= z; for (let i = Math.max(0, a); i < o.length; i++) o[i] *= i >= b ? 0 : Math.pow(Math.cos((i - a) / (b - a) * Math.PI / 2), 2 * pow); };
  const give = (a, note, more) => { const k = Math.min(N - z, S(0.006)); for (const o of out) for (let i = 0; i < k; i++) o[o.length - 1 - i] *= i / k; return Object.assign({ ch: out, at: z / sr, join: a / sr, note }, more); };

  if (id === 'real') {
    const j = join(M, from, want); if (!j) return null; const a = S(j.from), b = S(j.from + j.k * M.beat), x = Math.min(S(0.03), S(M.beat / 4)); open(a);
    let o = 0; if (j.k) { // within 12 ms: the shift that puts the two waves on top of each other
      const r = S(0.012), w = S(0.03), m = (i) => { let v = 0; for (const c of src) v += c[i] || 0; return v; }, A = []; for (let i = -w; i < w; i += 2) A.push(m(a + i)); let top = -Infinity;
      for (let d = -r; d <= r; d++) { let c = 0; for (let i = -w, q = 0; i < w; i += 2, q++) c += A[q] * m(b + d + i); if (c > top) { top = c; o = d; } }
      // equal power, just before the beat, so its hit is whole
      out.forEach((q, c) => { for (let i = Math.max(z, a - x); i < N; i++) { const k = (i - a + x) / x, v = src[c][b + o + i - a] || 0; q[i - z] = k >= 1 ? v : (src[c][i] || 0) * Math.cos(k * Math.PI / 2) + v * Math.sin(k * Math.PI / 2); } });
    }
    const off = M.end - j.k * M.beat - want; for (const q of out) fade(q, N - S(off > 0 ? 1.2 : 0.05), N);
    return give(a, !j.k ? 'the song ends here by itself' : `its own ending, ${Math.abs(j.k)} beats ${j.k > 0 ? 'taken out' : 'played again'}`, { off, beats: j.k, alike: j.v });
  }
  if (id === 'ring' || id === 'hold') {
    const tail = clamp(long * 0.12, 1.6, 3.4), near = beatNear(M, want - tail); let hit = near, top = -1;
    for (let k = -3; k <= 1; k++) { const t = near + k * M.beat, i = Math.round(t * M.fps); if (t < from + M.beat * 2) continue; const v = Math.max(...M.rise.subarray(Math.max(0, i - 3), i + 4)) * (0.6 + (M.rms[i + 4] || 0) / M.peak); if (v > top) { top = v; hit = t; } }
    const a = S(hit), cut = a + S(Math.min(0.32, M.beat * 0.6)), left = (N - a) / sr; open(a);
    out.forEach((o, c) => {
      const wet = new Float32Array(N - a);
      if (id === 'ring') { const p = src[c].slice(a, cut), e = S(0.02); for (let i = 0; i < e; i++) p[p.length - 1 - i] *= i / e; wet.set(room(p, sr, left, 77 + c * 1000).subarray(0, wet.length)); }
      else { const g = S(0.22), rnd = seeded(11 + c * 7), st = a + S(0.05); for (let at = 0; at < wet.length; at += g >> 2) { const q = st + Math.floor(rnd() * S(0.1)); for (let i = 0; i < g && at + i < wet.length; i++) wet[at + i] += (src[c][q + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / g)) * 0.5; } }
      const w = loud(wet, S(0.05), S(0.4)), g = w ? loud(src[c], a, cut) * (id === 'ring' ? 0.42 : 0.8) / w : 0, x = S(id === 'ring' ? 0.05 : 0.12);
      for (let i = a; i < N; i++) { const k = i - a, d = i < cut - x ? 1 : i < cut ? Math.cos((i - cut + x) / x * Math.PI / 2) : 0, on = id === 'ring' ? clamp(k / S(0.02), 0, 1) : clamp((i - cut + x) / x, 0, 1); o[i - z] = clamp(o[i - z] * d + wet[k] * g * on, -1.4, 1.4); }
      fade(o, id === 'ring' ? Math.max(cut, N - S(left * 0.6)) : cut, N, id === 'ring' ? 0.7 : 1);
    });
    return give(a, id === 'ring' ? 'the last hit rings in a hall' : 'the last chord is held');
  }
  if (id === 'echo') {
    const p = M.beat > 0.55 ? M.beat / 2 : M.beat, reps = clamp(Math.round(long * 0.1 / p), 4, 7), a = S(beatNear(M, want - p * (reps + 1), true)), g = S(p), e = S(0.008); open(a);
    out.forEach((o, c) => {
      let x = src[c].slice(a, a + g); for (let i = 0; i < e; i++) { x[i] *= i / e; x[g - 1 - i] *= i / e; o[a + g - 1 - i - z] *= i / e; } o.fill(0, a + g - z);
      for (let r = 1, at = a + g; at < N; r++, at += g) { const k = 1 - Math.exp(-2 * Math.PI * 6500 * Math.pow(0.72, r) / sr), q = Math.pow(0.66, r) * 1.25, w = new Float32Array(g); let y = 0; for (let i = 0; i < g; i++) { y += k * (x[i] - y); w[i] = y; if (at + i < N) o[at + i - z] = y * q; } x = w; }
      for (let r = 1, at = a + g; at < N; r++, at += g) for (let i = 0; i < e && at + g - 1 - i - z < o.length; i++) o[at + g - 1 - i - z] *= i / e;
    });
    return give(a + g, 'the last beat goes away in time');
  }
  if (id === 'tape') {
    const a = Math.max(S(from), S(beatNear(M, want - clamp(M.beat * 3, 1.1, 1.9)))), n = N - a; open(a);
    out.forEach((o, c) => { let pos = a; for (let i = 0; i < n; i++) { const k = i / n, q = pos | 0; o[a + i - z] = lerp(src[c][q] || 0, src[c][q + 1] || 0, pos - q) * (k > 0.8 ? (1 - k) / 0.2 : 1); pos += Math.pow(1 - k, 1.35); } });
    return give(a, 'it slows to a stop');
  }
  if (id === 'under' || id === 'soft') {
    const a = Math.max(S(from), S(beatNear(M, want - Math.min(long * 0.4, M.beat * (id === 'under' ? 8 : 6))))); open(a);
    out.forEach((o) => {
      if (id === 'soft') { fade(o, a, N); return; }
      let y = o[a - z], q = y; for (let i = a; i < N; i++) { const k = (i - a) / (N - a), f = 1 - Math.exp(-2 * Math.PI * 16000 * Math.pow(0.012, Math.min(1, k * 1.35)) / sr); y += f * (o[i - z] - y); q += f * (y - q); o[i - z] = lerp(o[i - z], q, Math.min(1, k * 12)); }
      fade(o, a + Math.round((N - a) * 0.45), N, 0.8);
    });
    return give(a, id === 'under' ? 'it goes under water' : 'a fade that starts on the beat');
  }
  const t = S(beatNear(M, want, true)), a = t - S(0.012), e = S(0.012); open(a - e); // beat: the whole last beat, then silence where the next one would be
  for (const o of out) { for (let i = 0; i < e; i++) o[a - 1 - i - z] *= i / e; o.fill(0, a - z); }
  return give(a - e, 'it stops just before a beat');
}
/** Where the song is quietest in the beat before the join, on a whole frame: there two readings of one file may meet unheard. first, last: frames. */
function quiet(M, t0, frame, first, last) { let best = first, low = Infinity; for (let k = first; k <= last; k++) { const i = Math.round((t0 + k * frame) * M.fps), v = (M.rms[i] || 0) + (M.rms[i - 1] || 0); if (v < low) { low = v; best = k; } } return best; }

/** 32-bit float WAV (format 3): nothing is rounded, nothing clips. */
function wav(ch, sr) {
  const C = ch.length, n = ch[0].length, b = new ArrayBuffer(58 + n * C * 4), v = new DataView(b), w = (at, t) => { for (let i = 0; i < t.length; i++) v.setUint8(at + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 50 + n * C * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 18, true); v.setUint16(20, 3, true); v.setUint16(22, C, true); v.setUint32(24, sr, true); v.setUint32(28, sr * C * 4, true); v.setUint16(32, C * 4, true); v.setUint16(34, 32, true); v.setUint16(36, 0, true);
  w(38, 'fact'); v.setUint32(42, 4, true); v.setUint32(46, n, true); w(50, 'data'); v.setUint32(54, n * C * 4, true);
  for (let c = 0; c < C; c++) for (let i = 0, at = 58 + c * 4; i < n; i++, at += C * 4) v.setFloat32(at, ch[c][i], true);
  return new Uint8Array(b);
}
module.exports = { IDS, read, end, join, alike, quiet, wav };
