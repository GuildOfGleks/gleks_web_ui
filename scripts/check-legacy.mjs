/**
 * Lists the code that exists only for old browsers, and fails if some of it is not marked.
 *
 *   npm run check:legacy
 *
 * A fallback is easy to add and nobody remembers to delete it. So each one carries a marker saying
 * which versions need it and what to do once they are not supported:
 *
 *   @legacy(chrome<111 firefox<113 safari<16.2) Unwrap this block and delete the flat values.
 *
 * Each condition names the versions that still need the code, so the marker can go when the support
 * floor reaches every number in it. Raising that floor is a breaking change and belongs in a major.
 *
 * Fails on:
 *   - a marker that does not parse, or says nothing after the parenthesis;
 *   - an `@supports` rule with no marker in the comment right above it (a blank line ends the
 *     search). `@supports` is the one fallback a script can recognise; a vendor prefix is not, since
 *     `::-webkit-slider-thumb` is how every current browser spells it.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'projects/gleks/ui';
const BROWSERS = ['chrome', 'firefox', 'safari'];
const MARKER = /@legacy\(([^)]*)\)\s*(.*?)\s*(?:\*\/)?$/;

const problems = [];
const groups = new Map();

for (const entry of readdirSync(ROOT, { recursive: true })) {
  const file = join(ROOT, entry).replaceAll('\\', '/');
  if (!/\.(ts|html|scss|css)$/.test(file) || /node_modules|\.spec\.ts$/.test(file)) continue;

  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  lines.forEach((line, index) => {
    const at = `${file}:${index + 1}`;

    if (line.includes('@legacy')) {
      const [, conditions = '', what = ''] = line.match(MARKER) ?? [];
      const parsed = conditions
        .split(/\s+/)
        .map((part) => part.match(/^([a-z]+)<(\d+(?:\.\d+)?)$/));
      if (parsed.some((part) => !part || !BROWSERS.includes(part[1])) || !what) {
        problems.push(
          `${at} — write it as \`@legacy(chrome<111 firefox<113) what to do\`, with ${BROWSERS.join(', ')} as the browsers`,
        );
      } else {
        groups.set(conditions, [...(groups.get(conditions) ?? []), `${at}  ${what}`]);
      }
    }

    if (/^\s*@supports\b/.test(line)) {
      let above = index - 1;
      while (above >= 0 && lines[above].trim() && !lines[above].includes('@legacy(')) above--;
      if (above < 0 || !lines[above].trim()) {
        problems.push(`${at} — \`@supports\` with no \`@legacy(…)\` in the comment above it`);
      }
    }
  });
}

for (const [conditions, places] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(`\nNeeded by ${conditions}`);
  for (const place of places) console.log(`  ${place}`);
}

if (problems.length > 0) {
  console.error(`\nLegacy-browser check FAILED\n\n  ${problems.join('\n  ')}\n`);
  process.exit(1);
}
const total = [...groups.values()].flat().length;
console.log(`\nLegacy-browser check passed — ${total} marked place(s).`);
