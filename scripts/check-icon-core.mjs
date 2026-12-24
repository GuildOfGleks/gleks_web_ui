#!/usr/bin/env node
/**
 * The eager icon set holds exactly the built-in glyphs the library's own code names.
 *
 * Built-in glyphs come in two sets (`docs/icon-entry-point.md`). `CORE_ICON_DEFS`, in
 * `@guildofgleks/ui/shared`, is eager: every component imports `shared`, so these draw on the first
 * render. Everything else lives in `@guildofgleks/ui/icons`, which `gog-icon` loads with a dynamic
 * `import()` the first time an app asks for one — one request later.
 *
 * That split is only right while the core set is exactly what components render by themselves:
 *
 *   A. missing   A built-in name a component writes that is not in the core set draws one request
 *                late — a select opening with no chevron until a chunk arrives. Fails.
 *   B. surplus   A core glyph no component writes is eager weight in every app for nothing.
 *                Fails, so the set shrinks when a component stops using a glyph.
 *
 * "Writes" means: appears as a quoted string literal (`'chevron-down'` or `"chevron-down"`) in a
 * `.ts` or `.html` file of the library, specs, the icon files themselves and the schematics aside.
 * That over-includes a word that only looks like an icon name (`'users'` as a value, not a glyph),
 * which costs one small glyph and never draws one late; a name built at runtime (`'chevron-' + side`)
 * would slip past it, and the library has none — keep it that way, or list the name here.
 *
 * Run via `npm run check:icon-core`. Reads source, so no build is needed.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { LIBRARY_SOURCE_DIRS, UI_ROOT } from './library-sources.mjs';

const ICONS_FILE = path.join(UI_ROOT, 'shared/icons.ts');
const CATALOGUE_DIR = path.join(UI_ROOT, 'icons');
/** Both copies of the catalogue: every name is written in them, which says nothing about who draws it. */
const CATALOGUE_DIRS = [CATALOGUE_DIR, path.join(UI_ROOT, 'shared/glyphs')];

const source = readFileSync(ICONS_FILE, 'utf8');

function unionMembers(typeName) {
  const start = source.indexOf(`export type ${typeName}`);
  if (start < 0) throw new Error(`check:icon-core: ${typeName} not found in ${ICONS_FILE}`);
  const end = source.indexOf(';', start);
  return [...source.slice(start, end).matchAll(/\|\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
}

const builtins = new Set(unionMembers('GogBuiltinIconName'));
const core = new Set(unionMembers('GogCoreIconName'));

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (!['node_modules', 'schematics'].includes(entry) && !CATALOGUE_DIRS.includes(full))
        walk(full, out);
    } else if (/\.(ts|html)$/.test(entry) && !entry.endsWith('.spec.ts') && full !== ICONS_FILE) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Text a glyph name never sits in: comments (JSDoc examples name icons freely), and the values of
 * attributes and keys whose vocabulary overlaps the icon names — `role="grid"`, `role="menu"`,
 * `aria-autocomplete="list"`, `type="file"`, `dataset['key']`, `inputmode` and ARIA unions.
 */
const NOT_A_GLYPH_BEFORE =
  /(?:\brole=|\baria-[a-z]+=|\btype=|\binputmode=|dataset\[|setAttribute\('aria-[a-z]+',\s*|\[role=|viewChild(?:\.required)?(?:<.*>)?\(|\|\s*)$/;

/**
 * Icon names that are words of a component's own in one directory: `gog-gantt` has a change called `'link'`, and
 * `gog-chart` gives `Intl.NumberFormat` the style `'percent'`.
 */
const WORDS = new Map([
  ['gantt/', ['link']],
  ['chart/', ['percent']],
]);

const isWord = (name, file) =>
  [...WORDS].some(([dir, words]) => file.startsWith(dir) && words.includes(name));

function withoutNoise(text, isHtml) {
  const noComments = isHtml
    ? text.replace(/<!--[\s\S]*?-->/g, '')
    : text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  return noComments;
}

/** name → files that write it */
const written = new Map();
for (const dir of LIBRARY_SOURCE_DIRS) {
  if (dir === CATALOGUE_DIR) continue;
  for (const file of walk(dir)) {
    const relativeFile = path.relative(UI_ROOT, file).replaceAll('\\', '/');
    const text = withoutNoise(readFileSync(file, 'utf8'), file.endsWith('.html'));
    for (const match of text.matchAll(/['"]([a-z0-9-]+)['"]/g)) {
      const name = match[1];
      if (NOT_A_GLYPH_BEFORE.test(text.slice(Math.max(0, match.index - 60), match.index))) continue;
      if (!builtins.has(name) || isWord(name, relativeFile)) continue;
      if (!written.has(name)) written.set(name, new Set());
      written.get(name).add(relativeFile);
    }
  }
}

const problems = [];
for (const [name, files] of written) {
  if (!core.has(name)) {
    problems.push(
      `missing: '${name}' is written in ${[...files].join(', ')} but is not in GogCoreIconName — ` +
        'it would draw one chunk request late. Move it to CORE_ICON_DEFS.',
    );
  }
}
for (const name of core) {
  if (!builtins.has(name)) {
    problems.push(`'${name}' is in GogCoreIconName but not in GogBuiltinIconName.`);
  } else if (!written.has(name)) {
    problems.push(
      `surplus: '${name}' is in GogCoreIconName but no library file writes it — eager weight for ` +
        'nothing. Move it to the catalogue in projects/gleks/ui/icons/.',
    );
  }
}

if (core.size === 0 || builtins.size === 0) {
  problems.push('could not read GogBuiltinIconName or GogCoreIconName — nothing was compared.');
}

if (problems.length === 0) {
  console.log(
    `check:icon-core passed — ${core.size} of ${builtins.size} built-in glyphs eager, exactly the ` +
      'ones the library writes.',
  );
  process.exit(0);
}

console.error(`check:icon-core failed — ${problems.length} problem(s):\n`);
for (const problem of problems) console.error(`  ${problem}`);
process.exit(1);
