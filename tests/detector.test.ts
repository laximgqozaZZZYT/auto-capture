import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/platform/linux.js', () => ({
  checkLinuxTools: vi.fn(() => ({
    platform: 'linux', hasScreenshotTool: true, hasWindowTool: true, warnings: [],
  })),
}));

vi.mock('../src/platform/windows.js', () => ({
  checkWindowsTools: vi.fn(() => ({
    platform: 'win32', hasScreenshotTool: true, hasWindowTool: true, warnings: [],
  })),
}));

vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

import { detectPlatform, printPlatformWarnings } from '../src/platform/detector.js';
import { checkWindowsTools } from '../src/platform/windows.js';
import { checkLinuxTools } from '../src/platform/linux.js';

describe('detectPlatform', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should call checkWindowsTools on win32', () => {
    const originalPlatform = process.platform;
    Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });

    const result = detectPlatform();
    expect(checkWindowsTools).toHaveBeenCalled();
    expect(result.platform).toBe('win32');

    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  });

  it('should call checkLinuxTools on linux', () => {
    const originalPlatform = process.platform;
    Object.defineProperty(process, 'platform', { value: 'linux', configurable: true });

    const result = detectPlatform();
    expect(checkLinuxTools).toHaveBeenCalled();
    expect(result.platform).toBe('linux');

    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  });

  it('should return warnings for unsupported platform', () => {
    const originalPlatform = process.platform;
    Object.defineProperty(process, 'platform', { value: 'darwin', configurable: true });

    const result = detectPlatform();
    expect(result.hasScreenshotTool).toBe(false);
    expect(result.hasWindowTool).toBe(false);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('darwin');

    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  });
});

describe('printPlatformWarnings', () => {
  it('should log each warning', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    printPlatformWarnings({
      platform: 'win32', hasScreenshotTool: true, hasWindowTool: false,
      warnings: ['Missing tool A', 'Missing tool B'],
    });
    expect(consoleSpy).toHaveBeenCalledTimes(2);
    consoleSpy.mockRestore();
  });

  it('should not log when no warnings', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    printPlatformWarnings({
      platform: 'win32', hasScreenshotTool: true, hasWindowTool: true, warnings: [],
    });
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
