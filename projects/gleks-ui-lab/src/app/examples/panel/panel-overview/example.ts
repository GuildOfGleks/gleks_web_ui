import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogPanelHeaderDirective, GogPanelComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPanelHeaderDirective, GogPanelComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelOverviewExample {}
