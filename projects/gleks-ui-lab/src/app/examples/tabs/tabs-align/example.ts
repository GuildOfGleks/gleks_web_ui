import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTabsAlign, GogTabComponent, GogTabsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsAlignExample {
  protected readonly aligns: GogTabsAlign[] = ['start', 'center', 'end', 'stretch'];
}
