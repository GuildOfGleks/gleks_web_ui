import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogBadgeComponent,
  GogIconComponent,
  GogNavGroupComponent,
  GogNavItemDirective,
  GogNavMenuComponent,
} from '@guildofgleks/ui';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-nav-menu-page',
  imports: [
    GogBadgeComponent,
    GogIconComponent,
    GogNavGroupComponent,
    GogNavItemDirective,
    GogNavMenuComponent,
    DocPage,
    DocSection,
  ],
  templateUrl: './nav-menu-page.html',
  styleUrl: './nav-menu-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMenuPage {
  protected readonly page = signal('dashboard');
  protected readonly reportsOpen = signal(true);

  /** Stands in for the router: `routerLinkActive` with `ariaCurrentWhenActive="page"` does this. */
  protected current(page: string): 'page' | null {
    return this.page() === page ? 'page' : null;
  }

  protected go(page: string, event?: Event): void {
    event?.preventDefault();
    this.page.set(page);
  }
}
