'use strict';
/**
 * v1.24 Tool Check (docs/features/TOOL_CHECK.md — the owner approved it on 2026-12-22): the 21 tools made since v1.14, and
 * since v1.27 the three that take a number in MOE Quick (docs/features/QUICK_NUMBERS.md), since v1.35 Entry, v1.41 Wiggle and since v1.47 the Director's two: 28,
 * proven INSIDE After Effects. The Self-Test and the Tile Test do not cover them; until this report comes back from a
 * real After Effects, nothing may say they work there.
 *
 * One tool = its own temporary comp ("MOE Self-Test Tools", 1920 × 1080, 25 fps, playhead at 1 s), in two passes:
 *   1. Undo      fingerprint → run through the executor (as a click does) → press After Effects' own Edit > Undo and
 *                compare the fingerprint after each press. The fingerprint has values and keys, so a tool that only
 *                changes a value is measured too. One press must bring everything back.
 *   2. Result    run it again, then read what After Effects computed — texts after expressions, boxes from
 *                sourceRectAtTime, keys, and the colours on screen through sampleImage — and compare it with what the
 *                tool promises (`what`, the line the card shows).
 * The colours are read by a reader that is first tried on a plain white text (calibrate); if none can read, a tool judged
 * by colours is "unread", never failed.
 * A press After Effects ignores is "Undo not measured", never a pass on Undo and never the tool's failure (v0.99.6).
 * The comp is removed whatever happened, and the user's comp is opened again.
 * v1.38: nine more rows for the pages' bar (BARS): Applied, Update and Remove, asked in the bar's own words (core/traces.js).
 */
const { compare } = require('../../core/updater');
const AM = require('../quickapply/amounts');
const { tracesOf } = require('../../core/traces');

const SCENE = { width: 1920, height: 1080, fps: 25, duration: 8, time: 1 };
const FD = 1 / SCENE.fps, T0 = SCENE.time, CX = SCENE.width / 2, CY = SCENE.height / 2;
const COMP = 'MOE Self-Test Tools', MAX_UNDO = 4;

const TF = (id, mn) => ({ layerId: id, matchNames: ['ADBE Transform Group', mn] });
const POS = 'ADBE Position', OP = 'ADBE Opacity';
const r1 = (x) => Math.round(x * 10) / 10;
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const ok = (detail, numbers) => ({ ok: true, detail, numbers });
const bad = (detail, numbers) => ({ ok: false, detail, numbers });
/** The first complaint, or the good news. */
const judge = (problems, good, numbers) => { const p = problems.filter(Boolean); return p.length ? bad(p[0], numbers) : ok(good, numbers); };

/* ---------- what a check can ask After Effects ---------- */
function helper(services, compId, via) {
  const host = services.host;
  const T = {
    host, compId,
    /** What the panel's Remove / Restore does with the run just made. */
    restore: (id) => services.executor.restore(id),
    /** How large a file After Effects wrote is (0 when it is not there). */
    bytes: (f) => { try { return services.platform.fs.readBytes(f).length; } catch (e) { return 0; } },
    async text(text, o = {}) {
      const r = await host.call('selftest.addText', Object.assign({ compId, text, name: 'ST Text', fontSize: 120, justification: 'center', color: [1, 1, 1], position: [CX, CY] }, o));
      return r.layerId;
    },
    async card(name, pos) {
      const r = await host.call('shapes.insert', { compId, name, label: 11, groupName: 'Card', primitive: { type: 'rect', size: [200, 200], roundness: 24 }, fill: { color: [1, 0.416, 0.239] }, stroke: null, position: pos });
      return r.layerId;
    },
    async select(ids, prop) {
      await host.call('layers.setSelection', { items: [{ compId, layerIds: ids, mode: 'set' }] });
      if (prop) await host.call('selftest.selectProp', { compId, layerId: ids[0], matchNames: ['ADBE Transform Group', prop] });
    },
    async keys(id, mn, list) { await host.call('keys.write', { compId, label: 'MOE: Tool Check Keys', items: [{ address: TF(id, mn), keys: list.map(([t, v]) => ({ t, v })) }] }); },
    /** [{ address, time }] → the values After Effects computes there (after expressions). */
    async values(items) { const r = await host.call('props.values', { compId, items }); return r.items.map((x) => { if (x.error) throw new Error(x.error); return x.value; }); },
    async at(address, times) { return T.values(times.map((time) => ({ address, time }))); },
    async read(layerId, times, points) { return (await host.call('selftest.readText', { compId, layerId, times, points: points || [], via: via || 'comp' })).samples; },
    async box(layerId, time) { const r = await host.call('layers.bounds', { compId, layerIds: [].concat(layerId), times: [time === undefined ? T0 : time] }); return r.layers.map((l) => { if (l.error) throw new Error(`${l.name}: ${l.error}`); return l.boxes[0]; }); },
    async layers() { return (await host.call('layers.describe', { compId })).layers; },
    async snapshot(id, mn) { return (await host.call('keys.snapshot', { compId, items: [{ address: TF(id, mn) }] })).items[0].snapshot; }
  };
  return T;
}

/* Words and letters of one width (all H), so where each one is follows from the measured box: no font metric is guessed. */
const WORDS = 'HHHH HHHH HHHH', LETTERS = 'HHHHHHHHH';
/** A small box in the middle of part k of n of a text's box. */
const part = (rect, n, k) => [rect[0] + (rect[2] * (k + 0.5)) / n, rect[1] + rect[3] / 2, rect[2] * 0.05, rect[3] * 0.35];
const one = (setup) => async (T) => { const id = await setup(T); await T.select([id]); return { id, select: () => T.select([id]) }; };
const words = one((T) => T.text(WORDS));

const cardKeys = async (T, times) => {
  const id = await T.card('ST Card', [CX, CY]);
  const list = times.map((t, i) => [t, [CX - 300 + i * 200, CY]]);
  await T.keys(id, POS, list);
  await T.select([id], POS);
  return { id, before: await T.snapshot(id, POS), select: () => T.select([id], POS) };
};
/** The keys kept their values (only their times may change). */
const sameValues = (a, b) => (a.length !== b.length ? `${b.length} keys instead of ${a.length}` : a.some((k, i) => k.v.some((v, d) => !near(v, b[i].v[d], 0.01))) ? 'a key changed its value' : '');

