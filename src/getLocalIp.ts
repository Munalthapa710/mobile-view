import * as os from 'node:os';

export function getLocalIp(): string | null {
  const interfaces = os.networkInterfaces();

  const candidates: { ip: string; netmask: string | undefined }[] = [];

  for (const name of Object.keys(interfaces)) {
    const addrs = interfaces[name];
    if (!addrs) continue;

    for (const addr of addrs) {
      if (addr.family === 'IPv4' && !addr.internal) {
        candidates.push({ ip: addr.address, netmask: addr.netmask });
      }
    }
  }

  if (candidates.length === 0) {
    return null;
  }

  const commonPrefixes = ['192.168.', '10.', '172.'];
  const scored = candidates.map((c) => {
    let score = 0;
    for (const prefix of commonPrefixes) {
      if (c.ip.startsWith(prefix)) {
        score++;
      }
    }
    if (c.netmask) {
      const parts = c.netmask.split('.').map(Number);
      const bits = parts.reduce((acc, p) => acc + p.toString(2).split('1').length - 1, 0);
      if (bits >= 24) score += 2;
    }
    return { ip: c.ip, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored[0].ip;
}
