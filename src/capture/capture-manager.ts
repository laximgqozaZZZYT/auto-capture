import path from 'node:path';
import { mkdirSync } from 'node:fs';
import { AutoCaptureOptions, CaptureEvent, CaptureResult, CaptureStrategy } from '../types.js';
import { generateFilename } from '../utils/naming.js';
import { Logger } from '../logger/logger.js';
import { PageCapture } from './page-capture.js';
import { WindowCapture } from './window-capture.js';
import { DesktopCapture } from './desktop-capture.js';

export class CaptureManager {
  private strategy: CaptureStrategy;
  private logger: Logger;
  private options: AutoCaptureOptions;
  private queue: Promise<void> = Promise.resolve();
  private captureCount = 0;

  constructor(options: AutoCaptureOptions) {
    this.options = options;
    mkdirSync(options.output, { recursive: true });

    // Select strategy
    switch (options.capture) {
      case 'page':
        this.strategy = new PageCapture();
        break;
      case 'window':
        this.strategy = new WindowCapture();
        break;
      case 'desktop':
        this.strategy = new DesktopCapture();
        break;
    }

    this.logger = new Logger(options.output, options.mode, options.capture, options.log);
  }

  getStrategy(): CaptureStrategy {
    return this.strategy;
  }

  // Enqueue a capture - ensures captures are serialized
  enqueue(event: CaptureEvent): void {
    this.queue = this.queue.then(() => this.execute(event)).catch((err) => {
      console.error(`  Capture failed: ${err instanceof Error ? err.message : err}`);
    });
  }

  private async execute(event: CaptureEvent): Promise<void> {
    // For navigation events, wait a bit for the page to stabilize
    if (event.type === 'navigation') {
      await new Promise(resolve => setTimeout(resolve, 300));
    }

    this.captureCount++;
    const filename = generateFilename(event.type, this.options.format);
    const filePath = path.join(this.options.output, filename);

    await this.strategy.capture(event, filePath);

    const result: CaptureResult = {
      id: this.captureCount,
      timestamp: event.timestamp,
      eventType: event.type,
      filePath,
      metadata: event.metadata,
    };

    this.logger.log(result);
  }

  async dispose(): Promise<void> {
    // Wait for pending captures
    await this.queue;
    this.logger.printSummary();
    await this.logger.close();
    await this.strategy.dispose();
  }
}
