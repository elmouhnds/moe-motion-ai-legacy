'use strict';
/**
 * v1.0 MOE Quick from anywhere in After Effects (docs/features/QUICK_APPLY.md) — Windows only, opt-in in
 * Settings › Pie menu. A CEP panel hears keys only while it has the focus, so a key pressed over the timeline or the
 * viewer never reaches it. This helper asks Windows for ONE global hot key (user32 RegisterHotKey, documented Win32)
 * from a small PowerShell process the panel starts and stops; when the key is pressed it prints the name of the
 * process in front, and the panel opens MOE Quick only when that is After Effects. The script is fixed text in this
 * file — nothing generated, nothing from the network. Not verified in After Effects yet (written 2026-11-20).
 */
const COMBOS = {
  'ctrl+alt+space': { mods: 0x2 | 0x1, vk: 0x20, label: 'Ctrl+Alt+Space' },
  'ctrl+shift+space': { mods: 0x2 | 0x4, vk: 0x20, label: 'Ctrl+Shift+Space' },
  'ctrl+alt+q': { mods: 0x2 | 0x1, vk: 0x51, label: 'Ctrl+Alt+Q' },
  'alt+q': { mods: 0x1, vk: 0x51, label: 'Alt+Q' }, // Premiere's (hostWin.COMBOS)
  'alt+w': { mods: 0x1, vk: 0x57, label: 'Alt+W' }
};
const W = require('./hostWin');
const AE_PROCESS = new RegExp(`^(${W.PROCESSES.join('|').replace(/[()]/g, '\\$&')})$`, 'i');
const isOne = (v, list) => (list.length ? list.map((n) => `${v} == "${n}"`).join(' || ') : 'false');

/* The veil's clock, in ms: how often it looks, how long the wheel gets to be painted, how long it waits for a page
   that never draws, and when it stops waiting for the page's "ready" once the shape is there. */
const LOOK = 3, PAINT = 34, GIVE_UP = 5000, READY_BY = 260, YOUNG = 180;

/** A whole number the window may wear, 153 to 255, or 0. */
const alphaOf = (v) => { const n = /^\d{3}$/.test(String(v)) ? Number(v) : 0; return n >= 153 && n <= 255 ? n : 0; };
/** See-through in percent (0 to 40) as that number. */
const alphaFor = (glass) => Math.round(255 * (1 - Math.max(0, Math.min(40, Number(glass) || 0)) / 100));

/* v1.39 (the owner, in Premiere Pro: "Cut Here works the first time, then not again"): a shortcut of the timeline is for the PANEL that has the keyboard, not only for the
   program in front, and a program whose main window comes back to the front may leave the keyboard on its frame. So the very window that had it when the
   wheel was called is remembered (Seen), and gets it back (Seat) before a key is pressed, and after a cancel. Never taken from another panel. */
const SEATED = W.KEYS && W.STAY;
const SEAT_CS = [
  '  static IntPtr seat = IntPtr.Zero;',
  '  static IntPtr FocusOf(IntPtr w) { uint p; GUITHREADINFO g = new GUITHREADINFO(); g.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO)); return GetGUIThreadInfo(GetWindowThreadProcessId(w, out p), ref g) ? g.hwndFocus : IntPtr.Zero; }',
  /* only its frame has the keyboard: the panel of the time before is the better answer */
  '  static void Seen() { IntPtr k = FocusOf(front); if (k != IntPtr.Zero && IsChild(front, k)) { seat = k; } else if (seat != IntPtr.Zero && !(IsWindow(seat) && IsChild(front, seat))) { seat = IntPtr.Zero; } }',
  '  static bool Seat(int looks) {',
  '    for (int i = 0, good = 0; i < looks; i++) {',
  '      if (seat == IntPtr.Zero || !IsWindow(seat) || !IsWindowVisible(seat)) { return false; }',
  '      if (GetForegroundWindow() == front) {',
  '        IntPtr k = FocusOf(front);',
  '        if (k != IntPtr.Zero && k != front && IsChild(front, k)) { if (++good > 1) { return true; } }',
  '        else { good = 0; uint q; uint at = GetWindowThreadProcessId(seat, out q), me = GetCurrentThreadId(); if (AttachThreadInput(me, at, true)) { SetFocus(seat); AttachThreadInput(me, at, false); } }',
  '      }',
  '      Thread.Sleep(4);',
  '    }',
  '    return false;',
  '  }'
];

/* What was in front before the wheel, and the way back to it (KEYS and STAY). */
const BACK_CS = [
  '  static IntPtr front = IntPtr.Zero;',
  '  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);',
  '  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);',
  '  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint what);',
  '  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool on);',
  /* The program's own window to go back to: a floating panel's, and the wheel's own, is the window that owns it. */
  `  static void Front(string n) { IntPtr f = GetForegroundWindow(); ${W.STAY ? 'if (Mine(f)) { f = Quick(); } ' : ''}if (n == "CEPHtmlEngine" || f == Quick()) { f = GetWindow(f, 4); } if (f != IntPtr.Zero) { front = f; ${SEATED ? 'Seen(); ' : ''}} }`,
  /* Windows lets only the program in front give the front away: for that moment this helper shares its input. */
  '  static void Back() { if (front == IntPtr.Zero || !IsWindow(front)) { return; } uint p; uint me = GetCurrentThreadId(), at = GetWindowThreadProcessId(GetForegroundWindow(), out p); bool on = at != 0 && at != me && AttachThreadInput(me, at, true); SetForegroundWindow(front); if (on) { AttachThreadInput(me, at, false); } }',
];
/* Premiere only (hostWin KEYS): "send <mods> <vk>" presses ONE shortcut of the program's own, and only when the program - never its
   wheel, never another window - is in front and the person's own Ctrl / Shift / Alt / mouse are up. Said back: SENT, or UNSENT why. */
