import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { Debouncer } from '../src/events/debouncer.js';
import { CaptureEvent } from '../src/types.js';

function makeEvent(type: CaptureEvent['type'], timestamp?: number): CaptureEvent {
  return {
    type,
    timestamp: timestamp ?? Date.now(),
    metadata: {},
  };
}

describe('Debouncer', () => {
  let debouncer: Debouncer;

  beforeEach(() => {
    vi.useFakeTimers();
    debouncer = new Debouncer(500);
  });

  afterEach(() => {
    debouncer.dispose();
    vi.useRealTimers();
  });

  describe('click throttle (leading-edge)', () => {
    it('should pass through the first click', () => {
      const result = debouncer.process(makeEvent('click'));
      expect(result).not.toBeNull();
    });

    it('should throttle rapid clicks within interval', () => {
      const first = debouncer.process(makeEvent('click'));
      expect(first).not.toBeNull();

      vi.advanceTimersByTime(100);
      const second = debouncer.process(makeEvent('click'));
      expect(second).toBeNull();

      vi.advanceTimersByTime(100);
      const third = debouncer.process(makeEvent('click'));
      expect(third).toBeNull();
    });

    it('should allow click after interval has passed', () => {
      const first = debouncer.process(makeEvent('click'));
      expect(first).not.toBeNull();

      vi.advanceTimersByTime(600);
      const second = debouncer.process(makeEvent('click'));
      expect(second).not.toBeNull();
    });
  });

  describe('navigation debounce (trailing-edge)', () => {
    it('should not return navigation event synchronously', () => {
      const result = debouncer.process(makeEvent('navigation'));
      expect(result).toBeNull();
    });

    it('should fire callback after debounce interval', () => {
      const callback = vi.fn();
      debouncer.onDebouncedNav(callback);

      debouncer.process(makeEvent('navigation'));
      expect(callback).not.toHaveBeenCalled();

      vi.advanceTimersByTime(500);
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should reset timer on rapid navigation events', () => {
      const callback = vi.fn();
      debouncer.onDebouncedNav(callback);

      debouncer.process(makeEvent('navigation'));
      vi.advanceTimersByTime(300);
      debouncer.process(makeEvent('navigation'));
      vi.advanceTimersByTime(300);

      expect(callback).not.toHaveBeenCalled();

      vi.advanceTimersByTime(200);
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should use the latest event when debounce fires', () => {
      const callback = vi.fn();
      debouncer.onDebouncedNav(callback);

      debouncer.process({ type: 'navigation', timestamp: 1, metadata: { url: 'first' } });
      vi.advanceTimersByTime(200);
      debouncer.process({ type: 'navigation', timestamp: 2, metadata: { url: 'second' } });
      vi.advanceTimersByTime(500);

      expect(callback).toHaveBeenCalledWith(
        expect.objectContaining({ metadata: { url: 'second' } })
      );
    });
  });

  describe('dispose', () => {
    it('should cancel pending navigation callback', () => {
      const callback = vi.fn();
      debouncer.onDebouncedNav(callback);

      debouncer.process(makeEvent('navigation'));
      debouncer.dispose();

      vi.advanceTimersByTime(1000);
      expect(callback).not.toHaveBeenCalled();
    });
  });
});
