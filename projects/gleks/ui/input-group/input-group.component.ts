import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  inject,
  input,
} from '@angular/core';

import {
  GOG_CONFIG,
  type GogGlobalConfig,
  type GogSize,
  resolveConfigured,
} from '@guildofgleks/ui/shared';

/**
 * Plain text in a `gog-input-group` — a unit, a prefix, a word between two fields — drawn as a part
 * of the row:
 *
 * ```html
 * <span gogInputGroupText>kg</span>
 * ```
 */
@Directive({ selector: '[gogInputGroupText]', host: { class: 'gog-input-group__text' } })
export class GogInputGroupTextDirective {}

/**
 * Fields, buttons and text joined into one row, with square seams and a single line between them:
 *
 * ```html
 * <gog-input-group ariaLabel="Phone">
 *   <gog-select [options]="codes" ariaLabel="Country code" [(value)]="code" />
 *   <gog-inputfield ariaLabel="Number" [(value)]="phone" />
 *   <gog-button>Check</gog-button>
 * </gog-input-group>
 * ```
 *
 * Its rules are in `styles/input-group.css`: they reach into projected components, which this
 * component's own stylesheet could not.
 */
@Component({
  selector: 'gog-input-group',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gog-input-group',
    '[class]': 'sizeClass()',
    '[attr.role]': "ariaLabel() ? 'group' : null",
    '[attr.aria-label]': 'ariaLabel() || null',
  },
  providers: [
    {
      // `size` reaches the projected controls as any app-wide one does, so each still overrides it
      // with its own. A getter, as the controls read it in a `computed` and it may change.
      provide: GOG_CONFIG,
      useFactory: (): GogGlobalConfig => {
        const group = inject(GogInputGroupComponent);
        const outer = inject(GOG_CONFIG, { skipSelf: true });
        return {
          ...outer,
          control: {
            ...outer.control,
            get size() {
              return group.size() ?? outer.control?.size;
            },
          },
        };
      },
    },
  ],
})
export class GogInputGroupComponent {
  /** Names the row as one group for assistive tech; each field still needs a name of its own. */
  readonly ariaLabel = input('');
  /** Size of everything inside that has none of its own. Unset, `GOG_CONFIG.control.size`. */
  readonly size = input<GogSize | undefined>(undefined);

  /** From outside: the one provided here is for the content, and asks this component. */
  private readonly globalConfig = inject(GOG_CONFIG, { skipSelf: true });

  protected readonly sizeClass = computed(
    () =>
      `gog-input-group--${resolveConfigured(this.size(), this.globalConfig.control?.size, 'md')}`,
  );
}
