import { chromium, Browser, BrowserContext, Page } from 'playwright';
import chalk from 'chalk';
import { AutoCaptureOptions, ModeHandler } from '../types.js';
import { EventBus } from '../events/event-bus.js';
import { CaptureManager } from '../capture/capture-manager.js';
import { PageCapture } from '../capture/page-capture.js';

export class BrowserMode implements ModeHandler {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private options: AutoCaptureOptions;
  private eventBus: EventBus;
  private captureManager: CaptureManager;

  constructor(options: AutoCaptureOptions, eventBus: EventBus, captureManager: CaptureManager) {
    this.options = options;
    this.eventBus = eventBus;
    this.captureManager = captureManager;
  }

  async start(): Promise<void> {
    console.log(chalk.blue('  Launching browser...'));

    this.browser = await chromium.launch({ headless: false });
    this.context = await this.browser.newContext();

    // Expose binding for click detection from injected JS
    await this.context.exposeBinding('__onCaptureClick', (source, data: { x: number; y: number; button: number; url: string }) => {
      this.eventBus.emitCapture('click', {
        x: data.x,
        y: data.y,
        button: data.button,
        url: data.url,
      });
    });

    // Inject click listener into all pages (capture phase to catch stopPropagation)
    await this.context.addInitScript(() => {
      document.addEventListener('mousedown', (e: MouseEvent) => {
        (window as any).__onCaptureClick({
          x: e.clientX,
          y: e.clientY,
          button: e.button,
          url: window.location.href,
        });
      }, { capture: true });
    });

    // Create initial page
    const page = await this.context.newPage();
    this.setupPageListeners(page);

    // Update PageCapture strategy with the current page
    const strategy = this.captureManager.getStrategy();
    if (strategy instanceof PageCapture) {
      strategy.setPage(page);
    }

    // Navigate to initial URL
    if (this.options.url !== 'about:blank') {
      console.log(chalk.blue(`  Navigating to ${this.options.url}`));
      await page.goto(this.options.url, { waitUntil: 'domcontentloaded' });
    }

    // Listen for new pages (tabs/popups)
    this.context.on('page', (newPage) => {
      console.log(chalk.gray('  New tab/popup detected'));
      this.setupPageListeners(newPage);
      const strategy = this.captureManager.getStrategy();
      if (strategy instanceof PageCapture) {
        strategy.setPage(newPage);
      }
    });

    console.log(chalk.green('  Browser mode active. Interact with the browser...'));
    console.log(chalk.gray('  Press Ctrl+C to stop.\n'));
  }

  private setupPageListeners(page: Page): void {
    page.on('framenavigated', (frame) => {
      // Only track main frame navigations
      if (frame === page.mainFrame()) {
        const url = frame.url();
        if (url && url !== 'about:blank') {
          this.eventBus.emitCapture('navigation', { url });
        }
      }
    });

    // Update page reference when page becomes active
    page.on('focus', () => {
      const strategy = this.captureManager.getStrategy();
      if (strategy instanceof PageCapture) {
        strategy.setPage(page);
      }
    });
  }

  async stop(): Promise<void> {
    if (this.context) {
      await this.context.close().catch(() => {});
    }
    if (this.browser) {
      await this.browser.close().catch(() => {});
    }
  }
}
