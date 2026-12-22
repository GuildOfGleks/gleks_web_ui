import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogToggleComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleOverviewExample {
  protected readonly notifications = signal(true);
}
