/*
 * The generator's colour arithmetic: from two colours a reader picks, the accent and the page, to every
 * palette token that has to follow them. Pure functions, no DOM.
 */

export type Tokens = Record<string, string>;
type Read = (name: string) => string;

const INK = '#0b0f14';
const BLACK = '#000000';
const WHITE = '#ffffff';
const TEXT_RATIO = 4.5;
const EDGE_RATIO = 3;

export interface Hsl {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

/** `#rgb` or `#rrggbb` in any case as `#rrggbb`, and anything else as `undefined`. */
export function toHex(value: string): string | undefined {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return undefined;
  const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1];
  return `#${digits.toLowerCase()}`;
}

function channels(hex: string): [number, number, number] {
  const n = Number.parseInt((toHex(hex) ?? '#000000').slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = channels(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l: l * 100 };
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: (d / (1 - Math.abs(2 * l - 1))) * 100, l: l * 100 };
}

export function hslToHex({ h, s, l }: Hsl): string {
  const light = Math.min(100, Math.max(0, l)) / 100;
  const a = (Math.min(100, Math.max(0, s)) / 100) * Math.min(light, 1 - light);
  const channel = (n: number): string => {
    const k = (n + h / 30) % 12;
    const value = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * value)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const worst = (color: string, grounds: readonly string[]): number =>
  Math.min(...grounds.map((ground) => contrast(color, ground)));

/** Whether white reads better on `color` than black does. One of the two always clears 4.5:1. */
export function isDark(color: string): boolean {
  return contrast(color, WHITE) >= contrast(color, BLACK);
}

/**
 * `color` with its hue kept, moved in lightness only as far as it takes to stand out from every ground.
 * If neither direction gets there, the lightness that comes closest.
 */
export function readable(color: string, grounds: readonly string[], ratio = TEXT_RATIO): string {
  if (worst(color, grounds) >= ratio) return color;
  const hsl = hexToHsl(color);
  let best = color;
  for (let step = 1; step <= 100; step++) {
    for (const l of [hsl.l - step, hsl.l + step]) {
      if (l < 0 || l > 100) continue;
      const next = hslToHex({ ...hsl, l });
      if (worst(next, grounds) >= ratio) return next;
      if (worst(next, grounds) > worst(best, grounds)) best = next;
    }
  }
  return best;
}

function labelOn(color: string): string {
  if (isDark(color)) return WHITE;
  return contrast(color, INK) >= TEXT_RATIO ? INK : BLACK;
}

const STATUSES = ['success', 'danger', 'warning', 'info'] as const;

/** Each status' label and the way its hover and press deepen, away from that label. */
function statusLabels(read: Read): Tokens {
  const tokens: Tokens = {};
  for (const status of STATUSES) {
    const label = labelOn(read(`--gog-${status}-color`));
    tokens[`--gog-${status}-text-color`] = label;
    tokens[`--gog-${status}-shade`] = label === WHITE ? INK : WHITE;
  }
  return tokens;
}

const grounds = (read: Read): string[] => [
  read('--gog-background-color'),
  read('--gog-surface-color'),
];

/** The accent exactly as picked, with the hover, press, tint and label that go with it. */
export function accentTokens(accent: string, read: Read): Tokens {
  const hsl = hexToHsl(accent);
  const label = labelOn(accent);
  const page = read('--gog-background-color');
  const surface = read('--gog-surface-color');
  const away = label === WHITE ? -1 : 1;
  // Hover lightens where the label allows it, and otherwise moves away from the label.
  const lighter = hslToHex({ ...hsl, l: hsl.l + 6 });
  const bright =
    contrast(lighter, label) >= TEXT_RATIO ? lighter : hslToHex({ ...hsl, l: hsl.l + away * 6 });
  // The press fill is also the edge of every field, so it answers to the surface as well.
  const dim = readable(hslToHex({ ...hsl, l: hsl.l - 9 }), [page, surface], EDGE_RATIO);
  return {
    '--gog-accent-color': accent,
    '--gog-accent-bright': bright,
    '--gog-accent-dim': contrast(dim, label) >= TEXT_RATIO ? dim : accent,
    '--gog-accent-pale': hslToHex({ h: hsl.h, s: Math.min(hsl.s, 55), l: isDark(page) ? 20 : 93 }),
    '--gog-accent-text-color': label,
    // By default a status takes the accent's label, so it has to be told once that label changes.
    ...statusLabels(read),
  };
}

/** The page exactly as picked, with the surfaces, edges and text that go with it. */
export function groundTokens(background: string, read: Read): Tokens {
  const dark = isDark(background);
  const { h, s, l } = hexToHsl(background);
  const at = (lightness: number, saturation = s): string =>
    hslToHex({ h, s: Math.min(saturation, s + 6), l: lightness });

  // On a page of middling lightness a step can cross to where the other text colour is needed, and no
  // text would read on both. Such a step is taken the other way.
  const step = (to: number): string =>
    isDark(at(to)) === dark ? at(to) : at(Math.min(100, Math.max(0, 2 * l - to)));

  const surface = step(dark ? l + 5 : l + (100 - l) * 0.7);
  const hover = step(dark ? l + 11 : l - 5);
  const all = [background, surface, hover];
  const text = readable(at(dark ? 94 : 13, 14), all, 10);
  const tokens: Tokens = {
    'color-scheme': dark ? 'dark' : 'light',
    '--gog-background-color': background,
    '--gog-surface-color': surface,
    '--gog-hover-color': hover,
    '--gog-border-color': at(dark ? l + 19 : l - 14),
    '--gog-control-boundary-color': readable(at(dark ? 50 : 60, 14), all, EDGE_RATIO),
    '--gog-text-color': text,
    '--gog-primary-color': text,
    '--gog-muted-text-color': readable(at(dark ? 62 : 45, 14), all),
    '--gog-spinner-overlay-bg': `rgba(${channels(background).join(', ')}, 0.85)`,
    '--gog-secondary-color': readable(read('--gog-secondary-color'), all),
  };
  for (const status of STATUSES) {
    const name = `--gog-${status}-color`;
    tokens[name] = readable(read(name), all);
  }
  return { ...tokens, ...statusLabels((name) => tokens[name] ?? read(name)) };
}

interface Pair {
  readonly label: string;
  readonly color: string;
  readonly ground: string;
  readonly ratio: number;
}

const BG = '--gog-background-color';
const SURFACE = '--gog-surface-color';

const PAIRS: readonly Pair[] = [
  { label: 'Text on the page', color: '--gog-text-color', ground: BG, ratio: TEXT_RATIO },
  { label: 'Text on a card', color: '--gog-text-color', ground: SURFACE, ratio: TEXT_RATIO },
  {
    label: 'Muted text on the page',
    color: '--gog-muted-text-color',
    ground: BG,
    ratio: TEXT_RATIO,
  },
  {
    label: 'Muted text on a card',
    color: '--gog-muted-text-color',
    ground: SURFACE,
    ratio: TEXT_RATIO,
  },
  { label: 'Accent text on the page', color: '--gog-accent-color', ground: BG, ratio: TEXT_RATIO },
  {
    label: 'Accent text on a card',
    color: '--gog-accent-color',
    ground: SURFACE,
    ratio: TEXT_RATIO,
  },
  {
    label: 'Label on a primary button',
    color: '--gog-accent-text-color',
    ground: '--gog-accent-color',
    ratio: TEXT_RATIO,
  },
  {
    label: 'Error text on a card',
    color: '--gog-danger-color',
    ground: SURFACE,
    ratio: TEXT_RATIO,
  },
  {
    label: 'Edge of a chip or a switch',
    color: '--gog-control-boundary-color',
    ground: SURFACE,
    ratio: EDGE_RATIO,
  },
];

export const CHECKED_PAIRS = PAIRS.length;

export interface ContrastProblem {
  readonly label: string;
  readonly ratio: number;
  readonly needed: number;
}

/** The pairs that miss WCAG AA. A colour that is not a hex value cannot be measured and is left out. */
export function contrastProblems(read: Read): ContrastProblem[] {
  return PAIRS.flatMap(({ label, color, ground, ratio: needed }) => {
    const a = toHex(read(color));
    const b = toHex(read(ground));
    if (!a || !b) return [];
    const ratio = contrast(a, b);
    return ratio < needed ? [{ label, ratio, needed }] : [];
  });
}

/** The smallest change of lightness that clears every problem `contrastProblems` reports. */
export function repairedTokens(read: Read): Tokens {
  const on = grounds(read);
  const fixed: Tokens = {};
  for (const name of ['--gog-text-color', '--gog-muted-text-color', '--gog-danger-color']) {
    fixed[name] = readable(read(name), on);
  }
  fixed['--gog-control-boundary-color'] = readable(
    read('--gog-control-boundary-color'),
    on,
    EDGE_RATIO,
  );
  const now: Read = (name) => fixed[name] ?? read(name);
  return { ...fixed, ...accentTokens(readable(read('--gog-accent-color'), on), now) };
}
