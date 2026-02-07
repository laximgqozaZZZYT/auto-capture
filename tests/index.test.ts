import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock chalk - proxy that passes strings through unchanged
vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

// Mock platform detector
const mockDetectPlatform = vi.fn().mockReturnValue({
  platform: 'win32', hasScreenshotTool: true, hasWindowTool: true, warnings: [],
});
const mockPrintPlatformWarnings = vi.fn();

vi.mock('../src/platform/detector.js', () => ({
  detectPlatform: (...args: any[]) => mockDetectPlatform(...args),
  printPlatformWarnings: (...args: any[]) => mockPrintPlatformWarnings(...args),
}));

// Mock node:fs (needed by CaptureManager and Logger constructors)
vi.mock('node:fs', () => ({
  mkdirSync: vi.fn(),
  createWriteStream: vi.fn(() => ({ write: vi.fn(), end: vi.fn((cb: any) => cb()) })),
  WriteStream: vi.fn(),
}));

// Mock BrowserMode
const mockBrowserStart = vi.fn().mockResolvedValue(undefined);
const mockBrowserStop = vi.fn().mockResolvedValue(undefined);
vi.mock('../src/modes/browser-mode.js', () => ({
  BrowserMode: vi.fn().mockImplementation(() => ({
    start: mockBrowserStart,
    stop: mockBrowserStop,
  })),
}));

// Mock SystemMode
const mockSystemStart = vi.fn().mockResolvedValue(undefined);
const mockSystemStop = vi.fn().mockResolvedValue(undefined);
vi.mock('../src/modes/system-mode.js', () => ({
  SystemMode: vi.fn().mockImplementation(() => ({
    start: mockSystemStart,
    stop: mockSystemStop,
  })),
}));

// Mock capture strategy modules (needed by CaptureManager constructor's switch)
vi.mock('../src/capture/page-capture.js', () => ({
  PageCapture: vi.fn().mockImplementation(() => ({
    capture: vi.fn(), dispose: vi.fn(), setPage: vi.fn(),
  })),
}));
vi.mock('../src/capture/window-capture.js', () => ({
  WindowCapture: vi.fn().mockImplementation(() => ({
    capture: vi.fn(), dispose: vi.fn(),
  })),
}));
vi.mock('../src/capture/desktop-capture.js', () => ({
  DesktopCapture: vi.fn().mockImplementation(() => ({
    capture: vi.fn(), dispose: vi.fn(),
  })),
}));

import { startAutoCapture } from '../src/index.js';
import { BrowserMode } from '../src/modes/browser-mode.js';
import { SystemMode } from '../src/modes/system-mode.js';
import { AutoCaptureOptions } from '../src/types.js';

function makeOptions(overrides: Partial<AutoCaptureOptions> = {}): AutoCaptureOptions {
  return {
    mode: 'browser',
    capture: 'page',
    output: './captures',
    url: 'about:blank',
    debounce: 500,
    format: 'png',
    log: false,
    ...overrides,
  };
}

describe('startAutoCapture', () => {
  let processOnSpy: ReturnType<typeof vi.spyOn>;
  let processExitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    processOnSpy = vi.spyOn(process, 'on');
    processExitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
  });

  afterEach(() => {
    processOnSpy.mockRestore();
    processExitSpy.mockRestore();
  });

  it('should create BrowserMode for browser mode and call start', async () => {
    await startAutoCapture(makeOptions({ mode: 'browser' }));
    expect(BrowserMode).toHaveBeenCalled();
    expect(mockBrowserStart).toHaveBeenCalled();
  });

  it('should create SystemMode for system mode and call start', async () => {
    await startAutoCapture(makeOptions({ mode: 'system', capture: 'window' }));
    expect(SystemMode).toHaveBeenCalled();
    expect(mockSystemStart).toHaveBeenCalled();
  });

  it('should exit(1) for system mode + page capture', async () => {
    await startAutoCapture(makeOptions({ mode: 'system', capture: 'page' }));
    expect(processExitSpy).toHaveBeenCalledWith(1);
  });

  it('should run platform detection for system mode', async () => {
    await startAutoCapture(makeOptions({ mode: 'system', capture: 'window' }));
    expect(mockDetectPlatform).toHaveBeenCalled();
    expect(mockPrintPlatformWarnings).toHaveBeenCalled();
  });

  it('should run platform detection for non-page capture', async () => {
    await startAutoCapture(makeOptions({ mode: 'browser', capture: 'desktop' }));
    expect(mockDetectPlatform).toHaveBeenCalled();
  });

  it('should NOT run platform detection for browser + page', async () => {
    await startAutoCapture(makeOptions({ mode: 'browser', capture: 'page' }));
    expect(mockDetectPlatform).not.toHaveBeenCalled();
  });

  it('should register SIGINT and SIGTERM handlers', async () => {
    await startAutoCapture(makeOptions());
    const sigintCalls = processOnSpy.mock.calls.filter((c: any) => c[0] === 'SIGINT');
    const sigtermCalls = processOnSpy.mock.calls.filter((c: any) => c[0] === 'SIGTERM');
    expect(sigintCalls.length).toBeGreaterThanOrEqual(1);
    expect(sigtermCalls.length).toBeGreaterThanOrEqual(1);
  });
});