const KEYS_CS = [
  '  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int k);',
  '  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint type);',
  '  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);',
  '  static bool Down(int k) { return (GetAsyncKeyState(k) & 0x8000) != 0; }',
  '  static bool Home() {',
  '    IntPtr f = GetForegroundWindow(); if (f == IntPtr.Zero || f == FindWindow(null, "' + W.TITLE + '")) { return false; }',
  '    uint pid; GetWindowThreadProcessId(f, out pid); string n = ""; try { n = Process.GetProcessById((int)pid).ProcessName; } catch { }',
  '    return ' + isOne('n', W.PROCESSES.filter((n) => n !== 'CEPHtmlEngine')) + ';',
  '  }',
  /* Delete, Insert, Home, End, the arrows and Page Up / Down are "extended" keys: without the flag Windows reads them as the number pad. */
  '  static void Key(uint k, bool up) { bool ext = k >= 0x21 && k <= 0x2E; keybd_event((byte)k, (byte)MapVirtualKey(k, 0), (ext ? 1u : 0u) | (up ? 2u : 0u), UIntPtr.Zero); }',
  '  static void Send(uint mods, uint k) {',
  '    long t0 = Now(); long next = 60;',
  '    while (true) {',
  '      bool held = Down(0x10) || Down(0x11) || Down(0x12) || Down(0x5B) || Down(0x5C) || Down(1) || Down(2) || Down(0x0D);',
  `      if (Home() && !held${W.LOOSE ? ' && !taken' : ''}) { break; }`, // v1.52 a letter the wheel still holds would come back to it, not to the program
  '      if (!Home() && Now() - t0 > next) { next += 200; Back(); }',
  `      if (Now() - t0 > 1500) { Say("UNSENT " + (held${W.LOOSE ? ' || taken' : ''} ? "keys" : "front")); return; }`,
  '      Thread.Sleep(5);',
  '    }',
  ...(SEATED ? ['    Seat(30); Thread.Sleep(8);'] : ['    Thread.Sleep(30);']),
  '    if (!Home()) { Say("UNSENT front"); return; }',
  '    uint[] vk = { 0x11, 0x10, 0x12 }; uint[] bit = { 2, 4, 1 };',
  '    for (int i = 0; i < 3; i++) { if ((mods & bit[i]) != 0) { Key(vk[i], false); } }',
  '    Key(k, false); Key(k, true);',
  '    for (int i = 2; i >= 0; i--) { if ((mods & bit[i]) != 0) { Key(vk[i], true); } }',
  '    Say("SENT");',
  '  }'
];
/* v1.31 the wheel that waits (STAY). Its window is never closed: at alpha 0 it lets every click through (WS_EX_TRANSPARENT, 0x20), already cut and
   painted, so the shortcut only moves it under the pointer and shows it - nothing is opened, loaded or drawn between the press and the picture.
     "warm"  the program has started: WARMING is the answer, and only then is the window opened - so it is never seen
     "park"  the page is done: what it draws next is the next wheel, kept out of sight until the shortcut (Lift)
   The keyboard goes back to the program the moment the wheel goes, and to the page's own window (inner) when it comes. */
