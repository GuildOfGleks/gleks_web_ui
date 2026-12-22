import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogFloatLabelVariant } from '@guildofgleks/ui';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogDatepickerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerFloatLabelExample {
  protected readonly variants: readonly GogFloatLabelVariant[] = ['none', 'in', 'on', 'over'];
  protected readonly today = new Date();
}
