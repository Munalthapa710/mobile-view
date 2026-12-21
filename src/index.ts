import { spawn } from 'node:child_process';
import { getLocalIp } from './getLocalIp';
import { detectFramework, Framework } from './detectFramework';
import { detectPort } from './detectPort';
import { generateQr } from './generateQr';
import {
  printHeader, printInfo, printQrLabel, printTips, printWarning,
  printSuccess, printJson, getFrameworkSuggestion, viteCommand,
} from './messages';

export interface CliOptions {
  port?: number;
  url?: string;
  framework?: Framework;
  ip?: string;
  copy?: boolean;
  json?: boolean;
  noQr?: boolean;
  verbose?: boolean;
}

export function parseLocalUrl(input: string, lanIp: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error('Invalid URL. Example: http://localhost:5173/');
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port === '0') {
    throw new Error('Use an HTTP or HTTPS URL without credentials and with a nonzero port.');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (!['localhost', '127.0.0.1', '0.0.0.0', '::1', '::', lanIp].includes(host)) {
    throw new Error('Use localhost or the selected LAN address in --url.');
  }
  return url;
}

export function phoneAddress(local: URL, ip: string): string {
  const url = new URL(local.href);
  url.hostname = ip.includes(':') ? `[${ip}]` : ip;
  return url.href;
}

export async function run(options: CliOptions): Promise<void> {
  const framework = options.framework ?? detectFramework(process.cwd());
  const lanIp = getLocalIp(options.ip);
  const url = options.url === undefined ? undefined : parseLocalUrl(options.url, lanIp);
  const protocol = url?.protocol ?? 'http:';
  const explicit = url ? Number(url.port || (protocol === 'https:' ? 443 : 80)) : options.port;
  if (options.verbose) {
    console.error(`[verbose] framework=${framework ?? 'unknown'} ip=${lanIp} port=${explicit ?? 'auto'} protocol=${protocol}`);
  }
  const status = await detectPort(framework, lanIp, protocol, explicit);
  const local = url ?? new URL(`http://localhost:${status.port}`);
  const phoneUrl = phoneAddress(local, lanIp);
  const localUrl = local.href;

  if (!status.reachable && !options.json) {
    const hint = getFrameworkSuggestion(framework)
      ?? `Bind the server to ${lanIp}. For Vite: ${viteCommand(lanIp)}`;
    throw new Error(`Port ${status.port} responds on localhost only. Restart the dev server on a trusted network: ${hint}`);
  }
  if (options.copy && status.reachable) {
    try {
      await copyToClipboard(phoneUrl);
      if (!options.json && !options.noQr) printSuccess('Phone URL copied to clipboard!');
    } catch {
      printWarning('Clipboard unavailable. Copy the phone URL manually.');
    }
  }
  if (options.json) {
    printJson({ framework, localUrl, phoneUrl, lanIp, ...status });
    return;
  }
  if (options.noQr) {
    console.log(phoneUrl);
    return;
  }
  printHeader();
  printInfo(framework, localUrl, phoneUrl);
  printQrLabel();
  generateQr(phoneUrl);
  printTips(framework);
}

function copyToClipboard(text: string): Promise<void> {
  const command = process.platform === 'win32' ? 'clip.exe'
    : process.platform === 'darwin' ? 'pbcopy'
    : process.env.WAYLAND_DISPLAY ? 'wl-copy' : 'xclip';
  return new Promise((resolve, reject) => {
    const args = command === 'xclip' ? ['-selection', 'clipboard'] : [];
    const proc = spawn(command, args, { stdio: ['pipe', 'ignore', 'ignore'] });
    proc.once('error', reject);
    proc.stdin.once('error', reject);
    proc.once('close', code => code === 0 ? resolve() : reject(new Error('Clipboard failed')));
    proc.stdin.end(text);
  });
}