/* ---------- the 28 ---------- */
const CHECKS = [
  {
    tool: 'text.title', pixels: true, label: 'Text Title', what: 'The title comes in, holds and leaves on the right frames',
    args: { titleId: 'glide', reveal: 1.2, hold: 1, exit: 0.8 }, setup: words,
    async check(T, s, run, a) {
      const inT = T0 + a.reveal, out = inT + a.hold, end = out + a.exit;
      const rect = (await T.read(s.id, [inT + a.hold / 2]))[0].rect, pts = [0, 1, 2].map((k) => part(rect, 3, k));
      const alpha = (await T.read(s.id, [T0, inT + a.hold / 2, end], pts)).map((x) => x.cells.map((c) => c[3]));
      const it = run.result.items.map((i) => i.got);
      const first = Math.min(...it.map((g) => g.firstKey)), last = Math.max(...it.map((g) => g.lastKey));
      return judge([
        !near(first, T0, FD * 0.6) && `it starts at ${first.toFixed(2)} s instead of ${T0.toFixed(2)} s`,
        !near(last, end, FD * 0.6) && `it ends at ${last.toFixed(2)} s instead of ${end.toFixed(2)} s`,
        Math.max(...alpha[0]) > 0.05 && 'it is already visible on its first frame',
        Math.min(...alpha[1]) < 0.1 && 'part of it is missing while it holds',
        Math.max(...alpha[2]) > 0.05 && 'it is still visible after it left'
      ], `in ${T0} → ${inT} s, out ${out} → ${end} s`, { alpha, first, last });
    }
  },
  {
    tool: 'text.splitLayers', seenIn: 26, since: '1.24.7', label: 'Split Text', what: 'The pieces sit exactly where the text was', args: { by: 'words' },
    setup: async (T) => { const id = await T.text('Make it move'); const before = (await T.box(id))[0]; await T.select([id]); return { id, before, select: () => T.select([id]) }; },
    async check(T, s, run) {
      const ids = run.result.splits[0].out.pieces.map((p) => p.layerId), b = await T.box(ids);
      const u = [Math.min(...b.map((x) => x[0])), Math.min(...b.map((x) => x[1])), Math.max(...b.map((x) => x[2])), Math.max(...b.map((x) => x[3]))];
      const off = Math.max(...u.map((v, i) => Math.abs(v - s.before[i]))), order = b.every((x, i) => !i || x[0] > b[i - 1][0]);
      const src = (await T.layers()).find((l) => l.id === s.id);
      return judge([ids.length !== 3 && `${ids.length} pieces instead of 3`, off > 1.5 && `the pieces are ${r1(off)} px off the original text`, !order && 'the words are not in reading order', src && src.enabled && 'the original text is still visible'], `3 words, at most ${r1(off)} px off`, { off });
    }
  },
  {
    tool: 'text.kashida', label: 'Kashida Stretch', what: 'The word stretches to the length you chose',
    args: { amount: 4, place: 'word', words: 'all', style: 'stretch', duration: 1.2 }, setup: one((T) => T.text('حركة جميلة', { rtl: true })),
    async check(T, s, run, a) {
      const KA = require('../text/kashida'), src = 'حركة جميلة';
      const [p, q] = await T.read(s.id, [T0, T0 + a.duration]), want = KA.stretch(src, a.amount, a.place, a.words);
      return judge([p.text !== src && 'the text already changed on the first frame', q.text !== want && `it reads “${q.text}”, not “${want}”`, !(q.rect[2] > p.rect[2] * 1.05) && `it did not get wider (${r1(p.rect[2])} → ${r1(q.rect[2])} px)`], `${r1(p.rect[2])} → ${r1(q.rect[2])} px wide`, { from: p.rect[2], to: q.rect[2] });
    }
  },
  {
    tool: 'text.onPath', seenIn: 26, pixels: true, label: 'Text on Path', what: 'The text sits on the curve and moves along it', args: { kind: 'arc', bend: 50, motion: 'none' },
    setup: async (T) => { const id = await T.text('HHHHHHHHHHHH', { fontSize: 90 }); await T.select([id]); const rect = (await T.read(id, [T0]))[0].rect; return { id, rect, select: () => T.select([id]) }; },
    async check(T, s, run, a) {
      const TP = require('../text/textPath'), [x, y, w, h] = s.rect, box = { left: x, top: y, width: w, height: h };
      const opt = (set) => T.host.call('selftest.pathOptions', { compId: T.compId, layerId: s.id, set });
      if (!(run.result.items[0].made.path > 0)) return bad('After Effects did not take the path');
      // as the tool left it · moved along by the margin a travel keys · the same text on a closed path (the circle)
      const arc = TP.shape(a.kind, box, { bend: a.bend, cycles: a.cycles }), circle = TP.shape('circle', box), move = w * 0.1;
      const alpha = {};
      for (const [k, where, sh, by, set] of [['still', 'on the curve', arc, 0, null], ['along', 'on the curve after it moved along', arc, move, { first: move }], ['circle', 'on the circle', circle, 0, { first: 0, shape: circle }]]) {
        if (set) await opt(set);
        const S = TP.samples(sh), L = S[S.length - 1].d;
        const want = (side) => [0.1, 0.3, 0.5, 0.7, 0.9].map((f) => { const p = TP.pointAt(sh, (L - w) / 2 + by + w * f, S); return [p.x + side * Math.sin(p.angle) * h * 0.5, p.y - side * Math.cos(p.angle) * h * 0.5, h * 0.35, h * 0.35]; });
        // the ends too: a box just before the first letter and just after the last one is empty
        const past = [-0.04, 1.04].map((f) => { const p = TP.pointAt(sh, (L - w) / 2 + by + w * f, S); return [p.x + Math.sin(p.angle) * h * 0.5, p.y - Math.cos(p.angle) * h * 0.5, h * 0.2, h * 0.2]; });
        const c = (await T.read(s.id, [T0], want(1).concat(past)))[0].cells.map((v) => v[3]), on = c.slice(0, 5).filter((v) => v > 0.1).length;
        alpha[k] = c.map((v) => Math.round(v * 100)).join(' ');
        if (on < 5) return bad(`the letters are ${where} at ${on} of 5 places`, { rect: s.rect.map(r1), alpha, found: await findOnPath(T, s, sh, want) });
        if (Math.max(c[5], c[6]) > 0.1) return bad(`the text is ${where} but not in its place along it`, { rect: s.rect.map(r1), alpha });
      }
      return ok('on the curve, moving along it and on a circle, at 5 of 5 places each', { alpha });
    }
  },
  {
    tool: 'text.highlight', pixels: true, label: 'Highlight Word', what: 'Only the chosen word changes colour', args: { word: 2, count: 1, color: '#00C2FF', pop: 112, duration: 0.5 }, setup: words,
    async check(T, s, run, a) {
      const rect = (await T.read(s.id, [T0]))[0].rect, c = (await T.read(s.id, [T0 + a.duration], [0, 1, 2].map((k) => part(rect, 3, k))))[0].cells;
      const on = c.map((x) => dist(x, hex(a.color)) < dist(x, [1, 1, 1]) && x[3] > 0.05);
      return judge([!on[1] && 'the chosen word kept its colour', (on[0] || on[2]) && 'another word changed colour too', dist(c[1], hex(a.color)) > 0.2 && 'the word is not the colour you chose'], 'word 2 changed, words 1 and 3 did not', { colours: c });
    }
  },
  {
    tool: 'text.rotator', label: 'Word Rotator', what: 'Each word shows for its own time', args: { words: 'one, two, three', hold: 1, trans: 0.4, style: 'slide' }, setup: one((T) => T.text('one')),
    async check(T, s, run, a) {
      const P = a.hold + a.trans, times = [0, 1, 2, 3].map((k) => T0 + P * (k + 0.5)), got = (await T.read(s.id, times)).map((x) => x.text), want = ['one', 'two', 'three', 'one'];
      const k = got.findIndex((x, i) => x !== want[i]);
      return judge([k >= 0 && `at ${times[k].toFixed(2)} s it reads “${got[k]}”, not “${want[k]}”`], `${got.join(' → ')}, ${P.toFixed(1)} s each`, { got });
    }
  },
  {
    tool: 'text.captionBox', label: 'Caption Box', what: 'The box stays around the text when it changes', args: { pad: 24, round: 40, pop: true, duration: 0.4 },
    setup: one((T) => T.text('Hello', { keys: [{ t: 0, text: 'Hello' }, { t: 3, text: 'Hello from MOE' }] })),
    async check(T, s, run, a) {
      const id = run.result.boxes[0].layerId, g = ['ADBE Root Vectors Group', 'name:Box'], times = [2, 4], out = [];
      const size = await T.at({ layerId: id, matchNames: g.concat(['ADBE Vectors Group', 'ADBE Vector Shape - Rect', 'ADBE Vector Rect Size']) }, times);
      const pos = await T.at({ layerId: id, matchNames: g.concat(['ADBE Vector Transform Group', 'ADBE Vector Position']) }, times);
      (await T.read(s.id, times)).forEach(({ rect: r }, i) => out.push(Math.max(Math.abs(size[i][0] - r[2] - 2 * a.pad), Math.abs(size[i][1] - r[3] - 2 * a.pad), Math.abs(pos[i][0] - r[0] - r[2] / 2), Math.abs(pos[i][1] - r[1] - r[3] / 2))));
      const off = Math.max(...out);
      return judge([off > 1 && `the box is ${r1(off)} px off the text`, near(size[0][0], size[1][0], 1) && 'the box did not grow with the longer text'], `${r1(size[0][0])} → ${r1(size[1][0])} px wide with the text`, { off, size });
    }
  },
  {
    tool: 'text.karaoke', pixels: true, label: 'Karaoke Words', what: 'The words light up in reading order', args: { mode: 'fill', color: '#FFB547', duration: 3 }, setup: words,
    async check(T, s, run, a) {
      const rect = (await T.read(s.id, [T0]))[0].rect, times = [T0 + 1.04, T0 + 2.04, T0 + 3.04];
      const lit = (await T.read(s.id, times, [0, 1, 2].map((k) => part(rect, 3, k)))).map((x) => x.cells.map((c) => (dist(c, hex(a.color)) < dist(c, [1, 1, 1]) ? 1 : 0)).join(''));
      const want = ['100', '110', '111'], k = lit.findIndex((x, i) => x !== want[i]), n = (x) => x.split('').map((v, i) => (v === '1' ? i + 1 : 0)).filter(Boolean).join(', ') || 'no word';
      return judge([k >= 0 && `after ${k + 1} s the lit words are ${n(lit[k])}, not ${n(want[k])}`], 'one word each second, first to last', { lit });
    }
  },
  {
    tool: 'text.gradient', pixels: true, label: 'Gradient Text', what: 'Both colours are on the text, first to last letter', args: { from: '#8052FF', to: '#FF5A3C', motion: 'still' }, setup: one((T) => T.text(LETTERS)),
    async check(T, s, run, a) {
      const rect = (await T.read(s.id, [T0]))[0].rect, box = (k) => { const p = part(rect, 9, k); return [p[0], p[1], rect[2] * 0.035, p[3]]; };
      const [f, m, l] = (await T.read(s.id, [T0], [box(0), box(4), box(8)]))[0].cells, A = hex(a.from), B = hex(a.to);
      return judge([dist(f, A) > 0.3 && 'the first letter is not the first colour', dist(l, B) > 0.3 && 'the last letter is not the second colour', !(dist(m, A) > 0.1 && dist(m, B) > 0.1) && 'the middle does not mix the two colours'], 'first, middle and last letters read back', { colours: [f, m, l] });
    }
  },
  {
    tool: 'text.outlineDraw', label: 'Outline Draw', what: 'The outline draws from 0 to 100%, over the text', args: { width: 2, duration: 1.6, fill: 0.5 }, setup: one((T) => T.text('Move')),
    async check(T, s, run, a) {
      const id = run.result.outlines[0].layerId, end = T0 + a.duration;
      const trim = await T.at({ layerId: id, matchNames: ['ADBE Root Vectors Group', 'name:MOE Draw', 'ADBE Vector Trim End'] }, [T0, end]);
      const op = await T.at(TF(s.id, OP), [T0, end, end + a.fill + FD]), [o, t] = await T.box([id, s.id], end + a.fill + FD);
      const off = Math.max(...o.map((v, i) => Math.abs(v - t[i])));
      return judge([!(near(trim[0], 0, 0.5) && near(trim[1], 100, 0.5)) && `it draws from ${r1(trim[0])}% to ${r1(trim[1])}%`, !(op[0] < 1 && op[1] < 1 && op[2] > 99) && 'the text does not fill in after the outline', off > a.width * 2 + 6 && `the outline is ${r1(off)} px off the text`], `0 → 100% in ${a.duration} s, ${r1(off)} px off the text`, { trim, op, off });
    }
  },
  {
    tool: 'text.fitFrame', label: 'Fit to Frame', what: 'The text ends inside the frame, at the width you chose', args: { width: 90, mode: 'width', center: true }, setup: one((T) => T.text('Make it move', { position: [500, 300] })),
    async check(T, s) {
      const [l, t, r, b] = (await T.box(s.id))[0], w = r - l, want = SCENE.width * 0.9, cx = (l + r) / 2, cy = (t + b) / 2;
      return judge([!near(w, want, 3) && `it is ${r1(w)} px wide instead of ${want}`, (l < 0 || r > SCENE.width) && 'it leaves the frame', !(near(cx, CX, 2) && near(cy, CY, 2)) && `its centre is ${r1(Math.hypot(cx - CX, cy - CY))} px from the frame's`], `${r1(w)} of ${SCENE.width} px, centred`, { box: [l, t, r, b] });
    }
  },
  {
    tool: 'text.echo', label: 'Echo Stack', what: 'Every copy follows the text, later and lighter', args: { count: 3, delay: 0.2, fade: 60, dx: 0, dy: 24 }, setup: one((T) => T.text('Echo')),
    async check(T, s, run, a) {
      const ids = run.result.echoes[0].copies.map((c) => c.layerId), L = await T.layers(), start = (id) => L.find((l) => l.id === id).startTime;
      const v = await T.values([s.id].concat(ids).flatMap((id) => [{ address: TF(id, POS) }, { address: TF(id, OP) }])), p = [];
      ids.forEach((id, i) => {
        const n = i + 1, dy = v[n * 2][1] - v[0][1], late = start(id) - start(s.id), op = v[n * 2 + 1];
        if (!near(dy, n * a.dy, 0.1)) p.push(`copy ${n} is ${r1(dy)} px from the text instead of ${n * a.dy}`);
        if (!near(late, n * a.delay, 0.002)) p.push(`copy ${n} is ${late.toFixed(2)} s late instead of ${(n * a.delay).toFixed(2)}`);
        if (!near(op, 100 * Math.pow(a.fade / 100, n), 0.5)) p.push(`copy ${n} has ${r1(op)}% opacity`);
      });
      return judge([ids.length !== 3 && `${ids.length} copies instead of 3`].concat(p), `3 copies, ${a.dy} px and ${a.delay} s apart`, { values: v });
    }
  },
  {
    tool: 'text.lineBars', seenIn: 26, since: '1.24.7', label: 'Line Bars', what: 'One bar behind each line, where the line is and as wide', args: { pad: 14, round: 6, duration: 0.45, stagger: 0.12 }, setup: one((T) => T.text('One\rTwo words\rThree', { justification: 'center', position: [CX, 400] })),
    async check(T, s, run, a) {
      const lines = (await T.host.call('text.lineRects', { compId: T.compId, layerId: s.id })).lines, bar = run.result.bars[0], g = bar.groups.map((n) => ['ADBE Root Vectors Group', `name:${n}`]);
      if (g.length !== 3) return bad(`${g.length} bars for 3 lines`);
      const v = await T.values(g.flatMap((m) => [
        { address: { layerId: bar.layerId, matchNames: m.concat(['ADBE Vectors Group', 'ADBE Vector Shape - Rect', 'ADBE Vector Rect Size']) } },
        { address: { layerId: bar.layerId, matchNames: m.concat(['ADBE Vector Transform Group', 'ADBE Vector Scale']) }, time: T0 },
        { address: { layerId: bar.layerId, matchNames: m.concat(['ADBE Vector Transform Group', 'ADBE Vector Scale']) }, time: T0 + a.duration + 3 * a.stagger }]));
      const off = Math.max(...lines.map((l, i) => Math.abs(v[i * 3][0] - l.box[2] - 2 * a.pad))), wipe = lines.every((l, i) => near(v[i * 3 + 1][0], 0, 0.5) && near(v[i * 3 + 2][0], 100, 0.5));
      // where the bars are, against the text's own box (the rects are drawn in the text's space): not against what the tool measured
      const tr = (m, mn) => ({ address: { layerId: bar.layerId, matchNames: m.concat(['ADBE Vector Transform Group', mn]) } });
      const at = await T.values(g.flatMap((m) => [{ address: { layerId: bar.layerId, matchNames: m.concat(['ADBE Vectors Group', 'ADBE Vector Shape - Rect', 'ADBE Vector Rect Position']) } }, tr(m, 'ADBE Vector Position'), tr(m, 'ADBE Vector Anchor')]));
      const mid = lines.map((l, i) => [0, 1].map((k) => at[i * 3][k] + at[i * 3 + 1][k] - at[i * 3 + 2][k])), rect = (await T.read(s.id, [T0]))[0].rect;
      const side = (k, sign) => sign * Math.max(...mid.map((c, i) => sign * c[k] + v[i * 3][k] / 2)) - sign * (k ? a.pad / 2 : a.pad);
      const aside = Math.max(Math.abs(side(0, -1) - rect[0]), Math.abs(side(0, 1) - rect[0] - rect[2]), Math.abs(side(1, -1) - rect[1]), Math.abs(side(1, 1) - rect[1] - rect[3]));
      return judge([off > 1 && `a bar is ${r1(off)} px wider or narrower than its line`, aside > 1 && `the bars are ${r1(aside)} px beside the text`, !wipe && 'a bar does not wipe from 0 to 100%'], `3 bars for 3 lines, ${r1(aside)} px off the text`, { off, aside });
    }
  },
  {
    tool: 'text.caseClean', label: 'Case & Clean', what: 'The text reads as you asked', args: { mode: 'upper' }, setup: one((T) => T.text('Make it move')),
    async check(T, s) { const t = (await T.read(s.id, [T0]))[0].text; return judge([t !== 'MAKE IT MOVE' && `it reads “${t}”`], `“${t}”`); }
  },
  {
    tool: 'text.lens', pixels: true, label: 'Text Lens', what: 'The letters under the lens grow, the others stay', args: { motion: 'still', scale: 160, lift: 20 },
    setup: async (T) => { const id = await T.text(LETTERS); await T.select([id]); const rect = (await T.read(id, [T0]))[0].rect; return { id, rect, select: () => T.select([id]) }; },
    async check(T, s) {
      const [x, y, w, h] = s.rect, up = (f) => [x + w * f, y - h * 0.25, w * 0.05, h * 0.08], a = (await T.read(s.id, [T0], [up(0.055), up(0.5), up(0.945)]))[0].cells.map((c) => c[3]);
      return judge([a[1] < 0.1 && 'the letters under the lens did not grow', (a[0] > 0.05 || a[2] > 0.05) && 'the letters outside the lens grew too'], 'the middle letters grew, the first and last did not', { alphaAbove: a });
    }
  },
  {
    tool: 'quick.releaseNull', label: 'Release Null', what: 'Nothing moves when the null goes', args: {},
    async setup(T) {
      const ids = [await T.card('ST Card 1', [700, 400]), await T.card('ST Card 2', [1200, 700])];
      const nul = (await T.host.call('layers.createNull', { compId: T.compId, name: 'ST Null', position: [CX, CY], label: 9, threeD: false, undoLabel: 'MOE: Tool Check Null' })).layerId;
      await T.host.call('layers.setParent', { compId: T.compId, items: ids.map((id) => ({ layerId: id, parentId: nul })) });
      await T.host.call('props.setValues', { compId: T.compId, label: 'MOE: Tool Check Null', items: [{ address: TF(nul, 'ADBE Rotate Z'), value: 20 }, { address: TF(nul, 'ADBE Scale'), value: [80, 80] }] });
      const before = await T.box(ids); await T.select([nul]);
      return { ids, nul, before, select: () => T.select([nul]) };
    },
    async check(T, s) {
      const L = await T.layers(), now = await T.box(s.ids), off = Math.max(...now.flatMap((b, i) => b.map((v, d) => Math.abs(v - s.before[i][d]))));
      return judge([L.some((l) => l.id === s.nul) && 'the null is still there', L.some((l) => s.ids.includes(l.id) && l.parentId) && 'a layer is still parented', off > 1 && `a layer moved ${r1(off)} px`], `the null is gone, ${r1(off)} px of movement`, { off });
    }
  },
  {
    tool: 'quick.followPosition', label: 'Follow Position', what: 'The layer follows at the same distance', args: { amount: 100, lag: 0, axes: 'all' },
    async setup(T) {
      // the leader is made last, so it is on top: first in the layer order and first selected
      const f = await T.card('ST Follower', [500, 800]), lead = await T.card('ST Leader', [500, 400]);
      await T.keys(lead, POS, [[1, [500, 400]], [2, [1100, 300]]]); await T.select([lead, f]);
      return { lead, f, select: () => T.select([lead, f]) };
    },
    async check(T, s) {
      const times = [1, 1.52, 2, 2.6], a = await T.at(TF(s.lead, POS), times), b = await T.at(TF(s.f, POS), times);
      const off = Math.max(...times.map((t, i) => Math.hypot(b[i][0] - a[i][0], b[i][1] - a[i][1] - 400))), moved = Math.hypot(b[2][0] - b[0][0], b[2][1] - b[0][1]);
      return judge([moved < 500 && `it moved ${r1(moved)} px while the leader moved 608`, off > 0.5 && `the distance changes by ${r1(off)} px`], `${r1(moved)} px of travel, ${r1(off)} px off`, { off, moved });
    }
  },
  {
    tool: 'motion.keysToPlayhead', label: 'Keys to Playhead', what: 'The first key lands on the playhead', args: {}, setup: (T) => cardKeys(T, [0.4, 0.8, 1.8, 2.2]),
    async check(T, s) {
      const k = await T.snapshot(s.id, POS), d = T0 - 0.4, off = Math.max(...k.map((x, i) => Math.abs(x.t - s.before[i].t - d)));
      return judge([sameValues(s.before, k), !near(k[0].t, T0, FD / 2) && `the first key is at ${k[0].t.toFixed(2)} s, the playhead at ${T0.toFixed(2)}`, off > FD / 2 && 'the space between the keys changed'], `first key at ${k[0].t.toFixed(2)} s, spacing kept`, { times: k.map((x) => x.t) });
    }
  },
  {
    tool: 'motion.spaceKeys', label: 'Space Keys Evenly', what: 'The gaps between the keys are equal', args: {}, setup: (T) => cardKeys(T, [0.4, 0.6, 1.8, 2.2]),
    async check(T, s) {
      const k = await T.snapshot(s.id, POS), gaps = k.slice(1).map((x, i) => Math.round((x.t - k[i].t) / FD));
      return judge([sameValues(s.before, k), !(near(k[0].t, 0.4, FD / 2) && near(k[k.length - 1].t, 2.2, FD / 2)) && 'the first or last key moved', new Set(gaps).size > 1 && `the gaps are ${gaps.join(', ')} frames`], `${gaps.join(', ')} frames`, { gaps });
    }
  },
  {
    tool: 'motion.offsetKeys', label: 'Offset Keys', what: 'Every key moves by the same frames', args: { frames: 5 }, setup: (T) => cardKeys(T, [0.4, 0.8, 1.8]),
    async check(T, s, run, a) {
      const k = await T.snapshot(s.id, POS), f = k.map((x, i) => Math.round((x.t - (s.before[i] || x).t) / FD));
      return judge([sameValues(s.before, k), f.some((x) => x !== a.frames) && `the keys moved ${f.join(', ')} frames instead of ${a.frames}`], `${f.join(', ')} frames`, { frames: f });
    }
  },
  {
    tool: 'motion.randomTiming', label: 'Random Timing', what: 'The earliest layer stays, the others start later', args: { range: 12, seed: 1 },
    async setup(T) { const ids = []; for (let i = 0; i < 4; i++) ids.push(await T.card(`ST Card ${i + 1}`, [500 + i * 300, CY])); await T.select(ids); const was = (await T.layers()).filter((l) => ids.includes(l.id)).map((l) => l.startTime); return { ids, was: was[0], select: () => T.select(ids) }; },
    async check(T, s, run, a) {
      const L = await T.layers(), f = s.ids.map((id) => (L.find((l) => l.id === id).startTime - s.was) / FD);
      return judge([!near(Math.min(...f), 0, 0.01) && `the earliest layer moved ${r1(Math.min(...f))} frames`, Math.max(...f) > a.range + 0.01 && `a layer moved ${r1(Math.max(...f))} frames, more than ${a.range}`, f.some((x) => !near(x, Math.round(x), 0.01)) && 'a layer starts between two frames', new Set(f.map(Math.round)).size < 2 && 'every layer starts together'], `${f.map((x) => Math.round(x)).join(', ')} frames`, { frames: f });
    }
  },
  /* v1.27 MOE Quick: a name with its number */
  {
    tool: 'quick.applyEffect', since: '1.27.0', label: 'Effect with a number', what: 'The effect arrives with your number, and every effect in the list has the parameter MOE sets',
    args: { matchName: 'ADBE Gaussian Blur 2', effectName: 'Gaussian Blur', amount: 40 }, setup: one((T) => T.card('ST Card', [CX, CY])),
    async check(T, s, run, a) {
      const spec = AM.EFFECTS[a.matchName], got = await T.at({ layerId: s.id, matchNames: ['ADBE Effect Parade', a.matchName, spec.params[0].mn] }, [T0]);
      const list = (await T.host.call('selftest.effectProfile', { compId: T.compId, matchNames: Object.keys(AM.EFFECTS) })).effects, missing = [], range = [], read = {};
      list.filter((e) => e.available).forEach((e) => {
        const x = AM.EFFECTS[e.matchName];
        x.params.forEach((p) => {
          const q = e.params.find((k) => k.name === p.name) || e.params.find((k) => p.mn && k.matchName === p.mn);
          if (!q) { missing.push(`${e.name} has no "${p.name}" (it has: ${e.params.map((k) => k.name).slice(0, 12).join(', ')})`); return; }
          if (x.unread) read[e.matchName] = (read[e.matchName] || []).concat({ name: q.name, matchName: q.matchName, min: q.min, max: q.max });
          if (!x.colour && ((q.min !== undefined && q.min > x.min) || (q.max !== undefined && q.max < x.max))) range.push(`${e.name} takes ${q.min} to ${q.max}, not ${x.min} to ${x.max}`);
        });
      });
      const none = list.filter((e) => !e.available).map((e) => e.matchName);
      return judge([!near(got[0], a.amount, 0.01) && `${spec.label} is ${r1(got[0])} instead of ${a.amount}`, missing.join(' · '), range.join(' · ')], `${spec.label} ${r1(got[0])}, ${list.length - none.length} effects have their parameter`, { got: got[0], read, none });
    }
  },
  {
    tool: 'quick.setValue', since: '1.27.0', label: 'Opacity / Scale / Rotation by a number', what: 'A still layer takes the number, an animated one gets one key at the playhead', args: { prop: 'scale', value: 150 },
    async setup(T) {
      const a = await T.card('ST Card 1', [600, CY]), b = await T.card('ST Card 2', [1300, CY]), sc = 'ADBE Scale';
      await T.keys(b, sc, [[0.4, [50, 50]], [1.8, [100, 100]]]);
      const before = await T.snapshot(b, sc), select = () => T.select([a, b]); await select();
      return { a, b, before, select };
    },
    async check(T, s, run, a) {
      const sc = 'ADBE Scale', still = (await T.at(TF(s.a, sc), [T0]))[0], k = await T.snapshot(s.b, sc), mine = k.find((x) => near(x.t, T0, FD / 2)), rest = k.filter((x) => x !== mine);
      return judge([
        !(near(still[0], a.value, 0.01) && near(still[1], a.value, 0.01)) && `the still layer is ${r1(still[0])}, ${r1(still[1])} instead of ${a.value}`,
        !mine && 'no key at the playhead on the animated layer', mine && !near(mine.v[0], a.value, 0.01) && `its key is ${r1(mine.v[0])} instead of ${a.value}`,
        rest.length !== 2 && `${k.length} keys instead of 3`, sameValues(s.before, rest)
      ], `still ${r1(still[0])} %, key ${mine ? r1(mine.v[0]) : '-'} % at ${T0} s, the other keys kept`, { still, keys: k.map((x) => [x.t, x.v]) });
    }
  },
  {
    tool: 'quick.easeKeys', since: '1.27.0', label: 'Easy Ease with your influence', what: 'Every selected key has your influence on both sides, speed 0', args: { sides: 'both', influence: 80 }, setup: (T) => cardKeys(T, [0.4, 1.2, 2]),
    async check(T, s, run, a) {
      const k = await T.snapshot(s.id, POS), off = [], speed = [];
      k.forEach((x, i) => [['ei', i > 0], ['eo', i < k.length - 1]].forEach(([side, inside]) => { if (inside) { off.push(Math.abs(x[side][0].influence - a.influence)); speed.push(Math.abs(x[side][0].speed)); } }));
      return judge([sameValues(s.before, k), !(off.length === 4) && `${k.length} keys instead of 3`, Math.max(...off) > 0.1 && `an influence is ${r1(Math.max(...off))} away from ${a.influence}`, Math.max(...speed) > 0.1 && `a key moves at ${r1(Math.max(...speed))} px/s instead of 0`], `influence ${a.influence} % on the 4 sides, speed 0`, { off, speed });
    }
  },
  {
    // v1.35 Entry: a feel of the user's own, an entrance that starts where it was told, and Remove (Restore) leaves nothing
    tool: 'quick.animate', since: '1.35.0', label: 'Entry with your own feel', what: 'The keys have your influence, start where they were, and Remove leaves the layer as it was',
    args: { kind: 'moveBT', dir: 'in', distance: 200, duration: 0.6, ease: 'custom', easeOut: 70, easeIn: 20, at: 0.4, fade: false },
    async setup(T) { const id = await T.card('ST Card 1', [CX, CY]), select = () => T.select([id]); await select(); return { id, select, rest: (await T.at(TF(id, POS), [T0]))[0] }; },
    async check(T, s, run, a) {
      const k = await T.snapshot(s.id, POS), f = k[0], l = k[k.length - 1];
      const out = f ? f.eo[0].influence : 0, inn = l ? l.ei[0].influence : 0, d = f && l ? f.v[1] - l.v[1] : 0;
      const first = judge([k.length !== 2 && `${k.length} keys instead of 2`, k.length === 2 && !near(f.t, a.at, FD / 2) && `it starts at ${r1(f.t)} s instead of ${a.at}`,
        k.length === 2 && !near(l.t - f.t, a.duration, FD / 2) && `it takes ${r1(l.t - f.t)} s instead of ${a.duration}`, !near(d, a.distance, 0.1) && `it comes from ${r1(d)} px below instead of ${a.distance}`,
        !near(out, a.easeOut, 0.1) && `ease out is ${r1(out)} % instead of ${a.easeOut}`, !near(inn, a.easeIn, 0.1) && `ease in is ${r1(inn)} % instead of ${a.easeIn}`], '', { out, inn });
      if (!first.ok) return first;
      const r = await T.restore(run.checkpointId), left = (await T.snapshot(s.id, POS)).length, now = (await T.at(TF(s.id, POS), [T0]))[0];
      return judge([!r.ok && `Remove failed: ${(r.errors || []).join(' ')}`, left && `Remove left ${left} keys`, !(near(now[0], s.rest[0], 0.01) && near(now[1], s.rest[1], 0.01)) && `after Remove it stands at ${r1(now[0])}, ${r1(now[1])} instead of ${r1(s.rest[0])}, ${r1(s.rest[1])}`],
        `out ${r1(out)} %, in ${r1(inn)} %, from ${a.at} s, ${r1(d)} px; Remove put it back exactly`, { out, inn, now });
    }
  },
  {
    // v1.41 Wiggle: After Effects' own noise, so what is measured is the promise: the limits you drew, their angle, and the time
    tool: 'expressions.quick', since: '1.41.0', label: 'Wiggle inside its limits', what: 'It moves, never leaves the limits you set, and only between From and To',
    args: { preset: 'zone', freq: 6, wide: 300, tall: 40, angle: 30, mult: 0.5, timed: true, from: 1, to: 3 },
    async setup(T) { const id = await T.card('ST Card 1', [CX, CY]), select = () => T.select([id]); await select(); return { id, select }; },
    async check(T, s, run, a) {
      const inside = Array.from({ length: 51 }, (_, i) => a.from + ((a.to - a.from) * i) / 50), out = [0, 0.5, a.from, a.to, a.to + 0.5];
      const v = await T.at(TF(s.id, POS), inside.concat(out)), r = (a.angle * Math.PI) / 180;
      // turned back by the angle, so the first number is along Wide and the second along Tall
      const d = v.map((p) => [(p[0] - CX) * Math.cos(r) + (p[1] - CY) * Math.sin(r), (p[1] - CY) * Math.cos(r) - (p[0] - CX) * Math.sin(r)]);
      const most = (k) => Math.max(...d.slice(0, inside.length).map((x) => Math.abs(x[k]))), wide = most(0), tall = most(1), rest = Math.max(...d.slice(inside.length).map((x) => Math.hypot(x[0], x[1])));
      return judge([!(wide <= a.wide + 0.1) && `it goes ${r1(wide)} px along Wide instead of ${a.wide} at most`, !(tall <= a.tall + 0.1) && `it goes ${r1(tall)} px along Tall instead of ${a.tall} at most`,
        !(wide >= a.wide * 0.15) && `it hardly moves: ${r1(wide)} px of ${a.wide}`, !(rest <= 0.05) && `it is ${r1(rest)} px away from its place outside From and To`],
        `up to ${r1(wide)} of ${a.wide} px and ${r1(tall)} of ${a.tall} px, still before ${a.from} s and after ${a.to} s`, { wide, tall, rest });
    }
  },
  {
    // v1.47 the Director looks: pictures through After Effects' own Render Queue, of the comp with an edit on a copy; the comp stays as it was
    tool: 'director.look', since: '1.47.0', reads: true, label: 'Director: pictures', what: 'Eight real pictures of the comp with an edit on a copy; your comp and the project stay as they were',
    args: { mode: 'try', fixes: JSON.stringify([{ el: 'e1', x: 30, y: 40, scale: 0.5 }]) },
    async setup(T) { const id = await T.card('ST Card 1', [CX, CY]), select = () => T.select([id]); await select(); return { id, select }; },
    async check(T, s, run) {
      const R = run.result, files = R.pictures.files, sizes = files.map((f) => T.bytes(f)), b = R.boxes[s.id], half = R.base.els[0].w * 0.5, w = b ? b[2] - b[0] : 0, x = b ? (b[0] + b[2]) / 2 : 0, y = b ? (b[1] + b[3]) / 2 : 0;
      return judge([files.length !== R.times.length && `${files.length} pictures instead of ${R.times.length}`, sizes.some((n) => !n) && 'a picture is empty', !b && 'the edit was not measured on the copy',
        !(near(x, SCENE.width * 0.3, 1) && near(y, SCENE.height * 0.4, 1)) && `on the copy it stands at ${r1(x)}, ${r1(y)} instead of ${SCENE.width * 0.3}, ${SCENE.height * 0.4}`, !near(w, half, 1) && `on the copy it is ${r1(w)} px wide instead of ${r1(half)}`],
        `${files.length} pictures (${R.pictures.w} × ${R.pictures.h}, ${R.pictures.format}), about ${Math.round(sizes.reduce((q, n) => q + n, 0) / sizes.length / 1024)} KB each; the edit is on the copy only`, { files: files.length, w, x, y });
    }
  },
  {
    // v1.47 the Director's edits: place, size, how and when it comes in, words, a shade behind: all of it one Ctrl+Z, and Restore is exact
    tool: 'director.apply', since: '1.47.0', label: 'Director: edits', what: 'A place, a size, an entrance, a line break and a shade in one Ctrl+Z; Restore puts everything back',
    args: { fixes: JSON.stringify([{ el: 'e1', x: 30, y: 40, scale: 0.5, at: 0.4, dur: 0.6, from: 'up', ease: 'smooth' }, { el: 'e2', lines: 2 }, { el: 'bg', shade: 'left' }]) },
    async setup(T) {
const back = await T.host.call('layers.createSolid', { compId: T.compId, name: 'ST Back', color: [0.2, 0.3, 0.5] });
      const text = await T.text('HHHH HHHH'), id = await T.card('ST Card 1', [CX, CY]), select = () => T.select([id]); await select(); return { id, text, back: back.layerId, select, rest: (await T.at(TF(id, POS), [T0]))[0] };
    },
    async check(T, s, run) {
      const L = await T.layers(), k = await T.snapshot(s.id, POS), t = 2, v = await T.values([{ address: TF(s.id, POS), time: t }, { address: TF(s.id, 'ADBE Scale'), time: t }]), words = String(L.find((l) => l.id === s.text).text).split(/\r\n|\r|\n/), shade = L.findIndex((l) => l.name === 'MOE Director Shade'), first = judge([
        !(near(v[0][0], SCENE.width * 0.3, 1) && near(v[0][1], SCENE.height * 0.4, 1)) && `it stands at ${r1(v[0][0])}, ${r1(v[0][1])} instead of ${SCENE.width * 0.3}, ${SCENE.height * 0.4}`, !near(v[1][0], 50, 0.1) && `its scale is ${r1(v[1][0])} instead of 50`,
        k.length !== 2 && `${k.length} Position keys instead of 2`, k.length === 2 && !near(k[0].t, 0.4, FD / 2) && `it starts at ${r1(k[0].t)} s instead of 0.4`, k.length === 2 && !(k[0].v[1] > k[1].v[1] + 5) && 'it does not come from below',
        words.length !== 2 && `the text has ${words.length} line(s) instead of 2`, shade < 0 && 'there is no shade', shade >= 0 && shade !== L.findIndex((l) => l.id === s.back) - 1 && 'the shade is not right above the background'], '', { v, keys: k.length });
      if (!first.ok) return first;
      const r = await T.restore(run.checkpointId), M = await T.layers(), now = (await T.at(TF(s.id, POS), [t]))[0], left = (await T.snapshot(s.id, POS)).length;
      return judge([!r.ok && `Restore failed: ${(r.errors || []).join(' ')}`, M.length !== 3 && `${M.length} layers after Restore instead of 3`, left && `Restore left ${left} keys`, !(near(now[0], s.rest[0], 0.01) && near(now[1], s.rest[1], 0.01)) && `after Restore it stands at ${r1(now[0])}, ${r1(now[1])}`, String(M.find((l) => l.id === s.text).text) !== 'HHHH HHHH' && 'Restore did not bring the words back'],
        `at ${r1(v[0][0])}, ${r1(v[0][1])} with scale ${r1(v[1][0])}, comes from below at 0.4 s, two lines, one shade; Restore put it all back`, first.numbers);
    }
  }
];

