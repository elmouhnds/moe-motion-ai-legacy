// a stand-in for Premiere: a main window, and the wheel's window the way CEP makes it (framed, black, owned). stdin: open | hide | press | tap <vk> | quit ; stdout: what happened
using System; using System.Runtime.InteropServices; using System.Threading; using System.Diagnostics;
public static class Host {
  delegate IntPtr WndProc(IntPtr h, uint m, IntPtr w, IntPtr l);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct WNDCLASS { public uint style; public WndProc proc; public int a; public int b; public IntPtr inst; public IntPtr icon; public IntPtr cur; public IntPtr bg; public string menu; public string name; }
  [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr h; public uint m; public IntPtr w; public IntPtr l; public uint t; public int x; public int y; }
  [StructLayout(LayoutKind.Sequential)] struct RECT { public int L; public int T; public int R; public int B; }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern ushort RegisterClassW(ref WNDCLASS c);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateWindowExW(uint ex, string c, string t, uint s, int x, int y, int w, int h, IntPtr p, IntPtr m, IntPtr i, IntPtr z);
  [DllImport("user32.dll")] static extern IntPtr DefWindowProcW(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] static extern int GetMessageW(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] static extern bool TranslateMessage(ref MSG m); [DllImport("user32.dll")] static extern IntPtr DispatchMessageW(ref MSG m);
  [DllImport("user32.dll")] static extern bool PostMessageW(IntPtr h, uint m, IntPtr w, IntPtr l); [DllImport("user32.dll")] static extern IntPtr SetFocus(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetLayeredWindowAttributes(IntPtr h, out uint k, out byte a, out uint f); [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r); [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int n, IntPtr v); [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int n);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow(); [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  static bool popup = false; static bool deaf = false; [DllImport("user32.dll")] static extern bool RegisterHotKey(IntPtr h, int id, uint m, uint k); [DllImport("user32.dll")] static extern bool UnregisterHotKey(IntPtr h, int id); [DllImport("user32.dll")] static extern IntPtr SetParent(IntPtr c, IntPtr p);
  static bool altq = false; [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, uint d, UIntPtr e); [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint c);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, UIntPtr e); [DllImport("user32.dll")] static extern int GetWindowRgnBox(IntPtr h, out RECT r);
  [StructLayout(LayoutKind.Sequential)] struct PT { public int X; public int Y; } [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(PT p); [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  static IntPtr main, wheel, child, line; static WndProc keep; static object g = new object();
  static double Ms() { return Stopwatch.GetTimestamp() * 1000.0 / Stopwatch.Frequency; }
  static void Say(string s) { lock (g) { Console.Out.WriteLine(s); Console.Out.Flush(); } }
  static IntPtr Proc(IntPtr h, uint m, IntPtr w, IntPtr l) {
    if (m == 0x100 || m == 0x104) { Say("KEY " + (h == line || (h == main && !altq) ? "main" : h == main ? "frame" : h == child ? "wheel" : "other") + " " + w.ToInt64()); }
    if (m == 0x07) { Say("FOCUS " + (h == main || h == line ? "main" : h == child ? "wheel" : "frame")); if (h == wheel && child != IntPtr.Zero && Frame) { SetFocus(child); } return IntPtr.Zero; }
    if (deaf && m == 0x07 && h == child) { SetFocus(main); return IntPtr.Zero; }
    if (m == 0x201 || m == 0x204) { Say("CLICK " + (h == wheel || h == child ? "wheel" : "main")); }
    if (m == 0x8012) { Thread.Sleep(5000); return IntPtr.Zero; }
    if (m == 0x8011) { SetForegroundWindow(main); SetFocus(altq ? line : main); return IntPtr.Zero; }
    if (m == 0x8010) { ShowWindow(wheel, w.ToInt32()); if (w.ToInt32() == 5) { SetForegroundWindow(wheel); SetFocus(child); } return IntPtr.Zero; }
    return DefWindowProcW(h, m, w, l);
  }
  static bool Frame = false; static double t0 = 0; static int alphaWas = -9;
  // a frame's own eye, every half millisecond: when the wheel can be seen, and whether it was ever seen before it was cut
  static void Watch() { while (true) {
      uint k, f; byte a = 255; bool vis = IsWindowVisible(wheel); bool lay = (GetWindowLongPtr(wheel, -20).ToInt64() & 0x80000) != 0; if (lay) { if (!GetLayeredWindowAttributes(wheel, out k, out a, out f)) { a = 255; } }
      int now = vis ? a : -1; if (now != alphaWas) { alphaWas = now; RECT r, b; GetWindowRect(wheel, out r); int rg = GetWindowRgnBox(wheel, out b);
        Say("EYE " + now + " " + (Ms() - t0).ToString("0.0") + " at " + r.L + "," + r.T + " cut " + (rg > 0 ? (b.R - b.L) + "x" + (b.B - b.T) : "none")); }
      Thread.Sleep(0); if (Thread.Yield()) { } Thread.SpinWait(2000); } }
  public static void Main() {
    keep = Proc; WNDCLASS c = new WNDCLASS(); c.proc = keep; c.name = "FakeHost"; c.bg = new IntPtr(1); RegisterClassW(ref c); c.name = "Chrome_WidgetWin_0"; RegisterClassW(ref c); // the page's own window, as CEP names it
    main = CreateWindowExW(0, "FakeHost", "Premiere stand-in", 0x10CF0000, 0, 0, 1600, 900, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    wheel = CreateWindowExW(0x100, "FakeHost", "MOE Quick for Premiere", 0x80CC0000, 200, 200, 346, 383, main, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    child = CreateWindowExW(0, "Chrome_WidgetWin_0", "", 0x50000000, 0, 0, 330, 344, wheel, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    // a page that was made as a window of its own and then put into the wheel's: Windows draws and cuts it with it, and IsChild says no
    if (popup) { child = CreateWindowExW(0, "Chrome_WidgetWin_0", "", 0x90000000, 0, 0, 330, 344, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero); SetParent(child, wheel); }
    // Premiere: its shortcuts are the timeline's, a panel inside the main window, and coming back to the front leaves the keyboard on the frame
    line = CreateWindowExW(0, "FakeHost", "", 0x50000000, 0, 0, 1600, 860, main, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    SetForegroundWindow(main); SetFocus(altq ? line : main);
    new Thread(Watch) { IsBackground = true, Priority = ThreadPriority.BelowNormal }.Start();
    new Thread(delegate () { string l; while ((l = Console.In.ReadLine()) != null) { l = l.Trim(); string[] f = l.Split(' ');
      if (l == "hang") { PostMessageW(main, 0x8012, IntPtr.Zero, IntPtr.Zero); }
      else if (l == "free") { bool ok = RegisterHotKey(IntPtr.Zero, 7, 0, 66); if (ok) { UnregisterHotKey(IntPtr.Zero, 7); } Say("FREE " + (ok ? "yes" : "no")); }
      else if (l == "open") { PostMessageW(main, 0x8010, new IntPtr(5), IntPtr.Zero); } else if (l == "hide") { PostMessageW(main, 0x8010, new IntPtr(0), IntPtr.Zero); }
      else if (l == "dress") { SetWindowLongPtr(wheel, -16, new IntPtr(GetWindowLongPtr(wheel, -16).ToInt64() | 0xCC0000)); }
      else if (l == "state") { RECT b; int g2 = GetWindowRgnBox(wheel, out b); Say("STATE frame=" + ((GetWindowLongPtr(wheel, -16).ToInt64() & 0xC00000) != 0 ? "yes" : "no") + " cut=" + (g2 > 0 ? (b.R - b.L) + "x" + (b.B - b.T) : "none")); }
      else if (l == "front") { PostMessageW(main, 0x8011, IntPtr.Zero, IntPtr.Zero); } // Wine's own desktop may come to the front after the start
      else if (f[0] == "press") { SetCursorPos(int.Parse(f[1]), int.Parse(f[2])); Thread.Sleep(40); t0 = Ms(); if (altq) { keybd_event(0x12, 0x38, 0, UIntPtr.Zero); keybd_event(0x51, 0x10, 0, UIntPtr.Zero); keybd_event(0x51, 0x10, 2, UIntPtr.Zero); keybd_event(0x12, 0x38, 2, UIntPtr.Zero); continue; } keybd_event(0x11, 0x1d, 0, UIntPtr.Zero); keybd_event(0x10, 0x2a, 0, UIntPtr.Zero); keybd_event(0x20, 0x39, 0, UIntPtr.Zero); keybd_event(0x20, 0x39, 2, UIntPtr.Zero); keybd_event(0x10, 0x2a, 2, UIntPtr.Zero); keybd_event(0x11, 0x1d, 2, UIntPtr.Zero); }
      else if (f[0] == "click") { SetCursorPos(int.Parse(f[1]), int.Parse(f[2])); Thread.Sleep(20); t0 = Ms(); mouse_event(2, 0, 0, 0, UIntPtr.Zero); Thread.Sleep(70); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
      else if (f[0] == "right") { SetCursorPos(int.Parse(f[1]), int.Parse(f[2])); Thread.Sleep(20); t0 = Ms(); mouse_event(8, 0, 0, 0, UIntPtr.Zero); Thread.Sleep(70); mouse_event(16, 0, 0, 0, UIntPtr.Zero); }
      else if (l == "edge") { IntPtr e = GetWindow(wheel, 2); RECT q, z; GetWindowRect(e, out q); GetWindowRect(wheel, out z); long x = GetWindowLongPtr(e, -20).ToInt64(); Say("EDGE under=" + ((x & 0x80800A0L) == 0x80800A0L ? "yes" : "no") + " size=" + (q.R - q.L) + "x" + (q.B - q.T) + " off=" + (q.L - z.L) + "," + (q.T - z.T)); }
      else if (f[0] == "tap") { byte v = byte.Parse(f[1]); keybd_event(v, 0, 0, UIntPtr.Zero); keybd_event(v, 0, 2, UIntPtr.Zero); }
      else if (f[0] == "who") { IntPtr w = GetForegroundWindow(); PT p; p.X = int.Parse(f[1]); p.Y = int.Parse(f[2]); IntPtr u = GetAncestor(WindowFromPoint(p), 2); Say("WHO front=" + (w == main ? "main" : w == wheel ? "wheel" : "other") + " click=" + (u == main ? "main" : u == wheel ? "wheel" : "other")); }
      } Process.GetCurrentProcess().Kill(); }) { IsBackground = true }.Start();
    Say("HOST"); MSG m; while (GetMessageW(out m, IntPtr.Zero, 0, 0) > 0) { TranslateMessage(ref m); DispatchMessageW(ref m); }
  }
}
