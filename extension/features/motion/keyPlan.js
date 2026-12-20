'use strict';
/**
 * v1.20 key timing tools (docs/features/KEY_TIMING.md — the owner chose all four):
 *   toPlayhead    the selected keys move together so the first one sits on the playhead
 *   spaceEvenly   the selected keys keep the first and the last time; the ones between land at equal steps
 *   offset        the selected keys move N frames later (or earlier)
 *   randomOffsets each selected layer starts a random number of frames later, the same every time for one seed
 *
 * Pure. A snapshot is what the host's keys.snapshot returns and keys.rebuild writes: [{ t, v, ei, eo, it, ot, inTan,
 * outTan }]. Every key keeps its value, ease, interpolation and tangents; only its time changes, and every new time is
 * on the comp's frame grid (core/framegrid). A move that would land on a key that is not moving, merge two moving keys
 * or go before the comp starts is refused BEFORE anything is written — never a silent merge.
 */
const FG = require('../../core/framegrid');

const clone = (x) => JSON.parse(JSON.stringify(x));
const fmt = (t) => `${(Math.round(t * 100) / 100).toFixed(2)} s`;

/** 0-based indexes of the keys that move: the selected ones (1-based, as After Effects counts), or all of them. */
function picked(snapshot, sel) {
  const all = snapshot.map((_, i) => i);
  if (!sel || !sel.length) return all;
  return sel.map((n) => n - 1).filter((i) => i >= 0 && i < snapshot.length).sort((a, b) => a - b);
}

/** Apply new times to the picked keys; refuse a collision. → { ok, snapshot, moved } | { ok: false, error } */
function retime(snapshot, idx, timeOf, fd) {
  const moving = new Set(idx);
  const out = snapshot.map((k, i) => (moving.has(i) ? Object.assign(clone(k), { t: FG.snap(timeOf(k, i), fd) }) : clone(k)));
  for (const i of idx) if (out[i].t < -1e-6) return { ok: false, error: `a key would go before the comp starts (${fmt(out[i].t)})` };
  const sorted = out.map((k, i) => ({ t: k.t, i })).sort((a, b) => a.t - b.t);
  for (let n = 1; n < sorted.length; n++) {
    if (sorted[n].t - sorted[n - 1].t < fd * 0.5) {
      const a = sorted[n - 1].i, b = sorted[n].i;
      const still = !moving.has(a) ? a : !moving.has(b) ? b : -1;
      return { ok: false, error: still >= 0 ? `a key would land on the key at ${fmt(out[still].t)}, which is not selected` : 'two keys would land on the same frame' };
    }
  }
  const moved = idx.filter((i) => Math.abs(out[i].t - snapshot[i].t) > 1e-6).length;
  return { ok: true, snapshot: sorted.map((s) => out[s.i]), moved };
}

function toPlayhead(snapshot, sel, at, fd) {
  if (!snapshot || !snapshot.length) return { ok: false, error: 'no keys' };
  const idx = picked(snapshot, sel);
  if (!idx.length) return { ok: false, error: 'no keys' };
  const d = FG.snap(at, fd) - snapshot[idx[0]].t;
  if (Math.abs(d) < fd * 0.5) return { ok: false, error: 'already at the playhead' };
  return Object.assign(retime(snapshot, idx, (k) => k.t + d, fd), { shift: d });
}

function spaceEvenly(snapshot, sel, fd) {
  if (!snapshot) return { ok: false, error: 'no keys' };
  const idx = picked(snapshot, sel);
  if (idx.length < 3) return { ok: false, error: 'three keys at least (the first and the last stay)' };
  const t0 = snapshot[idx[0]].t, t1 = snapshot[idx[idx.length - 1]].t;
  const between = snapshot.findIndex((k, i) => !idx.includes(i) && k.t > t0 && k.t < t1);
  if (between >= 0) return { ok: false, error: `the key at ${fmt(snapshot[between].t)} is between them but not selected — select a run of keys` };
  const step = (t1 - t0) / (idx.length - 1);
  if (step < fd) return { ok: false, error: 'too many keys for that span — they would share frames' };
  const pos = new Map(idx.map((i, n) => [i, n]));
  const r = retime(snapshot, idx, (k, i) => t0 + pos.get(i) * step, fd);
  if (r.ok && !r.moved) return { ok: false, error: 'already evenly spaced' };
  return Object.assign(r, { step });
}

function offset(snapshot, sel, frames, fd) {
  if (!snapshot || !snapshot.length) return { ok: false, error: 'no keys' };
  const f = Math.round(Number(frames) || 0);
  if (!f) return { ok: false, error: '0 frames changes nothing' };
  const idx = picked(snapshot, sel);
  if (!idx.length) return { ok: false, error: 'no keys' };
  return Object.assign(retime(snapshot, idx, (k) => k.t + f * fd, fd), { frames: f });
}

/** A hash in [0, 1) for (seed, key) — per-item randomness from a hash, never a seeded generator's first value. */
function hash01(seed, key) {
  let h = 2166136261 ^ (Number(seed) >>> 0);
  const s = String(key);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/**
 * layers: [{ id, name, startTime }] → [{ layerId, name, from, startTime, frames }]. Each layer moves 0…range frames
 * later (range negative: earlier), its own amount from the seed and its id — so the same seed gives the same result,
 * whatever order the layers were selected in. The smallest offset is made 0, so the earliest layer stays put.
 */
function randomOffsets(layers, range, seed, fd) {
  const r = Math.round(Number(range) || 0);
  const raw = layers.map((l) => Math.round(hash01(seed, l.id) * Math.abs(r)) * Math.sign(r || 1));
  const base = r >= 0 ? Math.min(...raw) : Math.max(...raw);
  return layers.map((l, i) => {
    const frames = raw[i] - base;
    // relative: a layer that starts between frames keeps its own phase (moved by whole frames, never snapped)
    return { layerId: l.id, name: l.name, from: l.startTime, frames, startTime: Math.round((l.startTime + frames * fd) * 1e6) / 1e6 };
  });
}

module.exports = { picked, toPlayhead, spaceEvenly, offset, randomOffsets, hash01 };