/* ---------- v1.43 the Pro commands of MOE Quick (docs/features/QUICK_PRO.md) ----------
 * Thirteen of the sixteen. Not here: Scene Split (it needs a real video), Comp Check (it changes nothing) and Render Ready (it would
 * put an item in the person's own Render Queue). `pro.read` is After Effects' own answer about the layers. */
const SC = 'ADBE Scale', facts = async (T) => T.host.call('pro.read', { compId: T.compId });
const pre = async (T, name, w, h, pos) => (await T.host.call('selftest.addPre', { compId: T.compId, name, width: w, height: h, position: pos || [CX, CY] })).layerId;
const cover = (b) => b[0] <= 0.1 && b[1] <= 0.1 && b[2] >= SCENE.width - 0.1 && b[3] >= SCENE.height - 0.1;
const boxOf = async (T, id, t) => (await T.box(id, t))[0]; // [left, top, right, bottom] in the comp
const moved = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
const span = async (T, id, a, b) => { await T.host.call('pro.set', { compId: T.compId, label: 'MOE: Tool Check Span', layers: [{ layerId: id, 'in': a, out: b }] }); };
const proCheck = (id, label, what, setup, check, args) => ({ tool: `pro.${id}`, since: '1.43.0', label, what, args: args || {}, setup, check });
CHECKS.push(
  proCheck('silky', 'Silky Keys', 'Soft at both ends, no stop at the key between, and no key changes its place', (T) => cardKeys(T, [0.4, 1.2, 2]), async (T, s) => {
    const k = await T.snapshot(s.id, POS), sp = [k[0].eo, k[1].ei, k[1].eo, k[2].ei].map((e) => e[0].speed);
    return judge([sameValues(s.before, k), Math.max(Math.abs(sp[0]), Math.abs(sp[3])) > 0.1 && `an end moves at ${r1(Math.max(sp[0], sp[3]))} px/s instead of 0`, !near(k[0].eo[0].influence, 60, 0.1) && `it leaves with ${r1(k[0].eo[0].influence)} % instead of 60`,
      !(near(sp[1], 250, 1) && near(sp[2], 250, 1)) && `the key between passes at ${r1(sp[1])} and ${r1(sp[2])} px/s instead of 250`], `ends at 0, the middle key passes at ${r1(sp[1])} px/s`, { sp });
  }),
  proCheck('push', 'Slow Zoom', 'The first frame does not change, then everything comes closer to the middle', async (T) => {
    const id = await T.card('ST Card', [600, 400]), select = () => T.select([id]); await select(); return { id, select, was: await boxOf(T, id, 0) };
  }, async (T, s) => {
    const a = await boxOf(T, s.id, 0), b = await boxOf(T, s.id, SCENE.duration - FD), W = (x) => x[2] - x[0], by = W(b) / W(a), rows = (await facts(T)).layers;
    return judge([!rows.find((l) => l.name === 'MOE Slow Zoom') && 'there is no "MOE Slow Zoom"', moved(s.was, a) > 0.1 && `the first frame moved ${r1(moved(s.was, a))} px`, !(by > 1.02 && by < 1.5) && `it grows to ${r1(by * 100)} %`], `the first frame is as it was, ${r1(by * 100)} % at the end`, { by });
  }),
  proCheck('ramp', 'Speed Ramp', 'The start, the end and the playhead keep their frame, and it is slow at the playhead', one((T) => pre(T, 'ST Pre', 1920, 1080)), async (T, s) => {
    const A = { layerId: s.id, matchNames: ['ADBE Time Remapping'] }, v = (await T.at(A, [0, T0 - FD, T0, T0 + FD])).map((x) => (Array.isArray(x) ? x[0] : x)), slow = (v[3] - v[1]) / FD / 2, even = Math.abs(v[3] - 2 * v[2] + v[1]) / FD;
    return judge([!near(v[0], 0, 0.01) && `it starts at ${v[0].toFixed(2)} s of the picture`, !near(v[2], T0, 0.01) && `the playhead shows ${v[2].toFixed(2)} s instead of ${T0}`, !(slow > 0.1 && slow < 0.65) && `it runs at ${r1(slow * 100)} % at the playhead`, even > 0.05 && 'it is not the same speed on both sides of the playhead'], `${r1(slow * 100)} % at the playhead, the same frame there`, { v, slow });
  }),
  proCheck('tight', 'Tight Pre-comp', 'One pre-comp as small as its content, exactly where the content was', async (T) => {
    const a = await T.card('ST Card 1', [500, 400]), b = await T.card('ST Card 2', [900, 400]), select = () => T.select([a, b]); await select(); return { a, b, select, was: (await T.host.call('layers.bounds', { compId: T.compId, layerIds: [a, b], times: [T0] })).layers.map((l) => l.boxes[0]) };
  }, async (T, s) => {
    const rows = (await facts(T)).layers, H = rows.find((l) => l.kind === 'comp'), w = [Math.min(s.was[0][0], s.was[1][0]), s.was[0][1], Math.max(s.was[0][2], s.was[1][2]), s.was[0][3]];
    if (rows.length !== 1 || !H) return bad(`${rows.length} layers instead of the one pre-comp`);
    const b = await boxOf(T, H.id), room = [w[0] - b[0], w[1] - b[1], b[2] - w[2], b[3] - w[3]];
    return judge([!room.every((x) => x >= 0 && x <= 12) && `the room around the content is ${room.map(r1).join(', ')} px instead of about 8 on each side`], `${H.w} × ${H.h}, ${room.map(r1).join(', ')} px around the content`, { room, w: H.w, h: H.h });
  }),
  proCheck('dup', 'True Duplicate', 'The copy has a pre-comp of its own', one((T) => pre(T, 'ST Pre', 400, 300)), async (T) => {
    const rows = (await facts(T)).layers.filter((l) => l.kind === 'comp');
    return judge([rows.length !== 2 && `${rows.length} layers instead of 2`, rows.length === 2 && rows[0].sourceId === rows[1].sourceId && 'both use the same comp'], 'two layers, two comps', {});
  }),
  proCheck('matte', 'Auto Matte', 'The top layer is the Alpha matte of the other one', async (T) => {
    const b = await pre(T, 'ST Pre', 1920, 1080), a = await T.card('ST Card', [CX, CY]), select = () => T.select([a, b]); await select(); return { a, b, select };
  }, async (T, s) => {
    const rows = (await facts(T)).layers, b = rows.find((l) => l.id === s.b), a = rows.find((l) => l.id === s.a);
    return judge([b.matte !== s.a && 'the lower layer has no matte', a.enabled && 'the matte itself is still seen'], 'the card is the matte and is not seen itself', {});
  }),
  proCheck('seq', 'Smart Sequence', 'One after the other, each over the next one while it fades', async (T) => {
    const c = await T.card('ST Card 3', [CX, CY]), b = await T.card('ST Card 2', [CX, CY]), a = await T.card('ST Card 1', [CX, CY]), select = () => T.select([a, b, c]);
    for (const [id, n] of [[a, 2], [b, 1], [c, 3]]) await span(T, id, 0, n);
    await select(); return { ids: [a, b, c], select };
  }, async (T, s) => {
    const rows = (await facts(T)).layers, L = s.ids.map((id) => rows.find((l) => l.id === id)), over = [L[0].out - L[1].in, L[1].out - L[2].in], d = L.map((l) => l.out - l.in), k = await T.snapshot(s.ids[0], OP), z = k.length ? [].concat(k[k.length - 1].v)[0] : 100;
    return judge([!(near(d[0], 2, FD / 2) && near(d[1], 1, FD / 2) && near(d[2], 3, FD / 2)) && `the lengths are ${d.map(r1).join(', ')} s instead of 2, 1, 3`, !(over[0] > 0 && near(over[0], over[1], FD / 2)) && `the overlaps are ${over.map((x) => x.toFixed(2)).join(' and ')} s`, z !== 0 && 'the first one does not fade out'], `${over[0].toFixed(2)} s over each other, the same lengths`, { over, d });
  }),
  proCheck('freeze', 'Freeze Hold', 'It stops for a second at the playhead, then goes on with the same move', (T) => cardKeys(T, [0.4, 2]), async (T, s, run, a) => {
    const v = await T.at(TF(s.id, POS), [T0, T0 + a.hold / 2, T0 + a.hold, 2 + a.hold]), end = s.before[1].v, still = Math.max(Math.abs(v[1][0] - v[0][0]), Math.abs(v[2][0] - v[0][0]));
    return judge([still > 0.1 && `it moves ${r1(still)} px while it should hold`, !near(v[3][0], end[0], 0.1) && `it ends at ${r1(v[3][0])} instead of ${end[0]}`, near(v[0][0], end[0], 1) && 'it had already arrived'], `still for ${a.hold} s, then on to its end`, { v });
  }),
  proCheck('loop', 'Seamless Loop', 'It comes back to where it began, and every turn is the same', (T) => cardKeys(T, [0, 0.8, 1.6]), async (T, s) => {
    const k = await T.snapshot(s.id, POS), len = k[k.length - 1].t - k[0].t, v = await T.at(TF(s.id, POS), [0.4, 0.4 + len, 0.4 + 2 * len, 1.2, 1.2 + len]), off = Math.max(Math.abs(v[0][0] - v[1][0]), Math.abs(v[0][0] - v[2][0]), Math.abs(v[3][0] - v[4][0]));
    return judge([!near(k[k.length - 1].v[0], k[0].v[0], 0.01) && `the last key is ${r1(k[k.length - 1].v[0] - k[0].v[0])} px from the first`, off > 0.1 && `the next turn is ${r1(off)} px away`], `one turn is ${len.toFixed(2)} s, the next ones are the same`, { len, off });
  }),
  proCheck('depth', 'Parallax 2.5D', 'The first frame does not change, and near layers move more than far ones', async (T) => {
    const bg = await pre(T, 'ST Pre', 1920, 1080), a = await T.card('ST Card', [700, 400]), select = () => T.select([a, bg]); await select(); return { a, bg, select, was: [await boxOf(T, a, 0), await boxOf(T, bg, 0)] };
  }, async (T, s) => {
    const e = SCENE.duration - FD, b = [await boxOf(T, s.a, 0), await boxOf(T, s.bg, 0), await boxOf(T, s.a, e), await boxOf(T, s.bg, e)], off = Math.max(moved(s.was[0], b[0]), moved(s.was[1], b[1])), mid = (x) => (x[0] + x[2]) / 2, go = [mid(b[2]) - mid(b[0]), mid(b[3]) - mid(b[1])];
    const flatNow = (await facts(T)).layers.filter((l) => (l.id === s.a || l.id === s.bg) && !l.threeD);
    return judge([flatNow.length && `${flatNow[0].name} is still 2D`, off > 0.5 && `the first frame moved ${r1(off)} px`, !cover(b[3]) && 'the background shows its edge at the end', !(Math.abs(go[0] - go[1]) > 1) && 'both layers move the same'], `the first frame is as it was, then ${r1(go[0])} px against ${r1(go[1])} px`, { off, go });
  }),
  proCheck('cover', 'Fill Frame', 'The picture fills the frame and keeps its shape', one((T) => pre(T, 'ST Pre', 960, 540, [300, 300])), async (T, s) => {
    const b = await boxOf(T, s.id), v = (await T.at(TF(s.id, SC), [T0]))[0];
    return judge([!cover(b) && `it covers ${b.map(r1).join(', ')}`, !near(v[0], v[1], 0.01) && 'it is stretched', !near(v[0], 200, 0.5) && `it is at ${r1(v[0])} % instead of 200`], `${r1(v[0])} %, edge to edge`, { b, v });
  }),
  proCheck('colour', 'Colour Link', 'The fills take their colour from the Null, and look the same as before', async (T) => {
    const a = await T.card('ST Card 1', [600, CY]), b = await T.card('ST Card 2', [1300, CY]), select = () => T.select([a, b]); await select(); return { a, b, select };
  }, async (T, s) => {
    const r = await T.host.call('pro.read', { compId: T.compId, layerIds: [s.a, s.b], props: 'keys' }), tied = r.layers.map((l) => l.props.filter((p) => /MOE Colour Link/.test(p.expr)));
    if (!tied.every((x) => x.length === 1)) return bad(`${tied.filter((x) => x.length === 1).length} of the 2 fills are linked`);
    const v = await T.values(tied.map((x) => ({ address: x[0].address, time: T0 }))), off = Math.max(...v.map((c) => dist(c, [1, 0.416, 0.239]))), err = tied.find((x) => x[0].error);
    return judge([err && `the expression has an error: ${err[0].error}`, off > 0.01 && 'a fill changed its colour'], 'both fills read the Null, and the colour is the same', { v });
  }),
  proCheck('time', 'Fit Time', 'The comp ends with the last thing you see', async (T) => {
    const id = await T.card('ST Card', [CX, CY]), select = () => T.select([id]); await span(T, id, 0, 3); await select(); return { id, select };
  }, async (T) => { const c = (await facts(T)).comp; return judge([!near(c.duration, 3, FD / 2) && `it is ${c.duration.toFixed(2)} s instead of 3`], `it is ${c.duration.toFixed(2)} s now`, { d: c.duration }); })
);

