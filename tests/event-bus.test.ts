import { describe, it, expect, vi } from 'vitest';
import { EventBus } from '../src/events/event-bus.js';
import { CaptureEvent } from '../src/types.js';

describe('EventBus', () => {
  it('should emit capture event with correct type', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on('capture', listener);

    bus.emitCapture('click', { x: 100 });

    expect(listener).toHaveBeenCalledTimes(1);
    const event: CaptureEvent = listener.mock.calls[0][0];
    expect(event.type).toBe('click');
  });

  it('should include timestamp close to Date.now()', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on('capture', listener);

    const before = Date.now();
    bus.emitCapture('navigation');
    const after = Date.now();

    const event: CaptureEvent = listener.mock.calls[0][0];
    expect(event.timestamp).toBeGreaterThanOrEqual(before);
    expect(event.timestamp).toBeLessThanOrEqual(after);
  });

  it('should pass metadata correctly', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on('capture', listener);

    bus.emitCapture('click', { url: 'https://example.com', x: 50, y: 100 });

    const event: CaptureEvent = listener.mock.calls[0][0];
    expect(event.metadata).toEqual({ url: 'https://example.com', x: 50, y: 100 });
  });

  it('should use empty object as default metadata', () => {
    const bus = new EventBus();
    const listener = vi.fn();
    bus.on('capture', listener);

    bus.emitCapture('window-change');

    const event: CaptureEvent = listener.mock.calls[0][0];
    expect(event.metadata).toEqual({});
  });

  it('should notify multiple listeners', () => {
    const bus = new EventBus();
    const listener1 = vi.fn();
    const listener2 = vi.fn();
    bus.on('capture', listener1);
    bus.on('capture', listener2);

    bus.emitCapture('click');

    expect(listener1).toHaveBeenCalledTimes(1);
    expect(listener2).toHaveBeenCalledTimes(1);
  });

  it('should support all event types', () => {
    const bus = new EventBus();
    const events: CaptureEvent[] = [];
    bus.on('capture', (e) => events.push(e));

    bus.emitCapture('click');
    bus.emitCapture('navigation');
    bus.emitCapture('window-change');

    expect(events).toHaveLength(3);
    expect(events[0].type).toBe('click');
    expect(events[1].type).toBe('navigation');
    expect(events[2].type).toBe('window-change');
  });

  it('should return this from on() for chaining', () => {
    const bus = new EventBus();
    const result = bus.on('capture', () => {});
    expect(result).toBe(bus);
  });
});
