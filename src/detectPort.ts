import { COMMON_PORTS, Framework, getFrameworkDefaultPort } from './detectFramework';
import { checkReachability } from './checkReachable';

export async function detectPort(framework: Framework, lanIp: string, protocol: string,
  explicitPort?: number, check = checkReachability) {
  const preferred = getFrameworkDefaultPort(framework);
  const ports = explicitPort !== undefined ? [explicitPort]
    : [...new Set([preferred, ...COMMON_PORTS])];
  for (const port of ports) {
    if (port === null) continue;
    const status = await check(port, lanIp, protocol);
    if (status.reachable || status.localhostBound) return { port, ...status };
  }
  const target = explicitPort ? ` on port ${explicitPort}` : ' on common ports';
  throw new Error(`No local ${protocol.slice(0, -1).toUpperCase()} server responded${target}. Check your server and --port or --url.`);
}