/* ---------- v1.38 the bar that knows (docs/features/PAGE_TOUCHES.md): what a page put there can be updated and taken off ----------
 * The tool is put at AT, before the playhead, as an Update is. Then, as the bar does it:
 *   Applied   everything the run left is found (`rigs.present`), and after one Ctrl+Z nothing of it is
 *   Update    its checkpoint goes back, the tool runs again with `then` at the same time: as many layers and effects as before
 *   Remove    the comp is exactly what it was (its layers, times, effects, animators, texts, Transform)
 * starts = where the run says it begins, in seconds (only for a tool that has a beginning). */
const AT = 0.6;
const keyStart = (run, there) => Math.min(...there.filter((x) => x.keys).map((x) => x.keys[0].t));
const bar = (tool, label, args, then, starts) => ({ id: `bar:${tool}`, tool, since: '1.38.0', bar: true, label: `${label}: Update and Remove`, what: 'The page finds what it put there, replaces it in place, and takes it off: the comp is as it was',
  args, then, starts, setup: one((T) => (/^(text|quick)\./.test(tool) ? T.text(WORDS) : T.card('ST Card', [CX, CY]))) });
const BARS = [
  bar('text.title', 'Text Title', { titleId: 'glide', reveal: 1.2, hold: 1, exit: 0.8 }, { exit: 1.4 }, (run) => Math.min(...run.result.items.map((i) => i.got.firstKey))),
  bar('text.animate', 'Text preset', { presetId: 'moe-in-down' }, { presetId: 'rise-soft' }),
  bar('quick.typewriter', 'Typewriter', { duration: 1.5 }, { duration: 2.4 }, keyStart),
  bar('quick.counter', 'Number Counter', { from: 0, to: 100, duration: 1.5 }, { to: 250 }, keyStart),
  bar('design.background', 'Background', { palette: 'tomato' }, { angle: 45 }),
  bar('design.template', 'Template', { template: 'lowerThird', title: 'MOE', subtitle: 'Motion', useBrand: false }, { theme: 'dark' }, async (run, there, T) => (await T.layers()).find((l) => l.id === there[0].layerId).startTime),
  bar('design.style', 'Style', { style: 'softShadow' }, { amount: 1.5 }),
  bar('glass.thick', 'Thick glass', { look: 'glaze' }, { prism: false, reflection: false }),
  bar('glass.apply', 'Glass', { look: 'liquid' }, { shadow: false })
];
CHECKS.push(...BARS);
const idOf = (c) => c.id || c.tool;

