/**
 * Records the REAL panel (browser preview on the mock After Effects host) as a video: a region of the page is shot at
 * 30 fps on Playwright's fake clock while a script moves the pointer, rests on a preview and clicks. The panel's own
 * previews (Entry, Titles, Wiggle, Trim Paths, Delay …) animate on that clock, so every frame is the panel's own
 * drawing — never redrawn by the clip. The pointer itself is not in a screenshot: its path is saved (`track`) and the
 * clip draws it. Output: public/rec/<id>.mp4 + <id>.json (frames, region size, hero rect, track, marks).
 * The AI button is hidden for marketing (owner).
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const BASE = process.env.MOE_PREVIEW || 'http://localhost:5173';
const OUT = path.join(__dirname, '..', 'public', 'rec');
const DSF = 3;
// MOE_DRY=1: run a recording's script without shooting or saving — only lists which bundled preview renders
// (assets/previews/*.webp) its pages asked for, and which of them failed. Used to find the clips a preview fix changes.
const DRY = process.env.MOE_DRY === '1';
const PREVIEWS = { asked: new Set(), failed: new Set() };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** The preview page with After Effects' own effect names on the mock's effects (capture/aeNames.js). */
async function aeNames(p) {
  const N = JSON.stringify(require('./aeNames'));
  await p.route((u) => u.pathname === '/' || /\/dev\/preview\.html$/.test(u.pathname), async (r) => {
    const res = await r.fetch(); const t = await res.text();
    const fix = `(function(){var N=${N};window.app.effects=window.app.effects.filter(function(e){return N[e.matchName];}).map(function(e){return {displayName:N[e.matchName][0],matchName:e.matchName,category:N[e.matchName][1]};});})();`;
    const out = t.replace(/(mock\.installAE\(.*?\} \}\);)/, `$1 ${fix}`);
    if (out === t) throw new Error('aeNames: the preview no longer installs the mock the way this patch expects');
    await r.fulfill({ response: res, body: out });
  });
}

/** MOE Quick's own window (the wheel over After Effects), as the preview draws it: ?mode=quick, in a look. */
async function openQuick(b, { look = 'screen', height = 420, fixture = 'layout', stage = false } = {}) {
  const p = await b.newPage({ viewport: { width: 420, height }, deviceScaleFactor: DSF });
  p.on('pageerror', (e) => console.log('page error:', e.message));
  await aeNames(p);
  await p.clock.install();
  await p.goto(`${BASE}/?mode=quick&alone=1&fixture=${fixture}`); // 1.28: MOE Quick on its own - the gear, its own theme
  await p.addStyleTag({ content: '.dev-banner{display:none!important}' });
  await p.clock.runFor(3000);
  /* 1.28: the panel that holds the shortcut is not in this page: its claim and its answer are written the way
     quickLauncher.js writes them, so the card's Shortcut page says what it says with MOE Quick Home open. */
  await p.evaluate(() => { const st = window.__app.services.store, w = () => { const c = ((window.__app.services.settings.get().ui.pie || {}).globalKey) || 'ctrl+shift+space';
    st.set('quick-listener', { token: 'panel:demo', at: Date.now() }); st.set('quick-key', { combo: c, on: true, reason: '', at: Date.now() }); }; w(); setInterval(w, 300); });
  // See-through is the window's own alpha, set by the Windows helper: kept per frame (Rec.shapeFrame), drawn by the clip
  await p.evaluate(() => { const S = require('/extension/app/ui/quickSettings.js'); window.__alpha = 219; window.__app.quickAlpha = (n) => { window.__alpha = n; }; S.solid(window.__app); });
  await quickLook(p, look);
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 50));
  return p;
}
/** The window opens again in another look (what the setting does: the next time the shortcut opens it). */
async function quickLook(p, look) {
  await p.evaluate((look) => {
    const s = window.__app.services.settings;
    s.update({ ui: { pie: Object.assign({}, s.get().ui.pie, { look }) } });
    const P = require('/extension/app/ui/pie.js'); if (P.isOpen()) P.close();
    window.__app.showQuick();
  }, look);
  await p.clock.runFor(400);
}

async function openPanel(b, { fixture, height = 3000, panel = 'animate', names = false, alone = panel === 'quick' } = {}) {
  const p = await b.newPage({ viewport: { width: 420, height }, deviceScaleFactor: DSF });
  if (names) await aeNames(p);
  p.on('pageerror', (e) => console.log('page error:', e.message));
  p.on('response', (r) => { const m = /assets\/previews\/([^?]+\.webp)/.exec(r.url()); if (m) { PREVIEWS.asked.add(m[1]); if (r.status() >= 400) PREVIEWS.failed.add(m[1]); } });
  await p.clock.install();
  await p.goto(`${BASE}/?layout=control&mode=panel&panel=${panel}&w=380${alone ? '&alone=1' : ''}${fixture ? '&fixture=' + fixture : ''}`);
  await p.addStyleTag({ content: '.assistant,.as-fab,.dev-banner{display:none!important}' });
  await p.clock.runFor(2500);
  // install() alone lets time flow in real time too: a screenshot (~150 ms) would then age the page's animations,
  // timers and toasts by far more than a frame. Paused, each recorded frame is exactly 1/30 s of the panel's time.
  await p.clock.pauseAt(await p.evaluate(() => Date.now() + 50));
  return p;
}

