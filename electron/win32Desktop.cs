using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

class Win32DesktopHelper
{
    private const int GWL_EXSTYLE = -20;
    private const long WS_EX_TOOLWINDOW = 0x00000080L;
    private const long WS_EX_NOACTIVATE = 0x08000000L;

    private static readonly IntPtr HWND_BOTTOM = new IntPtr(1);
    private const uint SWP_NOSIZE = 0x0001;
    private const uint SWP_NOMOVE = 0x0002;
    private const uint SWP_NOACTIVATE = 0x0010;
    private const uint SWP_SHOWWINDOW = 0x0040;

    private const uint SPI_GETDESKWALLPAPER = 0x0073;
    private const uint SPI_SETDESKWALLPAPER = 0x0014;
    private const uint SPIF_UPDATEINIFILE = 0x01;
    private const uint SPIF_SENDWININICHANGE = 0x02;

    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW", SetLastError = true)]
    private static extern IntPtr GetWindowLongPtr64(IntPtr hWnd, int nIndex);

    [DllImport("user32.dll", EntryPoint = "SetWindowLongPtrW", SetLastError = true)]
    private static extern IntPtr SetWindowLongPtr64(IntPtr hWnd, int nIndex, IntPtr dwNewLong);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetWindowPos(
        IntPtr hWnd,
        IntPtr hWndInsertAfter,
        int X,
        int Y,
        int cx,
        int cy,
        uint uFlags
    );

    [DllImport("user32.dll")]
    private static extern bool IsWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool SystemParametersInfoW(
        uint uiAction,
        uint uiParam,
        StringBuilder pvParam,
        uint fWinIni
    );