/** One page's bar, start to end. o: { run(args), state, T, services, base, args, fingerprint } → { ok, detail, numbers, undo } */
async function checkBar(c, o) {
  const { T, services, base } = o, { host, executor } = services, says = (r) => why(r);
  const put = async (args) => {
    const r = await o.run(args, AT);
    if (r.status !== 'success') throw new Error(`it did not run: ${says(r)}`);
    return { r, there: tracesOf(c.tool, r, executor.checkpoint(r.checkpointId).data) };
  };
  const found = async (there) => (await host.call('rigs.present', { compId: T.compId, items: there })).there.filter(Boolean).length;
  const off = async (x, name) => {
    const r = await T.restore(x.r.checkpointId);
    if (!r.ok) return `${name} could not take it off: ${(r.errors || []).join(' ')}`;
    const now = await o.fingerprint();
    if (now.layers.join('\n') !== base.layers.join('\n')) return `${name} did not bring back: ${changed(base, now)}`;
    items = Math.max(items, now.items - base.items); // After Effects keeps its own Solids folder: said, not judged
    await o.state.select();
    return '';
  };
  // the start is read from After Effects' own answer, and may not follow the playhead (at 1 s)
  const start = async (x) => (c.starts ? c.starts(x.r, x.there, T) : null);
  let items = 0, x = await put(o.args);
  const n = x.there.length;
  if (!n) return bad('the run left nothing the bar could look for');
  if (await found(x.there) !== n) return bad(`the bar finds ${await found(x.there)} of the ${n} things it has just put there`);
  const undo = await pressUndo(host, T.compId, base);
  if (undo.back) {
    const left = await found(x.there);
    if (left) return Object.assign(bad(`after Ctrl+Z the bar still finds ${left} of ${n}`), { undo });
    await o.state.select();
  } else { const e = await off(x, 'Remove'); if (e) return Object.assign(bad(e), { undo }); }
  x = await put(o.args);
  let e = await off(x, 'Update');
  if (e) return Object.assign(bad(e), { undo });
  const y = await put(Object.assign({}, o.args, c.then)), m = y.there.length, seen = await found(y.there), t = await start(y);
  if (seen !== m) return Object.assign(bad(`after Update the bar finds ${seen} of ${m}`), { undo });
  if (t !== null && !near(t, AT, FD * 0.6)) return Object.assign(bad(`Update starts it at ${t.toFixed(2)} s instead of ${AT.toFixed(2)} s, where it was`, { t }), { undo });
  e = await off(y, 'Remove');
  if (e) return Object.assign(bad(e), { undo });
  return Object.assign(ok(`${n} found, updated${t === null ? '' : ` at ${t.toFixed(2)} s`}, the comp is as it was${items > 0 ? ` (${items} item(s) stayed in the project panel)` : ''}`, { found: n, updated: m, start: t, items }), { undo });
}

