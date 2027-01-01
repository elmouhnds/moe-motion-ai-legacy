'use strict';
/**
 * Pie menu (v0.8): eight actions around the pointer, chosen by direction.
 *
 *   Hold Q  (or hold the right mouse button) → point toward a slice → release = run it.
 *   Tap Q / the header button                → the pie stays open: click a slice, or press 1–8.
 *   Centre (v1.0)                             → a search box: MOE tools + After Effects effects, presets, commands.
 *   ✕, Esc or a click outside                → cancel; releasing on no slice keeps it open — nothing is forced.
 *
 * The slices come from actions.slotsFor(): the smart set for what is selected (keyframes, text,
 * shapes, one layer, several layers, nothing) or the user's own pie (Settings › Pie menu).
 * Each slice uses the tool's own readiness check, so a slice that cannot run explains why instead.
 * Works while the panel has keyboard focus (CEP panels do not receive keys while AE has focus).
 *
 * MOE Quick's own window (standalone) draws the same eight as one of five looks (v1.26, quickLooks.js, docs/features/
 * QUICK_LOOKS.md): the look only draws; what is chosen, and how, is decided here.
 * v1.27 (docs/features/QUICK_NUMBERS.md): in that window a name may be typed with its number ("blur 40"), and a slice whose
 * three dots show can be pressed and pulled outward for it. A plain click is as it was.
 */
const { h, icon } = require('./dom');
const actions = require('./actions');
const SC = require('./scope');
const K = require('./quickLooks');
const AM = require('../../features/quickapply/amounts');
const W = require('./host');

const R = 86;          // slice centres from the pie centre
const DEAD = 22;       // centre zone: no slice
const HOLE = 46;       // v1.0: the centre disc that holds the search box
const OUTER = R + 58;  // a click further out closes the pie
const PULL = 6;        // v1.27: a press that moved less than this along the slice is a click
const SVGNS = 'http://www.w3.org/2000/svg';

/** Slice under a point (pure): -1 = centre, else 0…7 with 0 = north, clockwise. */
function sliceAt(dx, dy) {
  const d = Math.hypot(dx, dy);
  if (d < DEAD) return -1;
  const a = (Math.atan2(dx, -dy) * 180 / Math.PI + 360 + 22.5) % 360; // 0° = up, clockwise
  return Math.floor(a / 45);
}

/** Donut sector path for slice i (SVG coords centred on 0,0). */
function sectorPath(i, r0, r1) {
  const a0 = (i * 45 - 22.5 - 90) * Math.PI / 180, a1 = (i * 45 + 22.5 - 90) * Math.PI / 180;
  const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  return `M ${p(r0, a0)} L ${p(r1, a0)} A ${r1} ${r1} 0 0 1 ${p(r1, a1)} L ${p(r0, a1)} A ${r0} ${r0} 0 0 0 ${p(r0, a0)} Z`;
}

let current = null;

function close() {
  if (!current) return;
  // 1.0.2 (review): the pie is closed BEFORE its onClose runs — MOE Quick's onClose asks isOpen() to tell a user's
  // close from a redraw, and saw its own, still-open pie, so the window never closed itself.
  const c = current;
  current = null;
  c.cleanup();
}

/**
 * Open the pie centred near (clientX, clientY).
 * hold: 'key' (released with Q up) | 'mouse' (released with the right button) | null (click mode).
 * onClose: called once when the pie goes away (the MOE Quick window closes itself with it).
 *
 * v1.0 (the owner): the CENTRE is a search box — type a tool, a preset, an After Effects effect, an animation preset or
 * a menu command and run it, like FX Console (quickSearch.js). Nothing is forced: releasing in the centre (or on no
 * slice) keeps the pie open to type in, and ✕ / Esc / a click outside cancel without running anything.
 */
const TAP = { min: 150, max: 700, def: 350 };
const tapMs = (app) => { const v = Number(((app.services.settings.get().ui || {}).pie || {}).tapMs); return Number.isFinite(v) ? Math.max(TAP.min, Math.min(TAP.max, v)) : TAP.def; };

