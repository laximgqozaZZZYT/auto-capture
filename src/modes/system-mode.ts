import { uIOhook, UiohookMouseEvent } from 'uiohook-napi';
import chalk from 'chalk';
import { AutoCaptureOptions, ModeHandler } from '../types.js';
import { EventBus } from '../events/event-bus.js';

export class SystemMode implements ModeHandler {
  private options: AutoCaptureOptions;
  private eventBus: EventBus;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastWindowTitle: string = '';
  private lastWindowOwner: string = '';

  constructor(options: AutoCaptureOptions, eventBus: EventBus) {
    this.options = options;
    this.eventBus = eventBus;
  }

  async start(): Promise<void> {
    console.log(chalk.blue('  Starting system mode...'));

    // Register mouse click handler
    uIOhook.on('mousedown', (e: UiohookMouseEvent) => {
      this.eventBus.emitCapture('click', {
        x: e.x,
        y: e.y,
        button: e.button,
      });
    });

    // Start global hook
    uIOhook.start();

    // Start polling for window changes
    this.pollTimer = setInterval(async () => {
      try {
        const activeWindow = await import('active-win');
        const win = await activeWindow.default();
        if (win) {
          const title = win.title || '';
          const owner = win.owner?.name || '';
          if (title !== this.lastWindowTitle || owner !== this.lastWindowOwner) {
            if (this.lastWindowTitle !== '') {
              // Only emit after initial detection
              this.eventBus.emitCapture('window-change', {
                windowTitle: title,
                ownerName: owner,
                previousWindow: this.lastWindowTitle,
              });
            }
            this.lastWindowTitle = title;
            this.lastWindowOwner = owner;
          }
        }
      } catch {
        // Ignore polling errors
      }
    }, 500);

    console.log(chalk.green('  System mode active. Monitoring mouse clicks and window changes...'));
    console.log(chalk.gray('  Press Ctrl+C to stop.\n'));
  }

  async stop(): Promise<void> {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    try {
      uIOhook.stop();
    } catch {
      // Ignore stop errors
    }
  }
}