/**
 * Text on Path is not where it should be: find it. Every state is read on a 12 x 9 grid over the whole comp (each cell is
 * the mean alpha there, so nothing can hide between points) → `at`: the box of the cells that hold text, in comp pixels.
 */
async function findOnPath(T, s, sh, want) {
  const { width: W, height: H } = SCENE, cw = W / 12, ch = H / 9, grid = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 12; c++) grid.push([(c + 0.5) * cw - CX, (r + 0.5) * ch - CY, cw / 2, ch / 2]);
  const seen = async () => {
    const a = [];
    for (let i = 0; i < grid.length; i += 24) a.push(...(await T.read(s.id, [T0], grid.slice(i, i + 24)))[0].cells.map((x) => x[3]));
    const on = grid.filter((g, i) => a[i] > 0.004);
    return on.length ? [Math.min(...on.map((g) => g[0] + CX - cw / 2)), Math.min(...on.map((g) => g[1] + CY - ch / 2)), Math.max(...on.map((g) => g[0] + CX + cw / 2)), Math.max(...on.map((g) => g[1] + CY + ch / 2))] : null;
  };
  const opt = (set) => T.host.call('selftest.pathOptions', { compId: T.compId, layerId: s.id, set });
  const on = async (pts) => (await T.read(s.id, [T0], pts))[0].cells.map((x) => r1(x[3] * 100)).join(' ');
  const was = await opt({}), out = { above: await on(want(1)), below: await on(want(-1)), at: await seen(), ae: was, wanted: { a: sh.vertices[0], z: sh.vertices[sh.vertices.length - 1] } };
  const tries = { reverse: { reverse: 1 }, first100: { first: was.first + 100 }, flat: { perpendicular: 0 }, left: { justify: 'left' }, right: { justify: 'right' } };
  const back = { reverse: was.reverse, first: was.first, perpendicular: was.perpendicular, justify: 'center' };
  for (const [k, set] of Object.entries(tries)) {
    try { const o = await opt(set); out[k] = { above: await on(want(1)), below: await on(want(-1)), at: await seen(), hidden: o.hidden.length ? o.hidden : undefined }; await opt(back); } catch (e) { out[k] = String(e.message || e).slice(0, 80); }
  }
  return out;
}

