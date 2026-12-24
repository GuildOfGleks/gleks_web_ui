// See ng-add/index.cts for why the two `@angular-devkit`/`@schematics` packages are not dependencies.
import { chain, type Rule, type SchematicContext, type Tree } from '@angular-devkit/schematics';
import { addDependency, ExistingBehavior } from '@schematics/angular/utility';
import { getDependency } from '@schematics/angular/utility/dependency';
import { updateWorkspace } from '@schematics/angular/utility/workspace';
import type { Schema } from './schema.cjs';

const ENGINE = 'pdfjs-dist';
/** What the library's `peerDependencies` ask for. `index.spec.cts` holds the two together. */
const VERSION = '^4.10.38';
/** 4.10 and later in that major. */
const SUPPORTED = /^[\^~]?4\.(1\d|[2-9]\d)\./;

/** What the engine loads by address while it works: its worker, character maps and stand-in fonts. */
const ASSETS = [
  {
    glob: 'pdf.worker.min.mjs',
    input: `node_modules/${ENGINE}/legacy/build`,
    output: 'pdfjs',
  },
  { glob: '**/*', input: `node_modules/${ENGINE}/cmaps`, output: 'pdfjs/cmaps' },
  { glob: '**/*', input: `node_modules/${ENGINE}/standard_fonts`, output: 'pdfjs/standard_fonts' },
];

export function pdfViewer(options: Schema): Rule {
  return chain([engine, assets(options)]);
}

/** An engine that is already there is somebody's choice, and is not replaced behind their back. */
function engine(tree: Tree, context: SchematicContext): Rule {
  const version = getDependency(tree, ENGINE)?.version;
  if (version && !SUPPORTED.test(version)) {
    context.logger.warn(
      `@guildofgleks/ui: package.json has ${ENGINE} "${version}", and gog-pdf-viewer works only with "${VERSION}". ` +
        'It was left as it is.',
    );
  }
  return addDependency(ENGINE, VERSION, { existing: ExistingBehavior.Skip });
}

function assets(options: Schema): Rule {
  return (_tree: Tree, context: SchematicContext) =>
    updateWorkspace((workspace) => {
      const names = options.project
        ? [options.project]
        : [...workspace.projects.keys()].filter(
            (name) => workspace.projects.get(name)?.extensions['projectType'] === 'application',
          );
      let found = false;
      for (const name of names) {
        const build = workspace.projects.get(name)?.targets.get('build');
        if (!build) continue;
        found = true;
        build.options ??= {};
        if (addAssets(build.options)) {
          context.logger.info(`@guildofgleks/ui: "${name}" serves the PDF engine from pdfjs/ now.`);
        }
      }
      if (!found) {
        context.logger.warn(
          '@guildofgleks/ui: there is no application with a "build" target to add the PDF engine to. ' +
            'The README has the lines for "assets".',
        );
      }
    });
}

/** Adds what is missing after the app's own assets. Returns whether anything was. */
function addAssets(options: Record<string, unknown>): boolean {
  const existing = Array.isArray(options['assets']) ? (options['assets'] as unknown[]) : [];
  const inputs = new Set(
    existing.map((asset) =>
      (asset as { input?: string } | null)?.input?.replace(/^\.?\/|\/$/g, ''),
    ),
  );
  const missing = ASSETS.filter(({ input }) => !inputs.has(input));
  if (missing.length === 0) return false;
  options['assets'] = [...existing, ...missing];
  return true;
}