const STAY_CS = [
  '  [StructLayout(LayoutKind.Sequential)] public struct GUITHREADINFO { public int cbSize; public int flags; public IntPtr hwndActive; public IntPtr hwndFocus; public IntPtr hwndCapture; public IntPtr hwndMenuOwner; public IntPtr hwndMoveSize; public IntPtr hwndCaret; public RECT rcCaret; }',
  '  [DllImport("user32.dll")] static extern bool GetGUIThreadInfo(uint thread, ref GUITHREADINFO g);',
  '  [DllImport("user32.dll")] static extern bool IsChild(IntPtr p, IntPtr c);',
  /* v1.51 IsChild says no to a page that was made as a window of its own (WS_POPUP) and then put into the wheel's, though Windows draws, cuts and shows it with it. So the
     parents are walked (GetAncestor, GA_PARENT). The owner in After Effects: a click on the search or the gear closed the wheel, and the page never got the keyboard. */
  '  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint what);',
  '  static bool Within(IntPtr w, IntPtr c) { for (int i = 0; i < 12 && c != IntPtr.Zero; i++) { c = GetAncestor(c, 1); if (c == w) { return true; } } return false; }',
  // the wheel is in front, or its page is (the same page may be called a window of its own there too)
  '  static bool Mine(IntPtr f) { IntPtr w = f == IntPtr.Zero ? f : Quick(); return w != IntPtr.Zero && (f == w || Within(w, f)); }',
  '  static bool Paged(IntPtr h) { System.Text.StringBuilder s = new System.Text.StringBuilder(80); GetClassName(h, s, 80); return s.ToString().StartsWith("Chrome_"); }',
  '  [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr h);',
  '  static bool parking = false; static bool parked = false; static IntPtr inner = IntPtr.Zero;',
  '  [DllImport("user32.dll")] static extern bool GetLayeredWindowAttributes(IntPtr h, out uint key, out byte a, out uint flags);',
  /* left waiting by a helper that is gone (the panel was closed and opened again) */
  '  static bool Unseen(IntPtr w) { uint k; byte a; uint f; return (GetWindowLongPtr(w, -20).ToInt64() & 0x80000L) != 0 && GetLayeredWindowAttributes(w, out k, out a, out f) && a == 0; }',
  '  static void Keep(IntPtr w) {',
  '    uint p; GUITHREADINFO g = new GUITHREADINFO(); g.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO));',
  '    if (GetGUIThreadInfo(GetWindowThreadProcessId(w, out p), ref g) && g.hwndFocus != IntPtr.Zero && Within(w, g.hwndFocus) && Paged(g.hwndFocus)) { inner = g.hwndFocus; }',
  '  }',
  /* the wheel was opened by hand, or by a panel: nobody saw what was in front, so it is the window that owns it, or the program's main one */
  '  static void GiveBack(IntPtr w) {',
  '    if (!Mine(GetForegroundWindow())) { return; }',
  '    if (front == IntPtr.Zero || front == w || !IsWindow(front)) { front = GetWindow(w, 4); }',
  `    if (front == IntPtr.Zero) { foreach (string n in new string[] { ${W.PROCESSES.filter((n) => n !== 'CEPHtmlEngine').map((n) => `"${n}"`).join(', ')} }) { foreach (Process p in Process.GetProcessesByName(n)) { if (front == IntPtr.Zero) { front = p.MainWindowHandle; } } } }`,
  '    Keep(w); Back();',
  ...(SEATED ? ['    Thread t = new Thread(delegate() { Seat(40); }); t.IsBackground = true; t.Start();'] : []),
  '  }',
  /* Every click must go through a waiting window. Asked of Windows itself: if a click would land on it, it may not wait there. */
  '  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT p);',
  '  static bool Blocks(IntPtr w) { RECT r; if (!GetWindowRect(w, out r)) { return false; } POINT p = new POINT(); p.X = (r.Left + r.Right) / 2; p.Y = (r.Top + r.Bottom) / 2; IntPtr u = WindowFromPoint(p); return u == w || Within(w, u); }',
  '  static void Waits(IntPtr w) { if (Blocks(w)) { Thread.Sleep(55); if (parked && Blocks(w)) { parked = false; Say("BLOCKS"); return; } } if (parked) { Say("PARKED"); } }',
  /* Opening the window takes the keyboard for a moment, and the person may be typing in the program. So by itself only when the program has just started. */
  '  static bool Young() {',
  '    uint id; GetWindowThreadProcessId(GetForegroundWindow(), out id);',
  `    try { Process p = Process.GetProcessById((int)id); string n = p.ProcessName; return (${isOne('n', W.PROCESSES)}) && (DateTime.Now - p.StartTime).TotalSeconds < ${YOUNG}; } catch { return false; }`,
  '  }',
  /* Coming to the front is not finished when SetForegroundWindow returns, and the frame then takes the keyboard from the page: looked at again until it stays. */
  '  static void Hold(IntPtr w, int id) {',
  // v1.49 a helper that has just started never saw the page have the keyboard: the page's own window is looked for
  '    if (inner == IntPtr.Zero || !Within(w, inner)) { Keep(w); if (inner == IntPtr.Zero || !Within(w, inner)) { Thread.Sleep(40); Keep(w); } if (inner == IntPtr.Zero || !Within(w, inner)) { inner = Page(w); } }',
  '    for (int i = 0, good = 0; i < 40 && good < 4 && id == press && inner != IntPtr.Zero && Within(w, inner); i++) {',
  '      uint q; uint at = GetWindowThreadProcessId(inner, out q), me = GetCurrentThreadId(); GUITHREADINFO g = new GUITHREADINFO(); g.cbSize = Marshal.SizeOf(typeof(GUITHREADINFO));',
  '      if (Mine(GetForegroundWindow()) && GetGUIThreadInfo(at, ref g)) {',
  '        if (g.hwndFocus != IntPtr.Zero && Within(w, g.hwndFocus) && Paged(g.hwndFocus)) { good++; }',
  '        else { good = 0; if (AttachThreadInput(me, at, true)) { SetFocus(inner); AttachThreadInput(me, at, false); } }',
  '      }',
  '      Thread.Sleep(5);',
  '    }',
  '  }',
  '  delegate bool EnumProc(IntPtr h, IntPtr l);',
  '  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr p, EnumProc f, IntPtr l);',
  '  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);',
  '  static IntPtr Page(IntPtr w) {',
  '    IntPtr found = IntPtr.Zero;',
  '    EnumChildWindows(w, delegate(IntPtr h, IntPtr l) { System.Text.StringBuilder s = new System.Text.StringBuilder(80); GetClassName(h, s, 80); if (s.ToString().StartsWith("Chrome_WidgetWin")) { found = h; return false; } return true; }, IntPtr.Zero);',
  '    return found;',
  '  }',
  '  static bool Lift(POINT p) {',
  '    long t0 = Now(); IntPtr w;',
  '    lock (gate) {',
  '      if (!parked) { return false; }',
  '      parked = false; w = Quick(); if (w == IntPtr.Zero || !IsWindowVisible(w)) { return false; }',
  '      ++press; veiled = false; hid = false; ready = false; shape = null; idle = null;',
  '      bool frame = BARE && Dressed(w); if (frame) { Undress(w); } Place(w, p, frame); Alpha(w, BARE ? solid : (byte)255);',
  '    }',
  // the picture first; then the letters, on the message loop's own thread: they are the search's before the keyboard has moved
  ...(W.LOOSE ? ['    Loose(true); Taking(true);'] : []),
  '    SetForegroundWindow(w);',
  '    int id = press; Thread t = new Thread(delegate() { Hold(w, id); }); t.IsBackground = true; t.Start();',
  '    Say("SHOWN " + (Now() - t0)); Say("LIFTED");',
  '    return true;',
  '  }',
  '  static void Park() {',
  ...(W.LOOSE ? ['    loose = false;'] : []),
  '    IntPtr w; lock (gate) { ++press; parked = false; parking = true; veiled = true; hid = true; ready = false; shape = null; idle = null; w = Quick(); if (w != IntPtr.Zero) { Alpha(w, 0); } }',
  '    if (w != IntPtr.Zero) { GiveBack(w); }',
  '  }',
  /* cut, painted, and waiting; a press in this time has another number and shows the window its own way */
  '  static void Parked(int id) {',
  '    string s; lock (gate) { if (id != press) { return; } s = shape; }',
  '    Apply(s);',
  `    Thread.Sleep(${PAINT});`,
  '    lock (gate) { if (id != press) { return; } if (shape != s) { Apply(shape); } parking = false; parked = true; }',
  '    IntPtr w = Quick(); if (w != IntPtr.Zero) { Waits(w); }',
  '  }',
  '  static void Warm(bool asked) {',
  '    if (!asked && !Young()) { return; }',
  '    IntPtr w = Quick(); if (w != IntPtr.Zero && IsWindowVisible(w)) { RECT b; bool cutAway = GetWindowRgnBox(w, out b) > 0 && b.Right - b.Left < 20; if (parked || (!hid && !cutAway && !Unseen(w))) { return; } }',
  '    Front(""); POINT p; GetCursorPos(out p); Open(p, true);',
  '  }'
];
/* v1.49 LOOSE: a mouse button that goes down anywhere else puts the wheel away - seen here, not by the page: at once, whether or not the wheel has the keyboard, and
   however busy the program is with that same click (which it gets, as always). Only while the wheel itself is up: the page says "firm" for its settings.
   0x8001: down now, or pressed since the last look (a very short click). Nothing is hooked: the state of the three buttons is asked for, and only while there is something on the screen. */
