import {
  accentTokens,
  contrast,
  contrastProblems,
  groundTokens,
  repairedTokens,
} from './theme-palette';
import { randomTheme } from './theme-random';

describe('the theme generator', () => {
  it('draws only themes that can be read', () => {
    for (let i = 0; i < 300; i++) {
      const { tokens } = randomTheme();
      const read = (name: string): string => tokens[name] ?? '';

      expect(contrastProblems(read), JSON.stringify(tokens)).toEqual([]);
      for (const fill of ['--gog-accent-bright', '--gog-accent-dim', '--gog-secondary-color']) {
        expect(contrast(read('--gog-accent-text-color'), read(fill)), fill).toBeGreaterThan(4.5);
      }
    }
  });

  it('keeps the accent as picked, reports that it cannot be read, and repairs it', () => {
    const { tokens } = randomTheme();
    const read = (name: string): string => tokens[name] ?? '';
    Object.assign(tokens, groundTokens('#101820', read));
    Object.assign(tokens, accentTokens('#223355', read));

    expect(tokens['--gog-accent-color']).toBe('#223355');
    expect(contrastProblems(read).length).toBeGreaterThan(0);

    Object.assign(tokens, repairedTokens(read));
    expect(contrastProblems(read)).toEqual([]);
  });
});