/* ---------- can the colours be read at all? ----------
 * v1.24 (the owner's first report, After Effects 26.5.4x3): five tools failed at once because the READER came back empty,
 * not because of them. So the reader is tried first on a plain white text, where the answer is known: white on each of the
 * three words, nothing under them. A tool is judged by colours only with a reader that got this right. */
const READERS = ['comp', 'layer'];
async function calibrate(services) {
  const host = services.host, tries = [];
  const b = await host.call('selftest.begin', { name: COMP, width: SCENE.width, height: SCENE.height, duration: SCENE.duration, frameRate: SCENE.fps, time: SCENE.time });
  try {
    const id = await helper(services, b.compId).text(WORDS), rect = (await helper(services, b.compId).read(id, [T0]))[0].rect;
    const pts = [0, 1, 2].map((k) => part(rect, 3, k)).concat([[rect[0] + rect[2] / 2, rect[1] + rect[3] * 3, rect[2] * 0.05, rect[3] * 0.35]]);
    for (const via of READERS) {
      try {
        const cells = (await helper(services, b.compId, via).read(id, [T0], pts))[0].cells;
        tries.push({ via, ok: cells.slice(0, 3).every((c) => c[3] > 0.1 && dist(c, [1, 1, 1]) < 0.1) && cells[3][3] < 0.05, cells });
      } catch (e) { tries.push({ via, ok: false, error: String(e.message || e).slice(0, 200) }); }
    }
  } finally { await host.call('selftest.end', { compId: b.compId, previousId: b.previousId }); }
  return { via: (tries.find((t) => t.ok) || {}).via || null, tries };
}

