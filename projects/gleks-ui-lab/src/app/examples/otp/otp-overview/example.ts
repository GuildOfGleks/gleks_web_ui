import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogOtpComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogOtpComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpOverviewExample {
  protected readonly code = signal('');
  protected readonly completed = signal('nothing yet');
}
