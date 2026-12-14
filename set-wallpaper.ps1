param(
  [Parameter(Mandatory = $true)]
  [ValidateSet("List", "Apply")][string]$Action,
  [string]$ImagePath,
  [string]$MonitorId,
  [int]$Width,
  [int]$Height
)

$ErrorActionPreference = "Stop"

Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;

[StructLayout(LayoutKind.Sequential)]
public struct MonitorRect {
    public int Left, Top, Right, Bottom;
}

[ComImport]
[Guid("B92B56A9-8B55-4E14-9A89-0199BBB6F93B")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IDesktopWallpaper {
    void SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorId,
                      [MarshalAs(UnmanagedType.LPWStr)] string wallpaper);
    void GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorId,
                      [MarshalAs(UnmanagedType.LPWStr)] out string wallpaper);
    void GetMonitorDevicePathAt(uint index, [MarshalAs(UnmanagedType.LPWStr)] out string monitorId);
    void GetMonitorDevicePathCount(out uint count);
    [PreserveSig] int GetMonitorRECT([MarshalAs(UnmanagedType.LPWStr)] string monitorId, out MonitorRect rect);
    void SetBackgroundColor(uint color);
    void GetBackgroundColor(out uint color);
    void SetPosition(int position);
    void GetPosition(out int position);
}

public class BackplanMonitor {
    public string Id { get; set; }
    public int X { get; set; }
    public int Y { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
}

public static class BackplanWallpaper {
    private static IDesktopWallpaper Open() {
        return (IDesktopWallpaper)Activator.CreateInstance(Type.GetTypeFromCLSID(
            new Guid("C2CF3110-460E-4FC1-B9D0-8A1C0C9CC4BD")));
    }

    private static List<BackplanMonitor> AttachedMonitors(IDesktopWallpaper desktop) {
        var monitors = new List<BackplanMonitor>();
        uint count;
        desktop.GetMonitorDevicePathCount(out count);
        for (uint index = 0; index < count; index++) {
            string id;
            MonitorRect rect;
            desktop.GetMonitorDevicePathAt(index, out id);
            if (desktop.GetMonitorRECT(id, out rect) != 0) continue;
            if (rect.Right <= rect.Left || rect.Bottom <= rect.Top) continue;
            monitors.Add(new BackplanMonitor { Id = id, X = rect.Left, Y = rect.Top,
                Width = rect.Right - rect.Left, Height = rect.Bottom - rect.Top });
        }
        return monitors;
    }

    public static BackplanMonitor[] List() {
        var desktop = Open();
        try {
            return AttachedMonitors(desktop).ToArray();
        } finally {
            Marshal.ReleaseComObject(desktop);
        }
    }

    public static void Apply(string monitorId, string file, int width, int height) {
        var desktop = Open();
        try {
            var monitors = AttachedMonitors(desktop);
            var target = monitors.Find(m => String.Equals(m.Id, monitorId, StringComparison.OrdinalIgnoreCase));
            if (target == null) throw new InvalidOperationException("BACKPLAN_MONITOR_DISCONNECTED");
            if (target.Width != width || target.Height != height)
                throw new InvalidOperationException("BACKPLAN_MONITOR_RESIZED");
            int position;
            desktop.GetPosition(out position);
            if (position == 5 && monitors.Count > 1)
                throw new InvalidOperationException("BACKPLAN_WALLPAPER_SPAN");
            desktop.SetWallpaper(target.Id, file);
        } finally {
            Marshal.ReleaseComObject(desktop);
        }
    }
}
"@

if ($Action -eq "List") {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
  ConvertTo-Json -InputObject ([BackplanWallpaper]::List()) -Compress
  exit
}

if (-not $MonitorId -or -not (Test-Path -LiteralPath $ImagePath -PathType Leaf)) {
  throw "BACKPLAN_INVALID_WALLPAPER_TARGET"
}

[BackplanWallpaper]::Apply($MonitorId, $ImagePath, $Width, $Height)