/* ---------- one tool ---------- */
const same = (a, b) => a.items === b.items && a.layers.join('\n') === b.layers.join('\n');
function changed(a, b) {
  const x = a.layers.filter((l) => !b.layers.includes(l)).concat(b.layers.filter((l) => !a.layers.includes(l))).map((l) => l.split(' ; ')[0]);
  return [...new Set(x)].slice(0, 4).join(', ') || `${b.items - a.items} project item(s)`;
}
const why = (run) => ((run.errors || []).join('; ') || (run.verification ? run.verification.checks.filter((c) => !c.ok).map((c) => `${c.label}: ${c.detail}`).join('; ') : '') || run.status).slice(0, 300);

async function pressUndo(host, compId, base) {
  const undo = { presses: 0, back: false, measured: true, ignored: 0 };
  let was = await host.call('selftest.fingerprint', { compId });
  while (!same(base, was) && undo.presses < MAX_UNDO) {
    const u = await host.call('selftest.undoLast', {});
    if (!u.found) break;
    undo.presses++; undo.label = undo.label || u.label;
    const now = await host.call('selftest.fingerprint', { compId });
    if (same(was, now)) undo.ignored++;
    was = now;
  }
  undo.back = same(base, was);
  if (undo.back) undo.measured = !(undo.presses > 1 && undo.ignored);
  else { undo.measured = undo.presses > undo.ignored; undo.left = changed(base, was); }
  return undo;
}

async function checkOne(services, c, opts) {
  const { host, executor, registry } = services;
  const row = { id: idOf(c), label: c.label, what: c.what, status: 'fail', detail: '', ms: 0 }, s = Date.now();
  const tool = registry.get(c.tool);
  if (!tool) return Object.assign(row, { detail: 'this tool is not in this plugin' });
  const args = Object.assign(Object.fromEntries(Object.entries(tool.params || {}).filter(([, p]) => p.default !== undefined).map(([k, p]) => [k, p.default])), c.args);
  let begin = null, T = null, state = null;
  const open = async () => {
    begin = await host.call('selftest.begin', { name: COMP, width: SCENE.width, height: SCENE.height, duration: SCENE.duration, frameRate: SCENE.fps, time: SCENE.time });
    T = helper(services, begin.compId, opts.via);
    state = await c.setup(T);
  };
  // the comp the user had open is the one the FIRST begin saw; a second scene must hand that one back
  let home = null;
  const close = async () => { if (!begin) return; const b = begin; begin = null; await host.call('selftest.end', { compId: b.compId, previousId: home }); };
  const run = (a, at) => executor.run(c.tool, a || args, Object.assign({ origin: 'user', approved: true, batchId: opts.batchId }, at === undefined ? {} : { at }));
  try {
    await open(); home = begin.previousId;
    const base = await host.call('selftest.fingerprint', { compId: begin.compId });
    await host.call('selftest.resetUndoLabels', {});
    if (c.bar) {
      let v;
      try { v = await checkBar(c, { run, state, T, services, base, args, fingerprint: () => host.call('selftest.fingerprint', { compId: begin.compId }) }); } catch (e) { v = bad(`the check stopped: ${String(e.message || e)}`.slice(0, 400)); }
      // a template and thick glass also make a pre-comp in the project: a row that failed half way takes its own runs back
      if (!v.ok) { try { await pressUndo(host, begin.compId, base); } catch (e) { /* the comp itself is removed below */ } }
      const u = v.undo;
      Object.assign(row, { detail: v.detail, numbers: v.numbers }, u ? { undo: u } : {});
      if (v.ok && u.measured && !(u.back && u.presses === 1)) row.detail = u.back ? `it needs ${u.presses} Ctrl+Z to come back` : `Ctrl+Z did not bring back: ${u.left}`;
      else if (v.ok) row.status = 'pass';
      return row;
    }
    const first = await run();
    if (first.status !== 'success') { row.detail = `it did not run: ${why(first)}`; return row; }
    if (c.reads) { // v1.47: a tool that only looks. There is nothing to undo, and the comp must be exactly as it was
      const v = same(base, await host.call('selftest.fingerprint', { compId: begin.compId })) ? await c.check(T, state, first, args) : bad('the comp was changed by a tool that only looks');
      return Object.assign(row, { detail: v.detail, numbers: v.numbers }, v.ok ? { status: 'pass' } : {});
    }
    if (same(base, await host.call('selftest.fingerprint', { compId: begin.compId }))) { row.detail = 'it reported success but nothing changed'; return row; }
    const undo = row.undo = await pressUndo(host, begin.compId, base);
    if (undo.back) await state.select(); else { await close(); await open(); }
    const again = await run();
    if (again.status !== 'success') { row.detail = `it ran once, then not again after Undo: ${why(again)}`; return row; }
    const blind = c.pixels && !opts.via;
    const v = blind ? { detail: 'it ran, but After Effects gave no colours to read, so the picture was not judged' } : await c.check(T, state, again, args);
    row.detail = v.detail; row.numbers = v.numbers;
    if (!blind && !v.ok) return row;
    if (undo.measured && !(undo.back && undo.presses === 1)) { row.detail = undo.back ? `it needs ${undo.presses} Ctrl+Z to come back` : `Ctrl+Z did not bring back: ${undo.left}`; return row; }
    row.status = blind ? 'unread' : 'pass';
  } catch (e) { row.detail = `the check stopped: ${String(e.message || e)}`.slice(0, 400); } finally {
    try { await close(); } catch (e) { row.detail += ` · cleanup: ${e.message}`; }
    row.ms = Date.now() - s;
  }
  return row;
}

/** The checks of a plugin (`has(toolId)` says what it holds) — all 37 in the full panel. */
const checksFor = (has) => CHECKS.filter((c) => !has || has(c.tool));

/**
 * Run them. opts: { checks, shouldStop(), onProgress(i, total, check, rows) }
 * → { moe, ae, startedAt, reader: { via, tries }, rows: [{ id, label, what, status, detail, numbers, undo, ms }], totals, stopped, ms }
 * status: pass · fail · unread (it ran, but the colours could not be read: neither a pass nor the tool's failure)
 */
async function runToolChecks(services, opts = {}) {
  const started = Date.now(), list = opts.checks || CHECKS, batchId = `toolcheck-${started}`;
  const report = { kind: 'toolcheck', moe: services.version, startedAt: new Date(started).toISOString(), ae: {}, rows: [], stopped: false };
  try { const i = await services.host.call('host.ping', {}); report.ae = { appVersion: i.appVersion, os: i.os, language: i.language }; } catch (e) { /* the first check says why */ }
  for (let i = 0; i < list.length; i++) {
    if (opts.shouldStop && opts.shouldStop()) { report.stopped = true; break; }
    if (opts.onProgress) opts.onProgress(i, list.length, list[i], report.rows);
    if (list[i].pixels && !report.reader) {
      try { report.reader = await calibrate(services); } catch (e) { report.reader = { via: null, tries: [], error: String(e.message || e).slice(0, 200) }; }
    }
    const row = await checkOne(services, list[i], { batchId, via: report.reader && report.reader.via });
    if (row.status === 'fail') services.logger.warn('toolcheck', `${row.id} failed`, { detail: row.detail });
    report.rows.push(Object.assign(row, { moe: report.moe, ae: report.ae.appVersion || '' }));
  }
  report.ms = Date.now() - started;
  report.totals = totalsOf(report.rows);
  return report;
}

const totalsOf = (rows) => {
  const n = (f) => rows.filter(f).length;
  return { pass: n((r) => r.status === 'pass'), fail: n((r) => r.status === 'fail'), unread: n((r) => r.status === 'unread'), undoUnmeasured: n((r) => r.undo && !r.undo.measured) };
};

/**
 * v1.24.4 - the owner: "20 of 21 pass and each update makes me test all 21 again". A pass is kept, also across updates:
 * only what has not passed is left. A tool (or its check) that changes after it passed gets `since: '<version>'` in CHECKS,
 * and a pass from an older version no longer counts.
 * v1.24.11: `seenIn: 26` = After Effects 26 is where it failed; in that version, a pass from another one does not settle it
 * (the owner has 2025 and 2026: the fixes passed in 25.6.6, the faults were found in 26.5.4). ae = the version running now.
 */
function leftOf(list, report, ae) {
  const by = new Map(((report && report.rows) || []).map((r) => [r.id, r]));
  return list.filter((c) => {
    const r = by.get(idOf(c));
    if (!r || r.status !== 'pass') return true;
    if (c.seenIn && parseInt(ae, 10) === c.seenIn && parseInt(r.ae || (report.ae && report.ae.appVersion), 10) !== c.seenIn) return true;
    return !!c.since && compare(r.moe || report.moe || '0.0.0', c.since) < 0;
  });
}

/** The kept result with the rows just run put in: each row says which MOE and After Effects it came from. */
function mergeReport(was, now) {
  if (!was || !(was.rows || []).length) return now;
  const by = new Map(was.rows.map((r) => [r.id, Object.assign({ moe: was.moe, ae: (was.ae && was.ae.appVersion) || '' }, r)]));
  now.rows.forEach((r) => by.set(r.id, r));
  const order = CHECKS.map(idOf), rows = [...by.values()].filter((r) => order.includes(r.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  return Object.assign({}, now, { rows, totals: totalsOf(rows), reader: now.reader || was.reader });
}

module.exports = { CHECKS, idOf, SCENE, COMP, checksFor, runToolChecks, leftOf, mergeReport };
