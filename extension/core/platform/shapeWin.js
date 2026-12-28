'use strict';
/**
 * v1.0.2 MOE Quick: give the window the SHAPE of what the page draws (Windows only, docs/features/QUICK_APPLY.md).
 *
 * The owner wanted nothing around the tools. The frame and the title bar come off in hotkeyWin.js, but the window
 * itself stayed: a faint dark rectangle over After Effects. Colour-keying it away does not work here — measured in
 * After Effects 26.5.3x9 on 2026-11-22: the page paints exactly the key colour (#010203, read back off the screen)
 * and the COLORREF is right, but After Effects' CEP window draws through a child surface that a layered window's
 * per-pixel key never reaches; with the window's alpha taken away it came out completely opaque.
 *
 * What does work is a window region (SetWindowRgn, documented Win32): Windows clips the whole window, children and
 * all, to the shape we give it. So the page measures the boxes it really drew — the chips, the search, the cancel —
 * and this helper turns them into one region. Everything else is not the window any more: After Effects shows
 * through it and takes the clicks.
 *
 * Like the hot key, the PowerShell is FIXED TEXT in this file — nothing generated, nothing from the network. Only
 * NUMBERS cross over, one line per shape ("x,y,w,h,r;x,y,w,h,r;…" in the window's own pixels, or "all" to clear),
 * checked here before they are written and again in the script.
 */
const W = require('./hostWin');
const MAX_PARTS = 24;   // the pie draws 10; the rest is headroom, not an invitation
const MAX_PX = 4000;
const MAX_R = 1000;      // v1.26: the wheel is one circle, 157 px of radius - 471 on a 300 % screen

/* The part both helpers use (v1.27.2: core/platform/hotkeyWin.js holds the window from the moment it exists). */
const CORE = [
  '  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);',
  '  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }',
  '  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }',
  '  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string cls, string title);',
  '  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);',
  '  [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT p);',
  '  [DllImport("user32.dll")] static extern int SetWindowRgn(IntPtr h, IntPtr rgn, bool redraw);',
  '  [DllImport("gdi32.dll")] static extern IntPtr CreateRectRgn(int l, int t, int r, int b);',
  '  [DllImport("gdi32.dll")] static extern IntPtr CreateRoundRectRgn(int l, int t, int r, int b, int w, int h);',
  '  [DllImport("gdi32.dll")] static extern int CombineRgn(IntPtr d, IntPtr a, IntPtr b, int mode);',
  '  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr o);',
  /* The page measures in its own client box; the region is in window coordinates, so the client's offset inside
     the window is added here (zero once the frame is off, but never assumed). RGN_OR is 2. */
  /* 1.0.2 (review): a window is MOE Quick only if it is titled so AND belongs to After Effects (its CEP host) -
     never another program that happens to use the same title. */
  '  static IntPtr Quick() {',
  `    IntPtr w = FindWindow(null, "${W.TITLE}");`,
  '    if (w == IntPtr.Zero) { return IntPtr.Zero; }',
  '    uint pid; GetWindowThreadProcessId(w, out pid); string n = "";',
  '    try { n = Process.GetProcessById((int)pid).ProcessName; } catch { }',
  `    return (${W.PROCESSES.map((n) => `n == "${n}"`).join(' || ')}) ? w : IntPtr.Zero;`,
  '  }',
  '  public static string Apply(string spec) {',
  '    IntPtr w = Quick();',
  '    if (w == IntPtr.Zero) { return "no window"; }',
  '    if (spec == "all") { SetWindowRgn(w, IntPtr.Zero, true); return "all"; }',
  '    RECT wr; if (!GetWindowRect(w, out wr)) { return "no rect"; }',
  '    POINT o = new POINT(); ClientToScreen(w, ref o);',
  '    int ox = o.X - wr.Left; int oy = o.Y - wr.Top;',
  '    IntPtr all = CreateRectRgn(0, 0, 0, 0);',
  '    int n = 0;',
  '    foreach (string part in spec.Split(new char[] { \';\' })) {',
  '      string[] f = part.Split(new char[] { \',\' });',
  '      if (f.Length != 5) { continue; }',
  '      int x; int y; int cw; int ch; int rr;',
  '      if (!int.TryParse(f[0], out x)) { continue; }',
  '      if (!int.TryParse(f[1], out y)) { continue; }',
  '      if (!int.TryParse(f[2], out cw)) { continue; }',
  '      if (!int.TryParse(f[3], out ch)) { continue; }',
  '      if (!int.TryParse(f[4], out rr)) { continue; }',
  `    if (cw < 1 || ch < 1 || cw > ${MAX_PX} || ch > ${MAX_PX} || rr < 0 || rr > ${MAX_R}) { continue; }`,
  '      IntPtr p = CreateRoundRectRgn(ox + x, oy + y, ox + x + cw, oy + y + ch, rr * 2 + 1, rr * 2 + 1);',
  '      if (p == IntPtr.Zero) { continue; }',
  '      CombineRgn(all, all, p, 2); DeleteObject(p); n++;',
  '    }',
  '    if (n == 0) { DeleteObject(all); return "empty"; }',
  /* After SetWindowRgn the system owns the region: it must not be deleted here. */
  '    SetWindowRgn(w, all, true);',
  '    return "shaped " + n;',
  '  }'
];

