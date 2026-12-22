import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogBadgeComponent,
  GogButtonComponent,
  GogIconComponent,
  GogNavGroupComponent,
  GogNavItemDirective,
  GogNavMenuComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogBadgeComponent,
    GogButtonComponent,
    GogIconComponent,
    GogNavGroupComponent,
    GogNavItemDirective,
    GogNavMenuComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMenuOverviewExample {
  protected readonly page = signal('dashboard');

  /** With the router, `routerLinkActive ariaCurrentWhenActive="page"` does this for you. */
  protected current(page: string): 'page' | null {
    return this.page() === page ? 'page' : null;
  }
}
