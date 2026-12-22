import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GogBreadcrumbsComponent, GogBreadcrumbDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogBreadcrumbsComponent, GogBreadcrumbDirective, RouterLink],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsCollapseExample {
  protected readonly trail = ['Workspace', 'Sales', 'Europe', 'Germany', 'Berlin', 'Q3 orders'];
}
