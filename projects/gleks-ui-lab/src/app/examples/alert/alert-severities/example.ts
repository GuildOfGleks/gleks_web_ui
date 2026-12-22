import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogAlertComponent, GogSeverity } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAlertComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertSeveritiesExample {
  protected readonly severities: GogSeverity[] = ['accent', 'success', 'danger', 'warning', 'info'];
}
