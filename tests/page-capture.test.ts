import { describe, it, expect, vi } from 'vitest';
import { PageCapture } from '../src/capture/page-capture.js';
import { CaptureEvent } from '../src/types.js';

function makeEvent(): CaptureEvent {
  return { type: 'click', timestamp: Date.now(), metadata: {} };
}

function mockPage() {
  return { screenshot: vi.fn().mockResolvedValue(Buffer.from('fake')) } as any;
}

describe('PageCapture', () => {
  it('should throw when capture called without setPage', async () => {
    const pc = new PageCapture();
    await expect(pc.capture(makeEvent(), 'test.png')).rejects.toThrow('No Playwright page');
  });

  it('should call page.screenshot with correct path', async () => {
    const pc = new PageCapture();
    const page = mockPage();
    pc.setPage(page);

    await pc.capture(makeEvent(), 'captures/test.png');
    expect(page.screenshot).toHaveBeenCalledWith({ path: 'captures/test.png', fullPage: false });
  });

  it('should use fullPage false', async () => {
    const pc = new PageCapture();
    const page = mockPage();
    pc.setPage(page);

    await pc.capture(makeEvent(), 'test.png');
    expect(page.screenshot).toHaveBeenCalledWith(expect.objectContaining({ fullPage: false }));
  });

  it('should store page reference via setPage', async () => {
    const pc = new PageCapture();
    const page = mockPage();
    pc.setPage(page);

    await pc.capture(makeEvent(), 'test.png');
    expect(page.screenshot).toHaveBeenCalledTimes(1);
  });

  it('should clear page on dispose', async () => {
    const pc = new PageCapture();
    pc.setPage(mockPage());
    await pc.dispose();
    await expect(pc.capture(makeEvent(), 'test.png')).rejects.toThrow();
  });
});
