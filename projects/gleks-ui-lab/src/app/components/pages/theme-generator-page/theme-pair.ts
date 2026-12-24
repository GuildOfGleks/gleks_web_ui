import { isColorValue } from '../../shared/token-value';
import { FOUNDATION_GROUPS, FOUNDATION_TOKEN_NAMES } from './foundation-tokens';
import {
  accentTokens,
  groundTokens,
  hexToHsl,
  hslToHex,
  isDark,
  readable,
  toHex,
  type Tokens,
} from './theme-palette';

type Read = (name: string) => string;

/** Shipped themes that are the light and the dark of one design. */
const SIBLINGS: readonly (readonly [light: string, dark: string])[] = [
  ['light', 'dark'],
  ['one-light', 'one-dark'],
  ['primeng', 'primeng-dark'],
];

/** Tokens the controls write that are not in the foundation list. */
export const EXTRA_TOKENS: readonly string[] = [
  'color-scheme',
  '--gog-spinner-overlay-bg',
  '--gog-accordion-radius',
  '--gog-accordion-body-radius',
  '--gog-toast-radius',
  '--gog-slider-track-radius',
];

/** The part of the elevation family that says how a shadow falls, and not how dark the page under it is. */
const SHADOW_SHAPE = [
  '--gog-elevation-contact-blur',
  '--gog-elevation-key-x',
  '--gog-elevation-key-y',
  '--gog-elevation-key-blur',
];

/** What both themes of a pair share: everything that is not a colour. */
const SHAPE_NAMES: readonly string[] = [
  ...FOUNDATION_GROUPS.filter(({ title }) => title !== 'Palette' && title !== 'Elevation').flatMap(
    ({ tokens }) => tokens,
  ),
  ...SHADOW_SHAPE,
  ...EXTRA_TOKENS.filter((name) => name.endsWith('-radius')),
];

/** Colours with a hue of their own, which a change of the page moves in lightness only. */
export const HUED = [
  '--gog-accent-color',
  '--gog-secondary-color',
  '--gog-success-color',
  '--gog-danger-color',
  '--gog-warning-color',
  '--gog-info-color',
] as const;

const KNOWN = new Set([...FOUNDATION_TOKEN_NAMES, ...EXTRA_TOKENS]);
const isShape = (name: string, value: string): boolean =>
  SHAPE_NAMES.includes(name) || (!KNOWN.has(name) && !isColorValue(value));

/** The shipped theme on the other side of `base`, if they were made as one. */
export function siblingOf(base: string): string | undefined {
  const pair = SIBLINGS.find((names) => names.includes(base));
  return pair?.find((name) => name !== base);
}

/** The shipped theme the other side stands on. */
export function otherBase(base: string, dark: boolean): string {
  return siblingOf(base) ?? (dark ? 'light' : 'dark');
}

export interface PairSource {
  readonly base: string;
  readonly overrides: Readonly<Tokens>;
  /** The value on show. */
  readonly value: Read;
  /** The theme's own value under it. */
  readonly own: Read;
  /** The value the shipped theme of the other side has. */
  readonly twin: Read;
}

/** The shape of the theme on show, as changes on top of the other side's shipped theme. */
export function sharedShape({ base, overrides, value, own, twin }: PairSource): Tokens {
  const related = siblingOf(base) !== undefined;
  // Two themes made as one already differ where they should, so only a change is carried over.
  const names = related
    ? Object.keys(overrides).filter((name) => overrides[name] !== own(name))
    : [...new Set([...SHAPE_NAMES, ...Object.keys(overrides)])];
  return Object.fromEntries(
    names
      .filter((name) => isShape(name, value(name)) && value(name) !== twin(name))
      .map((name) => [name, value(name)]),
  );
}

export function withoutShape(tokens: Readonly<Tokens>): Tokens {
  return Object.fromEntries(
    Object.entries(tokens).filter(([name, value]) => !isShape(name, value)),
  );
}

/** The page of the other side: the same hue, as far from the middle in the other direction. */
function flipped(background: string): string {
  const { h, s, l } = hexToHsl(background);
  return isDark(background)
    ? hslToHex({ h, s: Math.min(s, 30), l: Math.min(98, 99 - l * 0.35) })
    : hslToHex({ h, s: Math.min(s, 22), l: 7 + (100 - l) * 0.35 });
}

/**
 * The other side of a theme: the dark one of a light theme, or the reverse. The shape is the same, and the
 * colours are computed from the same hues. On `light` and `dark`, and on the presets that come in twos, what
 * the reader left alone stays as the package ships it.
 */
export function otherSide(source: PairSource): Tokens {
  const { base, overrides, value, own, twin } = source;
  const background = toHex(value('--gog-background-color'));
  if (!background) return {};

  const related = siblingOf(base) !== undefined;
  const changed = (name: string): boolean =>
    !related || (name in overrides && overrides[name] !== own(name));
  const hue: Read = (name) => (changed(name) && toHex(value(name))) || twin(name);

  const colors: Tokens = {};
  const read: Read = (name) => colors[name] ?? twin(name);
  const page = (): string[] =>
    ['--gog-background-color', '--gog-surface-color', '--gog-hover-color'].map(read);

  if (changed('--gog-background-color')) {
    Object.assign(colors, groundTokens(flipped(background), hue));
  } else {
    for (const name of HUED) if (changed(name)) colors[name] = readable(hue(name), page());
  }
  if (Object.keys(colors).length > 0) {
    Object.assign(colors, accentTokens(readable(hue('--gog-accent-color'), page()), read));
  }

  const all = { ...colors, ...sharedShape(source) };
  return Object.fromEntries(Object.entries(all).filter(([name, v]) => v !== twin(name)));
}
