import { FONT_CHOICES } from './theme-fonts';
import {
  accentTokens,
  groundTokens,
  hexToHsl,
  hslToHex,
  readable,
  type Tokens,
} from './theme-palette';
import { casingTokens, radiusTokens } from './theme-shape';

const rand = (min: number, max: number): number => Math.random() * (max - min) + min;
const randInt = (min: number, max: number): number => Math.floor(rand(min, max + 1));
const pick = <T>(items: readonly T[]): T => items[randInt(0, items.length - 1)];
const fixed = (value: number): string => Number(value.toFixed(2)).toString();

/**
 * The elevation family as one style rather than ten independent numbers: soft (the shadow falls straight
 * down), hard (a small offset and no blur, as in `ledger`) or glow (no offset, all blur, as in `terminal`).
 */
function elevation(hue: number, dark: boolean): Tokens {
  const style = pick(['soft', 'soft', 'soft', 'hard', 'glow'] as const);
  const keyAlpha = dark ? rand(0.45, 0.65) : rand(0.08, 0.14);
  const ink = hslToHex({ h: hue, s: 40, l: 9 });
  const triple = [1, 3, 5].map((at) => Number.parseInt(ink.slice(at, at + 2), 16)).join(' ');
  const offset = fixed(rand(0.2, 0.5));

  return {
    // A dark theme's shadow is the absence of light, so it stays black.
    '--gog-elevation-ink': dark ? '0 0 0' : triple,
    '--gog-elevation-key-alpha': fixed(keyAlpha),
    '--gog-elevation-ambient-alpha': fixed(keyAlpha / 2),
    '--gog-elevation-contact-blur': `${randInt(2, 4)}px`,
    '--gog-elevation-key-x': style === 'hard' ? offset : '0',
    '--gog-elevation-key-y': style === 'glow' ? '0' : style === 'hard' ? offset : '1',
    '--gog-elevation-key-blur': style === 'hard' ? '0' : String(style === 'glow' ? 5 : 3),
    // On a dark page a black blur is a smudge; the ring and the catch light are what mark the edge.
    '--gog-elevation-ring-width': dark ? '1px' : '0px',
    '--gog-elevation-highlight-ink': '255 255 255',
    '--gog-elevation-highlight-alpha': dark ? '0.07' : '0',
  };
}

export interface RandomTheme {
  /** The built-in theme it stands on, for the few tokens it leaves alone. */
  readonly base: 'light' | 'dark';
  readonly tokens: Tokens;
}

/**
 * A whole theme from nothing. Hues, faces and shape are drawn; every other colour is computed from them by
 * the same functions the controls use, so whatever comes out is legible and can be tuned from there.
 */
export function randomTheme(): RandomTheme {
  const dark = Math.random() < 0.5;
  const hue = randInt(0, 359);
  const accentHue = pick([hue, hue + 30, hue + 150, hue + 180, hue + 210]) % 360;
  const mid = dark ? 62 : 42;

  const drawn: Tokens = {
    '--gog-secondary-color': hslToHex({
      h: (accentHue + randInt(50, 140)) % 360,
      s: randInt(35, 60),
      l: mid,
    }),
    // Statuses stay where a reader expects them: a danger that is not red is a mistake, not a surprise.
    '--gog-success-color': hslToHex({ h: randInt(130, 160), s: randInt(45, 65), l: mid }),
    '--gog-danger-color': hslToHex({
      h: (randInt(-10, 8) + 360) % 360,
      s: randInt(60, 78),
      l: mid,
    }),
    '--gog-warning-color': hslToHex({ h: randInt(30, 46), s: randInt(65, 85), l: mid }),
    '--gog-info-color': hslToHex({ h: randInt(196, 216), s: randInt(50, 75), l: mid }),
  };
  const background = hslToHex({
    h: hue,
    s: randInt(8, 28),
    l: dark ? randInt(6, 13) : randInt(93, 98),
  });
  const tokens: Tokens = { ...groundTokens(background, (name) => drawn[name] ?? '') };

  const read = (name: string): string => tokens[name] ?? '';
  const accent = readable(
    hslToHex({ h: accentHue, s: randInt(55, 90), l: randInt(mid - 6, mid + 6) }),
    ['--gog-background-color', '--gog-surface-color', '--gog-hover-color'].map(read),
  );

  const heading = pick(FONT_CHOICES);
  const body =
    heading.body && Math.random() < 0.4 ? heading : pick(FONT_CHOICES.filter((f) => f.body));
  const radius = pick([0, 2, 4, 6, 8, 10, 12, 16, 20]);
  const border = pick(['1px', '1px', '2px']);

  return {
    base: dark ? 'dark' : 'light',
    tokens: {
      ...tokens,
      ...accentTokens(accent, read),
      ...elevation(Math.round(hexToHsl(background).h), dark),
      ...radiusTokens(radius),
      ...casingTokens(Math.random() < 0.3),
      '--gog-density': fixed(pick([0.85, 0.9, 0.95, 1, 1.05, 1.1])),
      '--gog-control-border-width': border,
      '--gog-font-heading': heading.stack,
      '--gog-font-body': body.stack,
    },
  };
}
