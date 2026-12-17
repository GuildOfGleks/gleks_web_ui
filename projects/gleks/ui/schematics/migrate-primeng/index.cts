// Runs inside the Angular CLI of the app being migrated; see `ng-add` for why the packages it needs
// are not dependencies of this one.
import type { DirEntry, Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { loadParsers } from './parsers.cjs';
import { Report } from './report.cjs';
import { ruleSet } from './rules/index.cjs';
import type { Schema } from './schema.cjs';
import { SourceFile, type Files } from './source.cjs';
import type { Template } from './template.cjs';

const SKIP = new Set(['node_modules', 'dist', '.git', '.angular', 'coverage', 'out-tsc']);

/**
 * Rewrites PrimeNG's components in an app's templates as this library's. What it cannot convert it
 * leaves working and says so, in a `TODO(gog-migrate)` comment and in a report.
 */
export function migratePrimeng(options: Schema): Rule {
  return async (tree: Tree, context: SchematicContext) => {
    const names = (options.components ?? '')
      .split(',')
      .map((name) => name.trim().toLowerCase())
      .filter(Boolean);
    const rules = ruleSet(names);
    const parsers = await loadParsers(process.cwd());
    const report = new Report();
    const done = new Map<string, Template | null>();
    const files: Files = {
      read: (path) => (tree.exists(path) ? tree.readText(path) : null),
      write: (path, content) => tree.overwrite(path, content),
    };

    const start = `/${(options.path ?? '').replaceAll('\\', '/').replace(/^\.?\/+|\/+$/g, '')}`;
    for (const path of sources(tree.getDir(start))) {
      const text = tree.readText(path);
      if (!text.includes('@Component')) continue;
      new SourceFile(path, text, { files, parsers, rules, report, done }).migrate();
    }

    if (!report.total && !report.entries.length) {
      context.logger.info('migrate-primeng: nothing here uses PrimeNG.');
      return;
    }
    const name = options.report || 'gog-migration-report.md';
    const content = report.toMarkdown();
    if (tree.exists(name)) tree.overwrite(name, content);
    else tree.create(name, content);
    context.logger.info(
      `migrate-primeng: converted ${report.total} elements in ${report.files.size} files. ` +
        `${report.of('todo').length} places need a person and ${report.of('left').length} were left: see ${name}.`,
    );
  };
}

function* sources(dir: DirEntry): Generator<string> {
  for (const file of dir.subfiles) {
    if (file.endsWith('.ts') && !file.endsWith('.spec.ts') && !file.endsWith('.d.ts')) {
      yield dir.path === '/' ? `/${file}` : `${dir.path}/${file}`;
    }
  }
  for (const sub of dir.subdirs) if (!SKIP.has(sub)) yield* sources(dir.dir(sub));
}
