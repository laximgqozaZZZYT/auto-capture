import chalk from 'chalk';
import { AutoCaptureOptions, CaptureEvent, ModeHandler } from './types.js';
import { EventBus } from './events/event-bus.js';
import { Debouncer } from './events/debouncer.js';
import { CaptureManager } from './capture/capture-manager.js';
import { BrowserMode } from './modes/browser-mode.js';
import { SystemMode } from './modes/system-mode.js';
import { detectPlatform, printPlatformWarnings } from './platform/detector.js';

export async function startAutoCapture(options: AutoCaptureOptions): Promise<void> {
  console.log('');
  console.log(chalk.bold('auto-capture'));
  console.log(chalk.gray(`  Mode: ${options.mode} | Capture: ${options.capture} | Format: ${options.format}`));
  console.log(chalk.gray(`  Output: ${options.output} | Debounce: ${options.debounce}ms`));
  if (options.mode === 'browser') {
    console.log(chalk.gray(`  URL: ${options.url}`));
  }
  console.log('');

  // Platform check for system mode or non-page capture
  if (options.mode === 'system' || options.capture !== 'page') {
    const platformInfo = detectPlatform();
    printPlatformWarnings(platformInfo);
  }

  // Validate: page capture only works in browser mode
  if (options.capture === 'page' && options.mode === 'system') {
    console.log(chalk.red('  Error: --capture page is only available in browser mode.'));
    console.log(chalk.yellow('  Use --capture window or --capture desktop for system mode.'));
    process.exit(1);
  }

  const eventBus = new EventBus();
  const debouncer = new Debouncer(options.debounce);
  const captureManager = new CaptureManager(options);

  // Wire events: EventBus -> Debouncer -> CaptureManager
  eventBus.on('capture', (event: CaptureEvent) => {
    const result = debouncer.process(event);
    if (result) {
      captureManager.enqueue(result);
    }
  });

  // Trailing-edge debounced events (navigation, window-change)
  debouncer.onDebouncedNav((event: CaptureEvent) => {
    captureManager.enqueue(event);
  });

  // Select mode handler
  let modeHandler: ModeHandler;
  if (options.mode === 'browser') {
    modeHandler = new BrowserMode(options, eventBus, captureManager);
  } else {
    modeHandler = new SystemMode(options, eventBus);
  }

  // Graceful shutdown
  const shutdown = async () => {
    console.log('');
    console.log(chalk.yellow('  Shutting down...'));
    await modeHandler.stop();
    debouncer.dispose();
    await captureManager.dispose();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  // Start
  await modeHandler.start();
}
