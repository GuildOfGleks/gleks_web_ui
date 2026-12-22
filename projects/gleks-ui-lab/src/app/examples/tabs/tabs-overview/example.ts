import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogTabComponent, GogTabsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsOverviewExample {
  protected readonly activeIndex = signal(0);
  protected readonly lastChange = signal<number | null>(null);
}
