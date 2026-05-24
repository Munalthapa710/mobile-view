import { isPortReachable } from './detectPort';

export interface ReachabilityResult {
  reachable: boolean;
  localhostBound: boolean;
}

export async function checkReachability(port: number, lanIp?: string): Promise<ReachabilityResult> {
  const localReachable = await isPortReachable(port, '127.0.0.1');
  if (!localReachable) {
    return { reachable: false, localhostBound: false };
  }

  if (!lanIp) {
    return { reachable: true, localhostBound: false };
  }

  const lanReachable = await isPortReachable(port, lanIp);
  const localhostBound = !lanReachable;

  return { reachable: true, localhostBound };
}
