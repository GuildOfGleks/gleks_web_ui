#!/usr/bin/env node
/**
 * Writes `shared/glyphs/glyphs.generated.ts`, the copy of `ICON_DEFS` that `gog-icon` loads lazily.
 *
 * Two modules on purpose; the reason is in `shared/glyphs/public-api.ts`. `icons/icon-defs.ts` is the
 * source, and a glyph is added there. In 22.0.0 the root and `/icon` can stop re-exporting
 * `ICON_DEFS`, and this script goes with the copy.
 *
 * Usage: node scripts/generate-glyphs.mjs [--check]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { SHARED_DIR, UI_ROOT } from './library-sources.mjs';

const sourceFile = path.join(UI_ROOT, 'icons/icon-defs.ts');
const targetFile = path.join(SHARED_DIR, 'glyphs/glyphs.generated.ts');
const read = (file) => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

const source = read(sourceFile);
const DECLARATION = 'export const ICON_DEFS: Record<GogBuiltinIconName, string> = {';
const start = source.indexOf(DECLARATION);
const licence = source.slice(0, source.indexOf(' * They are inlined rather than'));
if (start < 0 || !licence.includes('ISC licensed')) {
  console.error(`generate:glyphs: ${path.basename(sourceFile)} no longer has the shape it reads.`);
  process.exit(1);
}

const generated = `// Generated from icons/icon-defs.ts by \`npm run generate:glyphs\`. Do not edit.
${licence.replace(/ \*\n$/, '')} */

import { CORE_ICON_DEFS, type GogBuiltinIconName } from '@guildofgleks/ui/shared';

/** Every built-in glyph, for \`gog-icon\` alone. The public set is \`ICON_DEFS\`. */
export const GLYPHS: Record<GogBuiltinIconName, string> = {${source.slice(start + DECLARATION.length)}`;

const current = existsSync(targetFile) ? read(targetFile) : '';
if (process.argv.includes('--check')) {
  if (current !== generated) {
    console.error(
      'shared/glyphs/glyphs.generated.ts is out of date. Run `npm run generate:glyphs`.',
    );
    process.exit(1);
  }
  console.log('The lazy copy of the glyphs is up to date.');
} else {
  writeFileSync(targetFile, generated);
  console.log(`Wrote ${path.relative(process.cwd(), targetFile)}.`);
}
