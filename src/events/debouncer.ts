import { CaptureEvent } from '../types.js';

export class Debouncer {
  private lastClickTime = 0;
  private navTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingNavEvent: CaptureEvent | null = null;

  constructor(private readonly intervalMs: number) {}

  // Returns the event if it should be processed, null if debounced
  process(event: CaptureEvent): CaptureEvent | null {
    if (event.type === 'click') {
      return this.throttleClick(event);
    }
    // navigation and window-change use trailing-edge debounce
    this.debounceNav(event);
    return null; // trailing-edge fires via callback
  }

  onDebouncedNav(callback: (event: CaptureEvent) => void): void {
    this._navCallback = callback;
  }

  private _navCallback: ((event: CaptureEvent) => void) | null = null;

  private throttleClick(event: CaptureEvent): CaptureEvent | null {
    const now = Date.now();
    if (now - this.lastClickTime >= this.intervalMs) {
      this.lastClickTime = now;
      return event;
    }
    return null;
  }

  private debounceNav(event: CaptureEvent): void {
    this.pendingNavEvent = event;
    if (this.navTimer) {
      clearTimeout(this.navTimer);
    }
    this.navTimer = setTimeout(() => {
      if (this.pendingNavEvent && this._navCallback) {
        this._navCallback(this.pendingNavEvent);
        this.pendingNavEvent = null;
      }
      this.navTimer = null;
    }, this.intervalMs);
  }

  dispose(): void {
    if (this.navTimer) {
      clearTimeout(this.navTimer);
      this.navTimer = null;
    }
    this.pendingNavEvent = null;
  }
}