const LOOSE_CS = [
  ...(W.KEYS ? [] : ['  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int k);']),
  '  static bool loose = false; static readonly AutoResetEvent seen = new AutoResetEvent(false);',
  '  static int Buttons() { int b = 0; if ((GetAsyncKeyState(1) & 0x8001) != 0) { b |= 1; } if ((GetAsyncKeyState(2) & 0x8001) != 0) { b |= 2; } if ((GetAsyncKeyState(4) & 0x8001) != 0) { b |= 4; } return b; }',
  '  static void Loose(bool on) { if (on && !loose) { mine = false; } loose = on; if (on) { seen.Set(); } }',
  /* On the wheel, or a finger's width beside it: asked of the shape the window is cut to, never only of which window Windows names there. */
  '  [DllImport("user32.dll")] static extern int GetWindowRgn(IntPtr h, IntPtr rgn);',
  '  [DllImport("gdi32.dll")] static extern bool PtInRegion(IntPtr rgn, int x, int y);',
  '  static bool OnIt(IntPtr w, POINT p) {',
  '    IntPtr u = WindowFromPoint(p); if (u == w || Within(w, u)) { return true; }',
  '    RECT r; if (!GetWindowRect(w, out r)) { return false; }',
  '    int m = Math.Max(12, (r.Right - r.Left) / 24), x = p.X - r.Left, y = p.Y - r.Top; if (x < -m || y < -m || x > r.Right - r.Left + m || y > r.Bottom - r.Top + m) { return false; }',
  '    IntPtr g = CreateRectRgn(0, 0, 0, 0); bool on = GetWindowRgn(w, g) < 1;',
  '    for (int i = 0; i < 17 && !on; i++) { double t = i * Math.PI / 8; int d = i == 16 ? 0 : m; on = PtInRegion(g, x + (int)(d * Math.Cos(t)), y + (int)(d * Math.Sin(t))); }',
  '    DeleteObject(g); return on;',
  '  }',
  /* v1.51 a letter typed while the wheel is up is the search's, wherever the program left the keyboard. No hook: for as long as the wheel is on the screen, and After Effects
     in front, these keys are shortcuts of this helper (RegisterHotKey, as the one that opens it), and each is told to the page (TYPED). As soon as the page itself hears a
     key (232 belongs to no key and does nothing anywhere; it is pressed to ask), it says "mine" and has the keyboard to itself. */
  ...(W.KEYS ? [] : ['  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);']),
  '  static bool mine = false; static bool taken = false; static uint oursPid = 0; static bool ours = false;',
  '  static bool Ours() {',
  '    IntPtr f = GetForegroundWindow(); if (f == IntPtr.Zero) { return ours; } uint pid; GetWindowThreadProcessId(f, out pid); if (pid == oursPid) { return ours; }',
  `    string n = ""; try { n = Process.GetProcessById((int)pid).ProcessName; } catch { } oursPid = pid; ours = ${isOne('n', W.PROCESSES)}; return ours;`,
  '  }',
  /* The keys must never stay taken: a program that hangs with the wheel on it can hold any thread that touches its window. Looked at by a thread that touches nothing;
     1.5 s without a word from Watch, and this helper ends: Windows gives the keys back that moment, and the panel starts another. */
  '  static long beat = 0;',
  '  static void Guard() { while (true) { Thread.Sleep(200); if (taken && Now() - beat > 1500) { Process.GetCurrentProcess().Kill(); } } }',
  '  static void Taking(bool on) {',
  '    if (on == taken) { return; } beat = Now(); if (on) { taken = true; }',
  '    for (uint k = 8; k < 0xC0; k++) {',
  '      bool again = k == 8 || (k > 0x24 && k < 0x29), letter = k > 0x40 && k < 0x5B;',
  '      if (!again && !letter && k != 9 && k != 13 && k != 27 && k != 32 && !(k > 0x2F && k < 0x3A) && !(k > 0x5F && k < 0x6A) && k != 0x6D && k != 0x6E && k != 0xBD && k != 0xBE) { continue; }',
  '      if (!on) { UnregisterHotKey(IntPtr.Zero, 0x100 + (int)k); if (letter) { UnregisterHotKey(IntPtr.Zero, 0x200 + (int)k); } continue; }',
  '      RegisterHotKey(IntPtr.Zero, 0x100 + (int)k, again ? 0u : 0x4000u, k); if (letter) { RegisterHotKey(IntPtr.Zero, 0x200 + (int)k, 0x4004u, k); }',
  '    }',
  '    taken = on;', // given back: said only once every one of them is
  '  }',
  '  static void Watch() {',
  '    while (true) {',
  '      seen.WaitOne(); int was = Buttons(), asked = 0; int has = -1; bool came = false; long t0 = Now(), left = 0; IntPtr own = Quick();',
  '      while (loose) {',
  '        bool o = Ours(), want = o && !mine && !veiled; if ((want ? 1 : 0) != has) { has = want ? 1 : 0; PostThreadMessage(home, 0x8003, new UIntPtr(want ? 1u : 0u), IntPtr.Zero); } if (want) { beat = Now(); }',
  '        if (want && asked < 5 && Now() - t0 > 40 + asked * asked * 90) { asked++; keybd_event(232, 0, 0, UIntPtr.Zero); keybd_event(232, 0, 2, UIntPtr.Zero); }',
  '        Thread.Sleep(6); int now = Buttons(); bool down = (now & ~was) != 0; was = now;',
  // another program came to the front (Alt Tab), or After Effects took the window away itself: the wheel goes too, and the page hears of it
  '        if (o) { came = true; left = 0; } else if (came && left == 0) { left = Now(); } bool away = left != 0 && Now() - left > 400; if (!veiled && own != IntPtr.Zero && !IsWindowVisible(own)) { away = true; } if (!down && !away) { continue; }',
  '        POINT p; GetCursorPos(out p); IntPtr w = Quick(); if (w == IntPtr.Zero || (!away && OnIt(w, p))) { continue; }',
  '        lock (gate) { if (!loose || veiled) { continue; } loose = false; ++press; parking = false; parked = false; veiled = true; hid = true; ready = false; shape = null; idle = null; PostThreadMessage(home, 0x8003, UIntPtr.Zero, IntPtr.Zero); Say("OUTSIDE"); Alpha(w, 0); }', // said first, and the keys given back: the window's alpha waits for a program that is busy
  '      }',
  '      PostThreadMessage(home, 0x8003, UIntPtr.Zero, IntPtr.Zero);',
  '    }',
  '  }'
];
const SEND_CS = '      else if (line.StartsWith("send ")) { string[] k = line.Split(new char[] { \' \' }); uint km; uint kv; if (k.Length == 3 && uint.TryParse(k[1], out km) && uint.TryParse(k[2], out kv) && km < 8 && kv > 7 && kv < 256) { Thread b = new Thread(delegate() { Send(km, kv); }); b.IsBackground = true; b.Start(); } }';

/**
 * v1.27.2 no black window (the owner: "a black screen for half a second behind the circles").
 * After Effects opens the window as a black rectangle with a frame, and the page draws in it later. So from the press until
 * the wheel is there, this helper keeps the window at alpha 0: it finds it the moment it exists (it looks every few
 * milliseconds; one After Effects kept hidden is veiled before it is shown again), takes the frame off, puts it under the
 * pointer and waits. The page says its shape and then that it has painted; the window is cut, given two frames, and shown whole.
 * Alpha, not only the region: a region that grows shows what is behind the page first, an alpha shows a finished picture.
 * The lines it reads are "shape <numbers>", "shape all", "alpha <153-255>", "ready", "open", "hide" (v1.28.2: the wheel is gone; see Hide) and
 * "key <mods> <vk>" (another shortcut, in this same process); anything else is ignored. No input left =
 * the panel is gone, so it ends too.
 */