function script() {
  return [
    'Add-Type -TypeDefinition @"',
    'using System; using System.Runtime.InteropServices; using System.Diagnostics;',
    'public static class MoeShape {',
    ...CORE,
    '}',
    '"@',
    '[Console]::Out.WriteLine("READY"); [Console]::Out.Flush()',
    'while (($line = [Console]::In.ReadLine()) -ne $null) { [Console]::Out.WriteLine([MoeShape]::Apply($line)); [Console]::Out.Flush() }'
  ].join('\r\n');
}

/** The numbers, checked: whole pixels, sane sizes, at most MAX_PARTS of them. Returns '' when there is nothing to say. */
function spec(parts) {
  if (!Array.isArray(parts)) return '';
  const out = [];
  for (const p of parts.slice(0, MAX_PARTS)) {
    if (!p) continue;
    const n = [p.x, p.y, p.w, p.h, p.r].map((v) => Math.round(Number(v)));
    if (!n.every((v) => Number.isFinite(v))) continue;
    const [x, y, w, h, r] = n;
    if (w < 1 || h < 1 || w > MAX_PX || h > MAX_PX) continue;
    if (x < -MAX_PX || y < -MAX_PX || x > MAX_PX || y > MAX_PX) continue;
    if (r < 0 || r > MAX_R) continue;
    out.push([x, y, w, h, r].join(','));
  }
  return out.join(';');
}

/**
 * Start the helper. spawn: child_process.spawn (injected for tests).
 * set(parts) gives the window that shape; clear() gives it back its rectangle; stop() ends the helper.
 */
function start({ spawn, platform = process.platform, onState } = {}) {
  const off = { set() {}, clear() {}, stop() {} };
  if (platform !== 'win32' || typeof spawn !== 'function') { if (onState) onState({ on: false, reason: 'Windows only' }); return off; }
  let child = null;
  let last = null;
  let tries = 0;
  let ended = false;
  const send = (s) => { if (!child) return; try { child.stdin.write(`${s}\r\n`); } catch (_) { /* it is going */ } };
  /* The window wears the last shape it was given, so a helper that died while the pie was hidden would leave it
     clipped to a pixel with nobody left to undo that. It comes back (twice) and puts the last shape on again. */
  const launch = () => {
    try {
      child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-EncodedCommand', Buffer.from(script(), 'utf16le').toString('base64')], { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    } catch (e) { child = null; if (onState) onState({ on: false, reason: e.message }); return; }
    if (child.stdout && child.stdout.on) {
      let buf = '';
      child.stdout.on('data', (d) => {
        buf += String(d);
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (line && onState) onState({ on: line === 'READY' || /^shaped/.test(line), line });
        }
      });
    }
    if (child.on) {
      child.on('exit', () => {
        child = null;
        if (ended) return;
        if (tries++ < 2) { launch(); if (last) send(last); return; }
        if (onState) onState({ on: false, reason: 'stopped' });
      });
    }
  };
  launch();
  return {
    // nothing to draw is never sent as a shape: a window clipped to nothing cannot be found again
    set(parts) { const s = spec(parts); if (!s || s === last) return; last = s; send(s); },
    clear() { if (last === 'all') return; last = 'all'; send('all'); },
    stop() { ended = true; try { child.stdin.end(); } catch (_) { /* gone */ } try { child.kill(); } catch (_) { /* gone */ } }
  };
}

/**
 * One drawn box as a part of the window's shape: a rounded rectangle with one radius, and one pixel of air so an
 * anti-aliased edge is not cut off. v1.25: the search bar is round on top and its list at the bottom; the square end of
 * each reaches one radius into the other, so where they meet nothing is cut and no corner is left black.
 */
function partOf(b, top, bottom, d) {
  const r = Math.min(Math.max(top, bottom), b.width / 2, b.height / 2);
  const up = !top && bottom ? r : 0, down = top && !bottom ? r : 0;
  return { x: (b.left - 1) * d, y: (b.top - 1 - up) * d, w: (b.width + 2) * d, h: (b.height + 2 + up + down) * d, r: r * d };
}

/** What a page may ask for, checked again where it arrives: 'all', or whole sane numbers. '' = refused. */
function check(text) {
  const t = String(text);
  if (t === 'all') return t;
  if (!/^-?\d+(,-?\d+){4}(;-?\d+(,-?\d+){4})*$/.test(t)) return '';
  return spec(t.split(';').map((p) => { const [x, y, w, h, r] = p.split(',').map(Number); return { x, y, w, h, r }; }));
}

module.exports = { CORE, check, partOf, start, script, spec, MAX_PARTS, MAX_PX, MAX_R };
