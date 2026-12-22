import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogAlertComponent, GogButtonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAlertComponent, GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertLiveExample {
  /** Both messages appear in response to a press, which is the case the severity default is for. */
  protected readonly saveFailed = signal(false);
  protected readonly exported = signal(false);
}
