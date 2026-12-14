import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  booleanAttribute,
} from '@angular/core';

import { GogIconComponent, type GogIconName } from '@guildofgleks/ui/icon';
import { GogSize, GogTagShape, GogTagVariant } from '@guildofgleks/ui/shared';

/**
 * Custom markup for the tag's leading icon:
 *
 * ```html
 * <ng-template gogTagIcon><my-icon /></ng-template>
 * ```
 */
@Directive({ selector: '[gogTagIcon]' })
export class GogTagIconDirective {
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'gog-tag',
  imports: [GogIconComponent],
  templateUrl: './tag.component.html',
  styleUrl: './tag.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
  },
})
export class GogTagComponent {
  readonly variant = input<GogTagVariant>('info');
  readonly size = input<GogSize>('md');
  readonly shape = input<GogTagShape>('rounded');
  readonly iconName = input<GogIconName | null>(null);
  /** Projected `gogTagIcon` template, shown in place of `iconName`. */
  protected readonly iconSlot = contentChild(GogTagIconDirective);
  readonly fullWidth = input(false, { transform: booleanAttribute });

  protected readonly hasIcon = computed(() => !!this.iconSlot() || this.iconName() !== null);

  protected readonly hostClasses = computed(() =>
    [
      'gog-tag',
      `gog-tag--${this.variant()}`,
      `gog-tag--${this.size()}`,
      `gog-tag--${this.shape()}`,
      this.hasIcon() ? 'gog-tag--has-icon' : null,
      this.fullWidth() ? 'gog-host--full-width' : null,
    ]
      .filter((className): className is string => className !== null)
      .join(' '),
  );
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogTagComponent`. Removed in 22.0.0. */
export const TagComponent = GogTagComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogTagComponent`. Removed in 22.0.0. */
export type TagComponent = GogTagComponent;
