import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogAlertComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAlertComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertOverviewExample {}
