#!/usr/bin/env node
/**
 * Every public input, model and output of a component or directive is named in `AGENTS.md`.
 *
 * `AGENTS.md` ships inside the package and is the API reference an agent reads while writing code
 * against it. A missing row fails nothing: the build is green, the specs are green, and an agent
 * building a login form never learns that `gog-inputfield` takes `autocomplete` and `name` — which
 * is how the omission was found, by a consumer reading the `.d.ts` instead (2026-12-08).
 *
 * How it reads the two sides:
 *
 *   - **Source.** Every class with a `selector` under the library's source directories
 *     (`scripts/library-sources.mjs`), through the TypeScript parser — not a regex. A member counts
 *     when its initializer is `input(…)`, `input.required(…)`, `model(…)`, `model.required(…)` or
 *     `output(…)` and it is not `private`. An `alias` option is the public name. Members inherited
 *     from a base class in the library count too.
 *
 *   - **AGENTS.md.** The section for a class is every heading (levels 2–4) that names one of its
 *     selector's tokens — `gog-select`, `gogMenuTrigger` — up to the next heading of the same level
 *     or higher. A directive without a heading of its own (`gogAccordionHeader`) is read against
 *     every level-4 section that mentions it. A name counts as documented when it appears inside
 *     inline code (`` `name` ``) in one of those sections; fenced examples do not count, since an
 *     example shows an input without saying what it does.
 *
 *   - **Shared bases.** A member of a class with a library base is also documented when it appears
 *     in the section of any other class extending the same base — inherited or redeclared, since
 *     `gog-select` and `gog-autocomplete` each declare `inputId` and `virtualize` themselves. That is how the file is written:
 *     `gog-select` carries `GogDropdownBase`'s table and `gog-autocomplete` says "all the shared
 *     inputs above".
 *
 * `ALLOWED` lists the members deliberately left out, each with its reason. Keep it short — an entry
 * is a decision that a consumer never needs the name.
 *
 * Run via `npm run check:agents-api`. Reads source, not `dist/`, so no build is needed.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

import { COMPONENT_SOURCE_DIRS, LIBRARY_SOURCE_DIRS, UI_ROOT } from './library-sources.mjs';

const require = createRequire(import.meta.url);
const ts = require('typescript');

/** `Class.member` → why `AGENTS.md` does not name it. */
const ALLOWED = new Map([
  [
    'GogToastComponent.isFront',
    'set by gog-toast-container on the toast it stacks in front; an app renders the container, never a bare gog-toast',
  ],
  [
    'GogToastComponent.dismissed',
    'heard by gog-toast-container to remove the toast; an app dismisses through ToastService',
  ],
]);

const SIGNAL_FUNCTIONS = new Set(['input', 'model', 'output']);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry !== 'node_modules' && entry !== 'schematics') walk(full, out);
    } else if (full.endsWith('.ts') && !full.endsWith('.spec.ts')) {
      out.push(full);
    }
  }
  return out;
}

function stringLiteral(node) {
  return ts.isStringLiteralLike(node) ? node.text : null;
}

/** name → { name, selector, base, members: [{ name, kind }] } */
const classes = new Map();

for (const dir of LIBRARY_SOURCE_DIRS) {
  for (const file of walk(dir)) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    for (const node of source.statements) {
      if (!ts.isClassDeclaration(node) || !node.name) continue;

      let selector = null;
      for (const decorator of ts.getDecorators(node) ?? []) {
        const call = decorator.expression;
        const options = ts.isCallExpression(call) ? call.arguments[0] : undefined;
        if (!options || !ts.isObjectLiteralExpression(options)) continue;
        for (const property of options.properties) {
          if (ts.isPropertyAssignment(property) && property.name.getText() === 'selector') {
            selector = stringLiteral(property.initializer);
          }
        }
      }

      const base = node.heritageClauses
        ?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
        ?.types[0].expression.getText();

      const members = [];
      for (const member of node.members) {
        if (!ts.isPropertyDeclaration(member) || !member.initializer) continue;
        if (!ts.isCallExpression(member.initializer)) continue;
        if (member.modifiers?.some((m) => m.kind === ts.SyntaxKind.PrivateKeyword)) continue;
        const kind = member.initializer.expression.getText().split('.')[0];
        if (!SIGNAL_FUNCTIONS.has(kind)) continue;

        let name = member.name.getText();
        for (const argument of member.initializer.arguments) {
          if (!ts.isObjectLiteralExpression(argument)) continue;
          for (const property of argument.properties) {
            if (ts.isPropertyAssignment(property) && property.name.getText() === 'alias') {
              name = stringLiteral(property.initializer) ?? name;
            }
          }
        }
        members.push({ name, kind });
      }

      classes.set(node.name.text, { name: node.name.text, selector, base, members });
    }
  }
}

/**
 * Class names a consumer can import: what each entry point's `public-api.ts` re-exports from its
 * own files, by `export * from './x'` or `export { A } from './x'`. An internal component such as
 * `gog-tooltip-bubble` has a selector and inputs, and no business in AGENTS.md.
 */
