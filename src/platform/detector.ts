import chalk from 'chalk';
import { PlatformInfo } from '../types.js';
import { checkLinuxTools } from './linux.js';
import { checkWindowsTools } from './windows.js';

export function detectPlatform(): PlatformInfo {
  const platform = process.platform;

  switch (platform) {
    case 'linux':
      return checkLinuxTools();
    case 'win32':
      return checkWindowsTools();
    default:
      return {
        platform,
        hasScreenshotTool: false,
        hasWindowTool: false,
        warnings: [`Unsupported platform: ${platform}. Desktop/window capture may not work.`],
      };
  }
}

export function printPlatformWarnings(info: PlatformInfo): void {
  for (const warning of info.warnings) {
    console.log(chalk.yellow(`  Warning: ${warning}`));
  }
}
