/** Shared by the MOE Quick window clips: the wheel's geometry in the preview (?mode=quick, 420 px viewport). */
const C = { x: 210, y: 210 };
/** The point on slice i (0 = top, clockwise, 45° each) at a radius from the middle. */
const at = (i, rad = 108) => ({ x: C.x + rad * Math.sin(i * Math.PI / 4), y: C.y - rad * Math.cos(i * Math.PI / 4) });
/** The window's inside, under the preview's frame (the round window over After Effects is cut to the disc). */
const REGION = { x: 18, y: 30, width: 356, height: 372 };
const DISC = { x: 52, y: 52, width: 316, height: 316 };
/** What MOE Quick's window is cut to (extension/app/main.js SHAPED, v1.28). */
const SHAPED = '.pie-ring .pie-disc, .pie-centre, .pie-x, .pie-set, .pie-res, .qk-done, .qs';
/** The pointer sweeps round the rim from slice i0 to slice i1 in n frames (the wheel aims where it points). */
async function sweep(r, i0, i1, n = 40, rad = 108) {
  const p = r.p; r.vis = 1;
  for (let k = 1; k <= n; k++) {
    const t = k / n, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, q = at(i0 + (i1 - i0) * e, rad);
    r.x = q.x; r.y = q.y; await p.mouse.move(r.x, r.y); await r.frame();
  }
}
/** Types text a letter every `per` frames, as a hand does. */
async function type(r, text, per = 3) { for (const ch of [...text]) { await r.p.keyboard.type(ch); await r.idle(per); } }
module.exports = { C, at, REGION, DISC, SHAPED, sweep, type };
