import { networkInterfaces } from 'node:os';
import { isIP } from 'node:net';

export function getLocalIp(requested?: string, interfaces = networkInterfaces()): string {
  const candidates: { ip: string; score: number }[] = [];
  for (const [name, addresses] of Object.entries(interfaces)) {
    const virtual = /virtual|vmware|vbox|vethernet|docker|wsl|vpn|tailscale|wireguard|^(utun|tun|tap|wg|veth|br-)/i.test(name);
    for (const { address, internal } of addresses ?? []) {
      const family = isIP(address);
      if (internal || !family || /^(169\.254\.|127\.|fe[89ab]|::1$)/i.test(address)) continue;
      const privateIp = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|f[cd])/i.test(address);
      const score = (virtual ? -10 : 0) + (family === 4 ? 2 : 0) + (privateIp ? 1 : 0);
      candidates.push({ ip: address, score });
    }
  }
  if (requested !== undefined) {
    if (!candidates.some(c => c.ip === requested)) {
      throw new Error('--ip must be a LAN address assigned to this computer.');
    }
    return requested;
  }
  if (!candidates.length) throw new Error('No LAN address found. Connect to Wi-Fi or Ethernet.');
  return candidates.sort((a, b) => b.score - a.score)[0].ip;
}
