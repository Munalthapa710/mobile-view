#!/usr/bin/env node
import { Command, InvalidArgumentError, Option } from 'commander';
import { run } from './index';

const program = new Command();

program
  .name('web-phone-preview')
  .description('Generate a QR code for your local dev server to preview on mobile')
  .version(require('../package.json').version)
  .addOption(new Option('-p, --port <number>', 'dev server port').conflicts('url').argParser(value => {
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
      throw new InvalidArgumentError('Expected a port from 1 to 65535.');
    }
    return Number(value);
  }))
  .option('-u, --url <url>', 'specify the full local URL (e.g. http://localhost:3000)')
  .addOption(new Option('-f, --framework <name>', 'specify the framework').choices(['vite', 'next', 'cra']))
  .option('--ip <address>', 'select a LAN address assigned to this computer')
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
  console.error(err instanceof Error ? err.message : String(err));
  process.exitCode = 1;
});
