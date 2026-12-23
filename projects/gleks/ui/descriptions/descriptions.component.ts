import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  numberAttribute,
} from '@angular/core';

import { GOG_CONFIG, GogSize } from '@guildofgleks/ui/shared';
import { GogSkeletonComponent } from '@guildofgleks/ui/skeleton';

import { GogDescriptionComponent } from './description.component';

/** Where `gog-descriptions` puts a label: in a column before the value, or over it. */
export type GogDescriptionsLabelPosition = 'beside' | 'above';

/** Cycled by index, never random: random widths break hydration. */
const PLACEHOLDER_WIDTHS = ['62%', '45%', '75%', '54%'] as const;

/**
 * A record, as labels and values: an employee, an order. `docs/descriptions.md` has the argument.
 *
 * **The fields are elements, not an array**: each is a `gog-description`, with its text in `value` or its
 * own markup between the tags.
 *
 * **`columns` is a ceiling.** The component's own width decides how many there are, and where one is too
 * narrow for a label beside its value, the label goes above.
 *
 * It has no title and no border: put it in a `gog-panel` or a `gog-card`.
 */
@Component({
  selector: 'gog-descriptions',
  imports: [GogSkeletonComponent, NgTemplateOutlet],
  templateUrl: './descriptions.component.html',
  styleUrl: './descriptions.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
    '[style.--columns]': 'columnCount()',
    '[attr.aria-busy]': 'loading() ? "true" : null',
    // A `<dl>` has no role that takes a name.
    '[attr.role]': 'ariaLabel() ? "group" : null',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
})
export class GogDescriptionsComponent {
  /** The most there can be. Fewer when they do not fit. */
  readonly columns = input(1, { transform: numberAttribute });
  /** `'beside'` becomes `'above'` by itself where there is no room. */
  readonly labelPosition = input<GogDescriptionsLabelPosition>('beside');
  /** A line under each row. */
  readonly dividers = input(false, { transform: booleanAttribute });
  /** The labels stay, and a placeholder stands for each value. */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * What stands for a missing value. Unset, it is a dash, which a screen reader hears as
   * `GOG_CONFIG.labels.notSpecified`; a text of your own is read as it is.
   */
  readonly emptyText = input('');
  readonly size = input<GogSize>('md');
  /** Names the list, where no heading does. */
  readonly ariaLabel = input('');

  protected readonly items = contentChildren(GogDescriptionComponent);

  private readonly labels = inject(GOG_CONFIG).labels;
  protected readonly notSpecified = this.labels?.notSpecified ?? 'Not specified';
  protected readonly placeholderWidths = PLACEHOLDER_WIDTHS;

  protected readonly columnCount = computed(() => Math.max(1, Math.floor(this.columns()) || 1));
  protected readonly hostClasses = computed(() => {
    const classes = ['gog-descriptions', `gog-descriptions--${this.size()}`];
    if (this.labelPosition() === 'above') classes.push('gog-descriptions--label-above');
    if (this.dividers()) classes.push('gog-descriptions--dividers');
    if (this.loading()) classes.push('gog-descriptions--loading');
    return classes.join(' ');
  });
}
