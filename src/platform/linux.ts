import { execSync, execFile } from 'node:child_process';
import { PlatformInfo } from '../types.js';

export function checkLinuxTools(): PlatformInfo {
  const warnings: string[] = [];
  let hasScreenshotTool = false;
  let hasWindowTool = false;

  // Check for screenshot-desktop dependency (uses scrot or ImageMagick import)
  try {
    execSync('which scrot', { stdio: 'pipe' });
    hasScreenshotTool = true;
  } catch {
    try {
      execSync('which import', { stdio: 'pipe' });
      hasScreenshotTool = true;
    } catch {
      warnings.push('Neither scrot nor ImageMagick (import) found. Desktop capture may not work. Install with: sudo apt install scrot');
    }
  }

  // Check for xdotool (needed for window capture)
  try {
    execSync('which xdotool', { stdio: 'pipe' });
    hasWindowTool = true;
  } catch {
    warnings.push('xdotool not found. Window capture may not work. Install with: sudo apt install xdotool');
  }

  return {
    platform: 'linux',
    hasScreenshotTool,
    hasWindowTool,
    warnings,
  };
}

export async function captureLinuxWindow(outputPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // Get active window ID using xdotool, then capture it with import
    try {
      const windowId = execSync('xdotool getactivewindow', { encoding: 'utf-8' }).trim();
      execFile('import', ['-window', windowId, outputPath], (error) => {
        if (error) reject(error);
        else resolve();
      });
    } catch (err) {
      reject(new Error(`Failed to capture window: ${err}`));
    }
  });
}
