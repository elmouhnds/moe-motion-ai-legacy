'use strict';
/** A small song made of numbers (no recording, no licence): 116 bpm, intro, two verses, a chorus, and a real ending. song(sr) -> { sr, ch } */
(function (root) {
  function song(sr) {
    const bpm = 116, q = 60 / bpm, bars = 34, end = bars * 4 * q + 4.5, n = Math.round(end * sr), L = new Float32Array(n), R = new Float32Array(n), hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let z = 5; const rnd = () => { z = (z * 1664525 + 1013904223) >>> 0; return z / 2147483648 - 1; };
    const put = (t, d, g, pan, fn) => { const a = Math.round(t * sr), c = Math.round(d * sr), l = g * (1 - pan) , r = g * (1 + pan); for (let i = 0; i < c && a + i < n; i++) { const v = fn(i / sr, i); L[a + i] += v * l; R[a + i] += v * r; } };
    const pluck = (t, m, g, pan, d = 0.9) => { const w = 2 * Math.PI * hz(m); put(t, d, g, pan, (x) => (Math.sin(w * x) + 0.45 * Math.sin(2 * w * x) * Math.exp(-6 * x) + 0.22 * Math.sin(3 * w * x) * Math.exp(-11 * x)) * Math.exp(-4.2 * x) * Math.min(1, x * 400)); };
    const pad = (t, d, m, g) => { const w = 2 * Math.PI * hz(m); put(t, d, g, 0, (x) => (Math.sin(w * x) + Math.sin(w * 1.004 * x + 1) + 0.3 * Math.sin(2 * w * x)) * Math.min(1, x * 5) * Math.min(1, (d - x) * 5)); };
    const kick = (t, g) => put(t, 0.32, g, 0, (x) => Math.sin(2 * Math.PI * (48 * x + 9 * (1 - Math.exp(-28 * x)))) * Math.exp(-9 * x));
    const clap = (t, g) => { let y = 0; put(t, 0.2, g, 0, (x) => { const v = rnd(); y += 0.5 * (v - y); return (v - y) * Math.exp(-20 * x); }); };
    const hat = (t, g) => { let y = 0; put(t, 0.05, g, 0.25, (x) => { const v = rnd(); y += 0.75 * (v - y); return (v - y) * Math.exp(-75 * x); }); };
    const bass = (t, m, g) => { const w = 2 * Math.PI * hz(m); put(t, q * 0.48, g, 0, (x) => (Math.sin(w * x) + 0.35 * Math.sin(2 * w * x)) * Math.min(1, x * 200) * Math.min(1, (q * 0.48 - x) * 80) * Math.exp(-1.5 * x)); };
    const CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], TUNE = [76, 72, 69, 72, 74, 72, 71, 67], HIGH = [81, 79, 76, 79, 84, 81, 79, 76];
    for (let b = 0; b < bars; b++) {
      const t = b * 4 * q, c = CH[b % 4], drums = b >= 4 && !(b >= 18 && b < 20), big = (b >= 12 && b < 18) || (b >= 24 && b < 32), out = b >= 32;
      if (out) { if (b === 32) { [[0, 57], [1, 60], [2, 62], [3, 64]].forEach(([k, m]) => { pluck(t + k * q, m + 12, 0.2, 0, 1.2); bass(t + k * q, m - 24, 0.22); kick(t + k * q, 0.5); clap(t + (k + 0.5) * q, 0.12); }); } else { [45, 57, 60, 64, 69, 76].forEach((m, i) => { const w = 2 * Math.PI * hz(m); put(t, 5, 0.13, (i - 2.5) * 0.1, (x) => (Math.sin(w * x) + 0.3 * Math.sin(2 * w * x)) * Math.exp(-1.05 * x) * Math.min(1, x * 300)); }); kick(t, 0.7); clap(t, 0.3); } continue; }
      c.forEach((m) => pad(t, 4 * q, m, big ? 0.045 : 0.032));
      for (let e = 0; e < 8; e++) { pluck(t + e * q / 2, (big ? HIGH : TUNE)[(e + (b % 2) * 3) % 8] + (b % 4 === 3 && e > 5 ? -1 : 0), big ? 0.12 : 0.1, e % 2 ? 0.3 : -0.3); if (drums) { hat(t + e * q / 2, e % 2 ? 0.16 : 0.09); if (e !== 3) bass(t + e * q / 2, c[0] - 24, 0.2); } }
      if (drums) for (let k = 0; k < 4; k++) { if (big || k !== 3) kick(t + k * q, 0.55); if (k % 2) clap(t + k * q, 0.28); }
    }
    let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(L[i]), Math.abs(R[i])); for (let i = 0; i < n; i++) { L[i] *= 0.85 / top; R[i] *= 0.85 / top; }
    return { sr, ch: [L, R], bpm };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { song }; else root.SONG = { song };
})(typeof self !== 'undefined' ? self : this);
