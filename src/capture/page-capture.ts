import { Page } from 'playwright';
import { CaptureEvent, CaptureStrategy } from '../types.js';

export class PageCapture implements CaptureStrategy {
  private page: Page | null = null;

  setPage(page: Page): void {
    this.page = page;
  }

  async capture(event: CaptureEvent, filePath: string): Promise<void> {
    if (!this.page) {
      throw new Error('No Playwright page available for capture');
    }
    await this.page.screenshot({ path: filePath, fullPage: false });
  }

  async dispose(): Promise<void> {
    this.page = null;
  }
}
