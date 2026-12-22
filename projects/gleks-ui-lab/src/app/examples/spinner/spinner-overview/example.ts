import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSpinnerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSpinnerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpinnerOverviewExample {}
