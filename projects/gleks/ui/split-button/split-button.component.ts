import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';

import {
  GOG_CONFIG,
  type GogSeverity,
  type GogSize,
  type GogVariant,
  registerGogMenuHost,
} from '@guildofgleks/ui/shared';
import { GogButtonComponent, GogButtonDirective } from '@guildofgleks/ui/button';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogMenuComponent } from '@guildofgleks/ui/menu';

/**
 * A button with a main action, and beside it a smaller one that opens a menu of the others.
 *
 * ```html
 * <gog-split-button [menu]="more" (gogClick)="save()">Save</gog-split-button>
 *
 * <gog-menu #more ariaLabel="Other ways to save">
 *   <button gogMenuItem (click)="saveAndClose()">Save and close</button>
 * </gog-menu>
 * ```
 */
@Component({
  selector: 'gog-split-button',
  imports: [GogButtonComponent, GogButtonDirective, GogIconComponent],
  templateUrl: './split-button.component.html',
  styleUrl: './split-button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.gog-split-button--outline]': "variant() === 'outline'",
    '[class.gog-split-button--full-width]': 'fullWidth()',
  },
})
export class GogSplitButtonComponent {
  /** The menu the second button opens: `<gog-menu #more>` and `[menu]="more"`. */
  readonly menu = input.required<GogMenuComponent>();
  readonly variant = input<GogVariant>('primary');
  readonly severity = input<GogSeverity>('accent');
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  /** Disables both buttons. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The main action is running: a spinner on it, and neither button answers. */
  readonly loading = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** The main button's native type. */
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  /** Names the main button, when its content does not. */
  readonly ariaLabel = input<string | null>(null);
  /** Names the menu button. Unset, `GOG_CONFIG.labels.splitButtonMenu`, then `'More options'`. */
  readonly menuLabel = input<string | undefined>(undefined);

  /** The main button was pressed. */
  readonly gogClick = output<MouseEvent>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly globalConfig = inject(GOG_CONFIG);
  private readonly toggle = viewChild.required<string, ElementRef<HTMLElement>>('toggle', {
    read: ElementRef,
  });

  protected readonly resolvedMenuLabel = computed(
    () => this.menuLabel() ?? this.globalConfig.labels?.splitButtonMenu ?? 'More options',
  );
  protected readonly isOpen = computed(() => this.menu().isOpenFrom(this.toggle().nativeElement));

  constructor() {
    // The menu lines up with the whole control, and not with the small button that opened it.
    afterNextRender(() => registerGogMenuHost(this.toggle().nativeElement, { anchor: this.host }));
  }

  protected onToggle(): void {
    if (this.loading()) return;
    this.menu().toggle(this.toggle().nativeElement);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (this.loading() || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
    event.preventDefault();
    this.menu().open(this.toggle().nativeElement, event.key === 'ArrowUp' ? 'last' : 'first');
  }
}