function open(app, clientX, clientY, { hold = null, onClose = null, standalone = false, onShape = null, still = false, soft = false } = {}) {
  const left = () => document.querySelectorAll('.pie-ov.gone').forEach((el) => el.remove());
  left(); close(); if (!soft) left(); // v1.54 soft: what was there goes first, on its own disc (app.css qk-from)
  const onGone = [];
  const QS = require('./quickSearch');
  const s = app.state.get();
  const plugin = SC.pluginOf(app);
  // v1.12: My pie belongs to MOE Quick (and the full panel); a plugin's pie is always its own smart set
  const pieSet = plugin && plugin !== 'quick' ? { mode: 'smart' } : (app.services.settings.get().ui.pie || {});
  const PRO = standalone && W.pro && require('./scope').quickAlone(app) ? W.pro() : null, pro = !!(PRO && app.pro); // v1.40 the other side of the wheel (host.js pro)
  const refs = pro ? PRO.slots(app) : plugin === 'quick' ? require('./quickPie').slotsFor(app, s.ctx, pieSet) : actions.slotsFor(s.ctx, pieSet, plugin);
  const slots = refs.map((r) => actions.resolve(r));
  // v1.25: a slice may hold a tool of a MOE plugin that is not on this computer - it says where it is
  const ready = slots.map((a) => { if (!a) return { ok: false, hint: 'Empty slot' }; const m = SC.missing(app, a); return m ? { ok: false, hint: `in ${m}` } : a.ready(app); });
  const qm = plugin === 'quick' ? require('./quickPie').modeHere(app, pieSet) : pieSet.mode;
  const ctxName = pro ? 'Pro' : qm === 'mine' ? 'My pie' : `${qm === 'ae' ? `${W.app} · ` : ''}${standalone && W.cases && require('./quickPie').kindHere(app, s.ctx) === 'audio' ? 'Sound' : actions.CONTEXT_LABEL[actions.profile(s.ctx)]}`;
  const last = s.last;
  if (standalone) app.quickPicked = null; // what the answer after a run is about (shell.js doneCard)
  const L = standalone ? K.create(K.idOf(pieSet)) : null; // the look of MOE Quick's window
  if (L && L.stop) onGone.push(L.stop);
  let hi = -2; // -2 = nothing yet, -1 = centre
  const opened = Date.now();
  let moved = false;
  let found = [], sel = 0, head = null, recent = false; // recent: the search shows what was used last
  // v1.25 MOE Quick's window: how much is selected, in the centre; shortcuts as plain words ("Ctrl Shift F9")
  const c0 = s.ctx || {}, nk = (c0.properties || []).reduce((n, p) => n + ((p.selectedKeys || []).length), 0), nl = (c0.layers || []).length;
  const ctxLine = (W.line && W.line(s.ctx)) || (nk ? `${nk} key${nk > 1 ? 's' : ''}` : nl ? `${nl} ${nl > 1 ? W.MANY : W.ONE}` : 'No selection');
  const keysOf = (k) => (standalone ? String(k).split('+').join(' ') : k);

  const input = h('input', { class: 'pie-q', type: 'text', placeholder: 'Search…', spellcheck: 'false', 'aria-label': W.search, 'data-fresh': '' });
  const centreCtx = h('span', { class: 'pie-c-k' }, ctxName);
  const rep = last && !standalone ? h('button', { class: 'pie-rep', title: `Repeat ${last.label} (F4)`, 'aria-label': `Repeat ${last.label}`, onclick: () => { close(); app.repeatLast(); } }, icon('repeat', 'xs'), h('span', {}, last.label)) : null;
  // v1.25: where you point, said in the centre
  const say = standalone ? h('div', { class: 'pie-say', 'aria-hidden': 'true' }) : null;
  const centre = h('div', { class: 'pie-centre' }, h('span', { class: 'pie-q-i' }, icon('search', 'xs')), input, centreCtx, rep, say);
  // v1.49 (the owner): a click anywhere else closes the wheel, so MOE Quick's own window has no X. Esc as always
  const cancel = standalone && require('../quickLauncher').LOOSE ? null : h('button', { class: 'pie-x', title: 'Cancel — nothing runs (Esc)', 'aria-label': 'Cancel', onclick: () => close() }, icon('x', 'sm'));
  // v1.28 the settings, across from the cancel (docs/features/QUICK_SETTINGS.md): in the plugin's own window only
  const gear = standalone && require('./scope').quickAlone(app) ? h('button', { class: 'pie-set', title: pro ? 'Choose your eight' : W.settings ? 'Settings. Right-click a tool on the wheel to change it' : 'Settings', 'aria-label': pro ? 'Choose your eight' : 'Settings', onclick: () => { if (pro) { PRO.pick(app); return; } app.quickSheet = true; close(); require('./quickSettings').open(app); } }, icon('gear', 'sm')) : null;
  /* A right click on a slice changes it: its tools, and back to the wheel with what was picked (host.js settings: a program with its own pages). */
  const change = gear && W.settings ? (i) => { if (pro) { PRO.pick(app, i); return; } app.quickSheet = true; close(); require('./quickSettings').open(app, 'slices', i); } : null;
  const flip = () => { app.pro = !pro; app.showQuick({ still: true, soft: true }); };
  const other = PRO ? h('button', { class: 'pie-set pie-pro', title: pro ? 'Back to the everyday wheel (Tab)' : 'Pro commands (Tab)', 'aria-pressed': String(pro), onclick: flip }, 'Pro') : null;
  const list = h('div', { class: 'pie-res-list', role: 'listbox' });
  const foot = h('div', { class: 'pie-res-foot' });
  const res = h('div', { class: 'pie-res' }, list, foot);

  // Background ring + highlight sector (updated by setAttribute, no re-render).
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('class', 'pie-ring');
  svg.setAttribute('viewBox', `${-OUTER} ${-OUTER} ${OUTER * 2} ${OUTER * 2}`);
  svg.setAttribute('aria-hidden', 'true');
  const ring = document.createElementNS(SVGNS, 'circle');
  ring.setAttribute('r', String(R + 34)); ring.setAttribute('class', 'pie-disc');
  const hole = document.createElementNS(SVGNS, 'circle');
  hole.setAttribute('r', String(HOLE)); hole.setAttribute('class', 'pie-hole');
  const hl = document.createElementNS(SVGNS, 'path');
  hl.setAttribute('class', 'pie-hl');
  if (L) { svg.setAttribute('viewBox', `${-K.BOX} ${-K.BOX} ${K.BOX * 2} ${K.BOX * 2}`); svg.append(...L.nodes()); if (L.rim) svg.dataset.rim = L.rim; } else svg.append(ring, hl, hole);

  const RS = L ? L.r : R;
  const buttons = slots.map((a, i) => {
    const ang = (i * 45 - 90) * Math.PI / 180;
    const b = h('button', {
      class: `pie-slot ${L && a ? `fam-${K.famOf(a)}` : ''} ${a ? '' : 'empty'} ${ready[i].ok ? '' : 'blocked'} ${a && a.kbd ? 'has-kbd' : ''}`, role: 'menuitem',
      title: a ? `${i + 1} · ${a.label}${a.kbd ? ` · ${W.app}: ${a.kbd}` : ''}${ready[i].ok ? '' : ` — ${ready[i].hint}`}` : 'Empty slot (MOE Quick Home › My pie)',
      'aria-label': a ? `${a.label}${ready[i].ok ? '' : `, ${ready[i].hint}`}` : 'Empty slot',
      style: { left: `${(RS * Math.cos(ang)).toFixed(1)}px`, top: `${(RS * Math.sin(ang)).toFixed(1)}px` },
      onclick: (e) => { if (!pulled) choose(i, e); }
    }, a ? icon(a.icon || 'bolt') : icon('plus'), h('span', { class: 'pie-l' }, a ? a.label : '—'), h('span', { class: 'pie-n' }, String(i + 1)),
      // v1.12 MOE Quick: an After Effects command shows its own shortcut — the pie is also the cheat sheet
      a && a.kbd ? h('span', { class: 'pie-kbd' }, keysOf(a.kbd)) : null);
    return b;
  });
  /* v1.27 the slices that take a number: three dots on their rim, and the level a pull fills them to. */
  const amounts = slots.map((a, i) => (L && a && ready[i].ok ? AM.of(a) : null)).map((x) => (x && !x.colour ? x : null));
  const grips = amounts.map((x, i) => {
    if (!x) return null;
    const g = document.createElementNS(SVGNS, 'path');
    g.setAttribute('class', 'pie-grip'); g.setAttribute('transform', `rotate(${i * 45})`);
    g.setAttribute('d', (L.dots || [-3.6, 0, 3.6]).map((d) => { const [px, py] = K.polar(d, L.grip || K.GRIP); return `M ${px.toFixed(2)} ${py.toFixed(2)} h .01`; }).join(' '));
    return g;
  });
  const level = document.createElementNS(SVGNS, 'path'); level.setAttribute('class', 'pie-level');
  const edge = document.createElementNS(SVGNS, 'path'); edge.setAttribute('class', 'pie-level-edge');
  if (L) { svg.append(...grips.filter(Boolean), level, edge); level.style.fill = level.style.stroke = K.tint(); }
  if (L && L.onPlace) L.onPlace((i, x, y) => {
    if (grips[i]) grips[i].setAttribute('transform', `rotate(${(Math.atan2(x, -y) * 180 / Math.PI).toFixed(2)})`); buttons[i].style.left = `${x.toFixed(1)}px`; buttons[i].style.top = `${y.toFixed(1)}px`; });

  const pie = h('div', { class: `pie${standalone ? ` standalone${still ? ' still' : ''} qk-wheel look-${K.idOf(pieSet)}` : ''}`, role: 'menu', 'aria-label': `Pie menu · ${ctxName}` }, svg, buttons, centre, cancel, gear, other, res);
  const overlay = h('div', { class: `overlay pie-ov${soft ? ' soft' : ''}`, 'data-fresh': '' }, pie);
  document.body.appendChild(overlay);
  // Coordinates relative to the overlay (it is the panel window in AE; a frame in the web preview).
  const box = overlay.getBoundingClientRect();
  const m = OUTER - 20;
  let cx = standalone ? box.width / 2 : Math.min(Math.max(clientX - box.left, m), Math.max(m, box.width - m));
  let cy = standalone ? box.height / 2 : Math.min(Math.max(clientY - box.top, m), Math.max(m, box.height - m));
  const put = () => { pie.style.left = `${cx}px`; pie.style.top = `${cy}px`; };
  put();
  /* v1.0.2: MOE Quick's window is placed under the pointer while this page is still laying out, so the first
     measurement can be of a window that has no size yet — the wheel then drew in the top-left corner instead of
     the middle. Standing in the middle of whatever the window turns out to be is the whole job here. */
  const recentre = () => { const r = overlay.getBoundingClientRect(); if (!r.width || !r.height) return; cx = r.width / 2; cy = r.height / 2; put(); };
  /* v1.0.2 MOE Quick: the window is given the SHAPE of what is drawn (core/platform/shapeWin.js). This only says
     WHEN the drawing changed — the measuring is one place, app/main.js, because the window must follow everything
     the page draws, the toast after a run included, not only this pie. */
  const shapeNow = () => { if (onShape) onShape(); };
  const shapeSoon = () => { if (onShape) requestAnimationFrame(() => requestAnimationFrame(shapeNow)); };
  if (standalone) {
    // a redraw must put the shape back in the same breath, not a frame later — but only once the window has a size,
    // or the very first open would shape itself around a pie that is still standing in the corner
    if (box.width && box.height) shapeNow();
    requestAnimationFrame(() => { recentre(); shapeNow(); });
    const onResize = () => { recentre(); shapeSoon(); };
    // the window may have got its size with no resize event left to hear: look again for a moment
    [40, 90, 160, 280].forEach((ms) => { const t = setTimeout(() => { recentre(); shapeNow(); }, ms); onGone.push(() => clearTimeout(t)); });
    window.addEventListener('resize', onResize);
    onGone.push(() => window.removeEventListener('resize', onResize));
  }
  const centreAbs = () => { const r = overlay.getBoundingClientRect(); return { x: r.left + cx, y: r.top + cy }; };
  const searching = () => recent || input.value.trim().length > 0;

  function highlight(i) {
    if (i === hi) return;
    hi = i;
    buttons.forEach((b, k) => b.classList.toggle('hot', k === i));
    grips.forEach((g, k) => { if (g) g.classList.toggle('on', k === i); });
    const a = i >= 0 ? slots[i] : null;
    if (L) {
      centreCtx.textContent = ctxLine;
      pie.classList.remove('refused'); pie.classList.toggle('aiming', !!a); pie.classList.toggle('no', !!a && !ready[i].ok);
      say.className = 'pie-say';
      if (a) say.replaceChildren(h('b', {}, a.label), h('span', {}, ready[i].ok ? (amounts[i] ? 'pull for a number' : a.kbd ? keysOf(a.kbd) : `press ${i + 1}`) : ready[i].hint));
      L.aim(a ? i : -1, !!a && !ready[i].ok, a, say);
      return;
    }
    if (i >= 0) { hl.setAttribute('d', sectorPath(i, HOLE, R + 34)); hl.style.display = ''; } else hl.style.display = 'none';
    centreCtx.textContent = a ? (ready[i].ok ? `${a.label}${a.kbd ? ` · ${a.kbd}` : ''}` : `${a.label} — ${ready[i].hint}`) : ctxName;
  }
  highlight(-1);

  /** What a result is, by its small picture: an effect, a preset, a menu command or a MOE tool. */
  const KIND = { 'ae-value': ['val', 'sliders'], 'ae-effect': ['fx', 'wand'], 'ae-preset': ['preset', 'presets'], 'ae-command': ['cmd', 'menu'], 'ae-pro': ['cmd', 'star'] };
  const kindIcon = (it) => { const [k, ic] = KIND[it.kind] || ['moe', it.icon || 'tools']; return h('span', { class: `pie-kind k-${k}` }, icon(ic, 'xs')); };
  let at = {}; // where the pointer rests
  const options = () => [...list.querySelectorAll('[role=option]')];
  function drawResults() {
    while (list.firstChild) list.removeChild(list.firstChild);
    // v1.46 the wheel stays painted behind the list until the window has the list's outline, or the window's own ground shows there
    if (standalone && searching() && !pie.classList.contains('searching')) { pie.classList.add('hold'); setTimeout(() => pie.classList.remove('hold'), 140); }
    pie.classList.toggle('searching', searching());
    if (!searching()) { shapeSoon(); return; }
    if (head) list.appendChild(h('div', { class: 'pie-res-head' }, head));
    const loading = !QS.catalogOf(app).ready();
    if (!found.length) list.appendChild(h('div', { class: 'pie-res-empty' }, loading ? `Reading ${W.reading}…` : 'Nothing matches — try other words'));
    found.forEach((it, i) => list.appendChild(h('div', {
      class: 'pie-res-item', role: 'option', 'aria-selected': String(i === sel),
      // v1.26: only a hand that moved picks a row - a list that opens under a still pointer keeps its first one for Enter
      onpointermove: (e) => { if (e.clientX !== at.x || e.clientY !== at.y) mark(i); }, onclick: (e) => runFound(i, e)
    }, standalone ? kindIcon(it) : icon(it.icon || 'tools', 'sm'), h('span', { class: 'pn' }, marked(it)), standalone ? null : h('span', { class: 'pd' }, it.desc || ''), h('span', { class: 'ws' }, standalone ? it.tag : it.ws || '', it.shown ? h('b', { class: `pie-am ${it.pending ? 'wait' : ''}` }, it.colour ? h('i', { style: { background: it.colour } }) : null, it.shown) : null))));
    if (loading && found.length) list.appendChild(h('div', { class: 'pie-res-empty' }, `Still reading ${W.reading}…`));
    mark(sel);
    shapeSoon();
  }
  /** The name with the letters that matched in bold. */
  function marked(it) {
    const out = []; let at = 0;
    (it.hit || []).slice().sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a < at) return; out.push(it.name.slice(at, a), h('b', {}, it.name.slice(a, b))); at = b; });
    return out.concat(it.name.slice(at)).filter((x) => x !== '');
  }
  /** What Enter will do, and to how much, before it is pressed. */
  function footer() {
    const it = found[sel], k = (...t) => t.map((x) => h('kbd', {}, x));
    if (it && it.pending) { foot.replaceChildren(h('span', {}, 'A colour is # and 3 or 6 digits')); return; }
    const keyed = !!it && !!it.spec && !!it.spec.sides; // Easy Ease with a number works on the selected keys
    const tool = it && it.tool ? app.services.registry.get(it.tool) : null; // a MOE tool that works on layers says on how many
    const on = it && !keyed && (/^ae-(effect|preset|value)$/.test(it.kind) || (standalone && !!tool && (tool.requires || {}).minLayers > 0));
    foot.replaceChildren(...(!it ? [h('span', {}, k('Esc'), ' cancel')] : [
      h('span', {}, k('Enter'), keyed ? (nk ? ` on ${nk} key${nk > 1 ? 's' : ''}` : ' needs keyframes') : on ? (nl ? ` on ${nl} ${nl > 1 ? W.MANY : W.ONE}` : ` needs a ${W.ONE}`) : ' run'),
      it.kind === 'ae-effect' && W.adjust ? h('span', {}, k('Ctrl', 'Enter'), ' adjustment layer') : h('span', {}, k('Esc'), ' cancel')]));
  }
  function mark(i) {
    sel = i; options().forEach((el, k) => el.setAttribute('aria-selected', String(k === sel)));
    footer();
  }
  function search() {
    const q = input.value.trim();
    // v1.27 a name with a number: the things that take one first, then whatever is really called that
    const nums = standalone ? QS.numbers(app, input.value) : [], plain = QS.results(app, input.value);
    recent = false; found = nums.concat(nums.length ? plain.filter((x) => !nums.some((n) => n.id === x.id)) : plain).slice(0, 40); sel = 0; head = null;
    // v1.26 nothing by that name: say so, and offer what was used last (Enter runs nothing until one is picked)
    if (standalone && q && !found.length && QS.catalogOf(app).ready()) { found = QS.lately(app); sel = -1; head = [h('b', {}, `Nothing is called “${q}”`), found.length ? h('span', {}, usedTitle()) : null]; }
    drawResults();
  }
  const usedTitle = () => { const u = QS.usedOf(app); return found.some((x) => u[x.id]) ? 'What you used last' : 'Everyday'; };
  /** v1.26 a click on the empty search: what you used last - before the first use, what everybody starts with. */
  function showRecent() {
    if (input.value.trim()) return;
    recent = true; found = QS.lately(app); sel = 0; head = found.length ? h('div', { class: 'pie-tip' }, h('span', {}, usedTitle()), standalone ? h('span', {}, 'or a name and a number: ', h('i', {}, 'blur 40')) : null) : null;
    highlight(-1); drawResults();
  }
  if (standalone) centre.addEventListener('click', () => { if (!searching()) showRecent(); });
  // v1.28.2 what was picked can hold After Effects: the window is out of sight before it starts, or its last picture stays there, black
  // soon (Premiere's own shortcut): Premiere does nothing before the key, and the helper hears "hide" first, so there is nothing to wait for
  const go = (f, soon) => { if (standalone && app.quickHide) { const p = app.quickHide(); if (soon) f(); else p.then(f); } else f(); };
  function runFound(i, e) {
    const it = found[i];
    if (!it || it.pending) return;
    const mods = { adjustment: !!(e && (e.ctrlKey || e.metaKey)) };
    if (standalone) app.quickPicked = require('./quickPie').picked(app, it, mods);
    close();
    go(() => it.run(mods), it.soon);
  }
  input.addEventListener('input', search);
  // the catalogue of After Effects is read once per session; when it arrives, refresh what is on screen
  QS.catalogOf(app).get().then(() => { if (current && current.pie === pie && searching()) { if (recent) showRecent(); else search(); } }).catch(() => {});

  function choose(i, e) {
    const a = slots[i];
    // the selection may have changed since these eight were drawn: refused only on what is known now
    if (standalone && a && !ready[i].ok && !SC.missing(app, a)) ready[i] = a.ready(app);
    if (standalone && a && !ready[i].ok && !a.nav) { // v1.26 refused: the wheel stays open, and the centre says what it needs
      hold = null; highlight(i); pie.classList.add('refused');
      const need = ready[i].hint || 'cannot run here';
      say.className = 'pie-say'; say.replaceChildren(icon('info', 'sm'), h('b', {}, need[0].toUpperCase() + need.slice(1)), h('span', {}, a.label));
      return;
    }
    if (!a && change) { change(i); return; } // an empty slice asks what goes there
    if (standalone && a) app.quickPicked = require('./quickPie').picked(app, a);
    close();
    if (!a) { app.toast('Empty slot — fill it in MOE Quick Home › My pie', 3000, 'info'); return; }
    if (!ready[i].ok && !a.nav) { app.toast(`${a.label}: ${ready[i].hint}`, 4500, 'warn'); return; }
    go(() => a.run(app, e), a.soon);
  }

  /* v1.27 the pull. Every drag goes through scrub.track: it hears a release outside the window, and Esc. The number starts
     at a useful one and grows with the way outward along the slice; Ctrl is a fifth of the pace. Nothing is written to After
     Effects while the hand moves: the release is one run. */
  let pull = null, pulled = false;
  function startPull(e) {
    pulled = false;
    if (!L || e.button !== 0 || searching() || e.target.closest('.pie-set, .pie-centre, .pie-x, .pie-res')) return;
    const c = centreAbs(), dx = e.clientX - c.x, dy = e.clientY - c.y, i = hi, s2 = i >= 0 && amounts[i];
    if (!s2 || Math.hypot(dx, dy) > K.BOX) return;
    const [ux, uy] = K.polar(i * 45, 1), p = pull = { i, spec: s2, on: false, d: 0, raw: s2.from, x: e.clientX, y: e.clientY, v: null };
    require('./scrub').track(e, { el: e.target.closest('.pie-slot') || overlay, both: true, v0: null, back: null, per: 0, factor: () => 1,
      value: (_, m) => {
        const d = (m.clientX - p.x) * ux + (m.clientY - p.y) * uy; p.x = m.clientX; p.y = m.clientY;
        p.d += d; p.raw = Math.max(s2.low, Math.min(s2.max, p.raw + d * s2.per * (m.ctrlKey || m.metaKey ? 0.2 : 1)));
        if (!p.on && Math.abs(p.d) >= PULL) p.on = pulled = true;
        return p.on ? AM.pulled(s2, p.raw) : null;
      },
      live: (v) => { if (current && current.pie === pie) drawPull(p, v); },
      click: () => { pull = null; },
      commit: (v) => {
        pull = null;
        if (v === null || !current || current.pie !== pie) return; // it was a click, or the wheel is gone (the window lost After Effects' attention): nothing runs
        const a = slots[i], name = a.label;
        app.quickPicked = require('./quickPie').picked(app, { label: `${name} ${AM.show(s2, v)}`, spec: s2 });
        close(); go(() => QS.runAmount(app, s2, name, v));
      } });
  }
  function drawPull(p, v) {
    pie.classList.toggle('pulling', v !== null); buttons.forEach((b, k) => b.classList.toggle('me', v !== null && k === p.i));
    if (v === null) { if (p.on) { pull = null; level.removeAttribute('d'); edge.removeAttribute('d'); const at2 = hi; hi = -2; highlight(at2); input.focus({ preventScroll: true }); } return; }
    const wide = L.byDirection ? K.OPEN : 45, r1 = 57 + 94 * Math.max(0.2, AM.fullness(p.spec, v));
    level.setAttribute('d', K.wedge(p.i * 45, wide, 57, r1)); edge.setAttribute('d', K.rim(p.i * 45, wide, r1));
    say.className = 'pie-say val'; say.replaceChildren(h('b', {}, String(v), h('i', {}, p.spec.unit)), h('span', {}, p.spec.label));
  }
  const onMove = (e) => {
    on = true;
    if (pull || searching()) return;
    at = { x: e.clientX, y: e.clientY };
    const c = centreAbs();
    const dx = e.clientX - c.x, dy = e.clientY - c.y;
    if (Math.hypot(dx, dy) > 6) moved = true;
    // MOE Quick: the slice you touch, and between two of them the direction (the fan's slices open, so it goes by direction)
    const touched = L && !L.byDirection && e.target.closest ? buttons.indexOf(e.target.closest('.pie-slot')) : -1;
    if (L && L.move) L.move(dx, dy);
    highlight(touched >= 0 ? touched : sliceAt(dx, dy));
  };
  const onDown = (e) => {
    on = true;
    startPull(e);
    if (pie.contains(e.target)) return;
    const c = centreAbs();
    if (L && !searching() && Math.hypot(e.clientX - c.x, e.clientY - c.y) <= K.BOX) return; // on the wheel itself
    if (standalone || Math.hypot(e.clientX - c.x, e.clientY - c.y) > OUTER) { e.preventDefault(); close(); }
  };
  // MOE Quick: the whole slice is the button, not only its icon and name
  if (L) overlay.addEventListener('click', (e) => {
    const c = centreAbs();
    if (pulled) return;
    if (!searching() && hi >= 0 && !e.target.closest('.pie-slot, .pie-set, .pie-centre, .pie-x, .pie-res') && Math.hypot(e.clientX - c.x, e.clientY - c.y) <= K.BOX) choose(hi, e);
  });
  const release = () => {
    // Marking-menu release: a slice under the pointer runs; anywhere else the pie STAYS open to type in (never forced)
    // v1.12: how short a press counts as a tap (the pie stays open) — MOE Quick Home › Tap / Hold
    if (!moved && Date.now() - opened < tapMs(app)) { hold = null; input.focus({ preventScroll: true }); return; }
    if (hi >= 0) choose(hi); else { hold = null; highlight(-1); input.focus({ preventScroll: true }); }
  };
  const onUp = (e) => { if (hold === 'mouse' && e.button === 2) { e.preventDefault(); hold = null; release(); } };
  const onCtx = (e) => {
    e.preventDefault(); if (!change || app.quickPick || app.quickSheet || (pull && pull.on) || searching() || !e.target.closest || e.target.closest('.pie-set, .pie-centre, .pie-x, .pie-res')) return;
    const c = centreAbs(), dx = e.clientX - c.x, dy = e.clientY - c.y, on8 = buttons.indexOf(e.target.closest('.pie-slot')), i = on8 >= 0 ? on8 : Math.hypot(dx, dy) <= K.BOX ? sliceAt(dx, dy) : -1;
    if (i >= 0) change(i);
  };
  const onKeyDown = (e) => {
    if (app.quickPick) return; // the page over the wheel has the keys
    if (pull && pull.on) { if (e.key !== 'Escape') e.preventDefault(); return; } // Esc puts the slice back (scrub.track), not the wheel away
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (PRO && e.key === 'Tab' && !searching()) { e.preventDefault(); flip(); return; }
    if (hold === 'key' && e.key.toLowerCase() === 'q') { e.preventDefault(); return; } // the held Q repeats: never typed
    if (searching()) {
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(found.length - 1, sel + 1)); const c = options()[sel]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, sel - 1)); const c = options()[sel]; if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }
      else if (e.key === 'Enter') { e.preventDefault(); runFound(sel, e); }
      return;
    }
    if (/^[1-8]$/.test(e.key)) { e.preventDefault(); choose(Number(e.key) - 1); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (hi >= 0) choose(hi); return; }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) { e.preventDefault(); highlight(((hi < 0 ? (step > 0 ? -1 : 0) : hi) + step + 8) % 8); return; }
    // any other printable key starts a search (the box takes the focus before the character lands)
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && document.activeElement !== input) input.focus({ preventScroll: true });
  };
  const onKeyUp = (e) => { if (hold === 'key' && e.key.toLowerCase() === 'q') { e.preventDefault(); hold = null; release(); } };
  /* v1.0.2: "a click outside cancels" used to be this page's own pointerdown. Once the window is SHAPED, a click
     beside the chips is not on this window at all - it goes to After Effects - so losing the window is the cancel.
     Not in the first moment, though: the window is not focused the instant it is opened. */
  /* v1.51 (the owner: a click on the search or the gear closed the wheel): with the pointer on it, losing the keyboard is not a click elsewhere; the helper sees those. */
  const LOOSE = standalone && require('../quickLauncher').LOOSE; let on = true; const onLeave = () => { on = false; };
  const onBlur = () => { if (app.quickParked || (LOOSE && on)) return; // the wheel that waits has no focus to lose
    if (!standalone) { close(); return; } if (onShape && Date.now() - opened > 500) close(); };

  document.addEventListener('pointermove', onMove, true);
  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('pointerup', onUp, true);
  document.addEventListener('contextmenu', onCtx, true);
  document.addEventListener('keydown', onKeyDown, true);
  document.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', onBlur); document.documentElement.addEventListener('mouseleave', onLeave);
  /* v1.51 a key the helper heard because this page has no keyboard (core/platform/hotkeyWin.js Watch): the same keys, the same answers. */
  const NAMED = { 9: 'Tab', 13: 'Enter', 27: 'Escape', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown' };
  function typed(vk) {
    const c = vk === 32 ? ' ' : vk >= 48 && vk <= 57 ? String(vk - 48) : vk >= 96 && vk <= 105 ? String(vk - 96) : vk >= 65 && vk <= 90 ? String.fromCharCode(vk).toLowerCase() : vk === 189 || vk === 109 ? '-' : vk === 190 || vk === 110 ? '.' : '';
    if (NAMED[vk] || (/[1-8]/.test(c) && !searching())) { const e = new window.KeyboardEvent('keydown', { key: NAMED[vk] || c, bubbles: true, cancelable: true }); input.dispatchEvent(e); return; }
    if (pull && pull.on) return;
    const v = input.value, a = input.selectionStart === null ? v.length : input.selectionStart, b = Math.max(a, input.selectionEnd || 0);
    if (vk === 8) { const from = a === b ? Math.max(0, a - 1) : a; input.value = v.slice(0, from) + v.slice(b); input.setSelectionRange(from, from); } else if (c) { input.value = v.slice(0, a) + c + v.slice(b); input.setSelectionRange(a + 1, a + 1); } else return;
    search();
  }
  current = {
    overlay, pie, input, typed,
    // v1.0.2: has the user started using this pie? MOE Quick paints the pie before the host has answered, and may
    // redraw it once the real selection lands — but never under a hand that is already pointing or typing.
    touched: () => moved || searching(),
    // v1.26: the window opens under the pointer, and a pointer that only trembled is not a choice yet
    aiming: () => hi >= 0 || searching(),
    cleanup() {
      document.removeEventListener('pointermove', onMove, true);
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('pointerup', onUp, true);
      // The contextmenu after a right-button release arrives after pointerup: swallow it once more.
      setTimeout(() => document.removeEventListener('contextmenu', onCtx, true), 0);
      document.removeEventListener('keydown', onKeyDown, true);
      document.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur); document.documentElement.removeEventListener('mouseleave', onLeave);
      onGone.forEach((f) => { try { f(); } catch (_) { /* going anyway */ } });
      /* v1.28 (the owner: nothing black may appear and vanish): the window is cut by a helper a moment after this page asks.
         Taking the picture out first leaves the window's own black in the old shape for that moment, so in MOE Quick's
         window the picture stays, out of the measuring (main.js SHAPED), until the cut has landed. */
      if (onShape) { overlay.classList.add('gone'); setTimeout(() => { if (!overlay.classList.contains('over')) overlay.remove(); }, 220); } else overlay.remove();
      if (onClose) { try { onClose(); } catch (_) { /* the window may already be going */ } }
    }
  };
  input.focus({ preventScroll: true });
  return current;
}

const isOpen = () => !!current;
const typed = (vk) => { if (current) current.typed(vk); };
/** Open, and nobody has pointed at a slice or typed in it yet — safe to redraw. */
const untouched = () => !!current && !current.touched();
/** Open, and a slice is pointed at or something is typed: a redraw now would change it under the hand. */
const aiming = () => !!current && current.aiming();

module.exports = { open, close, isOpen, typed, untouched, aiming, sliceAt, sectorPath, R, DEAD, HOLE, TAP, tapMs };
