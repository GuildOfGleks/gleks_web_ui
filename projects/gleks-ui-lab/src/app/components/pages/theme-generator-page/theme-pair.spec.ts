import type { ThemeDesign } from '../../shared/theme-generator-state';
import { decodeDesign, encodeDesign, parseDesign } from './theme-link';
import { otherSide } from './theme-pair';
import { contrastProblems, isDark, type Tokens } from './theme-palette';
import { randomTheme } from './theme-random';

const reader =
  (tokens: Readonly<Tokens>) =>
  (name: string): string =>
    tokens[name] ?? '';

/** Stands in for the values of the shipped theme on the other side. */
const TWIN: Tokens = { '--gog-accent-color': '#123456', '--gog-radius': '0px' };

describe('the other side of a theme', () => {
  it('is on the other side, can be read, and has the same shape', () => {
    for (let i = 0; i < 300; i++) {
      const { base, tokens } = randomTheme();
      const other = otherSide({
        base,
        overrides: tokens,
        value: reader(tokens),
        own: reader({}),
        twin: reader(TWIN),
      });
      const read = (name: string): string => other[name] ?? TWIN[name] ?? '';

      expect(isDark(read('--gog-background-color'))).not.toBe(base === 'dark');
      expect(contrastProblems(read), JSON.stringify(tokens)).toEqual([]);
      expect(read('--gog-radius')).toBe(tokens['--gog-radius']);
      expect(read('--gog-font-heading')).toBe(tokens['--gog-font-heading']);
    }
  });

  it('leaves a shipped pair alone until something is changed, and then carries only that', () => {
    const own = { '--gog-background-color': '#ffffff', '--gog-accent-color': '#1f5fbf' };
    const side = (overrides: Tokens): Tokens =>
      otherSide({
        base: 'light',
        overrides,
        value: reader({ ...own, ...overrides }),
        own: reader(own),
        twin: reader(TWIN),
      });

    expect(side({})).toEqual({});
    expect(side({ '--gog-radius': '12px' })).toEqual({ '--gog-radius': '12px' });
  });
});

describe('a link to a theme', () => {
  it('brings back the design it was made from', async () => {
    const design: ThemeDesign = { ...randomTheme(), other: { ...randomTheme() }, follows: null };
    const text = await encodeDesign(design);

    expect(text).toMatch(/^[\w-]+$/);
    expect(await decodeDesign(text)).toEqual(design);
  });

  it('refuses what the generator would not write', async () => {
    const link = (base: string, tokens: unknown): unknown => [[base, tokens], null, 0];

    expect(parseDesign(link('light', { '--gog-radius': '4px' }))).not.toBeNull();
    expect(parseDesign(link('nowhere', {}))).toBeNull();
    expect(parseDesign(link('light', { background: 'red' }))).toBeNull();
    for (const value of [
      'url(https://example.com/a.png)',
      'red; } body { display: none',
      'red /* ',
      '```',
      'U\\52L(x)',
      7,
    ]) {
      expect(parseDesign(link('light', { '--gog-accent-color': value })), String(value)).toBeNull();
    }
    expect(await decodeDesign('not-a-theme')).toBeNull();
  });
});
