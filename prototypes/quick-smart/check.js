'use strict';
/** node check.js [folder] : every ending at many lengths, read by numbers. Fails on a wrong length, a changed start, a click, silence or a loud peak. */
const S = require('./sound.js'), { song } = require('./song.js'), fs = require('fs'), out = process.argv[2], s = song(32000), t0 = Date.now(), M = S.read(s), bad = [];
console.log(`beat ${M.bpm} (made at ${s.bpm}) · phase ${M.phase.toFixed(3)} · ends ${M.end.toFixed(2)} of ${(s.ch[0].length / s.sr).toFixed(2)} · read in ${Date.now() - t0} ms`);
if (Math.abs(M.bpm - s.bpm) > 0.6) bad.push('tempo');
const jump = (c, a, b) => { let m = 0; for (let i = Math.max(2, a); i < b; i++) m = Math.max(m, Math.abs(c[i] - 2 * c[i - 1] + c[i - 2])); return m; }, own = jump(s.ch[0], 0, s.ch[0].length);
const ids = ['real', 'ring', 'freeze', 'echo', 'tape', 'under', 'soft', 'beat'], worst = {}; let far = 0, like = 1;
for (const id of ids) for (const T of [12, 15, 20, 27.3, 30, 41.7, 45, 60, 80]) {
  const t = Date.now(), r = S.end(s, M, T, id); if (!r) { if (id === 'real' || T < 70) bad.push(`${id} ${T}: none`); continue; } const ms = Date.now() - t, N = Math.round(T * s.sr);
  if (r.ch[0].length !== N) bad.push(`${id} ${T}: length`);
  const f = Math.floor((r.from - 0.05) * s.sr); for (let i = 0; i < Math.min(f, s.ch[0].length); i += 7) if (r.ch[0][i] !== s.ch[0][i]) { bad.push(`${id} ${T}: changed before ${r.from.toFixed(2)}`); break; }
  const j = jump(r.ch[0], f, N); if (j > own * 1.15) bad.push(`${id} ${T}: click ${j.toFixed(3)} > ${own.toFixed(3)}`);
  const top = r.ch[0].reduce((m, v) => Math.max(m, Math.abs(v)), 0); if (top > 1) bad.push(`${id} ${T}: peak ${top.toFixed(2)}`); if (Math.abs(r.ch[0][N - 1]) > 0.002) bad.push(`${id} ${T}: does not end in silence`);
  if (r.ch[0].some((v) => !isFinite(v))) bad.push(`${id} ${T}: not a number`);
  worst[id] = Math.max(worst[id] || 0, ms); if (r.off !== undefined) { far = Math.max(far, Math.abs(r.off)); like = Math.min(like, r.alike); }
  if (out && (T === 30 || T === 80)) { const b = Buffer.alloc(44 + N * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + N * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(s.sr, 24); b.writeUInt32LE(s.sr * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(N * 4, 40); for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r.ch[c][i])) * 32767), 44 + i * 4 + c * 2); fs.writeFileSync(`${out}/${id}-${T}.wav`, b); }
}
console.log('slowest, ms', JSON.stringify(worst)); console.log(`real ending: at most ${far.toFixed(2)} s from the place asked for · least alike join ${like.toFixed(2)}`);
bad.forEach((x) => console.log(' x', x)); console.log(bad.length ? `${bad.length} findings` : 'all ok'); process.exitCode = bad.length ? 1 : 0;