/** Selection on the mock comp: which layers, and whether their keys are selected. Then the panel reads it again. */
async function select(p, layers, { keys = true } = {}) {
  await p.evaluate(([names, keys]) => {
    const c = app.project.activeItem;
    for (let i = 1; i <= c.numLayers; i++) {
      const L = c.layer(i);
      L.selected = names.includes(L.name);
      const walk = (g) => { for (let j = 1; j <= (g.numProperties || 0); j++) { const q = g.property(j); if (q && q._keys) { q._keys.forEach((k) => { k.selected = keys && L.selected; }); if (!keys) q.selected = false; } else if (q) walk(q); } };
      try { walk(L); } catch (e) { /* not a group */ }
    }
  }, [layers, keys]);
  await refresh(p);
}
async function refresh(p) {
  await p.locator('button[title^="Refresh"]').first().click().catch(() => {});
  await p.clock.runFor(1200);
}

class Rec {
  constructor(p, id, region) {
    // whole, even CSS pixels: the video's size must be even (H.264)
    region = { x: Math.round(region.x), y: Math.round(region.y), width: 2 * Math.round(region.width / 2), height: 2 * Math.round(region.height / 2) };
    this.p = p; this.id = id; this.region = region; this.f = 0; this.track = []; this.marks = [];
    this.x = region.x + region.width * 0.9; this.y = region.y + region.height * 1.05; this.vis = 0; this.press = 0;
    this.dir = path.join(OUT, '.frames-' + id);
    if (!DRY) { fs.rmSync(this.dir, { recursive: true, force: true }); fs.mkdirSync(this.dir, { recursive: true }); }
  }
  async frame() {
    await this.p.clock.runFor(1000 / 30);
    if (!DRY) await this.p.screenshot({ path: path.join(this.dir, `f${String(this.f).padStart(4, '0')}.jpg`), clip: this.region, type: 'jpeg', quality: 93 });
    if (this.shapeSel) await this.shapeFrame();
    this.track.push([+(this.x - this.region.x).toFixed(1), +(this.y - this.region.y).toFixed(1), +this.press.toFixed(2), this.vis]);
    this.f++;
  }
  /**
   * MOE Quick's window is cut to what its page draws (extension/app/main.js SHAPED, shapeWin.js): the same parts are
   * measured here at every frame, the way main.js measures them — a part hidden or under 2 px is not drawn, the disc is
   * its circle, the others their top / bottom corner radii. Kept only when they change: [frame, [[x, y, w, h, rt, rb]…]]
   * in the region's CSS px. The clip draws the recording through that shape.
   */
  shapes(sel) { this.shapeSel = sel; this.shapeLog = []; this.shapeLast = ''; return this; }
  async shapeFrame() {
    const reg = this.region;
    const parts = await this.p.evaluate(([sel, rx, ry]) => {
      const out = [];
      document.querySelectorAll(sel).forEach((el) => {
        if (el.closest('.gone')) return;
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
        const b = el.getBoundingClientRect();
        if (b.width < 2 || b.height < 2) return;
        const disc = el.classList.contains('pie-disc');
        const rt = disc ? b.width / 2 : parseFloat(cs.borderTopLeftRadius) || 0, rb = disc ? b.width / 2 : parseFloat(cs.borderBottomLeftRadius) || 0;
        out.push([b.x - rx, b.y - ry, b.width, b.height, rt, rb].map((v) => Math.round(v * 10) / 10));
      });
      return out;
    }, [this.shapeSel, reg.x, reg.y]);
    const a = await this.p.evaluate(() => window.__alpha || 255), key = JSON.stringify([parts, a]);
    if (key !== this.shapeLast) { this.shapeLog.push([this.f, parts, a]); this.shapeLast = key; }
  }
  async idle(n) { for (let i = 0; i < n; i++) await this.frame(); }
  async center(target, dx = 0.5, dy = 0.55) {
    if (typeof target.x === 'number') return target;
    const bb = await target.boundingBox();
    if (!bb) throw new Error('target not visible');
    return { x: bb.x + bb.width * dx, y: bb.y + bb.height * dy };
  }
  /** The pointer travels to a target in n frames (the page's hover follows it). */
  async move(target, n = 16, dx, dy) {
    const to = await this.center(target, dx, dy), x0 = this.x, y0 = this.y;
    this.vis = 1;
    for (let i = 1; i <= n; i++) {
      const k = ease(i / n); this.x = x0 + (to.x - x0) * k; this.y = y0 + (to.y - y0) * k;
      await this.p.mouse.move(this.x, this.y);
      await this.frame();
    }
  }
  /** A click where the pointer is, with modifier keys held (After Effects' own Shift / Alt habits). */
  async click(mods = []) {
    for (const m of mods) await this.p.keyboard.down(m);
    await this.idle(2);
    this.press = 1; await this.p.mouse.down(); await this.frame(); await this.frame();
    await this.p.mouse.up(); this.press = 0.5; await this.frame(); this.press = 0; await this.frame();
    for (const m of mods) await this.p.keyboard.up(m);
  }
  /** A double-click where the pointer is (Playwright sends click count 2, so the page sees a real dblclick). */
  async dbl() {
    await this.idle(2);
    this.press = 1; await this.frame();
    await this.p.mouse.dblclick(this.x, this.y); await this.frame();
    this.press = 0.5; await this.frame(); this.press = 0; await this.frame();
  }
  async drag(target, n = 20) {
    const to = await this.center(target);
    this.press = 1; await this.p.mouse.down(); await this.frame();
    const x0 = this.x, y0 = this.y;
    for (let i = 1; i <= n; i++) { const k = ease(i / n); this.x = x0 + (to.x - x0) * k; this.y = y0 + (to.y - y0) * k; await this.p.mouse.move(this.x, this.y); await this.frame(); }
    await this.p.mouse.up(); this.press = 0; await this.frame();
  }
  hide() { this.vis = 0; }
  /** Ends a recording at `total` frames: the last 74 are the clip's end scene (the preview alone, no pointer). */
  async finish(total = 300, rest) {
    await this.idle(Math.max(0, total - 74 - this.f)); this.hide();
    if (rest) { const c = await this.center(rest); await this.p.mouse.move(c.x, c.y); } // hidden: the preview plays under a resting pointer
    await this.idle(74);
  }
  /** Scene 1 of the clip: 78 frames of the preview alone, the pointer resting on it (hidden) so it plays. */
  async intro(target) { const c = await this.center(target); await this.p.mouse.move(c.x, c.y); this.vis = 0; await this.idle(78); }
  /** A caption from this frame on: what the click does (the clip shows it beside the panel). */
  mark(label, hint, mod) { this.marks.push({ f: this.f, label, hint, mod: mod || null }); }
  rel(bb) { return { x: bb.x - this.region.x, y: bb.y - this.region.y, w: bb.width, h: bb.height }; }
  async save(extra) {
    if (DRY) { console.log(`${this.id}: dry, ${this.f} frames · previews asked ${PREVIEWS.asked.size} · failed ${PREVIEWS.failed.size}${PREVIEWS.asked.size ? ' · ' + [...PREVIEWS.asked].slice(0, 6).join(' ') : ''}`); PREVIEWS.asked.clear(); PREVIEWS.failed.clear(); return; }
    fs.mkdirSync(OUT, { recursive: true });
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '30', '-i', path.join(this.dir, 'f%04d.jpg'), '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', path.join(OUT, this.id + '.mp4')]);
    fs.writeFileSync(path.join(OUT, this.id + '.json'), JSON.stringify(Object.assign({ id: this.id, fps: 30, frames: this.f, dsf: DSF, w: this.region.width, h: this.region.height, marks: this.marks, track: this.track }, this.shapeSel ? { shapes: this.shapeLog } : {}, extra)));
    fs.rmSync(this.dir, { recursive: true, force: true });
    console.log(`${this.id}: ${this.f} frames, ${this.marks.length} marks`);
  }
}

