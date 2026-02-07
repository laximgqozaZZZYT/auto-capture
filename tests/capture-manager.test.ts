import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Hoist mock functions so vi.mock factories can reference them
const {
  mockLoggerLog, mockLoggerPrintSummary, mockLoggerClose,
  mockCapture, mockDispose,
} = vi.hoisted(() => ({
  mockLoggerLog: vi.fn(),
  mockLoggerPrintSummary: vi.fn(),
  mockLoggerClose: vi.fn().mockResolvedValue(undefined),
  mockCapture: vi.fn().mockResolvedValue(undefined),
  mockDispose: vi.fn().mockResolvedValue(undefined),
}));

// Mock fs
vi.mock('node:fs', () => ({
  mkdirSync: vi.fn(),
  createWriteStream: vi.fn(() => ({ write: vi.fn(), end: vi.fn((cb: any) => cb()) })),
  WriteStream: vi.fn(),
}));

// Mock Logger
vi.mock('../src/logger/logger.js', () => ({
  Logger: vi.fn().mockImplementation(() => ({
    log: mockLoggerLog,
    printSummary: mockLoggerPrintSummary,
    close: mockLoggerClose,
  })),
}));

// Mock capture strategies
vi.mock('../src/capture/page-capture.js', () => ({
  PageCapture: vi.fn().mockImplementation(() => ({
    capture: mockCapture, dispose: mockDispose, setPage: vi.fn(),
  })),
}));

vi.mock('../src/capture/window-capture.js', () => ({
  WindowCapture: vi.fn().mockImplementation(() => ({
    capture: mockCapture, dispose: mockDispose,
  })),
}));

vi.mock('../src/capture/desktop-capture.js', () => ({
  DesktopCapture: vi.fn().mockImplementation(() => ({
    capture: mockCapture, dispose: mockDispose,
  })),
}));

// Mock chalk
vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

import { CaptureManager } from '../src/capture/capture-manager.js';
import { PageCapture } from '../src/capture/page-capture.js';
import { WindowCapture } from '../src/capture/window-capture.js';
import { DesktopCapture } from '../src/capture/desktop-capture.js';
import { AutoCaptureOptions, CaptureEvent } from '../src/types.js';
import { mkdirSync } from 'node:fs';

function makeOptions(overrides: Partial<AutoCaptureOptions> = {}): AutoCaptureOptions {
  return {
    mode: 'browser', capture: 'page', output: './captures',
    url: 'about:blank', debounce: 500, format: 'png', log: true,
    ...overrides,
  };
}

function makeEvent(type: CaptureEvent['type'] = 'click'): CaptureEvent {
  return { type, timestamp: Date.now(), metadata: {} };
}

describe('CaptureManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should create output directory', () => {
    new CaptureManager(makeOptions());
    expect(mkdirSync).toHaveBeenCalledWith('./captures', { recursive: true });
  });

  it('should select PageCapture for capture=page', () => {
    const cm = new CaptureManager(makeOptions({ capture: 'page' }));
    expect(PageCapture).toHaveBeenCalled();
  });

  it('should select WindowCapture for capture=window', () => {
    new CaptureManager(makeOptions({ capture: 'window' }));
    expect(WindowCapture).toHaveBeenCalled();
  });

  it('should select DesktopCapture for capture=desktop', () => {
    new CaptureManager(makeOptions({ capture: 'desktop' }));
    expect(DesktopCapture).toHaveBeenCalled();
  });

  it('should return strategy via getStrategy()', () => {
    const cm = new CaptureManager(makeOptions());
    expect(cm.getStrategy()).toBeDefined();
    expect(cm.getStrategy().capture).toBeDefined();
  });

  it('should enqueue and execute capture', async () => {
    const cm = new CaptureManager(makeOptions());
    cm.enqueue(makeEvent('click'));

    // Let the promise chain execute
    await vi.advanceTimersByTimeAsync(0);
    await cm.dispose();

    expect(mockCapture).toHaveBeenCalledTimes(1);
    expect(mockLoggerLog).toHaveBeenCalledTimes(1);
  });

  it('should serialize multiple captures', async () => {
    const cm = new CaptureManager(makeOptions());
    cm.enqueue(makeEvent('click'));
    cm.enqueue(makeEvent('click'));
    cm.enqueue(makeEvent('click'));

    await vi.advanceTimersByTimeAsync(0);
    await cm.dispose();

    expect(mockCapture).toHaveBeenCalledTimes(3);
    expect(mockLoggerLog).toHaveBeenCalledTimes(3);
  });

  it('should delay 300ms for navigation events', async () => {
    const cm = new CaptureManager(makeOptions());
    cm.enqueue(makeEvent('navigation'));

    // Before 300ms -- not yet captured
    await vi.advanceTimersByTimeAsync(100);
    expect(mockCapture).not.toHaveBeenCalled();

    // After 300ms -- captured
    await vi.advanceTimersByTimeAsync(300);
    expect(mockCapture).toHaveBeenCalledTimes(1);

    await cm.dispose();
  });

  it('should log error on capture failure', async () => {
    mockCapture.mockRejectedValueOnce(new Error('Capture error'));
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const cm = new CaptureManager(makeOptions());
    cm.enqueue(makeEvent('click'));

    // Flush all microtasks and timers to let the enqueue promise chain
    // execute including the .catch() handler
    await vi.advanceTimersByTimeAsync(0);
    // Yield to let the rejected promise propagate through the .catch()
    await vi.advanceTimersByTimeAsync(0);

    await cm.dispose();
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('should print summary and close logger on dispose', async () => {
    const cm = new CaptureManager(makeOptions());
    await cm.dispose();
    expect(mockLoggerPrintSummary).toHaveBeenCalledTimes(1);
    expect(mockLoggerClose).toHaveBeenCalledTimes(1);
    expect(mockDispose).toHaveBeenCalledTimes(1);
  });
});
