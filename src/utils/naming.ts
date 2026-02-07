import { EventType, ImageFormat } from '../types.js';

let counter = 0;

export function resetCounter(): void {
  counter = 0;
}

export function generateFilename(eventType: EventType, format: ImageFormat): string {
  counter++;
  const now = new Date();
  const ts = now.toISOString()
    .replace(/:/g, '-')
    .replace(/\./g, '-')
    .replace('Z', '');
  const num = String(counter).padStart(3, '0');
  return `${ts}_${eventType}_${num}.${format}`;
}

export function getCounter(): number {
  return counter;
}
