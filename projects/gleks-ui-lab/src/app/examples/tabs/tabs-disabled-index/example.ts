import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogTabComponent, GogTabsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsDisabledIndexExample {
  protected readonly activeIndex = signal(1);
}
