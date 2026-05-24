import * as childProcess from 'node:child_process';
import * as path from 'node:path';
import { getLocalIp } from './getLocalIp';
import { detectFramework, getFrameworkDefaultPort, COMMON_PORTS } from './detectFramework';
import { scanCommonPorts, isPortReachable } from './detectPort';
import { generateQr } from './generateQr';
import { checkReachability } from './checkReachable';
import {
  printHeader,
  printInfo,
  printQrLabel,
  printTips,
  printError,
  printWarning,
  printSuccess,
  printJson,
  getFrameworkSuggestion,
} from './messages';

export interface CliOptions {
  port?: number;
  url?: string;
  framework?: string;
  copy?: boolean;
  json?: boolean;
  noQr?: boolean;
  verbose?: boolean;
}

export async function run(options: CliOptions): Promise<void> {
  const cwd = process.cwd();
  const verbose = options.verbose ?? false;

  const log = (msg: string) => { if (verbose) console.error(`[verbose] ${msg}`); };

  log(`cwd: ${cwd}`);
  log(`options: ${JSON.stringify(options)}`);

  let port: number | null = null;
  let framework = options.framework
    ? (options.framework as 'vite' | 'next' | 'cra' | null)
    : detectFramework(cwd);

  log(`detected framework: ${framework}`);

  if (options.url) {
    try {
      const parsed = new URL(options.url);
      port = parseInt(parsed.port, 10) || null;
      if (!port) {
        if (parsed.protocol === 'https:') port = 443;
        else port = 80;
      }
    } catch {
      printError(`Invalid URL: ${options.url}`);
      process.exit(1);
    }
  } else if (options.port) {
    port = options.port;
  } else if (framework) {
    port = getFrameworkDefaultPort(framework);
  }

  log(`resolved port: ${port}`);

  if (!port) {
    log('no port specified, scanning common ports...');
    port = await scanCommonPorts();
  }

  if (!port) {
    printError('Could not detect a running dev server port.');
    printWarning('Make sure your dev server is running, then try:');
    console.log(`  ${'npx web-phone-preview --port 5173'}`);
    console.log();
    printWarning('Or let the dev server bind to all network interfaces:');
    if (framework) {
      const cmd = getFrameworkSuggestion(framework);
      if (cmd) {
        console.log(`  ${cmd}`);
      }
    } else {
      console.log(`  ${'npm run dev -- --host 0.0.0.0'}`);
    }
    process.exit(1);
  }

  log(`checking reachability on port ${port}...`);

  const localReachable = await isPortReachable(port);
  if (!localReachable) {
    printError(`Port ${port} is not reachable on localhost.`);
    printWarning('Make sure your dev server is running. For example:');
    if (framework) {
      const cmd = getFrameworkSuggestion(framework);
      if (cmd) {
        console.log(`  ${cmd}`);
      }
    } else {
      console.log(`  ${'npm run dev'}`);
    }
    process.exit(1);
  }

  const lanIp = getLocalIp();

  if (!lanIp) {
    printError('Could not detect a LAN IP address.');
    printWarning('Make sure you are connected to a Wi-Fi or wired network.');
    printWarning('Your dev server will not be accessible from your phone without a network connection.');
    process.exit(1);
  }

  log(`detected LAN IP: ${lanIp}`);

  const localUrl = `http://localhost:${port}`;
  const phoneUrl = `http://${lanIp}:${port}`;

  const reachability = await checkReachability(port, lanIp);

  if (options.json) {
    printJson({
      framework,
      localUrl,
      phoneUrl,
      port,
      lanIp,
      reachable: reachability.reachable,
      localhostBound: reachability.localhostBound,
    });
    return;
  }

  printHeader();
  printInfo(framework, localUrl, phoneUrl);

  if (reachability.localhostBound) {
    printWarning('Your dev server appears to be bound only to localhost.');
    printWarning('Your phone may not be able to connect. Try:');
    if (framework) {
      const cmd = getFrameworkSuggestion(framework);
      if (cmd) {
        console.log(`  ${cmd}`);
      }
    } else {
      console.log(`  ${'npm run dev -- --host 0.0.0.0'}`);
    }
    console.log();
  }

  if (!options.noQr) {
    printQrLabel();
    generateQr(phoneUrl);
  } else {
    printSuccess(`Phone URL: ${phoneUrl}`);
  }

  if (options.copy) {
    try {
      await copyToClipboard(phoneUrl);
      printSuccess('Phone URL copied to clipboard!');
    } catch {
      printWarning('Could not copy to clipboard. Install xclip (Linux) or use pbcopy (macOS).');
    }
  }

  printTips(framework);
}

async function copyToClipboard(text: string): Promise<void> {
  const platform = process.platform;
  return new Promise((resolve, reject) => {
    if (platform === 'win32') {
      const proc = childProcess.spawn('clip', [], { shell: true });
      proc.stdin.write(text);
      proc.stdin.end();
      proc.on('close', (code) => code === 0 ? resolve() : reject(new Error('clip failed')));
      proc.on('error', reject);
    } else if (platform === 'darwin') {
      const proc = childProcess.spawn('pbcopy', []);
      proc.stdin.write(text);
      proc.stdin.end();
      proc.on('close', (code) => code === 0 ? resolve() : reject(new Error('pbcopy failed')));
      proc.on('error', reject);
    } else {
      const proc = childProcess.spawn('xclip', ['-selection', 'clipboard'], { shell: false });
      proc.stdin.write(text);
      proc.stdin.end();
      proc.on('close', (code) => code === 0 ? resolve() : reject(new Error('xclip failed')));
      proc.on('error', reject);
    }
  });
}
