import { Command } from 'commander';
import { DEFAULT_OPTIONS } from './config.js';
import { AutoCaptureOptions, Mode, CaptureTarget, ImageFormat } from './types.js';
import { startAutoCapture } from './index.js';

const program = new Command();

program
  .name('auto-capture')
  .description('Automatic screenshot tool - captures on click and navigation events')
  .option('--mode <mode>', 'Operation mode: "browser" | "system"', DEFAULT_OPTIONS.mode)
  .option('--capture <target>', 'Capture target: "page" | "window" | "desktop"', DEFAULT_OPTIONS.capture)
  .option('-o, --output <dir>', 'Output directory', DEFAULT_OPTIONS.output)
  .option('-u, --url <url>', 'Initial URL (browser mode)', DEFAULT_OPTIONS.url)
  .option('-d, --debounce <ms>', 'Debounce interval in ms', String(DEFAULT_OPTIONS.debounce))
  .option('-f, --format <fmt>', 'Image format: "png" | "jpeg"', DEFAULT_OPTIONS.format)
  .option('--no-log', 'Disable metadata logging')
  .action((opts) => {
    const options: AutoCaptureOptions = {
      mode: opts.mode as Mode,
      capture: opts.capture as CaptureTarget,
      output: opts.output,
      url: opts.url,
      debounce: parseInt(opts.debounce, 10),
      format: opts.format as ImageFormat,
      log: opts.log !== false,
    };

    // Validate mode
    if (!['browser', 'system'].includes(options.mode)) {
      console.error(`Invalid mode: ${options.mode}. Use "browser" or "system".`);
      process.exit(1);
    }

    // Validate capture target
    if (!['page', 'window', 'desktop'].includes(options.capture)) {
      console.error(`Invalid capture target: ${options.capture}. Use "page", "window", or "desktop".`);
      process.exit(1);
    }

    // Validate format
    if (!['png', 'jpeg'].includes(options.format)) {
      console.error(`Invalid format: ${options.format}. Use "png" or "jpeg".`);
      process.exit(1);
    }

    startAutoCapture(options).catch((err) => {
      console.error('Fatal error:', err);
      process.exit(1);
    });
  });

program.parse();
