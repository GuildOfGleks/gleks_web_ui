import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTabComponent, GogTabsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsVerticalExample {}
