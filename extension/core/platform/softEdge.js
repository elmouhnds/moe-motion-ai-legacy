'use strict';
/**
 * The smooth edge of MOE Quick's window (v1.49, docs/features/QUICK_EDGE.md) - the owner, 2026-12-31: "smooth the wheel's edges on a 100 % screen".
 *
 * Windows cuts a window by whole pixels (shapeWin.js), and nothing inside After Effects' window can be half-transparent. So the window is cut one
 * pixel further in, and that last pixel is drawn by the helper itself: a window of its own right under the wheel, a picture whose every pixel has
 * its own alpha (UpdateLayeredWindow, documented Win32). It holds only what the wheel's window does not, so See-through looks the same on both.
 * It takes no click, no keyboard and no place in the taskbar, and it is never seen without the wheel.
 *
 * The page says the line on a 100 % screen only: "rim x,y,w,h,top,bottom,c0,c1,c2;..." - tenths of a pixel, the two corner radii, and the colour of the
 * edge from the lower left over the middle to the upper right. It belongs to the "shape" that comes next. An older helper does not know it, and cuts as before.
 */
const SHAPE = require('./shapeWin');
const MAX = 8;
const PART = /^-?\d{1,5},-?\d{1,5},\d{1,5},\d{1,5},\d{1,5},\d{1,5}(,[0-9a-f]{6}){3}$/;

