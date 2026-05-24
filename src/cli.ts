#!/usr/bin/env node
import { Command } from 'commander';
import { run } from './index';

const program = new Command();

program
  .name('web-phone-preview')
  .description('Generate a QR code for your local dev server to preview on mobile')
  .version('1.0.0')
  .option('-p, --port <number>', 'specify the port your dev server is running on', parseInt)
  .option('-u, --url <url>', 'specify the full local URL (e.g. http://localhost:3000)')
  .option('-f, --framework <name>', 'specify the framework: vite, next, cra')
  .option('--copy', 'copy the phone URL to clipboard')
  .option('--json', 'output result as JSON')
  .option('--no-qr', 'only print the phone URL, no QR code')
  .option('-v, --verbose', 'enable verbose debug output')
  .allowExcessArguments(false)
  .parse(process.argv);

const raw = program.opts();

const options = {
  ...raw,
  noQr: raw.qr === false,
};

run(options).catch((err: Error) => {
  console.error(err.message);
  process.exit(1);
});
