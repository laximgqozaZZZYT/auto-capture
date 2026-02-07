import { CaptureEvent, CaptureStrategy } from '../types.js';
import { captureLinuxWindow } from '../platform/linux.js';
import { captureWindowsWindow } from '../platform/windows.js';

export class WindowCapture implements CaptureStrategy {
  private readonly platform: NodeJS.Platform;

  constructor() {
    this.platform = process.platform;
  }

  async capture(event: CaptureEvent, filePath: string): Promise<void> {
    switch (this.platform) {
      case 'linux':
        await captureLinuxWindow(filePath);
        break;
      case 'win32':
        await captureWindowsWindow(filePath);
        break;
      default:
        throw new Error(`Window capture not supported on ${this.platform}`);
    }
  }

  async dispose(): Promise<void> {
    // No cleanup needed
  }
}
