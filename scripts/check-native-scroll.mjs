#!/usr/bin/env node
/**
 * Fails the build on a component stylesheet that scrolls with the browser's own scrollbar.
 *
 *   overflow: auto;   ← a strip of chrome no `--gog-*` token reaches
 *   <gog-scroll>      ← the same scrolling, with the library's own thumb
 *
 * The rule is in `styling.instructions.md`, _Scrollable content_, and was only prose until 21.23.0. By then
 * `gog-splitter-pane` and `gog-menubar`'s folded list had shipped without it, and `gog-gantt` was about to.
 *
 * `ALLOWED` is for a scroller that shows no scrollbar at all, with the reason. A `<textarea>` needs no
 * entry: it scrolls by itself, with no declaration, and paints its scrollbar from `gog-scroll`'s tokens.
 *
 * Both apps are held to the same rule: they are where the library is looked at, so a browser scrollbar beside
 * `gog-scroll` reads as the library's own. A line of text in the showcase wraps instead of scrolling.
 *
 * Usage: node scripts/check-native-scroll.mjs
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { COMPONENT_SOURCE_DIRS, UI_ROOT } from './library-sources.mjs';

const PROJECTS = join(UI_ROOT, '../..');

const ALLOWED = new Map([
  ['gleks/ui/carousel/carousel.component.scss', 'snaps to a slide; the dots say where it is'],
  [
    'gleks/ui/image-viewer/image-viewer.component.scss',
    'the thumbnails follow the picture in sight',
  ],
]);

const ROOTS = [
  ...new Set([
    ...COMPONENT_SOURCE_DIRS,
    join(UI_ROOT, 'src/styles'),
    join(PROJECTS, 'ui-showcase/src'),
    join(PROJECTS, 'gleks-ui-lab/src'),
  ]),
];
const NATIVE = /(?<![\w-])overflow(?:-[xy]|-inline|-block)?\s*:[^;}]*\b(?:auto|scroll)\b/g;

function stylesheetsIn(dir) {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return stylesheetsIn(path);
    return /\.s?css$/.test(entry) ? [path] : [];
  });
}

const problems = [];
const used = new Set();
const files = [...new Set(ROOTS.flatMap(stylesheetsIn))];
for (const file of files) {
  const name = relative(PROJECTS, file).replaceAll('\\', '/');
  // Comments keep their line breaks, so a finding's line number stays true.
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ' '),
  );
  for (const match of css.matchAll(NATIVE)) {
    if (ALLOWED.has(name)) {
      used.add(name);
      continue;
    }
    const line = css.slice(0, match.index).split('\n').length;
    problems.push(`projects/${name}:${line}  ${match[0].trim()}`);
  }
}
for (const name of ALLOWED.keys()) {
  if (!used.has(name)) problems.push(`${name} is in ALLOWED and no longer scrolls: remove it.`);
}

if (problems.length) {
  console.error('Native-scroll check failed. Wrap the content in <gog-scroll> instead:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(
  `Native-scroll check passed — ${files.length} stylesheet(s), ${ALLOWED.size} scroller(s) allowed with no scrollbar to show.`,
);