function script(mods, vk, bare, alpha = 220) {
  return [
    'Add-Type -TypeDefinition @"',
    'using System; using System.Runtime.InteropServices; using System.Diagnostics; using System.Threading;',
    'public static class MoeHotkey {',
    `  const bool BARE = ${bare ? 'true' : 'false'};`,
    ...(W.SOFT ? require('./softEdge').CS : require('./shapeWin').CORE),
    '  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr hwnd; public uint message; public UIntPtr wParam; public IntPtr lParam; public uint time; public int x; public int y; }',
    '  [DllImport("user32.dll", SetLastError = true)] static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);',
    '  [DllImport("user32.dll")] static extern int GetMessage(out MSG lpMsg, IntPtr hWnd, uint min, uint max);',
    '  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();',
    '  [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);',
    '  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);',
    '  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);',
    '  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);',
    '  [DllImport("user32.dll")] static extern int GetWindowRgnBox(IntPtr h, out RECT r);',
    '  [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int n);',
    '  [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int n, IntPtr v);',
    '  [DllImport("user32.dll")] static extern bool SetLayeredWindowAttributes(IntPtr h, uint key, byte alpha, uint flags);',
    '  [DllImport("winmm.dll")] static extern uint timeBeginPeriod(uint ms);',
    '  [DllImport("winmm.dll")] static extern uint timeEndPeriod(uint ms);',
    '  static readonly object gate = new object();',
    '  static int press = 0;',
    '  static bool veiled = false; static bool ready = false; static bool hid = false;',
    // v1.28: how solid the bare window is, 153 to 255 (See-through 40 % to 0): changed by an "alpha N" line
    `  static byte solid = ${alphaOf(alpha) || 220};`,
    '  static string shape = null; static string idle = null;',
    '  const string NOTHING = "0,0,1,1,0";',
    '  static long Now() { return Stopwatch.GetTimestamp() * 1000 / Stopwatch.Frequency; }',
    /* GWL_STYLE -16 loses WS_CAPTION, WS_THICKFRAME, WS_BORDER and WS_DLGFRAME; GWL_EXSTYLE -20 gains WS_EX_LAYERED and
       loses the edge styles, or a hairline rectangle is left drawn around nothing. LWA_ALPHA blends the whole window
       over After Effects (`solid` of 255, the user's See-through). LWA_COLORKEY is not used: it does nothing on a CEP window (measured in After
       Effects 26.5.3x9 on 2026-11-22, docs/features/QUICK_APPLY.md). The alpha goes on before anything else. */
    '  static void Alpha(IntPtr w, byte a) {',
    '    long ex = GetWindowLongPtr(w, -20).ToInt64();',
    '    if ((ex & 0x00080000L) == 0) { SetWindowLongPtr(w, -20, new IntPtr(ex | 0x00080000L)); }',
    ...(W.STAY ? ['    bool thru = (ex & 0x20L) != 0; if (thru != (a == 0)) { SetWindowLongPtr(w, -20, new IntPtr((ex | 0x00080000L) ^ 0x20L)); }'] : []), // out of sight: every click goes through
    // v1.48 whatever brings it on the screen, it has no frame
    '    bool bare = BARE; if (bare && a != 0 && Framed(w)) { Undress(w); SetWindowPos(w, IntPtr.Zero, 0, 0, 0, 0, 0x0001u | 0x0002u | 0x0004u | 0x0010u | 0x0020u); }',
    '    SetLayeredWindowAttributes(w, 0, a, 0x2);',
    ...(W.SOFT ? ['    lit = a; Edge(w);'] : []),
    '  }',
    '  static bool Dressed(IntPtr w) { return (GetWindowLongPtr(w, -16).ToInt64() & 0x00CC0000L) != 0; }',
    // a title bar or a sizing edge (Dressed counts the system menu too, which has no picture and stays)
    '  static bool Framed(IntPtr w) { return (GetWindowLongPtr(w, -16).ToInt64() & 0x00C40000L) != 0; }',
    '  static void Undress(IntPtr w) {',
    '    long st = GetWindowLongPtr(w, -16).ToInt64();',
    '    long want = st & ~0x00C00000L & ~0x00040000L & ~0x00800000L & ~0x00400000L;',
    '    if (want != st) { SetWindowLongPtr(w, -16, new IntPtr(want)); }',
    '    long ex = GetWindowLongPtr(w, -20).ToInt64();',
    '    long wantEx = (ex | 0x00080000L) & ~0x00000001L & ~0x00000100L & ~0x00000200L & ~0x00020000L;',
    '    if (wantEx != ex) { SetWindowLongPtr(w, -20, new IntPtr(wantEx)); }',
    '  }',
    /* Under the pointer, inside the screens; never activated or resized: SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
       and SWP_FRAMECHANGED so a style that changed takes. Nothing is sent when it already stands there. */
    '  static void Place(IntPtr w, POINT p, bool frame) {',
    '    RECT r; if (!GetWindowRect(w, out r)) { return; }',
    '    int cw = r.Right - r.Left, ch = r.Bottom - r.Top;',
    '    int vx = GetSystemMetrics(76), vy = GetSystemMetrics(77), vw = GetSystemMetrics(78), vh = GetSystemMetrics(79);',
    '    int x = p.X - cw / 2, y = p.Y - ch / 2;',
    '    if (x + cw > vx + vw) { x = vx + vw - cw; }',
    '    if (y + ch > vy + vh) { y = vy + vh - ch; }',
    '    if (x < vx) { x = vx; }',
    '    if (y < vy) { y = vy; }',
    '    if (frame || x != r.Left || y != r.Top) { SetWindowPos(w, IntPtr.Zero, x, y, 0, 0, 0x0001u | 0x0004u | 0x0010u | (frame ? 0x0020u : 0u)); }',
    ...(W.SOFT ? ['    Edge(w);'] : []),
    '  }',
    '  static void Veil(int id, POINT p) {',
    '    timeBeginPeriod(1);',
    '    try {',
    '      long t0 = Now(); long cut = 0; string worn = null; IntPtr last = IntPtr.Zero; bool shown = false; bool first = true;',
    '      while (id == press) {',
    `        IntPtr w = FindWindow(null, "${W.TITLE}");`,
    '        if (w != IntPtr.Zero && w != last) { w = Quick(); }',
    '        if (w != IntPtr.Zero) {',
    '          bool vis = IsWindowVisible(w);',
    // the wheel is already on the screen: it only comes to the pointer (a window cut to one pixel is not)
    '          RECT b; bool cutAway = GetWindowRgnBox(w, out b) > 0 && b.Right - b.Left < 20;',
    `          if (first && vis && !cutAway && !hid${W.STAY ? ' && !parking && !Unseen(w)' : ''}) { lock (gate) { veiled = false; } if (BARE) { Undress(w); } Place(w, p, BARE); return; }`,
    '          bool fresh = w != last || (vis && !shown);',
    '          if (fresh) { Alpha(w, 0); cut = 0; worn = null; }',
    '          bool frame = BARE && (fresh || Dressed(w));',
    '          if (frame) { Undress(w); }',
    '          if (fresh || frame) { Place(w, p, frame); }',
    '          last = w; shown = vis;',
    '          string s; bool rd; lock (gate) { s = shape; rd = ready; }',
    '          if (s != null && s != worn) { Apply(s); worn = s; if (cut == 0) { cut = Now(); } }',
    `          bool painted = worn != null && vis && Now() - cut >= ${PAINT} && (rd || Now() - cut >= ${READY_BY});`,
    `          bool over = Now() - t0 > ${GIVE_UP};`,
    '          if (painted || over) {',
    '            lock (gate) {',
    '              string end = shape != null ? shape : idle; if (end != null && end != worn) { Apply(end); }',
    ...(W.STAY ? ['              if (parking) { parking = false; if (id != press) { return; } hid = true; parked = painted; if (!painted) { Apply(NOTHING); } }', '              else {'] : []),
    '              Alpha(w, BARE ? solid : (byte)255); veiled = false; hid = false;',
    ...(W.STAY ? ['              }'] : []),
    '            }',
    ...(W.STAY ? ['            if (parked) { GiveBack(w); Waits(w); return; }', '            if (hid) { GiveBack(w); return; }'] : []),
    '            Console.Out.WriteLine((painted ? "SHOWN " : "SHOWN LATE ") + (Now() - t0)); Console.Out.Flush(); return;',
    '          }',
    `        } else if (Now() - t0 > ${GIVE_UP}) { lock (gate) { veiled = false; } return; }`,
    ...(W.STAY ? ['        if (first && parking) { Say("WARMING"); }'] : []), // it is being watched for: now it may be opened
    '        first = false;',
    `        Thread.Sleep(${LOOK});`,
    '      }',
    '    } finally { timeEndPeriod(1); }',
    '  }',
    `  static void Open(POINT p${W.STAY ? ', bool warm' : ''}) {`,
    `    int id; lock (gate) { id = ++press; ${W.STAY ? 'parking = warm; parked = false; ' : ''}veiled = true; ready = false; shape = null; idle = null; }`,
    '    Thread t = new Thread(delegate() { Veil(id, p); }); t.IsBackground = true; t.Start();',
    '  }',
    /* v1.28.2 (the owner's own recording in After Effects, 2026-12-27): when the wheel closed, its circle or the search box stayed
     black - for as long as After Effects was busy with what was picked. Cutting the window waits for After Effects; its alpha does
     not. So the page says "hide" first: the window is invisible at once, and is cut after that. What the page draws next (the
     answer) is cut first and shown when it is painted. */
    '  static void Hide() {',
    '    bool bare = BARE; if (!bare) { return; }',
    ...(W.LOOSE ? ['    loose = false;'] : []),
    `    lock (gate) { ++press; ${W.STAY ? 'parking = false; parked = false; ' : ''}veiled = true; hid = true; ready = false; shape = null; idle = null; IntPtr w = Quick(); if (w != IntPtr.Zero) { Alpha(w, 0); } }`,
    ...(W.STAY && W.KEYS ? ['    IntPtr g = Quick(); if (g != IntPtr.Zero) { GiveBack(g); }'] : []),
    '  }',
    /* v1.33 the wheel was opened from the Window menu and its own page started this helper: the window on the screen loses its frame where it stands.
       (The owner's pictures of Premiere: the wheel was cut to its shape, and an empty Windows frame stayed around it.) */
    /* v1.48 (the owner's picture of After Effects 2026): asked for by every shape too. A window opened from the menu, or dressed again by the program, never keeps its frame. */
    '  static void Adopt() {', '    bool bare = BARE; if (!bare) { return; }',
    '    lock (gate) { IntPtr w = Quick(); if (veiled || w == IntPtr.Zero || !IsWindowVisible(w)) { return; } Undress(w); SetWindowPos(w, IntPtr.Zero, 0, 0, 0, 0, 0x0001u | 0x0002u | 0x0004u | 0x0010u | 0x0020u); Alpha(w, solid); }', '  }',
    /* v1.48 opened from the Window menu: the page is cut before it is painted, and its empty ground was seen in the shape of the wheel (the owner's second picture). So it is
       invisible, without its frame, until the page says "ready" - or 0.7 s, if it has nothing more to say. */
    '  static void Dim(IntPtr w, string s) {',
    '    int id = ++press; veiled = true; hid = true; ready = false; shape = s; idle = null; Alpha(w, 0); Undress(w); SetWindowPos(w, IntPtr.Zero, 0, 0, 0, 0, 0x0001u | 0x0002u | 0x0004u | 0x0010u | 0x0020u);',
    '    Thread t = new Thread(delegate() { Thread.Sleep(700); bool still; lock (gate) { still = id == press && hid; } if (still) { Back(id); } }); t.IsBackground = true; t.Start();',
    '  }',
    '  static void Back(int id) {',
    '    string s; lock (gate) { if (id != press) { return; } s = shape; }',
    '    Apply(s);',
    `    Thread.Sleep(${PAINT});`,
    '    lock (gate) {',
    '      if (id != press) { return; }',
    '      IntPtr w = Quick(); if (w == IntPtr.Zero) { return; }',
    '      if (shape != s) { Apply(shape); }',
    '      Alpha(w, solid); veiled = false; hid = false;',
    '    }',
    '  }',
    '  static void Listen() {',
    '    string line;',
    '    while ((line = Console.In.ReadLine()) != null) {',
    '      line = line.Trim();',
    '      if (line == "ready") {',
    `        lock (gate) { ready = true; if (hid && shape != null) { int id = press; Thread b = new Thread(delegate() { ${W.STAY ? 'if (parking) { Parked(id); return; } ' : ''}Back(id); }); b.IsBackground = true; b.Start(); } }`,
    '      }',
    '      else if (line == "hide") { Hide(); }',
    // v1.48 asked for in the Window menu while it was still being made ready: it is no longer one that waits
    ...(W.STAY ? ['      else if (line == "show") { lock (gate) { ++press; parking = false; parked = false; veiled = true; hid = true; ready = false; shape = null; idle = null; } }'] : []),
    ...(W.LOOSE ? ['      else if (line == "loose") { Loose(true); }', '      else if (line == "firm") { Loose(false); }', '      else if (line == "mine") { mine = true; }'] : []),
    ...(W.SOFT ? ['      else if (line.StartsWith("rim ")) { Rim(line.Substring(4)); }'] : []),
    ...(W.ALONE ? ['      else if (line == "adopt") { Adopt(); }'] : []),
    ...(W.KEYS ? [SEND_CS] : []),
    '      else if (line.StartsWith("key ")) {',
    '        string[] k = line.Split(new char[] { \' \' }); uint km; uint kv;',
    '        if (k.Length == 3 && uint.TryParse(k[1], out km) && uint.TryParse(k[2], out kv) && km < 16 && kv < 256) { PostThreadMessage(home, 0x8001, new UIntPtr(km), new IntPtr(kv)); }',
    '      }',
    `      else if (line == "open") { ${W.STAY ? 'Front(""); ' : ''}POINT p; GetCursorPos(out p); Open(p${W.STAY ? ', false' : ''}); }`,
    ...(W.STAY ? ['      else if (line == "warm") { Warm(false); }', '      else if (line == "warm now") { Warm(true); }', '      else if (line == "park") { Park(); }'] : []),
    '      else if (line.StartsWith("alpha ")) {',
    '        int a; if (int.TryParse(line.Substring(6), out a) && a >= 153 && a <= 255) {',
    // a veiled window stays at 0 until its wheel is painted, and takes this number then
    '          lock (gate) { solid = (byte)a; if (BARE && !veiled) { IntPtr w = Quick(); if (w != IntPtr.Zero && IsWindowVisible(w)) { Alpha(w, solid); } } }',
    '        }',
    '      }',
    '      else if (line.StartsWith("shape ")) {',
    '        string s = line.Substring(6);',
    ...(W.SOFT ? ['        Rimmed(s);'] : []),
    '        lock (gate) {',
    '          if (!veiled) { IntPtr v = Quick(); if (BARE && v != IntPtr.Zero && IsWindowVisible(v) && Framed(v)) { Dim(v, s); } else { Apply(s); } }',
    // a page with nothing drawn yet is not a wheel: the window stays veiled
    '          else if (s == NOTHING && shape == null) { idle = s; if (hid) { Apply(s); } }',
    ...(W.STAY ? ['          else if (parked) { Apply(s); }'] : []),
    '          else { shape = s; }',
    '        }',
    '      }',
    '    }',
    // the panel is gone: a window that was hidden must not stay invisible for whoever opens it next
    '    if (hid) { Apply(NOTHING); IntPtr h = Quick(); if (h != IntPtr.Zero) { Alpha(h, solid); } }',
    '    Process.GetCurrentProcess().Kill();',
    '  }',
    '  [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id);',
    '  [DllImport("user32.dll")] static extern bool PeekMessage(out MSG m, IntPtr h, uint min, uint max, uint remove);',
    '  [DllImport("user32.dll")] static extern bool PostThreadMessage(uint thread, uint msg, UIntPtr w, IntPtr l);',
    '  [DllImport("user32.dll")] static extern UIntPtr SetTimer(IntPtr h, UIntPtr id, uint ms, IntPtr f);',
    '  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();',
    '  static uint home = 0; static int held = 0; static uint wantM = 0; static uint wantK = 0;',
    /* v1.28.2 a new shortcut is asked for while the old one still works, and the old one goes only when Windows gave the new one:
     a shortcut another program holds changes nothing (the recording: a refused one left the wheel with no shortcut at all). */
    '  static bool Take(uint m, uint k, bool say) {',
    '    int id = held == 1 ? 2 : 1;',
    '    if (held != 0 && m == wantM && k == wantK) { if (say) { Say("READY"); } return true; }',
    '    if (!RegisterHotKey(IntPtr.Zero, id, m | 0x4000, k)) { if (say) { Say("FAIL " + Marshal.GetLastWin32Error()); } return false; }',
    '    if (held != 0) { UnregisterHotKey(IntPtr.Zero, held); }',
    '    held = id; wantM = m; wantK = k; Say("READY"); return true;',
    '  }',
    `  static uint seenPid = 0; static bool seenRival = false;
  static bool Rival() {
    uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid); if (pid == seenPid) { return seenRival; }
    string n = ""; try { n = Process.GetProcessById((int)pid).ProcessName; } catch { }
    seenPid = pid; seenRival = ${W.ONLY ? `!(${isOne('n', W.PROCESSES)})` : isOne('n', W.RIVALS)}; return seenRival;
  }`,
    ...(W.KEYS || W.STAY ? BACK_CS : []),
    ...(W.KEYS ? KEYS_CS : []),
    ...(W.STAY ? STAY_CS : []),
    ...(SEATED ? SEAT_CS : []),
    ...(W.LOOSE ? LOOSE_CS : []),
    '  static void Say(string s) { Console.Out.WriteLine(s); Console.Out.Flush(); }',
    /* v1.31 .NET makes a method ready the first time it runs, about 15 ms: the first press of the day saw the window's own black for that long. Made ready here. */
    '  static void Prime() {',
    '    foreach (System.Reflection.MethodInfo m in typeof(MoeHotkey).GetMethods(System.Reflection.BindingFlags.Static | System.Reflection.BindingFlags.Public | System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.DeclaredOnly)) {',
    '      try { if ((m.Attributes & System.Reflection.MethodAttributes.PinvokeImpl) != 0) { Marshal.Prelink(m); } else { System.Runtime.CompilerServices.RuntimeHelpers.PrepareMethod(m.MethodHandle); } } catch { }',
    '    }',
    '  }',
    '  public static void Run(uint mods, uint vk) {',
    '    Prime();',
    '    MSG m; PeekMessage(out m, IntPtr.Zero, 0, 0, 0); home = GetCurrentThreadId();',
    '    Thread t = new Thread(Listen); t.IsBackground = true; t.Start();',
    ...(W.LOOSE ? ['    Thread u = new Thread(Watch); u.IsBackground = true; u.Start(); Thread g = new Thread(Guard); g.IsBackground = true; g.Start();'] : []),
    ...(W.SOFT ? ['    Thread v = new Thread(EdgeWindow); v.IsBackground = true; v.Start();'] : []),
    /* taken by another program (or by another MOE copy): said once, and tried again quietly until it is free */
    '    wantM = mods; wantK = vk; Take(mods, vk, true);',
    /* v1.30 After Effects and Premiere Pro may be open together, each with a MOE Quick on the same shortcut, and Windows gives it to one.
       So it is let go while the other program is in front, and asked for again as soon as it is not (looked at 4 times a second). */
    '    SetTimer(IntPtr.Zero, UIntPtr.Zero, 250, IntPtr.Zero);',
    '    while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) {',
    '      if (m.message == 0x0113) { if (Rival()) { if (held != 0) { UnregisterHotKey(IntPtr.Zero, held); held = 0; } } else if (held == 0) { Take(wantM, wantK, false); } }',
    '      else if (m.message == 0x8001) { uint nm = (uint)m.wParam.ToUInt64(), nk = (uint)m.lParam.ToInt64(); if (held == 0) { wantM = nm; wantK = nk; } Take(nm, nk, true); }',
    ...(W.LOOSE ? ['      else if (m.message == 0x8003) { Taking(m.wParam.ToUInt64() != 0); }', '      else if (m.message == 0x0312 && m.wParam.ToUInt64() >= 0x100) { if (loose) { Say("TYPED " + (m.wParam.ToUInt64() & 0xFF)); } }'] : []),
    '      else if (m.message == 0x0312) {',
    '        POINT cp; GetCursorPos(out cp); uint pid; GetWindowThreadProcessId(GetForegroundWindow(), out pid); string n = "";',
    '        try { n = Process.GetProcessById((int)pid).ProcessName; } catch { }',
    `        if (${isOne('n', W.PROCESSES)}) { ${W.KEYS || W.STAY ? 'Front(n); ' : ''}${W.STAY ? 'if (!Lift(cp)) { Open(cp, false); }' : 'Open(cp);'} }`,
    '        Console.Out.WriteLine("HOTKEY " + n); Console.Out.Flush();',
    '      }',
    '    }',
    '  }',
    '}',
    '"@',
    `[MoeHotkey]::Run(${Number(mods) >>> 0}, ${Number(vk) >>> 0})`
  ].join('\r\n');
}

