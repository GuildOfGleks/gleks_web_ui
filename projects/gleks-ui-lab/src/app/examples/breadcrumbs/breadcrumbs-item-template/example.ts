import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BreadcrumbsComponent, GogBreadcrumbItemDirective, TagComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [BreadcrumbsComponent, GogBreadcrumbItemDirective, TagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsItemTemplateExample {
  protected readonly trail = [
    { name: 'Orders', url: '/components/breadcrumbs', count: 128 },
    { name: 'Berlin', url: '/components/breadcrumbs', count: 12 },
    { name: '#1042', url: null, count: null },
  ];
}
