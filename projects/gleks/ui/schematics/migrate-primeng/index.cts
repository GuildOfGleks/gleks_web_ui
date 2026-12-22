// Runs inside the Angular CLI of the app being migrated; see `ng-add` for why the packages it needs
// are not dependencies of this one.
import type { DirEntry, Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { leftovers } from './leftovers.cjs';
import { loadParsers } from './parsers.cjs';
import { Report } from './report.cjs';
import { ruleSet } from './rules/index.cjs';
import { ServicePlan } from './services.cjs';
import type { Schema } from './schema.cjs';
import { SourceFile, type Files, type Waiting } from './source.cjs';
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
    const plan = new ServicePlan();
    const rules = ruleSet(names, plan);
    const parsers = await loadParsers(process.cwd());
    const report = new Report();
    const done = new Map<string, Template | null>();
    const shared = new Set<Template>();
    const files: Files = {
      read: (path) => (tree.exists(path) ? tree.readText(path) : null),
      write: (path, content) => tree.overwrite(path, content),
    };

    const start = `/${(options.path ?? '').replaceAll('\\', '/').replace(/^\.?\/+|\/+$/g, '')}`;
    const all = [...sources(tree.getDir(start))];
    const paths = all.filter((path) => /\.(ts|html)$/.test(path));
    const everything = start === '/' || start === '/src';
    if (everything && (!names.length || names.includes('service'))) {
      for (const path of paths) plan.scan(tree.readText(path));
      plan.settle();
    }
    const isRoot = (text: string): boolean =>
      [...plan.roots].some((name) => new RegExp(`\\bclass ${name}\\b`).test(text));
    const classes = paths
      .filter((path) => path.endsWith('.ts'))
      .map((path) => ({ path, text: tree.readText(path) }))
      .filter(({ text }) => text.includes('@Component') || /['"]primeng\//.test(text))
      .map((entry) => ({ ...entry, root: isRoot(entry.text) }))
      // The root last: it gets the outlets the rest turned out to need.
      .sort((a, b) => Number(a.root) - Number(b.root));
    let waiting: Waiting[] = [];
    const shell = { files, parsers, rules, report, done, shared, plan, waiting };
    for (const { path, text } of classes) new SourceFile(path, text, shell).migrate();
    for (const path of paths) {
      if (!waiting.length) break;
      const text = path.endsWith('.ts') ? tree.readText(path) : '';
      if (!text.includes('@NgModule')) continue;
      const met = new SourceFile(path, text, shell).provide(waiting);
      waiting = waiting.filter((component) => !met.includes(component));
    }
    for (const { unmet } of waiting) unmet();
    if (report.total) leftovers(all, { ts: parsers.ts, files, report });
    if (plan.moving.size && !plan.placed) {
      report.add({
        kind: 'todo',
        file: start,
        line: 1,
        subject: 'outlets',
        message:
          'the root component was not found: put one <gog-toast-container /> and one <gog-dynamic-dialog /> in its template',
      });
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
    if (/\.(ts|html|css|scss|sass|less)$/.test(file) && !file.endsWith('.d.ts')) {
      yield dir.path === '/' ? `/${file}` : `${dir.path}/${file}`;
    }
  }
  for (const sub of dir.subdirs) if (!SKIP.has(sub)) yield* sources(dir.dir(sub));
}
