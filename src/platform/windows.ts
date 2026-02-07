import { execSync, exec } from 'node:child_process';
import { PlatformInfo } from '../types.js';

export function checkWindowsTools(): PlatformInfo {
  const warnings: string[] = [];

  // screenshot-desktop uses PowerShell on Windows, which is always available
  return {
    platform: 'win32',
    hasScreenshotTool: true,
    hasWindowTool: true,
    warnings,
  };
}

export async function captureWindowsWindow(outputPath: string): Promise<void> {
  // Use PowerShell to capture the active window
  const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$screen = [System.Windows.Forms.Screen]::PrimaryScreen
$foreground = [System.Runtime.InteropServices.Marshal]::GetLastWin32Error()
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class Win32 {
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left, Top, Right, Bottom; }
}
"@
$hwnd = [Win32]::GetForegroundWindow()
$rect = New-Object Win32+RECT
[Win32]::GetWindowRect($hwnd, [ref]$rect) | Out-Null
$w = $rect.Right - $rect.Left
$h = $rect.Bottom - $rect.Top
$bmp = New-Object System.Drawing.Bitmap($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.CopyFromScreen($rect.Left, $rect.Top, 0, 0, (New-Object System.Drawing.Size($w, $h)))
$bmp.Save("${outputPath.replace(/\\/g, '\\\\')}}")
$g.Dispose()
$bmp.Dispose()
`.trim();

  return new Promise((resolve, reject) => {
    exec(`powershell -NoProfile -Command "${psScript.replace(/"/g, '\\"')}"`, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}
