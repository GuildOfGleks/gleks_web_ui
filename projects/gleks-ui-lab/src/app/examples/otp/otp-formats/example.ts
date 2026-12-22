import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogOtpComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogOtpComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpFormatsExample {}
