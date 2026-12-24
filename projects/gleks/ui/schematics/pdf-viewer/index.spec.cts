import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { Tree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';

const collectionPath = path.join(__dirname, '../collection.json');
const OWN = { glob: '**/*', input: 'public' };

function workspaceTree(dependencies: Record<string, string> = {}): Tree {
  const tree = Tree.empty();
  const project = (projectType: string, options: object) => ({
    projectType,
    root: '',
    architect: { build: { builder: '@angular/build:application', options } },
  });
  tree.create('package.json', JSON.stringify({ name: 'app', dependencies }));
  tree.create(
    'angular.json',
    JSON.stringify({
      version: 1,
      projects: {
        app: project('application', { assets: [OWN] }),
        admin: project('application', {}),
        lib: project('library', {}),
      },
    }),
  );
  return tree;
}

async function run(tree: Tree, options: object = {}) {
  const runner = new SchematicTestRunner('gleks-ui', collectionPath);
  const warnings: string[] = [];
  runner.logger.subscribe((entry) => {
    if (entry.level === 'warn') warnings.push(entry.message);
  });
  const result = await runner.runSchematic('pdf-viewer', options, tree);
  const { projects } = JSON.parse(result.readContent('angular.json'));
  return {
    result,
    warnings,
    tasks: runner.tasks.map((task) => task.name),
    assets: (name: string) => projects[name].architect.build.options.assets,
    dependencies: JSON.parse(result.readContent('package.json')).dependencies,
  };
}

test('adds the engine and its files to every application, after the assets it has', async () => {
  const { assets, dependencies, tasks, warnings } = await run(workspaceTree());

  assert.deepEqual(assets('app'), [
    OWN,
    {
      glob: 'pdf.worker.min.mjs',
      input: 'node_modules/pdfjs-dist/legacy/build',
      output: 'pdfjs',
    },
    { glob: '**/*', input: 'node_modules/pdfjs-dist/cmaps', output: 'pdfjs/cmaps' },
    {
      glob: '**/*',
      input: 'node_modules/pdfjs-dist/standard_fonts',
      output: 'pdfjs/standard_fonts',
    },
  ]);
  assert.equal(assets('admin').length, 3);
  assert.equal(assets('lib'), undefined);
  assert.equal(dependencies['pdfjs-dist'], '^4.10.38');
  assert.deepEqual(tasks, ['node-package']);
  assert.deepEqual(warnings, []);
});

test('touches only the project it is given', async () => {
  const { assets } = await run(workspaceTree(), { project: 'admin' });
  assert.deepEqual(assets('app'), [OWN]);
  assert.equal(assets('admin').length, 3);
});

test('changes nothing on a second run', async () => {
  const first = await run(workspaceTree());
  const second = await run(first.result);
  assert.deepEqual(second.assets('app'), first.assets('app'));
  assert.deepEqual(second.dependencies, first.dependencies);
});

test('leaves another version of the engine, and says that it will not do', async () => {
  const { dependencies, warnings } = await run(workspaceTree({ 'pdfjs-dist': '^5.4.0' }));
  assert.equal(dependencies['pdfjs-dist'], '^5.4.0');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /\^5\.4\.0/);

  assert.deepEqual((await run(workspaceTree({ 'pdfjs-dist': '4.10.38' }))).warnings, []);
});

test('asks for the version that the package asks for', async () => {
  const root = path.resolve(__dirname, '../../../projects/gleks/ui/package.json');
  const { peerDependencies } = JSON.parse(fs.readFileSync(root, 'utf8'));
  const { dependencies } = await run(workspaceTree());
  assert.equal(dependencies['pdfjs-dist'], peerDependencies['pdfjs-dist']);
});
