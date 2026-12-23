#!/usr/bin/env node
/**
 * The colours of `gog-chart`, held in every theme.
 *
 * A chart's series are told apart by colour before anything else, and that is computable: whether a colour shows on its
 * ground, and whether two neighbours are still two for a reader who does not see red or green. So a palette is computed
 * and not chosen, and this keeps a later edit, or a new theme, from undoing it.
 *
 *   A. Every theme declares the whole set. A custom property inherits, so a dark part of a light page would otherwise
 *      draw with the light page's colours.
 *   B. Each colour is at least 3:1 against the chart's ground (WCAG 1.4.11).
 *   C. Two neighbours in the order differ by at least 8 under protanopia and under deuteranopia, and by 15 for everyone
 *      else (distance in OKLab, times 100). Neighbours, since bars and stacks put those side by side; no eight colours
 *      keep all 28 pairs apart.
 *      A round chart puts its last slice beside its first, so the same holds for the last and the first of any three to
 *      eight, in the order `sliceColor` in `chart-round.ts` gives them.
 *   D. The four statuses the same, and success against danger as well: "passed" on "failed" is the commonest stack.
 *
 * The simulation is Machado, Oliveira and Fernandes (2009) at full severity; the thresholds belong to it.
 *
 * Usage: node scripts/check-chart-palette.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { contrastRatio, hexToRgb, rgbToOklab } from './oklch.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const styles = path.join(rootDir, 'projects/gleks/ui/src/styles');

const MIN_CONTRAST = 3;
const MIN_CVD = 8;
const MIN_NORMAL = 15;
const SERIES = Array.from({ length: 8 }, (_, i) => `--gog-chart-color-${i + 1}`);
const STATUSES = ['success', 'danger', 'warning', 'info'].map(
  (name) => `--gog-chart-${name}-color`,
);

const SIGHT = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toEncoded = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function seen(hex, matrix) {
  const { r, g, b } = hexToRgb(hex);
  if (!matrix) return rgbToOklab({ r, g, b });
  const linear = [r, g, b].map((v) => toLinear(v / 255));
  const [sr, sg, sb] = matrix.map((row) => {
    const sum = row.reduce((total, k, i) => total + k * linear[i], 0);
    return toEncoded(Math.min(1, Math.max(0, sum))) * 255;
  });
  return rgbToOklab({ r: sr, g: sg, b: sb });
}

function distance(one, other, matrix) {
  const [p, q] = [seen(one, matrix), seen(other, matrix)];
  return 100 * Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
}

const problems = [];
let themes = 0;
let pairs = 0;

/** The slots of `count` slices: seven go without the sixth, or violet would be beside blue. Mirrors `sliceColor`. */
const sliceSlots = (count) =>
  Array.from({ length: count }, (_, i) => i + (count === 7 && i > 4 ? 2 : 1));

function checkTheme(name, declared) {
  themes += 1;
  const missing = [...SERIES, ...STATUSES].filter((token) => !declared[token]);
  if (missing.length) {
    problems.push(`${name}: does not declare ${missing.join(', ')}`);
    return;
  }
  const ground = declared['--gog-surface-color'];
  for (const token of [...SERIES, ...STATUSES]) {
    const ratio = contrastRatio(declared[token], ground);
    if (ratio < MIN_CONTRAST) {
      problems.push(`${name}: ${token} ${declared[token]} is ${ratio.toFixed(2)}:1 on ${ground}`);
    }
  }
  const besides = [SERIES, STATUSES].flatMap((set) =>
    set.slice(1).map((token, i) => [set[i], token]),
  );
  for (let count = 3; count <= SERIES.length; count += 1) {
    const slots = sliceSlots(count).map((slot) => SERIES[slot - 1]);
    slots.forEach((slot, i) => besides.push([slot, slots[(i + 1) % count]]));
  }
  const seenPairs = new Map(besides.map((pair) => [pair.join(), pair]));
  for (const [first, second] of seenPairs.values()) {
    pairs += 1;
    const [one, other] = [declared[first], declared[second]];
    const sights = [['every reader', null, MIN_NORMAL]].concat(
      Object.entries(SIGHT).map(([sight, matrix]) => [sight, matrix, MIN_CVD]),
    );
    for (const [sight, matrix, least] of sights) {
      const apart = distance(one, other, matrix);
      if (apart < least) {
        problems.push(
          `${name}: ${first} and ${second} are ${apart.toFixed(1)} apart for ${sight}, under ${least}`,
        );
      }
    }
  }
}

const files = [
  path.join(styles, 'theme.css'),
  ...readdirSync(path.join(styles, 'presets'))
    .filter((file) => file.endsWith('.css') && !file.endsWith('.fonts.css'))
    .map((file) => path.join(styles, 'presets', file)),
];
for (const file of files) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    // A block that states a surface as a colour is a theme's palette.
    if (!/--gog-surface-color:\s*#/.test(body)) continue;
    const declared = Object.fromEntries(
      [...body.matchAll(/(--gog-[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [
        m[1],
        m[2],
      ]),
    );
    checkTheme(`${path.basename(file)} ${selector.trim().split(/[\s,]+/)[0]}`, declared);
  }
}

if (themes < files.length + 2) {
  problems.push(
    `only ${themes} palettes found in ${files.length} files: this check cannot see them`,
  );
}
if (problems.length) {
  console.error('Chart palette check FAILED\n');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`Chart palette check passed — ${themes} palettes, ${pairs} pairs of neighbours.`);
