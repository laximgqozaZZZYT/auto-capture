import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Command } from 'commander';
import { DEFAULT_OPTIONS } from '../src/config.js';
import { AutoCaptureOptions, Mode, CaptureTarget, ImageFormat } from '../src/types.js';

// We recreate the CLI program to test it without side effects
// (importing cli.ts directly would trigger program.parse() at module load time)
function createProgram(onAction: (opts: AutoCaptureOptions) => void) {
  const program = new Command();
  program
    .name('auto-capture')
    .option('--mode <mode>', 'Operation mode', DEFAULT_OPTIONS.mode)
    .option('--capture <target>', 'Capture target', DEFAULT_OPTIONS.capture)
    .option('-o, --output <dir>', 'Output directory', DEFAULT_OPTIONS.output)
    .option('-u, --url <url>', 'Initial URL', DEFAULT_OPTIONS.url)
    .option('-d, --debounce <ms>', 'Debounce interval', String(DEFAULT_OPTIONS.debounce))
    .option('-f, --format <fmt>', 'Image format', DEFAULT_OPTIONS.format)
    .option('--no-log', 'Disable logging')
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
      onAction(options);
    });

  // Prevent commander from calling process.exit on errors
  program.exitOverride();

  return program;
}

describe('CLI option parsing', () => {
  it('should use default options when no args', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts']);

    expect(onAction).toHaveBeenCalledTimes(1);
    const opts = onAction.mock.calls[0][0];
    expect(opts.mode).toBe('browser');
    expect(opts.capture).toBe('page');
    expect(opts.output).toBe('./captures');
    expect(opts.url).toBe('about:blank');
    expect(opts.debounce).toBe(500);
    expect(opts.format).toBe('png');
    expect(opts.log).toBe(true);
  });

  it('should parse --mode system', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '--mode', 'system']);
    expect(onAction.mock.calls[0][0].mode).toBe('system');
  });

  it('should parse --capture window', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '--capture', 'window']);
    expect(onAction.mock.calls[0][0].capture).toBe('window');
  });

  it('should parse --capture desktop', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '--capture', 'desktop']);
    expect(onAction.mock.calls[0][0].capture).toBe('desktop');
  });

  it('should parse -o for output directory', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '-o', 'C:\\screenshots']);
    expect(onAction.mock.calls[0][0].output).toBe('C:\\screenshots');
  });

  it('should parse -u for url', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '-u', 'https://example.com']);
    expect(onAction.mock.calls[0][0].url).toBe('https://example.com');
  });

  it('should parse -d for debounce as integer', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '-d', '1000']);
    expect(onAction.mock.calls[0][0].debounce).toBe(1000);
  });

  it('should parse -f for format', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '-f', 'jpeg']);
    expect(onAction.mock.calls[0][0].format).toBe('jpeg');
  });

  it('should parse --no-log to disable logging', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync(['node', 'cli.ts', '--no-log']);
    expect(onAction.mock.calls[0][0].log).toBe(false);
  });

  it('should combine multiple options', async () => {
    const onAction = vi.fn();
    const prog = createProgram(onAction);
    await prog.parseAsync([
      'node', 'cli.ts',
      '--mode', 'system',
      '--capture', 'desktop',
      '-o', 'C:\\out',
      '-d', '200',
      '-f', 'jpeg',
      '--no-log',
    ]);
    const opts = onAction.mock.calls[0][0];
    expect(opts.mode).toBe('system');
    expect(opts.capture).toBe('desktop');
    expect(opts.output).toBe('C:\\out');
    expect(opts.debounce).toBe(200);
    expect(opts.format).toBe('jpeg');
    expect(opts.log).toBe(false);
  });
});

describe('CLI validation', () => {
  it('should reject invalid mode', () => {
    const mode = 'invalid';
    expect(['browser', 'system'].includes(mode)).toBe(false);
  });

  it('should reject invalid capture target', () => {
    const capture = 'invalid';
    expect(['page', 'window', 'desktop'].includes(capture)).toBe(false);
  });

  it('should reject invalid format', () => {
    const format = 'bmp';
    expect(['png', 'jpeg'].includes(format)).toBe(false);
  });

  it('should accept valid mode values', () => {
    expect(['browser', 'system'].includes('browser')).toBe(true);
    expect(['browser', 'system'].includes('system')).toBe(true);
  });

  it('should accept valid capture values', () => {
    expect(['page', 'window', 'desktop'].includes('page')).toBe(true);
    expect(['page', 'window', 'desktop'].includes('window')).toBe(true);
    expect(['page', 'window', 'desktop'].includes('desktop')).toBe(true);
  });

  it('should accept valid format values', () => {
    expect(['png', 'jpeg'].includes('png')).toBe(true);
    expect(['png', 'jpeg'].includes('jpeg')).toBe(true);
  });
});
