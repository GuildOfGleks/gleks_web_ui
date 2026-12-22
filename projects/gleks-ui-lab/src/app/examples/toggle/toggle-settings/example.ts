import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogToggleComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleSettingsExample {
  protected readonly email = signal(true);
  protected readonly telemetry = signal(false);
}
