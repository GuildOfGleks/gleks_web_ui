import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  numberAttribute,
} from '@angular/core';

import type { GogBadgeVariant, GogSize } from '@guildofgleks/ui/shared';

import { badgeText } from './badge-text';

/**
 * A count, a short mark or a dot in a line of text, a heading, a tab or a table cell:
 *
 * ```html
 * Orders <gog-badge [value]="12" />
 * <gog-badge dot variant="warning" ariaLabel="Unsaved changes" />
 * ```
 *
 * To pin one to the corner of a button or an avatar, use the `gogBadge` directive. A status in
 * words is a `gog-tag`. Unlike the directive, this one shows a zero: "Orders 0" is an answer, where
 * a zero hanging off a button is noise. `null`, `undefined` and `''` show nothing and take no room.
 */
@Component({
  selector: 'gog-badge',
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClasses()' },
})
export class GogBadgeComponent {
  readonly value = input<string | number | null | undefined>(null);
  readonly variant = input<GogBadgeVariant>('danger');
  readonly size = input<GogSize>('md');
  /** A number above it renders as `99+`. */
  readonly max = input(99, { transform: numberAttribute });
  /** A bare dot instead of `value`, the same at every `size`. */
  readonly dot = input(false, { transform: booleanAttribute });
  /** Read out in place of the value. A dot that means something needs one: it has no text. */
  readonly ariaLabel = input('');

  protected readonly text = computed(() => (this.dot() ? '' : badgeText(this.value(), this.max())));

  /** The variant classes are `gogBadge`'s own, from `utilities.css`. */
  protected readonly hostClasses = computed(() =>
    [
      'gog-inline-badge',
      `gog-badge--${this.variant()}`,
      `gog-inline-badge--${this.size()}`,
      this.dot() ? 'gog-inline-badge--dot' : this.text() ? '' : 'gog-inline-badge--empty',
    ]
      .filter(Boolean)
      .join(' '),
  );
}
