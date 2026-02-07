import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CaptureResult } from '../src/types.js';

// Mock fs module
const mockWrite = vi.fn();
const mockEnd = vi.fn((cb: () => void) => cb());
const mockStream = { write: mockWrite, end: mockEnd };

vi.mock('node:fs', () => ({
  mkdirSync: vi.fn(),
  createWriteStream: vi.fn(() => mockStream),
  WriteStream: vi.fn(),
}));

// Mock chalk to pass through strings
vi.mock('chalk', () => {
  const passthrough = (s: string) => s;
  const handler: ProxyHandler<any> = {
    get: () => new Proxy(passthrough, handler),
    apply: (_target: any, _thisArg: any, args: any[]) => args[0],
  };
  return { default: new Proxy(passthrough, handler) };
});

import { Logger } from '../src/logger/logger.js';
import { mkdirSync, createWriteStream } from 'node:fs';

function makeResult(overrides: Partial<CaptureResult> = {}): CaptureResult {
  return {
    id: 1,
    timestamp: Date.now(),
    eventType: 'click',
    filePath: 'captures/test_click_001.png',
    metadata: { url: 'https://example.com' },
    ...overrides,
  };
}

describe('Logger', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should create directory when enabled', () => {
    new Logger('./captures', 'browser', 'page', true);
    expect(mkdirSync).toHaveBeenCalledWith('./captures', { recursive: true });
    expect(createWriteStream).toHaveBeenCalled();
  });

  it('should NOT create directory when disabled', () => {
    new Logger('./captures', 'browser', 'page', false);
    expect(mkdirSync).not.toHaveBeenCalled();
    expect(createWriteStream).not.toHaveBeenCalled();
  });

  it('should write JSONL entry when enabled', () => {
    const logger = new Logger('./captures', 'browser', 'page', true);
    logger.log(makeResult());

    expect(mockWrite).toHaveBeenCalledTimes(1);
    const written = mockWrite.mock.calls[0][0] as string;
    expect(written).toMatch(/\n$/);
    const parsed = JSON.parse(written.trim());
    expect(parsed.id).toBe(1);
    expect(parsed.eventType).toBe('click');
    expect(parsed.mode).toBe('browser');
    expect(parsed.capture).toBe('page');
  });

  it('should NOT write when disabled', () => {
    const logger = new Logger('./captures', 'browser', 'page', false);
    logger.log(makeResult());
    expect(mockWrite).not.toHaveBeenCalled();
  });

  it('should store entries internally', () => {
    const logger = new Logger('./captures', 'system', 'window', false);
    logger.log(makeResult({ id: 1, eventType: 'click' }));
    logger.log(makeResult({ id: 2, eventType: 'navigation' }));
    logger.log(makeResult({ id: 3, eventType: 'window-change' }));

    // printSummary uses internal entries -- verify via console.log spy
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.printSummary();

    const output = consoleSpy.mock.calls.map(c => c[0]).join('\n');
    expect(output).toContain('3'); // total
    consoleSpy.mockRestore();
  });

  it('should format timestamp as ISO string', () => {
    const logger = new Logger('./captures', 'browser', 'page', true);
    const ts = new Date('2026-02-07T10:30:00Z').getTime();
    logger.log(makeResult({ timestamp: ts }));

    const written = mockWrite.mock.calls[0][0] as string;
    const parsed = JSON.parse(written.trim());
    expect(parsed.timestamp).toBe('2026-02-07T10:30:00.000Z');
  });

  it('should include mode and capture from constructor', () => {
    const logger = new Logger('./captures', 'system', 'desktop', true);
    logger.log(makeResult());

    const written = mockWrite.mock.calls[0][0] as string;
    const parsed = JSON.parse(written.trim());
    expect(parsed.mode).toBe('system');
    expect(parsed.capture).toBe('desktop');
  });

  it('should print summary with correct event counts', () => {
    const logger = new Logger('./captures', 'browser', 'page', false);
    logger.log(makeResult({ id: 1, eventType: 'click' }));
    logger.log(makeResult({ id: 2, eventType: 'click' }));
    logger.log(makeResult({ id: 3, eventType: 'navigation' }));

    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    logger.printSummary();

    const output = consoleSpy.mock.calls.map(c => c[0]).join('\n');
    expect(output).toContain('3'); // total
    expect(output).toContain('2'); // clicks
    expect(output).toContain('1'); // navs
    consoleSpy.mockRestore();
  });

  it('should end stream on close', async () => {
    const logger = new Logger('./captures', 'browser', 'page', true);
    await logger.close();
    expect(mockEnd).toHaveBeenCalledTimes(1);
  });

  it('should resolve close even when disabled', async () => {
    const logger = new Logger('./captures', 'browser', 'page', false);
    await expect(logger.close()).resolves.toBeUndefined();
  });
});