/**
 * Start listening. spawn: child_process.spawn (injected for tests). onKey(): After Effects was in front.
 * tell(line): what MOE Quick's page says ("shape 1,2,3,4,5;…", "shape all", "alpha 219", "ready") or "open"; true = the helper took it.
 */
/** "send <mods> <vk>": Ctrl 2, Shift 4, Alt 1, and one key. */
const sendable = (s) => { const m = /^send ([0-7]) (\d{1,3})$/.exec(s); return !!m && Number(m[2]) > 7 && Number(m[2]) < 256; };
const OFF = { tell: () => false, key: () => false, stop() {} };
function start({ combo, spawn, onKey, onState, onSent, onShown, onWarm, onBlocks, onOutside, onTyped, bare, alpha, platform = process.platform }) {
  let c = COMBOS[combo], next = null;
  if (!c || platform !== 'win32') { if (onState) onState({ on: false, reason: platform !== 'win32' ? 'Windows only' : 'off' }); return OFF; }
  let child;
  try { child = require('./psRun').start(spawn, script(c.mods, c.vk, bare !== false, alpha)); } catch (e) { if (onState) onState({ on: false, reason: e.message }); return OFF; }
  let buf = '';
  // v1.0.2: RegisterHotKey fails -> the script prints FAIL and RETURNS, so PowerShell exits a moment later. The exit
  // handler used to replace that reason with the useless "stopped", which is exactly what the owner's machine showed
  // for the default Ctrl+Alt+Space (FAIL 1409 = the combo is already registered by another program). Once the helper
  // has said why it is not listening, nothing may overwrite it.
  let lifted = false; // STAY: the wheel is on the screen already
  let said = false, on = false, up = false; // up: compiled and reading
  child.stdout.on('data', (d) => {
    buf += String(d);
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (line === 'READY' || /^FAIL/.test(line)) up = true;
      if (next && up) { // the answer about another shortcut: refused = the one that worked still works
        const n = next; next = null;
        if (line === 'READY') c = n; else if (on) { if (onState) onState({ on: true, label: c.label, refused: n.label }); continue; } else c = n;
      }
      if (line === 'READY') { said = false; on = true; if (onState) onState({ on: true, label: c.label }); }
      else if (/^FAIL/.test(line)) { said = true; if (onState) onState({ on: false, reason: `${c.label} is taken by another program (${line})` }); }
      else if (/^(SENT|UNSENT)/.test(line)) { if (onSent) onSent(line === 'SENT' ? '' : line.slice(7) || 'front'); }
      else if (line === 'LIFTED') lifted = true;
      else if (line === 'BLOCKS') { if (onBlocks) onBlocks(); }
      else if (line === 'OUTSIDE') { if (onOutside) onOutside(); }
      else if (/^TYPED \d{1,3}$/.test(line)) { if (onTyped) onTyped(Number(line.slice(6))); }
      else if (line === 'WARMING') { if (onWarm) onWarm(); }
      else if (/^SHOWN/.test(line)) { if (onShown) onShown(line); }
      else if (/^HOTKEY/.test(line)) { const who = line.slice(7).trim(), l = lifted; lifted = false; if (AE_PROCESS.test(who)) onKey(l); }
    }
  });
  let wrong = ''; // v1.33 what PowerShell complained of: "stopped" alone told nobody anything
  if (child.stderr && child.stderr.on) child.stderr.on('data', (d) => { wrong = `${wrong}${d}`.slice(0, 2000); });
  child.on('error', (e) => { up = on = false; if (!said && onState) onState({ on: false, reason: `Windows did not start it (${e.code || e.message})`, stopped: true }); said = true; });
  child.on('exit', () => { up = on = false; if (said) return; const w = wrong.replace(/#< CLIXML[\s\S]*?<S S="Error">|_x000D__x000A_|<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160); if (onState) onState({ on: false, reason: `stopped${w ? `: ${w}` : ''}`, stopped: true }); });
  if (child.stdin && child.stdin.on) child.stdin.on('error', () => { up = false; });
  return {
    child,
    tell(line) {
      const s = String(line), m = /^shape (.+)$/.exec(s), a = /^alpha (\d{3})$/.exec(s), ok = m ? require('./shapeWin').check(m[1]) : a ? alphaOf(a[1]) : s === 'ready' || s === 'open' || s === 'hide' || (W.ALONE && s === 'adopt') || (W.STAY && (s === 'warm' || s === 'warm now' || s === 'park' || s === 'show')) || (W.LOOSE && (s === 'loose' || s === 'firm' || s === 'mine')) || (W.SOFT && !!require('./softEdge').check(s)) || (W.KEYS && sendable(s));
      if (!up || !ok || !child.stdin) return false;
      try { child.stdin.write(`${m ? `shape ${ok}` : s}\r\n`); return true; } catch (_) { return false; }
    },
    /** v1.28.2 another shortcut in the same helper: at once, and the old one stays until the new one is given. false = start a new helper. */
    key(id) {
      const n = COMBOS[id];
      if (!up || !n || next || !child.stdin) return false;
      try { child.stdin.write(`key ${n.mods} ${n.vk}\r\n`); next = n; return true; } catch (_) { return false; }
    },
    stop() { up = false; try { child.kill(); } catch (_) { /* gone */ } }
  };
}

module.exports = { start, script, sendable, alphaFor, COMBOS, AE_PROCESS };
