'use strict';
/**
 * No Repeats audit (v0.45, docs/features/NO_REPEATS.md) — one button per job on a screen.
 *
 * On the Motion tab, for every kind of selection (keys, one layer, several, text, one shape, several shapes, nothing), it
 * lists the buttons on screen by the job they do (a Quick action, a library tile, a Motion Control button: Easy, the Out Expo
 * chip, an anchor dot, an align button …) and fails when one job is there twice. Your own buttons (the Quick Bar in the
 * sidebar) and the Assistant button are left out: you chose them, or they are not on screen for long.
 * Usage: node tools/audit-repeat.js   (dev server on :5173, or MOE_URL). Writes dev/audit/repeat.json.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const A = require('../extension/app/ui/actions');

const URL = process.env.MOE_URL || 'http://localhost:5173/';
const WIDTH = Number(process.argv[2]) || 420;
// the Motion Control's own buttons → the Quick action that does the same job
const CONTROL = {};
for (const [ref, [, key]] of Object.entries(A.IN_CONTROL)) CONTROL[key] = ref.replace(/^quick:/, '');
// which layers to select (studio fixture) for each kind; keys = the default fixture
const PICK = { none: [], layer: ['Logo'], layers: ['Logo', 'Badge'], text: ['Headline EN', 'Headline AR'], shapes: ['Badge'], shapesMany: ['Dot 1', 'Dot 2'] };
const KINDS = ['keys', 'layer', 'layers', 'text', 'shapes', 'shapesMany', 'none'];

/* runs in the page: one screen → { jobs: [{ job, block }] } */
function measure({ control }) {
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && el.offsetParent !== null; };
  const OWN = '.qbar, .moe-rail [data-key^="rq-"], .assistant, [aria-label="Your tools"], .overlay';
  const els = Array.from(document.querySelectorAll('[data-key^="a-"], [data-key^="kt-"], [data-key^="ci-"], [data-key^="chip-"], [data-key^="ap-"], [data-key^="al-"], [data-key^="t-"], [data-key^="cc-key-"]'))
    .filter(vis).filter((el) => !el.closest(OWN) && el.getAttribute('role') !== 'tab');
  const jobOf = (k) => {
    if (control[k]) return control[k];
    // a library tile: 'a-tile:animate/fadeIn' (NOW, rows) and 't-animate/fadeIn' (its group's strip) are one job
    if (/^a-tile:/.test(k)) return `tile:${k.split('/').pop()}`;
    if (/^t-[^/]+\//.test(k)) return `tile:${k.split('/').pop()}`;
    if (/^(a|kt|cc-key)-/.test(k)) return k.replace(/^(a|kt|cc-key)-/, '').replace(/^quick:/, '');
    return null; // other curve chips, other anchor dots: no Quick action does that job
  };
  const blockOf = (el) => {
    const b = el.closest('[data-g], .cc-ctl, .lay-drop, .moe-rail, .kit-block, section');
    return b ? (b.getAttribute('data-g') || b.getAttribute('data-key') || b.getAttribute('aria-label') || b.className) : 'page';
  };
  return els.map((el) => ({ job: jobOf(el.getAttribute('data-key')), block: blockOf(el), key: el.getAttribute('data-key') })).filter((x) => x.job);
}

async function select(p, kind) {
  await p.evaluate(({ kind, pick }) => {
    const comp = window.app.project.activeItem;
    if (kind === 'keys') return;
    const clear = (n) => { if (n && n._selected !== undefined) n._selected = false; ((n && n._children) || []).forEach(clear); };
    comp._layers.forEach((L) => { L.selected = false; clear(L._group); });
    comp._selectionOrder = null;
    (pick[kind] || []).forEach((name) => { const L = comp._layers.find((x) => x.name === name); if (L) L.selected = true; });
  }, { kind, pick: PICK });
  await p.evaluate(() => window.__app.refreshContext(true));
  await p.waitForTimeout(450);
}

async function main() {
  const b = await chromium.launch();
  const found = [], screens = [], errs = [];
  await Promise.all(KINDS.map(async (kind) => {
    const p = await b.newPage({ viewport: { width: WIDTH + 40, height: 1000 } });
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(`${URL}?view=home&w=${WIDTH}&demoAI=1${kind === 'keys' ? '' : '&fixture=studio'}`);
    await p.waitForFunction(() => !!window.__app, null, { timeout: 15000 });
    await p.waitForTimeout(700);
    await select(p, kind);
    const actual = await p.evaluate(() => { const c = window.__app.state.get().ctx; return c; });
    const real = A.profile(actual);
    if (real !== kind) { found.push({ rule: 'setup', screen: kind, detail: `the selection reads as ${real}` }); await p.close(); return; }
    const run = async (screen) => {
      screens.push(screen);
      const jobs = await p.evaluate(measure, { control: CONTROL });
      const by = new Map();
      jobs.forEach((j) => { if (!by.has(j.job)) by.set(j.job, []); by.get(j.job).push(j); });
      for (const [job, list] of by) {
        if (list.length < 2) continue;
        const blocks = new Map();
        list.forEach((x) => blocks.set(x.block, (blocks.get(x.block) || 0) + 1));
        found.push({ rule: 'near', screen, job, detail: `${list.length}× in ${[...blocks.keys()].join(' + ')}: ${list.map((x) => x.key).join(', ')}` });
      }
    };
    await run(`control · ${kind}`);
    await p.close();
  }));
  await b.close();
  errs.forEach((e) => found.push({ rule: 'jsError', screen: '', detail: e }));
  const counts = found.reduce((m, f) => { m[f.rule] = (m[f.rule] || 0) + 1; return m; }, {});
  fs.mkdirSync(path.join(__dirname, '../dev/audit'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, '../dev/audit/repeat.json'), JSON.stringify({ when: new Date().toISOString(), width: WIDTH, screens: screens.length, counts, findings: found }, null, 1));
  console.log(`${screens.length} screens at ${WIDTH} px · near ${counts.near || 0} · setup ${counts.setup || 0} · JS errors ${counts.jsError || 0}`);
  found.slice(0, 60).forEach((f) => console.log(` ✗ ${f.rule} · ${f.screen} · ${f.job || ''} · ${f.detail}`));
  process.exitCode = found.length ? 1 : 0;
}
main().catch((e) => { console.error(e); process.exitCode = 2; });
