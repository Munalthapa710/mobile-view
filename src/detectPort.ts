import * as net from 'node:net';
import { COMMON_PORTS } from './detectFramework';

export function isPortReachable(port: number, host: string = '127.0.0.1', timeout: number = 1500): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let resolved = false;

    const done = (result: boolean) => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        resolve(result);
      }
    };

    socket.setTimeout(timeout);
    socket.on('connect', () => done(true));
    socket.on('timeout', () => done(false));
    socket.on('error', () => done(false));

    socket.connect(port, host);
  });
}

export async function scanCommonPorts(): Promise<number | null> {
  for (const port of COMMON_PORTS) {
    const reachable = await isPortReachable(port);
    if (reachable) return port;
  }
  return null;
}
