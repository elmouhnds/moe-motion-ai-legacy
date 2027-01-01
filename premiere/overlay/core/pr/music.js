'use strict';
/**
 * An ending for the selected song, made of the song itself (v1.45, docs/features/QUICK_SMART.md). The link says which file and where; this page
 * reads it, features/music/sound.js makes only what is new, and that goes after the song as a sound file of its own. The song's file is only read.
 *   finish(app, id)   id: 'fit' (to the end of the picture) or 'e-real', 'e-ring' ... (where the playhead is, else at the clip's end)
 */
const S = require('../../features/music/sound');
const oops = (code, message) => Object.assign(new Error(message), { code });
const NAMES = { fit: 'Fit to Picture', 'e-real': 'Real Ending', 'e-ring': 'Hit and Ring', 'e-echo': 'Echo Out', 'e-tape': 'Tape Stop', 'e-beat': 'Stop on Beat', 'e-under': 'Under Water', 'e-hold': 'Held Chord', 'e-soft': 'Soft Fade' };
const MOST = 600 * 1024 * 1024, LONGEST = 20 * 60, KEEP = 120000, RATE = 48000;
let kept = null, drop = null; // the last song, for the next ending of it

async function decode(bytes) { const b = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), a = await new OfflineAudioContext(2, 1, RATE).decodeAudioData(b); return { sr: a.sampleRate, ch: Array.from({ length: Math.min(2, a.numberOfChannels) }, (_, i) => a.getChannelData(i)) }; }
async function songOf(app, path) {
  const f = app.services.platform.fs; clearTimeout(drop); drop = setTimeout(() => { kept = null; }, KEEP); if (drop.unref) drop.unref();
  const stamp = f.mtime ? f.mtime(path) : 0; if (kept && kept.path === path && kept.stamp === stamp) return kept;
  kept = null; let bytes; try { bytes = f.readBytes(path); } catch (e) { throw oops('UNREAD', 'The song’s file could not be opened'); }
  if (bytes.length > MOST) throw oops('UNREAD', 'This file is too big to read here');
  let s; try { s = await (app.decode || decode)(bytes); } catch (e) { throw oops('UNREAD', 'This sound file cannot be read here. Use a WAV or an MP3 of it'); }
  if (s.ch[0].length > LONGEST * s.sr) throw oops('UNREAD', 'This is longer than 20 minutes'); const M = S.read(s); if (!M) throw oops('UNREAD', 'This file is silent');
  return (kept = { path, stamp, s, M });
}
/** Where the new part starts, on a frame of the sequence, and its samples. song: the link's answer. Pure. */
function make(s, M, song, id) {
  const { in: from, frame, length } = song, want = from + song.want, r = S.end(s, M, { from, want }, id === 'fit' ? 'real' : id.slice(2)); if (!r) return null;
  // the cut: between where the new part starts and where it leaves the song, as quiet as can be, inside the clip
  const last = Math.min(Math.floor((r.join - 0.04 - from) / frame + 1e-6), Math.round(length / frame) - 1), first = Math.max(1, Math.min(Math.ceil((r.at - from) / frame - 1e-6), last - Math.round(M.beat / frame))); if (last < first) return null;
  const k = S.quiet(M, from, frame, first, last), cut = k * frame, n = Math.round((song.want - cut) * s.sr), a = Math.round((from + cut) * s.sr), z = Math.round(r.at * s.sr);
  return { cut, note: r.note, ch: r.ch.map((c, i) => { const o = new Float32Array(n); if (a < z) o.set(s.ch[i].subarray(a, Math.min(z, a + n))); o.set(c.subarray(Math.max(0, a - z), Math.max(0, a - z) + n - Math.max(0, z - a)), Math.max(0, z - a)); return o; }) }; // before it, the song itself
}
/** Beside the project, so it goes where the project goes; where that cannot be written, MOE Quick's own folder. */
function save(app, song, name, bytes) {
  const f = app.services.platform.fs, sep = song.path.indexOf('\\') >= 0 ? '\\' : '/', title = song.path.split(/[\\/]/).pop().replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} _().-]/gu, '').trim().slice(0, 60) || 'Music';
  const at = (dir) => { for (let i = 1; i < 500; i++) { const p = [dir, 'MOE Music', `${title} - ${name}${i > 1 ? ` ${i}` : ''}.wav`].join(sep); if (!f.exists(p)) { f.writeBytes(p, bytes); return p; } } throw new Error('full'); };
  const home = String(song.project || '').replace(/^\\\\\?\\/, '').replace(/[\\/][^\\/]*$/, '');
  if (/^([a-z]:[\\/]|\\\\|\/)/i.test(home)) try { return at(home); } catch (e) { /* not writable */ }
  try { return at(f.dataDir); } catch (e) { throw oops('UNSAVED', 'The new sound file could not be written'); }
}
async function finish(app, id) {
  const L = app.services.link, name = NAMES[id], song = await L.call('music', { step: 'song', fit: id === 'fit' });
  const slow = setTimeout(() => app.toast('Listening to the song…', 60000, 'info'), 400);
  try {
    const { s, M } = await songOf(app, song.path); if (song.in >= M.end - 1) throw oops('NOTHING', 'There is no music left in the file here');
    const m = make(s, M, song, id); if (!m) throw oops('NOTHING', song.in + song.want > M.end && id !== 'e-real' && id !== 'fit' ? 'The song is over before that. Real Ending or Fit to Picture can make it longer' : 'Too short here: it needs some seconds of the song before the end');
    const path = save(app, song, name, S.wav(m.ch, s.sr)), r = await L.call('music', { step: 'finish', path, track: song.track, start: song.start, cut: m.cut, want: song.want });
    return { undo: r.undo, note: `${m.note} · its sound file stays in the project` };
  } finally { clearTimeout(slow); }
}
module.exports = { finish, make, save, NAMES, forget: () => { kept = null; } };
