import * as http from 'node:http';
import * as https from 'node:https';

// Probe only local interfaces. Never send the user's path, query or credentials.
export function responds(host: string, port: number, protocol: string): Promise<boolean> {
  return new Promise(resolve => {
    const client = protocol === 'https:' ? https : http;
    const req = client.request({
      host, port, method: 'HEAD', path: '/', agent: false,
      // Local dev certificates are often self-signed. This checks HTTP availability only.
      rejectUnauthorized: false,
    });
    const timer = setTimeout(() => finish(false), 1500);
    function finish(ok: boolean) {
      clearTimeout(timer);
      resolve(ok);
      req.destroy();
    }
    req.once('response', res => {
      res.resume();
      finish(true);
    });
    req.once('error', () => finish(false));
    req.end();
  });
}

export async function checkReachability(port: number, lanIp: string, protocol: string) {
  const [ipv4, ipv6, reachable] = await Promise.all(
    ['127.0.0.1', '::1', lanIp].map(host => responds(host, port, protocol))
  );
  return { reachable, localhostBound: !reachable && (ipv4 || ipv6) };
}
