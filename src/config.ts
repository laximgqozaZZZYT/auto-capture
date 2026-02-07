import { AutoCaptureOptions } from './types.js';

export const DEFAULT_OPTIONS: AutoCaptureOptions = {
  mode: 'browser',
  capture: 'page',
  output: './captures',
  url: 'about:blank',
  debounce: 500,
  format: 'png',
  log: true,
};
