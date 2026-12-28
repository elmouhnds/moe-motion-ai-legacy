'use strict';
/** The sample Premiere: a small timeline and a frame that really change. Nothing here is Premiere, and no time measured here is Premiere's. */
const COL = { v: '#6f63c7', a: '#3f8f6b' }, N = 60;
const fresh = () => [
  { id: 1, t: 0, s: 0, d: 18, n: 'Interview.mp4', p: 0 }, { id: 2, t: 0, s: 18, d: 14, n: 'City.mp4', p: 1 }, { id: 3, t: 0, s: 32, d: 20, n: 'Desert.mp4', p: 2 },
  { id: 4, t: 1, s: 0, d: 52, n: 'Music.wav', audio: true }];
let clips = fresh(), sel = [2], head = 24, mark = [], inout = null, id = 10, past = [], app = null;
const PIC = ['linear-gradient(160deg,#c98a5b,#5c3a4e)', 'linear-gradient(160deg,#2c4f86,#8f5aa8 60%,#e79a62)', 'linear-gradient(170deg,#7fb2d6 45%,#d9a35c 46%,#a8672f)'];
const snap = () => past.push(JSON.stringify([clips, sel, mark, inout]));
function undo() { const p = past.pop(); if (p) { [clips, sel, mark, inout] = JSON.parse(p); draw(); } }
const S = () => clips.filter((c) => sel.includes(c.id));
const at = () => clips.find((c) => !c.audio && head >= c.s && head < c.s + c.d);
const el = (c, css, txt) => { const e = document.createElement('div'); e.className = c; if (css) e.style.cssText = css; if (txt) e.textContent = txt; return e; };
function draw() {
  const tl = document.getElementById('tl'), vw = document.getElementById('vw'), c = at(), pc = (x) => `${(x / N) * 100}%`;
  vw.replaceChildren();
  if (c && !c.off) {
    const f = [], x = c.fx || {}; if (x['Gaussian Blur'] !== undefined) f.push(`blur(${x['Gaussian Blur'] / 5}px)`); if (x['Lumetri Color'] !== undefined) f.push('saturate(1.7) contrast(1.15)'); if (x['Black & White'] !== undefined) f.push('grayscale(1)'); if (x['Brightness & Contrast'] !== undefined) f.push('brightness(1.25)');
    const pic = el('pic', `background:${PIC[c.p]};filter:${f.join(' ') || 'none'};opacity:${(c.opacity === undefined ? 100 : c.opacity) / 100};transform:scale(${(c.scale === undefined ? 100 : c.scale) / 100}) rotate(${c.rotation || 0}deg)`);
    pic.appendChild(el('sun')); pic.appendChild(el('nm', '', c.n.replace(/\..*/, ''))); if (x.Mosaic !== undefined) pic.appendChild(el('mos', `background-size:${Math.max(8, 400 / Math.max(1, x.Mosaic))}px ${Math.max(8, 400 / Math.max(1, x.Mosaic))}px`)); vw.appendChild(pic);
  }
  tl.replaceChildren(el('rul'));
  mark.forEach((m) => tl.firstChild.appendChild(el('mk', `left:${pc(m)}`)));
  if (inout) tl.firstChild.appendChild(el('io', `left:${pc(inout[0])};width:${pc(inout[1] - inout[0])}`));
  [0, 1].forEach((t) => {
    const r = el('trk'); r.appendChild(el('tn', '', t ? 'A1' : 'V1')); const lane = el('lane'); r.appendChild(lane);
    clips.filter((k) => k.t === t).forEach((k) => {
      const e = el(`cl${sel.includes(k.id) ? ' s' : ''}${k.off ? ' off' : ''}`, `left:${pc(k.s)};width:calc(${pc(k.d)} - 1px);background:${k.nest ? '#3a8a7c' : k.audio ? COL.a : COL.v}`);
      e.appendChild(el('ct', '', `${Object.keys(k.fx || {}).length ? 'fx  ' : ''}${k.n}${k.speed ? ` [${k.speed}%]` : ''}`)); if (k.tr) e.appendChild(el('tr', '', k.tr));
      e.onpointerdown = (v) => { v.stopPropagation(); if (v.shiftKey) sel = sel.includes(k.id) ? sel.filter((i) => i !== k.id) : sel.concat(k.id); else sel = [k.id]; const b = lane.getBoundingClientRect(); head = Math.round(Math.max(0, Math.min(N, ((v.clientX - b.left) / b.width) * N))); draw(); };
      lane.appendChild(e);
    });
    lane.onpointerdown = (v) => { const b = lane.getBoundingClientRect(); head = Math.round(((v.clientX - b.left) / b.width) * N); sel = []; draw(); };
    lane.appendChild(el('ph', `left:${pc(head)}`)); tl.appendChild(r);
  });
}
const later = { 'Speed/Duration...': 1, 'Nest...': 1, 'Audio Gain...': 1, 'Paste Attributes...': 1, 'Export Frame...': 1, 'Export Media...': 1, 'New Sequence...': 1, 'Import...': 1 };
/** What was picked, done on the sample. */
function run(a, ref, v) {
  const k = ref.slice(0, ref.indexOf(':')), n = ref.slice(k.length + 1), s = S(); let say = 'ok';
  if (!s.length && k !== 'ae') { a.toast('select a clip', 3200, 'warn'); return; }
  snap();
  if (k === 'val') s.forEach((c) => { c[n] = v; });
  else if (k === 'fx') s.filter((c) => !c.audio).forEach((c) => { c.fx = Object.assign({}, c.fx, { [n]: v === undefined ? 20 : v }); });
  else if (k === 'tr') s.forEach((c) => { c.tr = n; });
  else if (n === 'Add Edit') { const hit = (s.length ? s : clips).filter((c) => head > c.s && head < c.s + c.d); hit.forEach((c) => { const b = Object.assign({}, c, { id: ++id, s: head, d: c.s + c.d - head, tr: null }); c.d = head - c.s; clips.push(b); }); if (!hit.length) { past.pop(); a.toast('the playhead is not on this clip', 3600, 'warn'); return; } }
  else if (n === 'Ripple Delete') s.slice().sort((x, y) => y.s - x.s).forEach((c) => { clips = clips.filter((x) => x !== c); clips.forEach((x) => { if (x.t === c.t && x.s > c.s) x.s -= c.d; }); });
  else if (n === 'Clear') clips = clips.filter((c) => !s.includes(c));
  else if (n === 'Enable') s.forEach((c) => { c.off = !c.off; });
  else if (n === 'Speed/Duration...') s.forEach((c) => { const d = Math.max(2, Math.round(c.d / 2)); clips.forEach((x) => { if (x.t === c.t && x.s > c.s) x.s -= c.d - d; }); c.d = d; c.speed = 200; });
  else if (n === 'Nest...') s.forEach((c) => { c.nest = true; c.n = `Nested ${c.n.replace(/\..*/, '')}`; });
  else if (n === 'Cross Dissolve') s.forEach((c) => { c.tr = n; });
  else if (n === 'Constant Power') s.forEach((c) => { c.tr = 'Constant Power'; });
  else if (n === 'Add Marker') mark.push(head);
  else if (n === 'Select All') sel = clips.map((c) => c.id);
  else if (n === 'Mark Clip') { const c = at(); if (c) inout = [c.s, c.s + c.d]; }
  else { past.pop(); say = 'win'; }
  sel = sel.filter((i) => clips.some((c) => c.id === i));
  draw();
  if (say === 'win') a.quickPicked = { name: a.quickPicked ? a.quickPicked.name : n, on: later[n] ? 'opens its own window in Premiere' : 'runs in Premiere', undo: false };
  a.toast('done', 2600, 'ok');
}
module.exports = { run, undo, draw, sel: S, reset: (s) => { clips = fresh(); sel = s; head = 24; mark = []; inout = null; past = []; draw(); }, bind: (a) => { app = a; } };
