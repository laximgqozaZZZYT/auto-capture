import { describe, it, expect, beforeEach } from 'vitest';
import { generateFilename, resetCounter, getCounter } from '../src/utils/naming.js';

describe('naming', () => {
  beforeEach(() => {
    resetCounter();
  });

  it('should generate filename with correct pattern', () => {
    const name = generateFilename('click', 'png');
    // Pattern: timestamp_eventType_counter.format
    expect(name).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}_click_001\.png$/);
  });

  it('should increment counter across calls', () => {
    generateFilename('click', 'png');
    generateFilename('navigation', 'png');
    const name = generateFilename('window-change', 'png');
    expect(name).toContain('_003.');
    expect(getCounter()).toBe(3);
  });

  it('should reset counter', () => {
    generateFilename('click', 'png');
    generateFilename('click', 'png');
    expect(getCounter()).toBe(2);
    resetCounter();
    expect(getCounter()).toBe(0);
    const name = generateFilename('click', 'png');
    expect(name).toContain('_001.');
  });

  it('should include event type in filename', () => {
    expect(generateFilename('click', 'png')).toContain('_click_');
    resetCounter();
    expect(generateFilename('navigation', 'png')).toContain('_navigation_');
    resetCounter();
    expect(generateFilename('window-change', 'png')).toContain('_window-change_');
  });

  it('should use correct format extension', () => {
    expect(generateFilename('click', 'png')).toMatch(/\.png$/);
    expect(generateFilename('click', 'jpeg')).toMatch(/\.jpeg$/);
  });
});
