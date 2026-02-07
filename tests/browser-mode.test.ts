import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock chalk
vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

// Mock CaptureManager
vi.mock('../src/capture/capture-manager.js', () => ({
  CaptureManager: vi.fn(),
}));

// Mock PageCapture
vi.mock('../src/capture/page-capture.js', () => ({
  PageCapture: vi.fn(),
}));

// Mock playwright — all mock objects must be created INSIDE the factory
vi.mock('playwright', () => {
  const mockPageOn = vi.fn();
  const mockPageGoto = vi.fn().mockResolvedValue(undefined);
  const mockPageMainFrame = vi.fn().mockReturnValue({ url: () => 'https://example.com' });
  const mockPage = {
    on: mockPageOn,
    goto: mockPageGoto,
    mainFrame: mockPageMainFrame,
    screenshot: vi.fn().mockResolvedValue(Buffer.from('fake')),
  };

  const mockContextOn = vi.fn();
  const mockExposeBinding = vi.fn().mockResolvedValue(undefined);
  const mockAddInitScript = vi.fn().mockResolvedValue(undefined);
  const mockContextClose = vi.fn().mockResolvedValue(undefined);
  const mockNewPage = vi.fn().mockResolvedValue(mockPage);

  const mockContext = {
    on: mockContextOn,
    exposeBinding: mockExposeBinding,
    addInitScript: mockAddInitScript,
    newPage: mockNewPage,
    close: mockContextClose,
  };

  const mockBrowserClose = vi.fn().mockResolvedValue(undefined);
  const mockNewContext = vi.fn().mockResolvedValue(mockContext);

  return {
    chromium: {
      launch: vi.fn().mockResolvedValue({
        newContext: mockNewContext,
        close: mockBrowserClose,
      }),
    },
    // Expose internal mocks for test assertions
    __mocks: {
      mockPageOn, mockPageGoto, mockPageMainFrame, mockPage,
      mockContextOn, mockExposeBinding, mockAddInitScript, mockContextClose,
      mockNewPage, mockBrowserClose, mockNewContext,
    },
  };
});

import { BrowserMode } from '../src/modes/browser-mode.js';
import { EventBus } from '../src/events/event-bus.js';
import { AutoCaptureOptions } from '../src/types.js';
import * as playwrightModule from 'playwright';

// Access internal mocks
const { __mocks } = playwrightModule as any;
const {
  mockPageOn, mockPageGoto, mockPageMainFrame,
  mockContextOn, mockExposeBinding, mockAddInitScript, mockContextClose,
  mockBrowserClose,
} = __mocks;

function makeOptions(overrides: Partial<AutoCaptureOptions> = {}): AutoCaptureOptions {
  return {
    mode: 'browser', capture: 'page', output: './captures',
    url: 'https://example.com', debounce: 500, format: 'png', log: true,
    ...overrides,
  };
}

describe('BrowserMode', () => {
  let eventBus: EventBus;
  let mockCaptureManager: any;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    eventBus = new EventBus();
    mockCaptureManager = {
      getStrategy: vi.fn().mockReturnValue({ setPage: vi.fn() }),
      enqueue: vi.fn(),
      dispose: vi.fn().mockResolvedValue(undefined),
    };
  });

  it('should launch chromium in headed mode', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    const { chromium } = playwrightModule as any;
    expect(chromium.launch).toHaveBeenCalledWith({ headless: false });
  });

  it('should expose click binding', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockExposeBinding).toHaveBeenCalledWith('__onCaptureClick', expect.any(Function));
  });

  it('should inject init script for click capture', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockAddInitScript).toHaveBeenCalledWith(expect.any(Function));
  });

  it('should navigate to initial URL', async () => {
    const bm = new BrowserMode(makeOptions({ url: 'https://example.com' }), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockPageGoto).toHaveBeenCalledWith('https://example.com', { waitUntil: 'domcontentloaded' });
  });

  it('should not navigate when url is about:blank', async () => {
    const bm = new BrowserMode(makeOptions({ url: 'about:blank' }), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockPageGoto).not.toHaveBeenCalled();
  });

  it('should register page event listeners', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockPageOn).toHaveBeenCalledWith('framenavigated', expect.any(Function));
    expect(mockPageOn).toHaveBeenCalledWith('focus', expect.any(Function));
  });

  it('should listen for new pages on context', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    expect(mockContextOn).toHaveBeenCalledWith('page', expect.any(Function));
  });

  it('should close browser on stop', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();
    await bm.stop();
    expect(mockContextClose).toHaveBeenCalled();
    expect(mockBrowserClose).toHaveBeenCalled();
  });

  it('should emit click event when binding is called', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();

    const bindingCallback = mockExposeBinding.mock.calls[0][1];

    const listener = vi.fn();
    eventBus.on('capture', listener);

    bindingCallback({}, { x: 100, y: 200, button: 0, url: 'https://example.com' });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].type).toBe('click');
    expect(listener.mock.calls[0][0].metadata).toEqual({
      x: 100, y: 200, button: 0, url: 'https://example.com',
    });
  });

  it('should emit navigation event on framenavigated', async () => {
    const bm = new BrowserMode(makeOptions(), eventBus, mockCaptureManager);
    await bm.start();

    const frameNavCallback = mockPageOn.mock.calls.find((c: any) => c[0] === 'framenavigated')![1];

    const listener = vi.fn();
    eventBus.on('capture', listener);

    const mockFrame = { url: () => 'https://newpage.com' };
    mockPageMainFrame.mockReturnValue(mockFrame);
    frameNavCallback(mockFrame);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].type).toBe('navigation');
    expect(listener.mock.calls[0][0].metadata.url).toBe('https://newpage.com');
  });
});
