import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogDatepickerComponent, type GogDatepickerValue } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogDatepickerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerPrecisionExample {
  protected readonly month = signal<GogDatepickerValue>(new Date(2026, 9, 1));
  protected readonly year = signal<GogDatepickerValue>(new Date(2026, 0, 1));
}
