import { createWriteStream, WriteStream, mkdirSync } from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { CaptureResult, LogEntry, Mode, CaptureTarget } from '../types.js';

export class Logger {
  private stream: WriteStream | null = null;
  private logPath: string;
  private entries: LogEntry[] = [];
  private enabled: boolean;
  private mode: Mode;
  private captureTarget: CaptureTarget;

  constructor(outputDir: string, mode: Mode, captureTarget: CaptureTarget, enabled: boolean = true) {
    this.logPath = path.join(outputDir, 'capture-log.jsonl');
    this.enabled = enabled;
    this.mode = mode;
    this.captureTarget = captureTarget;

    if (enabled) {
      mkdirSync(outputDir, { recursive: true });
      this.stream = createWriteStream(this.logPath, { flags: 'a' });
    }
  }

  log(result: CaptureResult): void {
    const entry: LogEntry = {
      id: result.id,
      timestamp: new Date(result.timestamp).toISOString(),
      eventType: result.eventType,
      screenshotFile: result.filePath,
      mode: this.mode,
      capture: this.captureTarget,
      metadata: result.metadata,
    };

    this.entries.push(entry);

    if (this.stream) {
      this.stream.write(JSON.stringify(entry) + '\n');
    }

    // Console output
    const icon = result.eventType === 'click' ? '[click]' :
                 result.eventType === 'navigation' ? '[nav]' : '[win]';
    console.log(
      chalk.green(`  ${icon}`) +
      chalk.gray(` #${result.id} `) +
      chalk.white(path.basename(result.filePath)) +
      (result.metadata.url ? chalk.gray(` ${result.metadata.url}`) : '') +
      (result.metadata.windowTitle ? chalk.gray(` ${result.metadata.windowTitle}`) : '')
    );
  }

  printSummary(): void {
    console.log('');
    console.log(chalk.bold('--- Capture Summary ---'));
    console.log(chalk.white(`  Total captures: ${this.entries.length}`));
    const clicks = this.entries.filter(e => e.eventType === 'click').length;
    const navs = this.entries.filter(e => e.eventType === 'navigation').length;
    const wins = this.entries.filter(e => e.eventType === 'window-change').length;
    if (clicks > 0) console.log(chalk.white(`  Click events:  ${clicks}`));
    if (navs > 0) console.log(chalk.white(`  Navigation events: ${navs}`));
    if (wins > 0) console.log(chalk.white(`  Window changes: ${wins}`));
    if (this.enabled) {
      console.log(chalk.gray(`  Log: ${this.logPath}`));
    }
    console.log('');
  }

  async close(): Promise<void> {
    if (this.stream) {
      return new Promise((resolve) => {
        this.stream!.end(() => resolve());
      });
    }
  }
}