    [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool SystemParametersInfoSet(
        uint uiAction,
        uint uiParam,
        string pvParam,
        uint fWinIni
    );

    [DllImport("user32.dll", EntryPoint = "SystemParametersInfoW", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool SetWallpaperNative(
        uint uiAction,
        uint uiParam,
        string pvParam,
        uint fWinIni
    );

    static void PinBottom(IntPtr hwnd)
    {
        if (hwnd == IntPtr.Zero || !IsWindow(hwnd)) return;
        long ex = GetWindowLongPtr64(hwnd, GWL_EXSTYLE).ToInt64();
        long desired = ex | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE;
        if (ex != desired)
        {
            SetWindowLongPtr64(hwnd, GWL_EXSTYLE, new IntPtr(desired));
        }
        if (IsIconic(hwnd))
        {
            ShowWindow(hwnd, 4); // SW_SHOWNOACTIVATE
        }
        SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
    }

    static void RenderMeadowBmp(string season, bool isNight, string outPath)
    {
        int w = 2560;
        int h = 1440;
        using (Bitmap bmp = new Bitmap(w, h, PixelFormat.Format24bppRgb))
        using (Graphics g = Graphics.FromImage(bmp))
        {
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;

            Color baseCol = Color.FromArgb(204, 206, 166); // Summer #CCCEA6
            Color patchCol = Color.FromArgb(186, 194, 146);
            if (season == "spring")
            {
                baseCol = Color.FromArgb(200, 212, 158);
                patchCol = Color.FromArgb(180, 198, 138);
            }
            else if (season == "autumn")
            {
                baseCol = Color.FromArgb(213, 194, 138);
                patchCol = Color.FromArgb(198, 176, 118);
            }
            else if (season == "winter")
            {
                baseCol = Color.FromArgb(221, 228, 232);
                patchCol = Color.FromArgb(205, 216, 224);
            }

            using (SolidBrush bg = new SolidBrush(baseCol))
            {
                g.FillRectangle(bg, 0, 0, w, h);
            }

            // Soft organic watercolor meadow patches
            using (SolidBrush pb = new SolidBrush(Color.FromArgb(115, patchCol)))
            {
                g.FillEllipse(pb, (int)(w * 0.35), (int)(h * 0.22), (int)(w * 0.45), (int)(h * 0.42));
                g.FillEllipse(pb, (int)(w * 0.05), (int)(h * 0.48), (int)(w * 0.38), (int)(h * 0.36));
                g.FillEllipse(pb, (int)(w * 0.52), (int)(h * 0.68), (int)(w * 0.42), (int)(h * 0.3));
            }

            // Cozy Pond on the right (matching farm_day.webp!)
            int px = (int)(w * 0.605);
            int py = (int)(h * 0.485);
            int pw = (int)(w * 0.29);
            int ph = (int)(h * 0.27);
            Color rimCol = season == "winter" ? Color.FromArgb(206, 216, 224) : Color.FromArgb(214, 202, 170);
            Color waterCol = season == "winter" ? Color.FromArgb(195, 215, 228) : Color.FromArgb(158, 193, 206);
            using (SolidBrush rb = new SolidBrush(rimCol))
            {
                g.FillEllipse(rb, px - 10, py - 8, pw + 20, ph + 16);
            }
            using (SolidBrush wb = new SolidBrush(waterCol))
            using (Pen ink = new Pen(Color.FromArgb(58, 47, 42), 3.2f))
            {
                g.FillEllipse(wb, px, py, pw, ph);
                g.DrawEllipse(ink, px, py, pw, ph);

                if (season != "winter")
                {
                    using (SolidBrush lily = new SolidBrush(Color.FromArgb(141, 176, 126)))
                    {
                        g.FillEllipse(lily, px + (int)(pw * 0.22), py + (int)(ph * 0.42), 26, 13);
                        g.DrawEllipse(ink, px + (int)(pw * 0.22), py + (int)(ph * 0.42), 26, 13);
                        g.FillEllipse(lily, px + (int)(pw * 0.58), py + (int)(ph * 0.55), 24, 12);
                        g.DrawEllipse(ink, px + (int)(pw * 0.58), py + (int)(ph * 0.55), 24, 12);
                        g.FillEllipse(lily, px + (int)(pw * 0.46), py + (int)(ph * 0.68), 22, 11);
                        g.DrawEllipse(ink, px + (int)(pw * 0.46), py + (int)(ph * 0.68), 22, 11);
                    }
                }
            }

            if (isNight)
            {
                using (SolidBrush nightOverlay = new SolidBrush(Color.FromArgb(158, 36, 43, 76)))
                {
                    g.FillRectangle(nightOverlay, 0, 0, w, h);
                }
            }

            Directory.CreateDirectory(Path.GetDirectoryName(outPath));
            bmp.Save(outPath, ImageFormat.Bmp);
        }
    }

    static int Main(string[] args)
    {
        if (args.Length == 0) return 1;
        string cmd = args[0];

        if (cmd == "get-wallpaper")
        {
            StringBuilder sb = new StringBuilder(1024);
            SystemParametersInfoW(SPI_GETDESKWALLPAPER, (uint)sb.Capacity, sb, 0);
            Console.OutputEncoding = Encoding.UTF8;
            Console.WriteLine(sb.ToString());
            return 0;
        }

        if (cmd == "set-wallpaper" && args.Length >= 2)
        {
            string path = args[1];
            if (File.Exists(path))
            {
                SetWallpaperNative(SPI_SETDESKWALLPAPER, 0, path, SPIF_UPDATEINIFILE | SPIF_SENDWININICHANGE);
            }
            return 0;
        }

        if (cmd == "render-set-meadow" && args.Length >= 4)
        {
            string season = args[1];
            bool isNight = args[2] == "1";
            string outBmp = args[3];
            RenderMeadowBmp(season, isNight, outBmp);
            SetWallpaperNative(SPI_SETDESKWALLPAPER, 0, outBmp, SPIF_UPDATEINIFILE | SPIF_SENDWININICHANGE);
            return 0;
        }

        if (cmd == "watch-bottom" && args.Length >= 3)
        {
            long hwndVal = long.Parse(args[1]);
            int parentPid = int.Parse(args[2]);
            IntPtr hwnd = new IntPtr(hwndVal);

            while (true)
            {
                try
                {
                    Process p = Process.GetProcessById(parentPid);
                    if (p.HasExited) break;
                }
                catch
                {
                    break;
                }

                if (!IsWindow(hwnd)) break;
                PinBottom(hwnd);
                Thread.Sleep(180);
            }
            return 0;
        }

        return 0;
    }
}
