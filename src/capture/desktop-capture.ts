import screenshotDesktop from 'screenshot-desktop';
import { writeFile } from 'node:fs/promises';
import { CaptureEvent, CaptureStrategy } from '../types.js';

export class DesktopCapture implements CaptureStrategy {
  async capture(event: CaptureEvent, filePath: string): Promise<void> {
    const imgBuffer = await screenshotDesktop() as Buffer;
    await writeFile(filePath, imgBuffer);
  }

  async dispose(): Promise<void> {
    // No cleanup needed
  }
}
