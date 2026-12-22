import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSize, GogTabComponent, GogTabsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsSizesExample {
  protected readonly sizes: GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
