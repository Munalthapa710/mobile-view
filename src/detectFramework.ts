import * as fs from 'node:fs';
import * as path from 'node:path';

export type Framework = 'vite' | 'next' | 'cra' | null;

const FRAMEWORK_PORTS: Record<NonNullable<Framework>, number> = {
  vite: 5173,
  next: 3000,
  cra: 3000,
};

export function detectFramework(cwd: string): Framework {
  const pkgPath = path.join(cwd, 'package.json');
  let pkg: Record<string, any>;
  try {
    pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8').replace(/^\uFEFF/, ''));
    if (!pkg || typeof pkg !== 'object') return null;
  } catch {
    return null;
  }

  const deps = {
    ...(pkg.dependencies || {}),
    ...(pkg.devDependencies || {}),
  };

  if (deps.vite) return 'vite';
  if (deps.next) return 'next';
  if (deps['react-scripts']) return 'cra';

  return null;
}

export function getFrameworkDefaultPort(framework: Framework): number | null {
  if (!framework) return null;
  return FRAMEWORK_PORTS[framework] ?? null;
}

export const COMMON_PORTS = [5173, 3000, 8080, 5000, 8000];
