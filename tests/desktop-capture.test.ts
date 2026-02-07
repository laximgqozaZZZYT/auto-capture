import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockBuffer } = vi.hoisted(() => {
  const mockBuffer = Buffer.from('fake-screenshot');
  return { mockBuffer };
});

vi.mock('screenshot-desktop', () => ({
  default: vi.fn().mockResolvedValue(mockBuffer),
}));

vi.mock('node:fs/promises', () => ({
  writeFile: vi.fn().mockResolvedValue(undefined),
}));

import { DesktopCapture } from '../src/capture/desktop-capture.js';
import screenshotDesktop from 'screenshot-desktop';
import { writeFile } from 'node:fs/promises';
import { CaptureEvent } from '../src/types.js';

function makeEvent(): CaptureEvent {
  return { type: 'click', timestamp: Date.now(), metadata: {} };
}

describe('DesktopCapture', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call screenshotDesktop', async () => {
    const dc = new DesktopCapture();
    await dc.capture(makeEvent(), 'test.png');
    expect(screenshotDesktop).toHaveBeenCalledTimes(1);
  });

  it('should write buffer to correct file path', async () => {
    const dc = new DesktopCapture();
    await dc.capture(makeEvent(), 'captures/desktop_001.png');
    expect(writeFile).toHaveBeenCalledWith('captures/desktop_001.png', mockBuffer);
  });

  it('should reject if screenshotDesktop fails', async () => {
    vi.mocked(screenshotDesktop).mockRejectedValueOnce(new Error('Screenshot failed'));
    const dc = new DesktopCapture();
    await expect(dc.capture(makeEvent(), 'test.png')).rejects.toThrow('Screenshot failed');
  });

  it('should reject if writeFile fails', async () => {
    vi.mocked(writeFile).mockRejectedValueOnce(new Error('Write failed'));
    const dc = new DesktopCapture();
    await expect(dc.capture(makeEvent(), 'test.png')).rejects.toThrow('Write failed');
  });

  it('should resolve dispose without error', async () => {
    const dc = new DesktopCapture();
    await expect(dc.dispose()).resolves.toBeUndefined();
  });
});