/** "rim ..." when every part is numbers and colours that make sense, else ''. */
function check(text) {
  const t = String(text); if (t.indexOf('rim ') !== 0) return '';
  const p = t.slice(4).split(';'); if (!p.length || p.length > MAX || !p.every((x) => PART.test(x))) return '';
  return p.every((x) => { const [, , w, h, a, b] = x.split(',').map(Number); return w >= 20 && h >= 20 && w <= 20000 && h <= 20000 && a <= 10000 && b <= 10000; }) ? t : '';
}
/** '#rrggbb', 'rgb()' or 'rgba()' over the ground → 'rrggbb'. */
function solid(css, ground) {
  const hex = /^#?([0-9a-f]{6})$/i.exec(String(css).trim()); if (hex) return hex[1].toLowerCase();
  const n = (String(css).match(/[\d.]+/g) || []).map(Number); if (n.length < 3) return null;
  const g = ground ? [0, 2, 4].map((i) => parseInt(solid(ground).slice(i, i + 2), 16)) : [0, 0, 0], a = n.length > 3 ? n[3] : 1;
  return n.slice(0, 3).map((v, i) => Math.round(v * a + g[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
}
/** One drawn box (its real place, not rounded): like shapeWin.partOf, a square end reaches one radius into the box it touches. */
function partOf(b, top, bottom, colours) {
  const half = Math.min(b.width, b.height) / 2, t = Math.min(top, half), m = Math.min(bottom, half), up = !t && m ? m : 0, down = t && !m ? t : 0;
  return [b.left, b.top - up, b.width, b.height + up + down, t, m].map((v) => Math.round(v * 10)).concat(colours).join(',');
}
const line = (parts) => (parts && parts.length ? check(`rim ${parts.join(';')}`) : '');

const SOFT = [
  '  [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int W; public int H; }',
  '  [StructLayout(LayoutKind.Sequential, Pack = 1)] public struct BLEND { public byte Op; public byte Flags; public byte Alpha; public byte Format; }',
  '  [StructLayout(LayoutKind.Sequential)] public struct BMI { public int Size; public int W; public int H; public short Planes; public short Bits; public int Comp; public int Bytes; public int X; public int Y; public int Used; public int Important; public int Colour; }',
  '  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateWindowEx(uint ex, string cls, string name, uint style, int x, int y, int w, int h, IntPtr parent, IntPtr menu, IntPtr inst, IntPtr p);',
  '  [DllImport("user32.dll")] static extern bool UpdateLayeredWindow(IntPtr h, IntPtr dst, ref POINT at, ref SIZE size, IntPtr src, ref POINT from, uint key, ref BLEND b, uint flags);',
  '  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);',
  '  [DllImport("gdi32.dll")] static extern IntPtr CreateCompatibleDC(IntPtr dc);',
  '  [DllImport("gdi32.dll")] static extern IntPtr SelectObject(IntPtr dc, IntPtr o);',
  '  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr dc);',
  '  [DllImport("gdi32.dll")] static extern IntPtr CreateDIBSection(IntPtr dc, ref BMI b, uint use, out IntPtr bits, IntPtr sec, uint off);',
  '  [DllImport("gdi32.dll")] static extern IntPtr ExtCreateRegion(IntPtr x, uint n, byte[] data);',
  '  static readonly object rl = new object();',
  '  static readonly System.Collections.Generic.Dictionary<string, string> rims = new System.Collections.Generic.Dictionary<string, string>();',
  '  static string nextRim = null; static string wornRim = null; static IntPtr edge = IntPtr.Zero; static IntPtr edgeDc = IntPtr.Zero; static int edgeW = 0; static int edgeH = 0; static byte lit = 0; static bool edgeOn = false;',
  '  static void Rim(string s) { lock (rl) { nextRim = s; } }',
  /* the outline and its edge are said one after the other: they belong together */
  '  static void Rimmed(string shape) { lock (rl) { if (rims.Count > 40) { rims.Clear(); } if (nextRim != null) { rims[shape] = nextRim; } else { rims.Remove(shape); } nextRim = null; } }',
  /* How far a pixel's middle is from the edge of all parts together (inside is less than 0), and the colour of the nearest part's edge there. */
  '  public static void Field(string rim, int W, int H, float[] far, int[] colour) {',
  '    for (int i = 0; i < far.Length; i++) { far[i] = 99f; }',
  '    foreach (string part in rim.Split(new char[] { \';\' })) {',
  '      string[] f = part.Split(new char[] { \',\' }); if (f.Length != 9) { continue; }',
  '      float[] n = new float[6]; int[] c = new int[3]; bool ok = true;',
  '      for (int i = 0; i < 6; i++) { int v = 0; ok = ok && int.TryParse(f[i], out v); if (!ok) { break; } n[i] = v / 10f; }',
  '      for (int i = 0; ok && i < 3; i++) { ok = int.TryParse(f[6 + i], System.Globalization.NumberStyles.HexNumber, System.Globalization.CultureInfo.InvariantCulture, out c[i]); }',
  '      if (!ok) { continue; }',
  '      float hw = n[2] / 2, hh = n[3] / 2, cx = n[0] + hw, cy = n[1] + hh;',
  '      int x0 = Math.Max(0, (int)n[0] - 2), x1 = Math.Min(W - 1, (int)(n[0] + n[2]) + 2), y0 = Math.Max(0, (int)n[1] - 2), y1 = Math.Min(H - 1, (int)(n[1] + n[3]) + 2);',
  '      for (int y = y0; y <= y1; y++) {',
  '        float py = y + 0.5f - cy, r = py < 0 ? n[4] : n[5], qy = Math.Abs(py) - hh + r;',
  '        for (int x = x0; x <= x1; x++) {',
  '          float px = x + 0.5f - cx, qx = Math.Abs(px) - hw + r;',
  '          float d = qx > 0 && qy > 0 ? (float)Math.Sqrt(qx * qx + qy * qy) - r : Math.Max(qx, qy) - r;',
  '          int i = y * W + x; if (d >= far[i]) { continue; } far[i] = d; if (d <= -1f || d >= 0.5f) { continue; }',
  '          float t = 0.5f + (px / hw - py / hh) / 2.83f; t = t < 0 ? 0 : t > 1 ? 1 : t;', // lower left 0, upper right 1
  '          int a = t < 0.5f ? c[0] : c[1], b = t < 0.5f ? c[1] : c[2]; float k = t < 0.5f ? t * 2 : t * 2 - 1; int o = 0;',
  '          for (int s = 16; s >= 0; s -= 8) { int va = (a >> s) & 255, vb = (b >> s) & 255; o |= (int)(va + (vb - va) * k + 0.5f) << s; }',
  '          colour[i] = o;',
  '        }',
  '      }',
  '    }',
  '  }',
  /* The edge's picture: premultiplied, and nothing where the wheel's own window is. */
  '  public static int[] Pixels(float[] far, int[] colour) {',
  '    int[] o = new int[far.Length];',
  '    for (int i = 0; i < o.Length; i++) {',
  '      if (far[i] <= -1f || far[i] >= 0.5f) { continue; }',
  '      int a = far[i] <= -0.5f ? 255 : (int)((0.5f - far[i]) * 255 + 0.5f), c = colour[i];',
  '      o[i] = (a << 24) | ((((c >> 16) & 255) * a / 255) << 16) | ((((c >> 8) & 255) * a / 255) << 8) | ((c & 255) * a / 255);',
  '    }',
  '    return o;',
  '  }',
  '  public static byte[] Inside(float[] far, int W, int H, int ox, int oy) {',
  '    System.Collections.Generic.List<int> r = new System.Collections.Generic.List<int>();',
  '    for (int y = 0; y < H; y++) { int from = -1; for (int x = 0; x <= W; x++) { bool on = x < W && far[y * W + x] <= -1f; if (on && from < 0) { from = x; } else if (!on && from >= 0) { r.Add(ox + from); r.Add(oy + y); r.Add(ox + x); r.Add(oy + y + 1); from = -1; } } }',
  '    if (r.Count == 0) { return null; }',
  '    int[] all = new int[8 + r.Count]; all[0] = 32; all[1] = 1; all[2] = r.Count / 4; all[3] = r.Count * 4; all[4] = ox; all[5] = oy; all[6] = ox + W; all[7] = oy + H; r.CopyTo(all, 8);',
  '    byte[] b = new byte[all.Length * 4]; Buffer.BlockCopy(all, 0, b, 0, b.Length); return b;',
  '  }',
  '  static IntPtr Sharp() { try { return SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { return IntPtr.Zero; } }',
  '  static void Blunt(IntPtr old) { if (old != IntPtr.Zero) { SetThreadDpiAwarenessContext(old); } }',
  /* The window's outline: with a smooth edge when the page said one for it, else as always. */
  '  public static string Apply(string spec) {',
  '    lock (rl) {',
  '      string rim = null; IntPtr w = spec == null ? IntPtr.Zero : Quick();',
  '      if (w == IntPtr.Zero || !rims.TryGetValue(spec, out rim) || edge == IntPtr.Zero) { wornRim = null; string s = spec == null ? "empty" : Cut(spec); Edge(w); return s; }',
  '      RECT wr; if (!GetWindowRect(w, out wr)) { return "no rect"; } POINT o = new POINT(); ClientToScreen(w, ref o); int ox = o.X - wr.Left, oy = o.Y - wr.Top;',
  '      int W = wr.Right - wr.Left - ox, H = wr.Bottom - wr.Top - oy; if (W < 20 || H < 20 || W > 1200 || H > 1200) { wornRim = null; string s = Cut(spec); Edge(w); return s; }',
  '      float[] far = new float[W * H]; int[] col = new int[W * H]; Field(rim, W, H, far, col); byte[] data = Inside(far, W, H, ox, oy);',
  '      IntPtr rgn = data == null ? IntPtr.Zero : ExtCreateRegion(IntPtr.Zero, (uint)data.Length, data);',
  '      if (rgn == IntPtr.Zero || !Paint(Pixels(far, col), W, H)) { if (rgn != IntPtr.Zero) { DeleteObject(rgn); } wornRim = null; string s = Cut(spec); Edge(w); return s; }',
  '      SetWindowRgn(w, rgn, true); wornRim = rim; edgeOx = ox; edgeOy = oy; Edge(w); return "shaped soft";',
  '    }',
  '  }',
  '  static int edgeOx = 0; static int edgeOy = 0; static IntPtr edgeBmp = IntPtr.Zero;',
  '  static bool Paint(int[] px, int W, int H) {',
  '    BMI b = new BMI(); b.Size = 40; b.W = W; b.H = -H; b.Planes = 1; b.Bits = 32; IntPtr bits; IntPtr bmp = CreateDIBSection(IntPtr.Zero, ref b, 0, out bits, IntPtr.Zero, 0); if (bmp == IntPtr.Zero) { return false; }',
  '    Marshal.Copy(px, 0, bits, px.Length); if (edgeDc == IntPtr.Zero) { edgeDc = CreateCompatibleDC(IntPtr.Zero); }',
  '    SelectObject(edgeDc, bmp); if (edgeBmp != IntPtr.Zero) { DeleteObject(edgeBmp); } edgeBmp = bmp; edgeW = W; edgeH = H; return true;',
  '  }',
  /* Beside the wheel, as solid as it, right under it; or gone. Called after everything that moves, cuts, shows or hides the wheel. */
  '  static void Edge(IntPtr w) {',
  '    lock (rl) {',
  '      if (edge == IntPtr.Zero) { return; }',
  '      bool on = lit != 0 && wornRim != null && w != IntPtr.Zero && IsWindowVisible(w); if (!on && !edgeOn) { return; }',
  '      IntPtr old = Sharp();',
  '      try {',
  '        POINT at = new POINT(), from = new POINT(); SIZE z = new SIZE(); BLEND b = new BLEND(); b.Alpha = on ? lit : (byte)0; b.Format = 1; z.W = edgeW; z.H = edgeH;',
  '        RECT r; if (on && GetWindowRect(w, out r)) { at.X = r.Left + edgeOx; at.Y = r.Top + edgeOy; } else { at.X = -32000; at.Y = -32000; }',
  '        UpdateLayeredWindow(edge, IntPtr.Zero, ref at, ref z, edgeDc, ref from, 0, ref b, 2); edgeOn = on;',
  // right under the wheel, never in front and never active (0x0010); nobody waits for it (0x4000)
  '        SetWindowPos(edge, on ? w : IntPtr.Zero, 0, 0, 0, 0, 0x0001u | 0x0002u | 0x0010u | 0x4000u | (on ? 0x0040u : 0x0080u | 0x0004u));',
  '      } finally { Blunt(old); }',
  '    }',
  '  }',
  /* Its own thread, as a window needs one that listens. WS_POPUP, not visible (a window that is made visible takes the keyboard); WS_EX_LAYERED, TRANSPARENT, TOOLWINDOW, NOACTIVATE. The timer: a wheel the program itself took away. */
  '  static void EdgeWindow() {',
  '    Sharp(); IntPtr h = CreateWindowEx(0x080800A0u, "Static", "", 0x80000000u, -32000, -32000, 1, 1, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero); if (h == IntPtr.Zero) { return; }',
  '    lock (rl) { edge = h; } SetTimer(h, new UIntPtr(1), 120, IntPtr.Zero);',
  '    MSG m; while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { if (m.message == 0x0113) { bool look; lock (rl) { look = edgeOn; } if (look) { IntPtr w = Quick(); if (w == IntPtr.Zero || !IsWindowVisible(w)) { Edge(IntPtr.Zero); } } } else { DispatchMessage(ref m); } }',
  '  }',
  '  [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref MSG m);'
];
/** shapeWin's part with its Apply as the plain way (Cut), and this one's above it. */
const CS = SHAPE.CORE.map((l) => l.replace('public static string Apply(', 'static string Cut(')).concat(SOFT);

module.exports = { CS, check, solid, partOf, line, MAX };
