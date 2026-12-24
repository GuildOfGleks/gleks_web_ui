#!/usr/bin/env node
/**
 * Fails when a preset restyles one component and forgets the ones that look the same beside it.
 *
 * A preset that sets only foundation tokens reaches every component by itself. Where it names a component
 * token it has to name its siblings too, and a component added later joins them silently: until 21.23.2
 * `material` and `primeng` drew grey edges on the input and the select, and accent ones on the autocomplete,
 * the datepicker and the radio next to them.
 *
 * Siblings are found by their default in `theme.css`, not from a list, so a new component is held to the
 * same rule on the day it is added:
 *
 *   A. edges     every control whose edge is `--gog-accent-dim` by default, once a preset moves one of them
 *   B. labels    the same for the label beside a box, `--gog-muted-text-color` by default
 *   C. buttons   a split button has the corners of a button
 *   D. motion    a preset with its durations at 0s leaves no transition with a time of its own
 *   E. corners   a preset with rounded corners rounds what is square by default
 *
 * Usage: node scripts/check-preset-siblings.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

import { UI_ROOT } from './library-sources.mjs';

const STYLES = path.join(UI_ROOT, 'src/styles');

/** Tokens that share a default with a control and are not one. */
const NOT_SIBLINGS = new Map([
  ['--gog-card-hover-border-color', 'the edge of a hovered card, not of a control'],
  ['--gog-accordion-border-color', 'a divider between rows, which a preset may keep faint'],
  ['--gog-table-border-color', 'the grid of a table, which a preset may keep faint'],
  ['--gog-descriptions-label-color', 'a term in a list, not a label of a control'],
  ['--gog-divider-label-color', 'a caption on a line'],
  ['--gog-scheduler-hour-label-color', 'an hour on an axis'],
  ['--gog-dialog-maximized-radius', 'fills the window'],
  ['--gog-skeleton-square-radius', 'asked for by name'],
]);

const read = (file) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const declarations = (css) =>
  new Map(
    [...css.matchAll(/(--gog-[\w-]+)\s*:\s*([^;]+);/g)].map(([, name, value]) => [
      name,
      value.trim().replace(/\s+/g, ' '),
    ]),
  );

const theme = read(path.join(STYLES, 'theme.css'));
const start = theme.indexOf('[data-theme] {');
const defaults = declarations(theme.slice(start, theme.indexOf('\n}', start)));

const having = (test) =>
  [...defaults]
    .filter(([name, value]) => !NOT_SIBLINGS.has(name) && test(name, value))
    .map(([name]) => name);

const edges = having(
  (name, value) => /-(border|border-color)$/.test(name) && value === 'var(--gog-accent-dim)',
);
const labels = having(
  (name, value) => /-label-color$/.test(name) && value === 'var(--gog-muted-text-color)',
);
const buttons = ['--gog-button-radius', '--gog-split-button-radius'];
const timed = having(
  (name, value) => /-transition-duration$/.test(name) && /^[\d.]*[1-9][\d.]*m?s$/.test(value),
);
const square = having((name, value) => /-radius$/.test(name) && /^0(px)?$/.test(value));

const problems = [];
// A rule that matches nothing passes on nothing, so each has to find what it is about.
for (const [rule, found, least] of [
  ['edges', edges, 5],
  ['labels', labels, 2],
  ['buttons', buttons.filter((name) => defaults.has(name)), 2],
  ['motion', timed, 1],
  ['corners', square, 3],
]) {
  if (found.length < least) {
    problems.push(
      `${rule}: found ${found.length} token(s) in theme.css, expected at least ${least}`,
    );
  }
}

const presets = readdirSync(path.join(STYLES, 'presets')).filter(
  (file) => file.endsWith('.css') && !file.endsWith('.fonts.css'),
);
for (const file of presets) {
  const own = declarations(read(path.join(STYLES, 'presets', file)));
  const missing = (names) => names.filter((name) => !own.has(name));
  const report = (rule, names, why) => {
    if (names.length > 0) problems.push(`${file} [${rule}] ${why}: ${names.join(', ')}`);
  };

  for (const [rule, family] of [
    ['edges', edges],
    ['labels', labels],
    ['buttons', buttons],
  ]) {
    const named = family.filter((name) => own.has(name));
    if (named.length > 0) report(rule, missing(family), `sets ${named[0]} and not`);
  }
  if (own.get('--gog-duration-base') === '0s') {
    report('motion', missing(timed), 'has no motion, and these still take time');
  }
  if (Number.parseFloat(own.get('--gog-radius') ?? '0') > 0) {
    report('corners', missing(square), 'has rounded corners, and these stay square');
  }
}

if (presets.length === 0) problems.push('no presets were read');
if (problems.length > 0) {
  console.error('Preset siblings check failed:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(
    '\nSet them in the preset, or add a token that is no sibling to NOT_SIBLINGS with the reason.',
  );
  process.exit(1);
}
console.log(
  `Preset siblings check passed — ${presets.length} preset(s): ${edges.length} edges, ${labels.length} labels, ` +
    `${timed.length} timed transition(s), ${square.length} square corner(s).`,
);
