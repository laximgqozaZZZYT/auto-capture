import { EventEmitter } from 'node:events';
import { CaptureEvent, EventType } from '../types.js';

export class EventBus extends EventEmitter {
  emit(event: 'capture', data: CaptureEvent): boolean;
  emit(event: string, ...args: unknown[]): boolean {
    return super.emit(event, ...args);
  }

  on(event: 'capture', listener: (data: CaptureEvent) => void): this;
  on(event: string, listener: (...args: unknown[]) => void): this {
    return super.on(event, listener);
  }

  emitCapture(type: EventType, metadata: Record<string, unknown> = {}): void {
    this.emit('capture', {
      type,
      timestamp: Date.now(),
      metadata,
    });
  }
}
