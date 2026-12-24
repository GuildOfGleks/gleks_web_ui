import type { Tokens } from './theme-palette';

/** One radius for everything, the three components that stay square until a theme says otherwise included. */
export function radiusTokens(radius: number): Tokens {
  return {
    '--gog-radius': `${radius}px`,
    '--gog-accordion-radius': 'var(--gog-radius)',
    '--gog-accordion-body-radius': 'var(--gog-radius)',
    '--gog-toast-radius': 'var(--gog-radius)',
    '--gog-slider-track-radius': radius === 0 ? '0px' : '999px',
  };
}

export function casingTokens(uppercase: boolean): Tokens {
  return {
    '--gog-text-transform': uppercase ? 'uppercase' : 'none',
    '--gog-letter-spacing': uppercase ? '1px' : '0px',
  };
}