const exported = new Set();
function readExports(file, seen = new Set()) {
  if (seen.has(file)) return;
  seen.add(file);
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  for (const node of source.statements) {
    if (
      ts.isClassDeclaration(node) &&
      node.name &&
      node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) &&
      seen.has('*' + file)
    ) {
      exported.add(node.name.text);
    }
    if (!ts.isExportDeclaration(node) || !node.moduleSpecifier) continue;
    const specifier = stringLiteral(node.moduleSpecifier);
    if (!specifier?.startsWith('.')) continue;
    const target = path.resolve(path.dirname(file), specifier) + '.ts';
    if (!node.exportClause) {
      seen.add('*' + target);
      readExports(target, seen);
    } else if (ts.isNamedExports(node.exportClause)) {
      for (const element of node.exportClause.elements) exported.add(element.name.text);
    }
  }
}
for (const dir of COMPONENT_SOURCE_DIRS) {
  const publicApi = path.join(
    dir === COMPONENT_SOURCE_DIRS[0] ? path.dirname(dir) : dir,
    'public-api.ts',
  );
  try {
    statSync(publicApi);
  } catch {
    continue;
  }
  readExports(publicApi);
}

/** Own members plus every inherited one, each tagged with the class that declares it. */
function membersOf(cls, seen = new Set()) {
  if (!cls || seen.has(cls.name)) return [];
  seen.add(cls.name);
  return [
    ...cls.members.map((member) => ({ ...member, owner: cls.name })),
    ...membersOf(classes.get(cls.base), seen),
  ];
}

/** Every class name in `cls`'s base chain, itself excluded. */
function basesOf(cls) {
  const out = [];
  for (let base = classes.get(cls.base); base && !out.includes(base.name);) {
    out.push(base.name);
    base = classes.get(base.base);
  }
  return out;
}

const lines = readFileSync(path.join(UI_ROOT, 'AGENTS.md'), 'utf8').split(/\r?\n/);

function sectionAt(start, level) {
  let end = start + 1;
  while (end < lines.length) {
    const heading = /^(#{1,6}) /.exec(lines[end]);
    if (heading && heading[1].length <= level) break;
    end++;
  }
  return lines.slice(start, end).join('\n');
}

function sectionsNaming(tokens) {
  const headed = [];
  const mentioning = [];
  for (let i = 0; i < lines.length; i++) {
    const heading = /^(#{2,4}) (.*)$/.exec(lines[i]);
    if (!heading) continue;
    const level = heading[1].length;
    if (tokens.some((token) => heading[2].includes(token))) {
      headed.push(sectionAt(i, level));
    } else if (level === 4) {
      const body = sectionAt(i, level);
      if (tokens.some((token) => body.includes(token))) mentioning.push(body);
    }
  }
  return headed.length ? headed : mentioning;
}

function documentedNames(sections) {
  const words = new Set();
  const prose = sections.join('\n').replace(/^```[\s\S]*?^```/gm, '');
  for (const match of prose.matchAll(/`([^`\n]+)`/g)) {
    for (const word of match[1].split(/[^A-Za-z0-9_]+/)) if (word) words.add(word);
  }
  return words;
}

const documented = new Map();
for (const cls of classes.values()) {
  if (!cls.selector) continue;
  const tokens = [...cls.selector.matchAll(/gog-[a-z-]+|\[(gog[A-Za-z]+)\]/g)].map(
    (match) => match[1] ?? match[0],
  );
  documented.set(cls.name, documentedNames(sectionsNaming(tokens)));
}

const problems = [];
let checked = 0;
for (const cls of classes.values()) {
  if (!cls.selector || !exported.has(cls.name)) continue;
  const own = documented.get(cls.name);
  const siblings = [...classes.values()].filter(
    (other) =>
      other !== cls && other.selector && basesOf(other).some((b) => basesOf(cls).includes(b)),
  );
  for (const member of membersOf(cls)) {
    checked++;
    if (ALLOWED.has(`${cls.name}.${member.name}`)) continue;
    if (own.has(member.name)) continue;
    if (siblings.some((other) => documented.get(other.name).has(member.name))) continue;
    problems.push(`${cls.name} (${cls.selector}): ${member.kind} \`${member.name}\``);
  }
}

if (problems.length === 0) {
  console.log(`check:agents-api passed — ${checked} inputs, models and outputs, all in AGENTS.md.`);
  process.exit(0);
}

console.error(
  `check:agents-api failed — ${problems.length} public member(s) AGENTS.md does not name:\n`,
);
for (const problem of problems) console.error(`  ${problem}`);
console.error(
  "\nAdd each to its component's table in projects/gleks/ui/AGENTS.md, or — only if a consumer\n" +
    'never needs it — to ALLOWED in scripts/check-agents-api.mjs with the reason.',
);
process.exit(1);
