import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type * as ng from '@angular/compiler';
import type * as typescript from 'typescript';

export type Ng = typeof ng;
export type Ts = typeof typescript;

export interface Parsers {
  ng: Ng;
  ts: Ts;
}

/**
 * The workspace's own Angular compiler and TypeScript: the versions its templates are written for,
 * and the only copies there are — the library does not ship either. They are resolved from the
 * workspace first, because a strict package manager does not let this package see them.
 */
export async function loadParsers(root: string): Promise<Parsers> {
  return {
    ng: await importEsm<Ng>(pathToFileURL(locate('@angular/compiler', root)).href),
    ts: createRequire(__filename)(locate('typescript', root)) as Ts,
  };
}

function locate(name: string, root: string): string {
  const bases = [
    path.join(root, 'package.json'),
    path.join(process.cwd(), 'package.json'),
    __filename,
  ];
  for (const base of bases) {
    try {
      return createRequire(base).resolve(name);
    } catch {
      // Not visible from here: try the next one.
    }
  }
  throw new Error(
    `migrate-primeng needs "${name}", and this workspace does not have it installed.`,
  );
}

/** tsc turns `import()` into `require()` in a CommonJS file, and the compiler is an ES module. */
const importEsm = new Function('url', 'return import(url)') as <T>(url: string) => Promise<T>;
