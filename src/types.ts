export type Mode = 'browser' | 'system';
export type CaptureTarget = 'page' | 'window' | 'desktop';
export type ImageFormat = 'png' | 'jpeg';
export type EventType = 'click' | 'navigation' | 'window-change';

export interface AutoCaptureOptions {
  mode: Mode;
  capture: CaptureTarget;
  output: string;
  url: string;
  debounce: number;
  format: ImageFormat;
  log: boolean;
}

export interface CaptureEvent {
  type: EventType;
  timestamp: number;
  metadata: Record<string, unknown>;
}

export interface CaptureResult {
  id: number;
  timestamp: number;
  eventType: EventType;
  filePath: string;
  metadata: Record<string, unknown>;
}

export interface LogEntry {
  id: number;
  timestamp: string;
  eventType: EventType;
  screenshotFile: string;
  mode: Mode;
  capture: CaptureTarget;
  metadata: Record<string, unknown>;
}

export interface CaptureStrategy {
  capture(event: CaptureEvent, filePath: string): Promise<void>;
  dispose(): Promise<void>;
}

export interface ModeHandler {
  start(): Promise<void>;
  stop(): Promise<void>;
}

export interface PlatformInfo {
  platform: NodeJS.Platform;
  hasScreenshotTool: boolean;
  hasWindowTool: boolean;
  warnings: string[];
}
