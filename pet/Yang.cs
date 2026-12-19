// C# 5, .NET Framework 4.x. All frames are embedded in the executable.
using System;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Compression;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

namespace YangDesktop
{
    static class Program
    {
        [STAThread]
        static int Main(string[] args)
        {
            bool test = args.Length == 1 && args[0] == "--self-test";
            try
            {
                if (test)
                {
                    Geometry.Test();
                    using (var pack = new Pack()) pack.Test();
                    return 0;
                }
                bool first;
                using (var instance = new System.Threading.Mutex(false,
                    @"Local\YangDragonRig.Desktop.9C9E7629-73D0-4D6C-B194-57AFB35E6908", out first))
                {
                    if (!first) return 0;
                    Native.EnableDpi();
                    Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
                    Application.EnableVisualStyles();
                    Application.SetCompatibleTextRenderingDefault(false);
                    using (var pack = new Pack())
                    using (var pet = new Pet(pack))
                        Application.Run(pet);
                }
                return 0;
            }
            catch (Exception ex)
            {
                if (test) Console.Error.WriteLine(ex.ToString());
                else MessageBox.Show("小泱无法运行。\n" + ex.Message, "小泱",
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }
    }

    sealed class Clip
    {
        public readonly int Duration;
        public readonly long[] Offsets;
        public readonly int[] Lengths;
        public Clip(int n, int ms)
        {
            Duration = ms;
            Offsets = new long[n];
            Lengths = new int[n];
        }

        public int Frame(long time) { return (int)(time % Duration * Lengths.Length / Duration); }
    }

    // Index the embedded pack once and reuse the pixel and decode buffers.
    sealed class Pack : IDisposable
    {
        public readonly int Side;
        public readonly byte[] Pixels;
        public readonly Dictionary<string, Clip> Clips = new Dictionary<string, Clip>();
        readonly Stream input;
        readonly byte[] packed;
        readonly byte[] colors, indices;

        public Pack()
        {
            input = typeof(Pack).Assembly.GetManifestResourceStream("Yang.pak");
            if (input == null || !input.CanSeek) throw new InvalidDataException("缺少内置动作包。");
            var read = new BinaryReader(input);
            uint magic = read.ReadUInt32();
            if (magic != 0x31474E59 && magic != 0x32474E59) throw new InvalidDataException("动作包格式不正确。");
            Side = read.ReadInt32();
            int count = read.ReadInt32(), max = 0;
            if (Side < 16 || Side > 2048 || count < 1 || count > 64) throw new InvalidDataException();
            Pixels = new byte[4 * Side * Side];
            if (magic == 0x32474E59)
            {
                colors = read.ReadBytes(768);
                if (colors.Length != 768) throw new EndOfStreamException();
                indices = new byte[2 * Side * Side];
            }
            for (int i = 0; i < count; ++i)
            {
                string key = Encoding.ASCII.GetString(read.ReadBytes(read.ReadByte()));
                int n = read.ReadInt32(), ms = read.ReadInt32();
                if (n < 1 || n > 4096 || ms < 1 || ms > 600000) throw new InvalidDataException();
                var clip = new Clip(n, ms);
                for (int j = 0; j < n; ++j)
                {
                    int len = read.ReadInt32();
                    if (len <= 0 || len > Pixels.Length + 65536 || len > input.Length - input.Position)
                        throw new InvalidDataException();
                    clip.Lengths[j] = len;
                    clip.Offsets[j] = input.Position;
                    input.Position += len;
                    max = Math.Max(max, len);
                }
                Clips.Add(key, clip);
            }
            if (input.Position != input.Length) throw new InvalidDataException();
            packed = new byte[max];
            foreach (string key in new[] {"idle","hello","wink","think","laugh","sleep","napIn","nap","napOut","walk"})
                if (!Clips.ContainsKey(key)) throw new InvalidDataException("动作缺失 " + key);
        }

        static void ReadAll(Stream src, byte[] output, int length)
        {
            for (int p = 0; p < length;)
            {
                int got = src.Read(output, p, length - p);
                if (got == 0) throw new EndOfStreamException();
                p += got;
            }
        }

        public void Decode(Clip clip, int i)
        {
            int len = clip.Lengths[i];
            input.Position = clip.Offsets[i];
            ReadAll(input, packed, len);
            using (var buf = new MemoryStream(packed, 0, len, false))
            using (var def = new DeflateStream(buf, CompressionMode.Decompress))
            {
                byte[] raw = indices ?? Pixels;
                ReadAll(def, raw, raw.Length);
                if (def.ReadByte() != -1) throw new InvalidDataException();
            }
            if (indices == null) return;
            int n = Side * Side;
            for (int j = 0, p = 0; j < n; ++j, p += 4)
            {
                byte a = indices[j + n];
                int c = indices[j] * 3;
                Pixels[p] = (byte)((colors[c+2] * a + 127) / 255);
                Pixels[p+1] = (byte)((colors[c+1] * a + 127) / 255);
                Pixels[p+2] = (byte)((colors[c] * a + 127) / 255);
                Pixels[p+3] = a;
            }
        }

        public void Test()
        {
            int frames = 0;
            foreach (var pair in Clips)
            {
                Clip c = pair.Value;
                if (c.Frame(0) != 0 || c.Frame(c.Duration) != 0) throw new InvalidDataException();
                for (int i = 0; i < c.Lengths.Length; ++i)
                {
                    Decode(c, i);
                    bool solid = false, clear = false;
                    for (int p = 0; p < Pixels.Length; p += 4)
                    {
                        byte a = Pixels[p+3];
                        solid |= a > 200;
                        clear |= a == 0;
                        if (Pixels[p] > a || Pixels[p+1] > a || Pixels[p+2] > a)
                            throw new InvalidDataException(pair.Key + " invalid premultiplied pixel");
                    }
                    if (!solid || !clear) throw new InvalidDataException(pair.Key + " invalid alpha");
                    ++frames;
                }
            }
            Console.WriteLine("{0} clips, {1} frames, {2} px", Clips.Count, frames, Side);
        }
        public void Dispose() { input.Dispose(); }
    }

    static class Geometry
    {
        public static Point Clamp(Point point, int side, Rectangle area)
        {
            return new Point(Math.Max(area.Left, Math.Min(area.Right - side, point.X)),
                             Math.Max(area.Top, Math.Min(area.Bottom - side, point.Y)));
        }
        public static int Distance(int side) { return (int)Math.Round(side * .15); }
        public static double Progress(double ms)
        {
            double t = Math.Min(1, Math.Max(0, (ms - 1710) / 1240));
            return t * t * (3 - 2 * t);
        }
        public static int Direction(int x, int side, Rectangle area)
        {
            int right = area.Right - side - x, left = x - area.Left;
            return right >= Distance(side) || right >= left ? 1 : -1;
        }
        public static void Test()
        {
            var area = new Rectangle(-1920, -100, 1920, 1000);
            if (Clamp(new Point(-30, 1000), 200, area) != new Point(-200, 700)
                || Direction(-200, 200, area) != -1 || Direction(-1910, 200, area) != 1
                || Distance(200) != 30 || Progress(1710) != 0 || Progress(2330) != .5 || Progress(2950) != 1)
                throw new InvalidOperationException("Geometry test failed");
        }
    }

    static class Native
    {
        [StructLayout(LayoutKind.Sequential)]
        public struct Header
        {
            public uint Size;
            public int Width, Height;
            public ushort Planes, Bits;
            public uint Compression, ImageSize;
            public int Xppm, Yppm;
            public uint Colors, Important;
        }

        [StructLayout(LayoutKind.Sequential, Pack = 1)]
        public struct Blend { public byte Op, Flags, Alpha, Format; }
        [DllImport("gdi32.dll")] public static extern IntPtr CreateCompatibleDC(IntPtr dc);
        [DllImport("gdi32.dll")] public static extern bool DeleteDC(IntPtr dc);
        [DllImport("gdi32.dll")] public static extern bool DeleteObject(IntPtr obj);
        [DllImport("gdi32.dll")] public static extern IntPtr SelectObject(IntPtr dc, IntPtr obj);
        [DllImport("gdi32.dll", SetLastError = true)]
        public static extern IntPtr CreateDIBSection(IntPtr dc, ref Header header, uint usage,
            out IntPtr pixels, IntPtr section, uint offset);
        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool UpdateLayeredWindow(IntPtr wnd, IntPtr target, ref Point top,
            ref Size size, IntPtr source, ref Point offset, uint key, ref Blend blend, uint flags);
        [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr context);
        [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
        [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(Point point, uint flags);
        [DllImport("shcore.dll")] static extern int GetDpiForMonitor(IntPtr monitor, int type,
            out uint x, out uint y);

        public static void EnableDpi()
        {
            try { if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return; }
            catch (EntryPointNotFoundException) { }
            SetProcessDPIAware();
        }

        public static int Dpi(Point p)
        {
            try
            {
                uint x, y;
                if (GetDpiForMonitor(MonitorFromPoint(p, 2), 0, out x, out y) == 0 && x > 0) return (int)x;
            }
            catch (DllNotFoundException) { }
            catch (EntryPointNotFoundException) { }
            using (Graphics g = Graphics.FromHwnd(IntPtr.Zero)) return (int)g.DpiX;
        }
    }

    // One top-down premultiplied DIB for the entire animation. A layered window
    // gives alpha-zero pixels native hit-test transparency, including the corners.
    sealed class Surface : IDisposable
    {
        readonly int edge;
        IntPtr dc, dib, original;
        Bitmap canvas;
        Graphics g;
        public Surface(int size)
        {
            edge = size;
            var info = new Native.Header { Size = 40, Width = size, Height = -size, Planes = 1, Bits = 32 };
            IntPtr bits;
            try
            {
                dc = Native.CreateCompatibleDC(IntPtr.Zero);
                if (dc == IntPtr.Zero) throw new Win32Exception();
                dib = Native.CreateDIBSection(dc, ref info, 0, out bits, IntPtr.Zero, 0);
                if (dib == IntPtr.Zero) throw new Win32Exception();
                original = Native.SelectObject(dc, dib);
                if (original == IntPtr.Zero) throw new Win32Exception();
                canvas = new Bitmap(edge, edge, edge * 4, PixelFormat.Format32bppPArgb, bits);
                g = Graphics.FromImage(canvas);
                g.CompositingMode = CompositingMode.SourceCopy;
                g.InterpolationMode = InterpolationMode.HighQualityBilinear;
                g.PixelOffsetMode = PixelOffsetMode.Half;
            }
            catch { Dispose(); throw; }
        }

        public void Draw(Bitmap source, bool mirror)
        {
            g.ResetTransform();
            if (mirror)
            {
                g.TranslateTransform(edge, 0);
                g.ScaleTransform(-1, 1);
            }
            g.DrawImage(source, new Rectangle(0, 0, edge, edge), 0, 0, source.Width, source.Height, GraphicsUnit.Pixel);
            g.Flush(FlushIntention.Sync);
        }

        public void Present(IntPtr handle, Point origin)
        {
            var zero = Point.Empty;
            var size = new Size(edge, edge);
            var blend = new Native.Blend { Alpha = 255, Format = 1 };
            if (!Native.UpdateLayeredWindow(handle, IntPtr.Zero, ref origin, ref size, dc, ref zero, 0, ref blend, 2))
                throw new Win32Exception();
        }
        public void Dispose()
        {
            if (g != null) { g.Dispose(); g = null; }
            if (canvas != null) { canvas.Dispose(); canvas = null; }
            if (dc != IntPtr.Zero && original != IntPtr.Zero) Native.SelectObject(dc, original);
            if (dib != IntPtr.Zero) { Native.DeleteObject(dib); dib = IntPtr.Zero; }
            if (dc != IntPtr.Zero) { Native.DeleteDC(dc); dc = IntPtr.Zero; }
        }
    }

    sealed class Pet : Form
    {
        readonly Pack pack;
        readonly Stopwatch clock = Stopwatch.StartNew();
        readonly Timer timer = new Timer();
        readonly Random rng = new Random();
        readonly ContextMenuStrip menu = new ContextMenuStrip();
        readonly int[] logicalSizes = {176, 256, 336};
        readonly string[] gestures = {"wink","think","laugh","sleep"};
        readonly ToolStripMenuItem[] sizes = new ToolStripMenuItem[3];
        ToolStripMenuItem napItem, pinItem, autoItem, roamItem;
        GCHandle pinned;
        Bitmap source;
        Surface surface;
        Point origin, press;
        double grabX, grabY;
        Rectangle work;
        int side, scale = 1, lastFrame = -1, walkOrigin, direction = 1;
        long start, lastTouch, nextGesture, nextWalk;
        string state = "idle", pending = "idle";
        bool auto = true, roam, held, dragged, refit, ending;

        protected override CreateParams CreateParams
        {
            get
            {
                var cp = base.CreateParams;
                cp.ExStyle |= 0x00080000 | 0x00000080; // WS_EX_LAYERED | WS_EX_TOOLWINDOW
                return cp;
            }
        }
        protected override bool ShowWithoutActivation { get { return true; } }

        public Pet(Pack data)
        {
            pack = data;
            Text = "小泱";
            FormBorderStyle = FormBorderStyle.None;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            AutoScaleMode = AutoScaleMode.None;
            TopMost = true;
            pinned = GCHandle.Alloc(pack.Pixels, GCHandleType.Pinned);
            source = new Bitmap(pack.Side, pack.Side, pack.Side * 4, PixelFormat.Format32bppPArgb, pinned.AddrOfPinnedObject());
            work = Screen.PrimaryScreen.WorkingArea;
            int dpi = Native.Dpi(work.Location);
            side = SizeAt(dpi, work);
            origin = Geometry.Clamp(new Point(work.Right - side - Geometry.Distance(side) - dpi / 4,
                work.Bottom - side - dpi / 8), side, work);
            Bounds = new Rectangle(origin, new Size(side, side));
            surface = new Surface(side);
            BuildMenu();
            timer.Tick += delegate { TickFrame(); };
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            Touch();
            StartClip("hello");
            TickFrame();
            timer.Start();
        }
        int SizeAt(int dpi, Rectangle area)
        {
            return Math.Max(1, Math.Min(Math.Min(area.Width, area.Height), (logicalSizes[scale] * dpi + 48) / 96));
        }
        void Refit(Point anchor, double ax, double ay)
        {
            work = Screen.FromPoint(anchor).WorkingArea;
            int edge = SizeAt(Native.Dpi(anchor), work);
            if (edge != side)
            {
                side = edge;
                surface.Dispose();
                surface = new Surface(side);
                surface.Draw(source, direction < 0);
            }
            origin = Geometry.Clamp(new Point(anchor.X - (int)Math.Round(side * ax),
                anchor.Y - (int)Math.Round(side * ay)), side, work);
            if (state == "walk")
            {
                var clip = pack.Clips[state];
                long shown = (long)Math.Max(0, lastFrame) * clip.Duration / clip.Lengths.Length;
                walkOrigin = origin.X - WalkOffset(shown);
            }
            surface.Present(Handle, origin);
        }

        void ResizeAroundFeet()
        {
            Refit(new Point(origin.X + side / 2, origin.Y + side - 1), .5, (side - 1.0) / side);
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == 0x007e || m.Msg == 0x001a || m.Msg == 0x02e0) refit = true;
            base.WndProc(ref m);
        }

        void Touch()
        {
            lastTouch = clock.ElapsedMilliseconds;
            nextGesture = lastTouch + rng.Next(14000, 26000);
            nextWalk = lastTouch + rng.Next(26000, 40000);
        }
        bool Asleep { get { return state == "nap" || state == "napIn"; } }

        void StartClip(string key)
        {
            state = key;
            pending = "idle";
            lastFrame = -1;
            start = clock.ElapsedMilliseconds;
            if (key == "walk")
            {
                walkOrigin = origin.X;
                direction = Geometry.Direction(origin.X, side, work);
            }
            timer.Interval = 15;
        }

        void Request(string key)
        {
            Touch();
            // Only a seated pose can start another gesture. Keep the latest
            // request until the feet are tucked in or the wake-up is complete.
            if (state == "walk" || state == "napOut")
            {
                pending = key;
            }
            else if (Asleep && key != "napIn")
            {
                double phase = state == "nap" ? 1 : Math.Min(1, (clock.ElapsedMilliseconds - start) / (double)pack.Clips[state].Duration);
                StartClip("napOut");
                pending = key;
                start -= (long)((1 - phase) * pack.Clips["napOut"].Duration);
            }
            else StartClip(key);
        }

        int WalkOffset(long elapsed)
        {
            return direction * (int)Math.Round(Geometry.Distance(side) * Geometry.Progress(elapsed));
        }

        void Advance(long now)
        {
            if (state != "idle" && state != "nap" && now - start >= pack.Clips[state].Duration)
            {
                if (state == "walk")
                    origin = Geometry.Clamp(new Point(walkOrigin + WalkOffset(now - start), origin.Y), side, work);
                StartClip(state == "napIn" ? "nap" : pending);
            }
            if (!auto || state != "idle") return;
            if (now - lastTouch >= 90000) StartClip("napIn");
            else if (roam && now >= nextWalk)
            {
                nextWalk = now + rng.Next(30000, 43000);
                StartClip("walk");
            }
            else if (now >= nextGesture)
            {
                nextGesture = now + rng.Next(16000, 28000);
                StartClip(gestures[rng.Next(gestures.Length)]);
            }
        }

        void TickFrame()
        {
            if (ending || held || menu.Visible || IsDisposed) return;
            if (refit) { refit = false; ResizeAroundFeet(); }
            Advance(clock.ElapsedMilliseconds);
            var c = pack.Clips[state];
            long elapsed = clock.ElapsedMilliseconds - start;
            int idx = c.Frame(elapsed);
            double interval = (double)c.Duration / c.Lengths.Length;
            timer.Interval = Math.Max(12, Math.Min(125, (int)Math.Ceiling((idx + 1) * interval - elapsed % c.Duration)));
            if (lastFrame == idx) return;
            if (state == "walk")
                origin = Geometry.Clamp(new Point(walkOrigin + WalkOffset((long)(idx * interval)), origin.Y), side, work);
            pack.Decode(c, idx);
            surface.Draw(source, direction < 0);
            surface.Present(Handle, origin);
            lastFrame = idx;
        }

        void PauseAnimation() { timer.Stop(); clock.Stop(); }
        void ResumeAnimation()
        {
            if (ending || IsDisposed || Disposing) return;
            clock.Start();
            timer.Interval = 15;
            timer.Start();
        }

        protected override void OnMouseDown(MouseEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.Button != MouseButtons.Left || held) return;
            PauseAnimation();
            held = true;
            dragged = false;
            press = Cursor.Position;
            grabX = (press.X - origin.X) / (double)side;
            grabY = (press.Y - origin.Y) / (double)side;
            Capture = true;
        }

        protected override void OnMouseMove(MouseEventArgs e)
        {
            base.OnMouseMove(e);
            if (!held) return;
            Point p = Cursor.Position;
            Size d = SystemInformation.DragSize;
            if (!dragged && Math.Abs(p.X - press.X) < d.Width && Math.Abs(p.Y - press.Y) < d.Height) return;
            dragged = true;
            Refit(p, grabX, grabY);
        }

        void Release(bool allowClick)
        {
            if (!held) return;
            held = false;
            if (Capture) Capture = false;
            Touch();
            if (allowClick && !dragged) Request(Asleep ? "idle" : "hello");
            ResumeAnimation();
        }

        protected override void OnMouseCaptureChanged(EventArgs e)
        {
            base.OnMouseCaptureChanged(e);
            if (held && !Capture) Release(false);
        }

        protected override void OnMouseUp(MouseEventArgs e)
        {
            base.OnMouseUp(e);
            if (e.Button == MouseButtons.Left) Release(true);
            if (e.Button == MouseButtons.Right && !held)
            {
                PauseAnimation();
                Touch();
                napItem.Text = Asleep ? "叫醒小泱" : "安静入睡";
                pinItem.Checked = TopMost;
                autoItem.Checked = auto;
                roamItem.Checked = roam;
                roamItem.Enabled = auto;
                for (int i = 0; i < sizes.Length; ++i) sizes[i].Checked = scale == i;
                menu.Show(this, e.Location);
            }
        }

        ToolStripMenuItem Item(string title, Action run)
        {
            var item = new ToolStripMenuItem(title);
            item.Click += delegate { run(); };
            menu.Items.Add(item);
            return item;
        }

        void BuildMenu()
        {
            Item("起身走两步", delegate { Request("walk"); });
            napItem = Item("安静入睡", delegate { Request(Asleep ? "idle" : "napIn"); });
            var actions = new ToolStripMenuItem("小动作");
            menu.Items.Add(actions);
            string[] names = {"挥手招呼","俏皮眨眼","点脸思考","捂嘴偷笑","困到惊醒"};
            string[] keys = {"hello","wink","think","laugh","sleep"};
            for (int i = 0; i < keys.Length; ++i)
            {
                string k = keys[i];
                actions.DropDownItems.Add(names[i], null, delegate { Request(k); });
            }
            menu.Items.Add(new ToolStripSeparator());
            pinItem = Item("始终置顶", delegate { TopMost = !TopMost; });
            var scaleMenu = new ToolStripMenuItem("大小");
            string[] labels = {"小","中","大"};
            menu.Items.Add(scaleMenu);
            for (int i = 0; i < sizes.Length; ++i)
            {
                int index = i;
                sizes[i] = new ToolStripMenuItem(labels[i]);
                sizes[i].Click += delegate { scale = index; ResizeAroundFeet(); };
                scaleMenu.DropDownItems.Add(sizes[i]);
            }
            autoItem = Item("自动活动", delegate { auto = !auto; Touch(); });
            roamItem = Item("偶尔走动", delegate { roam = !roam; Touch(); });
            menu.Items.Add(new ToolStripSeparator());
            Item("退出小泱", delegate { BeginInvoke(new Action(Close)); }).ShortcutKeyDisplayString = "Esc";
            menu.Closed += delegate { ResumeAnimation(); };
        }

        protected override bool ProcessCmdKey(ref Message msg, Keys key)
        {
            if (key == Keys.Escape && !menu.Visible) { Close(); return true; }
            return base.ProcessCmdKey(ref msg, key);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing && !ending)
            {
                ending = true;
                held = false;
                timer.Dispose();
                menu.Dispose();
                if (surface != null) { surface.Dispose(); surface = null; }
                if (source != null) { source.Dispose(); source = null; }
                if (pinned.IsAllocated) pinned.Free();
            }
            base.Dispose(disposing);
        }
    }
}
