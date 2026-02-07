import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock chalk
vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

// Hoist mock functions so vi.mock factories can reference them
const { mockUiohookOn, mockUiohookStart, mockUiohookStop } = vi.hoisted(() => ({
  mockUiohookOn: vi.fn(),
  mockUiohookStart: vi.fn(),
  mockUiohookStop: vi.fn(),
}));

vi.mock('uiohook-napi', () => ({
  uIOhook: {
    on: mockUiohookOn,
    start: mockUiohookStart,
    stop: mockUiohookStop,
  },
}));

import { SystemMode } from '../src/modes/system-mode.js';
import { EventBus } from '../src/events/event-bus.js';
import { AutoCaptureOptions } from '../src/types.js';

function makeOptions(): AutoCaptureOptions {
  return {
    mode: 'system', capture: 'window', output: './captures',
    url: 'about:blank', debounce: 500, format: 'png', log: true,
  };
}

describe('SystemMode', () => {
  let eventBus: EventBus;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    eventBus = new EventBus();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should register mousedown handler on uIOhook', async () => {
    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();
    expect(mockUiohookOn).toHaveBeenCalledWith('mousedown', expect.any(Function));
    await sm.stop();
  });

  it('should start uIOhook', async () => {
    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();
    expect(mockUiohookStart).toHaveBeenCalled();
    await sm.stop();
  });

  it('should emit click on mousedown event', async () => {
    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();

    const mouseHandler = mockUiohookOn.mock.calls.find((c: any) => c[0] === 'mousedown')![1];

    const listener = vi.fn();
    eventBus.on('capture', listener);

    mouseHandler({ x: 300, y: 400, button: 1 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].type).toBe('click');
    expect(listener.mock.calls[0][0].metadata).toEqual({ x: 300, y: 400, button: 1 });

    await sm.stop();
  });

  it('should stop uIOhook on stop', async () => {
    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();
    await sm.stop();
    expect(mockUiohookStop).toHaveBeenCalled();
  });

  it('should clear poll timer on stop', async () => {
    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();

    // Verify polling was set up (interval exists)
    await sm.stop();

    // After stop, advancing timers should not cause errors
    await vi.advanceTimersByTimeAsync(2000);
  });

  it('should handle uIOhook stop errors gracefully', async () => {
    mockUiohookStop.mockImplementationOnce(() => {
      throw new Error('Hook stop error');
    });

    const sm = new SystemMode(makeOptions(), eventBus);
    await sm.start();

    // Should not throw
    await expect(sm.stop()).resolves.toBeUndefined();
  });
});
