import { InjectionToken, type Signal } from '@angular/core';

import type { GogErrorState } from './error-state';

/**
 * Internal: what `gog-numberfield` gives the `gog-inputfield` it draws itself with. The text field
 * keeps the box, the label, the icons and the buttons; the number field keeps the number.
 */
export interface GogNumberHost {
  /** The number field's own: the form control is bound to it, not to the text field. */
  readonly errorState: GogErrorState;
  readonly showButtons: Signal<boolean>;
  readonly value: Signal<number | null>;
  /** The value as it is formatted, which is how it should be read out. */
  readonly valueText: Signal<string>;
  readonly min: Signal<number | null>;
  readonly max: Signal<number | null>;
  /** Whether the field shows the plain text that is typed, which has only digits and signs. */
  readonly editing: Signal<boolean>;
  stepBy(count: number): void;
}

export const GOG_NUMBER_HOST = new InjectionToken<GogNumberHost>('GOG_NUMBER_HOST');
