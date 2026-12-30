'use strict';
/**
 * The maths of the sound endings (proposal). Pure: Float32Array channels in, Float32Array channels out. No Premiere, no Web Audio.
 * A song is { sr, ch: [L, R] }. read(song) finds the beat and the real end once; end(song, map, seconds, id) gives { ch, from, note }:
 * exactly `seconds` long, untouched before `from` (seconds). What is after `from` is the only new sound.
 */
(function (root) {
  const HOP = 256, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mono = (s) => { const n = s.ch[0].length, o = new Float32Array(n); for (const c of s.ch) for (let i = 0; i < n; i++) o[i] += c[i] / s.ch.length; return o; };
  const lowpass = (x, sr, hz) => { const a = 1 - Math.exp(-2 * Math.PI * hz / sr), o = new Float32Array(x.length); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); o[i] = y; } return o; };

  /** Loudness of five bands every HOP samples, the rises in them, the beat, and where the music really ends. */
  function read(s) {
    const m = mono(s), sr = s.sr, n = Math.floor(m.length / HOP), fps = sr / HOP, lp = [150, 500, 1600, 5000].map((f) => lowpass(m, sr, f)), B = 5, f = new Float32Array(n * B), rise = new Float32Array(n);
    for (let k = 0; k < n; k++) for (let b = 0; b < B; b++) { let e = 0; for (let i = k * HOP; i < (k + 1) * HOP; i++) { const v = (b < 4 ? lp[b][i] : m[i]) - (b ? lp[b - 1][i] : 0); e += v * v; } f[k * B + b] = Math.log10(1e-6 + e / HOP); if (k) rise[k] += Math.max(0, f[k * B + b] - f[(k - 1) * B + b]); }
    let peak = 0; const rms = new Float32Array(n); for (let k = 0; k < n; k++) { let e = 0; for (let i = k * HOP; i < (k + 1) * HOP; i++) e += m[i] * m[i]; rms[k] = Math.sqrt(e / HOP); peak = Math.max(peak, rms[k]); }
    let last = n - 1; while (last > 0 && rms[last] < peak * 0.006) last--;
    // tempo: how well the rises repeat, 70 to 180 a minute, a little in favour of the middle
    const mean = rise.reduce((a, b) => a + b, 0) / n, r = rise.map((v) => v - mean); let best = null;
    for (let bpm = 70; bpm <= 180; bpm += 0.25) { const p = fps * 60 / bpm; let c = 0, w = 0; for (const mul of [1, 2, 4]) for (let k = 0; k + p * mul + 1 < n; k += 1) { const x = k + p * mul, i = x | 0; c += r[k] * lerp(r[i], r[i + 1], x - i); w++; } c = c / w * Math.exp(-0.5 * (Math.log2(bpm / 115) / 0.9) ** 2); if (!best || c > best.c) best = { c, p, bpm }; }
    let ph = 0, top = -1; for (let o = 0; o < best.p; o += 0.5) { let v = 0; for (let x = o; x < last; x += best.p) v += rise[Math.round(x)] || 0; if (v > top) { top = v; ph = o; } }
    return { sr, fps, n, B, f, rise, rms, peak, beat: best.p / fps, phase: ph / fps, bpm: best.bpm, end: (last + 1) / fps };
  }
  const beatNear = (M, t, dir = 0) => { const k = (t - M.phase) / M.beat; return M.phase + (dir < 0 ? Math.floor(k + 1e-6) : Math.round(k)) * M.beat; };
  /** How alike the music is around two times (0..1): the shape of the five bands over two beats each side. */
  function alike(M, a, b) {
    const w = Math.round(M.beat * 2 * M.fps), A = Math.round(a * M.fps), Z = Math.round(b * M.fps); if (Math.min(A, Z) - w < 0 || Math.max(A, Z) + w >= M.n) return -1;
    let d = 0, c = 0; for (let k = -w; k < w; k++) for (let i = 0; i < M.B; i++) { d += Math.abs(M.f[(A + k) * M.B + i] - M.f[(Z + k) * M.B + i]); c++; } return 1 / (1 + 2 * d / c);
  }
  /** The best moment to leave the song and come back to it for its own ending. Whole beats are taken out (or played again), so it stays in time. */
  function join(M, want) {
    const need = M.end - want, k0 = Math.round(need / M.beat); let best = null;
    if (Math.abs(need) < M.beat / 2) return { from: M.end, to: M.end, k: 0, s: 1 };
    for (const k of [k0, k0 - 1, k0 + 1]) { if (!k) continue; const D = k * M.beat, hi = (D > 0 ? M.end - D : M.end) - M.beat * 6, lo = Math.max(M.beat * 4, D < 0 ? -D + M.beat * 3 : 0);
      for (let t = beatNear(M, hi, -1); t > lo; t -= M.beat) { const v = alike(M, t, t + D); if (v < 0) continue; const s = v - 0.03 * Math.abs(k - need / M.beat) - 0.0004 * (hi - t); if (!best || s > best.s) best = { from: t, to: t + D, k, s, v }; } }
    return best;
  }
  /** Within 12 ms: the shift that puts the two waves on top of each other. */
  function align(x, a, b, sr) { const r = Math.round(sr * 0.012), w = Math.round(sr * 0.03); let best = 0, top = -Infinity; for (let o = -r; o <= r; o++) { let c = 0; for (let i = -w; i < w; i += 2) c += (x[a + i] || 0) * (x[b + o + i] || 0); if (c > top) { top = c; best = o; } } return best; }
  /** A room: noise that dies away, darker as it does. The same numbers every time. */
  function room(x, sr, sec, seed) {
    const n = x.length + Math.round(sr * sec), o = new Float32Array(n); let q = seed; const rnd = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296 * 2 - 1; };
    const taps = Math.round(sec * 900); // sparse velvet noise: as dense as a hall, and fast
    for (let t = 0; t < taps; t++) { const at = (t + (rnd() + 1) / 2) / taps * sec, g = Math.sign(rnd()) * Math.pow(10, -3 * at / sec), d = Math.round(at * sr), a = 1 - Math.exp(-2 * Math.PI * (700 + 6500 * Math.exp(-3 * at / sec)) / sr); let y = 0; for (let i = 0; i < x.length; i++) { y += a * (x[i] - y); o[d + i] += y * g; } }
    return o;
  }
  const fade = (c, from, to, pow = 1) => { for (let i = Math.max(0, from); i < c.length; i++) c[i] *= i >= to ? 0 : Math.pow(Math.cos((i - from) / (to - from) * Math.PI / 2), 2 * pow); };
  const rmsOf = (x, a, b) => { let e = 0; for (let i = a; i < b; i++) e += (x[i] || 0) ** 2; return Math.sqrt(e / Math.max(1, b - a)); };

  function end(s, M, want, id) {
    const sr = s.sr, N = Math.round(want * sr), src = s.ch, len = src[0].length, S = (t) => Math.round(t * sr), out = src.map((c) => { const o = new Float32Array(N); o.set(c.subarray(0, Math.min(N, len))); return o; });
    const say = (from, note) => { for (const c of out) { const k = Math.min(N, S(0.006)); for (let i = 0; i < k; i++) c[N - 1 - i] *= i / k; } return { ch: out, from, note }; };
    if (id === 'none') { return { ch: out, from: want, note: 'cut where it is' }; }
    if (id === 'real') {
      const j = join(M, want); if (!j) return null; if (!j.k) return say(want, 'the song ends here by itself');
      const a = S(j.from), b = S(j.to), m = mono(s), o = align(m, a, b, sr), x = Math.min(S(0.03), S(M.beat / 4)); // equal power, just before the beat, so its hit is whole
      for (let c = 0; c < out.length; c++) for (let i = a - x; i < N; i++) { const k = clamp((i - a + x) / x, 0, 1), v = src[c][b + o + i - a] || 0; out[c][i] = k >= 1 ? v : (src[c][i] || 0) * Math.cos(k * Math.PI / 2) + v * Math.sin(k * Math.PI / 2); }
      const stop = j.from + M.end - j.to; for (const c of out) fade(c, N - S(Math.min(1.2, Math.max(0.05, stop > want ? 1.2 : 0.05))), N);
      return Object.assign(say(j.from, `${Math.abs(j.k)} beats ${j.k > 0 ? 'taken out' : 'played again'}`), { off: stop - want, to: j.to, alike: j.v });
    }
    if (len < N) return null; // these need the song to go on until there
    if (id === 'ring' || id === 'freeze') {
      const tail = clamp(want * 0.12, 1.6, 3.4), near = beatNear(M, want - tail); let hit = near, top = -1; for (let k = -3; k <= 1; k++) { const t = near + k * M.beat, i = Math.round(t * M.fps); if (t < M.beat * 2) continue; const v = Math.max(...M.rise.subarray(Math.max(0, i - 3), i + 4)) * (0.6 + M.rms[i + 4] / M.peak); if (v > top) { top = v; hit = t; } }
      const a = S(hit), dry = S(Math.min(0.32, M.beat * 0.6)), cut = a + dry, left = (N - a) / sr;
      out.forEach((o, c) => {
        const wet = new Float32Array(N - a);
        if (id === 'ring') { const p = src[c].slice(a, cut); for (let i = 0; i < S(0.02); i++) p[p.length - 1 - i] *= i / S(0.02); const r = room(p, sr, left, 77 + c * 1000); wet.set(r.subarray(0, wet.length)); }
        else { const g = S(0.22), st = a + S(0.05); let q = 11 + c * 7; for (let at = 0; at < wet.length; at += g >> 2) { q = (q * 1664525 + 1013904223) >>> 0; const from = st + Math.floor(q / 4294967296 * S(0.1)); for (let i = 0; i < g && at + i < wet.length; i++) wet[at + i] += (src[c][from + i] || 0) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / g)) * 0.5; } }
        const lvl = rmsOf(src[c], a, cut), w = rmsOf(wet, S(0.05), S(0.4)), g = w ? lvl * (id === 'ring' ? 0.42 : 0.8) / w : 0, x = S(id === 'ring' ? 0.05 : 0.12);
        for (let i = a; i < N; i++) { const k = i - a, d = i < cut - x ? 1 : i < cut ? Math.cos((i - cut + x) / x * Math.PI / 2) : 0, on = id === 'ring' ? clamp(k / S(0.02), 0, 1) : clamp((i - cut + x) / x, 0, 1); o[i] = o[i] * d + wet[k] * g * on; }
        fade(o, id === 'ring' ? Math.max(cut, N - S(left * 0.6)) : cut, N, id === 'ring' ? 0.7 : 1);
      });
      return say(hit, id === 'ring' ? 'the last hit rings in a hall' : 'the last chord is held');
    }
    if (id === 'echo') {
      const p = M.beat > 0.55 ? M.beat / 2 : M.beat, reps = clamp(Math.round(want * 0.1 / p), 4, 7), a0 = beatNear(M, want - p * (reps + 1), -1), a = S(a0), g = S(p);
      out.forEach((o, c) => { let x = src[c].slice(a, a + g); const e = S(0.008); for (let i = 0; i < e; i++) { x[i] *= i / e; x[x.length - 1 - i] *= i / e; } o.fill(0, a + g); for (let r = 1, at = a + g; at < N; r++, at += g) { x = lowpass(x, sr, 6500 * Math.pow(0.72, r)); const q = Math.pow(0.66, r); for (let i = 0; i < g && at + i < N; i++) o[at + i] = x[i] * q * 1.25; } for (let i = 0; i < e; i++) o[a + g - 1 - i] *= i / e; });
      return say(a0 + p, 'the last beat goes away in time');
    }
    if (id === 'tape') {
      const d = clamp(M.beat * 3, 1.1, 1.9), a0 = Math.max(0, beatNear(M, want - d)), a = S(a0), n = N - a;
      out.forEach((o, c) => { let pos = a; for (let i = 0; i < n; i++) { const k = i / n, q = pos | 0; o[a + i] = lerp(src[c][q] || 0, src[c][q + 1] || 0, pos - q) * (k > 0.8 ? 1 - (k - 0.8) / 0.2 : 1); pos += Math.pow(1 - k, 1.35); } });
      return say(a0, 'the tape slows to a stop');
    }
    if (id === 'under' || id === 'soft') {
      const d = Math.min(want * 0.4, M.beat * (id === 'under' ? 8 : 6)), a0 = Math.max(0, beatNear(M, want - d)), a = S(a0);
      out.forEach((o) => { if (id === 'under') { let y = 0, z = 0; for (let i = a; i < N; i++) { const k = (i - a) / (N - a), f = 1 - Math.exp(-2 * Math.PI * 16000 * Math.pow(0.012, Math.min(1, k * 1.35)) / sr); if (i === a) y = z = o[i]; y += f * (o[i] - y); z += f * (y - z); o[i] = lerp(o[i], z, Math.min(1, k * 12)); } fade(o, a + Math.round((N - a) * 0.45), N, 0.8); } else fade(o, a, N, 1); });
      return say(a0, id === 'under' ? 'it goes under water' : 'a fade that starts on the beat');
    }
    if (id === 'beat') { // the whole last beat, then silence, where the next one would be
      const t = beatNear(M, want, -1), a = S(t) - S(0.012); out.forEach((o) => { for (let i = 0; i < S(0.012); i++) o[a - i] *= i / S(0.012); o.fill(0, a); }); return say(t, 'it stops just before a beat');
    }
    return null;
  }
  const api = { read, end, join, alike };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SOUND = api;
})(typeof self !== 'undefined' ? self : this);