/** A block of the Motion page (Wiggle, Trim Paths, Delay …): the card whose header holds `title`. */
async function block(p, title) {
  const h = p.locator(`text="${title}" >> visible=true`).first();
  const card = h.locator('xpath=ancestor::*[contains(@class,"cc-block") or contains(@class,"cc-sq") or contains(@class,"card")][1]');
  if (await card.count()) return card.first();
  return h.locator('xpath=../../..');
}

/** A tab of the panel (its button's title) and, optionally, a side of it (its text). */
async function go(p, tab, sub) {
  await p.locator(`button[title^="${tab}"] >> visible=true`).first().click(); await p.clock.runFor(700);
  if (sub) { await p.locator(`button:has-text("${sub}") >> visible=true`).first().click(); await p.clock.runFor(700); }
}
/** The bounding box of several elements together, padded. */
async function union(locs, pad = 8) {
  const bs = []; for (const l of locs) bs.push(await l.boundingBox());
  const x0 = Math.min(...bs.map((b) => b.x)), y0 = Math.min(...bs.map((b) => b.y)), x1 = Math.max(...bs.map((b) => b.x + b.width)), y1 = Math.max(...bs.map((b) => b.y + b.height));
  return { x: x0 - pad, y: y0 - pad, width: x1 - x0 + pad * 2, height: y1 - y0 + pad * 2 };
}

module.exports = { PREVIEWS, openPanel, openQuick, quickLook, select, refresh, Rec, block, go, union, OUT };
