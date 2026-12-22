import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GogBreadcrumbsComponent, GogBreadcrumbDirective, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogBreadcrumbsComponent, GogBreadcrumbDirective, RouterLink],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
