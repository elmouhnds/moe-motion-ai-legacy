'use strict';
/**
 * MOE Quick, from the press to the picture, on real windows (docs/features/QUICK_FAST.md).
 *   node tools/win-check/run.js [presses] [--ae] [--closed]     --ae = MOE Quick for After Effects (else Premiere)     --closed = the way before 1.31: the window is closed and opened again
 *   --menu = opened from the Window menu while Quick Home holds the shortcut (v1.48)
 *   --hand = a real mouse and a real keyboard on the wheel itself (v1.51)     --popup = the page's window is no child in Windows' own words     --deaf = the page never gets the keyboard
 *   --alone = the wheel opened from the Window menu, Quick Home closed (v1.33): the page starts the helper itself
 * Real: the helper's own C# (from hotkeyWin.script, on .NET in Wine), windows, regions, focus and keys; the launcher; the page in Chromium.
 * Not real: Premiere and CEP (host.cs stands for them, and opens its window with no delay - CEP is slower, so --closed is flattered).
 * Needs wine, mcs, Xvfb, and .NET for Windows from NuGet in WIN_NET (default <tmp>/moe-win-net), fetched once.
 */
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright');
const N = Number(process.argv[2]) || 12, CLOSED = process.argv.includes('--closed'), AE = process.argv.includes('--ae'), NAME = AE ? 'After Effects' : 'Premiere', V = '6.0.36', NET = process.env.WIN_NET || path.join(os.tmpdir(), 'moe-win-net'), RT = path.join(NET, 'rt');
const { TMP, EXT } = require(AE ? './page-ae' : '../audit-premiere'), D = String(100 + process.pid % 20000), sh = (c) => execFileSync('bash', ['-c', c], { stdio: ['ignore', 'ignore', 'inherit'] });
if (!fs.existsSync(path.join(NET, 'ok'))) sh(`mkdir -p ${RT} && cd ${NET} && for p in runtime host; do curl -sfL -o $p.zip https://api.nuget.org/v3-flatcontainer/microsoft.netcore.app.$p.win-x64/${V}/microsoft.netcore.app.$p.win-x64.${V}.nupkg && unzip -qo $p.zip -d $p; done && cp runtime/runtimes/win-x64/lib/net6.0/*.dll runtime/runtimes/win-x64/native/* rt/ && cp host/runtimes/win-x64/native/apphost.exe . && touch ok`);
const RUN = path.join(TMP, 'run'); fs.mkdirSync(RUN); for (const f of fs.readdirSync(RT)) fs.symlinkSync(path.join(RT, f), path.join(RUN, f));
/** A C# file as a Windows program of that name. */
function program(cs, dll, exe) {
  const src = path.join(TMP, `${dll}.cs`); fs.writeFileSync(src, cs); execFileSync('mcs', ['-nowarn:0162,0429,0414,0649,0169', `-out:${path.join(RUN, `${dll}.dll`)}`, src], { stdio: ['ignore', 'ignore', 'inherit'] });
  const b = fs.readFileSync(path.join(NET, 'apphost.exe')), k = Buffer.from('c3ab8ff13720e8ad9047dd39466b3c8974e592c2fa383d4a3960714caef0c4f2'), at = b.indexOf(k); b.fill(0, at, at + k.length); b.write(`${dll}.dll`, at); fs.writeFileSync(path.join(RUN, `${exe}.exe`), b);
  fs.writeFileSync(path.join(RUN, `${dll}.runtimeconfig.json`), JSON.stringify({ runtimeOptions: { tfm: 'net6.0', includedFrameworks: [{ name: 'Microsoft.NETCore.App', version: V }], configProperties: { 'System.Globalization.Invariant': true } } }));
}
const HOST = require(path.join(EXT, 'core/platform/hostWin')); if (CLOSED) HOST.STAY = false;
const HK = require(path.join(EXT, 'core/platform/hotkeyWin'));
const EXE = AE ? 'AfterFX' : 'Adobe Premiere Pro';
program(fs.readFileSync(path.join(__dirname, 'host.cs'), 'utf8').replace('"MOE Quick for Premiere"', JSON.stringify(HOST.TITLE)).replace('altq = false', `altq = ${!AE}`).replace('deaf = false', `deaf = ${process.argv.includes('--deaf')}`).replace('popup = false', `popup = ${process.argv.includes('--popup')}`), 'StandIn', EXE);
const CB = HK.COMBOS[HOST.COMBOS[0]], SRC = require(path.join(EXT, 'core/platform/psRun')).parts(HK.script(CB.mods, CB.vk, true)).source, MAIN = `\npublic static class P { public static void Main() { MoeHotkey.Run(${CB.mods}, ${CB.vk}); } }`; // the shortcut each comes with
program(SRC + MAIN, 'helper', 'helper'); if (!CLOSED) program(SRC.replace(/TotalSeconds < \d+/, 'TotalSeconds < 0') + MAIN, 'later', 'later'); // later: the program was started long ago
const env = { HOME: TMP, PATH: '/usr/bin:/bin', USER: 'root', LANG: 'C.UTF-8', DISPLAY: `:${D}`, WINEDEBUG: '-all', WINEDLLOVERRIDES: 'mscoree=;mshtml=', WINEPREFIX: path.join(TMP, 'wp') };
const wine = (exe) => spawn('wine', [path.join(RUN, `${exe}.exe`)], { env, stdio: ['pipe', 'pipe', 'ignore'] }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = (p, f) => { let b = ''; p.stdout.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\n')) >= 0) { f(b.slice(0, i).trim()); b = b.slice(i + 1); } }); };
const until = async (f, ms = 6000) => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) return false; await wait(4); } return true; };

