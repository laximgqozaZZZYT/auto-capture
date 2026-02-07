import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('node:child_process', () => ({
  execSync: vi.fn(),
  exec: vi.fn((cmd: string, cb: (err: Error | null) => void) => {
    cb(null);
  }),
}));

import { checkWindowsTools, captureWindowsWindow } from '../src/platform/windows.js';
import { exec } from 'node:child_process';

describe('checkWindowsTools', () => {
  it('should return platform win32', () => {
    const result = checkWindowsTools();
    expect(result.platform).toBe('win32');
  });

  it('should report screenshot tool available', () => {
    const result = checkWindowsTools();
    expect(result.hasScreenshotTool).toBe(true);
  });

  it('should report window tool available', () => {
    const result = checkWindowsTools();
    expect(result.hasWindowTool).toBe(true);
  });

  it('should return empty warnings', () => {
    const result = checkWindowsTools();
    expect(result.warnings).toEqual([]);
  });
});

describe('captureWindowsWindow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call exec with powershell command', async () => {
    await captureWindowsWindow('C:\\captures\\test.png');
    expect(exec).toHaveBeenCalledTimes(1);
    const cmd = (exec as any).mock.calls[0][0] as string;
    expect(cmd).toContain('powershell');
  });

  it('should resolve on success', async () => {
    await expect(captureWindowsWindow('C:\\captures\\test.png')).resolves.toBeUndefined();
  });

  it('should reject on exec error', async () => {
    vi.mocked(exec).mockImplementationOnce((cmd: any, cb: any) => {
      cb(new Error('PowerShell failed'));
      return undefined as any;
    });

    await expect(captureWindowsWindow('C:\\test.png')).rejects.toThrow('PowerShell failed');
  });

  it('should include output path in command', async () => {
    await captureWindowsWindow('C:\\captures\\screenshot.png');
    const cmd = (exec as any).mock.calls[0][0] as string;
    expect(cmd).toContain('captures');
    expect(cmd).toContain('screenshot.png');
  });
});
