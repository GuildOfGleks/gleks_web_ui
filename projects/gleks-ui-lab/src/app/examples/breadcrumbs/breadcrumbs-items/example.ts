import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  GogBreadcrumbsComponent,
  type GogBreadcrumbClick,
  type GogIconName,
} from '@guildofgleks/ui';

interface Crumb {
  readonly label: string;
  readonly href?: string;
  readonly icon?: GogIconName;
}

@Component({
  selector: 'app-example',
  imports: [GogBreadcrumbsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsItemsExample {
  private readonly router = inject(Router);

  protected readonly trail: readonly Crumb[] = [
    { label: 'Home', href: '/', icon: 'home' },
    { label: 'Components', href: '/components' },
    { label: 'Breadcrumbs' },
  ];

  /** A plain click navigates inside the app; Ctrl, Cmd, Shift and Alt stay the browser's. */
  protected go({ item, event }: GogBreadcrumbClick<Crumb>): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !item.href) return;
    event.preventDefault();
    void this.router.navigateByUrl(item.href);
  }
}