(async () => {
  let typed = () => {}; const heard = (l) => { const m = /^TYPED (\d+)$/.exec(l); if (m) keys.push(`KEY wheel ${m[1]}`); }; // v1.51 heard by the helper for the page: the wheel has it
  const kids = [], bad = [], log = []; const X = spawn('Xvfb', [`:${D}`, '-screen', '0', '1600x900x24'], { stdio: 'ignore' }); kids.push(X); await wait(500);
  execFileSync('wine', ['wineboot', '-i'], { env, stdio: 'ignore', timeout: 60000 });
  const host = wine(EXE); kids.push(host); const say = (l) => host.stdin.write(`${l}\r\n`); let eye = null; const seen = [], keys = []; let who = '';
  lines(host, (l) => { log.push(`host ${l}`); if (/^EYE/.test(l)) { const m = /^EYE (-?\d+) ([\d.]+) at (-?\d+),(-?\d+) cut (\S+)/.exec(l); eye = { a: +m[1], ms: +m[2], x: +m[3], y: +m[4], cut: m[5] }; seen.push(eye); } if (/^KEY/.test(l)) { if (!/ 232$/.test(l)) keys.push(l); const k = /^KEY wheel (\d+)$/.exec(l); if (k && !process.argv.includes('--deaf')) typed(Number(k[1])); } if (/^WHO/.test(l)) who = l; });
  await until(() => log.some((l) => l === 'host HOST'), 15000);
  const b = await chromium.launch(), page = await b.newPage({ viewport: { width: 330, height: 344 } }); page.on('pageerror', (e) => bad.push(e.message));
  // the key the page's window got, given to the page: letters and digits only by hand (the other checks look at the window)
  const HAND = process.argv.includes('--hand'); let line1 = Promise.resolve();
  typed = (k) => { line1 = line1.then(() => (k === 232 ? page.evaluate(() => { const e = new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true, cancelable: true }); Object.defineProperty(e, 'keyCode', { value: 232 }); (document.activeElement || document.body).dispatchEvent(e); }) : HAND && (k === 8 || k === 32 || (k > 47 && k < 91)) ? page.keyboard.press(k === 8 ? 'Backspace' : k === 32 ? 'Space' : String.fromCharCode(k).toLowerCase()) : null)).catch(() => {}); };
  // the bus of events between the two pages, as CEP's
  let homes = 0; const on = {}, data = {}, calls = []; let live = false, ctx = null;
  const toPage = (t, d) => { if (live) page.evaluate(([a, c, x]) => { window.name = x; window.__in(a, c, x); }, [t, d, JSON.stringify({ schemaVersion: 1, data: data['quick-ctx'] || null })]).catch(() => {}); };
  await page.exposeFunction('__bus', (t, d) => { if (t === 'host') { calls.push(d); return; } if (t === 'openext') { if (/\.panel$/.test(d)) homes++; return; } if (t === 'close') { say('hide'); return; } (on[t] || []).forEach((f) => f({ type: t, data: d })); });
  global.CSEvent = class { constructor(t) { this.type = t; } }; global.window = { addEventListener() {} };
  const cs = { addEventListener: (t, f) => { (on[t] = on[t] || []).push(f); }, dispatchEvent: (e) => { (on[e.type] || []).forEach((f) => f(e)); toPage(e.type, String(e.data)); },
    requestOpenExtension: () => { say('open'); if (!live) { live = true; page.addInitScript((x) => { window.__ctx = /^\{/.test(window.name) ? window.name : x; }, JSON.stringify({ schemaVersion: 1, data: data['quick-ctx'] })).then(() => page.goto(`file://${TMP}/quick.html#v=1&a=1${CLOSED ? '&closed=1' : ''}`)); } }, getExtensions: null };
  if (CLOSED) { const f = path.join(TMP, 'quick.html'); const t = fs.readFileSync(f, 'utf8'); if (!/(KEYS: \w+), STAY: true/.test(t)) throw Error('hostWin changed'); fs.writeFileSync(f, t.replace(/(KEYS: \w+), STAY: true/, '$1, STAY: false')); }
  const store = { get: (k) => data[k] || null, set: (k, v) => { data[k] = JSON.parse(JSON.stringify(v)); } }, ui = { pie: {}, quick: {} };
  const app = { services: { store, settings: { get: () => ({ ui }), update() {} }, logger: { info() {}, warn() {} } }, state: { get: () => ({ ctx }) }, scheduleRender() {} };
  ctx = { project: true, comp: { name: '' }, layers: [{ type: 'video' }], properties: [] };
  const QL = require(path.join(EXT, 'app/quickLauncher'));
  app.env = { cs }; if (AE) ctx = null; else require(path.join(EXT, 'core/pr/keys')).hold(app);
  if (process.argv.includes('--alone')) {
    // the page's own child_process: what it starts is the real helper, and its lines go both ways
    // --beside: another MOE plugin, an older one, holds the shortcut and answers the page
    if (process.argv.includes('--beside')) { await page.addInitScript(() => { window.__claim = 1; }); on[QL.WINDOW] = [() => toPage(QL.HEARD, 'ok')]; }
    let p = null, spawns = 0; await page.exposeFunction('__spawn', () => { spawns++; p = wine('helper'); kids.push(p); lines(p, (l) => { log.push(`helper ${l}`); heard(l); page.evaluate((x) => window.__line(x), l).catch(() => {}); }); });
    await page.exposeFunction('__write', (t) => { t.split(/\r?\n/).forEach((l) => { if (l && !src && /^(shape|alpha|ready|open|hide|adopt|park|show|warm|key|send|loose|firm|mine|rim)\b/.test(l)) { log.push(`page ${l.slice(0, 40)}`); p.stdin.write(`${l}\r\n`); } if (l === '//MOE-END') src = false; }); }); let src = true;
    await page.addInitScript(() => { window.__spawnIt = () => { let f = () => {}; window.__line = (l) => f(`${l}\n`); window.__spawn(); return { stdout: { on: (e, g) => { f = g; } }, stderr: { on() {} }, on() {}, kill() {}, stdin: { on() {}, end() {}, write: (t) => window.__write(t) } }; }; const t = setInterval(() => { if (typeof NODE !== 'undefined') { NODE.child_process.spawn = window.__spawnIt; clearInterval(t); } }, 0); Object.defineProperty(window, 'NODE', { configurable: true, get() { return window.__n; }, set(v) { v.child_process.spawn = window.__spawnIt; window.__n = v; } }); });
    say('front'); await wait(300); say('open'); live = true; await page.goto(`file://${TMP}/quick.html#v=1&a=1`); await wait(200);
    const vis = () => eye && eye.a > 0, look = () => page.evaluate(() => ({ wheel: !!document.querySelector('.pie-ov:not(.gone) .pie-disc'), card: (document.querySelector('.qk-done') || {}).innerText || '', parked: !!window.__app.quickParked, framed: document.documentElement.classList.contains('framed') }));
    if (!await until(() => log.includes('helper READY'), 15000)) bad.push('the page did not start the helper'); await wait(500); let l = await look();
    say('state'); await until(() => log.some((x) => /^host STATE/.test(x)), 1000); const st = log.filter((x) => /^host STATE/.test(x)).pop() || ''; if (!/frame=no/.test(st) || !/cut=3\d\dx3\d\d/.test(st)) bad.push(`the frame stayed round the wheel (${st})`); if (!l.wheel || l.framed || !vis()) bad.push(`the wheel is not there (${JSON.stringify(l)})`);
    if (AE) {
      await page.keyboard.press('Escape'); await until(() => !vis(), 2500); await wait(700); l = await look(); if (vis() || !l.parked) bad.push(`something stayed on the screen after Esc (${JSON.stringify(eye)} ${JSON.stringify(l)})`);
      if (homes) bad.push('it opened Quick Home by itself');
    } else {
    // Cut Here, the owner's own click
    keys.length = 0; const t0 = Date.now(); await page.keyboard.press('1'); // the helper started after the wheel, so it never saw which panel had the keyboard: the key reaches the program, on its frame (v1.39: known, and said in QUICK_PREMIERE.md)
    if (!await until(() => keys.some((k) => /^KEY (main|frame) 75$/.test(k)), 4000)) bad.push(`Ctrl K did not reach Premiere (${keys.join()})`); else console.log(`opened from the menu, with no helper before it: Cut Here reached the program in ${Date.now() - t0} ms${keys.includes('KEY main 75') ? '' : ' (its frame, not the timeline)'}`);
    await wait(600); l = await look(); if (!/pressed in Premiere/.test(l.card)) bad.push(`the answer: ${l.card}`); await wait(3500); l = await look(); if (vis() || !l.parked) bad.push(`something stayed on the screen after the answer (${JSON.stringify(eye)} ${JSON.stringify(l)})`);
    }
    for (let i = 0; i < 4; i++) { const x = 400 + i * 200; seen.length = 0; keys.length = 0; say(`press ${x} 400`); if (!await until(vis, 3000)) { bad.push(`the shortcut, ${i + 1}: nothing came`); break; } await wait(300); const e = seen.find((z) => z.a > 0); console.log(`the shortcut, with no Quick Home: ${e.ms} ms`); if (Math.abs(e.x + 165 - x) > 12) bad.push('not at the pointer'); if (!(await look()).wheel) bad.push('no wheel'); say('tap 65'); await until(() => keys.includes('KEY wheel 65'), 700); if (!keys.includes('KEY wheel 65')) bad.push(`no keyboard (${keys.join()})`); await page.keyboard.press('Escape'); await until(() => !vis(), 2000); await wait(500); if (vis()) bad.push('it came back'); }
    // the program gives its window a frame again: the next picture has none
    say('dress'); await wait(300); say('press 700 420'); await until(vis, 3000); await wait(300); say('state'); await wait(300); { const s2 = log.filter((x) => /^host STATE/.test(x)).pop() || ''; if (!/frame=no/.test(s2)) bad.push(`dressed again by the program, the wheel kept the frame (${s2})`); } await page.keyboard.press('Escape'); await wait(700);
    if (!AE) {
    // the person clicks the timeline once: from then on every cut arrives there
    say('front'); await wait(300); for (let i = 0; i < 3; i++) { say(`press ${500 + i * 100} 420`); await until(vis, 3000); await wait(300); keys.length = 0; await page.keyboard.press('1'); if (!await until(() => keys.includes('KEY main 75'), 2600)) bad.push(`cut ${i + 1} after a click on the timeline: ${keys.join()}`); await wait(1200); }
    }
    if (spawns !== 1) bad.push(`${spawns} helpers were started`);
    console.log(`opened alone: ${bad.length} findings`); bad.forEach((x) => console.log(` x ${x}`)); if (process.env.LOG) fs.writeFileSync(process.env.LOG, log.join('\n'));
    await b.close(); try { execFileSync('wineserver', ['-k'], { env }); } catch (_) { /* gone */ } kids.forEach((k) => { try { k.kill('SIGKILL'); } catch (_) { /* gone */ } }); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
  }
  const MENU = process.argv.includes('--menu');
  if (MENU) (on[QL.WINDOW] = on[QL.WINDOW] || []).push((e) => log.push(`page ${e.data}`));
  const h = QL.attach(app, cs, { platform: 'win32', warmAfter: MENU ? 600000 : 200, spawn: () => { const p = wine('helper'); p.hot = true; kids.push(p); lines(p, (l) => { log.push(`helper ${l}`); heard(l); }); return p; } });
  await until(() => log.includes('helper READY'), 15000);
  if (MENU) { // Quick Home has the shortcut, and the wheel is opened from the Window menu
    say('open'); live = true; await page.goto(`file://${TMP}/quick.html#v=1&a=1`); await wait(1500); say('state'); await wait(400);
    const st = log.filter((x) => /^host STATE/.test(x)).pop() || ''; if (!/frame=no/.test(st) || !/cut=3\d\dx3\d\d/.test(st) || !eye || !eye.a) bad.push(`the frame stayed round the wheel (${st})`);
    // the title bar's X, or After Effects itself, hides it; opened again from the menu: a wheel, never an empty one
    for (let i = 0; i < 3; i++) { say('front'); await wait(200); await page.evaluate(() => window.dispatchEvent(new Event('blur'))); say('hide'); await wait(900); seen.length = 0; say('dress'); say('open'); await wait(100); await page.evaluate(() => { window.dispatchEvent(new Event('focus')); }); await wait(1500);
      say('state'); await wait(300); const s2 = log.filter((x) => /^host STATE/.test(x)).pop() || '', wheel = await page.evaluate(() => !!document.querySelector('.pie-ov:not(.gone) .pie-disc') && !window.__app.quickParked); if (!/frame=no/.test(s2) || !wheel || !eye || !eye.a) bad.push(`opened again ${i + 1}: ${s2} wheel ${wheel} alpha ${eye && eye.a}`); }
    if (process.env.LOG) fs.writeFileSync(process.env.LOG, log.join('\n'));
    console.log(`opened from the menu, Quick Home open: ${bad.length} findings`); bad.forEach((x) => console.log(` x ${x}`));
    await b.close(); try { execFileSync('wineserver', ['-k'], { env }); } catch (_) { /* gone */ } kids.forEach((k) => { try { k.kill('SIGKILL'); } catch (_) { /* gone */ } }); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
  }
  say('front');
  if (!CLOSED) { if (!await until(() => log.includes('helper PARKED'), 12000)) bad.push('the wheel was never made ready'); if (seen.some((e) => e.a > 0)) bad.push('something was seen while it was made ready'); if (AE) { await wait(700); if (calls.length) bad.push(`${calls.length} scripts ran in After Effects before any press (${calls.join()})`); } }
  else await wait(700);
  if (process.argv.includes('--hand')) { // v1.51 the owner: a click on the search or the gear closed the wheel, and letters did not go to the search
    const up = () => eye && eye.a > 0, st = () => page.evaluate(() => ({ wheel: !!document.querySelector('.pie-ov:not(.gone) .pie-disc') && !window.__app.quickParked, q: (document.querySelector('.pie-ov:not(.gone) .pie-q') || {}).value }));
    const open = async () => { await page.keyboard.press('Escape'); await until(() => !up(), 2000); await wait(450); say('press 700 420'); if (!await until(up, 3000)) bad.push('nothing came'); await wait(420); };
    // the wheel stands round 692,401 here (the stand-in's frame): its middle, the gear, Pro, the rim, just beside it
    for (const [what, dx, dy, stays] of [['a slice', 0, -105, 1], ['the middle', 0, 0, 1], ['the gear', -114, -136, 1], ['between two slices', 60, 45, 1], ['just beside the rim', 156, -18, 1], ['far away', 420, 200, 0]]) {
      await open(); const n = log.length; say(`click ${700 + dx} ${420 + dy}`); await wait(260); const now = up(), out = log.slice(n).includes('helper OUTSIDE');
      if (now !== !!stays || out === !!stays) bad.push(`a click on ${what}: ${now ? 'stayed' : 'closed'}`);
    }
    // v1.56 a right button on a slice changes it: the wheel's window stays (Wine gives no click on it to the page, left or right: that it arrives is for the real program)
    { await open(); const n = log.length; say('right 700 315'); await wait(300); if (!up() || log.slice(n).includes('helper OUTSIDE')) bad.push('a right click on a slice: closed'); }
    for (const [what, ks, want] of [['one letter', [66], 'b'], ['a word', [66, 76, 85, 82, 32, 52, 48], 'blur 40'], ['and back', [66, 76, 8], 'b']]) {
      for (const soon of [0, 300]) { await open(); await page.evaluate(() => 0); if (!soon) { await page.keyboard.press('Escape'); await until(() => !up(), 2000); await wait(450); say('press 700 420'); await until(up, 3000); }
        if (!soon) await wait(25); // nobody types sooner than that after a press
        for (const k of ks) { say(`tap ${k}`); await wait(45); } await wait(250); const s = await st(); if (!s.wheel || s.q !== want) bad.push(`typed ${what}${soon ? '' : ', at once'}: the search holds "${s.q}"`); }
    }
    await page.keyboard.press('Escape'); await until(() => !up(), 2000); await wait(300); keys.length = 0; say('tap 66'); await until(() => keys.length, 600); if (!keys.includes('KEY main 66')) bad.push(`after it: After Effects has not got its keyboard back (${keys.join()})`);
    // v1.52 Premiere: a command found by typing whose shortcut is one plain letter (Match Frame, F) - the wheel had that letter a moment before, and it is the program's again
    if (!AE) for (let i = 0; i < 3; i++) { await open(); for (const c of 'match') { say(`tap ${c.toUpperCase().charCodeAt(0)}`); await wait(45); } await wait(250); keys.length = 0; await page.keyboard.press('Enter'); await until(() => keys.includes('KEY main 70'), 2600); if (!keys.includes('KEY main 70') || keys.includes('KEY wheel 70')) bad.push(`F did not reach Premiere (${keys.join()})`); await wait(900); }
    // the program hangs with the wheel on it: the letters belong to every other program again, at the latest after 1.5 s
    const free = async () => { const n = log.length; say('free'); await until(() => log.slice(n).some((l) => /^host FREE/.test(l)), 1500); return log.slice(n).includes('host FREE yes'); };
    await wait(300); if (!await free()) bad.push('the wheel is gone and the letters are still taken'); await open(); const was = await free(); say('hang'); await wait(100); say('click 1100 700'); await wait(2300); if (!await free()) bad.push('the program hangs, and the letters are still taken');
    if (process.argv.includes('--deaf') && was) bad.push('the letters were not taken for a page with no keyboard');
    console.log(`by hand${process.argv.includes('--popup') ? ', a page that is no child' : ''}${process.argv.includes('--deaf') ? ', a page with no keyboard' : ''}: ${bad.length} findings`); [...new Set(bad)].forEach((x) => console.log(` x ${x}`)); if (process.env.LOG) fs.writeFileSync(process.env.LOG, log.join('\n'));
    h.stop(); await b.close(); try { execFileSync('wineserver', ['-k'], { env }); } catch (_) { /* gone */ } kids.forEach((k) => { try { k.kill('SIGKILL'); } catch (_) { /* gone */ } }); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
  }
  const times = [];
  for (let i = 0; i < N; i++) {
    const x = 300 + (i * 211) % 1000, y = 250 + (i * 97) % 400; seen.length = 0; keys.length = 0;
    say(`press ${x} ${y}`); if (!await until(() => seen.some((e) => e.a > 0))) { bad.push(`press ${i + 1}: nothing came`); break; }
    const e = seen.find((s) => s.a > 0); times.push(e.ms);
    if (!/^3\d\dx3\d\d$/.test(e.cut) && process.argv.indexOf('--closed') < 0) bad.push(`press ${i + 1}: seen before it was cut (${e.cut})`);
    if (Math.abs(e.x + 165 - x) > 12 || Math.abs(e.y + 172 - y) > 24) bad.push(`press ${i + 1}: not at the pointer (${e.x},${e.y} for ${x},${y})`);
    await wait(260); if (seen.filter((s) => s.a === 0 || s.a === -1).some((s) => s.ms > e.ms)) bad.push(`press ${i + 1}: it blinked`);
    say('tap 65'); await until(() => keys.some((k) => / 65$/.test(k)), 800); if (!keys.some((k) => k === 'KEY wheel 65')) bad.push(`press ${i + 1}: the keyboard is not in the wheel (${keys.join()})`);
    if (!await page.evaluate(() => !!document.querySelector('.pie-ov:not(.gone) .pie-disc'))) bad.push(`press ${i + 1}: the page has no wheel`);
    const parked = log.filter((l) => l === 'helper PARKED').length; await page.keyboard.press('Escape'); if (!await until(() => eye.a <= 0, 3000)) bad.push(`press ${i + 1}: it stayed`);
    if (CLOSED) await wait(1100); else if (!await until(() => log.filter((l) => l === 'helper PARKED').length > parked, 3000)) bad.push(`press ${i + 1}: the next one was not made ready`);
    if (AE && !CLOSED) { const n = calls.length; await wait(120); if (calls.length > n) bad.push(`after ${i + 1}: a script ran while it waited (${calls.slice(n).join()})`); }
    keys.length = 0; who = ''; say('tap 66'); say(`who ${x} ${y}`); await until(() => who, 800); await until(() => keys.length, 500); if (!keys.includes('KEY main 66') || !/front=main click=main/.test(who)) bad.push(`after ${i + 1}: the program has not got its keys and clicks back (${keys.join()} ${who})`);
  }
  /* what hands really do: pressed again at once, during the next one being made ready, twice in a row, after the panel that holds the window went away */
  const up = () => eye.a > 0, inPage = (f) => page.evaluate(f), wheel = () => inPage(() => !!document.querySelector('.pie-ov:not(.gone) .pie-disc') && !window.__app.quickParked), shut = async () => { await page.keyboard.press('Escape'); await until(() => !up(), 2000); };
  const check = async (what) => { if (!await until(up, 3000)) { bad.push(`${what}: nothing came`); return; } await wait(450); if (!up() || !await wheel()) bad.push(`${what}: it did not stay`); keys.length = 0; say('tap 67'); await until(() => keys.length, 600); if (!keys.includes('KEY wheel 67')) bad.push(`${what}: no keyboard (${keys.join()})`); await shut(); await wait(500); if (up()) bad.push(`${what}: it came back`); };
  if (!CLOSED && times.length === N) {
    for (const gap of [0, 15, 40, 80, 160]) { say('press 700 420'); await until(up); await wait(120); await shut(); await wait(gap); say('press 500 300'); await check(`again after ${gap} ms`); }
    say('press 700 420'); await wait(60); say('press 900 500'); await check('twice in a row');
    say('press 5 5'); await until(up); if (eye.x < 0 || eye.y < 0) bad.push('off the screen in the corner'); await shut(); await wait(400);
    // the settings from the wheel, and back to Premiere
    say('press 700 420'); await until(up); await wait(200); await page.click('.pie-set'); await wait(500); if (!up() || !await inPage(() => !!document.querySelector('.qs'))) bad.push('the settings did not open'); await page.keyboard.press('Escape'); await wait(700); if (up()) { await shut(); await wait(400); } say('press 800 420'); await check('after the settings');
    if (AE) {
      // v1.49 a click anywhere else is a cancel - from the first moment, seen by the helper; the program gets the click too
      const T = { esc: [], out: [] };
      for (let i = 0; i < 5; i++) {
        await shut(); await wait(350); say('press 700 420'); await until(up); if (i) await wait([0, 30, 120, 300, 700][i]); if (i === 3) { const n = log.length; say('edge'); await until(() => log.slice(n).some((x) => /^host EDGE/.test(x)), 1000); const e = log.slice(n).filter((x) => /^host EDGE/.test(x)).pop() || ''; if (!/under=yes size=3\d\dx3\d\d off=0,0/.test(e)) bad.push(`the smooth edge is not under the wheel (${e})`); }
        const n = log.length; seen.length = 0; say(`click ${i % 2 ? 1100 : 300} 700`); if (!await until(() => !up(), 1500)) { bad.push(`a click elsewhere, ${i + 1}: the wheel stayed`); continue; } T.out.push(seen.find((z) => z.a <= 0).ms); await wait(250);
        if (!log.slice(n).includes('host CLICK main')) bad.push(`a click elsewhere, ${i + 1}: the program did not get it`); if (!await until(() => log.slice(n).includes('helper PARKED'), 2500) || up()) bad.push(`a click elsewhere, ${i + 1}: the next wheel was not made ready`);
      }
      for (let i = 0; i < 5; i++) { await wait(200); say('press 700 420'); await until(up); await wait(200); const t = Date.now(); page.keyboard.press('Escape'); await until(() => !up(), 1500); T.esc.push(Date.now() - t); await wait(300); }
      const mid = (l) => l.slice().sort((p, q) => p - q)[l.length >> 1]; console.log(`gone after a click elsewhere: ${mid(T.out)} ms · after Esc: ${mid(T.esc)} ms`);
      // the settings are not closed by a click elsewhere
      say('press 700 420'); await until(up); await wait(200); await page.click('.pie-set:not(.pie-pro)'); await wait(400); say('click 300 700'); await wait(300); if (!up() || !await inPage(() => !!document.querySelector('.qs'))) bad.push('a click elsewhere closed the settings'); await page.keyboard.press('Escape'); await wait(500);
      // the keyboard is in the wheel, how soon
      { const K2 = []; for (let i = 0; i < 4; i++) { await shut(); await wait(350); const n = log.length; const t = Date.now(); say('press 700 420'); await until(() => log.slice(n).includes('host FOCUS wheel'), 1500); K2.push(Date.now() - t - 40); } console.log(`the keyboard is in the wheel ${mid(K2)} ms after the press`); }
      // a slice, from the click to After Effects
      { const R2 = []; for (let i = 0; i < 4; i++) { await until(() => !up(), 6000); await wait(400); say('press 700 420'); await until(up); await wait(450); const n = calls.length, t = Date.now(); page.keyboard.press('1'); await until(() => calls.slice(n).some((c) => c !== 'context.get' && c !== 'host.ping'), 2500); R2.push(Date.now() - t); if (!i) { await wait(500); console.log(`a slice asks After Effects: ${calls.slice(n).join(' ')}`); } } console.log(`a slice reached After Effects in ${mid(R2)} ms`); await until(() => !up(), 6000); await wait(400); }
      // another selection is made in After Effects while the wheel waits: it comes at once with what it knew, reads, and is right
      const names = () => inPage(() => [...document.querySelectorAll('.pie-ov:not(.gone) .pie-l')].map((e) => e.textContent).join()), pick = (n) => inPage(new Function(`const c = app.project.activeItem; for (let i = 1; i <= c.numLayers; i++) c.layer(i).selected = i <= ${n};`));
      await shut(); await wait(300); await pick(0); say('press 700 420'); await until(up); await wait(500); const none = await names(); await shut(); await wait(300); await pick(1); await wait(300); const t2 = Date.now(); say('press 700 420'); await until(up); let now = none; while (now === none && Date.now() - t2 < 2000) { await wait(10); now = await names(); }
      if (now === none) bad.push(`the wheel did not follow the selection (${none})`); else console.log(`another selection: the right eight ${Date.now() - t2} ms after the press`);
      // a slice runs, the answer is read, and the next wheel is ready again
      await wait(200); const n0 = calls.length; await page.keyboard.press('1'); if (!await until(() => calls.length > n0, 2500)) bad.push('the picked slice did not run'); const card = await page.waitForSelector('.qk-done', { state: 'attached', timeout: 1500 }).catch(() => null); if (!card || !await until(up, 1500)) bad.push('no answer after a run'); await wait(5200); if (up()) bad.push('the answer stayed'); say('press 600 420'); await check('after a run'); await shut(); await wait(300);
      // v1.43 the Pro side: the wheel, the page of the eight and the list of Comp Check are cut to what they draw, never a blink, and it all goes away
      await until(() => !up(), 9000); await wait(500); say('press 700 420'); await until(up); await wait(450); seen.length = 0; const cutOf = async (what, sel) => { await wait(260); const n = log.length; say('state'); await until(() => log.slice(n).some((x) => /^host STATE/.test(x)), 1000); const st = log.slice(n).filter((x) => /^host STATE/.test(x)).pop() || ''; if (!up() || !await inPage(new Function(`return !!document.querySelector('${sel}')`))) bad.push(`Pro, ${what}: it is not there`); if (!/frame=no/.test(st) || !/cut=3\d\dx3\d\d/.test(st)) bad.push(`Pro, ${what}: not cut to its drawing (${st})`); if (seen.some((s) => s.a <= 0)) bad.push(`Pro, ${what}: it blinked`); };
      await page.click('.pie-pro'); await cutOf('the wheel', '.pie-ov:not(.gone) .pie-disc'); await page.click('.pie-set:not(.pie-pro)'); await cutOf('the eight', '.pro-pick'); await page.keyboard.press('Escape'); await cutOf('back', '.pie-ov:not(.gone) .pie-disc');
      await inPage(() => { const c = app.project.activeItem; c.layer(1).solo = true; }); const n3 = calls.length, t3 = Date.now(); await page.keyboard.press('8'); await until(() => calls.length > n3, 2000); const first = Date.now() - t3; if (!await page.waitForSelector('.pro-list', { timeout: 3000 }).catch(() => null)) bad.push('Pro: Comp Check gave no list'); else console.log(`Pro, Comp Check: the first script ${first} ms after the press, the list ${Date.now() - t3} ms`); await until(up, 1500); seen.length = 0; await cutOf('the list', '.pro-list');
      await page.keyboard.press('Escape'); await wait(300); if (up()) { await shut(); } if (!await until(() => !up(), 2000)) bad.push('Pro: it stayed on the screen'); await wait(400);
      // the person may be typing in After Effects, and the panel that holds the window starts again: nothing takes the keyboard; the first press opens it the old way, the second is lifted
      h.stop(); kids.filter((k) => k.hot).forEach((k) => k.kill('SIGKILL')); say('hide'); await wait(700); const at = log.length;
      const h3 = QL.attach(app, cs, { platform: 'win32', warmAfter: 200, spawn: () => { const p = wine('later'); p.hot = true; kids.push(p); lines(p, (l) => { log.push(`later ${l}`); heard(l); }); return p; } });
      await until(() => log.slice(at).includes('later READY'), 9000); await wait(1500); if (log.slice(at).some((l) => /WARMING|host FOCUS (wheel|frame)/.test(l))) bad.push('the keyboard was taken from After Effects with no press');
      say('press 640 400'); await check('the first press after that'); await shut(); if (!await until(() => log.slice(at).includes('later PARKED'), 3000)) bad.push('the wheel did not wait after its first press'); await wait(200); say('press 500 500'); await check('and the second'); if (!log.slice(at).includes('later LIFTED')) bad.push('the second press was not lifted'); await shut(); await wait(300);
      h3.stop(); kids.filter((k) => k.hot).forEach((k) => k.kill('SIGKILL')); await wait(500);
    } else {
    // a slice that presses Premiere's own shortcut: it arrives in Premiere, the answer is read, and the next wheel is ready again
    say('press 700 420'); await until(up); await wait(250); keys.length = 0; const t1 = Date.now(); await page.keyboard.press('1'); const got = await until(() => keys.includes('KEY main 75'), 2500); console.log(`a picked shortcut reached the program in ${Date.now() - t1} ms`);
    if (!got || !keys.includes('KEY main 17')) bad.push(`Ctrl K did not arrive (${keys.join()})`); await until(up, 1500); if (!/pressed in Premiere/.test(await inPage(() => document.body.innerText))) bad.push('no answer after a pressed shortcut'); await wait(3500); if (up()) bad.push('the answer stayed'); say('press 600 420'); await check('after a pressed shortcut');
    // the owner, 2026-12-29: Cut Here worked once and not again. The same slice, by the mouse, again and again, with the pauses a hand makes
    for (const [i, gap] of [3200, 3200, 1900, 1200, 700, 300, 2600].entries()) {
      if (!await until(() => !up(), 1500)) { /* pressed over the answer */ }
      const n = log.length; keys.length = 0; say(`press ${500 + i * 60} 420`); if (!await until(async () => up() && wheel(), 3000)) { bad.push(`cut ${i + 1}: no wheel`); continue; }
      await wait(320); if (!await wheel()) { bad.push(`cut ${i + 1}: the wheel did not stay`); continue; }
      keys.length = 0; const c = await page.evaluate(() => { const b = document.querySelector('.pie-ov:not(.gone) .pie-slot').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      const t = Date.now(); await page.mouse.move(c[0] + 9, c[1]); await page.mouse.move(c[0], c[1]); await page.mouse.click(c[0], c[1]);
      if (!await until(() => keys.includes('KEY main 75'), 2600) || !keys.includes('KEY main 17')) bad.push(`cut ${i + 1}: Ctrl K did not arrive (${keys.join()} ${log.slice(n).filter((l) => /SENT/.test(l)).join()} ${await inPage(() => document.body.innerText.slice(0, 80))})`); else console.log(`cut ${i + 1}: ${Date.now() - t} ms`);
      await wait(gap);
    }
    await wait(3500);
    }
    h.stop(); kids.filter((k) => k.hot).forEach((k) => k.kill('SIGKILL')); await wait(600); const again = log.length; const h2 = QL.attach(app, cs, { platform: 'win32', warmAfter: 200, spawn: () => { const p = wine('helper'); p.hot = true; kids.push(p); lines(p, (l) => { log.push(`helper ${l}`); heard(l); }); return p; } });
    if (!await until(() => log.slice(again).includes('helper PARKED'), 9000)) bad.push('a new holder did not take the waiting wheel over'); await wait(200); say('press 640 400'); await check('with a new holder'); h2.stop();
    // v1.33 an update came in while the program is open: Quick Home has loaded again, the program started long ago, and the wheel that waits is still the old page
    kids.filter((k) => k.hot).forEach((k) => k.kill('SIGKILL')); await wait(600); const upd = log.length; const h4 = QL.attach(app, cs, { platform: 'win32', warmAfter: 200, spawn: () => { const p = wine('later'); p.hot = true; kids.push(p); lines(p, (l) => { log.push(`later ${l}`); heard(l); }); return p; } });
    await until(() => log.slice(upd).includes('later READY'), 9000); await wait(1200); await inPage(() => { window.__old = true; window.__app.services.updater.installedVersion = () => '99.0.0'; }); seen.length = 0; say('press 640 400'); const came = await until(up, 6000), e = seen.find((x) => x.a > 0);
    if (came) { if (!/^3\d\dx3\d\d$/.test(e.cut)) bad.push(`after an update: seen before it was cut (${e.cut})`); if (await inPage(() => !!window.__old || !!document.querySelector('.live-cover')).catch(() => true)) bad.push('after an update: the old page was seen'); console.log(`the first press after an update: ${e.ms} ms`); }
    await check('after an update'); if (!await until(() => log.slice(upd).includes('later PARKED'), 3000)) bad.push('after an update: the next one was not made ready'); say('press 500 500'); await check('the second after an update'); h4.stop();
  }
  const s = times.slice().sort((p, q) => p - q);
  console.log(`${CLOSED ? 'closed and opened again (the way before)' : 'waiting, painted'} · ${NAME} stand-in: ${times.length} presses · middle ${s[s.length >> 1]} ms · slowest ${s[s.length - 1]} ms · first ${times[0]} ms · ${bad.length} findings`);
  [...new Set(bad)].slice(0, 12).forEach((x) => console.log(` x ${x}`)); if (process.env.LOG) fs.writeFileSync(process.env.LOG, log.join('\n'));
  h.stop(); await b.close(); try { execFileSync('wineserver', ['-k'], { env }); } catch (_) { /* gone */ } kids.forEach((k) => { try { k.kill('SIGKILL'); } catch (_) { /* gone */ } }); fs.rmSync(TMP, { recursive: true, force: true }); process.exit(bad.length ? 1 : 0);
})();
