import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

import {
  GogCollapsibleComponent,
  GogCollapsibleContentDirective,
  GogCollapsibleTriggerDirective,
} from '@guildofgleks/ui/collapsible';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import {
  bindRipple,
  configurableBooleanAttribute,
  GOG_CONFIG,
  type GogIconName,
  gogWarnIfUnnamed,
  resolveRipple,
} from '@guildofgleks/ui/shared';

/** The page the reader is on, as ARIA and `RouterLinkActive` say it. */
const CURRENT = '[aria-current]:not([aria-current="false"])';

/**
 * One entry of a `gog-nav-menu`, on the consumer's own `<a>` or `<button>`. The one with
 * `aria-current` is drawn as the page the reader is on.
 */
@Directive({
  selector: 'a[gogNavItem], button[gogNavItem]',
  host: { class: 'gog-nav-menu__item' },
})
export class GogNavItemDirective {
  /** Press ripple. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then to `false`. */
  readonly ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  private readonly rippleEnabled = resolveRipple(this.ripple, inject(GOG_CONFIG));
  private readonly rippleControl = bindRipple(this.rippleEnabled);
}

/**
 * A heading in a `gog-nav-menu` that opens the entries in it, in place. Groups can hold groups.
 *
 * It opens by itself when one of them becomes the current page. The reader can close it again, and
 * its heading then carries the mark of the page inside.
 */
@Component({
  selector: 'gog-nav-group',
  imports: [
    GogCollapsibleComponent,
    GogCollapsibleContentDirective,
    GogCollapsibleTriggerDirective,
    GogIconComponent,
  ],
  templateUrl: './nav-group.component.html',
  styleUrl: './nav-group.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogNavGroupComponent {
  readonly label = input.required<string>();
  /** An icon in front of the label. */
  readonly icon = input<GogIconName | undefined>(undefined);
  /** Two-way bindable: `[(open)]="open"`. */
  readonly open = model(false);

  protected readonly holdsCurrent = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: MutationObserver | null = null;
    let last: Element | null = null;

    // Read from the DOM: the mark is whatever put `aria-current` on the app's link, a router or not.
    const look = (): void => {
      const current = host.querySelector(CURRENT);
      this.holdsCurrent.set(!!current);
      if (current && current !== last) this.open.set(true);
      last = current;
    };
    afterNextRender(() => {
      look();
      if (typeof MutationObserver === 'undefined') return;
      observer = new MutationObserver(look);
      observer.observe(host, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ['aria-current'],
      });
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

/**
 * An application's side navigation: a column of links, and groups of them that open in place.
 *
 * ```html
 * <gog-nav-menu ariaLabel="Main">
 *   <a gogNavItem routerLink="/orders" routerLinkActive ariaCurrentWhenActive="page">Orders</a>
 *   <gog-nav-group label="Directories" icon="folder">
 *     <a gogNavItem routerLink="/people" routerLinkActive ariaCurrentWhenActive="page">People</a>
 *   </gog-nav-group>
 * </gog-nav-menu>
 * ```
 *
 * Navigation to assistive tech, and not a `role="menu"`: its links are links, and Tab reaches each.
 * For an application's commands there is `gog-menubar`.
 */
@Component({
  selector: 'gog-nav-menu',
  template: '<ng-content />',
  styleUrl: './nav-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'navigation',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
})
export class GogNavMenuComponent {
  /** Names the navigation for assistive tech, so it is told apart from the page's others. */
  readonly ariaLabel = input('');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => gogWarnIfUnnamed(host, 'gog-nav-menu', 'Give it an `ariaLabel`.'));
  }
}
